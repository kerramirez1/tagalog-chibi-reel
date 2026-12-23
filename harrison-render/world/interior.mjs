// Harrison story — Phase 5 sample backgrounds: ship interiors.
// Three cutaway sets stacked in separate height zones, all facing +Z:
//   bathroom / galley  floor y=20, width 7.0, height 4.6
//   corridor           floor y=14, width 9.0, height 4.2
//   air pocket         floor y=8,  width 6.5, height 4.4
// Character scale ~2.7 units, feet at root y. Back walls sit near z=-1.6,
// side walls + floor + a partial ceiling frame each room so the camera at
// +Z sees straight in. Everything is geometry, standard materials and a
// few small shaders — no painted textures anywhere.
//
// Colour/texture (stylized 2D-illustrated / hand-painted toon look):
// bright, lively, saturated colour throughout — warm golden-brown/amber
// wood and cream against vivid teal and cobalt-teal steel, with vermilion
// red, mustard-gold and emerald accents. Nothing muted, earthy or grey:
// even the darks are saturated cobalt-teal and the neutrals are tinted
// cream or cyan-silver. The bathroom is bright and sunny; the air pocket
// stays moody but toon-lit (warm lantern pool against teal water, faces
// readable); the corridor is warm torch/lamp light against cobalt-teal
// dark. Hand-painted texture is procedural shader work only: stepped
// painterly mottle bands, directional brush streaks, warm/cool colour
// pools and a saturation lift injected into MeshStandardMaterial (see
// std() below), plus per-panel material variation and layered geometry
// detail (panel plates, floor plates, rivets, streaks, algae strips).
// Weathering is clean and subtle: rust/algae sit on panel seams, hinges,
// fittings and the waterline with crisp stepped edges, never as scattered
// blotches. Steam, foam, bubbles and splashes are hard-edged comic shapes
// (near-opaque, depth-writing, named steam*/foam*/bubble*/splash* for the
// outline pass), not soft transparent blur.
// Ink outlines and the toon lighting step are added globally by the
// stills harness, so they deliberately do not live in this file.

import * as THREE from 'three';

// ---------------------------------------------------------------------------
// Seeded PRNG (mulberry32). Reset at the top of every build so the sets are
// identical on every call.
// ---------------------------------------------------------------------------
let randState = 1;
function seedRand(seed) { randState = seed >>> 0; }
function rand() {
  randState = (randState + 0x6d2b79f5) >>> 0;
  let t = randState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function rnd(a, b) { return a + rand() * (b - a); }
function pick(arr) { return arr[Math.floor(rand() * arr.length) % arr.length]; }

// ---------------------------------------------------------------------------
// Small building helpers. Every mesh casts and receives shadows unless the
// caller turns it off (glass, water, glow).
// ---------------------------------------------------------------------------
// ---------------------------------------------------------------------------
// Procedural surface texture, injected into MeshStandardMaterial so every
// surface still takes the scene sun, fog and shadow maps like any solid.
// Kinds: paint (painterly mottle + brush strokes + chips), wood (grain
// lines + elongated streaks), steel (panel seams + seam-edge rust + worn
// bright spots), rust (heavy orange/brown pitting), fabric (weave + faded
// patches), porcelain (faint warm staining), algae (stepped waterline green),
// floor (per-plate tint + grout + scuffs), tile (glaze mottle + crackle),
// plain (no injection: glow, steam, glass, mirror). Every kind also gets
// broad warm-ochre and cool-teal pools, vertical grime streaks, fine
// speckle, a small saturation lift, and matching roughness/metalness
// variation. World-space position drives the noise, so variation is
// continuous across a wall and different on every prop. No painted image
// textures at all — shader maths only.
// extra: { tex, texScale, grime (0..1), amp, seed, warm, cool } plus any
// normal MeshStandardMaterial parameters.
// ---------------------------------------------------------------------------
const TEX_KINDS = {
  paint: 0, wood: 1, steel: 2, rust: 3, fabric: 4,
  porcelain: 5, algae: 6, floor: 7, tile: 8, plain: 9,
};
// Per-kind defaults: [grime, mottle amplitude, saturation, warm pool, cool pool]
const TEX_DEFAULTS = {
  paint:     [0.18, 0.105, 1.42, 0.62, 0.55],
  wood:      [0.16, 0.120, 1.40, 0.78, 0.30],
  steel:     [0.22, 0.110, 1.38, 0.45, 0.68],
  rust:      [0.45, 0.150, 1.36, 0.58, 0.25],
  fabric:    [0.14, 0.090, 1.44, 0.58, 0.45],
  porcelain: [0.06, 0.045, 1.16, 0.42, 0.40],
  algae:     [0.40, 0.130, 1.40, 0.28, 0.62],
  floor:     [0.26, 0.110, 1.40, 0.62, 0.62],
  tile:      [0.10, 0.080, 1.38, 0.52, 0.58],
};
function std(color, roughness = 0.82, metalness = 0.0, extra = {}) {
  const { tex, texScale = 1, grime, amp, seed, warm, cool, ...matExtra } = extra;
  const kindName = tex ?? (
    ((matExtra.transparent && (matExtra.opacity ?? 1) < 0.62)
      || (matExtra.emissiveIntensity ?? 0) >= 1.2
      || (metalness >= 0.9 && roughness < 0.2)) ? 'plain'
      : roughness >= 0.96 ? 'fabric' : 'paint');
  const mat = new THREE.MeshStandardMaterial({ color, roughness, metalness, ...matExtra });
  if (kindName === 'plain') return mat;
  const d = TEX_DEFAULTS[kindName] ?? TEX_DEFAULTS.paint;
  const kind = TEX_KINDS[kindName] ?? 0;
  const uGrime = grime ?? d[0];
  const uAmp = amp ?? d[1];
  const uSeed = seed ?? (((color >>> 8) & 0xff) / 255 + ((color & 0xff) / 255) * 0.37);
  const uWarm = warm ?? [1.30, 1.02, 0.60];   // amber-gold pool multiplier
  const uCool = cool ?? [0.58, 1.14, 1.26];   // cobalt-teal pool multiplier
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTexKind = { value: kind };
    shader.uniforms.uTexScale = { value: texScale };
    shader.uniforms.uTexGrime = { value: uGrime };
    shader.uniforms.uTexAmp = { value: uAmp };
    shader.uniforms.uTexSat = { value: d[2] };
    shader.uniforms.uTexPools = { value: new THREE.Vector2(d[3], d[4]) };
    shader.uniforms.uTexSeed = { value: uSeed };
    shader.uniforms.uTexWarm = { value: new THREE.Vector3(...uWarm) };
    shader.uniforms.uTexCool = { value: new THREE.Vector3(...uCool) };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        varying vec3 vTexWPos;
        varying vec3 vTexWNormal;`)
      .replace('#include <project_vertex>', `
        vTexWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
        vTexWNormal = normalize(mat3(modelMatrix) * objectNormal);
        #include <project_vertex>`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vTexWPos;
        varying vec3 vTexWNormal;
        uniform float uTexKind;
        uniform float uTexScale;
        uniform float uTexGrime;
        uniform float uTexAmp;
        uniform float uTexSat;
        uniform vec2 uTexPools;
        uniform float uTexSeed;
        uniform vec3 uTexWarm;
        uniform vec3 uTexCool;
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
            mix(mix(texHash(i), texHash(i + vec3(1.0, 0.0, 0.0)), f.x),
                mix(texHash(i + vec3(0.0, 1.0, 0.0)), texHash(i + vec3(1.0, 1.0, 0.0)), f.x), f.y),
            mix(mix(texHash(i + vec3(0.0, 0.0, 1.0)), texHash(i + vec3(1.0, 0.0, 1.0)), f.x),
                mix(texHash(i + vec3(0.0, 1.0, 1.0)), texHash(i + vec3(1.0, 1.0, 1.0)), f.x), f.y),
            f.z);
        }
        float texFbm(vec3 p) {
          return texNoise(p) * 0.55 + texNoise(p * 2.13 + 5.2) * 0.30
               + texNoise(p * 4.70 + 9.1) * 0.15;
        }
        vec2 texFace(vec3 p, vec3 n) {
          if (abs(n.y) > 0.62) return p.xz;
          if (abs(n.x) > abs(n.z)) return p.zy;
          return p.xy;
        }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float texMid = 0.5;
        float texRoughDelta = 0.0;
        float texMetalDelta = 0.0;
        {
          vec3 tn = normalize(vTexWNormal);
          vec3 tp = vTexWPos * uTexScale
                  + vec3(uTexSeed * 13.7, uTexSeed * 7.3, uTexSeed * 3.1);
          float broad = texFbm(tp * 0.55);
          float mid = texFbm(tp * 1.85 + 4.7);
          float fine = texNoise(tp * 8.5);
          float speck = texNoise(tp * 26.0);
          texMid = mid;
          // Saturation lift so nothing reads washed grey.
          float lum = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
          diffuseColor.rgb = mix(vec3(lum), diffuseColor.rgb, uTexSat);
          // Hand-painted mottle: broad/mid noise quantised into stepped
          // bands (flat illustrated patches with soft edges), plus
          // directional brush streaks dragged along the face.
          float bandBroad = floor(broad * 5.0) / 5.0
                          + smoothstep(0.35, 0.65, fract(broad * 5.0)) / 5.0;
          float bandMid = floor(mid * 6.0) / 6.0
                        + smoothstep(0.35, 0.65, fract(mid * 6.0)) / 6.0;
          vec2 brushFace = texFace(tp, tn);
          float brush = texNoise(vec3(brushFace.x * 1.4,
                                      brushFace.y * 9.0, uTexSeed * 23.0));
          float brushBand = floor(brush * 4.0) / 4.0
                          + smoothstep(0.3, 0.7, fract(brush * 4.0)) / 4.0;
          diffuseColor.rgb *= (1.0 - uTexAmp)
            + (bandBroad * 0.52 + bandMid * 0.33 + brushBand * 0.15)
              * uTexAmp * 2.0;
          // Warm ochre pools one way, cool teal pools the other.
          float warmMask = clamp(smoothstep(0.52, 0.82, broad) * 0.6
                               + smoothstep(0.60, 0.90, mid) * 0.3, 0.0, 1.0);
          float coolMask = clamp((1.0 - smoothstep(0.18, 0.48, broad)) * 0.6
                               + (1.0 - smoothstep(0.12, 0.40, mid)) * 0.3, 0.0, 1.0);
          diffuseColor.rgb = mix(diffuseColor.rgb,
            diffuseColor.rgb * uTexWarm, warmMask * uTexPools.x);
          diffuseColor.rgb = mix(diffuseColor.rgb,
            diffuseColor.rgb * uTexCool, coolMask * uTexPools.y);
          // Grime patches + vertical drip streaks (not on up-facing floors).
          float wallCoord = abs(tn.x) > abs(tn.z) ? tp.z : tp.x;
          float streak = texNoise(vec3(wallCoord * 7.0, tp.y * 0.32,
                                       uTexSeed * 19.0));
          // Crisp drip streaks only; no broad scattered grime blotches.
          float streakMask = smoothstep(0.78, 0.86, streak) * uTexGrime
                           * (1.0 - abs(tn.y));
          float grimeMask = step(0.82, texFbm(tp * 1.15 + 11.0))
                          * uTexGrime * 0.45;
          diffuseColor.rgb = mix(diffuseColor.rgb,
            diffuseColor.rgb * vec3(0.42, 0.62, 0.66),
            clamp(grimeMask + streakMask * 0.6, 0.0, 1.0) * 0.20);
          texRoughDelta += (grimeMask + streakMask * 0.5) * 0.20;

          if (uTexKind < 0.5) {
            // Paint: faint horizontal brush strokes + pale chips.
            float brush = sin(tp.y * 42.0 + mid * 9.0) * 0.5 + 0.5;
            diffuseColor.rgb *= 0.985 + brush * 0.03;
            float chip = step(0.96, speck) * 0.16;
            diffuseColor.rgb = mix(diffuseColor.rgb,
              diffuseColor.rgb * 1.45 + vec3(0.07, 0.05, 0.02), chip);
          } else if (uTexKind < 1.5) {
            // Wood: grain lines across the plank, streaks along it.
            float topFace = step(0.62, abs(tn.y));
            float grainCoord = mix(tp.y, tp.z, topFace);
            float alongCoord = mix(abs(tn.x) > abs(tn.z) ? tp.z : tp.x,
                                   tp.x, topFace);
            float warp = texFbm(vec3(alongCoord * 0.8, grainCoord * 2.0,
                                     uTexSeed * 7.0)) * 10.0;
            float grainLine = smoothstep(0.55, 0.95,
              sin(grainCoord * 64.0 + warp) * 0.5 + 0.5);
            float streakWood = texNoise(vec3(alongCoord * 0.7,
                                             grainCoord * 7.0, uTexSeed * 5.0));
            diffuseColor.rgb = mix(diffuseColor.rgb,
              diffuseColor.rgb * vec3(0.58, 0.36, 0.16), grainLine * 0.42);
            diffuseColor.rgb = mix(diffuseColor.rgb,
              diffuseColor.rgb * vec3(1.34, 1.12, 0.72),
              smoothstep(0.62, 0.92, streakWood) * 0.35);
            texRoughDelta += grainLine * 0.08;
          } else if (uTexKind < 2.5) {
            // Steel: crisp panel seams; rust only hugs a seam edge or a
            // drip streak, in stepped bands — no scattered blooms.
            vec2 face = texFace(tp, tn);
            vec2 cell = vec2(1.45, 1.08);
            vec2 f = fract(face / cell);
            float edge = min(min(f.x, 1.0 - f.x) * cell.x,
                             min(f.y, 1.0 - f.y) * cell.y);
            float seam = 1.0 - smoothstep(0.012, 0.045, edge);
            diffuseColor.rgb *= 1.0 - seam * 0.28;
            float seamProx = 1.0 - smoothstep(0.015, 0.10, edge);
            float seamRust = seamProx
              * step(0.58, texFbm(tp * 1.8 + 23.0)) * uTexGrime * 1.15;
            float rustMask = clamp(seamRust + streakMask * 0.55, 0.0, 1.0);
            rustMask = floor(rustMask * 3.0 + 0.5) / 3.0; // stepped edge
            diffuseColor.rgb = mix(diffuseColor.rgb,
              vec3(0.55, 0.16, 0.03), rustMask * 0.42);
            float worn = step(0.94, fine) * 0.18;
            diffuseColor.rgb = mix(diffuseColor.rgb,
              vec3(0.62, 0.85, 0.88), worn);
            texRoughDelta += rustMask * 0.25 - worn * 0.35;
            texMetalDelta -= rustMask * 0.35;
          } else if (uTexKind < 3.5) {
            // Rust: dark pitted base through to orange bloom.
            float bloom = floor(texFbm(tp * 2.2 + 23.0) * 4.0) / 4.0;
            vec3 rustCol = mix(vec3(0.34, 0.10, 0.02),
                               vec3(0.72, 0.28, 0.05), bloom);
            diffuseColor.rgb = mix(diffuseColor.rgb, rustCol,
              0.45 + bloom * 0.45);
            float pit = step(0.93, speck);
            diffuseColor.rgb = mix(diffuseColor.rgb,
              vec3(0.16, 0.06, 0.03), pit * 0.5);
            texRoughDelta += 0.18;
            texMetalDelta -= 0.30;
          } else if (uTexKind < 4.5) {
            // Fabric: weave + faded warm patches.
            vec2 face = texFace(tp, tn);
            float weave = sin(face.x * 140.0) * sin(face.y * 140.0);
            diffuseColor.rgb *= 0.97 + weave * 0.035 + (mid - 0.5) * 0.08;
          } else if (uTexKind < 5.5) {
            // Porcelain/enamel: gentle mottle, faint warm stain streaks.
            diffuseColor.rgb *= 0.985 + mid * 0.03;
            diffuseColor.rgb = mix(diffuseColor.rgb,
              vec3(0.72, 0.52, 0.22), streakMask * 0.3);
            texRoughDelta += streakMask * 0.15;
          } else if (uTexKind < 6.5) {
            // Algae: stepped green bands (geometry places it on the
            // waterline/edges), restrained wet darkening, hard glints.
            float green = step(0.55, texFbm(tp * 1.6 + 31.0));
            diffuseColor.rgb = mix(diffuseColor.rgb,
              vec3(0.04, 0.42, 0.14), green * 0.38);
            float wet = step(0.72, texFbm(tp * 1.1 + 41.0));
            diffuseColor.rgb *= 1.0 - wet * 0.18;
            float slime = step(0.94, speck) * 0.20;
            diffuseColor.rgb = mix(diffuseColor.rgb,
              vec3(0.35, 0.78, 0.38), slime);
            texRoughDelta -= wet * 0.22;
          } else if (uTexKind < 7.5) {
            // Floor plates: per-plate tint, grout lines, scuffs.
            vec2 face = texFace(tp, tn);
            vec2 cell = vec2(0.62, 0.62);
            vec2 cellId = floor(face / cell);
            vec2 f = fract(face / cell);
            float h = texHash(vec3(cellId, uTexSeed * 31.0));
            diffuseColor.rgb *= 0.90 + h * 0.20;
            diffuseColor.rgb = mix(diffuseColor.rgb,
              diffuseColor.rgb * uTexWarm, step(0.72, h) * 0.45);
            diffuseColor.rgb = mix(diffuseColor.rgb,
              diffuseColor.rgb * uTexCool, step(h, 0.22) * 0.45);
            float edge = min(min(f.x, 1.0 - f.x), min(f.y, 1.0 - f.y)) * 0.62;
            float grout = 1.0 - smoothstep(0.010, 0.040, edge);
            diffuseColor.rgb *= 1.0 - grout * 0.35;
            float scuff = texNoise(vec3(face.x * 0.9, face.y * 7.0,
                                        uTexSeed * 13.0));
            diffuseColor.rgb *= 1.0 - step(0.84, scuff) * 0.10;
            texRoughDelta += grout * 0.15;
          } else {
            // Glazed tile: mottle + fine crackle lines.
            float crack = 1.0 - smoothstep(0.0, 0.03, abs(fine - 0.5));
            diffuseColor.rgb *= 1.0 - crack * 0.08;
            diffuseColor.rgb *= 0.97 + mid * 0.06;
          }
          // Fine grain over everything (gentler on porcelain).
          float grainAmt = uTexKind > 4.5 && uTexKind < 5.5 ? 0.02 : 0.07;
          diffuseColor.rgb *= 1.0 + (speck - 0.5) * grainAmt;
          // Final vibrancy: second saturation lift + gentle value lift
          // so pools/grime can never drag a surface back to muted.
          float lum2 = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
          diffuseColor.rgb = mix(vec3(lum2), diffuseColor.rgb, 1.22);
          diffuseColor.rgb = pow(max(diffuseColor.rgb, vec3(0.0)),
                                 vec3(0.92)) * 1.04;
        }`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = clamp(roughnessFactor + (texMid - 0.5) * 0.16
                                + texRoughDelta, 0.06, 1.0);`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
        metalnessFactor = clamp(metalnessFactor + texMetalDelta, 0.0, 1.0);`);
  };
  // One shared program for every textured standard material; the kind and
  // pools ride in as uniforms.
  mat.customProgramCacheKey = () => 'harrison-interior-tex-v3-clean-hardfx';
  return mat;
}
// Deterministic 0..1 hash for panel/plate variation. Deliberately NOT the
// seeded rand(): new detail must not shift the existing scatter sequence.
function det01(n) {
  let t = (Math.imul(n | 0, 0x9e3779b1) >>> 0);
  t ^= t >>> 15;
  t = Math.imul(t, 0x85ebca6b) >>> 0;
  t ^= t >>> 13;
  return (t >>> 0) / 4294967296;
}
// A small family of related materials for panel plates, floor plates,
// tiles and planks, so neighbours never share one flat colour.
function variedMats(colors, roughness, metalness, tex, extra = {}) {
  return colors.map((c, i) => std(c, roughness, metalness,
    { tex, seed: 0.13 + i * 0.29, ...extra }));
}
function pickVar(mats, n) {
  return mats[((n % mats.length) + mats.length) % mats.length];
}
function mesh(parent, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}
function box(parent, w, h, d, x, y, z, mat, rx = 0, ry = 0, rz = 0) {
  return mesh(parent, new THREE.BoxGeometry(w, h, d), mat, x, y, z, rx, ry, rz);
}
function cyl(parent, rTop, rBottom, h, x, y, z, mat, rx = 0, ry = 0, rz = 0, seg = 20) {
  return mesh(parent, new THREE.CylinderGeometry(rTop, rBottom, h, seg), mat, x, y, z, rx, ry, rz);
}
function sph(parent, r, x, y, z, mat, sx = 1, sy = 1, sz = 1) {
  const m = mesh(parent, new THREE.SphereGeometry(r, 20, 14), mat, x, y, z);
  m.scale.set(sx, sy, sz);
  return m;
}
function torus(parent, r, tube, x, y, z, mat, rx = 0, ry = 0, rz = 0, arc = Math.PI * 2) {
  return mesh(parent, new THREE.TorusGeometry(r, tube, 10, 36, arc), mat, x, y, z, rx, ry, rz);
}
function cone(parent, r, h, x, y, z, mat, rx = 0, ry = 0, rz = 0, seg = 24) {
  return mesh(parent, new THREE.ConeGeometry(r, h, seg, 1, true), mat, x, y, z, rx, ry, rz);
}
function plane(parent, w, h, x, y, z, mat, rx = 0, ry = 0, rz = 0) {
  return mesh(parent, new THREE.PlaneGeometry(w, h), mat, x, y, z, rx, ry, rz);
}
function disc(parent, r, x, y, z, mat, rx = 0, ry = 0, rz = 0) {
  return mesh(parent, new THREE.CircleGeometry(r, 36), mat, x, y, z, rx, ry, rz);
}
// Cylinder stretched between two points — cables, ropes, braces, rails.
function tubeBetween(parent, ax, ay, az, bx, by, bz, r, mat) {
  const a = new THREE.Vector3(ax, ay, az);
  const b = new THREE.Vector3(bx, by, bz);
  const dir = b.clone().sub(a);
  const len = dir.length();
  const m = mesh(parent, new THREE.CylinderGeometry(r, r, len, 10), mat);
  m.position.copy(a.clone().add(b).multiplyScalar(0.5));
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  return m;
}
// Sagging cable through a shallow quadratic dip.
function sagCable(parent, ax, ay, az, bx, by, bz, sag, r, mat) {
  const steps = 9;
  let px = ax, py = ay, pz = az;
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const x = ax + (bx - ax) * t;
    const y = ay + (by - ay) * t - Math.sin(t * Math.PI) * sag;
    const z = az + (bz - az) * t;
    tubeBetween(parent, px, py, pz, x, y, z, r, mat);
    px = x; py = y; pz = z;
  }
}
// Row of small rivet / bolt heads.
function rivets(parent, x0, y0, x1, y1, z, count, r, mat) {
  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0 : i / (count - 1);
    sph(parent, r, x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, z, mat, 1, 1, 0.55);
  }
}
// Valve hand-wheel: rim, spokes, hub.
function valveWheel(parent, x, y, z, r, mat, rx = 0, ry = 0) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.set(rx, ry, 0);
  parent.add(g);
  torus(g, r, r * 0.13, 0, 0, 0, mat);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI;
    cyl(g, r * 0.09, r * 0.09, r * 2, 0, 0, 0, mat, 0, 0, a + Math.PI / 2, 8);
  }
  cyl(g, r * 0.24, r * 0.24, r * 0.5, 0, 0, 0, mat, Math.PI / 2, 0, 0, 12);
  return g;
}

// ---------------------------------------------------------------------------
// Shaders: wall tiles, water, rust streaks, dawn glow. Each ends with the
// tonemapping + colour-space chunks so these surfaces go through the same
// output transform as the standard materials (without them the raw linear
// colour displayed as sRGB and read washed out).
// ---------------------------------------------------------------------------
function tileMaterial(base, grout, accent, cols, rows, stain = 0.25) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uBase: { value: new THREE.Color(base) },
      uGrout: { value: new THREE.Color(grout) },
      uAccent: { value: new THREE.Color(accent) },
      uGrid: { value: new THREE.Vector2(cols, rows) },
      uStain: { value: stain },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform vec3 uBase; uniform vec3 uGrout; uniform vec3 uAccent;
      uniform vec2 uGrid; uniform float uStain;
      varying vec2 vUv;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p); vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
                   mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
      }
      void main() {
        vec2 cell = floor(vUv * uGrid);
        vec2 f = fract(vUv * uGrid);
        float groutLine = step(f.x, 0.055) + step(0.945, f.x)
                        + step(f.y, 0.07) + step(0.93, f.y);
        float h = hash(cell);
        float h2 = hash(cell + 19.7);
        // Per-tile hue drift: warm cream one tile, vivid teal the next.
        vec3 col = uBase * (0.90 + h * 0.24);
        col = mix(col, col * vec3(1.24, 1.02, 0.66), step(0.66, h) * 0.6);
        col = mix(col, col * vec3(0.62, 1.12, 1.22), step(h, 0.26) * 0.6);
        // Occasional deep-teal accent tile, some of them half-glazed.
        if (h > 0.90) col = mix(col, uAccent, 0.85);
        else if (h2 > 0.93) col = mix(col, uAccent, 0.38);
        // Glaze: diagonal sheen inside each tile plus crackle speckle.
        col *= 0.94 + 0.12 * (f.x * 0.6 + f.y * 0.4);
        col *= 0.97 + noise(vUv * vec2(180.0, 130.0)) * 0.06;
        // Water staining: streaky columns, heavier toward the floor, with
        // a green algae creep along the bottom edge.
        float streak = noise(vec2(vUv.x * 46.0, vUv.y * 3.0));
        float stainMask = step(0.72, streak)
                        * (1.0 - step(0.70, vUv.y)) * uStain;
        col = mix(col, col * vec3(0.55, 0.68, 0.62), stainMask * 0.32);
        // Algae only as a stepped band on the bottom (waterline) edge.
        float algaeBand = step(vUv.y, 0.05) * 0.8
                        + step(vUv.y, 0.11) * step(0.55, noise(vUv * vec2(60.0, 9.0))) * 0.5;
        float algae = algaeBand * uStain;
        col = mix(col, vec3(0.04, 0.40, 0.15), clamp(algae, 0.0, 1.0) * 0.42);
        // Soft sheen sweeping from upper right.
        col += vec3(0.16, 0.11, 0.04)
             * smoothstep(0.4, 1.0, vUv.x + vUv.y * 0.4);
        // Illustrated saturation so tiles never read washed.
        float tlum = dot(col, vec3(0.2126, 0.7152, 0.0722));
        col = mix(vec3(tlum), col, 1.3);
        vec3 groutCol = uGrout * (0.82 + h2 * 0.36);
        col = mix(col, groutCol, clamp(groutLine, 0.0, 1.0));
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}
function waterSurfaceMaterial(color, opacity, warmX = 0.5, warmAmt = 0.0) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uColor: { value: new THREE.Color(color) },
      uOpacity: { value: opacity },
      uWarmX: { value: warmX },
      uWarmAmt: { value: warmAmt },
    },
    vertexShader: `
      varying vec2 vUv; varying vec3 vPos;
      void main() {
        vUv = uv; vPos = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform vec3 uColor; uniform float uOpacity;
      uniform float uWarmX; uniform float uWarmAmt;
      varying vec2 vUv; varying vec3 vPos;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p); vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
                   mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
      }
      void main() {
        float wave = sin(vPos.x * 7.0 + sin(vPos.y * 5.0) * 1.6)
                   * sin(vPos.y * 6.0 - vPos.x * 2.0);
        float ripple = noise(vPos.xy * vec2(3.2, 5.0))
                     * 0.6 + noise(vPos.xy * vec2(9.0, 13.0)) * 0.4;
        float sparkle = step(0.82, wave) * 0.34 + step(0.86, ripple) * 0.30;
        float edge = step(0.02, vUv.x) * step(vUv.x, 0.98)
                   * step(0.03, vUv.y) * step(vUv.y, 0.97);
        // Bright teal body in stepped illustrated bands, emerald
        // shallows, near-white foam flecks.
        float band = floor(ripple * 5.0) / 5.0; // hard illustrated bands
        vec3 col = uColor * (0.78 + band * 0.75);
        col = mix(col, col * vec3(0.55, 1.25, 0.95),
                  step(0.68, ripple) * 0.45);
        col += vec3(0.55, 0.75, 0.70) * sparkle;
        // Threshold foam flecks: solid near-white shapes, no soft wash.
        float foam = step(0.88, noise(vPos.xy * vec2(16.0, 22.0)));
        col = mix(col, vec3(0.90, 0.98, 0.90), foam * 0.88);
        // Warm lantern/lamp reflection streak against the cool water.
        float warmStreak = step(abs(vUv.x - uWarmX), 0.16)
                         * step(0.42, noise(vec2(vUv.x * 60.0, vUv.y * 14.0)));
        col += vec3(1.15, 0.52, 0.10) * warmStreak * uWarmAmt;
        gl_FragColor = vec4(col, uOpacity * (0.84 + 0.16 * edge));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}
