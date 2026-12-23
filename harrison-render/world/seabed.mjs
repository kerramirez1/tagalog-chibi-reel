// seabed.mjs — Harrison Phase 5 sample background: seabed wreck + water column.
//
// The same tug as the dawn surface state, now resting rolled on the silt:
// lofted hull with plating seams, bulwark and rail, wheelhouse, fallen mast,
// funnel, portholes (one warm = the air pocket), deck + side hatches, galley
// hatch, life ring, crates, barrels and an anchor chain. One hull panel is
// cut away and leaning in the silt, showing the lit interior behind it.
//
// World contract: character ~2.7 tall, +Y up, +Z toward camera, seabed y=0,
// hull ~17 long along X centred on x=0, keel settled in a silt depression,
// bulwark top near y=6.5, depth ruler at x=7.5 running y=0..30 to a buoy.
//
// Everything is geometry, materials and shaders. No painted cards, no image
// textures. Deterministic: one seeded PRNG drives every scatter, so parallel
// render chunks build the identical world. Animation is frame-pure through
// group.userData.update(t) with t in seconds; nothing reads a wall clock.

import * as THREE from 'three';

const TAU = Math.PI * 2;

// ---------------------------------------------------------------- utilities

function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }
function lerp(a, b, t) { return a + (b - a) * t; }
function smoothstep(e0, e1, x) {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
}