function waterVolumeMaterial(color, opacity, warmX = 0.5, warmAmt = 0.0) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uColor: { value: new THREE.Color(color) },
      uOpacity: { value: opacity },
      uWarmX: { value: warmX },
      uWarmAmt: { value: warmAmt },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform vec3 uColor; uniform float uOpacity;
      uniform float uWarmX; uniform float uWarmAmt;
      varying vec2 vUv;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p); vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
                   mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
      }
      void main() {
        // Bright teal skin near the surface down to deep blue-green.
        float depth = 1.0 - vUv.y;
        vec3 col = uColor * (1.65 - depth * 0.95);
        col = mix(col, col * vec3(0.45, 0.95, 1.25), depth * 0.6);
        // Drifting murk bands and suspended sediment flecks.
        float murkRaw = noise(vec2(vUv.x * 22.0, vUv.y * 5.0)) * 0.6
                   + noise(vec2(vUv.x * 55.0, vUv.y * 16.0)) * 0.4;
        float murk = floor(murkRaw * 4.0) / 4.0; // stepped bands
        col *= 0.90 + murk * 0.24;
        float fleck = step(0.93, noise(vec2(vUv.x * 160.0, vUv.y * 90.0)));
        col += vec3(0.45, 0.62, 0.55) * fleck * 0.45;
        // Warm glow bleeding in from the lantern/lamp side.
        float warm = (1.0 - smoothstep(0.0, 0.42, abs(vUv.x - uWarmX)))
                   * smoothstep(0.15, 0.95, vUv.y);
        col += vec3(1.10, 0.48, 0.10) * warm * uWarmAmt;
        gl_FragColor = vec4(col, uOpacity * (0.55 + depth * 0.45));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}
function rustStreakMaterial(color = 0xbd5b07, strength = 1.0) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uColor: { value: new THREE.Color(color) },
      uStrength: { value: strength },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform vec3 uColor; uniform float uStrength;
      varying vec2 vUv;
      float hash(float p) { return fract(sin(p * 127.1) * 43758.5453); }
      float hash2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p); vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash2(i), hash2(i + vec2(1.0, 0.0)), f.x),
                   mix(hash2(i + vec2(0.0, 1.0)), hash2(i + vec2(1.0, 1.0)), f.x), f.y);
      }
      void main() {
        // Narrow drip streaks hung from the top edge (the fitting/seam
        // this plane is placed under), tapering in stepped widths.
        float colId = floor(vUv.x * 9.0);
        float colF = fract(vUv.x * 9.0);
        float colStrength = hash(colId);
        float halfW = 0.10 + floor(vUv.y * 4.0) / 4.0 * 0.20;
        float streak = step(abs(colF - 0.5), halfW);
        float blotch = noise(vec2(vUv.x * 26.0, vUv.y * 6.0)) * 0.65
                     + noise(vec2(vUv.x * 70.0, vUv.y * 18.0)) * 0.35;
        float breakup = step(0.30, blotch); // hard holes, no soft wash
        float fade = floor(pow(vUv.y, 1.6) * 4.0 + 0.5) / 4.0
                   * step(0.42, colStrength);
        float a = streak * breakup * fade * (0.22 + colStrength * 0.40)
                * uStrength;
        a = floor(a * 4.0 + 0.5) / 4.0; // stepped alpha
        vec3 col = mix(uColor * 1.25, uColor * 0.55, step(0.58, blotch));
        gl_FragColor = vec4(col, a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}
function dawnGlowMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTop: { value: new THREE.Color(0x61ccd2) },
      uHorizon: { value: new THREE.Color(0xffc681) },
      uSun: { value: new THREE.Color(0xffe5b8) },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform vec3 uTop; uniform vec3 uHorizon; uniform vec3 uSun;
      varying vec2 vUv;
      void main() {
        vec3 col = mix(uHorizon, uTop, smoothstep(0.25, 0.95, vUv.y));
        // Warm band hugging the horizon under the cooler sky.
        col = mix(col, vec3(1.05, 0.48, 0.16),
                  (1.0 - smoothstep(0.30, 0.42, vUv.y)) * 0.35);
        float sun = smoothstep(0.34, 0.02, distance(vUv, vec2(0.62, 0.34)));
        col += uSun * sun * 1.1;
        // Deep teal sea with a gold glitter path under the sun.
        float sea = smoothstep(0.30, 0.28, vUv.y);
        col = mix(col, vec3(0.02, 0.38, 0.48), sea * 0.88);
        float glitter = sea * smoothstep(0.16, 0.0, abs(vUv.x - 0.62))
                      * (0.5 + 0.5 * sin(vUv.y * 220.0));
        col += uSun * glitter * 0.55;
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}

// ---------------------------------------------------------------------------
// Shared room shell: back wall, side walls, floor, partial ceiling, skirting,
// panel seams, rivets, floor striping. Layered colour detail: the back and
// side walls are skinned with individually tinted panel plates, the floor
// with checker plates and the ceiling with plates, all drawn from the
// per-room material families (panelMats / sidePanelMats / floorMats) so no
// large surface is one flat colour. Returns useful dimensions.
// ---------------------------------------------------------------------------
function roomShell(parent, opts) {
  const {
    floorY, width, height, wallMat, sideMat, floorMat, trimMat,
    backZ = -1.6, frontZ = 1.75, seamMat = trimMat,
    panelMats = [wallMat], sidePanelMats = panelMats, floorMats = [floorMat],
  } = opts;
  const depth = frontZ - backZ;
  const midZ = (backZ + frontZ) / 2;
  const topY = floorY + height;

  // Back wall and side walls (side walls stop short of the camera plane).
  box(parent, width + 0.36, height, 0.18, 0, floorY + height / 2, backZ - 0.09, wallMat);
  box(parent, 0.18, height, depth, -width / 2 - 0.09, floorY + height / 2, midZ, sideMat);
  box(parent, 0.18, height, depth, width / 2 + 0.09, floorY + height / 2, midZ, sideMat);
  // Floor slab with a raised lip at the cutaway edge.
  box(parent, width + 0.36, 0.18, depth + 0.18, 0, floorY - 0.09, midZ, floorMat);
  box(parent, width + 0.36, 0.1, 0.12, 0, floorY - 0.02, frontZ + 0.06, trimMat);
  // --- Layered panel/plate skin over the plain slabs ---------------------
  // Back-wall panel plates (3 rows), each neighbour a different tint; the
  // bathroom tile sheet and the air-pocket tile band sit just in front.
  const panels = Math.max(3, Math.round(width / 1.45));
  const panelW = width / panels;
  const panelH = height / 3;
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < panels; col++) {
      const idx = col + row * 2 + ((col + row) % 4 === 0 ? 3 : 0);
      box(parent, panelW - 0.055, panelH - 0.055, 0.016,
        -width / 2 + panelW * (col + 0.5), floorY + panelH * (row + 0.5),
        backZ + 0.008, pickVar(panelMats, idx));
    }
  }
  // Side-wall panel plates, two rows deep.
  for (const sx of [-1, 1]) {
    for (let row = 0; row < 2; row++) {
      for (let seg = 0; seg < 4; seg++) {
        box(parent, 0.016, height / 2 - 0.06, depth / 4 - 0.06,
          sx * (width / 2 - 0.008), floorY + height * (row + 0.5) / 2,
          backZ + depth * (seg + 0.5) / 4,
          pickVar(sidePanelMats, seg * 2 + row + (sx > 0 ? 3 : 0)));
      }
    }
  }
  // Floor checker plates: alternating families with an occasional accent
  // plate, grout gaps showing the darker slab between them.
  const floorCols = Math.max(4, Math.round(width / 0.92));
  const floorRows = 4;
  const plateW = width / floorCols;
  const plateD = depth / floorRows;
  for (let row = 0; row < floorRows; row++) {
    for (let col = 0; col < floorCols; col++) {
      const accent = det01(col * 17 + row * 31 + Math.round(floorY)) > 0.72 ? 1 : 0;
      box(parent, plateW - 0.045, 0.014, plateD - 0.045,
        -width / 2 + plateW * (col + 0.5), floorY + 0.007,
        backZ + plateD * (row + 0.5),
        pickVar(floorMats, ((col + row) % 2) * 2 + accent));
    }
  }
  // Ceiling plates under the back slab.
  for (let col = 0; col < panels; col++) {
    box(parent, panelW - 0.06, 0.016, 1.42,
      -width / 2 + panelW * (col + 0.5), topY - 0.008, backZ + 0.75,
      pickVar(sidePanelMats, col + 1));
  }
  // Partial ceiling: slab over the back half plus open beams toward camera.
  box(parent, width + 0.36, 0.16, 1.5, 0, topY + 0.08, backZ + 0.75, sideMat);
  for (const bz of [backZ + 1.65, backZ + 2.45]) {
    box(parent, width + 0.2, 0.17, 0.2, 0, topY - 0.02, bz, trimMat);
  }
  box(parent, width + 0.36, 0.22, 0.14, 0, topY - 0.05, backZ + 0.07, trimMat);
  // Skirting boards and a waist-height rub rail on the back wall.
  box(parent, width, 0.22, 0.05, 0, floorY + 0.11, backZ + 0.03, trimMat);
  box(parent, 0.05, 0.22, depth, -width / 2 + 0.03, floorY + 0.11, midZ, trimMat);
  box(parent, 0.05, 0.22, depth, width / 2 - 0.03, floorY + 0.11, midZ, trimMat);
  // Vertical + horizontal panel seams and rivet columns/rows on the back wall.
  for (let i = 1; i < panels; i++) {
    const x = -width / 2 + panelW * i;
    box(parent, 0.035, height - 0.3, 0.03, x, floorY + height / 2, backZ + 0.02, seamMat);
    rivets(parent, x + 0.09, floorY + 0.45, x + 0.09, topY - 0.45, backZ + 0.03, 7, 0.028, trimMat);
  }
  for (let row = 1; row < 3; row++) {
    const y = floorY + panelH * row;
    box(parent, width - 0.1, 0.035, 0.03, 0, y, backZ + 0.02, seamMat);
    rivets(parent, -width / 2 + 0.3, y + 0.09, width / 2 - 0.3, y + 0.09, backZ + 0.03, panels * 3, 0.026, trimMat);
  }
  rivets(parent, -width / 2 + 0.3, topY - 0.32, width / 2 - 0.3, topY - 0.32, backZ + 0.03, panels * 3, 0.028, trimMat);
  // Floor planks / plate strips running toward the camera.
  const strips = Math.round(width / 0.62);
  for (let i = 0; i <= strips; i++) {
    const x = -width / 2 + (width / strips) * i;
    box(parent, 0.03, 0.01, depth - 0.1, x, floorY + 0.016, midZ, seamMat);
  }
  for (let i = 0; i < 4; i++) {
    const z = backZ + 0.5 + i * ((depth - 0.8) / 3);
    box(parent, width - 0.1, 0.01, 0.03, 0, floorY + 0.016, z, seamMat);
  }
  return { floorY, width, height, topY, backZ, frontZ, depth, midZ };
}