// mulberry32: small, fast, identical on every machine.
function makeRng(seed) {
  let s = seed >>> 0;
  return function rng() {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Cheap value noise from layered sines — enough for dunes and silt mottling.
function fnoise(x, z) {
  return (
    Math.sin(x * 0.55 + z * 0.31) * 0.45 +
    Math.sin(x * 1.35 - z * 0.9 + 1.7) * 0.28 +
    Math.sin(x * 3.1 + z * 2.4 + 4.2) * 0.16 +
    Math.cos(z * 2.2 - x * 0.8) * 0.22
  );
}

const _m4 = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _v = new THREE.Vector3();
const _s = new THREE.Vector3();

function instanced(geo, mat, transforms, colors = null) {
  const mesh = new THREE.InstancedMesh(geo, mat, transforms.length);
  transforms.forEach((tr, i) => {
    _e.set(tr.rx || 0, tr.ry || 0, tr.rz || 0);
    _q.setFromEuler(_e);
    _v.set(tr.x, tr.y, tr.z);
    const sc = tr.s ?? 1;
    _s.set(tr.sx ?? sc, tr.sy ?? sc, tr.sz ?? sc);
    _m4.compose(_v, _q, _s);
    mesh.setMatrixAt(i, _m4);
    if (colors) mesh.setColorAt(i, colors[i]);
  });
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

// Grid surface from a point function p(u, v, out) — hull loft, bulwark, deck.
function gridGeometry(nu, nv, pointFn, colorFn = null, flip = false) {
  const pos = [];
  const col = [];
  const idx = [];
  const p = new THREE.Vector3();
  const c = new THREE.Color();
  for (let j = 0; j <= nv; j++) {
    for (let i = 0; i <= nu; i++) {
      pointFn(i / nu, j / nv, p);
      pos.push(p.x, p.y, p.z);
      if (colorFn) {
        colorFn(p, i / nu, j / nv, c);
        col.push(c.r, c.g, c.b);
      }
    }
  }
  for (let j = 0; j < nv; j++) {
    for (let i = 0; i < nu; i++) {
      const a = j * (nu + 1) + i;
      const b = a + 1;
      const d = a + nu + 1;
      if (flip) idx.push(a, b, d, b, d + 1, d);
      else idx.push(a, d, b, b, d, d + 1);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  if (colorFn) geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

function tube(points, radius, mat, segments = 48) {
  const curve = new THREE.CatmullRomCurve3(points);
  const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, segments, radius, 7), mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function rod(a, b, radius, mat) {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length();
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, len, 8), mat);
  mesh.position.copy(a).addScaledVector(dir, 0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function box(w, h, d, mat, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function cyl(rt, rb, h, mat, x = 0, y = 0, z = 0, seg = 20) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function ball(r, mat, x = 0, y = 0, z = 0, w = 18, h = 14) {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(r, w, h), mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

// ------------------------------------------------- procedural surface texture
// Toon weathering, no image textures: a world-space shader (injected via
// onBeforeCompile) with STEPPED tint bands and hard-threshold patch colours
// (rust, algae, moss). Blooms are gated to structure, never scattered
// blotches: on hull-like surfaces (align 0) they may only appear in the
// bottom band, on the old waterline, or hugging a strake/frame seam row
// (world y of the local seam rows + the wreck's 0.4 keel offset); on
// natural surfaces (align 1: sand, rock, organic) they follow stepped
// height contours instead. Drip streaks start under a seam row and stop
// short. World-space sampling needs no UVs and stays continuous.
function textured(mat, opts = {}) {
  const o = {
    scale: 1.4, amount: 0.85, bump: 0.5, roughVar: 0.22, align: 0,
    dark: [0.66, 0.76, 0.80], light: [1.22, 1.14, 0.98],
    patch: 0x7a4a30, patchAmount: 0.0, patchScale: 0.55, patchEdge: 0.58,
    patch2: 0x4f7a45, patch2Amount: 0.0, patch2Scale: 0.8, patch2Edge: 0.60,
    streak: 0x4a3423, streakAmount: 0.0, streakScale: 2.6,
    speckle: 0xe8dcc0, speckleAmount: 0.0, speckleScale: 26,
    ...opts,
  };
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTexScale = { value: o.scale };
    shader.uniforms.uTexAmount = { value: o.amount };
    shader.uniforms.uTexBump = { value: o.bump };
    shader.uniforms.uTexRoughVar = { value: o.roughVar };
    shader.uniforms.uTexDark = { value: new THREE.Vector3(...o.dark) };
    shader.uniforms.uTexLight = { value: new THREE.Vector3(...o.light) };
    shader.uniforms.uPatchColor = { value: new THREE.Color(o.patch) };
    shader.uniforms.uPatchAmount = { value: o.patchAmount };
    shader.uniforms.uPatchScale = { value: o.patchScale };
    shader.uniforms.uPatchEdge = { value: o.patchEdge };
    shader.uniforms.uPatch2Color = { value: new THREE.Color(o.patch2) };
    shader.uniforms.uPatch2Amount = { value: o.patch2Amount };
    shader.uniforms.uPatch2Scale = { value: o.patch2Scale };
    shader.uniforms.uPatch2Edge = { value: o.patch2Edge };
    shader.uniforms.uStreakColor = { value: new THREE.Color(o.streak) };
    shader.uniforms.uStreakAmount = { value: o.streakAmount };
    shader.uniforms.uStreakScale = { value: o.streakScale };
    shader.uniforms.uSpeckleColor = { value: new THREE.Color(o.speckle) };
    shader.uniforms.uSpeckleAmount = { value: o.speckleAmount };
    shader.uniforms.uSpeckleScale = { value: o.speckleScale };
    shader.uniforms.uPatchAlign = { value: o.align };

    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        varying vec3 vTexWorld;`)
      .replace('#include <project_vertex>', `#include <project_vertex>
        vec4 texWP = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          texWP = instanceMatrix * texWP;
        #endif
        vTexWorld = (modelMatrix * texWP).xyz;`);

    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vTexWorld;
        uniform float uTexScale, uTexAmount, uTexBump, uTexRoughVar;
        uniform vec3 uTexDark, uTexLight;
        uniform vec3 uPatchColor, uPatch2Color, uStreakColor, uSpeckleColor;
        uniform float uPatchAmount, uPatchScale, uPatchEdge;
        uniform float uPatch2Amount, uPatch2Scale, uPatch2Edge;
        uniform float uStreakAmount, uStreakScale;
        uniform float uSpeckleAmount, uSpeckleScale;
        uniform float uPatchAlign;
        float texHash(vec3 p) {
          p = fract(p * 0.3183099 + vec3(0.11, 0.17, 0.13));
          p *= 17.0;
          return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
        }
        float texNoise(vec3 p) {
          vec3 i = floor(p);
          vec3 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(mix(texHash(i), texHash(i + vec3(1,0,0)), f.x),
                mix(texHash(i + vec3(0,1,0)), texHash(i + vec3(1,1,0)), f.x), f.y),
            mix(mix(texHash(i + vec3(0,0,1)), texHash(i + vec3(1,0,1)), f.x),
                mix(texHash(i + vec3(0,1,1)), texHash(i + vec3(1,1,1)), f.x), f.y),
            f.z);
        }
        float texFbm(vec3 p) {
          float a = 0.55;
          float sum = 0.0;
          for (int i = 0; i < 4; i++) {
            sum += a * texNoise(p);
            p = p * 2.13 + vec3(5.2, 1.3, 2.8);
            a *= 0.52;
          }
          return sum;
        }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 texP = vTexWorld * uTexScale;
        float texLarge = texFbm(texP * 0.5);
        float texMid = texFbm(texP * 2.2 + 7.31);
        float texFine = texNoise(texP * 8.0);
        float texGrainRaw = clamp(texLarge * 0.58 + texMid * 0.38 + texFine * 0.09, 0.0, 1.0);
        // Toon tint: four hard bands, only a whisper of the raw field left.
        float texGrain = mix(texGrainRaw,
          floor(min(texGrainRaw, 0.999) * 4.0) / 3.0, 0.78);
        vec3 texTint = mix(uTexDark, uTexLight, texGrain);
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * texTint, uTexAmount);
        // --- alignment gate: where weathering is allowed to live ---
        float wy = vTexWorld.y;
        // Strake seam rows (local 1.5/2.35/3.3/4.25/5.05 + 0.4 wreck offset).
        float seamDist = min(min(abs(wy - 1.90), abs(wy - 2.75)),
          min(abs(wy - 3.70), min(abs(wy - 4.65), abs(wy - 5.45))));
        float seamBand = step(seamDist, 0.15);
        float waterBand = step(abs(wy - 2.62), 0.30);   // old waterline/boot-top
        float bottomBand = step(wy, 1.30);               // silt line at the keel
        float frameDist = abs(fract((vTexWorld.x + 7.6) / 1.35) - 0.5) * 1.35;
        float frameBand = step(frameDist, 0.09)
          * step(abs(vTexWorld.x), 8.6) * step(0.8, wy) * step(wy, 6.1);
        float hullAlign = max(max(seamBand, waterBand), max(bottomBand, frameBand));
        // Natural surfaces: stepped height contours, like tide lines.
        float contourAlign = step(fract(wy * 1.35 + 0.12), 0.30);
        float texAlign = mix(hullAlign, contourAlign, uPatchAlign);
        // Hard stepped bloom: full strength only inside the gate; outside it
        // the threshold is pushed so high that stray blotches cannot form.
        // A second, darker core step gives the comic two-tone edge.
        float texPatchN = texFbm(vTexWorld * uPatchScale + 13.7);
        float texPatchMask = step(uPatchEdge + (1.0 - texAlign) * 0.34, texPatchN);
        float texPatchCore = step(uPatchEdge + 0.09 + (1.0 - texAlign) * 0.34, texPatchN);
        diffuseColor.rgb = mix(diffuseColor.rgb,
          uPatchColor * (0.78 + 0.34 * texPatchCore), texPatchMask * uPatchAmount);
        float texPatch2N = texFbm(vTexWorld * uPatch2Scale + 29.3);
        float texPatch2Mask = step(uPatch2Edge + (1.0 - texAlign) * 0.34, texPatch2N);
        float texPatch2Core = step(uPatch2Edge + 0.09 + (1.0 - texAlign) * 0.34, texPatch2N);
        diffuseColor.rgb = mix(diffuseColor.rgb,
          uPatch2Color * (0.76 + 0.38 * texPatch2Core), texPatch2Mask * uPatch2Amount);
        // Drips: hard columns that start just under a seam/waterline row
        // and stop within ~0.8 units — no free-floating streak fields.
        float dripGate = 0.0;
        dripGate = max(dripGate, step(wy, 2.75) * step(1.95, wy));
        dripGate = max(dripGate, step(wy, 3.70) * step(2.90, wy));
        dripGate = max(dripGate, step(wy, 4.65) * step(3.85, wy));
        dripGate = max(dripGate, step(wy, 5.45) * step(4.70, wy));
        dripGate *= 1.0 - uPatchAlign;
        float texStreakN = texFbm(vec3(vTexWorld.x * uStreakScale,
          vTexWorld.y * 0.38, vTexWorld.z * uStreakScale) + 3.7);
        float texStreakMask = step(0.66, texStreakN) * dripGate;
        diffuseColor.rgb = mix(diffuseColor.rgb,
          uStreakColor, texStreakMask * uStreakAmount);
        float texSpeck = step(0.991, texHash(floor(vTexWorld * uSpeckleScale)));
        diffuseColor.rgb = mix(diffuseColor.rgb, uSpeckleColor,
          texSpeck * uSpeckleAmount);
        float texPit = step(0.993, texHash(floor(vTexWorld * uSpeckleScale * 0.63) + 41.0));
        diffuseColor.rgb *= 1.0 - texPit * uSpeckleAmount * 0.35;`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = clamp(roughnessFactor
          + (texMid - 0.5) * uTexRoughVar
          + texPatchMask * uPatchAmount * 0.18, 0.08, 1.0);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        {
          float texH = texGrainRaw * 0.88 + texFine * 0.07; // raw field: no derivative spikes at toon band edges
          vec2 texGrad = vec2(dFdx(texH), dFdy(texH));
          vec3 texSigmaX = dFdx(-vViewPosition);
          vec3 texSigmaY = dFdy(-vViewPosition);
          vec3 texR1 = cross(texSigmaY, normal);
          vec3 texR2 = cross(normal, texSigmaX);
          float texDet = dot(texSigmaX, texR1);
          float texFade = length(vViewPosition) < 18.0 ? 1.0 : length(vViewPosition) < 32.0 ? 0.5 : 0.0;
          vec3 texPerturb = sign(texDet) * (texGrad.x * texR1 + texGrad.y * texR2);
          normal = normalize(abs(texDet) * normal
            - uTexBump * texFade * texPerturb);
        }`);
  };
  // Identical recipes share one compiled program; uniforms stay per material.
  mat.customProgramCacheKey = () => `seabed-tex:${JSON.stringify(o)}`;
  return mat;
}

// Shared surface recipes: warm lit tint against a cool shadow tint is the
// warm/cool contrast the reference sets get from sun + water; patch colours
// are the rust / algae / moss blooms that break up every large surface.
const TEX = {
  // Clean toon read: stepped saturated tint bands carry the surface;
  // rust/algae amounts are halved and edges raised, and the shader gate
  // (above) confines blooms to seams/waterline/bottom or contours.
  hull: { scale: 1.15, amount: 0.95, bump: 0.13, roughVar: 0.24,
    dark: [0.52, 0.78, 0.88], light: [1.28, 1.16, 0.96],
    patch: 0xc05a24, patchAmount: 0.18, patchScale: 1.30, patchEdge: 0.70,
    patch2: 0x35a04e, patch2Amount: 0.16, patch2Scale: 1.75, patch2Edge: 0.72,
    streak: 0x6e3a1e, streakAmount: 0.12, streakScale: 3.1,
    speckle: 0xffe9b8, speckleAmount: 0.055, speckleScale: 18 },
  painted: { scale: 1.6, amount: 0.85, bump: 0.104, roughVar: 0.20,
    dark: [0.58, 0.82, 0.90], light: [1.26, 1.16, 0.98],
    patch: 0xc05a24, patchAmount: 0.1, patchScale: 1.75, patchEdge: 0.74,
    patch2: 0x3da653, patch2Amount: 0.09, patch2Scale: 2.3, patch2Edge: 0.76,
    streak: 0x5e4028, streakAmount: 0.08, streakScale: 3.4,
    speckle: 0xffe9b8, speckleAmount: 0.039, speckleScale: 20 },
  rust: { scale: 2.2, amount: 0.95, bump: 0.208, roughVar: 0.14,
    dark: [0.62, 0.50, 0.46], light: [1.38, 1.10, 0.80],
    patch: 0xd96a28, patchAmount: 0.2, patchScale: 2.7, patchEdge: 0.68,
    patch2: 0x5e3a22, patch2Amount: 0.15, patch2Scale: 3.4, patch2Edge: 0.73,
    speckle: 0xffc478, speckleAmount: 0.066, speckleScale: 24 },
  // Wear discs on the hull: instance colour does the work, shader only
  // breaks it up a little — no second bright bloom on top of the disc.
  patchDisc: { scale: 2.6, amount: 0.55, bump: 0.065, roughVar: 0.10,
    dark: [0.72, 0.78, 0.82], light: [1.16, 1.08, 0.94],
    patch: 0xa84e20, patchAmount: 0.06, patchScale: 3.2, patchEdge: 0.75,
    patch2: 0x2e7d46, patch2Amount: 0.05, patch2Scale: 4.0, patch2Edge: 0.77,
    speckle: 0xffe0a8, speckleAmount: 0.022, speckleScale: 22 },
  wood: { scale: 2.4, amount: 0.92, bump: 0.156, roughVar: 0.16,
    dark: [0.66, 0.60, 0.54], light: [1.32, 1.18, 0.94],
    patch: 0x4d9e4a, patchAmount: 0.1, patchScale: 2.0, patchEdge: 0.75,
    patch2: 0x5e4028, patch2Amount: 0.13, patch2Scale: 3.0, patch2Edge: 0.71,
    streak: 0x543a24, streakAmount: 0.08, streakScale: 5.0,
    speckle: 0xffe2ae, speckleAmount: 0.033, speckleScale: 26 },
  metal: { scale: 2.0, amount: 0.78, bump: 0.117, roughVar: 0.28,
    dark: [0.60, 0.84, 0.92], light: [1.24, 1.14, 0.98],
    patch: 0xc05a24, patchAmount: 0.12, patchScale: 2.6, patchEdge: 0.73,
    patch2: 0x35a06a, patch2Amount: 0.09, patch2Scale: 3.4, patch2Edge: 0.77,
    speckle: 0xfff0c0, speckleAmount: 0.044, speckleScale: 24 },
  sand: { scale: 1.9, amount: 0.98, align: 1, bump: 0.195, roughVar: 0.08,
    dark: [0.48, 0.76, 0.82], light: [1.36, 1.24, 0.88],
    patch: 0x3fae62, patchAmount: 0.12, patchScale: 0.95, patchEdge: 0.74,
    patch2: 0xd99a4a, patch2Amount: 0.11, patch2Scale: 1.35, patch2Edge: 0.76,
    speckle: 0xfff0bc, speckleAmount: 0.077, speckleScale: 28 },
  rock: { scale: 1.7, amount: 0.98, align: 1, bump: 0.234, roughVar: 0.10,
    dark: [0.50, 0.78, 0.86], light: [1.30, 1.20, 0.96],
    patch: 0x3da653, patchAmount: 0.15, patchScale: 1.65, patchEdge: 0.72,
    patch2: 0xc07c3e, patch2Amount: 0.11, patch2Scale: 2.3, patch2Edge: 0.75,
    speckle: 0xffe9b8, speckleAmount: 0.066, speckleScale: 26 },
  organic: { scale: 2.6, amount: 0.92, align: 1, bump: 0.169, roughVar: 0.12,
    dark: [0.54, 0.80, 0.62], light: [1.34, 1.28, 0.90],
    patch: 0x66b83e, patchAmount: 0.15, patchScale: 2.9, patchEdge: 0.71,
    patch2: 0x1f7a4d, patch2Amount: 0.15, patch2Scale: 3.8, patch2Edge: 0.72,
    speckle: 0xfff0b8, speckleAmount: 0.044, speckleScale: 28 },
  // Depth ruler: diagram first, texture barely there.
  tape: { scale: 0.9, amount: 0.32, bump: 0.033, roughVar: 0.06,
    dark: [0.82, 0.94, 0.98], light: [1.12, 1.08, 0.98],
    patch: 0x35a0a8, patchAmount: 0.025, patchScale: 1.6, patchEdge: 0.81,
    patch2: 0x3da653, patch2Amount: 0.02, patch2Scale: 2.2, patch2Edge: 0.83,
    speckle: 0xffffff, speckleAmount: 0.017, speckleScale: 14 },
};

// ------------------------------------------------------------------ palette

function makeMaterials() {
  const std = (color, rough = 0.85, metal = 0.05, extra = {}) => {
    const { tex, ...rest } = extra;
    const mat = new THREE.MeshStandardMaterial({
      color, roughness: rough, metalness: metal, ...rest,
    });
    return tex ? textured(mat, tex) : mat;
  };
  // Warm/cool pairing throughout: deep teal-blue painted steel and water
  // against terracotta rust, warm cream, amber brass and olive algae.
  // Nothing neon, nothing washed grey; every large surface is textured.
  return {
    hull: std(0xffffff, 0.68, 0.22, { vertexColors: true, tex: TEX.hull }),
    hullDark: std(0x0f6e7c, 0.76, 0.18, { tex: TEX.painted }),
    seam: std(0x1e3538, 0.88, 0.14, { tex: TEX.metal }),
    rust: std(0xb85c28, 0.95, 0.02, { tex: TEX.rust }),
    rustDark: std(0x7c421e, 0.97, 0.0, { tex: TEX.rust }),
    cream: std(0xe6d3a8, 0.78, 0.02, { tex: TEX.painted }),
    deckWood: std(0x8a6a44, 0.95, 0.0, { tex: TEX.wood }),
    deckWoodDark: std(0x5f4a32, 0.97, 0.0, { tex: TEX.wood }),
    cabin: std(0xdcc9a0, 0.76, 0.04, { tex: TEX.painted }),
    cabinTrim: std(0x0e7d88, 0.72, 0.12, { tex: TEX.painted }),
    roof: std(0x12808c, 0.82, 0.1, { tex: TEX.painted }),
    funnel: std(0xc95f2a, 0.8, 0.12, { tex: TEX.rust }),
    funnelBand: std(0x2c3436, 0.68, 0.3, { tex: TEX.metal }),
    steel: std(0x8b9a94, 0.5, 0.6, { tex: TEX.metal }),
    steelDark: std(0x3e4f4e, 0.62, 0.5, { tex: TEX.metal }),
    brass: std(0xc09a4e, 0.38, 0.8, { tex: TEX.metal }),
    glassDark: std(0x14424e, 0.22, 0.35, {
      emissive: 0x1d6a72, emissiveIntensity: 0.55, tex: TEX.metal,
    }),
    interiorDark: std(0x24322e, 0.98, 0.0, { tex: TEX.rust }),
    algae: std(0x3fa34e, 0.95, 0.0, { tex: TEX.organic }),
    algaeDark: std(0x22784a, 0.97, 0.0, { tex: TEX.organic }),
    rock: std(0x4d8578, 0.98, 0.0, { tex: TEX.rock }),
    rockDark: std(0x3f554e, 0.98, 0.0, { tex: TEX.rock }),
    siltMound: std(0x9a9678, 1.0, 0.0, { tex: TEX.sand }),
    crate: std(0x9c7c50, 0.95, 0.0, { tex: TEX.wood }),
    crateDark: std(0x74563a, 0.97, 0.0, { tex: TEX.wood }),
    barrel: std(0x1292a0, 0.76, 0.24, { tex: TEX.painted }),
    barrelRust: std(0xc96a2c, 0.92, 0.08, { tex: TEX.rust }),
    rope: std(0xb49a6e, 1.0, 0.0, { tex: TEX.wood }),
    red: std(0xe04a2e, 0.72, 0.05, { tex: TEX.painted }),
    white: std(0xf0e6cc, 0.78, 0.0, { tex: TEX.painted }),
    tape: std(0xffd97a, 0.62, 0.05, { tex: TEX.tape }),
    tapeMark: std(0x0a3d5c, 0.68, 0.05, { tex: TEX.tape }),
    digit: std(0xfff0b8, 0.5, 0.0, { emissive: 0xffd97a, emissiveIntensity: 1.0 }),
    shell: std(0xe8d4b0, 0.82, 0.0, { tex: TEX.organic }),
    starfish: std(0xf07c2e, 0.9, 0.0, { tex: TEX.organic }),
    glowWarm: new THREE.MeshStandardMaterial({
      color: 0xffc06a, emissive: 0xff9426, emissiveIntensity: 3.2, roughness: 0.4,
    }),
  };
}

// ------------------------------------------------------------- hull profile
// Local wreck space: keel y=0, deck y≈5.5, bow +X, camera side +Z.

const HULL_LEN = 17;
const HULL_HALF = HULL_LEN / 2;

function halfWidthAt(x) {
  const bow = smoothstep(4.6, HULL_HALF, x);          // taper to the stem
  const stern = smoothstep(-8.5, -5.6, x);            // transom stays broad
  return 2.35 * (1 - bow * 0.93) * (0.52 + 0.48 * stern);
}
function deckYAt(x) {
  // Sheer: deck rises toward bow and stern.
  return 5.5 + 0.55 * Math.pow(Math.abs(x) / HULL_HALF, 2.4) + (x > 5 ? (x - 5) * 0.1 : 0);
}
function keelYAt(x) {
  const bowLift = smoothstep(4.8, HULL_HALF, x) * 2.6;
  const sternLift = smoothstep(-6.2, -HULL_HALF, x) * 1.15;
  return bowLift + sternLift;
}
// Camera-side (+Z) surface offset at a given height — used to sit seams,
// portholes, hatches and barnacles exactly on the plating.
function sideZAt(x, y) {
  const keel = keelYAt(x);
  const deck = deckYAt(x);
  const t = clamp((y - keel) / (deck - keel), 0, 1);
  return Math.pow(t, 1 / 2.2) * halfWidthAt(x);
}

// ---------------------------------------------------------------- the wreck

function buildWreck(M, rng, anim) {
  const wreck = new THREE.Group();
  wreck.name = 'wreck';

  // --- lofted hull shell, vertex-coloured: rust-red below the old
  // waterline, weathered steel-teal topsides, cream sheer stripe, algae bloom
  // creeping up from the keel, dark silt staining at the very bottom.
  const cRust = new THREE.Color(0xa64e22);
  const cRustHot = new THREE.Color(0xd06c2a);
  const cTeal = new THREE.Color(0x12919b);
  const cTealDeep = new THREE.Color(0x0b5f7c);
  const cCream = new THREE.Color(0xe9d8ac);
  const cAlgae = new THREE.Color(0x35a04e);
  const cAlgaeBright = new THREE.Color(0x7ac94a);
  const cSilt = new THREE.Color(0x5e7d46);
  const cBootTop = new THREE.Color(0x17383c);
  const hullGeo = gridGeometry(104, 38, (u, v, out) => {
    const x = lerp(-HULL_HALF, HULL_HALF, u);
    const s = lerp(-1, 1, v);                       // -1 port deck … +1 stbd deck
    const keel = keelYAt(x);
    const deck = deckYAt(x);
    const y = keel + (deck - keel) * Math.pow(Math.abs(s), 2.2);
    out.set(x, y, s * halfWidthAt(x));
  }, (p, u, v, out) => {
    const deck = deckYAt(p.x);
    if (p.y > deck - 0.42) out.copy(cCream);
    else if (p.y > 2.5) out.lerpColors(cTealDeep, cTeal, clamp((p.y - 2.5) / 2.4, 0, 1));
    else if (p.y > 2.18) out.copy(cBootTop);          // black-teal boot-top band
    else {
      // Below-waterline rust in three hard steps, not a soft blend.
      const rustStep = clamp(0.5 + fnoise(p.x * 1.1, p.y * 1.6) * 0.9, 0, 1);
      out.lerpColors(cRust, cRustHot, Math.round(rustStep * 2) / 2);
    }
    // Rust weep only in the band under the sheer stripe, two hard steps,
    // in columns snapped to the frame seams (x every 1.35 from -7.6).
    const frameX = -7.6 + Math.round((p.x + 7.6) / 1.35) * 1.35;
    const bleedCol = Math.max(0, fnoise(frameX * 3.4, 0.7))
      * clamp(1 - Math.abs(p.x - frameX) / 0.22, 0, 1);
    const bleedBand = clamp(1 - Math.abs(p.y - (deck - 0.85)) / 0.75, 0, 1);
    const bleed = bleedCol * bleedBand;
    out.lerp(cRustHot, bleed > 0.30 ? 0.30 : bleed > 0.16 ? 0.15 : 0);
    // Algae confined to the bottom band (stepped top edge, small quantized
    // variation along x) plus a thin line on the boot-top waterline.
    const algaeTop = 1.05 + Math.round(clamp(
      0.5 + fnoise(p.x * 0.9, 2.2), 0, 1) * 2) * 0.18;
    const algaeAmt = p.y < algaeTop ? (p.y < algaeTop - 0.45 ? 0.42 : 0.24) : 0;
    out.lerp(cAlgae, algaeAmt);
    if (p.y < algaeTop - 0.45) out.lerp(cAlgaeBright, 0.12);
    if (p.y > 2.18 && p.y < 2.34) out.lerp(cAlgae, 0.22);
    if (p.y < 0.85) out.lerp(cSilt, p.y < 0.42 ? 0.62 : 0.34);
    // Strake shading + mottle, quantized to hard toon steps.
    const strake = 0.97 + 0.05 * Math.sign(Math.sin(p.y * 6.4));
    const mottleRaw = 0.92 + 0.14 * fnoise(p.x * 2.6, p.y * 2.2)
      + 0.04 * fnoise(p.x * 7.5, p.y * 6.0);
    const mottle = Math.round(mottleRaw * 10) / 10;
    out.multiplyScalar(strake * mottle);
  }, true);
  const hull = new THREE.Mesh(hullGeo, M.hull);
  hull.castShadow = true;
  hull.receiveShadow = true;
  wreck.add(hull);

  // Transom cap closing the stern.
  const transom = new THREE.Mesh(
    gridGeometry(20, 6, (u, v, out) => {
      const s = lerp(-1, 1, u);
      const keel = keelYAt(-HULL_HALF);
      const deck = deckYAt(-HULL_HALF);
      const y = keel + (deck - keel) * Math.pow(Math.abs(s), 2.2);
      const z = s * halfWidthAt(-HULL_HALF);
      // Fan from the section centroid out to the shell curve closes the stern.
      out.set(-HULL_HALF, lerp(3.9, y, v), lerp(0, z, v));
    }, null, true),
    textured(new THREE.MeshStandardMaterial({
      color: 0x2c5e62, roughness: 0.78, metalness: 0.16, side: THREE.DoubleSide,
    }), TEX.hull),
  );
  transom.castShadow = true;
  transom.receiveShadow = true;
  wreck.add(transom);

  // --- plating seams: longitudinal strakes following the side surface,
  // plus vertical frame seams. Both sides, so an orbit never finds a bare
  // flank; the camera side simply reads first.
  for (const side of [1, -1]) {
    for (const yBand of [1.5, 2.35, 3.3, 4.25, 5.05]) {
      const pts = [];
      for (let x = -8.1; x <= 8.15; x += 0.55) {
        const y = Math.min(yBand, deckYAt(x) - 0.18);
        if (y < keelYAt(x) + 0.25) continue;
        pts.push(new THREE.Vector3(x, y, side * (sideZAt(x, y) + 0.025)));
      }
      if (pts.length > 3) wreck.add(tube(pts, 0.032, M.seam, 72));
    }
    for (let x = -7.6; x <= 7.7; x += 1.35) {
      const pts = [];
      for (let y = keelYAt(x) + 0.35; y <= deckYAt(x) - 0.15; y += 0.45) {
        pts.push(new THREE.Vector3(x, y, side * (sideZAt(x, y) + 0.022)));
      }
      if (pts.length > 3) wreck.add(tube(pts, 0.026, M.seam, 24));
    }
  }

  // Rubbing strake along the sheer, both sides.
  for (const side of [1, -1]) {
    const pts = [];
    for (let x = -8.3; x <= 8.35; x += 0.5) {
      pts.push(new THREE.Vector3(x, deckYAt(x) - 0.05, side * (halfWidthAt(x) + 0.05)));
    }
    wreck.add(tube(pts, 0.09, M.deckWoodDark, 72));
  }

  // --- deck: plank strips laid across the sheer, instanced, with gaps and
  // tone variation so it reads as timber, not a slab.
  const plankTr = [];
  const plankCol = [];
  const cPlank = new THREE.Color();
  for (let x = -8.15; x <= 8.2; x += 0.42) {
    const w = halfWidthAt(x) * 2 - 0.12;
    if (w < 0.35) continue;
    plankTr.push({
      x, y: deckYAt(x) + 0.03, z: 0,
      sx: 0.36, sy: 0.09, sz: w,
      rz: Math.atan2(deckYAt(x + 0.2) - deckYAt(x - 0.2), 0.4),
    });
    cPlank.setHSL(0.075 + rng() * 0.02, 0.38 + rng() * 0.16, 0.26 + rng() * 0.13);
    plankCol.push(cPlank.clone());
  }
  const planks = instanced(
    new THREE.BoxGeometry(1, 1, 1),
    textured(new THREE.MeshStandardMaterial({ roughness: 0.96, metalness: 0 }), TEX.wood),
    plankTr, plankCol,
  );
  wreck.add(planks);

  // --- bulwark walls + cap rail + stanchions, both sides and across stern.
  for (const side of [1, -1]) {
    const wall = new THREE.Mesh(
      gridGeometry(64, 1, (u, v, out) => {
        const x = lerp(-8.25, 8.35, u);
        out.set(x, deckYAt(x) + v * 0.78, side * (halfWidthAt(x) - 0.06 - v * 0.05));
      }, null, side > 0),
      textured(new THREE.MeshStandardMaterial({
        color: 0x337276, roughness: 0.78, metalness: 0.12, side: THREE.DoubleSide,
      }), TEX.painted),
    );
    wall.castShadow = true;
    wall.receiveShadow = true;
    wreck.add(wall);

    const railPts = [];
    for (let x = -8.25; x <= 8.35; x += 0.5) {
      railPts.push(new THREE.Vector3(x, deckYAt(x) + 0.84, side * (halfWidthAt(x) - 0.11)));
    }
    wreck.add(tube(railPts, 0.055, M.steelDark, 72));

    const postTr = [];
    for (let x = -7.9; x <= 8.1; x += 1.15) {
      postTr.push({ x, y: deckYAt(x) + 0.42, z: side * (halfWidthAt(x) - 0.11), sx: 0.07, sy: 0.84, sz: 0.07 });
    }
    wreck.add(instanced(new THREE.BoxGeometry(1, 1, 1), M.steelDark, postTr));
  }

  // --- portholes along the camera side; one burns warm (the air pocket),
  // the rest are dark glass. Brass rings, bolt heads, a drip stain below.
  const portholeY = 4.35;
  const portholes = [
    { x: -6.4, lit: false }, { x: -4.9, lit: false },
    { x: 2.1, lit: true },
    { x: 3.9, lit: false }, { x: 5.7, lit: false },
  ];
  const boltTr = [];
  let glowLocal = null;
  for (const ph of portholes) {
    const z = sideZAt(ph.x, portholeY);
    const g = new THREE.Group();
    g.position.set(ph.x, portholeY, z + 0.07);
    g.rotation.x = -0.2;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.075, 10, 28), M.brass);
    ring.castShadow = true;
    g.add(ring);
    const glass = new THREE.Mesh(
      new THREE.CircleGeometry(0.325, 28),
      ph.lit ? M.glowWarm : M.glassDark,
    );
    glass.position.z = 0.015;
    g.add(glass);
    if (ph.lit) {
      // Bright core + halo disc so the glow reads at extreme-wide distance.
      const core = new THREE.Mesh(new THREE.CircleGeometry(0.19, 24),
        new THREE.MeshBasicMaterial({ color: 0xffe9b8 }));
      core.position.z = 0.03;
      g.add(core);
      // Hard comic glow ring (stepped opacity in update), no soft halo disc.
      const halo = new THREE.Mesh(new THREE.RingGeometry(0.47, 0.63, 28),
        new THREE.MeshBasicMaterial({
          color: 0xffa03c, transparent: true, opacity: 0.55,
          side: THREE.DoubleSide, depthWrite: false,
        }));
      halo.name = 'ray-porthole-glow-ring';
      halo.position.z = 0.06;
      g.add(halo);
      anim.halo = halo;
      glowLocal = new THREE.Vector3(ph.x, portholeY, z + 0.1);
    }
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      boltTr.push({
        x: ph.x + Math.cos(a) * 0.42, y: portholeY + Math.sin(a) * 0.42,
        z: z + 0.05, s: 0.045,
      });
    }
    // Tidy rust weep straight below the ring, stopping at the seam row.
    const weep = box(0.13, 0.68, 0.02, M.rustDark, ph.x, portholeY - 0.66, sideZAt(ph.x, portholeY - 0.66) + 0.03);
    weep.name = 'rust-weep-seam';
    weep.castShadow = false;
    wreck.add(weep);
    const weepAlgae = box(0.07, 0.44, 0.02, M.algaeDark, ph.x + 0.13, portholeY - 0.55, sideZAt(ph.x, portholeY - 0.55) + 0.035);
    weepAlgae.name = 'algae-weep-seam';
    weepAlgae.castShadow = false;
    wreck.add(weepAlgae);
    wreck.add(g);
  }
  wreck.add(instanced(new THREE.SphereGeometry(1, 8, 6), M.steelDark, boltTr));

  // Far-side portholes, dark, for silhouette honesty.
  for (const x of [-5.6, -3.4, 0.4, 3.2, 5.4]) {
    const z = sideZAt(x, portholeY);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.075, 10, 24), M.brass);
    ring.position.set(x, portholeY, -z - 0.03);
    ring.castShadow = true;
    wreck.add(ring);
    const glass = new THREE.Mesh(new THREE.CircleGeometry(0.325, 24), M.glassDark);
    glass.position.set(x, portholeY, -z - 0.045);
    glass.rotation.y = Math.PI;
    wreck.add(glass);
  }

  // --- cutaway: a hull panel removed amidships on the camera side. The
  // opening is a recessed, warm-lit interior — back wall, a waterline part
  // way up, a bunk and a hanging lamp — framed by cut plate edges with
  // rivets. The removed panel itself leans in the silt below (added by the
  // seabed scatter, which knows the ground height).
  const cut = { x: -1.55, y: 3.15, w: 3.5, h: 2.55 };
  const cutZ = sideZAt(cut.x, cut.y);
  const cutGroup = new THREE.Group();
  cutGroup.position.set(cut.x, cut.y, cutZ + 0.1);
  cutGroup.rotation.x = -0.3;
  const cavity = box(cut.w, cut.h, 0.1,
    textured(new THREE.MeshStandardMaterial({
      color: 0xa8743c, emissive: 0xc9741e, emissiveIntensity: 1.05, roughness: 0.9,
    }), TEX.wood), 0, 0, 0);
  cavity.castShadow = false;
  cutGroup.add(cavity);
  // Interior side walls of the recess.
  cutGroup.add(box(0.1, cut.h, 0.34, M.interiorDark, -cut.w / 2, 0, 0.14));
  cutGroup.add(box(0.1, cut.h, 0.34, M.interiorDark, cut.w / 2, 0, 0.14));
  cutGroup.add(box(cut.w, 0.1, 0.34, M.interiorDark, 0, cut.h / 2, 0.14));
  cutGroup.add(box(cut.w, 0.1, 0.34, M.interiorDark, 0, -cut.h / 2, 0.14));
  // Trapped water inside: dark plane with a bright meniscus line.
  const trapped = new THREE.Mesh(
    new THREE.PlaneGeometry(cut.w - 0.15, 0.95),
    textured(new THREE.MeshStandardMaterial({
      color: 0x17525e, roughness: 0.16, metalness: 0.12,
      emissive: 0x2a7a80, emissiveIntensity: 0.6, transparent: true, opacity: 0.94,
    }), TEX.metal),
  );
  trapped.position.set(0, -cut.h / 2 + 0.48, 0.09);
  cutGroup.add(trapped);
  const meniscus = box(cut.w - 0.15, 0.045, 0.03,
    new THREE.MeshBasicMaterial({ color: 0xd8f0dc }), 0, -cut.h / 2 + 0.97, 0.12);
  meniscus.castShadow = false;
  cutGroup.add(meniscus);
  anim.meniscus = meniscus;
  // Bunk + small table silhouettes against the warm wall.
  cutGroup.add(box(1.7, 0.14, 0.16, M.deckWoodDark, -0.75, -0.18, 0.1));
  cutGroup.add(box(1.7, 0.3, 0.08, M.deckWoodDark, -0.75, 0.05, 0.07));
  cutGroup.add(box(0.8, 0.08, 0.16, M.deckWoodDark, 1.05, -0.42, 0.1));
  cutGroup.add(box(0.08, 0.55, 0.08, M.deckWoodDark, 0.72, -0.72, 0.1));
  cutGroup.add(box(0.08, 0.55, 0.08, M.deckWoodDark, 1.38, -0.72, 0.1));
  // Hanging lamp, swinging gently in update().
  const lampPivot = new THREE.Group();
  lampPivot.position.set(0.25, cut.h / 2 - 0.05, 0.16);
  lampPivot.add(cyl(0.018, 0.018, 0.5, M.steelDark, 0, -0.25, 0, 6));
  const lampShade = cyl(0.07, 0.2, 0.18, M.cabinTrim, 0, -0.55, 0, 16);
  lampPivot.add(lampShade);
  const lampBulb = ball(0.09, M.glowWarm, 0, -0.66, 0, 14, 10);
  lampBulb.castShadow = false;
  lampPivot.add(lampBulb);
  cutGroup.add(lampPivot);
  anim.lampPivot = lampPivot;
  wreck.add(cutGroup);

  // Cut plate frame: four bent-edge strips standing proud of the hull,
  // riveted, with a torn diagonal corner.
  const frameZ = sideZAt(cut.x, cut.y) + 0.3;
  const frameMat = M.rust;
  const frameTopY = cut.y + cut.h / 2 + 0.08;
  const frameBotY = cut.y - cut.h / 2 - 0.08;
  wreck.add(box(cut.w + 0.3, 0.22, 0.12, frameMat, cut.x, frameTopY, sideZAt(cut.x, frameTopY) + 0.24));
  wreck.add(box(cut.w + 0.3, 0.22, 0.12, frameMat, cut.x, frameBotY, sideZAt(cut.x, frameBotY) + 0.24));
  const frameL = box(0.22, cut.h + 0.3, 0.12, frameMat, cut.x - cut.w / 2 - 0.08, cut.y, frameZ);
  const frameR = box(0.22, cut.h + 0.3, 0.12, frameMat, cut.x + cut.w / 2 + 0.08, cut.y, frameZ);
  frameL.rotation.x = -0.3;
  frameR.rotation.x = -0.3;
  wreck.add(frameL, frameR);
  const rivetTr = [];
  for (let i = 0; i <= 10; i++) {
    const x = cut.x - cut.w / 2 + (i / 10) * cut.w;
    rivetTr.push({ x, y: frameTopY, z: sideZAt(cut.x, frameTopY) + 0.32, s: 0.04 });
    rivetTr.push({ x, y: frameBotY, z: sideZAt(cut.x, frameBotY) + 0.32, s: 0.04 });
  }
  for (let i = 0; i <= 7; i++) {
    const y = cut.y - cut.h / 2 + (i / 7) * cut.h;
    rivetTr.push({ x: cut.x - cut.w / 2 - 0.08, y, z: frameZ + 0.07, s: 0.04 });
    rivetTr.push({ x: cut.x + cut.w / 2 + 0.08, y, z: frameZ + 0.07, s: 0.04 });
  }
  wreck.add(instanced(new THREE.SphereGeometry(1, 8, 6), M.steelDark, rivetTr));

  // --- side hatch (the diver's way in): round coaming on the camera side,
  // door swung open and hanging, dark throat behind it.
  const hatch = { x: 3.35, y: 2.75 };
  const hatchZ = sideZAt(hatch.x, hatch.y);
  const hatchGroup = new THREE.Group();
  hatchGroup.position.set(hatch.x, hatch.y, hatchZ + 0.12);
  hatchGroup.rotation.x = -0.22;
  const coaming = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.11, 12, 36), M.steelDark);
  coaming.castShadow = true;
  hatchGroup.add(coaming);
  const throat = new THREE.Mesh(new THREE.CircleGeometry(0.78, 36), M.interiorDark);
  throat.position.z = 0.0;
  hatchGroup.add(throat);
  const throatGlow = new THREE.Mesh(new THREE.CircleGeometry(0.4, 24),
    textured(new THREE.MeshStandardMaterial({
      color: 0x4a3420, emissive: 0xa8621c, emissiveIntensity: 1.15, roughness: 1,
    }), TEX.rust));
  throatGlow.position.set(0.12, -0.18, 0.02);
  hatchGroup.add(throatGlow);
  // Open door: disc + rim + wheel handle, hinged at the left edge, swung
  // out toward camera and dropped a little on tired hinges.
  const doorPivot = new THREE.Group();
  doorPivot.position.set(-0.82, 0.05, 0.1);
  doorPivot.rotation.y = -1.95;
  doorPivot.rotation.z = 0.14;
  const door = cyl(0.74, 0.74, 0.09, M.cabinTrim, 0.78, 0, 0, 36);
  door.rotation.x = Math.PI / 2;
  doorPivot.add(door);
  const doorRim = new THREE.Mesh(new THREE.TorusGeometry(0.74, 0.05, 10, 36), M.steelDark);
  doorRim.position.set(0.78, 0, 0.05);
  doorRim.castShadow = true;
  doorPivot.add(doorRim);
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.04, 8, 24), M.red);
  wheel.position.set(0.78, 0, 0.16);
  wheel.castShadow = true;
  doorPivot.add(wheel);
  for (let i = 0; i < 3; i++) {
    const spoke = box(0.56, 0.05, 0.04, M.red, 0.78, 0, 0.16);
    spoke.rotation.z = (i / 3) * Math.PI;
    doorPivot.add(spoke);
  }
  hatchGroup.add(doorPivot);
  anim.hatchDoor = doorPivot;
  // Ladder rungs under the hatch, down the hull side.
  for (let i = 0; i < 3; i++) {
    const y = hatch.y - 1.05 - i * 0.55;
    const rung = cyl(0.035, 0.035, 0.7, M.steel, hatch.x, y, sideZAt(hatch.x, y) + 0.16, 8);
    rung.rotation.z = Math.PI / 2;
    wreck.add(rung);
  }
  wreck.add(hatchGroup);

  // --- wheelhouse aft: cabin block, window band with frames, roof slab,
  // door, and the life ring on its camera-side wall.
  const wh = new THREE.Group();
  const whX = -4.7;
  const whDeck = deckYAt(whX);
  wh.position.set(whX, whDeck, 0);
  wh.add(box(2.9, 2.35, 3.1, M.cabin, 0, 1.18, 0));
  wh.add(box(3.15, 0.16, 3.35, M.cabinTrim, 0, 2.42, 0));       // roof slab
  wh.add(box(3.0, 0.3, 3.2, M.cabinTrim, 0, 0.15, 0));          // skirt
  // Window band: front (facing bow, +X) and camera side (+Z).
  for (let i = -1; i <= 1; i++) {
    wh.add(box(0.06, 0.78, 0.78, M.glassDark, 1.47, 1.72, i * 0.95));
    wh.add(box(0.1, 0.92, 0.1, M.cabinTrim, 1.47, 1.72, i * 0.95 - 0.44));
  }
  wh.add(box(0.1, 0.92, 0.1, M.cabinTrim, 1.47, 1.72, 1.39));
  for (let i = 0; i < 3; i++) {
    wh.add(box(0.72, 0.78, 0.06, M.glassDark, -0.95 + i * 0.95, 1.72, 1.57));
    wh.add(box(0.1, 0.92, 0.1, M.cabinTrim, -1.4 + i * 0.95, 1.72, 1.57));
  }
  wh.add(box(0.1, 0.92, 0.1, M.cabinTrim, 1.42, 1.72, 1.57));
  // Door on the camera side, ajar.
  const whDoor = box(0.78, 1.85, 0.07, M.cabinTrim, 1.05, 0.95, 1.72);
  whDoor.rotation.y = 0.5;
  wh.add(whDoor);
  wh.add(ball(0.055, M.brass, 0.78, 0.95, 1.86, 10, 8));
  // Searchlight + horn on the roof, both dead and silted.
  wh.add(cyl(0.09, 0.13, 0.5, M.steelDark, 0.9, 2.75, 0.7, 12));
  const lampCan = cyl(0.3, 0.34, 0.45, M.steelDark, 0.9, 3.05, 0.7, 18);
  lampCan.rotation.z = Math.PI / 2 - 0.35;
  wh.add(lampCan);
  const horn = cyl(0.05, 0.17, 0.7, M.brass, -0.4, 2.85, -0.6, 14);
  horn.rotation.z = Math.PI / 2 + 0.18;
  wh.add(horn);
  // Life ring: white torus with four red arc segments, hung on the wall.
  const ringGroup = new THREE.Group();
  ringGroup.position.set(-0.55, 0.85, 1.66);
  const ringBase = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.14, 12, 36), M.white);
  ringBase.castShadow = true;
  ringGroup.add(ringBase);
  for (let i = 0; i < 4; i++) {
    const arc = new THREE.Mesh(
      new THREE.TorusGeometry(0.46, 0.145, 12, 10, 0.85), M.red,
    );
    arc.rotation.z = i * (Math.PI / 2) + 0.36;
    arc.castShadow = true;
    ringGroup.add(arc);
  }
  wh.add(ringGroup);
  wreck.add(wh);

  // --- funnel behind the wheelhouse, leaning with the roll, soot cap,
  // whistle pipes. (Local tilt adds to the wreck's own roll.)
  const funnel = new THREE.Group();
  funnel.position.set(-6.9, deckYAt(-6.9), -0.2);
  funnel.rotation.z = 0.1;
  funnel.add(cyl(0.62, 0.72, 0.5, M.cabinTrim, 0, 0.25, 0, 24));
  funnel.add(cyl(0.55, 0.6, 2.5, M.funnel, 0, 1.7, 0, 24));
  funnel.add(cyl(0.57, 0.57, 0.55, M.funnelBand, 0, 2.85, 0, 24));
  funnel.add(cyl(0.5, 0.55, 0.14, M.interiorDark, 0, 3.14, 0, 24));
  funnel.add(cyl(0.07, 0.07, 1.1, M.brass, 0.72, 1.15, 0.25, 10));
  funnel.add(cyl(0.05, 0.05, 0.85, M.brass, 0.72, 1.0, -0.15, 10));
  wreck.add(funnel);

  // --- galley hatch beside the wheelhouse: low coaming, lid propped open,
  // vent cowl. This is where Harrison's steam used to come from.
  const galley = new THREE.Group();
  galley.position.set(-2.55, deckYAt(-2.55), 0.85);
  galley.add(box(1.25, 0.5, 1.25, M.cabinTrim, 0, 0.25, 0));
  galley.add(box(1.05, 0.08, 1.05, M.interiorDark, 0, 0.52, 0));
  const galleyLid = box(1.2, 0.09, 1.2, M.deckWood, -0.62, 0.95, 0);
  galleyLid.rotation.z = 1.05;
  galley.add(galleyLid);
  galley.add(rod(new THREE.Vector3(0.45, 0.5, 0.45), new THREE.Vector3(-0.15, 1.25, 0.45), 0.03, M.steelDark));
  const cowl = cyl(0.16, 0.2, 0.85, M.cabinTrim, 0.95, 0.42, -0.7, 14);
  galley.add(cowl);
  const cowlMouth = ball(0.27, M.cabinTrim, 0.95, 0.95, -0.7, 16, 12);
  cowlMouth.scale.set(1, 0.82, 1);
  galley.add(cowlMouth);
  wreck.add(galley);

  // --- main cargo hatch amidships: coaming, plank lids, one lid slid
  // half off and tilted into the hold.
  const cargo = new THREE.Group();
  cargo.position.set(0.9, deckYAt(0.9), 0);
  cargo.add(box(3.1, 0.55, 2.5, M.steelDark, 0, 0.27, 0));
  cargo.add(box(2.85, 0.1, 2.25, M.interiorDark, 0, 0.56, 0));
  for (let i = 0; i < 3; i++) {
    cargo.add(box(0.92, 0.12, 2.35, i % 2 ? M.deckWoodDark : M.deckWood, -0.98 + i * 0.98, 0.66, 0));
  }
  const slidLid = box(0.92, 0.12, 2.35, M.deckWood, 1.75, 0.35, 0.55);
  slidLid.rotation.set(0.22, 0.3, -0.5);
  cargo.add(slidLid);
  wreck.add(cargo);

  // --- mast: stepped on the foredeck, fallen forward and to camera side,
  // boom snapped, rigging sagging to the bulwark in catenary tubes.
  const mastBase = new THREE.Vector3(5.1, deckYAt(5.1), 0);
  wreck.add(cyl(0.34, 0.44, 0.6, M.steelDark, mastBase.x, mastBase.y + 0.3, 0, 16));
  const mastDir = new THREE.Vector3(0.78, 0.42, 0.46).normalize();
  const mastTop = mastBase.clone().addScaledVector(mastDir, 6.4);
  mastTop.y += 0.5;
  wreck.add(rod(mastBase.clone().add(new THREE.Vector3(0, 0.5, 0)), mastTop, 0.13, M.deckWoodDark));
  const mastMid = mastBase.clone().lerp(mastTop, 0.55);
  const boomEnd = mastMid.clone().add(new THREE.Vector3(-2.4, -1.5, 1.3));
  wreck.add(rod(mastMid, boomEnd, 0.08, M.deckWoodDark));
  wreck.add(ball(0.16, M.brass, mastTop.x, mastTop.y, mastTop.z, 12, 10));
  const rig = (from, to, sag) => {
    const mid = from.clone().lerp(to, 0.5);
    mid.y -= sag;
    wreck.add(tube([from, mid, to], 0.022, M.steelDark, 28));
  };
  rig(mastTop, new THREE.Vector3(8.25, deckYAt(8.25) + 0.8, 0.15), 0.5);
  rig(mastTop, new THREE.Vector3(2.2, deckYAt(2.2) + 0.85, 2.15), 0.9);
  rig(mastTop, new THREE.Vector3(2.2, deckYAt(2.2) + 0.85, -2.15), 0.9);
  rig(boomEnd, new THREE.Vector3(0.4, deckYAt(0.4) + 0.85, 2.2), 0.7);

  // --- deck clutter that survived: crates, barrels, rope coil, bollards,
  // a winch at the bow, name board on the bow flare.
  const crateAt = (x, z, s, ry, tilt = 0) => {
    const g = new THREE.Group();
    g.position.set(x, deckYAt(x) + s / 2 + 0.05, z);
    g.rotation.set(tilt, ry, tilt * 0.6);
    g.add(box(s, s, s, M.crate));
    g.add(box(s * 1.04, s * 0.16, s * 1.04, M.crateDark, 0, s * 0.36, 0));
    g.add(box(s * 1.04, s * 0.16, s * 1.04, M.crateDark, 0, -s * 0.36, 0));
    const brace = box(s * 0.14, s * 1.18, 0.04, M.crateDark, 0, 0, s / 2 + 0.02);
    brace.rotation.z = 0.72;
    g.add(brace);
    wreck.add(g);
    return g;
  };
  crateAt(3.3, -1.15, 0.95, 0.3);
  crateAt(3.35, -1.1, 0.7, -0.2).position.y += 0.85;
  crateAt(-1.9, -1.35, 0.85, 0.9, 0.1);
  crateAt(6.6, 0.75, 0.8, 0.5, 0.16);

  const barrelAt = (parent, x, y, z, mat, fallen = false) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    if (fallen) g.rotation.set(Math.PI / 2 - 0.12, 0, rng() * TAU);
    const body = cyl(0.34, 0.34, 0.95, mat, 0, 0, 0, 18);
    body.scale.set(1, 1, 1);
    g.add(body);
    const belly = ball(0.37, mat, 0, 0, 0, 18, 12);
    belly.scale.set(1, 1.15, 1);
    g.add(belly);
    for (const hy of [-0.32, 0, 0.32]) {
      const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.365, 0.028, 8, 24), M.steelDark);
      hoop.rotation.x = Math.PI / 2;
      hoop.position.y = hy;
      hoop.castShadow = true;
      g.add(hoop);
    }
    parent.add(g);
    return g;
  };
  barrelAt(wreck, 4.35, deckYAt(4.35) + 0.52, 1.25, M.barrel);
  barrelAt(wreck, 4.95, deckYAt(4.95) + 0.52, 0.95, M.barrelRust);
  barrelAt(wreck, -3.3, deckYAt(-3.3) + 0.52, -1.5, M.barrel);
  barrelAt(wreck, 6.1, deckYAt(6.1) + 0.4, -0.55, M.barrelRust, true);

  // Rope coil on the foredeck.
  for (let i = 0; i < 3; i++) {
    const coil = new THREE.Mesh(
      new THREE.TorusGeometry(0.52 - i * 0.09, 0.085, 9, 30), M.rope,
    );
    coil.rotation.x = Math.PI / 2;
    coil.position.set(5.9, deckYAt(5.9) + 0.14 + i * 0.15, 1.15);
    coil.castShadow = true;
    coil.receiveShadow = true;
    wreck.add(coil);
  }
  // Bollards fore and aft.
  for (const [bx, bz] of [[7.3, 0.85], [7.3, -0.85], [-7.6, 0.8], [-7.6, -0.8]]) {
    wreck.add(cyl(0.11, 0.13, 0.62, M.steelDark, bx, deckYAt(bx) + 0.36, bz, 12));
    wreck.add(cyl(0.17, 0.17, 0.1, M.steelDark, bx, deckYAt(bx) + 0.68, bz, 12));
  }
  // Anchor winch at the bow.
  const winch = new THREE.Group();
  winch.position.set(6.85, deckYAt(6.85), 0);
  winch.add(box(0.9, 0.55, 1.15, M.steelDark, 0, 0.3, 0));
  const drum = cyl(0.3, 0.3, 0.95, M.rust, 0, 0.78, 0, 18);
  drum.rotation.x = Math.PI / 2;
  winch.add(drum);
  for (const dz of [-0.52, 0.52]) {
    const flange = cyl(0.44, 0.44, 0.08, M.steelDark, 0, 0.78, dz, 20);
    flange.rotation.x = Math.PI / 2;
    winch.add(flange);
  }
  wreck.add(winch);
  // Name board on the bow flare (blank board; letters belong to the dawn
  // state close-up, here it is silt-filmed).
  const board = box(1.7, 0.42, 0.07, M.cabinTrim, 6.9, 5.15, sideZAt(6.9, 5.15) + 0.1);
  board.rotation.y = -0.42;
  board.rotation.z = 0.1;
  wreck.add(board);

  // --- barnacle crust in tidy colonies ON the structure: cluster centres
  // sit on a strake seam row / the waterline / the bottom band and near a
  // frame seam, members hug that line. Volcano cones, dark mouth dot.
  const barnTr = [];
  const barnCol = [];
  const mouthTr = [];
  const cBarn = new THREE.Color();
  const clearOfFittings = (x, y, side) => side < 0 || (
    !(Math.abs(x - cut.x) < 2.05 && Math.abs(y - cut.y) < 1.65) &&
    Math.hypot(x - hatch.x, y - hatch.y) > 1.2 &&
    portholes.every((ph) => Math.hypot(x - ph.x, y - portholeY) > 0.62));
  const seamRows = [0.70, 1.50, 2.35, 3.30, 4.25]; // bottom, strakes, waterline
  for (const side of [1, -1]) {
    for (let c = 0; c < 34; c++) {
      // Centre on a seam row (weighted low) at a frame-seam x.
      const rowPick = Math.min(seamRows.length - 1,
        Math.floor(Math.pow(rng(), 1.5) * seamRows.length));
      const cy = seamRows[rowPick] + (rng() - 0.5) * 0.10;
      const cx = -7.6 + Math.floor(rng() * 12) * 1.35 + (rng() - 0.5) * 0.36;
      const members = 4 + Math.floor(rng() * 7);
      for (let i = 0; i < members; i++) {
        const x = cx + (rng() - 0.5) * 0.52;
        const y = cy + (rng() - 0.5) * 0.24;
        if (y < 0.3 || y > deckYAt(x) - 0.45) continue;
        if (!clearOfFittings(x, y, side)) continue;
        const r = 0.045 + rng() * 0.095;
        barnTr.push({
          x, y, z: side * (sideZAt(x, y) + 0.035),
          sx: r, sy: r * (0.8 + rng() * 0.4), sz: r * 0.62,
          rx: side > 0 ? Math.PI / 2 : -Math.PI / 2,
        });
        const tone = rng();
        if (tone < 0.5) cBarn.setHSL(0.11, 0.28, 0.55 + rng() * 0.2);
        else if (tone < 0.75) cBarn.setHSL(0.02, 0.30, 0.52 + rng() * 0.16);
        else cBarn.setHSL(0.26, 0.24, 0.36 + rng() * 0.18);
        barnCol.push(cBarn.clone());
        mouthTr.push({
          x, y, z: side * (sideZAt(x, y) + 0.035 + r * 0.55),
          sx: r * 0.38, sy: r * 0.38, sz: r * 0.2,
        });
      }
    }
  }
  const barnacles = instanced(
    new THREE.CylinderGeometry(0.42, 1, 1, 9),
    textured(new THREE.MeshStandardMaterial({ roughness: 1 }), TEX.organic),
    barnTr, barnCol,
  );
  barnacles.name = 'barnacle-seam-clusters';
  barnacles.castShadow = false;
  wreck.add(barnacles);
  const barnMouths = instanced(
    new THREE.SphereGeometry(1, 7, 5), M.interiorDark, mouthTr,
  );
  barnMouths.name = 'barnacle-seam-mouths';
  barnMouths.castShadow = false;
  wreck.add(barnMouths);

  // --- rust/algae wear as small seam-aligned strips: flattened discs
  // stretched ALONG a strake/waterline/bottom row (never scattered, never
  // rotated off the seam), punchy and dark enough to read at phone size.
  const patchTr = [];
  const patchCol = [];
  const cPatch = new THREE.Color();
  const patchRows = [0.70, 1.50, 2.34, 3.30, 4.25, 5.05];
  for (const side of [1, -1]) {
    for (let i = 0; i < 30; i++) {
      const rowPick = Math.min(patchRows.length - 1,
        Math.floor(Math.pow(rng(), 1.35) * patchRows.length));
      const y = patchRows[rowPick] + (rng() - 0.5) * 0.14;
      const x = -7.6 + Math.floor(rng() * 12) * 1.35 + (rng() - 0.5) * 0.8;
      if (y > deckYAt(x) - 0.35) continue;
      if (!clearOfFittings(x, y, side)) continue;
      const r = 0.06 + Math.pow(rng(), 2) * 0.15;
      patchTr.push({
        x, y, z: side * (sideZAt(x, y) + 0.008),
        sx: r * (1.7 + rng() * 1.1), sy: r * (0.42 + rng() * 0.25), sz: 0.018,
        rz: (rng() - 0.5) * 0.12,
      });
      const kind = rng();
      if (y < 2.6 && kind < 0.55) cPatch.setHSL(0.30 + rng() * 0.06, 0.62, 0.25 + rng() * 0.11);
      else if (kind < 0.82) cPatch.setHSL(0.045 + rng() * 0.025, 0.74, 0.29 + rng() * 0.11);
      else cPatch.setHSL(0.42, 0.56, 0.23 + rng() * 0.09);
      patchCol.push(cPatch.clone());
    }
  }
  const hullPatches = instanced(
    new THREE.SphereGeometry(1, 11, 8),
    textured(new THREE.MeshStandardMaterial({ roughness: 0.97 }), TEX.patchDisc),
    patchTr, patchCol,
  );
  hullPatches.name = 'rust-algae-seam-patches';
  hullPatches.castShadow = false;
  wreck.add(hullPatches);

  // --- rivet rows along every strake seam, both flanks: the dotted rhythm
  // that makes plating read as built, not moulded.
  const rivetRowTr = [];
  const rivetRowCol = [];
  const cRivet = new THREE.Color();
  for (const side of [1, -1]) {
    for (const yBand of [1.5, 2.35, 3.3, 4.25, 5.05]) {
      for (let x = -7.9; x <= 8.0; x += 0.52) {
        const y = Math.min(yBand + 0.13, deckYAt(x) - 0.3);
        if (y < keelYAt(x) + 0.4) continue;
        if (!clearOfFittings(x, y, side)) continue;
        rivetRowTr.push({
          x, y, z: side * (sideZAt(x, y) + 0.035), s: 0.038 + rng() * 0.014,
        });
        cRivet.setHSL(0.06, 0.3 + rng() * 0.3, 0.22 + rng() * 0.16);
        rivetRowCol.push(cRivet.clone());
      }
    }
  }
  const rivetRows = instanced(
    new THREE.SphereGeometry(1, 7, 5),
    textured(new THREE.MeshStandardMaterial({ roughness: 0.8, metalness: 0.3 }), TEX.metal),
    rivetRowTr, rivetRowCol,
  );
  rivetRows.name = 'rivet-seam-rows';
  rivetRows.castShadow = false;
  wreck.add(rivetRows);

  return { wreck, glowLocal, hatchLocal: new THREE.Vector3(hatch.x, hatch.y, hatchZ + 0.15), cut };
}

// ------------------------------------------------------------------ seabed

function seabedHeight(x, z) {
  // Dune field, flattened into a depression where the hull rests, rising
  // gently toward the back so the wreck sits in a shallow bowl.
  let h = fnoise(x * 0.5, z * 0.5) * 0.55 + fnoise(x * 0.16 + 7, z * 0.16) * 0.9;
  h += smoothstep(-6, -18, z) * 1.6;
  h += smoothstep(14, 30, Math.abs(x)) * 1.1;
  const hullDist = Math.hypot(Math.max(Math.abs(x) - 7.6, 0), z * 1.15);
  const depression = Math.exp(-(hullDist * hullDist) / 7.5);
  h = lerp(h, -0.42, depression * 0.92);
  // Foreground stays low so it never swallows the wreck.
  h *= 1 - smoothstep(6, 14, z) * 0.45;
  return h;
}

function buildSeabedFloor(M, rng, anim) {
  const group = new THREE.Group();
  group.name = 'seabed-floor';

  const cSand = new THREE.Color(0xd9b96e);
  const cSandDark = new THREE.Color(0x3d7d6e);
  const cSandPale = new THREE.Color(0xf2dc9a);
  const cTealShade = new THREE.Color(0x0e6e7c);
  const cOchre = new THREE.Color(0xd99a4a);
  const cAlgaeSand = new THREE.Color(0x3fa34e);
  const floorGeo = gridGeometry(110, 64, (u, v, out) => {
    const x = lerp(-42, 42, u);
    const z = lerp(-24, 22, v);
    out.set(x, seabedHeight(x, z), z);
  }, (p, u, v, out) => {
    const nRaw = fnoise(p.x * 0.9, p.z * 0.9) * 0.5 + 0.5;
    out.lerpColors(cSandDark, cSand, Math.round(clamp(nRaw, 0, 1) * 4) / 4);
    if (p.y > 0.45) out.lerp(cSandPale, p.y > 0.95 ? 0.55 : 0.30);
    // Ochre/algae only as hard stepped drifts along height contours.
    const contour = Math.abs(((p.y * 1.35 + 0.12) % 1 + 1) % 1) < 0.30;
    if (contour && fnoise(p.x * 0.35 + 9, p.z * 0.35) > 0.42) out.lerp(cOchre, 0.28);
    if (contour && fnoise(p.x * 0.5 - 6, p.z * 0.5 + 3) > 0.48) out.lerp(cAlgaeSand, 0.30);
    const hullDist = Math.hypot(Math.max(Math.abs(p.x) - 7.6, 0), p.z * 1.15);
    out.lerp(cTealShade, hullDist < 2.2 ? 0.34 : hullDist < 4.2 ? 0.18 : 0);
    // Current ripple bands raking across the silt, warped by noise so they
    // wander like real sand waves instead of striping mechanically.
    const ripple = Math.sin(p.x * 0.55 + p.z * 2.6 + fnoise(p.x * 0.6, p.z * 0.6) * 3.2);
    out.multiplyScalar(ripple > 0.45 ? 1.03 : ripple < -0.45 ? 0.93 : 0.98);
    const siltStep = 0.92 + 0.14 * Math.max(0, fnoise(p.x * 3.2, p.z * 3.2));
    out.multiplyScalar(Math.round(siltStep * 10) / 10);
  });
  const floor = new THREE.Mesh(floorGeo, textured(new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 1, metalness: 0,
  }), TEX.sand));
  floor.receiveShadow = true;
  group.add(floor);

  // Silt mounds banked against the hull and scattered about.
  const moundTr = [];
  for (let i = 0; i < 26; i++) {
    const alongHull = i < 14;
    const x = alongHull ? lerp(-8.4, 8.4, rng()) : lerp(-20, 20, rng());
    const z = alongHull ? (rng() < 0.72 ? 1 : -1) * (2.1 + rng() * 1.1) : lerp(-13, 10, rng());
    if (!alongHull && Math.abs(x) < 10 && Math.abs(z) < 4.5) continue;
    moundTr.push({
      x, y: seabedHeight(x, z) + 0.05, z,
      sx: 1.1 + rng() * 2.2, sy: 0.32 + rng() * 0.5, sz: 0.8 + rng() * 1.4,
      ry: rng() * TAU,
    });
  }
  const moundCol = moundTr.map(() => {
    const c = new THREE.Color();
    c.setHSL(0.13 + rng() * 0.09, 0.26 + rng() * 0.2, 0.4 + rng() * 0.16);
    return c;
  });
  group.add(instanced(new THREE.SphereGeometry(1, 16, 10), M.siltMound, moundTr, moundCol));

  // Rocks: instanced dodecahedra, three size bands, foreground boulders
  // framing the shot at the left/right edges.
  const rockTr = [];
  const rockCol = [];
  const cRock = new THREE.Color();
  const addRock = (x, z, s) => {
    rockTr.push({
      x, y: seabedHeight(x, z) + s * 0.32, z,
      sx: s * (0.8 + rng() * 0.7), sy: s * (0.55 + rng() * 0.5), sz: s * (0.8 + rng() * 0.6),
      rx: rng() * TAU, ry: rng() * TAU, rz: rng() * TAU,
    });
    const rockKind = rng();
    if (rockKind < 0.45) cRock.setHSL(0.46, 0.16 + rng() * 0.12, 0.3 + rng() * 0.16);
    else if (rockKind < 0.75) cRock.setHSL(0.08, 0.26 + rng() * 0.16, 0.3 + rng() * 0.15);
    else cRock.setHSL(0.28, 0.24 + rng() * 0.14, 0.28 + rng() * 0.14);
    rockCol.push(cRock.clone());
  };
  for (let i = 0; i < 90; i++) {
    const x = lerp(-26, 26, rng());
    const z = lerp(-16, 13, rng());
    if (Math.abs(x) < 9.6 && z > -4.2 && z < 4.6) continue;   // keep hull bed clear
    if (Math.abs(x - 7.5) < 1.4 && z > 1 && z < 5.5) continue; // keep ruler clear
    addRock(x, z, 0.22 + Math.pow(rng(), 2) * 1.15);
  }
  // Foreground occlusion boulders (frame edges, camera side).
  addRock(-11.5, 8.5, 2.6); addRock(-13.5, 6.5, 1.9); addRock(-10.2, 10.5, 1.6);
  addRock(12.2, 8.8, 2.4); addRock(14.0, 6.2, 1.8); addRock(10.8, 11.0, 1.5);
  addRock(-16, -4, 2.2); addRock(17, -6, 2.6); addRock(0, -15, 2.0);
  group.add(instanced(
    new THREE.DodecahedronGeometry(1, 0),
    textured(new THREE.MeshStandardMaterial({ roughness: 0.98, flatShading: true }), TEX.rock),
    rockTr, rockCol,
  ));

  // Pebbles and coral rubble: small faceted stones in warm, cream, rust and
  // slate tones so the foreground silt sparkles with colour at macro range.
  const pebTr = [];
  const pebCol = [];
  const cPeb = new THREE.Color();
  for (let i = 0; i < 420; i++) {
    const x = lerp(-22, 22, rng());
    const z = lerp(-12, 12.5, rng());
    if (Math.abs(x) < 9.4 && Math.abs(z) < 3.9) continue;
    if (Math.abs(x - 7.5) < 1.1 && z > 1 && z < 5.5) continue;
    const r = 0.05 + Math.pow(rng(), 2) * 0.17;
    pebTr.push({
      x, y: seabedHeight(x, z) + r * 0.35, z,
      sx: r * (0.8 + rng() * 0.8), sy: r * 0.62, sz: r * (0.8 + rng() * 0.7),
      rx: rng() * TAU, ry: rng() * TAU, rz: rng() * TAU,
    });
    const pk = rng();
    if (pk < 0.3) cPeb.setHSL(0.1, 0.34, 0.52 + rng() * 0.2);
    else if (pk < 0.52) cPeb.setHSL(0.05, 0.5, 0.36 + rng() * 0.16);
    else if (pk < 0.74) cPeb.setHSL(0.47, 0.18, 0.34 + rng() * 0.16);
    else if (pk < 0.9) cPeb.setHSL(0.3, 0.3, 0.34 + rng() * 0.14);
    else cPeb.setHSL(0.98, 0.32, 0.5 + rng() * 0.14);
    pebCol.push(cPeb.clone());
  }
  const pebbles = instanced(
    new THREE.DodecahedronGeometry(1, 0),
    textured(new THREE.MeshStandardMaterial({ roughness: 0.94, flatShading: true }), TEX.rock),
    pebTr, pebCol,
  );
  pebbles.castShadow = false;
  group.add(pebbles);

  // Shells: flattened ribbed half-spheres scattered in the silt.
  const shellTr = [];
  const shellCol = [];
  const cShell = new THREE.Color();
  for (let i = 0; i < 110; i++) {
    const x = lerp(-18, 18, rng());
    const z = lerp(-10, 11, rng());
    if (Math.abs(x) < 9.2 && Math.abs(z) < 3.6) continue;
    shellTr.push({
      x, y: seabedHeight(x, z) + 0.04, z,
      sx: 0.13 + rng() * 0.16, sy: 0.05 + rng() * 0.05, sz: 0.16 + rng() * 0.18,
      ry: rng() * TAU, rz: (rng() - 0.5) * 0.5,
    });
    const shellKind = rng();
    if (shellKind < 0.45) cShell.setHSL(0.09, 0.36, 0.62 + rng() * 0.16);
    else if (shellKind < 0.72) cShell.setHSL(0.99, 0.34, 0.6 + rng() * 0.14);
    else cShell.setHSL(0.06, 0.48, 0.5 + rng() * 0.14);
    shellCol.push(cShell.clone());
  }
  const shells = instanced(
    new THREE.SphereGeometry(1, 12, 8, 0, TAU, 0, Math.PI / 2),
    textured(new THREE.MeshStandardMaterial({ roughness: 0.82, side: THREE.DoubleSide }), TEX.organic),
    shellTr, shellCol,
  );
  shells.castShadow = false;
  group.add(shells);

  // Starfish: five tapered arms around a domed centre, a few hero ones in
  // the foreground silt.
  const starfishAt = (x, z, s, ry) => {
    const g = new THREE.Group();
    g.position.set(x, seabedHeight(x, z) + 0.07, z);
    g.rotation.y = ry;
    const centre = ball(0.16, M.starfish, 0, 0, 0, 12, 9);
    centre.scale.set(1, 0.45, 1);
    g.add(centre);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU;
      const holder = new THREE.Group();
      holder.rotation.y = -a;
      const armFlat = cyl(0.03, 0.105, 0.54, M.starfish, 0.32, 0, 0, 8);
      armFlat.rotation.z = Math.PI / 2;
      armFlat.scale.set(1, 1, 0.55);
      holder.add(armFlat);
      g.add(holder);
    }
    g.scale.setScalar(s);
    group.add(g);
  };
  starfishAt(-5.6, 5.4, 1.25, 0.7);
  starfishAt(6.2, 6.1, 1.0, 2.2);
  starfishAt(-9.8, 3.2, 0.9, 1.4);
  starfishAt(11.4, 2.6, 1.15, 0.2);
  starfishAt(2.8, -5.8, 0.95, 2.9);
  starfishAt(-13.2, 7.6, 1.4, 1.1);

  // Seaweed: bent, tapered ribbon strands in clusters — tall dark ones at
  // the frame edges for occlusion, shorter tufts around the wreck. Each
  // strand sways from its base in update().
  const weedMats = [0x4e7d38, 0x6d9440, 0x38663e, 0x8a9a44, 0x7a5c34, 0x5c8a4a].map((c) =>
    textured(new THREE.MeshStandardMaterial({
      color: c, roughness: 0.88, side: THREE.DoubleSide,
      emissive: c, emissiveIntensity: 0.09,
    }), TEX.organic));
  const strandGeo = (() => {
    const geo = new THREE.PlaneGeometry(0.3, 1, 1, 9);
    geo.translate(0, 0.5, 0);
    const posAttr = geo.getAttribute('position');
    for (let i = 0; i < posAttr.count; i++) {
      const y = posAttr.getY(i);
      const taper = 1 - y * 0.72;
      posAttr.setX(i, posAttr.getX(i) * taper + Math.sin(y * 2.6) * 0.16 * y);
      posAttr.setZ(i, Math.cos(y * 2.1) * 0.1 * y);
    }
    geo.computeVertexNormals();
    return geo;
  })();
  const weedCluster = (cx, cz, count, hMin, hMax) => {
    for (let i = 0; i < count; i++) {
      const x = cx + (rng() - 0.5) * 1.7;
      const z = cz + (rng() - 0.5) * 1.7;
      const strand = new THREE.Mesh(strandGeo, weedMats[Math.floor(rng() * weedMats.length)]);
      const h = lerp(hMin, hMax, rng());
      strand.scale.set(0.8 + rng() * 0.9, h, 1);
      strand.position.set(x, seabedHeight(x, z) - 0.04, z);
      strand.rotation.y = rng() * TAU;
      strand.castShadow = true;
      group.add(strand);
      anim.weeds.push({
        mesh: strand, phase: rng() * TAU, base: (rng() - 0.5) * 0.16,
        amp: 0.045 + rng() * 0.05,
      });
    }
  };
  weedCluster(-11.8, 8.2, 16, 3.2, 5.6);   // foreground left curtain
  weedCluster(12.6, 8.4, 16, 3.0, 5.4);    // foreground right curtain
  weedCluster(-9.6, 4.6, 9, 1.6, 3.2);
  weedCluster(10.4, 4.2, 9, 1.6, 3.4);
  weedCluster(-7.8, 3.4, 7, 1.1, 2.4);     // against the hull
  weedCluster(8.6, 2.8, 7, 1.0, 2.2);
  weedCluster(-3.5, -4.6, 8, 1.4, 3.0);    // behind the wreck
  weedCluster(5.5, -5.2, 8, 1.4, 3.2);
  weedCluster(-15, -2, 10, 2.2, 4.4);
  weedCluster(16, -3, 10, 2.2, 4.6);
  weedCluster(0.5, 7.8, 5, 0.7, 1.3);      // low foreground tuft, centre-safe

  // Scattered debris: planks, a fallen barrel, a broken crate, a tyre,
  // bottles, and the cutaway panel leaning where it was dropped.
  const plankDebris = (x, z, ry, tilt) => {
    const p = box(2.3, 0.11, 0.42, M.deckWoodDark, x, seabedHeight(x, z) + 0.12, z);
    p.rotation.set(tilt, ry, tilt * 0.7);
    group.add(p);
  };
  plankDebris(-4.2, 5.0, 0.6, 0.08);
  plankDebris(5.4, 4.6, -0.9, 0.12);
  plankDebris(-10.6, 1.5, 1.8, 0.2);
  plankDebris(9.9, -2.4, 0.3, 0.1);
  plankDebris(1.8, 6.4, 2.4, 0.05);

  const fallenBarrel = new THREE.Group();
  fallenBarrel.position.set(-6.8, seabedHeight(-6.8, 4.9) + 0.36, 4.9);
  fallenBarrel.rotation.set(Math.PI / 2 - 0.1, 0, 0.8);
  fallenBarrel.add(cyl(0.34, 0.34, 0.95, M.barrelRust, 0, 0, 0, 18));
  for (const hy of [-0.32, 0.32]) {
    const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.355, 0.028, 8, 24), M.steelDark);
    hoop.rotation.x = Math.PI / 2;
    hoop.position.y = hy;
    hoop.castShadow = true;
    fallenBarrel.add(hoop);
  }
  group.add(fallenBarrel);

  const brokenCrate = new THREE.Group();
  brokenCrate.position.set(7.1, seabedHeight(7.1, 5.6) + 0.3, 5.6);
  brokenCrate.rotation.set(0.24, 0.7, 0.18);
  brokenCrate.add(box(0.95, 0.6, 0.95, M.crate));
  const lidOff = box(0.95, 0.09, 0.95, M.crateDark, 0.75, -0.22, 0.3);
  lidOff.rotation.z = -0.5;
  brokenCrate.add(lidOff);
  group.add(brokenCrate);

  const tyre = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.19, 12, 30), M.interiorDark);
  tyre.position.set(-9.3, seabedHeight(-9.3, 5.9) + 0.3, 5.9);
  tyre.rotation.set(1.25, 0.4, 0);
  tyre.castShadow = true;
  tyre.receiveShadow = true;
  group.add(tyre);

  for (let i = 0; i < 7; i++) {
    const x = lerp(-12, 12, rng());
    const z = 3.8 + rng() * 4.5;
    if (Math.abs(x - 7.5) < 1.2) continue;
    const bottleGlass = [[0x3f8a5c, 0x1e5c38], [0xa8742e, 0x6e4514], [0x2a7a80, 0x144e56]][i % 3];
    const bottle = cyl(0.09, 0.1, 0.52,
      textured(new THREE.MeshStandardMaterial({
        color: bottleGlass[0], roughness: 0.22, metalness: 0.12,
        transparent: true, opacity: 0.82, emissive: bottleGlass[1], emissiveIntensity: 0.4,
      }), TEX.metal), x, seabedHeight(x, z) + 0.12, z, 12);
    bottle.rotation.set(Math.PI / 2 - 0.15, 0, rng() * TAU);
    group.add(bottle);
  }

  return group;
}

// The removed hull panel, leaning against the wreck in the silt below the
// cutaway, plus the anchor + chain run from the bow hawse.
function buildPanelAndAnchor(M, rng, wreck) {
  const group = new THREE.Group();
  group.name = 'panel-and-anchor';

  const panel = new THREE.Group();
  panel.position.set(-1.4, 1.02, 4.35);
  panel.rotation.set(-0.52, 0.14, 0.07);
  const plate = box(3.45, 2.5, 0.1,
    textured(new THREE.MeshStandardMaterial({ color: 0x2f7a7c, roughness: 0.72, metalness: 0.18 }), TEX.hull));
  panel.add(plate);
  panel.add(box(3.45, 0.5, 0.11, M.rust, 0, -0.98, 0.005));       // old waterline band
  for (const sy of [-0.45, 0.35, 1.05]) {
    panel.add(box(3.45, 0.055, 0.04, M.seam, 0, sy, 0.07));       // strake seams
  }
  for (const sx of [-1.15, 0, 1.15]) {
    panel.add(box(0.055, 2.5, 0.04, M.seam, sx, 0, 0.07));        // frame seams
  }
  const panelRivets = [];
  for (let i = 0; i <= 9; i++) {
    panelRivets.push({ x: -1.55 + i * 0.345, y: 1.12, z: 0.08, s: 0.04 });
    panelRivets.push({ x: -1.55 + i * 0.345, y: -1.12, z: 0.08, s: 0.04 });
  }
  panel.add(instanced(new THREE.SphereGeometry(1, 8, 6), M.steelDark, panelRivets));
  // Algae only as thin strips along the plate's seam rows / bottom band.
  const panelRows = [-1.05, -0.45, 0.35, 1.05];
  for (let i = 0; i < 5; i++) {
    const smear = ball(0.3, i % 2 ? M.algae : M.algaeDark,
      (rng() - 0.5) * 2.2, panelRows[i % panelRows.length] + (rng() - 0.5) * 0.08,
      0.06, 12, 9);
    smear.name = 'algae-seam-strip';
    smear.scale.set(1.6 + rng() * 1.2, 0.28, 0.18);
    smear.castShadow = false;
    panel.add(smear);
  }
  const panelBarnTr = [];
  const panelBarnCol = [];
  const cPanelBarn = new THREE.Color();
  for (let i = 0; i < 54; i++) {
    const bx = (rng() - 0.5) * 3.1;
    const rowPick = Math.min(panelRows.length - 1,
      Math.floor(Math.pow(rng(), 1.4) * panelRows.length));
    const by = panelRows[rowPick] + (rng() - 0.5) * 0.18;
    const br = 0.04 + rng() * 0.08;
    panelBarnTr.push({
      x: bx, y: by, z: 0.07, sx: br, sy: br, sz: br * 0.6,
      rx: Math.PI / 2,
    });
    cPanelBarn.setHSL(rng() < 0.6 ? 0.11 : 0.27, 0.28, 0.42 + rng() * 0.24);
    panelBarnCol.push(cPanelBarn.clone());
  }
  const panelBarnacles = instanced(
    new THREE.CylinderGeometry(0.42, 1, 1, 9),
    textured(new THREE.MeshStandardMaterial({ roughness: 1 }), TEX.organic),
    panelBarnTr, panelBarnCol,
  );
  panelBarnacles.name = 'barnacle-panel-seam-clusters';
  panelBarnacles.castShadow = false;
  panel.add(panelBarnacles);
  group.add(panel);

  // Anchor chain: instanced links along a catenary from the bow hawse
  // (world position derived from the wreck transform) down to the anchor
  // half-buried ahead of the bow.
  wreck.updateMatrixWorld(true);
  const hawse = wreck.localToWorld(new THREE.Vector3(7.55, 4.55, 0.95));
  const anchorPos = new THREE.Vector3(11.6, seabedHeight(11.6, 4.6) + 0.25, 4.6);
  const chainCurve = new THREE.QuadraticBezierCurve3(
    hawse,
    new THREE.Vector3(9.9, 0.55, 3.1),
    anchorPos.clone().add(new THREE.Vector3(-0.5, 0.55, -0.3)),
  );
  const linkTr = [];
  const N_LINKS = 46;
  for (let i = 0; i < N_LINKS; i++) {
    const t = i / (N_LINKS - 1);
    const p = chainCurve.getPoint(t);
    const tan = chainCurve.getTangent(t);
    linkTr.push({
      x: p.x, y: p.y, z: p.z,
      rx: Math.atan2(tan.y, Math.hypot(tan.x, tan.z)) + (i % 2 ? Math.PI / 2 : 0),
      ry: Math.atan2(tan.x, tan.z),
      sx: 0.16, sy: 0.24, sz: 0.16,
    });
  }
  group.add(instanced(new THREE.TorusGeometry(0.62, 0.17, 8, 16), M.steelDark, linkTr));

  // The anchor itself: shank, stock, arms and flukes, dug into the silt.
  const anchor = new THREE.Group();
  anchor.position.copy(anchorPos);
  anchor.rotation.set(0.35, -0.7, 1.15);
  anchor.add(cyl(0.09, 0.09, 2.3, M.steelDark, 0, 0, 0, 12));
  anchor.add(box(1.5, 0.13, 0.13, M.deckWoodDark, 0, 0.92, 0));
  const ringTop = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.05, 8, 20), M.steelDark);
  ringTop.position.y = 1.32;
  ringTop.castShadow = true;
  anchor.add(ringTop);
  for (const s of [1, -1]) {
    const arm = rod(
      new THREE.Vector3(0, -1.05, 0),
      new THREE.Vector3(s * 0.95, -0.35, 0), 0.085, M.steelDark,
    );
    anchor.add(arm);
    const fluke = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.72, 4), M.steelDark);
    fluke.position.set(s * 1.05, -0.18, 0);
    fluke.rotation.z = s * -0.7;
    fluke.scale.z = 0.32;
    fluke.castShadow = true;
    anchor.add(fluke);
  }
  group.add(anchor);

  return group;
}

// ------------------------------------------------------------ water column

function buildWaterColumn(M, rng, anim) {
  const group = new THREE.Group();
  group.name = 'water-column';

  // Deep background: one large gradient wall at z=-16. Bright illustrated
  // water — cobalt at the bottom through cyan mid-water to a glowing
  // surface, diagonal god-ray banding, gentle vignette at the edges.
  const bgMat = new THREE.ShaderMaterial({
    depthWrite: false,
    fog: false,
    uniforms: { uTime: { value: 0 } },
    vertexShader: /* glsl */`
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */`
      varying vec2 vUv;
      uniform float uTime;
      void main() {
        vec3 deep  = vec3(0.010, 0.180, 0.480);
        vec3 mid   = vec3(0.000, 0.420, 0.720);
        vec3 upper = vec3(0.050, 0.720, 0.850);
        vec3 glow  = vec3(0.550, 0.950, 0.920);
        float y = vUv.y;
        // Vibrant cyan-cobalt water in hard toon bands (16 steps).
        float yStep = floor(min(y, 0.999) * 16.0) / 15.0;
        vec3 col = mix(deep, mid, smoothstep(0.0, 0.45, yStep));
        col = mix(col, upper, smoothstep(0.45, 0.82, yStep));
        col = mix(col, glow, smoothstep(0.82, 1.0, yStep));
        // Hard-edged diagonal god-ray bands in the far water: three
        // stepped alpha levels, no soft pow falloff.
        float bandRaw = sin((vUv.x * 9.0 + y * 2.6) * 6.2831 + uTime * 0.07);
        float bands = bandRaw > 0.72 ? 1.0 : bandRaw > 0.38 ? 0.45 : 0.0;
        float band2Raw = sin((vUv.x * 23.0 - y * 5.0) * 6.2831 - uTime * 0.11);
        float bands2 = band2Raw > 0.80 ? 1.0 : band2Raw > 0.55 ? 0.4 : 0.0;
        float bandGate = y > 0.55 ? 1.0 : y > 0.32 ? 0.5 : 0.0;
        col += vec3(0.40, 0.85, 0.80) * bands * 0.13 * bandGate;
        col += vec3(0.55, 0.85, 0.55) * bands2 * 0.06 * bandGate;
        // Surface glow as hard concentric steps, slightly right of centre;
        // warm sun heart as the innermost step (warm/cool contrast).
        float d = distance(vUv, vec2(0.56, 1.04));
        float glowStep = d < 0.16 ? 1.0 : d < 0.30 ? 0.62 : d < 0.48 ? 0.34 : d < 0.70 ? 0.15 : 0.0;
        col += vec3(0.42, 0.58, 0.50) * glowStep * 0.34;
        col += vec3(0.55, 0.38, 0.14) * (d < 0.16 ? 0.26 : d < 0.30 ? 0.10 : 0.0);
        // Stepped vignette so frame edges fall into gloom in bands.
        float vigD = distance(vUv, vec2(0.5, 0.52));
        col *= vigD > 0.85 ? 0.76 : vigD > 0.62 ? 0.88 : 1.0;
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  const bg = new THREE.Mesh(new THREE.PlaneGeometry(150, 84), bgMat);
  bg.name = 'ray-water-backdrop';
  bg.position.set(0, 17, -16);
  bg.renderOrder = -10;
  group.add(bg);
  anim.bgMat = bgMat;

  // God-ray shafts: tapered translucent planes leaning with the sun angle,
  // hard-edged comic bands — stepped alpha across the width and down the
  // length, stepped shimmer, zero soft gradient.
  const rayMat = () => new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    fog: false,
    uniforms: { uTime: { value: 0 }, uPhase: { value: rng() * TAU }, uStrength: { value: 1 } },
    vertexShader: /* glsl */`
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */`
      varying vec2 vUv;
      uniform float uTime;
      uniform float uPhase;
      uniform float uStrength;
      void main() {
        float across = abs(vUv.x - 0.5);
        float edge = across < 0.16 ? 1.0 : across < 0.32 ? 0.55 : across < 0.46 ? 0.24 : 0.0;
        float fall = floor(min(vUv.y, 0.999) * 5.0) / 4.0;
        fall = mix(0.18, 1.0, fall);
        float shimRaw = sin(uTime * 0.45 + uPhase + vUv.y * 5.0);
        float shimmer = shimRaw > 0.45 ? 1.0 : shimRaw > -0.45 ? 0.86 : 0.72;
        float a = edge * fall * shimmer * 0.30 * uStrength;
        if (a < 0.01) discard;
        gl_FragColor = vec4(vec3(0.75, 0.96, 0.86), a);
      }`,
  });
  const rayGeo = (() => {
    // Trapezoid: narrow at the surface, spreading as it descends.
    const shape = new THREE.Shape();
    shape.moveTo(-0.5, 0.5); shape.lineTo(0.5, 0.5);
    shape.lineTo(1.15, -0.5); shape.lineTo(-1.15, -0.5);
    shape.closePath();
    const geo = new THREE.ShapeGeometry(shape);
    const posAttr = geo.getAttribute('position');
    const uvs = [];
    for (let i = 0; i < posAttr.count; i++) {
      uvs.push(clamp((posAttr.getX(i) / 2.3) + 0.5, 0, 1), posAttr.getY(i) + 0.5);
    }
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    return geo;
  })();
  const raySpecs = [
    { x: -9.5, z: -8.5, w: 3.4, s: 0.75 },
    { x: -4.5, z: -6.5, w: 4.6, s: 1.0 },
    { x: 0.5, z: -9.0, w: 3.0, s: 0.65 },
    { x: 4.8, z: -6.0, w: 5.2, s: 1.05 },
    { x: 9.8, z: -8.0, w: 3.6, s: 0.8 },
    { x: -1.8, z: -3.5, w: 2.4, s: 0.5 },
    { x: 7.2, z: -3.0, w: 2.2, s: 0.45 },
  ];
  raySpecs.forEach((spec, rayIdx) => {
    const mat = rayMat();
    mat.uniforms.uStrength.value = spec.s;
    const ray = new THREE.Mesh(rayGeo, mat);
    ray.name = `god-ray-band-${rayIdx}`;
    ray.scale.set(spec.w, 31, 1);
    ray.position.set(spec.x, 15.2, spec.z);
    ray.rotation.z = 0.30;
    ray.renderOrder = -5;
    group.add(ray);
    anim.rayMats.push(mat);
  });

  // Surface foam/glow overhead: hard concentric rings, stepped alpha.
  const surfMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    fog: false,
    uniforms: { uTime: { value: 0 } },
    vertexShader: /* glsl */`
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */`
      varying vec2 vUv;
      uniform float uTime;
      void main() {
        float d = distance(vUv, vec2(0.5)) * 2.0;
        // Hard foam rings: alpha steps down ring by ring, ring phase
        // advances in discrete jumps — no radial blur anywhere.
        float ring = floor(d * 6.0 + floor(uTime * 1.4) * 0.5);
        float ringOn = mod(ring, 2.0) < 1.0 ? 1.0 : 0.45;
        float stepA = d < 0.22 ? 0.62 : d < 0.45 ? 0.44 : d < 0.68 ? 0.28 : d < 0.90 ? 0.15 : 0.0;
        float a = stepA * ringOn;
        if (a < 0.01) discard;
        gl_FragColor = vec4(vec3(0.78, 0.97, 0.88), a);
      }`,
  });
  const surface = new THREE.Mesh(new THREE.CircleGeometry(17, 40), surfMat);
  surface.name = 'foam-surface-glow-rings';
  surface.rotation.x = Math.PI / 2;
  surface.position.set(1.5, 30.6, -2);
  surface.renderOrder = -4;
  group.add(surface);
  anim.surfMat = surfMat;

  // Hard comic FX particles: plankton specks + bubble streams rising from
  // the wreck seams + silt specks. Points with a hard discard-threshold
  // sprite (crisp disc, or a hard ring + highlight dot for bubbles),
  // stepped twinkle, opaque-ish alpha, wrapped deterministically by uTime.
  const makeParticles = ({ name, kind = 0, count, size, color, opacity, rise, spread, origin, snapSeamX = false }) => {
    const pos = new Float32Array(count * 3);
    const seed = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      let px = origin.x + (rng() - 0.5) * spread.x;
      // Bubble columns rise from frame-seam x positions, not anywhere.
      if (snapSeamX) px = -7.6 + Math.round((px + 7.6) / 1.35) * 1.35 + (rng() - 0.5) * 0.24;
      pos[i * 3] = px;
      pos[i * 3 + 1] = rng() * 30;
      pos[i * 3 + 2] = origin.z + (rng() - 0.5) * spread.z;
      seed[i] = rng() * 100;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
      fog: false,
      uniforms: {
        uTime: { value: 0 },
        uSize: { value: size },
        uColor: { value: new THREE.Color(color) },
        uOpacity: { value: opacity },
        uRise: { value: rise },
        uKind: { value: kind },
      },
      vertexShader: /* glsl */`
        attribute float aSeed;
        uniform float uTime;
        uniform float uSize;
        uniform float uRise;
        varying float vTwinkle;
        void main() {
          vec3 p = position;
          float speed = uRise * (0.55 + fract(aSeed * 0.137) * 0.9);
          p.y = mod(p.y + uTime * speed, 30.0);
          p.x += sin(uTime * 0.5 + aSeed) * 0.35 + sin(p.y * 0.55 + aSeed * 2.0) * 0.18;
          p.z += cos(uTime * 0.4 + aSeed * 1.7) * 0.25;
          float twRaw = sin(uTime * 1.6 + aSeed * 3.1);
          vTwinkle = twRaw > 0.4 ? 1.0 : twRaw > -0.4 ? 0.82 : 0.64;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_PointSize = uSize * (140.0 / -mv.z) * (0.7 + fract(aSeed * 0.61) * 0.7);
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */`
        uniform vec3 uColor;
        uniform float uOpacity;
        uniform float uKind;
        varying float vTwinkle;
        void main() {
          float d = distance(gl_PointCoord, vec2(0.5));
          if (d > 0.5) discard;
          float a;
          vec3 col = uColor;
          if (uKind > 0.5) {
            // Bubble: hard outer ring, pale stepped fill, highlight dot.
            float hi = distance(gl_PointCoord, vec2(0.36, 0.36));
            if (hi < 0.11) { col = vec3(1.0); a = 0.95; }
            else if (d > 0.38) a = 0.92;
            else if (d > 0.24) a = 0.38;
            else a = 0.20;
          } else {
            // Plankton/silt speck: crisp disc, brighter hard core.
            a = d < 0.22 ? 1.0 : 0.78;
          }
          gl_FragColor = vec4(col, a * uOpacity * vTwinkle);
        }`,
    });
    const points = new THREE.Points(geo, mat);
    points.name = name;
    points.frustumCulled = false;
    points.renderOrder = 6;
    anim.particleMats.push(mat);
    return points;
  };
  group.add(makeParticles({
    name: 'particle-plankton-specks',
    count: 620, size: 1.55, color: 0xd8ecc8, opacity: 0.85,
    rise: 0.14, spread: { x: 46, z: 24 }, origin: { x: 0, z: -2 },
  }));
  // Bubble streams: hard rings rising in columns from the hull seams.
  group.add(makeParticles({
    name: 'bubble-seam-streams', kind: 1, snapSeamX: true,
    count: 190, size: 3.8, color: 0xcdf2f2, opacity: 0.95,
    rise: 1.15, spread: { x: 15, z: 4.5 }, origin: { x: 0, z: 0.6 },
  }));
  // Silt specks near the seabed: small hard grains, not a soft haze.
  group.add(makeParticles({
    name: 'particle-silt-specks',
    count: 180, size: 2.4, color: 0xd8c090, opacity: 0.55,
    rise: 0.05, spread: { x: 34, z: 16 }, origin: { x: 0, z: 1 },
  }));

  return group;
}

// ------------------------------------------------------------- depth ruler
// Diagrammatic tape at x=7.5: 30 world units = 100 talampakan, tick every
// unit, seven-segment digit labels every 10 ft, buoy riding at the top.

const SEGMENTS = {
  0: [1, 1, 1, 1, 1, 1, 0], 1: [0, 1, 1, 0, 0, 0, 0],
  2: [1, 1, 0, 1, 1, 0, 1], 3: [1, 1, 1, 1, 0, 0, 1],
  4: [0, 1, 1, 0, 0, 1, 1], 5: [1, 0, 1, 1, 0, 1, 1],
  6: [1, 0, 1, 1, 1, 1, 1], 7: [1, 1, 1, 0, 0, 0, 0],
  8: [1, 1, 1, 1, 1, 1, 1], 9: [1, 1, 1, 1, 0, 1, 1],
};
// Segment layout per digit cell (w=0.34, h=0.62): a,b,c,d,e,f,g.
const SEG_BOX = [
  [0, 0.31, 0.34, 0.09], [0.155, 0.155, 0.09, 0.31], [0.155, -0.155, 0.09, 0.31],
  [0, -0.31, 0.34, 0.09], [-0.155, -0.155, 0.09, 0.31], [-0.155, 0.155, 0.09, 0.31],
  [0, 0, 0.34, 0.09],
];

function buildRuler(M, rng, anim) {
  const group = new THREE.Group();
  group.name = 'depth-ruler';
  const RULER_X = 7.5;
  const RULER_Z = 3.4;
  const TOP = 30;

  // The tape itself: pale strip with alternating metre bands.
  const tape = box(0.58, TOP, 0.07, M.tape, RULER_X, TOP / 2, RULER_Z);
  tape.castShadow = false;
  group.add(tape);
  const bandTr = [];
  for (let y = 0.5; y < TOP; y += 2) {
    bandTr.push({ x: RULER_X, y, z: RULER_Z + 0.045, sx: 0.58, sy: 1, sz: 0.02 });
  }
  const bands = instanced(new THREE.BoxGeometry(1, 1, 1),
    textured(new THREE.MeshStandardMaterial({ color: 0x0e8a9c, roughness: 0.62 }), TEX.tape), bandTr);
  bands.castShadow = false;
  group.add(bands);

  // Ticks: minor every unit (alternating sides), major every 3 units
  // (= 10 talampakan) reaching across the whole tape.
  const tickTr = [];
  for (let y = 0; y <= TOP; y++) {
    const major = y % 3 === 0;
    tickTr.push({
      x: RULER_X + (major ? 0 : (y % 2 ? 0.14 : -0.14)),
      y, z: RULER_Z + 0.07,
      sx: major ? 0.72 : 0.3, sy: major ? 0.09 : 0.055, sz: 0.03,
    });
  }
  const ticks = instanced(new THREE.BoxGeometry(1, 1, 1), M.tapeMark, tickTr);
  ticks.castShadow = false;
  group.add(ticks);

  // Digit labels 0,10,…,100 as instanced seven-segment boxes, self-lit so
  // they read in the gloom at the bottom of the column.
  const digitTr = [];
  for (let ft = 0; ft <= 100; ft += 10) {
    // Depth increases DOWNWARD: 0 at the surface buoy, 100 at the seabed.
    // Labels sit LEFT of the tape so they stay in frame (camera is left of
    // the ruler) and read left-to-right, never mirrored/cropped at the edge.
    const y = TOP - (ft / 100) * TOP;
    const label = String(ft);
    const startX = RULER_X - 0.95 - (label.length - 1) * 0.56;
    [...label].forEach((ch, di) => {
      const cx = startX + di * 0.56;
      SEGMENTS[ch].forEach((on, si) => {
        if (!on) return;
        const [ox, oy, w, h] = SEG_BOX[si];
        digitTr.push({ x: cx + ox * 1.18, y: y + oy * 1.18, z: RULER_Z + 0.05, sx: w * 1.18, sy: h * 1.18, sz: 0.06 });
      });
    });
    // Leader line from tape to label.
    digitTr.push({ x: RULER_X - 0.52, y, z: RULER_Z + 0.05, sx: 0.4, sy: 0.05, sz: 0.04 });
  }
  const digits = instanced(new THREE.BoxGeometry(1, 1, 1), M.digit, digitTr);
  digits.castShadow = false;
  group.add(digits);

  // Weighted foot where the tape meets the silt, beside the bow.
  const foot = cyl(0.42, 0.55, 0.5, M.steelDark, RULER_X, 0.22, RULER_Z, 18);
  group.add(foot);
  const footRing = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.05, 8, 20), M.steel);
  footRing.position.set(RULER_X, 0.58, RULER_Z);
  footRing.castShadow = true;
  group.add(footRing);

  // Buoy at the surface end: red/white hull, mast, lamp, ring fender.
  // Bobs and tilts in update().
  const buoy = new THREE.Group();
  buoy.position.set(RULER_X, TOP + 0.35, RULER_Z);
  const buoyHull = cyl(0.85, 0.45, 1.1, M.red, 0, 0, 0, 22);
  buoy.add(buoyHull);
  buoy.add(cyl(0.88, 0.88, 0.34, M.white, 0, 0.28, 0, 22));
  buoy.add(cyl(0.6, 0.85, 0.4, M.red, 0, 0.72, 0, 22));
  const fender = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.13, 10, 28), M.interiorDark);
  fender.rotation.x = Math.PI / 2;
  fender.position.y = -0.18;
  fender.castShadow = true;
  buoy.add(fender);
  buoy.add(cyl(0.06, 0.06, 1.5, M.steelDark, 0, 1.55, 0, 10));
  const buoyLamp = ball(0.2, M.glowWarm, 0, 2.42, 0, 16, 12);
  buoyLamp.castShadow = false;
  buoy.add(buoyLamp);
  buoy.add(cyl(0.3, 0.36, 0.14, M.steelDark, 0, 2.18, 0, 16));
  const buoyRing = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.045, 8, 20), M.steel);
  buoyRing.position.y = -0.72;
  buoyRing.castShadow = true;
  buoy.add(buoyRing);
  // Hard comic foam ring + splash droplets where the buoy meets the surface.
  const foamRing = new THREE.Mesh(new THREE.TorusGeometry(1.08, 0.09, 8, 28),
    new THREE.MeshBasicMaterial({ color: 0xeafff2 }));
  foamRing.name = 'foam-buoy-ring';
  foamRing.rotation.x = Math.PI / 2;
  foamRing.position.y = -0.42;
  foamRing.scale.z = 0.45;
  buoy.add(foamRing);
  const splashTr = [];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    splashTr.push({
      x: Math.cos(a) * (0.95 + (i % 3) * 0.14),
      y: -0.28 + (i % 4) * 0.13,
      z: Math.sin(a) * (0.95 + (i % 3) * 0.14),
      s: 0.055 + (i % 3) * 0.025,
    });
  }
  const splash = instanced(new THREE.SphereGeometry(1, 8, 6),
    new THREE.MeshBasicMaterial({ color: 0xeafff2 }), splashTr);
  splash.name = 'splash-buoy-droplets';
  splash.castShadow = false;
  splash.receiveShadow = false;
  buoy.add(splash);
  group.add(buoy);
  anim.buoy = buoy;
  anim.buoyBaseY = TOP + 0.35;

  // Short rope from tape top to the buoy ring.
  group.add(rod(
    new THREE.Vector3(RULER_X, TOP - 0.1, RULER_Z),
    new THREE.Vector3(RULER_X, TOP + 0.1, RULER_Z), 0.045, M.rope,
  ));

  return { group, rulerX: RULER_X };
}