// Seven-segment style digit built from small boxes (day counter, plates).
const SEGMENTS = {
  0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc',
  5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg',
};
function digit(parent, n, x, y, z, s, mat) {
  const on = SEGMENTS[n] || '';
  const w = 0.34 * s, h = 0.58 * s, t = 0.075 * s;
  const segs = {
    a: [0, h / 2, w, t], g: [0, 0, w, t], d: [0, -h / 2, w, t],
    f: [-w / 2, h / 4, t, h / 2], b: [w / 2, h / 4, t, h / 2],
    e: [-w / 2, -h / 4, t, h / 2], c: [w / 2, -h / 4, t, h / 2],
  };
  for (const key of Object.keys(segs)) {
    if (!on.includes(key)) continue;
    const [dx, dy, sw, sh] = segs[key];
    box(parent, sw, sh, 0.03, x + dx, y + dy, z, mat);
  }
}

// ===========================================================================
// BATHROOM / GALLEY — floor y=20. Warm cream + teal tiles, dawn porthole.
// ===========================================================================
function buildBathroom() {
  const g = new THREE.Group();
  g.name = 'bathroom';
  const floorY = 20, width = 7, height = 4.6;

  const cream = std(0xffe2af, 0.85, 0, { tex: 'paint', grime: 0.16 });
  const sideWall = std(0xfcd087, 0.9, 0, { tex: 'paint', grime: 0.2 });
  const floorMat = std(0x2b8e80, 0.6, 0.05, { tex: 'floor', grime: 0.35 });
  const trim = std(0x196f75, 0.58, 0.3, { tex: 'steel', grime: 0.3 });
  const chrome = std(0xd6ecdd, 0.3, 0.85, { tex: 'steel', grime: 0.12 });
  const steel = std(0x95c6a9, 0.48, 0.72, { tex: 'steel', grime: 0.3 });
  const porcelain = std(0xfff0d8, 0.26, 0, { tex: 'porcelain' });
  const teal = std(0x10ae9e, 0.55, 0, { tex: 'tile' });
  const tealDark = std(0x066e80, 0.6, 0, { tex: 'tile' });
  const wood = std(0xc47a24, 0.85, 0, { tex: 'wood' });
  const woodDark = std(0x99551a, 0.9, 0, { tex: 'wood' });
  const red = std(0xe83a1e, 0.55, 0.25, { tex: 'steel', grime: 0.3 });
  const brass = std(0xf2a322, 0.32, 0.85, { tex: 'steel', grime: 0.18 });
  // Panel/plate/tile families: warm cream + mint walls, teal-and-cream
  // checker floor with emerald and amber accent plates.
  const panelMats = variedMats(
    [0xffe2af, 0xffd592, 0xefe8ae, 0xc3eac9, 0xffd28b], 0.85, 0, 'paint', { grime: 0.18 });
  const sidePanelMats = variedMats(
    [0xfcdca0, 0xbbf0b4, 0xbfe6cb, 0xfcd087, 0xb0dec1], 0.88, 0, 'paint', { grime: 0.22 });
  const floorMats = variedMats(
    [0x12a896, 0x44af95, 0xfadaa0, 0xf5902d], 0.5, 0.05, 'floor', { grime: 0.35 });
  const tealTiles = variedMats(
    [0x10ae9e, 0x066e80, 0x19c5b3, 0x0c8a9d, 0x18ab8e], 0.42, 0, 'tile');
  const sageTiles = variedMats(
    [0xa9e5ab, 0x8ad191, 0xefe8ae, 0x85d4bd], 0.5, 0, 'tile');

  const shell = roomShell(g, {
    floorY, width, height, wallMat: cream, sideMat: sideWall,
    floorMat, trimMat: trim, seamMat: std(0xab833d, 0.85, 0.1, { tex: 'steel', grime: 0.3 }),
    panelMats, sidePanelMats, floorMats,
  });

  // Tiled back wall: shader tiles plus real grout strips along the edges.
  const tiles = plane(g, width - 0.05, height - 0.25, 0, floorY + height / 2 + 0.02, -1.575,
    tileMaterial(0xfee2ab, 0x55929e, 0x008596, 16, 10, 0.22));
  tiles.castShadow = false;
  // Teal tile band at waist height, built from individual varied tiles,
  // edged with mustard and cream border strips.
  const mustardTile = std(0xffaa1f, 0.5, 0, { tex: 'tile' });
  const creamTile = std(0xffe2af, 0.5, 0, { tex: 'tile' });
  for (let i = 0; i < 14; i++) {
    const x = -3.25 + i * 0.5;
    box(g, 0.46, 0.3, 0.035, x, floorY + 1.62, -1.555, pickVar(tealTiles, i * 2));
    box(g, 0.46, 0.055, 0.04, x, floorY + 1.805, -1.552,
      i % 2 ? mustardTile : creamTile);
    box(g, 0.46, 0.055, 0.04, x, floorY + 1.435, -1.552,
      i % 2 ? creamTile : mustardTile);
  }
  // Faint warm water stains under the porthole and sink (clean room, so
  // these stay subtle against the bright tiles).
  const bathStain = rustStreakMaterial(0xda8013, 0.4);
  [[0.55, floorY + 2.15, 0.55], [-1.05, floorY + 1.55, 0.5]].forEach(([x, y, w]) => {
    const p = plane(g, w, 1.1, x, y, -1.545, bathStain);
    p.castShadow = false;
  });
  // Side-wall tile wainscot strips.
  for (const sx of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      box(g, 0.035, 1.5, 0.5, sx * (width / 2 - 0.02), floorY + 0.85, -1.3 + i * 0.55,
        pickVar(sageTiles, i + (sx > 0 ? 2 : 0)));
    }
    box(g, 0.05, 0.07, 3.3, sx * (width / 2 - 0.02), floorY + 1.64, 0.05, trim);
  }

  // --- Toilet, left, closed lid -------------------------------------------
  const tx = -2.5;
  box(g, 0.78, 0.85, 0.34, tx, floorY + 1.62, -1.38, porcelain);            // tank
  box(g, 0.86, 0.09, 0.4, tx, floorY + 2.09, -1.38, porcelain);             // tank lid
  cyl(g, 0.09, 0.09, 0.05, tx + 0.22, floorY + 2.16, -1.38, chrome);        // flush button
  cyl(g, 0.05, 0.05, 0.3, tx - 0.28, floorY + 1.05, -1.45, chrome);         // feed pipe
  valveWheel(g, tx - 0.28, floorY + 0.82, -1.34, 0.11, red);
  cyl(g, 0.3, 0.2, 0.78, tx, floorY + 0.42, -0.95, porcelain);              // pedestal bowl
  sph(g, 0.42, tx, floorY + 0.82, -0.92, porcelain, 0.92, 0.52, 1.18);      // bowl belly
  const lid = cyl(g, 0.4, 0.42, 0.09, tx, floorY + 1.02, -0.92, std(0xfedb9d, 0.45));
  lid.scale.z = 1.22;                                                       // closed lid
  cyl(g, 0.07, 0.07, 0.5, tx, floorY + 1.1, -1.32, chrome, 0, 0, Math.PI / 2); // hinge bar
  box(g, 0.55, 0.07, 0.5, tx, floorY + 0.035, -0.95, std(0x69b185, 0.95));  // bath mat under
  // Paper roll on the side wall + spare rolls on the tank.
  cyl(g, 0.035, 0.035, 0.34, -3.42, floorY + 1.45, -0.95, chrome, Math.PI / 2);
  const roll = cyl(g, 0.13, 0.13, 0.24, -3.38, floorY + 1.45, -0.95, std(0xfff4e2, 0.95), Math.PI / 2);
  roll.rotation.z = Math.PI / 2;
  box(g, 0.2, 0.34, 0.02, -3.3, floorY + 1.2, -0.82, std(0xfff4e2, 0.95), 0.12);
  cyl(g, 0.11, 0.11, 0.2, tx - 0.2, floorY + 2.24, -1.38, std(0xfff4e2, 0.95));
  cyl(g, 0.11, 0.11, 0.2, tx + 0.05, floorY + 2.24, -1.42, std(0xfff0d8, 0.95));

  // --- Sink + mirror, centre-left -----------------------------------------
  const sx = -1.05;
  cyl(g, 0.16, 0.24, 0.95, sx, floorY + 0.48, -1.08, porcelain);            // pedestal
  cyl(g, 0.3, 0.3, 0.08, sx, floorY + 0.04, -1.08, porcelain);
  const basin = cyl(g, 0.52, 0.34, 0.24, sx, floorY + 1.06, -1.05, porcelain, 0, 0, 0, 28);
  basin.scale.z = 0.82;
  const basinInner = cyl(g, 0.44, 0.3, 0.1, sx, floorY + 1.14, -1.05, std(0xf0eec8, 0.35), 0, 0, 0, 28);
  basinInner.scale.z = 0.82;
  cyl(g, 0.055, 0.055, 0.03, sx, floorY + 1.17, -1.05, chrome);             // drain
  cyl(g, 0.045, 0.055, 0.42, sx, floorY + 1.36, -1.38, chrome);             // faucet riser
  torus(g, 0.17, 0.04, sx, floorY + 1.56, -1.22, chrome, 0, Math.PI / 2, 0, Math.PI); // gooseneck
  cyl(g, 0.035, 0.045, 0.14, sx, floorY + 1.48, -1.05, chrome);             // spout
  for (const hx of [-0.24, 0.24]) {
    cyl(g, 0.04, 0.04, 0.16, sx + hx, floorY + 1.24, -1.4, chrome);
    valveWheel(g, sx + hx, floorY + 1.36, -1.4, 0.085, hx < 0 ? std(0x1c95bc, 0.5) : red, Math.PI / 2);
  }
  cyl(g, 0.04, 0.04, 0.85, sx, floorY + 0.45, -1.42, chrome);               // waste pipe
  torus(g, 0.14, 0.04, sx, floorY + 0.62, -1.28, chrome, 0, Math.PI / 2, Math.PI, Math.PI);
  // Mirror: polished metal plate in a brass frame, with shine slashes.
  const mirrorMat = std(0xdaede1, 0.06, 1.0, { envMapIntensity: 1.9 });
  box(g, 0.98, 1.28, 0.06, sx, floorY + 2.62, -1.53, brass);
  const mirror = plane(g, 0.86, 1.16, sx, floorY + 2.62, -1.49, mirrorMat);
  mirror.castShadow = false;
  const shineMat = std(0xffffff, 0.2, 0, { transparent: true, opacity: 0.32, depthWrite: false });
  plane(g, 0.16, 1.05, sx - 0.18, floorY + 2.62, -1.485, shineMat, 0, 0, 0.42).castShadow = false;
  plane(g, 0.07, 0.9, sx + 0.08, floorY + 2.58, -1.485, shineMat, 0, 0, 0.42).castShadow = false;
  // Shelf under the mirror with bottles, soap, toothbrush cup.
  box(g, 1.15, 0.06, 0.3, sx, floorY + 1.88, -1.4, wood);
  box(g, 0.05, 0.18, 0.24, sx - 0.48, floorY + 1.76, -1.42, steel);
  box(g, 0.05, 0.18, 0.24, sx + 0.48, floorY + 1.76, -1.42, steel);
  const bottleCols = [0x2da2be, 0x9ec59f, 0xffa011, 0xbd5091];
  bottleCols.forEach((c, i) => {
    const bx = sx - 0.42 + i * 0.17;
    cyl(g, 0.055, 0.065, 0.3, bx, floorY + 2.06, -1.42, std(c, 0.4));
    cyl(g, 0.03, 0.03, 0.09, bx, floorY + 2.25, -1.42, std(0x305075, 0.5));
  });
  box(g, 0.24, 0.05, 0.15, sx - 0.32, floorY + 1.94, -1.32, std(0xffe3ad, 0.6)); // soap dish
  box(g, 0.17, 0.06, 0.1, sx - 0.32, floorY + 1.99, -1.32, std(0xfea1b6, 0.55), 0, 0.3); // soap bar
  // Toothbrush cup with three brushes.
  cyl(g, 0.1, 0.085, 0.24, sx + 0.42, floorY + 2.03, -1.36, teal, 0, 0, 0, 18);
  torus(g, 0.1, 0.016, sx + 0.42, floorY + 2.15, -1.36, tealDark, Math.PI / 2);
  [[0xfe2b14, -0.16], [0x2696d4, 0.05], [0xffaa1f, 0.24]].forEach(([c, lean], i) => {
    const bx = sx + 0.38 + i * 0.045;
    cyl(g, 0.016, 0.02, 0.42, bx, floorY + 2.3, -1.36, std(c, 0.5), 0, 0, lean, 8);
    box(g, 0.05, 0.11, 0.035, bx - Math.sin(lean) * 0.24, floorY + 2.53, -1.36, std(0xffe8bd, 0.7), 0, 0, lean);
  });
  // Wall cabinet beside the mirror.
  box(g, 0.55, 0.85, 0.16, -1.95, floorY + 2.7, -1.47, std(0x9fd8a0, 0.6));
  box(g, 0.47, 0.77, 0.03, -1.95, floorY + 2.7, -1.38, std(0x8ac59b, 0.6));
  sph(g, 0.035, -1.76, floorY + 2.7, -1.34, brass);
  box(g, 0.2, 0.07, 0.02, -1.95, floorY + 2.98, -1.36, red);                // first-aid cross
  box(g, 0.07, 0.2, 0.02, -1.95, floorY + 2.98, -1.36, red);

  // --- Porthole with dawn glow, centre ------------------------------------
  const px = 0.55, py = floorY + 3.05;
  torus(g, 0.56, 0.09, px, py, -1.5, brass);
  torus(g, 0.47, 0.035, px, py, -1.47, steel);
  const dawn = disc(g, 0.5, px, py, -1.56, dawnGlowMaterial());
  dawn.castShadow = false;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    sph(g, 0.045, px + Math.cos(a) * 0.56, py + Math.sin(a) * 0.56, -1.42, steel, 1, 1, 0.6);
  }
  box(g, 0.05, 0.95, 0.04, px, py, -1.46, steel);                           // cross bars
  box(g, 0.95, 0.05, 0.04, px, py, -1.46, steel);
  valveWheel(g, px + 0.72, py - 0.55, -1.42, 0.14, red);                    // dogging wheel
  // Faint dawn shaft slanting down to the floor.
  const shaftMat = std(0xffd8a0, 1, 0, {
    transparent: true, opacity: 0.13, depthWrite: false,
    blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  });
  const shaft = cone(g, 0.85, 3.4, px - 0.35, py - 1.55, -0.55, shaftMat, 0.5, 0, 0.22);
  shaft.castShadow = false; shaft.receiveShadow = false;

  // --- Towel rail, hooks, towels ------------------------------------------
  const railY = floorY + 2.28;
  cyl(g, 0.035, 0.035, 1.5, 1.62, railY, -1.34, chrome, 0, 0, Math.PI / 2);
  for (const mx of [0.92, 2.32]) {
    cyl(g, 0.03, 0.03, 0.24, mx, railY, -1.45, chrome, Math.PI / 2);
    cyl(g, 0.07, 0.07, 0.04, mx, railY, -1.56, chrome, Math.PI / 2);
  }
  // Draped towel: folded-over segments with a stripe.
  function towel(x, w, len, mat, stripeMat) {
    box(g, w, 0.07, 0.16, x, railY + 0.03, -1.34, mat);
    box(g, w, len, 0.045, x, railY - len / 2, -1.27, mat, 0.04);
    box(g, w, len * 0.72, 0.045, x, railY - len * 0.36, -1.43, mat, -0.03);
    box(g, w, 0.09, 0.05, x, railY - len + 0.14, -1.255, stripeMat, 0.04);
    for (let i = 0; i < 5; i++) {
      box(g, 0.025, 0.09, 0.02, x - w / 2 + 0.06 + i * (w - 0.12) / 4, railY - len - 0.03, -1.25, mat);
    }
  }
  towel(1.28, 0.52, 0.95, std(0xffe0ab, 0.96, 0, { tex: 'fabric' }), teal);
  towel(1.95, 0.44, 0.8, std(0x10ae9e, 0.96, 0, { tex: 'fabric' }), std(0xffaa1f, 0.96, 0, { tex: 'fabric' }));
  // Hooks row with a hanging washcloth and a cap.
  box(g, 0.85, 0.09, 0.05, 0.35, floorY + 2.05, -1.53, woodDark);
  for (let i = 0; i < 3; i++) {
    const hx = 0.08 + i * 0.27;
    torus(g, 0.06, 0.018, hx, floorY + 1.98, -1.46, brass, 0, 0, Math.PI * 0.9, Math.PI * 1.2);
  }
  box(g, 0.26, 0.42, 0.04, 0.08, floorY + 1.72, -1.44, std(0xffa011, 0.95), 0.06, 0, 0.05);
  sph(g, 0.17, 0.62, floorY + 1.95, -1.42, std(0x277798, 0.9), 1, 0.55, 1); // cap
  cyl(g, 0.19, 0.19, 0.03, 0.62, floorY + 1.9, -1.32, std(0x277798, 0.9));

  // --- Wall grab rail under the towels ------------------------------------
  cyl(g, 0.04, 0.04, 2.3, 1.15, floorY + 1.18, -1.36, steel, 0, 0, Math.PI / 2);
  for (const mx of [0.15, 1.15, 2.15]) {
    cyl(g, 0.03, 0.03, 0.22, mx, floorY + 1.18, -1.46, steel, Math.PI / 2);
    sph(g, 0.05, mx, floorY + 1.18, -1.36, steel);
  }

  // --- Lamp practical above the sink ---------------------------------------
  const lampX = -1.05, lampY = floorY + 3.85;
  box(g, 0.16, 0.3, 0.06, lampX, lampY, -1.54, brass);
  cyl(g, 0.025, 0.025, 0.34, lampX, lampY + 0.08, -1.38, brass, Math.PI / 2);
  cone(g, 0.24, 0.22, lampX, lampY + 0.12, -1.22, tealDark, Math.PI);
  const bulb = sph(g, 0.1, lampX, lampY - 0.02, -1.22,
    std(0xffd8a0, 0.4, 0, { emissive: 0xff9e2e, emissiveIntensity: 3.2 }));
  bulb.castShadow = false;
  const lampLight = new THREE.PointLight(0xffb84d, 30, 9, 2);
  lampLight.position.set(lampX, lampY - 0.05, -1.05);
  g.add(lampLight);
  // Pale-gold daylight spilling in through the porthole.
  const portholeLight = new THREE.PointLight(0xffc266, 17, 8, 2);
  portholeLight.position.set(0.55, floorY + 3.0, -0.65);
  g.add(portholeLight);
  // Second small caged lamp near the door.
  const lamp2 = sph(g, 0.08, 2.35, floorY + 3.9, -1.4,
    std(0xffe0b0, 0.4, 0, { emissive: 0xffb75f, emissiveIntensity: 2.2 }));
  lamp2.castShadow = false;
  torus(g, 0.12, 0.015, 2.35, floorY + 3.9, -1.4, steel);
  torus(g, 0.12, 0.015, 2.35, floorY + 3.9, -1.4, steel, Math.PI / 2);

  // --- Door frame + ajar door, right ---------------------------------------
  const dx = 2.92;
  box(g, 0.14, 3.25, 0.22, dx - 0.55, floorY + 1.62, -1.5, trim);
  box(g, 0.14, 3.25, 0.22, dx + 0.55, floorY + 1.62, -1.5, trim);
  box(g, 1.24, 0.16, 0.22, dx, floorY + 3.32, -1.5, trim);
  box(g, 1.1, 0.08, 0.3, dx, floorY + 0.04, -1.45, steel);                 // threshold
  plane(g, 0.96, 3.15, dx, floorY + 1.62, -1.63, std(0x254348, 1)).castShadow = false; // dark beyond
  const door = new THREE.Group();
  door.position.set(dx - 0.48, floorY, -1.5);
  door.rotation.y = -0.5;
  g.add(door);
  box(door, 0.96, 3.12, 0.09, 0.48, 1.56, 0, std(0x12a896, 0.58, 0.35, { tex: 'steel', grime: 0.4 }));
  box(door, 0.78, 1.15, 0.04, 0.48, 0.78, 0.06, std(0x0c7483, 0.62, 0.35, { tex: 'steel', grime: 0.45 })); // lower panel
  box(door, 0.78, 0.5, 0.04, 0.48, 2.62, 0.06, std(0x18ab8e, 0.62, 0.35, { tex: 'steel', grime: 0.4 }));  // upper panel
  torus(door, 0.21, 0.045, 0.48, 2.18, 0.06, brass);                        // door porthole
  disc(door, 0.19, 0.48, 2.18, 0.05, std(0xb6e4db, 0.15, 0.4, { emissive: 0x58b4ab, emissiveIntensity: 0.85 }));
  box(door, 0.8, 0.34, 0.03, 0.48, 0.2, 0.07, steel);                       // kick plate
  cyl(door, 0.035, 0.035, 0.3, 0.82, 1.55, 0.14, chrome, 0, 0, Math.PI / 2); // lever
  sph(door, 0.055, 0.82, 1.55, 0.07, chrome);
  for (const hy of [0.5, 1.6, 2.7]) box(door, 0.09, 0.24, 0.06, 0.02, hy, 0.05, steel);
  for (let i = 0; i < 5; i++) {                                             // hazard stripes
    box(door, 0.13, 0.07, 0.02, 0.16 + i * 0.17, 3.0, 0.06, i % 2 ? std(0x233a55, 0.8) : std(0xffaa1f, 0.7), 0, 0, 0.5);
  }

  // --- Pipes: ceiling run, corner risers, valves, flanges ------------------
  cyl(g, 0.09, 0.09, width - 0.4, 0, floorY + 4.28, -1.32, steel, 0, 0, Math.PI / 2);
  cyl(g, 0.06, 0.06, width - 0.4, 0, floorY + 4.08, -1.42, std(0x6ab587, 0.5, 0.7), 0, 0, Math.PI / 2);
  for (let i = 0; i < 6; i++) {
    const x = -2.9 + i * 1.16;
    torus(g, 0.1, 0.022, x, floorY + 4.28, -1.32, trim, 0, Math.PI / 2);
    box(g, 0.05, 0.24, 0.05, x, floorY + 4.46, -1.32, trim);
  }
  cyl(g, 0.085, 0.085, height - 0.3, -3.32, floorY + height / 2, -1.35, steel);
  cyl(g, 0.06, 0.06, height - 0.3, -3.14, floorY + height / 2, -1.45, std(0xe37315, 0.55, 0.5));
  for (const fy of [0.7, 2.2, 3.7]) {
    cyl(g, 0.13, 0.13, 0.09, -3.32, floorY + fy, -1.35, trim);
    cyl(g, 0.095, 0.095, 0.08, -3.14, floorY + fy + 0.3, -1.45, trim);
  }
  torus(g, 0.22, 0.085, -3.1, floorY + 4.28, -1.32, steel, 0, 0, 0, Math.PI / 2);
  valveWheel(g, -3.32, floorY + 1.55, -1.12, 0.17, red);
  cyl(g, 0.04, 0.04, 0.24, -3.32, floorY + 1.55, -1.26, steel, Math.PI / 2);
  // Coloured pipe bands.
  for (const [bx, c] of [[-1.8, 0x1c95bc], [0.4, 0xe83a1e], [2.2, 0xffaa1f]]) {
    cyl(g, 0.098, 0.098, 0.14, bx, floorY + 4.28, -1.32, std(c, 0.6), 0, 0, Math.PI / 2);
  }
  // Ceiling vent grille.
  box(g, 0.9, 0.07, 0.6, 1.5, floorY + 4.52, -0.95, trim);
  for (let i = 0; i < 5; i++) box(g, 0.8, 0.03, 0.07, 1.5, floorY + 4.47, -1.16 + i * 0.11, steel, 0.5);

  // --- Floor drain + wet sheen ---------------------------------------------
  cyl(g, 0.24, 0.24, 0.03, 0.85, floorY + 0.015, 0.55, trim, 0, 0, 0, 28);
  cyl(g, 0.19, 0.19, 0.035, 0.85, floorY + 0.02, 0.55, std(0x34585a, 0.7, 0.4), 0, 0, 0, 28);
  for (let i = 0; i < 5; i++) {
    box(g, 0.3, 0.02, 0.035, 0.85, floorY + 0.04, 0.42 + i * 0.065, steel);
  }
  const wet = disc(g, 0.75, 0.7, floorY + 0.024, 0.45,
    std(0x9fd8a0, 0.1, 0.3, { transparent: true, opacity: 0.20, depthWrite: false }), -Math.PI / 2);
  wet.castShadow = false; wet.scale.set(1.3, 0.8, 1);
  // Striped rug runner.
  for (let i = 0; i < 7; i++) {
    box(g, 0.34, 0.025, 1.5, -0.9 + i * 0.35, floorY + 0.013, 0.55,
      std([0xed6212, 0xfadaa0, 0x12a896][i % 3], 0.98, 0, { tex: 'fabric' }));
  }

  // --- Galley counter edge, foreground left, with pot ----------------------
  const cg = new THREE.Group();
  cg.position.set(-2.72, floorY, 0.98);
  cg.rotation.y = 0.1;
  g.add(cg);
  box(cg, 1.45, 0.92, 1.05, 0, 0.46, 0, std(0x399a87, 0.7));
  box(cg, 1.58, 0.09, 1.18, 0, 0.97, 0, wood);                              // worktop
  box(cg, 0.6, 0.68, 0.04, -0.36, 0.48, 0.54, std(0x2b8e7a, 0.7));         // cabinet doors
  box(cg, 0.6, 0.68, 0.04, 0.36, 0.48, 0.54, std(0x2b8e7a, 0.7));
  sph(cg, 0.04, -0.1, 0.48, 0.58, brass);
  sph(cg, 0.04, 0.1, 0.48, 0.58, brass);
  box(cg, 1.3, 0.14, 0.04, 0, 0.84, 0.54, std(0x237b82, 0.65, 0.25, { tex: 'steel', grime: 0.35 })); // drawer
  // Cabinet-front panel plates and worktop plank grooves (layered detail).
  box(cg, 0.5, 0.56, 0.02, -0.36, 0.48, 0.565, std(0x1e988f, 0.62, 0.3, { tex: 'steel', grime: 0.35 }));
  box(cg, 0.5, 0.56, 0.02, 0.36, 0.48, 0.565, std(0x16707c, 0.62, 0.3, { tex: 'steel', grime: 0.4 }));
  for (let i = 0; i < 4; i++) {
    box(cg, 1.52, 0.008, 0.025, 0, 1.018, -0.42 + i * 0.28, woodDark);
  }
  cyl(cg, 0.025, 0.025, 0.4, 0, 0.84, 0.58, chrome, 0, 0, Math.PI / 2);
  // Stove rings + big pot with lid and steam.
  for (const [rx, rz] of [[-0.42, -0.22], [0.35, 0.28]]) {
    cyl(cg, 0.24, 0.24, 0.03, rx, 1.03, rz, std(0x243d59, 0.6, 0.5), 0, 0, 0, 24);
    torus(cg, 0.16, 0.02, rx, 1.05, rz, std(0x74593a, 0.5, 0.6), Math.PI / 2);
  }
  cyl(cg, 0.3, 0.27, 0.42, -0.42, 1.27, -0.22, steel, 0, 0, 0, 26);         // pot body
  cyl(cg, 0.32, 0.32, 0.05, -0.42, 1.5, -0.22, std(0xacd1b7, 0.35, 0.85), 0, 0, 0, 26); // lid
  sph(cg, 0.06, -0.42, 1.56, -0.22, woodDark);
  torus(cg, 0.09, 0.022, -0.74, 1.38, -0.22, steel, 0, 0, 0.4, Math.PI);
  torus(cg, 0.09, 0.022, -0.1, 1.38, -0.22, steel, 0, 0, Math.PI - 0.4, Math.PI);
  // Hard-edged comic steam: near-opaque clustered puffs that write depth.
  const steamMat = std(0xfff6e8, 1, 0,
    { tex: 'plain', transparent: true, opacity: 0.9, depthWrite: true });
  for (let i = 0; i < 5; i++) {
    const px3 = -0.42 + Math.sin(i * 1.7) * 0.09, py3 = 1.66 + i * 0.17;
    const r3 = 0.07 + i * 0.022;
    const s = sph(cg, r3, px3, py3, -0.22, steamMat, 1.15, 0.82, 0.9);
    s.name = `steam-puff-${i}`; s.renderOrder = 3;
    s.castShadow = false;
    const lobe = sph(cg, r3 * 0.62, px3 + r3 * 0.85, py3 + r3 * 0.35, -0.2, steamMat, 1.1, 0.8, 0.9);
    lobe.name = `steam-puff-lobe-${i}`; lobe.renderOrder = 3;
    lobe.castShadow = false;
  }
  // Kettle on the second ring.
  sph(cg, 0.2, 0.35, 1.2, 0.28, std(0xb6d8bf, 0.3, 0.9), 1, 0.85, 1);
  cyl(cg, 0.05, 0.08, 0.2, 0.52, 1.28, 0.28, steel, 0, 0, -0.7);
  torus(cg, 0.14, 0.025, 0.35, 1.38, 0.28, woodDark, 0, 0, 0, Math.PI);
  // Chopping board, knife, vegetables, jars.
  box(cg, 0.55, 0.04, 0.4, 0.38, 1.04, -0.3, std(0xf9961e, 0.85), 0, 0.25);
  box(cg, 0.3, 0.015, 0.06, 0.42, 1.08, -0.28, chrome, 0, 0.7);
  box(cg, 0.16, 0.035, 0.05, 0.6, 1.08, -0.18, woodDark, 0, 0.7);
  for (let i = 0; i < 4; i++) {
    sph(cg, 0.065, 0.22 + rnd(-0.08, 0.14), 1.1, -0.42 + rnd(-0.06, 0.1),
      std(pick([0xff311a, 0xff921f, 0x12e114]), 0.55));
  }
  [[-0.05, -0.42, 0xf9c36b], [0.12, -0.45, 0xe37315]].forEach(([jx, jz, c]) => {
    cyl(cg, 0.09, 0.09, 0.26, jx, 1.15, jz, std(c, 0.35, 0, { transparent: true, opacity: 0.85 }));
    cyl(cg, 0.095, 0.095, 0.04, jx, 1.3, jz, woodDark);
  });
  // Hanging utensils on the counter's back rail.
  cyl(cg, 0.025, 0.025, 1.3, 0, 1.72, -0.5, chrome, 0, 0, Math.PI / 2);
  for (const ux of [-0.55, 0.55]) cyl(cg, 0.02, 0.02, 0.72, ux, 1.36, -0.5, chrome);
  [[-0.38, 'ladle'], [-0.12, 'spatula'], [0.16, 'whisk'], [0.42, 'pan']].forEach(([ux, kind]) => {
    cyl(cg, 0.014, 0.014, 0.34, ux, 1.52, -0.5, steel, 0, 0, 0, 8);
    if (kind === 'ladle') sph(cg, 0.075, ux, 1.32, -0.5, steel, 1, 0.45, 1);
    if (kind === 'spatula') box(cg, 0.11, 0.16, 0.02, ux, 1.3, -0.5, wood);
    if (kind === 'whisk') cone(cg, 0.07, 0.22, ux, 1.28, -0.5, chrome, Math.PI);
    if (kind === 'pan') cyl(cg, 0.14, 0.12, 0.045, ux, 1.3, -0.5, std(0x32547b, 0.5, 0.7), Math.PI / 2.4);
  });
  // Crate of produce beside the counter + bucket and mop.
  const crate = new THREE.Group();
  crate.position.set(-1.72, floorY, 1.25);
  crate.rotation.y = -0.3;
  g.add(crate);
  for (let i = 0; i < 3; i++) {
    box(crate, 0.72, 0.11, 0.04, 0, 0.1 + i * 0.17, 0.26, wood);
    box(crate, 0.72, 0.11, 0.04, 0, 0.1 + i * 0.17, -0.26, wood);
    box(crate, 0.04, 0.11, 0.52, -0.36, 0.1 + i * 0.17, 0, woodDark);
    box(crate, 0.04, 0.11, 0.52, 0.36, 0.1 + i * 0.17, 0, woodDark);
  }
  box(crate, 0.72, 0.05, 0.52, 0, 0.03, 0, woodDark);
  for (let i = 0; i < 7; i++) {
    sph(crate, 0.1, rnd(-0.24, 0.24), 0.46 + rnd(0, 0.08), rnd(-0.15, 0.15),
      std(pick([0xff921f, 0xffb634, 0x35d02f]), 0.6));
  }
  cyl(g, 0.24, 0.19, 0.42, 2.45, floorY + 0.21, 0.95, std(0x6ab587, 0.55, 0.6), 0, 0, 0, 20);
  torus(g, 0.23, 0.018, 2.45, floorY + 0.44, 0.95, steel, Math.PI / 2.3);
  tubeBetween(g, 2.62, floorY + 0.1, 0.8, 3.05, floorY + 1.85, -0.5, 0.03, wood); // mop handle
  for (let i = 0; i < 7; i++) {
    tubeBetween(g, 2.62, floorY + 0.16, 0.8,
      2.62 + rnd(-0.16, 0.16), floorY + 0.01, 0.8 + rnd(-0.16, 0.16), 0.022, std(0xfadeaa, 1));
  }
  // Wall clock and a small shelf of folded linens.
  cyl(g, 0.3, 0.3, 0.06, 2.3, floorY + 3.35, -1.52, trim, Math.PI / 2, 0, 0, 28);
  disc(g, 0.26, 2.3, floorY + 3.35, -1.48, std(0xffe8bd, 0.6));
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    box(g, 0.025, 0.07, 0.015, 2.3 + Math.sin(a) * 0.21, floorY + 3.35 + Math.cos(a) * 0.21, -1.47, trim, 0, 0, -a);
  }
  box(g, 0.035, 0.17, 0.015, 2.34, floorY + 3.42, -1.465, std(0x233a55, 0.6), 0, 0, -0.5);
  box(g, 0.025, 0.23, 0.015, 2.22, floorY + 3.4, -1.465, red, 0, 0, 1.1);
  box(g, 0.95, 0.06, 0.34, -2.55, floorY + 3.15, -1.4, wood);
  [[0xfbdba5, 0], [0x9fd8a0, 1], [0xffa011, 2]].forEach(([c, i]) => {
    box(g, 0.5, 0.13, 0.3, -2.72, floorY + 3.25 + i * 0.14, -1.4, std(c, 0.98), 0, rnd(-0.06, 0.06));
  });
  cyl(g, 0.09, 0.11, 0.34, -2.22, floorY + 3.35, -1.4, std(0x2da2be, 0.4));
  // Foreground framing: pipe at the left cut edge, door post at the right.
  cyl(g, 0.11, 0.11, height, -3.62, floorY + height / 2, 1.82, std(0x2b8e7a, 0.55, 0.6));
  cyl(g, 0.16, 0.16, 0.12, -3.62, floorY + 1.4, 1.82, trim);
  cyl(g, 0.16, 0.16, 0.12, -3.62, floorY + 3.4, 1.82, trim);
  box(g, 0.22, height, 0.3, 3.66, floorY + height / 2, 1.85, std(0x206e72, 0.7, 0.3));
  box(g, 0.3, 0.5, 0.36, 3.66, floorY + 3.9, 1.85, trim);

  return { group: g, shell };
}