// ------------------------------------------------------------------- lights

function buildLights(glowWorld, cutWorld, hatchWorld) {
  const group = new THREE.Group();
  group.name = 'seabed-lights';

  // Ambient water colour: bright cyan from above, warm sand bounce.
  group.add(new THREE.HemisphereLight(0x8fe8f2, 0xd9a85c, 1.28));

  // Sun through the column: the one shadow caster, angled like the rays.
  const sun = new THREE.DirectionalLight(0xffe6b0, 2.65);
  sun.position.set(7, 30, 9);
  sun.target.position.set(-1, 2, 0);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -17;
  sun.shadow.camera.right = 17;
  sun.shadow.camera.top = 18;
  sun.shadow.camera.bottom = -6;
  sun.shadow.camera.near = 8;
  sun.shadow.camera.far = 55;
  sun.shadow.bias = -0.0006;
  group.add(sun, sun.target);

  // Cool fill from camera side so faces and the hull front stay readable.
  const fill = new THREE.DirectionalLight(0x66d4e8, 0.78);
  fill.position.set(-4, 9, 22);
  group.add(fill);

  // Warm practicals: air-pocket porthole + cutaway interior.
  const portholeLight = new THREE.PointLight(0xff9626, 34, 12, 1.9);
  portholeLight.position.copy(glowWorld).add(new THREE.Vector3(0, 0.1, 0.9));
  group.add(portholeLight);

  const cutLight = new THREE.PointLight(0xffa03c, 27, 11, 1.9);
  cutLight.position.copy(cutWorld).add(new THREE.Vector3(0, 0.3, 1.1));
  group.add(cutLight);

  // Torch-warm spill from the open side hatch, low and local.
  const hatchLight = new THREE.PointLight(0xff8f30, 9, 6.5, 1.9);
  hatchLight.position.copy(hatchWorld).add(new THREE.Vector3(0, -0.1, 0.8));
  group.add(hatchLight);

  return { group, portholeLight, cutLight, hatchLight };
}