// ===========================================================================
// AIR POCKET — floor y=8. Flooded lower two-thirds, bench in the air above
// the waterline, dark blue-green gloom, rust and condensation.
// ===========================================================================
function buildAirPocket() {
  const g = new THREE.Group();
  g.name = 'airPocket';
  const floorY = 8, width = 6.5, height = 4.4;
  const waterY = floorY + 2.82; // ~64% of the room height

  const wall = std(0x237c87, 0.85, 0.2, { tex: 'steel', grime: 0.75 });
  const sideWall = std(0x1c5f68, 0.88, 0.2, { tex: 'steel', grime: 0.8 });
  const floorMat = std(0x16535d, 0.75, 0.1, { tex: 'floor', grime: 0.9 });
  const trim = std(0x184b53, 0.68, 0.4, { tex: 'steel', grime: 0.7 });
  const steel = std(0x94c2a3, 0.48, 0.75, { tex: 'steel', grime: 0.55 });
  const rust = std(0xcd650c, 0.95, 0.1, { tex: 'rust' });
  const rustDark = std(0xa1510c, 1, 0.05, { tex: 'rust' });
  const wood = std(0xa8661e, 0.92, 0, { tex: 'wood', grime: 0.5 });
  const woodWet = std(0x7e4a16, 0.88, 0, { tex: 'wood', grime: 0.75 });
  const algae = std(0x349f45, 0.92, 0, { tex: 'algae' });
  const pale = std(0xebda9b, 0.88, 0, { tex: 'paint', grime: 0.45 });
  // Deep teal panel family with the odd rust-brown or algae-tinted plate;
  // dark checker floor plates under the water.
  const panelMats = variedMats(
    [0x237c87, 0x1a6271, 0x339686, 0x9b5d1b, 0x2b8e53],
    0.85, 0.2, 'steel', { grime: 0.8 });
  const sidePanelMats = variedMats(
    [0x1c5f68, 0x237c87, 0x19586a, 0x339686, 0x86581e],
    0.88, 0.2, 'steel', { grime: 0.85 });
  const floorMats = variedMats(
    [0x1d636d, 0x2b8e7a, 0x16535d, 0x86581e], 0.7, 0.1, 'floor', { grime: 0.9 });
  const algaeMats = variedMats(
    [0x349f45, 0x329a4c, 0x3db14f, 0x2b8e53], 0.92, 0, 'algae');
  const benchWood = variedMats(
    [0xa8661e, 0x7e4a16, 0xb56e20, 0x8f5518], 0.9, 0, 'wood', { grime: 0.55 });

  const shell = roomShell(g, {
    floorY, width, height, wallMat: wall, sideMat: sideWall,
    floorMat, trimMat: trim, seamMat: std(0x14454d, 0.85, 0.25, { tex: 'steel', grime: 0.8 }),
    panelMats, sidePanelMats, floorMats,
  });

  // Waterlogged tile band low on the back wall, mostly under water.
  const tiles = plane(g, width - 0.05, 2.1, 0, floorY + 1.05, -1.575,
    tileMaterial(0x399a8e, 0x244b4e, 0x12a882, 15, 5, 0.9));
  tiles.castShadow = false;
  // Algae tide band hugging the waterline on all three walls, with a
  // darker wet band above it and ragged hanging strips breaking the edge.
  box(g, width, 0.34, 0.03, 0, waterY - 0.1, -1.565, algae);
  box(g, 0.03, 0.34, 3.3, -width / 2 + 0.02, waterY - 0.1, 0.05, algae);
  box(g, 0.03, 0.34, 3.3, width / 2 - 0.02, waterY - 0.1, 0.05, algae);
  box(g, width, 0.16, 0.025, 0, waterY + 0.14, -1.568,
    std(0x216061, 0.85, 0.1, { tex: 'algae' }));
  for (let i = 0; i < 30; i++) {
    const x = -3.1 + i * 0.214;
    const len = 0.14 + Math.floor(det01(i * 7 + 3) * 4) * 0.09;
    box(g, 0.07 + det01(i * 11) * 0.09, len, 0.02, x,
      waterY + 0.1 - len / 2, -1.552, pickVar(algaeMats, i));
  }
  for (const sx of [-1, 1]) {
    for (let i = 0; i < 12; i++) {
      const len = 0.12 + Math.floor(det01(i * 13 + (sx > 0 ? 40 : 0)) * 4) * 0.08;
      box(g, 0.02, len, 0.09, sx * (width / 2 - 0.025),
        waterY + 0.08 - len / 2, -1.45 + i * 0.27, pickVar(algaeMats, i + 1));
    }
  }
  // Algae only where it belongs: flattened patches hugging the waterline
  // at panel seams / corners, not scattered over the wall.
  const algaeAnchors = [-3.1, -1.625, 0, 1.625, 3.1];
  for (let i = 0; i < 26; i++) {
    const d = disc(g, rnd(0.05, 0.13),
      algaeAnchors[i % algaeAnchors.length] + rnd(-0.2, 0.2),
      waterY + rnd(-0.18, 0.02), -1.555,
      std(pick([0x349f45, 0x329a4c, 0x3db14f]), 0.95));
    d.castShadow = false;
    d.scale.y = rnd(0.3, 0.5);
  }
  // Rust streak shader washes + geometry streaks under fittings.
  const rustMat = rustStreakMaterial(0xbd5b07, 1.15);
  // Under the riser pipe, gauge, vent and door frame respectively.
  [[-3.0, 3.9, 0.6], [-0.55, 3.85, 0.55], [1.05, 3.6, 0.7], [2.1, 3.35, 0.5]].forEach(([x, y, w]) => {
    const p = plane(g, w, 1.9, x, floorY + y - 0.95, -1.552, rustMat);
    p.castShadow = false;
  });
  for (const sx of [-1, 1]) { // rust washes down the side walls too
    const p = plane(g, 1.1, 2.0, sx * (width / 2 - 0.03), floorY + 2.9, -1.05,
      rustMat, 0, sx > 0 ? -Math.PI / 2 : Math.PI / 2);
    p.castShadow = false;
  }
  // Geometry rust drips hung from seams/fittings (pipe, seams, vent, door).
  const rustAnchors = [[-3.08, 3.85], [-1.625, 3.6], [0, 3.6], [1.05, 3.58], [1.625, 3.6], [2.1, 3.3]];
  for (let i = 0; i < 16; i++) {
    const [ax, atop] = rustAnchors[i % rustAnchors.length];
    const wdt = rnd(0.025, 0.05), len = rnd(0.35, 1.0);
    box(g, wdt, len, 0.015, ax + rnd(-0.06, 0.06),
      floorY + atop - len / 2 + rnd(-0.04, 0.04), -1.55, i % 2 ? rust : rustDark);
  }

  // --- Water volume + surface ----------------------------------------------
  const volume = box(g, width - 0.06, waterY - floorY, 3.28, 0,
    floorY + (waterY - floorY) / 2, 0.06, waterVolumeMaterial(0x0088a8, 0.54, 0.16, 0.55));
  volume.name = 'water-volume-airpocket'; volume.renderOrder = 1;
  volume.castShadow = false; volume.receiveShadow = false;
  const surface = plane(g, width - 0.06, 3.28, 0, waterY, 0.06,
    waterSurfaceMaterial(0x08c2b2, 0.78, 0.16, 0.8), -Math.PI / 2);
  surface.name = 'water-surface-airpocket'; surface.renderOrder = 1;
  surface.castShadow = false; surface.receiveShadow = false;
  // Hard comic foam/scum where water meets the walls: near-opaque,
  // depth-writing, segmented blocks + flat flecks (det01, no rand shift).
  const foamMat = std(0xe8f7d8, 0.9, 0,
    { tex: 'plain', transparent: true, opacity: 0.92, depthWrite: true });
  const foamEdgeBack = box(g, width - 0.1, 0.035, 0.1, 0, waterY + 0.014, -1.5, foamMat);
  foamEdgeBack.name = 'foam-edge-back'; foamEdgeBack.renderOrder = 3; foamEdgeBack.castShadow = false;
  const foamEdgeL = box(g, 0.1, 0.035, 3.2, -width / 2 + 0.07, waterY + 0.014, 0.06, foamMat);
  foamEdgeL.name = 'foam-edge-left'; foamEdgeL.renderOrder = 3; foamEdgeL.castShadow = false;
  const foamEdgeR = box(g, 0.1, 0.035, 3.2, width / 2 - 0.07, waterY + 0.014, 0.06, foamMat);
  foamEdgeR.name = 'foam-edge-right'; foamEdgeR.renderOrder = 3; foamEdgeR.castShadow = false;
  for (let i = 0; i < 22; i++) { // stepped scum blocks along the back edge
    const seg = box(g, 0.16 + det01(i * 3 + 1) * 0.14, 0.03 + Math.floor(det01(i * 5) * 3) * 0.018,
      0.13, -3.05 + i * 0.29, waterY + 0.02, -1.46, foamMat);
    seg.name = `foam-scum-segment-${i}`; seg.renderOrder = 3; seg.castShadow = false;
  }
  for (let i = 0; i < 30; i++) { // flat hard foam flecks on the surface
    const fleck = disc(g, 0.05 + det01(i * 7 + 2) * 0.09,
      -3.0 + det01(i * 11 + 4) * 6.0, waterY + 0.016,
      -1.35 + det01(i * 13 + 6) * 2.9, foamMat, -Math.PI / 2);
    fleck.name = `foam-fleck-${i}`; fleck.renderOrder = 3; fleck.castShadow = false;
    fleck.scale.set(1, 0.55, 1);
  }
  // Ripple rings around things breaking the surface (hard foam torus),
  // each with a small arc of solid splash droplets.
  let rippleCount = 0;
  const splashMat = std(0xeafaf0, 0.35, 0, { tex: 'plain' });
  function ripple(x, z, r) {
    const ring = torus(g, r, 0.02, x, waterY + 0.018, z, foamMat, Math.PI / 2);
    ring.name = `foam-ripple-${rippleCount}`; ring.renderOrder = 3;
    ring.castShadow = false;
    ring.scale.set(1, 0.72, 1);
    for (let i = 0; i < 4; i++) {
      const a = det01(rippleCount * 17 + i * 5) * Math.PI * 2;
      const drop = sph(g, 0.022 + det01(i * 3 + rippleCount) * 0.02,
        x + Math.cos(a) * r * 0.85, waterY + 0.06 + det01(i + rippleCount * 7) * 0.09,
        z + Math.sin(a) * r * 0.6, splashMat, 0.8, 1.25, 0.8);
      drop.name = `splash-droplet-${rippleCount}-${i}`; drop.renderOrder = 3;
      drop.castShadow = false;
    }
    rippleCount++;
  }
  // Bubbles rising through the murk: opaque-ish spheres with a hard
  // white rim ring facing camera, so each reads as a drawn bubble.
  const bubbleMat = std(0xbfeef2, 0.15, 0,
    { tex: 'plain', transparent: true, opacity: 0.82, depthWrite: true });
  const bubbleRimMat = std(0xffffff, 0.35, 0, { tex: 'plain' });
  for (let i = 0; i < 42; i++) {
    const br = rnd(0.025, 0.065), bx = rnd(-3, 3);
    const by = floorY + rnd(0.25, 2.65), bz = rnd(-1.3, 1.45);
    const b = sph(g, br, bx, by, bz, bubbleMat);
    b.name = `bubble-${i}`; b.renderOrder = 2;
    b.castShadow = false;
    const rim = torus(g, br * 0.94, Math.max(0.006, br * 0.2), bx, by, bz + br * 0.35, bubbleRimMat);
    rim.name = `bubble-rim-${i}`; rim.renderOrder = 2;
    rim.castShadow = false;
  }
  // Sunken debris silhouettes on the floor: chair, toolbox, pipe length.
  const sunken = std(0x2b525c, 0.9);
  box(g, 0.62, 0.07, 0.58, -2.35, floorY + 0.5, 0.7, sunken, 0.2, 0.5, 0.12);
  box(g, 0.62, 0.7, 0.06, -2.55, floorY + 0.82, 0.45, sunken, -0.25, 0.5);
  for (const [lx, lz] of [[-2.6, 0.95], [-2.1, 0.95], [-2.6, 0.45], [-2.1, 0.45]]) {
    cyl(g, 0.03, 0.03, 0.5, lx, floorY + 0.25, lz, sunken);
  }
  box(g, 0.72, 0.34, 0.36, 1.15, floorY + 0.18, 1.05, std(0xbf672a, 0.85), 0, 0.4, 0.06);
  torus(g, 0.16, 0.03, 1.15, floorY + 0.42, 1.05, sunken, 0, 0.4, 0, Math.PI);
  tubeBetween(g, -0.6, floorY + 0.14, 1.3, 1.9, floorY + 0.3, 0.55, 0.09, sunken);
  for (let i = 0; i < 10; i++) { // scattered cans and bottles on the floor
    cyl(g, 0.055, 0.055, 0.17, rnd(-2.9, 2.9), floorY + 0.09, rnd(-1.1, 1.4),
      std(pick([0x7db28d, 0xa1753c, 0x4c9498]), 0.7, 0.4), Math.PI / 2, 0, rnd(0, 3), 10);
  }

  // --- Bench raised into the air pocket (Harrison's perch) -----------------
  const benchX = -1.55, benchZ = -0.62, seatY = waterY + 0.16;
  for (const [lx, lz] of [[-0.85, -0.28], [0.85, -0.28], [-0.85, 0.28], [0.85, 0.28]]) {
    cyl(g, 0.05, 0.06, seatY - floorY, benchX + lx, floorY + (seatY - floorY) / 2, benchZ + lz, steel);
    cyl(g, 0.1, 0.12, 0.08, benchX + lx, floorY + 0.05, benchZ + lz, trim);
    ripple(benchX + lx, benchZ + lz, 0.17);
  }
  // Cross braces disappearing into the water.
  tubeBetween(g, benchX - 0.85, floorY + 0.4, benchZ + 0.28, benchX + 0.85, seatY - 0.25, benchZ + 0.28, 0.03, steel);
  tubeBetween(g, benchX + 0.85, floorY + 0.4, benchZ + 0.28, benchX - 0.85, seatY - 0.25, benchZ + 0.28, 0.03, steel);
  tubeBetween(g, benchX - 0.85, seatY - 0.5, benchZ - 0.28, benchX + 0.85, seatY - 0.5, benchZ - 0.28, 0.03, steel);
  // Seat planks, backrest slats against the wall.
  for (let i = 0; i < 4; i++) {
    box(g, 1.95, 0.07, 0.16, benchX, seatY, benchZ - 0.27 + i * 0.18, pickVar(benchWood, i));
  }
  for (let i = 0; i < 3; i++) {
    box(g, 1.95, 0.15, 0.05, benchX, seatY + 0.32 + i * 0.27, benchZ - 0.36, pickVar(benchWood, i + 2), -0.1);
  }
  for (const lx of [-0.9, 0.9]) {
    box(g, 0.08, 1.0, 0.08, benchX + lx, seatY + 0.45, benchZ - 0.38, steel, -0.1);
  }
  // Folded blanket, pillow, canteen, tin cup, rope coil, lantern.
  box(g, 0.72, 0.14, 0.52, benchX - 0.5, seatY + 0.11, benchZ, std(0x44a238, 0.98, 0, { tex: 'fabric' }), 0, 0.08);
  box(g, 0.66, 0.1, 0.46, benchX - 0.5, seatY + 0.22, benchZ, std(0xb7b640, 0.98, 0, { tex: 'fabric' }), 0, -0.05);
  box(g, 0.72, 0.05, 0.1, benchX - 0.5, seatY + 0.16, benchZ + 0.24, std(0xe83a1e, 0.9));
  const pillow = sph(g, 0.3, benchX + 0.62, seatY + 0.14, benchZ - 0.08, std(0xd5c4a0, 0.98), 1.25, 0.42, 0.85);
  pillow.rotation.y = 0.2;
  cyl(g, 0.09, 0.1, 0.3, benchX + 0.18, seatY + 0.19, benchZ + 0.18, std(0x3e9c44, 0.6, 0.4));
  cyl(g, 0.045, 0.045, 0.08, benchX + 0.18, seatY + 0.38, benchZ + 0.18, steel);
  cyl(g, 0.06, 0.05, 0.11, benchX - 0.02, seatY + 0.1, benchZ - 0.18, steel, 0, 0, 0, 14);
  for (let i = 0; i < 3; i++) torus(g, 0.17 - i * 0.02, 0.035, benchX + 0.85, seatY + 0.07 + i * 0.06, benchZ + 0.2, std(0xe7a536, 1), Math.PI / 2);
  // Lantern with a weak warm glow — the only friendly light in the room.
  const lx2 = benchX - 0.88, ly2 = seatY + 0.04;
  cyl(g, 0.13, 0.15, 0.06, lx2, ly2 + 0.03, benchZ + 0.22, trim);
  const lanternGlass = cyl(g, 0.1, 0.11, 0.26, lx2, ly2 + 0.2, benchZ + 0.22,
    std(0xffd8a0, 0.3, 0, { emissive: 0xff8f1f, emissiveIntensity: 3.6, transparent: true, opacity: 0.92 }), 0, 0, 0, 16);
  lanternGlass.castShadow = false;
  cone(g, 0.15, 0.13, lx2, ly2 + 0.4, benchZ + 0.22, trim, Math.PI);
  torus(g, 0.1, 0.016, lx2, ly2 + 0.48, benchZ + 0.22, steel, 0, 0, 0, Math.PI);
  const lanternLight = new THREE.PointLight(0xff9526, 30, 9, 2);
  lanternLight.position.set(lx2, ly2 + 0.25, benchZ + 0.55);
  g.add(lanternLight);
  // Warm toon fill thrown toward the bench so Harrison's face stays
  // readable inside the lantern pool (moody room, lit character).
  const benchFill = new THREE.PointLight(0xffb35c, 13, 6.5, 2);
  benchFill.position.set(benchX + 0.4, seatY + 1.5, benchZ + 1.9);
  g.add(benchFill);
  // Saturated teal counter-light from the vent/water side: the cool half
  // of the warm-lantern vs teal-water contrast.
  const ventLight = new THREE.PointLight(0x2fd8c8, 15, 9, 2);
  ventLight.position.set(0.9, floorY + 3.4, 0.3);
  g.add(ventLight);
  // Ladder rungs up the bench frame.
  for (let i = 0; i < 4; i++) {
    cyl(g, 0.028, 0.028, 0.55, benchX + 1.02, floorY + 0.7 + i * 0.62, benchZ + 0.1, steel, 0, 0, Math.PI / 2);
  }

  // --- Crates: one floating, one stacked by the bench ----------------------
  function crate(x, y, z, ry, rz, mat, matDark) {
    const c = new THREE.Group();
    c.position.set(x, y, z);
    c.rotation.set(0, ry, rz);
    g.add(c);
    for (let i = 0; i < 3; i++) {
      box(c, 0.78, 0.13, 0.045, 0, -0.24 + i * 0.24, 0.3, mat);
      box(c, 0.78, 0.13, 0.045, 0, -0.24 + i * 0.24, -0.3, mat);
      box(c, 0.045, 0.13, 0.6, -0.39, -0.24 + i * 0.24, 0, matDark);
      box(c, 0.045, 0.13, 0.6, 0.39, -0.24 + i * 0.24, 0, matDark);
    }
    box(c, 0.78, 0.05, 0.6, 0, 0.34, 0, matDark);
    box(c, 0.78, 0.05, 0.6, 0, -0.34, 0, matDark);
    box(c, 0.1, 0.72, 0.66, -0.34, 0, 0, matDark);
    box(c, 0.1, 0.72, 0.66, 0.34, 0, 0, matDark);
    return c;
  }
  crate(0.35, waterY - 0.12, 0.55, 0.4, 0.07, wood, woodWet);
  ripple(0.35, 0.55, 0.62);
  crate(-0.35, waterY - 0.55, -1.0, -0.15, -0.04, woodWet, std(0x7a5b3d, 0.95));
  crate(0.42, waterY + 0.62, 0.5, 0.18, 0.02, wood, woodWet); // stacked, holding supplies
  for (let i = 0; i < 4; i++) {
    cyl(g, 0.07, 0.07, 0.2, 0.2 + i * 0.16, waterY + 1.06, 0.42 + (i % 2) * 0.16,
      std(pick([0x85c288, 0xf2a322, 0xa1753c]), 0.55, 0.5), 0, 0, 0, 12);
  }

  // --- Waterline marks: depth ticks up the back-right wall -----------------
  box(g, 0.06, 3.1, 0.03, 1.62, floorY + 1.85, -1.55, pale);
  for (let i = 0; i <= 10; i++) {
    const y = floorY + 0.4 + i * 0.29;
    const long = i % 5 === 0;
    box(g, long ? 0.34 : 0.18, 0.035, 0.03, 1.62 + (long ? 0.17 : 0.09), y, -1.55,
      y > waterY ? pale : algae);
    if (long) digit(g, i / 5, 2.14, y, -1.54, 0.55, y > waterY ? pale : algae);
  }
  // Tally marks scratched by the bench — days counted in groups of five.
  const tallyMat = std(0xf4e5a9, 0.9);
  for (let grp = 0; grp < 4; grp++) {
    const gx = -2.85 + grp * 0.42;
    const gy = floorY + 3.62 - (grp % 2) * 0.34;
    for (let i = 0; i < 4; i++) {
      box(g, 0.028, 0.3, 0.02, gx + i * 0.075, gy, -1.55, tallyMat, 0, 0, rnd(-0.06, 0.06));
    }
    box(g, 0.36, 0.028, 0.02, gx + 0.11, gy, -1.55, tallyMat, 0, 0, -0.62);
  }

  // --- Day-counter flip tiles, upper left -----------------------------------
  const counter = new THREE.Group();
  counter.position.set(-2.62, floorY + 4.02, -1.5);
  g.add(counter);
  box(counter, 1.15, 0.62, 0.09, 0, 0, 0, trim);
  box(counter, 1.05, 0.52, 0.03, 0, 0, 0.05, std(0x254348, 0.8));
  const flipMat = std(0xfadfa8, 0.75);
  const segMat = std(0x34585a, 0.8);
  [0, 1, 7].forEach((n, i) => {
    const fx = -0.34 + i * 0.34;
    box(counter, 0.29, 0.44, 0.035, fx, 0, 0.075, flipMat);
    box(counter, 0.29, 0.025, 0.04, fx, 0, 0.078, std(0xcca962, 0.85)); // flip seam
    digit(counter, n, fx, 0, 0.1, 0.72, segMat);
  });
  box(counter, 0.7, 0.07, 0.03, 0, 0.4, 0.03, rust); // label plate, worn blank
  rivets(counter, -0.5, 0.25, 0.5, 0.25, 0.06, 5, 0.02, steel);

  // --- Vent grate with a faint shaft of air / light -------------------------
  const vx = 1.05, vy = floorY + 3.95;
  box(g, 1.0, 0.72, 0.1, vx, vy, -1.53, trim);
  plane(g, 0.86, 0.58, vx, vy, -1.48, std(0x1a414e, 1)).castShadow = false;
  for (let i = 0; i < 5; i++) {
    box(g, 0.86, 0.07, 0.04, vx, vy - 0.24 + i * 0.12, -1.45, steel, 0.55);
  }
  for (const bx of [-0.44, 0.44]) for (const by of [-0.3, 0.3]) {
    sph(g, 0.035, vx + bx, vy + by, -1.46, rust, 1, 1, 0.6);
  }
  const shaftMat = std(0xb9e3c3, 1, 0, {
    transparent: true, opacity: 0.14, depthWrite: false,
    blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  });
  const shaft = cone(g, 0.95, 3.1, vx - 0.42, vy - 1.45, -0.62, shaftMat, 0.42, 0, 0.3);
  shaft.castShadow = false; shaft.receiveShadow = false;
  const moteMat = std(0xd1edd8, 1, 0, { transparent: true, opacity: 0.65, depthWrite: false });
  for (let i = 0; i < 26; i++) {
    const t = rand();
    const m = sph(g, rnd(0.012, 0.03),
      vx - 0.1 - t * 0.75 + rnd(-0.3, 0.3) * t,
      vy - 0.25 - t * 2.5,
      -1.3 + t * 1.25 + rnd(-0.25, 0.25) * t, moteMat);
    m.castShadow = false;
  }

  // --- Jammed door, right, wedged half-open against debris ------------------
  const dx = 2.62;
  box(g, 0.15, 3.3, 0.24, dx - 0.58, floorY + 1.65, -1.5, trim);
  box(g, 0.15, 3.3, 0.24, dx + 0.58, floorY + 1.65, -1.5, trim);
  box(g, 1.3, 0.17, 0.24, dx, floorY + 3.38, -1.5, trim);
  plane(g, 1.02, 3.25, dx, floorY + 1.65, -1.64, std(0x1a414e, 1)).castShadow = false;
  const door = new THREE.Group();
  door.position.set(dx - 0.5, floorY, -1.52);
  door.rotation.y = 0.34;      // forced inward, stuck
  door.rotation.z = 0.045;     // dropped on its hinges
  g.add(door);
  box(door, 1.0, 3.2, 0.1, 0.5, 1.6, 0, std(0x1e988f, 0.68, 0.4, { tex: 'steel', grime: 0.85 }));
  box(door, 0.8, 1.2, 0.04, 0.5, 0.85, 0.07, std(0x1a6271, 0.72, 0.4, { tex: 'steel', grime: 0.9 }));
  box(door, 0.8, 0.62, 0.04, 0.5, 2.72, 0.07, std(0x2b8e53, 0.72, 0.4, { tex: 'steel', grime: 0.85 }));
  torus(door, 0.2, 0.045, 0.5, 2.12, 0.07, rust);
  disc(door, 0.18, 0.5, 2.12, 0.06, std(0x1a637a, 0.25, 0.5));
  valveWheel(door, 0.5, 1.55, 0.2, 0.24, rust);
  cyl(door, 0.045, 0.045, 0.2, 0.5, 1.55, 0.1, steel, Math.PI / 2);
  // Rust only at hinge edge, bottom edge, porthole rim and wheel hub.
  const doorRustAnchors = [[0.06, 0.5], [0.06, 1.6], [0.06, 2.7], [0.5, 0.1], [0.68, 2.3], [0.5, 1.32]];
  for (let i = 0; i < 6; i++) {
    const [ax, ay] = doorRustAnchors[i];
    const d = disc(door, rnd(0.04, 0.09), ax + rnd(-0.04, 0.04), ay + rnd(-0.05, 0.05), 0.125,
      std(pick([0xcd650c, 0xa1510c, 0x349f45]), 0.95));
    d.castShadow = false;
    d.scale.y = 0.7;
  }
  // Wedge of debris jamming the door foot.
  box(g, 0.7, 0.22, 0.3, dx - 0.15, floorY + 0.32, -0.92, woodWet, 0.1, 0.5, 0.16);
  tubeBetween(g, dx + 0.42, floorY + 0.25, -0.75, dx - 0.35, floorY + 1.7, -1.28, 0.045, steel); // bent brace
  ripple(dx - 0.1, -0.85, 0.5);

  // --- Fallen locker lying in the water, foreground right -------------------
  const locker = new THREE.Group();
  locker.position.set(2.05, waterY - 0.34, 0.95);
  locker.rotation.set(0.06, -0.55, Math.PI / 2 - 0.1);
  g.add(locker);
  box(locker, 0.62, 2.05, 0.5, 0, 0, 0, std(0x1aa58e, 0.62, 0.45, { tex: 'steel', grime: 0.8 }));
  box(locker, 0.52, 1.9, 0.04, 0, 0, 0.27, std(0x16838e, 0.68, 0.45, { tex: 'steel', grime: 0.85 }));
  for (let i = 0; i < 4; i++) box(locker, 0.34, 0.045, 0.03, 0, 0.72 - i * 0.11, 0.3, trim, 0.4);
  for (let i = 0; i < 4; i++) box(locker, 0.34, 0.045, 0.03, 0, -0.55 - i * 0.11, 0.3, trim, 0.4);
  box(locker, 0.05, 0.3, 0.06, 0.2, 0.05, 0.3, steel);
  box(locker, 0.2, 0.12, 0.03, 0, 0.95, 0.3, pale);
  ripple(2.05, 0.95, 0.85);
  ripple(1.45, 1.25, 0.4);

  // --- Pipes, gauge, hanging cable ------------------------------------------
  cyl(g, 0.1, 0.1, width - 0.3, 0, floorY + 4.14, -1.3, steel, 0, 0, Math.PI / 2);
  cyl(g, 0.065, 0.065, width - 0.3, 0, floorY + 3.92, -1.44, rust, 0, 0, Math.PI / 2);
  for (let i = 0; i < 5; i++) {
    const x = -2.6 + i * 1.3;
    torus(g, 0.11, 0.025, x, floorY + 4.14, -1.3, trim, 0, Math.PI / 2);
    box(g, 0.05, 0.22, 0.05, x, floorY + 4.32, -1.3, trim);
  }
  cyl(g, 0.09, 0.09, height - 0.4, -3.08, floorY + height / 2, -1.32, steel);
  for (const fy of [0.8, 2.3, 3.8]) cyl(g, 0.14, 0.14, 0.1, -3.08, floorY + fy, -1.32, trim);
  valveWheel(g, -3.08, floorY + 3.35, -1.08, 0.18, std(0xe1240f, 0.7));
  cyl(g, 0.045, 0.045, 0.26, -3.08, floorY + 3.35, -1.22, steel, Math.PI / 2);
  // Pressure gauge with a needle resting low.
  cyl(g, 0.21, 0.21, 0.09, -0.55, floorY + 3.9, -1.46, brassGauge(), Math.PI / 2, 0, 0, 24);
  function brassGauge() { return std(0xe19619, 0.45, 0.8); }
  disc(g, 0.175, -0.55, floorY + 3.9, -1.41, std(0xf4e5a9, 0.6));
  for (let i = 0; i <= 8; i++) {
    const a = Math.PI * 0.75 - (i / 8) * Math.PI * 1.5;
    box(g, 0.02, 0.055, 0.012, -0.55 + Math.cos(a) * 0.14, floorY + 3.9 + Math.sin(a) * 0.14, -1.405, trim, 0, 0, a - Math.PI / 2);
  }
  box(g, 0.025, 0.15, 0.012, -0.6, floorY + 3.84, -1.4, std(0xe83a1e, 0.6), 0, 0, 0.85);
  sph(g, 0.03, -0.55, floorY + 3.9, -1.4, trim);
  cyl(g, 0.035, 0.035, 0.5, -0.55, floorY + 4.22, -1.46, steel);
  // Torn cable sagging from the ceiling, end dangling near the water.
  sagCable(g, -3.1, floorY + 4.3, -0.7, -0.4, floorY + 4.32, -0.55, 0.42, 0.03, std(0x524029, 0.8));
  sagCable(g, -0.4, floorY + 4.32, -0.55, 1.6, floorY + 4.28, -0.8, 0.3, 0.028, std(0x274160, 0.8));
  tubeBetween(g, 1.6, floorY + 4.28, -0.8, 1.78, waterY + 0.55, -0.55, 0.028, std(0x524029, 0.8));
  for (let i = 0; i < 4; i++) {
    tubeBetween(g, 1.78, waterY + 0.55, -0.55,
      1.78 + rnd(-0.12, 0.12), waterY + 0.34, -0.55 + rnd(-0.1, 0.1), 0.012,
      std(pick([0xe83a1e, 0x1c95bc, 0xffaa1f, 0xf4e5a9]), 0.7));
  }
  ripple(1.78, -0.55, 0.22);

  // --- Condensation: droplets and drip trails on the upper walls ------------
  const dropMat = std(0xd8f2e8, 0.12, 0.1, { tex: 'plain', transparent: true, opacity: 0.9, depthWrite: true });
  for (let i = 0; i < 90; i++) {
    const d = sph(g, rnd(0.014, 0.04), rnd(-3.15, 3.15), floorY + rnd(2.95, 4.3), -1.545, dropMat, 1, rnd(1, 1.7), 0.45);
    d.castShadow = false;
  }
  for (let i = 0; i < 34; i++) {
    const side = i % 2 ? 1 : -1;
    const d = sph(g, rnd(0.014, 0.035), side * (width / 2 - 0.03), floorY + rnd(3.0, 4.25), rnd(-1.4, 1.4), dropMat, 0.45, rnd(1, 1.6), 1);
    d.castShadow = false;
  }
  for (let i = 0; i < 14; i++) { // drip trails running down to the waterline
    const x = rnd(-3.1, 3.1);
    box(g, 0.022, rnd(0.4, 1.1), 0.012, x, waterY + rnd(0.35, 0.8), -1.55,
      std(0xbfe8c8, 0.25, 0, { tex: 'plain', transparent: true, opacity: 0.85, depthWrite: true })).castShadow = false;
  }
  // Floating odds and ends.
  const bottle = new THREE.Group();
  bottle.position.set(-2.5, waterY + 0.02, 0.9);
  bottle.rotation.set(Math.PI / 2, 0, 0.7);
  g.add(bottle);
  cyl(bottle, 0.09, 0.09, 0.42, 0, 0, 0, std(0x389e61, 0.3, 0, { transparent: true, opacity: 0.85 }));
  cyl(bottle, 0.035, 0.07, 0.18, 0, 0.3, 0, std(0x389e61, 0.3));
  cyl(bottle, 0.04, 0.04, 0.06, 0, 0.41, 0, rust);
  ripple(-2.5, 0.9, 0.34);
  box(g, 0.85, 0.05, 0.24, -0.9, waterY + 0.01, 1.25, woodWet, 0.03, 0.55, 0.02);
  box(g, 0.4, 0.02, 0.3, 1.05, waterY + 0.012, 1.35, std(0xf1c983, 0.95), 0.02, -0.4);
  sph(g, 0.13, -3.0, waterY + 0.03, -0.2, std(0xe83a1e, 0.6), 1, 0.75, 1); // buoy ball
  torus(g, 0.13, 0.028, -3.0, waterY + 0.05, -0.2, pale, Math.PI / 2.2);
  ripple(-3.0, -0.2, 0.26);
  // Shelf of tins above the water, right of the vent.
  box(g, 0.95, 0.06, 0.3, 2.35, floorY + 3.72, -1.42, woodWet);
  for (let i = 0; i < 4; i++) {
    cyl(g, 0.075, 0.075, 0.22, 2.02 + i * 0.21, floorY + 3.86, -1.42,
      std(pick([0x85c288, 0xf2a322, 0x7db28d]), 0.55, 0.5), 0, 0, i === 3 ? Math.PI / 2 : 0, 12);
  }
  // Foreground framing: broken bulkhead edge left, pipe right.
  box(g, 0.24, height, 0.34, -3.42, floorY + height / 2, 1.85, std(0x215c65, 0.85, 0.3));
  box(g, 0.34, 0.7, 0.4, -3.42, floorY + 0.5, 1.85, rustDark, 0, 0, 0.06);
  cyl(g, 0.12, 0.12, height, 3.44, floorY + height / 2, 1.82, std(0x355982, 0.6, 0.6));
  cyl(g, 0.17, 0.17, 0.13, 3.44, floorY + 2.9, 1.82, trim);
  valveWheel(g, 3.44, floorY + 1.7, 1.58, 0.19, rust);

  return { group: g, shell, waterY, seatY };
}

// ===========================================================================
// CORRIDOR — floor y=14. Bunk rows, lockers, hatch at the far end, flooded
// floor, foreground door frames for occlusion.
// ===========================================================================
function buildCorridor() {
  const g = new THREE.Group();
  g.name = 'corridor';
  const floorY = 14, width = 9, height = 4.2;
  const waterY = floorY + 0.2;

  const wall = std(0x308c84, 0.85, 0.2, { tex: 'steel', grime: 0.6 });
  const sideWall = std(0x28707b, 0.88, 0.2, { tex: 'steel', grime: 0.65 });
  const floorMat = std(0x1b5765, 0.78, 0.1, { tex: 'floor', grime: 0.8 });
  const trim = std(0x215056, 0.68, 0.4, { tex: 'steel', grime: 0.6 });
  const steel = std(0x9bc8aa, 0.45, 0.8, { tex: 'steel', grime: 0.45 });
  const rust = std(0xcd650c, 0.95, 0.1, { tex: 'rust' });
  const lockerMat = std(0x27a08f, 0.58, 0.45, { tex: 'steel', grime: 0.55 });
  const lockerDark = std(0x1a838d, 0.62, 0.45, { tex: 'steel', grime: 0.6 });
  const mattress = std(0xcdac73, 0.98, 0, { tex: 'fabric' });
  const pale = std(0xf1c983, 0.88, 0, { tex: 'paint', grime: 0.4 });
  const red = std(0xe03418, 0.58, 0.3, { tex: 'steel', grime: 0.45 });
  // Cobalt-teal panel family with emerald and amber-rust plates mixed in;
  // locker doors each a different painted-steel tint.
  const panelMats = variedMats(
    [0x308c84, 0x237387, 0x3f987d, 0xa25b1b, 0x1b6679],
    0.85, 0.2, 'steel', { grime: 0.65 });
  const sidePanelMats = variedMats(
    [0x28707b, 0x308c84, 0x1c576a, 0x339686, 0x86581e],
    0.88, 0.2, 'steel', { grime: 0.7 });
  const floorMats = variedMats(
    [0x226973, 0x339683, 0x1b5765, 0x975d1d], 0.72, 0.1, 'floor', { grime: 0.8 });
  const lockerDoors = variedMats(
    [0x1a838d, 0x1aa58e, 0x298bb2, 0x3e9c44], 0.6, 0.45, 'steel', { grime: 0.6 });
  const curtainMats = variedMats(
    [0x4998a1, 0x399a8e, 0x55a3aa], 0.98, 0, 'fabric');
  const algaeMats = variedMats(
    [0x349f45, 0x329a4c, 0x3db14f], 0.92, 0, 'algae');

  const shell = roomShell(g, {
    floorY, width, height, wallMat: wall, sideMat: sideWall,
    floorMat, trimMat: trim, seamMat: std(0x184b53, 0.85, 0.25, { tex: 'steel', grime: 0.7 }),
    panelMats, sidePanelMats, floorMats,
  });

  // Lower wall band in a darker, water-stained tone + rust washes.
  box(g, width, 1.05, 0.03, 0, floorY + 0.52, -1.565,
    std(0x1d656d, 0.85, 0.15, { tex: 'algae' }));
  box(g, width, 0.09, 0.04, 0, floorY + 1.08, -1.56,
    std(0x4c9869, 0.75, 0.2, { tex: 'steel', grime: 0.6 }));
  // Ragged algae tide strips climbing out of the floodwater.
  for (let i = 0; i < 40; i++) {
    const len = 0.16 + Math.floor(det01(i * 9 + 5) * 4) * 0.1;
    box(g, 0.08 + det01(i * 7) * 0.1, len, 0.02, -4.35 + i * 0.223,
      floorY + 0.12 + len / 2, -1.55, pickVar(algaeMats, i));
  }
  const rustMat = rustStreakMaterial(0xbd5b07, 1.1);
  // Under the two junction boxes and the hatch bulkhead edge.
  [[-2.2, 0.65], [1.1, 0.65], [3.05, 0.55]].forEach(([x, w]) => {
    const p = plane(g, w, 2.0, x, floorY + 2.6, -1.552, rustMat);
    p.castShadow = false;
  });
  for (const sx of [-1, 1]) {
    const p = plane(g, 1.2, 2.1, sx * (width / 2 - 0.03), floorY + 2.7, -1.0,
      rustMat, 0, sx > 0 ? -Math.PI / 2 : Math.PI / 2);
    p.castShadow = false;
  }
  // Painted guide stripe and small sign plates (geometry stripes, no text).
  box(g, width, 0.14, 0.03, 0, floorY + 3.32, -1.565, std(0xffa011, 0.7, 0.15, { tex: 'steel', grime: 0.5 }));
  function signPlate(x, y, base, stripe) {
    box(g, 0.62, 0.4, 0.04, x, y, -1.54, std(base, 0.7));
    box(g, 0.5, 0.07, 0.02, x, y + 0.09, -1.51, std(stripe, 0.7));
    box(g, 0.38, 0.05, 0.02, x - 0.06, y - 0.04, -1.51, std(stripe, 0.7));
    box(g, 0.44, 0.05, 0.02, x - 0.03, y - 0.14, -1.51, std(stripe, 0.7));
  }
  signPlate(-4.05, floorY + 2.85, 0xf4e5a9, 0x206e72);
  signPlate(0.15, floorY + 2.95, 0xe83a1e, 0xffe8bd);
  signPlate(2.95, floorY + 3.0, 0xf4e5a9, 0x206e72);

  // --- Flooded floor ---------------------------------------------------------
  const flood = box(g, width - 0.05, 0.2, 3.3, 0, floorY + 0.1, 0.06,
    waterVolumeMaterial(0x056d96, 0.54, 0.79, 0.5));
  flood.name = 'water-volume-corridor'; flood.renderOrder = 1;
  flood.castShadow = false; flood.receiveShadow = false;
  const floodTop = plane(g, width - 0.05, 3.3, 0, waterY, 0.06,
    waterSurfaceMaterial(0x0ab8ae, 0.74, 0.79, 0.75), -Math.PI / 2);
  floodTop.name = 'water-surface-corridor'; floodTop.renderOrder = 1;
  floodTop.castShadow = false; floodTop.receiveShadow = false;
  // Hard comic foam: near-opaque depth-writing edge, flecks and ripples,
  // solid splash droplets at each ripple (det01, no rand shift).
  const foamMat = std(0xe8f7d8, 0.9, 0,
    { tex: 'plain', transparent: true, opacity: 0.9, depthWrite: true });
  const foamEdge = box(g, width - 0.1, 0.035, 0.1, 0, waterY + 0.014, -1.5, foamMat);
  foamEdge.name = 'foam-edge-corridor-back'; foamEdge.renderOrder = 3; foamEdge.castShadow = false;
  for (let i = 0; i < 36; i++) {
    const fleck = disc(g, 0.05 + det01(i * 7 + 21) * 0.09,
      -4.25 + det01(i * 11 + 23) * 8.5, waterY + 0.016,
      -1.35 + det01(i * 13 + 25) * 2.95, foamMat, -Math.PI / 2);
    fleck.name = `foam-fleck-corridor-${i}`; fleck.renderOrder = 3; fleck.castShadow = false;
    fleck.scale.set(1, 0.55, 1);
  }
  let rippleCount = 0;
  const splashMat = std(0xeafaf0, 0.35, 0, { tex: 'plain' });
  function ripple(x, z, r) {
    const ring = torus(g, r, 0.019, x, waterY + 0.016, z, foamMat, Math.PI / 2);
    ring.name = `foam-ripple-corridor-${rippleCount}`; ring.renderOrder = 3;
    ring.castShadow = false;
    ring.scale.set(1, 0.7, 1);
    for (let i = 0; i < 4; i++) {
      const a = det01(rippleCount * 19 + i * 5 + 31) * Math.PI * 2;
      const drop = sph(g, 0.02 + det01(i * 3 + rippleCount + 37) * 0.018,
        x + Math.cos(a) * r * 0.85, waterY + 0.055 + det01(i + rippleCount * 7 + 41) * 0.08,
        z + Math.sin(a) * r * 0.6, splashMat, 0.8, 1.25, 0.8);
      drop.name = `splash-droplet-corridor-${rippleCount}-${i}`; drop.renderOrder = 3;
      drop.castShadow = false;
    }
    rippleCount++;
  }
  // Light streak reflections on the floodwater.
  const streakMat = std(0xffc278, 0.2, 0, { tex: 'plain', transparent: true, opacity: 0.42, depthWrite: false });
  [[-3.2, 0.5], [-0.4, 0.9], [2.6, 0.4]].forEach(([x, z]) => {
    const s = plane(g, 0.34, 1.5, x, waterY + 0.008, z, streakMat, -Math.PI / 2);
    s.castShadow = false;
  });

  // --- Bunk rows, left and centre-left ---------------------------------------
  function bunkUnit(bx, blanketCols, curtain) {
    const unit = new THREE.Group();
    unit.position.set(bx, floorY, -0.95);
    g.add(unit);
    for (const [lx, lz] of [[-0.85, -0.42], [0.85, -0.42], [-0.85, 0.42], [0.85, 0.42]]) {
      cyl(unit, 0.045, 0.045, 3.15, lx, 1.58, lz, steel);
      sph(unit, 0.06, lx, 3.18, lz, steel);
      cyl(unit, 0.09, 0.11, 0.07, lx, 0.04, lz, trim);
    }
    [0.72, 2.18].forEach((levelY, li) => {
      box(unit, 1.82, 0.09, 0.95, 0, levelY, 0, trim);                       // frame deck
      box(unit, 1.74, 0.2, 0.86, 0, levelY + 0.14, 0, mattress);            // mattress
      box(unit, 1.74, 0.05, 0.86, 0, levelY + 0.26, 0, std(0xd9bd89, 0.98)); // sheet
      const pillow = sph(unit, 0.3, -0.58, levelY + 0.36, 0, std(0xfbda9b, 0.98), 1.15, 0.42, 1.05);
      pillow.rotation.y = rnd(-0.12, 0.12);
      // Blanket over the foot half, folded edge, drape over the side.
      const bc = std(blanketCols[li], 0.98, 0, { tex: 'fabric' });
      box(unit, 1.05, 0.11, 0.88, 0.32, levelY + 0.32, 0, bc);
      box(unit, 0.16, 0.14, 0.88, -0.14, levelY + 0.34, 0, std(blanketCols[li], 0.98, 0, { tex: 'fabric' }));
      box(unit, 1.05, 0.42, 0.05, 0.32, levelY + 0.12, 0.46, bc, 0.05);
      box(unit, 1.05, 0.07, 0.06, 0.32, levelY + 0.38, 0.3, std(0xfbda9b, 0.95));
      // Safety rail on the upper bunk.
      if (li === 1) {
        cyl(unit, 0.03, 0.03, 1.7, 0, levelY + 0.62, 0.44, steel, 0, 0, Math.PI / 2);
        for (const rx of [-0.8, 0, 0.8]) cyl(unit, 0.025, 0.025, 0.4, rx, levelY + 0.42, 0.44, steel);
      }
      // Reading lamp clipped to the headboard.
      const lampBall = sph(unit, 0.055, -0.82, levelY + 0.72, 0.3,
        std(0xffd8a0, 0.4, 0, { emissive: 0xffab44, emissiveIntensity: li ? 1.25 : 0.45 }));
      lampBall.castShadow = false;
      cone(unit, 0.09, 0.09, -0.82, levelY + 0.8, 0.3, trim, Math.PI);
    });
    // Ladder at the foot end.
    for (const lz of [-0.24, 0.24]) cyl(unit, 0.032, 0.032, 2.5, 0.98, 1.25, lz, steel);
    for (let i = 0; i < 5; i++) {
      cyl(unit, 0.026, 0.026, 0.48, 0.98, 0.35 + i * 0.48, 0, steel, Math.PI / 2);
    }
    // Privacy curtain, half drawn on the lower bunk.
    if (curtain) {
      cyl(unit, 0.02, 0.02, 1.8, 0, 1.78, 0.48, steel, 0, 0, Math.PI / 2);
      for (let i = 0; i < 6; i++) {
        box(unit, 0.15, 0.95, 0.035, -0.78 + i * 0.16, 1.28, 0.48 + Math.sin(i * 2.1) * 0.03,
          pickVar(curtainMats, i), 0, Math.sin(i * 1.4) * 0.14);
      }
    }
    // Duffel bag and boots underneath, book and mug on the lower bunk.
    const bag = sph(unit, 0.32, -0.35, 0.3, 0.62, std(0x3e9c44, 0.95), 1.5, 0.72, 0.85);
    bag.rotation.y = 0.25;
    torus(unit, 0.16, 0.03, -0.35, 0.52, 0.62, std(0x358e3b, 0.95), 0, 0.25, 0, Math.PI);
    for (const bx2 of [0.45, 0.68]) {
      box(unit, 0.15, 0.13, 0.36, bx2, 0.26, 0.72, std(0x87531c, 0.9));
      box(unit, 0.15, 0.3, 0.18, bx2, 0.42, 0.6, std(0x975a1d, 0.9));
    }
    box(unit, 0.34, 0.06, 0.25, 0.15, 1.16, 0.18, std(0xd0702d, 0.85), 0, 0.4);
    box(unit, 0.3, 0.045, 0.22, 0.15, 1.2, 0.18, std(0xfbdba5, 0.9), 0, 0.4);
    cyl(unit, 0.055, 0.05, 0.11, -0.25, 1.15, 0.3, std(0xffa011, 0.6), 0, 0, 0, 14);
    ripple(bx - 0.6, -0.2, 0.4);
    ripple(bx + 0.7, 0.05, 0.3);
  }
  bunkUnit(-3.45, [0x44a238, 0xdd5e0c], true);
  bunkUnit(-1.5, [0x1c95bc, 0xb13b65], false);
  // Small table + stool between bunks and lockers.
  cyl(g, 0.42, 0.42, 0.06, -0.28, floorY + 1.02, -0.55, std(0xa8661e, 0.85), 0, 0, 0, 24);
  cyl(g, 0.05, 0.07, 1.0, -0.28, floorY + 0.5, -0.55, steel);
  cyl(g, 0.3, 0.34, 0.06, -0.28, floorY + 0.24, -0.55, trim, 0, 0, 0, 20);
  cyl(g, 0.24, 0.24, 0.06, 0.32, floorY + 0.68, 0.05, std(0xb56e20, 0.9), 0, 0, 0, 20);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    tubeBetween(g, 0.32 + Math.cos(a) * 0.16, floorY + 0.65, 0.05 + Math.sin(a) * 0.16,
      0.32 + Math.cos(a) * 0.22, floorY + 0.05, 0.05 + Math.sin(a) * 0.22, 0.028, steel);
  }
  box(g, 0.4, 0.05, 0.3, -0.32, floorY + 1.08, -0.5, std(0x277798, 0.85), 0, -0.3); // chart book
  cyl(g, 0.06, 0.055, 0.12, -0.05, floorY + 1.11, -0.72, red, 0, 0, 0, 14);
  ripple(-0.28, -0.55, 0.36);

  // --- Locker row, centre-right ----------------------------------------------
  function lockerUnit(x, ajar, tint, doorTint = lockerDark) {
    const unit = new THREE.Group();
    unit.position.set(x, floorY, -1.18);
    g.add(unit);
    box(unit, 0.66, 2.9, 0.62, 0, 1.45, 0, tint);
    box(unit, 0.7, 0.09, 0.66, 0, 2.94, 0, trim);
    box(unit, 0.7, 0.16, 0.66, 0, 0.08, 0, trim);
    const doorG = new THREE.Group();
    doorG.position.set(-0.29, 0, 0.32);
    doorG.rotation.y = ajar;
    unit.add(doorG);
    box(doorG, 0.56, 2.62, 0.045, 0.28, 1.5, 0, doorTint);
    for (let i = 0; i < 4; i++) box(doorG, 0.36, 0.05, 0.03, 0.28, 2.42 - i * 0.12, 0.035, trim, 0.45);
    for (let i = 0; i < 4; i++) box(doorG, 0.36, 0.05, 0.03, 0.28, 0.78 - i * 0.12, 0.035, trim, 0.45);
    box(doorG, 0.05, 0.34, 0.06, 0.48, 1.5, 0.05, steel);                  // handle
    box(doorG, 0.13, 0.17, 0.03, 0.48, 1.78, 0.04, std(0x215056, 0.6, 0.5)); // lock
    torus(doorG, 0.045, 0.014, 0.48, 1.7, 0.06, steel, 0, 0, 0, Math.PI);
    box(doorG, 0.22, 0.13, 0.025, 0.28, 2.72, 0.035, pale);                // name plate
    digit(doorG, Math.floor(rnd(1, 9)), 0.28, 2.72, 0.055, 0.24, trim);
    if (ajar !== 0) { // contents spilling from the open locker
      box(unit, 0.5, 0.05, 0.5, 0, 2.2, 0, trim);
      box(unit, 0.5, 0.05, 0.5, 0, 1.5, 0, trim);
      box(unit, 0.42, 0.3, 0.4, 0, 2.4, 0, std(0xbf672a, 0.95), 0, 0.15);
      const coat = box(unit, 0.4, 0.95, 0.16, 0.05, 1.0, 0.18, std(0xffa011, 0.9), 0.08, 0.2);
      coat.rotation.z = 0.07;
      cyl(unit, 0.09, 0.1, 0.34, -0.12, 1.72, 0.05, std(0x3e9c44, 0.7));
    }
    ripple(x, -0.7, 0.34);
  }
  lockerUnit(0.72, 0, lockerMat, lockerDoors[0]);
  lockerUnit(1.44, -0.85, lockerDark, lockerDoors[2]);
  lockerUnit(2.16, 0.12, lockerMat, lockerDoors[3]);
  // Fallen locker across the flooded floor, foreground centre-right.
  const fallen = new THREE.Group();
  fallen.position.set(1.7, waterY + 0.22, 1.0);
  fallen.rotation.set(0.05, 0.62, Math.PI / 2 - 0.07);
  g.add(fallen);
  box(fallen, 0.66, 2.9, 0.62, 0, 0, 0, lockerDark);
  box(fallen, 0.56, 2.62, 0.045, 0, 0, 0.33, lockerMat);
  for (let i = 0; i < 4; i++) box(fallen, 0.36, 0.05, 0.03, 0, 0.95 - i * 0.12, 0.37, trim, 0.45);
  for (let i = 0; i < 4; i++) box(fallen, 0.36, 0.05, 0.03, 0, -0.7 - i * 0.12, 0.37, trim, 0.45);
  box(fallen, 0.05, 0.34, 0.06, 0.2, 0, 0.38, steel);
  box(fallen, 0.22, 0.13, 0.025, 0, 1.22, 0.37, pale);
  ripple(1.7, 1.0, 0.95);
  ripple(0.95, 1.3, 0.42);
  ripple(2.5, 0.72, 0.42);

  // --- Hatch at the far end, right -------------------------------------------
  const hx = 3.78, hy = floorY + 1.95;
  box(g, 1.55, 3.3, 0.16, hx, floorY + 1.65, -1.52, std(0x2b8e81, 0.72, 0.4, { tex: 'steel', grime: 0.7 })); // bulkhead plate
  rivets(g, hx - 0.68, floorY + 0.25, hx - 0.68, floorY + 3.1, -1.42, 9, 0.032, steel);
  rivets(g, hx + 0.68, floorY + 0.25, hx + 0.68, floorY + 3.1, -1.42, 9, 0.032, steel);
  torus(g, 0.78, 0.11, hx, hy, -1.4, trim);
  torus(g, 0.68, 0.05, hx, hy, -1.36, steel);
  cyl(g, 0.7, 0.7, 0.12, hx, hy, -1.44, std(0x399a8e, 0.58, 0.55, { tex: 'steel', grime: 0.65 }), Math.PI / 2, 0, 0, 36); // hatch door
  torus(g, 0.5, 0.035, hx, hy, -1.36, std(0x329188, 0.65, 0.5));
  for (let i = 0; i < 10; i++) { // locking dogs around the rim
    const a = (i / 10) * Math.PI * 2 + 0.31;
    box(g, 0.13, 0.2, 0.1, hx + Math.cos(a) * 0.74, hy + Math.sin(a) * 0.74, -1.34, steel, 0, 0, a - Math.PI / 2);
  }
  torus(g, 0.2, 0.045, hx, hy + 0.42, -1.34, std(0x2a717a, 0.4, 0.5));      // hatch window
  disc(g, 0.18, hx, hy + 0.42, -1.35, std(0x1f8c95, 0.15, 0.5, { emissive: 0x1a708b, emissiveIntensity: 0.95 }));
  // The great wheel the diver grips.
  const wheel = valveWheel(g, hx, hy - 0.18, -1.18, 0.34, red);
  wheel.rotation.z = 0.4;
  cyl(g, 0.06, 0.06, 0.3, hx, hy - 0.18, -1.32, steel, Math.PI / 2);
  for (let i = 0; i < 5; i++) { // hazard chevrons under the hatch
    box(g, 0.2, 0.09, 0.03, hx - 0.52 + i * 0.26, floorY + 0.42, -1.42,
      i % 2 ? std(0x233a55, 0.8) : std(0xffaa1f, 0.7), 0, 0, 0.55);
  }
  const hatchStreak = plane(g, 0.65, 1.3, hx, floorY + 0.75, -1.43, rustMat); // under hatch wheel
  hatchStreak.castShadow = false;
  // Chain hoist beside the hatch.
  for (let i = 0; i < 9; i++) {
    torus(g, 0.055, 0.016, hx - 0.95, floorY + 3.7 - i * 0.13, -1.25, steel, i % 2 ? Math.PI / 2 : 0, i % 2 ? 0 : Math.PI / 2);
  }
  torus(g, 0.11, 0.03, hx - 0.95, floorY + 2.42, -1.25, steel, 0, 0, 2.4, Math.PI * 1.35); // hook
  ripple(hx - 0.4, -0.75, 0.45);

  // --- Ceiling pipes and cables ----------------------------------------------
  const pipeRuns = [
    [0.11, floorY + 3.92, -1.15, steel],
    [0.075, floorY + 3.74, -1.34, rust],
    [0.06, floorY + 3.98, -0.62, std(0x4c988f, 0.55, 0.7)],
    [0.05, floorY + 3.82, -0.28, std(0xc48328, 0.6, 0.6)],
  ];
  pipeRuns.forEach(([r, y, z, mat]) => {
    cyl(g, r, r, width - 0.3, 0, y, z, mat, 0, 0, Math.PI / 2);
    for (let i = 0; i < 7; i++) {
      const x = -3.9 + i * 1.3;
      torus(g, r + 0.012, 0.02, x, y, z, trim, 0, Math.PI / 2);
      box(g, 0.045, floorY + height - y + 0.05, 0.045, x, (y + floorY + height) / 2 + 0.03, z, trim);
    }
  });
  for (const [bx, c] of [[-2.6, 0xe83a1e], [0.9, 0x1c95bc], [3.1, 0xffaa1f]]) {
    cyl(g, 0.12, 0.12, 0.16, bx, floorY + 3.92, -1.15, std(c, 0.65), 0, 0, Math.PI / 2);
  }
  valveWheel(g, -0.9, floorY + 3.55, -0.95, 0.17, red);
  cyl(g, 0.04, 0.04, 0.34, -0.9, floorY + 3.78, -1.08, steel, 0.5);
  sagCable(g, -4.3, floorY + 3.95, -0.45, -1.4, floorY + 3.9, -0.4, 0.3, 0.032, std(0x524029, 0.85));
  sagCable(g, -1.4, floorY + 3.9, -0.4, 1.6, floorY + 3.94, -0.5, 0.38, 0.03, std(0x274160, 0.85));
  sagCable(g, 1.6, floorY + 3.94, -0.5, 4.3, floorY + 3.88, -0.42, 0.26, 0.032, std(0x524029, 0.85));
  // Junction boxes with conduit drops.
  for (const jx of [-2.2, 1.1]) {
    box(g, 0.42, 0.55, 0.18, jx, floorY + 3.35, -1.46, std(0x4c9869, 0.65, 0.4));
    box(g, 0.34, 0.47, 0.03, jx, floorY + 3.35, -1.36, std(0x3f8772, 0.65, 0.4));
    sph(g, 0.035, jx + 0.12, floorY + 3.2, -1.33, red);
    const pilot = sph(g, 0.028, jx - 0.1, floorY + 3.5, -1.33,
      std(0xffd8a0, 0.4, 0, { emissive: 0xffa039, emissiveIntensity: 1.7 }));
    pilot.castShadow = false;
    cyl(g, 0.03, 0.03, 0.6, jx, floorY + 3.9, -1.46, steel);
  }
  // Caged ceiling lamps, one dead, one guttering red.
  function ceilingLamp(x, glow, intensity) {
    cyl(g, 0.025, 0.025, 0.3, x, floorY + 4.02, -0.55, trim);
    cone(g, 0.2, 0.16, x, floorY + 3.86, -0.55, trim, Math.PI);
    const bulb = sph(g, 0.085, x, floorY + 3.74, -0.55,
      std(glow, 0.4, 0, { emissive: glow, emissiveIntensity: intensity }));
    bulb.castShadow = false;
    torus(g, 0.115, 0.014, x, floorY + 3.74, -0.55, steel);
    torus(g, 0.115, 0.014, x, floorY + 3.74, -0.55, steel, Math.PI / 2);
    torus(g, 0.115, 0.014, x, floorY + 3.74, -0.55, steel, 0, Math.PI / 2);
  }
  ceilingLamp(-3.2, 0xffb84d, 2.6);
  ceilingLamp(-0.4, 0xaeceb4, 0.2);
  ceilingLamp(2.6, 0xff5a26, 1.9);
  const corridorLight = new THREE.PointLight(0xff8f26, 20, 9, 2);
  corridorLight.position.set(2.6, floorY + 3.6, -0.3);
  g.add(corridorLight);
  const bunkLight = new THREE.PointLight(0xffb84d, 17, 8, 2);
  bunkLight.position.set(-3.2, floorY + 3.55, -0.3);
  g.add(bunkLight);
  // Warm torch pool at the hatch end, where the diver grips the wheel.
  const hatchTorch = new THREE.PointLight(0xffa03d, 14, 6.5, 2);
  hatchTorch.position.set(3.3, floorY + 2.6, 0.9);
  g.add(hatchTorch);
  // Cobalt-teal dark fill: saturated cool shadow side for the warm
  // torch/lamp pools to play against, bright enough to read faces.
  const corridorFill = new THREE.PointLight(0x2e9fd8, 14, 9.5, 2);
  corridorFill.position.set(0.2, floorY + 3.4, 1.0);
  g.add(corridorFill);

  // --- Wall handrail, extinguisher, portholes --------------------------------
  cyl(g, 0.04, 0.04, 5.6, -1.4, floorY + 1.62, -1.38, steel, 0, 0, Math.PI / 2);
  for (let i = 0; i < 6; i++) {
    const x = -4.0 + i * 1.05;
    cyl(g, 0.028, 0.028, 0.22, x, floorY + 1.62, -1.47, steel, Math.PI / 2);
    sph(g, 0.05, x, floorY + 1.62, -1.38, steel);
  }
  const ext = new THREE.Group();
  ext.position.set(2.78, floorY + 1.05, -1.32);
  g.add(ext);
  cyl(ext, 0.13, 0.13, 0.62, 0, 0, 0, red, 0, 0, 0, 18);
  sph(ext, 0.13, 0, 0.31, 0, red, 1, 0.55, 1);
  cyl(ext, 0.035, 0.035, 0.14, 0, 0.44, 0, steel);
  box(ext, 0.26, 0.045, 0.05, 0.05, 0.52, 0, steel, 0, 0, -0.25);
  tubeBetween(ext, 0.08, 0.46, 0, 0.24, 0.1, 0.06, 0.028, std(0x233a55, 0.85));
  cone(ext, 0.07, 0.14, 0.26, 0.02, 0.07, std(0x233a55, 0.85), Math.PI);
  box(ext, 0.17, 0.26, 0.02, 0, 0.02, 0.135, pale);
  box(ext, 0.13, 0.05, 0.02, 0, 0.09, 0.14, red);
  box(ext, 0.3, 0.08, 0.1, 0, -0.38, -0.08, trim);
  for (const px2 of [-2.45, 0.15]) { // small dark portholes between bunks
    torus(g, 0.27, 0.06, px2, floorY + 3.62, -1.52, trim);
    disc(g, 0.25, px2, floorY + 3.62, -1.56, std(0x1b586d, 0.18, 0.5, { emissive: 0x19586a, emissiveIntensity: 0.85 }));
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      sph(g, 0.03, px2 + Math.cos(a) * 0.27, floorY + 3.62 + Math.sin(a) * 0.27, -1.47, steel, 1, 1, 0.6);
    }
  }

  // --- Floating debris --------------------------------------------------------
  box(g, 1.15, 0.055, 0.26, -2.9, waterY + 0.015, 1.15, std(0xa8661e, 0.92), 0.03, 0.4, 0.02);
  box(g, 0.8, 0.05, 0.22, 3.3, waterY + 0.012, 0.9, std(0x8f5518, 0.92), -0.02, -0.7);
  ripple(-2.9, 1.15, 0.62);
  ripple(3.3, 0.9, 0.5);
  const ringG = new THREE.Group(); // life ring adrift
  ringG.position.set(-0.85, waterY + 0.05, 1.2);
  ringG.rotation.set(Math.PI / 2 - 0.16, 0, 0.4);
  g.add(ringG);
  torus(ringG, 0.34, 0.11, 0, 0, 0, std(0xfbdba5, 0.8));
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    torus(ringG, 0.34, 0.115, 0, 0, 0, red, 0, 0, a, 0.62);
  }
  ripple(-0.85, 1.2, 0.55);
  const helmet = sph(g, 0.21, 0.55, waterY + 0.05, 1.35, std(0xffa011, 0.55), 1, 0.72, 1);
  helmet.rotation.z = 0.5;
  cyl(g, 0.24, 0.24, 0.035, 0.55, waterY + 0.03, 1.35, std(0xe09c2e, 0.6), 0.12, 0, 0.5, 22);
  ripple(0.55, 1.35, 0.36);
  for (let i = 0; i < 8; i++) { // papers, cans, a shoe
    box(g, rnd(0.24, 0.4), 0.015, rnd(0.18, 0.3), rnd(-4.1, 4.1), waterY + 0.01, rnd(0.35, 1.5),
      std(pick([0xf1c983, 0xe5b663, 0x75aab4]), 0.95), rnd(-0.04, 0.04), rnd(0, 3));
  }
  for (let i = 0; i < 6; i++) {
    cyl(g, 0.05, 0.05, 0.16, rnd(-4, 4), waterY + 0.03, rnd(0.2, 1.45),
      std(pick([0x85c288, 0xf2a322, 0xa1753c]), 0.6, 0.45), Math.PI / 2, 0, rnd(0, 3), 10);
  }
  box(g, 0.16, 0.12, 0.38, -3.85, waterY + 0.04, 0.55, std(0x975a1d, 0.9), 0.15, 0.8, 0.1);
  // Tipped bucket and a mop fallen across the water.
  cyl(g, 0.23, 0.18, 0.4, 3.55, waterY + 0.14, 1.35, std(0x69af9e, 0.55, 0.6), Math.PI / 2.15, 0, 0.4, 18);
  ripple(3.55, 1.35, 0.4);
  tubeBetween(g, -1.9, waterY + 0.05, 1.45, -0.55, waterY + 0.09, 0.75, 0.028, std(0xb56e20, 0.9));
  for (let i = 0; i < 6; i++) {
    tubeBetween(g, -0.55, waterY + 0.09, 0.75,
      -0.42 + rnd(-0.1, 0.14), waterY + 0.02, 0.66 + rnd(-0.12, 0.12), 0.02, std(0xe5b663, 1));
  }
  // Crates stacked at the left end, one split open.
  function crate(x, y, z, ry, rz) {
    const c = new THREE.Group();
    c.position.set(x, y, z);
    c.rotation.set(0, ry, rz);
    g.add(c);
    const wood = std(0xb56e20, 0.92, 0, { tex: 'wood', grime: 0.55 }), woodDark = std(0x8f5518, 0.95, 0, { tex: 'wood', grime: 0.6 });
    for (let i = 0; i < 3; i++) {
      box(c, 0.72, 0.12, 0.04, 0, -0.22 + i * 0.22, 0.28, wood);
      box(c, 0.72, 0.12, 0.04, 0, -0.22 + i * 0.22, -0.28, wood);
      box(c, 0.04, 0.12, 0.56, -0.36, -0.22 + i * 0.22, 0, woodDark);
      box(c, 0.04, 0.12, 0.56, 0.36, -0.22 + i * 0.22, 0, woodDark);
    }
    box(c, 0.72, 0.05, 0.56, 0, 0.31, 0, woodDark);
    box(c, 0.72, 0.05, 0.56, 0, -0.31, 0, woodDark);
  }
  crate(-4.05, floorY + 0.55, 0.85, 0.3, 0.03);
  crate(-4.0, floorY + 1.22, 0.8, -0.12, -0.05);
  crate(-3.25, waterY + 0.18, 1.3, 0.7, 0.14);
  ripple(-3.25, 1.3, 0.55);
  for (let i = 0; i < 5; i++) {
    sph(g, 0.09, -4.0 + rnd(-0.2, 0.2), floorY + 1.62, 0.8 + rnd(-0.14, 0.14),
      std(pick([0xff921f, 0x35d02f, 0xffb634]), 0.65));
  }

  // --- Foreground door frames (occlusion layer at z > 0) ----------------------
  function foreFrame(x, flip) {
    const f = new THREE.Group();
    f.position.set(x, floorY, 1.92);
    g.add(f);
    const frameMat = std(0x1f636c, 0.75, 0.4, { tex: 'steel', grime: 0.75 });
    box(f, 0.3, height, 0.42, 0, height / 2, 0, frameMat);
    box(f, 1.5, 0.34, 0.42, flip * 0.62, height - 0.17, 0, frameMat);
    box(f, 0.42, 0.5, 0.5, 0, height - 0.45, 0, trim);
    box(f, 0.42, 0.42, 0.5, 0, 0.35, 0, trim);
    // Rust-worn inner edge and a teal panel plate so the occlusion frame
    // is not a flat dark silhouette.
    box(f, 0.05, height - 0.4, 0.44, flip * 0.16, height / 2, 0, rust);
    box(f, 0.34, 1.5, 0.04, 0, height * 0.62, 0.23,
      std(0x1e988f, 0.7, 0.4, { tex: 'steel', grime: 0.7 }));
    for (let i = 0; i < 6; i++) {
      sph(f, 0.045, flip * 0.16, 0.55 + i * 0.62, 0.1, steel, 0.6, 1, 1);
    }
    // Half-open door leaf hanging into frame.
    const leaf = new THREE.Group();
    leaf.position.set(flip * 0.14, 0, -0.1);
    leaf.rotation.y = flip * 0.62;
    f.add(leaf);
    box(leaf, 0.95, 3.1, 0.09, flip * 0.48, 1.58, 0, std(0x1e988f, 0.72, 0.4, { tex: 'steel', grime: 0.75 }));
    box(leaf, 0.74, 1.1, 0.04, flip * 0.48, 0.85, 0.07, std(0x1a6271, 0.75, 0.4, { tex: 'steel', grime: 0.8 }));
    torus(leaf, 0.19, 0.04, flip * 0.48, 2.25, 0.07, rust);
    disc(leaf, 0.17, flip * 0.48, 2.25, 0.06, std(0x1b586d, 0.2, 0.5));
    cyl(leaf, 0.032, 0.032, 0.28, flip * 0.82, 1.55, 0.14, steel, 0, 0, Math.PI / 2);
    for (const hy of [0.5, 1.6, 2.7]) box(leaf, 0.09, 0.26, 0.07, flip * 0.04, hy, 0.05, steel);
  }
  foreFrame(-4.42, 1);
  foreFrame(4.42, -1);

  return { group: g, shell, waterY };
}

// ===========================================================================
// Public entry point.
// ===========================================================================
export function buildInterior() {
  seedRand(0x5eed1234);

  const group = new THREE.Group();
  group.name = 'interior';

  const bathroom = buildBathroom().group;
  const airPocketBuilt = buildAirPocket();
  const airPocket = airPocketBuilt.group;
  const corridor = buildCorridor().group;

  group.add(bathroom, corridor, airPocket);

  const anchors = {
    bathFloorY: 20,
    // Harrison standing centre-room, between sink and towel rail.
    bathHarrison: [0.15, 20, 0.3],
    // Seat surface of the raised bench, just above the waterline.
    pocketBench: [-1.55, airPocketBuilt.seatY + 0.04, -0.62],
    pocketWaterY: airPocketBuilt.waterY,
    pocketFloorY: 8,
    corridorFloorY: 14,
    // Grip point on the hatch wheel rim (wheel centre 3.78, 15.77, -1.18).
    gripDoor: [4.02, 16.01, -1.14],
    // Diver standing in the flooded corridor facing the hatch.
    diverCorridor: [2.7, 14, 0.45],
  };

  return { group, bathroom, airPocket, corridor, anchors };
}