// -------------------------------------------------------------------- entry

export function buildSeabed() {
  const rng = makeRng(0x5eed1234);
  const M = makeMaterials();
  const anim = {
    weeds: [], rayMats: [], particleMats: [],
    halo: null, meniscus: null, lampPivot: null, hatchDoor: null,
    bgMat: null, surfMat: null, buoy: null, buoyBaseY: 30.35,
  };

  const group = new THREE.Group();
  group.name = 'seabed-wreck';

  // Wreck: keel settled into the silt depression (y≈0.4), rolled slightly.
  const { wreck, glowLocal, hatchLocal, cut } = buildWreck(M, rng, anim);
  wreck.position.set(0, 0.4, 0);
  wreck.rotation.z = -0.10;
  wreck.rotation.x = 0.045;
  group.add(wreck);
  wreck.updateMatrixWorld(true);

  group.add(buildSeabedFloor(M, rng, anim));
  group.add(buildPanelAndAnchor(M, rng, wreck));
  group.add(buildWaterColumn(M, rng, anim));
  const ruler = buildRuler(M, rng, anim);
  group.add(ruler.group);

  const glowWorld = wreck.localToWorld(glowLocal.clone());
  const hatchWorld = wreck.localToWorld(hatchLocal.clone());
  const cutWorld = wreck.localToWorld(new THREE.Vector3(cut.x, cut.y, sideZAt(cut.x, cut.y)));
  const lights = buildLights(glowWorld, cutWorld, hatchWorld);
  group.add(lights.group);

  const anchors = {
    seabedY: 0,
    wreckCenter: wreck.localToWorld(new THREE.Vector3(0, 3.4, 0)).toArray(),
    hatch: hatchWorld.toArray(),
    portholeGlow: glowWorld.toArray(),
    // Where the lead diver hovers before entering: clear of the open door,
    // level with the hatch throat, facing the hull.
    diverApproach: wreck.localToWorld(new THREE.Vector3(4.6, 3.1, 5.6)).toArray(),
    rulerX: ruler.rulerX,
  };

  // Frame-pure animation: pass scene time in seconds. Safe to call with the
  // same t repeatedly; every motion is a closed-form function of t.
  const update = (t = 0) => {
    for (const mat of anim.particleMats) mat.uniforms.uTime.value = t;
    for (const mat of anim.rayMats) mat.uniforms.uTime.value = t;
    if (anim.bgMat) anim.bgMat.uniforms.uTime.value = t;
    if (anim.surfMat) anim.surfMat.uniforms.uTime.value = t;
    for (const w of anim.weeds) {
      w.mesh.rotation.z = w.base + Math.sin(t * 0.7 + w.phase) * w.amp;
      w.mesh.rotation.x = Math.cos(t * 0.55 + w.phase * 1.3) * w.amp * 0.6;
    }
    if (anim.buoy) {
      anim.buoy.position.y = anim.buoyBaseY + Math.sin(t * 0.85) * 0.16;
      anim.buoy.rotation.z = Math.sin(t * 0.6) * 0.07;
      anim.buoy.rotation.x = Math.cos(t * 0.48) * 0.05;
    }
    // Air-pocket glow breathing + lamp swing + trapped-water shimmer.
    const flicker = 0.88 + 0.12 * Math.sin(t * 2.3) * Math.sin(t * 0.9 + 1.2);
    lights.portholeLight.intensity = 34 * flicker;
    lights.cutLight.intensity = 27 * (0.9 + 0.1 * Math.sin(t * 1.7 + 0.6));
    lights.hatchLight.intensity = 9 * (0.85 + 0.15 * Math.sin(t * 2.9 + 2.1));
    if (anim.halo) anim.halo.material.opacity = flicker > 0.94 ? 0.62 : flicker > 0.86 ? 0.52 : 0.42;
    if (anim.lampPivot) anim.lampPivot.rotation.z = Math.sin(t * 0.9) * 0.14;
    if (anim.hatchDoor) anim.hatchDoor.rotation.y = -1.95 + Math.sin(t * 0.5) * 0.045;
    if (anim.meniscus) anim.meniscus.position.y = -cut.h / 2 + 0.97 + Math.sin(t * 1.25) * 0.018;
  };
  update(0);
  group.userData.update = update;
  group.userData.anchors = anchors;

  return { group, wreck, anchors };
}

export default buildSeabed;
