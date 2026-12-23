// Harrison — Phase 5 sample backgrounds: the surface places.
// Palette (stylized hand-painted toon grade): boosted saturation and
// vibrancy — warm gold/apricot dawn horizon against a lively cobalt upper
// sky (only a faint rose band, no pink wash), bright cyan-to-cobalt sea in
// broad painterly bands with bold comic white foam, golden-brown/amber
// wood, vibrant reds and teals on the ships. Painterly multi-scale
// variation on every surface; no plain blank fills, no muted/earthy or
// washed-grey tones. Brightness is kept throughout. Ink outlines and the
// toon step are added globally by the stills harness, not here.
//
// One shared dawn sea/sky with two toggleable state groups centred at x=0:
//   dawnShip   — the intact tug at first light (deck y 32.2, hull length 17)
//   rescueBoat — the smaller recovery boat in daylight dress (deck y 31.4,
//                length 9), hidden by default; toggle .visible to swap.
// Sea surface is y=30 for both. +Y up, +Z toward camera, ship length along X,
// bow toward +X. Character scale: a standing figure is ~2.7 units, feet at
// its root y, so deck anchors below are foot positions.
//
// Everything is real geometry with procedural shader-tinted standard
// materials (lighting and shadows stay physical). No painted textures.
// Deterministic: all scatter comes from a seeded PRNG, never unseeded chance.
// The parent scene owns lights/sun; this module only builds geometry and
// flags cast/receive so the scene sun throws real shadows across the decks.

import * as THREE from 'three';

const SEA_Y = 30;
const TUG_DECK_Y = 32.2;
const RESCUE_DECK_Y = 31.4;

// ---------------------------------------------------------------- utilities

function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => { const s = clamp(t, 0, 1); return s * s * (3 - 2 * s); };
const V3 = (p) => new THREE.Vector3(p[0], p[1], p[2]);
// Deterministic 0..1 hash for vertex/instance colour variation. Derived from
// position/indices only, so it never consumes the shared scatter PRNG and the
// existing layout/scatter sequence is unchanged.
const hash01 = (n) => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };

// ------------------------------------------------- procedural shader tinting
// Pattern ids: 0 painted mottle, 1 wood grain, 2 riveted plate + rust,
// 3 woven fabric, 4 sea sparkle. Injected into MeshStandardMaterial so the
// surface still takes the scene sun, fog and shadow maps like any solid.

function patterned(color, pattern, opts = {}) {
  const mat = new THREE.MeshStandardMaterial({
    color,
    roughness: opts.roughness ?? 0.82,
    metalness: opts.metalness ?? 0.04,
    emissive: opts.emissive ?? 0x000000,
    emissiveIntensity: opts.emissiveIntensity ?? 1,
    transparent: opts.transparent ?? false,
    opacity: opts.opacity ?? 1,
    side: opts.side ?? THREE.FrontSide,
    flatShading: opts.flatShading ?? false,
    vertexColors: opts.vertexColors ?? false,
    depthWrite: opts.depthWrite ?? true,
  });
  const scale = opts.scale ?? 1;
  // Painterly warm/cool patch tints + overall texture strength, per material.
  const warm = new THREE.Color(opts.warm ?? 0xd9a05b);
  const cool = new THREE.Color(opts.cool ?? 0x2e5a66);
  const amount = opts.amount ?? 1;
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uSurfPattern = { value: pattern };
    shader.uniforms.uSurfScale = { value: scale };
    shader.uniforms.uSurfWarm = { value: warm };
    shader.uniforms.uSurfCool = { value: cool };
    shader.uniforms.uSurfAmt = { value: amount };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vSurfWPos;')
      .replace('#include <project_vertex>', `
        vec4 surfWP = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          surfWP = instanceMatrix * surfWP;
        #endif
        vSurfWPos = (modelMatrix * surfWP).xyz;
        #include <project_vertex>`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vSurfWPos;
        uniform float uSurfPattern;
        uniform float uSurfScale;
        uniform vec3 uSurfWarm;
        uniform vec3 uSurfCool;
        uniform float uSurfAmt;
        float surfHash(vec3 p) {
          p = fract(p * 0.3183099 + vec3(0.1, 0.17, 0.13));
          p *= 17.0;
          return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
        }
        float surfNoise(vec3 p) {
          vec3 i = floor(p);
          vec3 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(mix(surfHash(i), surfHash(i + vec3(1.0,0.0,0.0)), f.x),
                mix(surfHash(i + vec3(0.0,1.0,0.0)), surfHash(i + vec3(1.0,1.0,0.0)), f.x), f.y),
            mix(mix(surfHash(i + vec3(0.0,0.0,1.0)), surfHash(i + vec3(1.0,0.0,1.0)), f.x),
                mix(surfHash(i + vec3(0.0,1.0,1.0)), surfHash(i + vec3(1.0,1.0,1.0)), f.x), f.y),
            f.z);
        }
        // Three-octave value noise: large painterly patches down to grain.
        float surfFbm(vec3 p) {
          float v = 0.0;
          float a = 0.55;
          for (int i = 0; i < 3; i++) {
            v += a * surfNoise(p);
            p = p * 2.13 + vec3(11.3, 7.1, 5.7);
            a *= 0.5;
          }
          return v;
        }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        {
          vec3 sp = vSurfWPos * uSurfScale;
          float amt = uSurfAmt;
          float large = surfFbm(sp * 0.5);
          float mottle = surfFbm(sp * 2.1);
          float fine = surfNoise(sp * 15.0);
          if (uSurfPattern < 0.5) {
            // Painted surface: multi-scale mottle, warm sun-bleached patches,
            // cool shadow patches, brush streaks and speckle. Never one fill.
            diffuseColor.rgb *= 0.86 + mottle * 0.30 * amt + fine * 0.07;
            diffuseColor.rgb = mix(diffuseColor.rgb,
              uSurfWarm * (0.62 + mottle * 0.75),
              smoothstep(0.58, 0.86, large) * 0.26 * amt);
            diffuseColor.rgb = mix(diffuseColor.rgb,
              uSurfCool * (0.55 + mottle * 0.65),
              smoothstep(0.60, 0.88, surfFbm(sp * 0.42 + 7.3)) * 0.24 * amt);
            float brush = sin(sp.y * 36.0 + surfNoise(sp * vec3(0.6, 2.0, 2.0)) * 9.0);
            diffuseColor.rgb *= 1.0 + brush * 0.04 * amt;
            diffuseColor.rgb *= 0.98 + step(0.93, fine) * 0.09 - step(fine, 0.07) * 0.08;
          } else if (uSurfPattern < 1.5) {
            // Wood: warped dark grain lines, pale sapwood streaks, long
            // tonal streaks along the plank and occasional dark knots.
            float warp = surfFbm(vec3(sp.x * 0.8, sp.y * 2.5, sp.z * 2.5)) * 9.0;
            float rings = sin(sp.z * 34.0 + sp.y * 22.0 + warp);
            float darkLine = smoothstep(0.45, 0.95, rings);
            float lightLine = smoothstep(0.45, 0.95, -rings);
            float streak = surfFbm(vec3(sp.x * 0.45, sp.y * 5.0, sp.z * 5.0));
            diffuseColor.rgb *= 0.80 + streak * 0.42 * amt + fine * 0.06;
            diffuseColor.rgb = mix(diffuseColor.rgb,
              diffuseColor.rgb * vec3(0.42, 0.26, 0.12), darkLine * 0.42 * amt);
            diffuseColor.rgb = mix(diffuseColor.rgb,
              diffuseColor.rgb * vec3(1.26, 1.04, 0.68), lightLine * 0.26 * amt);
            diffuseColor.rgb = mix(diffuseColor.rgb,
              uSurfWarm * (0.55 + streak * 0.7),
              smoothstep(0.60, 0.88, large) * 0.22 * amt);
            float knot = smoothstep(0.78, 0.93,
              surfNoise(vec3(sp.x * 1.4, sp.y * 3.2, sp.z * 3.2)));
            diffuseColor.rgb = mix(diffuseColor.rgb,
              diffuseColor.rgb * vec3(0.40, 0.27, 0.17), knot * 0.5 * amt);
          } else if (uSurfPattern < 2.5) {
            // Riveted plate: per-plate tone shift, dark seams, rivet dots
            // with a highlight lip, and clean toon weathering — rust and
            // salt only hug seams, rivet columns and the waterline, never
            // scattered blotches across a plate face.
            vec2 plateUv = vec2(sp.x / 1.7, sp.y / 0.62);
            vec2 plateId = floor(plateUv);
            vec2 pf = fract(plateUv);
            float plateTone = surfHash(vec3(plateId, 3.7));
            float seamDist = min(min(pf.x, 1.0 - pf.x) * 1.7,
                                 min(pf.y, 1.0 - pf.y) * 0.62);
            float seam = smoothstep(0.0, 0.045, seamDist);
            vec2 rivetCell = vec2(fract(sp.x / 0.42), pf.y);
            float rivet = smoothstep(0.06, 0.028,
              length((rivetCell - vec2(0.5, 0.15)) * vec2(0.42, 0.62)));
            float rivetHi = smoothstep(0.045, 0.015,
              length((rivetCell - vec2(0.44, 0.20)) * vec2(0.42, 0.62)));
            // Weathering anchors: a narrow band along plate seams, short
            // weeps dropping below a horizontal seam at rivet columns, and
            // the waterline (world y ~30.4). Away from those lines the
            // plate face stays clean painted colour.
            float seamBand = 1.0 - smoothstep(0.0, 0.10, seamDist);
            float rivetCol = 1.0 - smoothstep(0.02, 0.10,
              abs(rivetCell.x - 0.5) * 0.42);
            float weep = smoothstep(0.80, 0.97, pf.y) * rivetCol;
            float waterBand = 1.0 - smoothstep(0.05, 0.55,
              abs(vSurfWPos.y - 30.38));
            float edgeFactor = max(max(seamBand * 0.75, weep), waterBand);
            // Vertically stretched noise so what rust remains reads as
            // thin weep streaks, not round blooms.
            float rust = surfFbm(vec3(sp.x * 5.0, sp.y * 0.4, sp.z * 5.0));
            float rustMask = smoothstep(0.72, 0.90, rust) * amt * edgeFactor;
            diffuseColor.rgb *= (0.84 + mottle * 0.30) * (0.70 + seam * 0.32)
              * (0.90 + plateTone * 0.20);
            diffuseColor.rgb = mix(diffuseColor.rgb,
              uSurfCool * (0.6 + mottle * 0.7),
              smoothstep(0.62, 0.9, large) * 0.14 * amt);
            diffuseColor.rgb = mix(diffuseColor.rgb,
              vec3(0.64, 0.29, 0.10) * (0.70 + fine * 0.6), rustMask * 0.30);
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.38, 0.17, 0.08),
              smoothstep(0.88, 0.97, rust) * edgeFactor * 0.22 * amt);
            // Salt bloom likewise: waterline and seam edges only, faint.
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.94, 0.89, 0.76),
              smoothstep(0.78, 0.94, surfFbm(sp * 0.8 + 3.1))
                * max(waterBand, seamBand * 0.5) * 0.06 * amt);
            diffuseColor.rgb *= 1.0 - rivet * 0.38 * amt;
            diffuseColor.rgb += vec3(1.0, 0.9, 0.75) * rivetHi * 0.07 * amt;
            diffuseColor.rgb *= 0.97 + step(0.94, fine) * 0.08 - step(fine, 0.06) * 0.09;
          } else if (uSurfPattern < 3.5) {
            // Woven fabric: strong weave, faded warm/cool patches, speckle.
            float weave = sin(sp.x * 52.0) * sin(sp.y * 52.0 + sp.z * 34.0);
            diffuseColor.rgb *= 0.90 + weave * 0.09 * amt + mottle * 0.16;
            diffuseColor.rgb = mix(diffuseColor.rgb,
              uSurfWarm * (0.6 + mottle * 0.7),
              smoothstep(0.60, 0.88, large) * 0.16 * amt);
            diffuseColor.rgb = mix(diffuseColor.rgb,
              uSurfCool * (0.55 + mottle * 0.6),
              smoothstep(0.64, 0.9, surfFbm(sp * 0.5 + 5.2)) * 0.13 * amt);
            diffuseColor.rgb *= 0.98 + step(0.94, fine) * 0.07;
          } else {
            // Sea: bright cyan-to-cobalt chop in broad hand-painted bands
            // (noise-warped so they wobble like brush strokes), gold sun
            // glints, bold comic white foam speckle.
            float chop = surfFbm(vec3(sp.x * 1.05, 0.0, sp.z * 2.4));
            float sparkle = surfNoise(vec3(sp.x * 2.4, 0.0, sp.z * 6.0));
            diffuseColor.rgb *= 0.88 + chop * 0.34 + fine * 0.05;
            float bandPhase = sp.z * 1.9
              + surfFbm(vec3(sp.x * 0.18, 0.0, sp.z * 0.18)) * 6.5
              + sin(sp.x * 0.32) * 1.4;
            float band = sin(bandPhase) * 0.5 + 0.5;
            diffuseColor.rgb = mix(diffuseColor.rgb,
              uSurfCool * (0.9 + chop * 0.55),
              smoothstep(0.30, 0.85, band) * 0.30);
            diffuseColor.rgb = mix(diffuseColor.rgb,
              vec3(0.08, 0.72, 0.84) * (0.8 + chop * 0.45),
              (1.0 - smoothstep(0.25, 0.70, band)) * 0.20);
            diffuseColor.rgb = mix(diffuseColor.rgb,
              uSurfCool * (0.85 + chop * 0.6),
              smoothstep(0.58, 0.88, surfFbm(vec3(sp.x * 0.22, 0.0, sp.z * 0.5))) * 0.24);
            // Hard comic FX: gold glints and foam speckle are stepped /
            // thresholded shapes with crisp edges, never soft noise wash.
            float glintStep = step(0.78, sparkle) + step(0.90, sparkle);
            diffuseColor.rgb += uSurfWarm * glintStep * 0.20;
            float foamSpeck = step(0.87,
              surfNoise(vec3(sp.x * 3.2, 0.0, sp.z * 7.5)));
            float foamSpeck2 = step(0.93,
              surfNoise(vec3(sp.x * 5.1 + 4.7, 0.0, sp.z * 11.0)));
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0, 1.0, 0.98),
              max(foamSpeck * 0.75, foamSpeck2 * 0.9));
          }
        }`)
      // Roughness follows the same noise: rust/chalky patches go matte,
      // worn paint and wet-look areas stay smoother, so light breaks up.
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        {
          vec3 rsp = vSurfWPos * uSurfScale;
          float rNoise = surfFbm(rsp * 2.0);
          roughnessFactor = clamp(roughnessFactor
            + (rNoise - 0.5) * 0.30 * uSurfAmt
            + ((uSurfPattern > 1.5 && uSurfPattern < 2.5)
                ? smoothstep(0.72, 0.90,
                    surfFbm(vec3(rsp.x * 5.0, rsp.y * 0.4, rsp.z * 5.0))) * 0.18 * uSurfAmt
                : 0.0), 0.05, 1.0);
        }`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
        {
          vec3 msp = vSurfWPos * uSurfScale;
          if (uSurfPattern > 1.5 && uSurfPattern < 2.5) {
            float mRust = smoothstep(0.72, 0.90,
              surfFbm(vec3(msp.x * 5.0, msp.y * 0.4, msp.z * 5.0)));
            metalnessFactor = clamp(metalnessFactor * (1.0 - mRust * 0.5 * uSurfAmt), 0.0, 1.0);
          }
        }`);
  };
  mat.customProgramCacheKey = () => `surface-${pattern}-${scale}`;
  return mat;
}

function plain(color, opts = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: opts.roughness ?? 0.8,
    metalness: opts.metalness ?? 0.03,
    emissive: opts.emissive ?? 0x000000,
    emissiveIntensity: opts.emissiveIntensity ?? 1,
    transparent: opts.transparent ?? false,
    opacity: opts.opacity ?? 1,
    side: opts.side ?? THREE.FrontSide,
    flatShading: opts.flatShading ?? false,
    depthWrite: opts.depthWrite ?? true,
  });
}

// ------------------------------------------------------------------ palette

function makePalette() {
  return {
    tugHull: patterned(0xffffff, 2, { roughness: 0.6, metalness: 0.16, vertexColors: true, side: THREE.DoubleSide, amount: 0.95, warm: 0xd9762e, cool: 0x0e5a6e }),
    rescueHull: patterned(0xffffff, 2, { roughness: 0.48, metalness: 0.08, vertexColors: true, side: THREE.DoubleSide, amount: 0.55, warm: 0xf28c28, cool: 0x146a8a }),
    hullDark: patterned(0x0f5f68, 2, { roughness: 0.62, metalness: 0.16, amount: 0.85, warm: 0xc05a20, cool: 0x0a3d5c }),
    cream: patterned(0xf7dfae, 0, { roughness: 0.76, amount: 0.85, warm: 0xeaa84e, cool: 0x6f9aa8 }),
    creamBright: patterned(0xfff0c2, 0, { roughness: 0.68, amount: 0.7, warm: 0xf6bc58, cool: 0x86b4bc }),
    roofRed: patterned(0xc23c22, 2, { roughness: 0.78, metalness: 0.1, amount: 0.9, warm: 0xf07830, cool: 0x6e2a30 }),
    deckWood: patterned(0xffffff, 1, { roughness: 0.88, amount: 1.15, warm: 0xe89a34, cool: 0x7a4a1e }),
    crateWood: patterned(0xbf7c2c, 1, { roughness: 0.9, scale: 1.35, amount: 1.1, warm: 0xf0a83e, cool: 0x7a4e20 }),
    darkWood: patterned(0x7d4a1e, 1, { roughness: 0.88, amount: 1.05, warm: 0xc07c30, cool: 0x4a2e18 }),
    bulwarkIn: patterned(0x177a74, 2, { roughness: 0.66, metalness: 0.12, side: THREE.DoubleSide, amount: 0.85, warm: 0xc65e24, cool: 0x0c4a5e }),
    rescueBulwark: patterned(0xf0641e, 0, { roughness: 0.55, side: THREE.DoubleSide, amount: 0.75, warm: 0xfca83c, cool: 0x9a3a2a }),
    orange: patterned(0xf26a1c, 0, { roughness: 0.58, amount: 0.8, warm: 0xfcb03c, cool: 0xa83c1e }),
    orangeFabric: patterned(0xf26a1c, 3, { roughness: 0.95, amount: 0.9, warm: 0xfcb03c, cool: 0xa83c1e }),
    tealFabric: patterned(0x0f8a84, 3, { roughness: 0.95, amount: 0.9, warm: 0xe09a3c, cool: 0x0c4a6e }),
    bagFabric: patterned(0x39434e, 3, { roughness: 0.96, amount: 0.8, warm: 0x8a6a4a, cool: 0x1d3448 }),
    blanket: patterned(0xd23c28, 3, { roughness: 0.98, amount: 0.95, warm: 0xf2823a, cool: 0x7a2438 }),
    steel: patterned(0xb8c8ce, 2, { roughness: 0.36, metalness: 0.72, scale: 1.6, amount: 0.55, warm: 0xe09a4e, cool: 0x4e7d96 }),
    steelDark: patterned(0x36586a, 2, { roughness: 0.48, metalness: 0.62, scale: 1.6, amount: 0.8, warm: 0xc06428, cool: 0x16344e }),
    ironBlack: patterned(0x28323a, 2, { roughness: 0.55, metalness: 0.45, scale: 1.4, amount: 0.85, warm: 0x9a552c, cool: 0x16283a }),
    brass: patterned(0xe8b84a, 0, { roughness: 0.3, metalness: 0.85, scale: 2.2, amount: 0.5, warm: 0xfcd078, cool: 0x8a6a28 }),
    rope: patterned(0xe0b468, 3, { roughness: 1, amount: 0.9, warm: 0xfcd488, cool: 0x96682e }),
    ropeDark: patterned(0xb07c34, 3, { roughness: 1, amount: 0.95, warm: 0xe0a84e, cool: 0x68421e }),
    white: patterned(0xfdf3d8, 0, { roughness: 0.66, amount: 0.65, warm: 0xf2c98c, cool: 0x9ab4ba }),
    redPaint: patterned(0xd42e1e, 0, { roughness: 0.62, amount: 0.9, warm: 0xf06828, cool: 0x7a1e2e }),
    greenPaint: patterned(0x149a5e, 0, { roughness: 0.62, amount: 0.9, warm: 0xe0aa3c, cool: 0x0c5a4a }),
    bluePaint: patterned(0x1668b0, 0, { roughness: 0.62, amount: 0.9, warm: 0xe89a3c, cool: 0x0e3468 }),
    yellowPaint: patterned(0xf6b81c, 0, { roughness: 0.62, amount: 0.85, warm: 0xfcd84e, cool: 0xa8781e }),
    tire: patterned(0x2c3339, 0, { roughness: 0.95, scale: 1.8, amount: 0.9, warm: 0x7d5a3a, cool: 0x1a2c3d }),
    rustPatch: patterned(0xffffff, 2, { roughness: 0.96, metalness: 0.02, scale: 2.4, amount: 0.55, warm: 0xe07828, cool: 0x5e2a14 }),
    saltStreak: patterned(0xfff6dc, 0, { roughness: 0.92, transparent: true, opacity: 0.16, depthWrite: false, amount: 0.6, warm: 0xf6dc9e, cool: 0xa8c8c8 }),
    windowWarm: plain(0xf8d094, { roughness: 0.25, emissive: 0xf0aa4e, emissiveIntensity: 1.35 }),
    windowCool: plain(0xc8ecf4, { roughness: 0.15, metalness: 0.2, emissive: 0x5ec8dc, emissiveIntensity: 0.45 }),
    glass: plain(0x8fe0ea, { roughness: 0.08, metalness: 0.15, transparent: true, opacity: 0.34, side: THREE.DoubleSide, depthWrite: false }),
    lampWarm: plain(0xfbe3ae, { emissive: 0xf2b45e, emissiveIntensity: 2.1, roughness: 0.3 }),
    lampRed: plain(0xff5a4d, { emissive: 0xd92b1c, emissiveIntensity: 2.0, roughness: 0.3 }),
    lampGreen: plain(0x53e0a0, { emissive: 0x12a35e, emissiveIntensity: 2.0, roughness: 0.3 }),
    // Hard-edged comic FX: foam/smoke/steam are opaque (or near-opaque)
    // faceted toon shapes with depthWrite on — no soft transparent blur.
    foam: patterned(0xffffff, 0, { roughness: 0.85, scale: 1.7, amount: 0.45, flatShading: true, warm: 0xf6d894, cool: 0x9fd4dc }),
    foamSoft: plain(0xffffff, { roughness: 0.9, flatShading: true, opacity: 1, depthWrite: true }),
    smoke: plain(0xc9d2de, { roughness: 1, flatShading: true, transparent: true, opacity: 0.96, depthWrite: true, emissive: 0x8a97a8, emissiveIntensity: 0.18 }),
    steam: plain(0xfff8ec, { roughness: 1, flatShading: true, transparent: true, opacity: 0.94, depthWrite: true, emissive: 0xffe9c4, emissiveIntensity: 0.22 }),
    cloudLit: patterned(0xffe8bc, 0, { roughness: 1, emissive: 0xf2a84e, emissiveIntensity: 0.32, flatShading: true, scale: 0.32, amount: 1.1, warm: 0xfcae54, cool: 0x8fb0cc }),
    cloudShade: patterned(0x93a8c8, 0, { roughness: 1, emissive: 0x5e7ca8, emissiveIntensity: 0.16, flatShading: true, scale: 0.32, amount: 1.1, warm: 0xe8a468, cool: 0x46689c }),
    island: patterned(0x177a5e, 0, { roughness: 1, flatShading: true, scale: 0.3, amount: 1.2, warm: 0xe09a44, cool: 0x0e3d54 }),
    islandFar: patterned(0x4e8aa8, 0, { roughness: 1, flatShading: true, scale: 0.3, amount: 1.1, warm: 0xe8aa5e, cool: 0x285a7e }),
    silhouette: patterned(0x123a5e, 0, { roughness: 0.95, scale: 0.6, amount: 0.9, warm: 0xa85e30, cool: 0x0a2444 }),
  };
}

// ------------------------------------------------------------ mesh helpers

function add(parent, geo, mat, x = 0, y = 0, z = 0, o = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  if (o.rx) m.rotation.x = o.rx;
  if (o.ry) m.rotation.y = o.ry;
  if (o.rz) m.rotation.z = o.rz;
  if (o.sx !== undefined || o.sy !== undefined || o.sz !== undefined) {
    m.scale.set(o.sx ?? 1, o.sy ?? 1, o.sz ?? 1);
  }
  m.castShadow = o.cast ?? true;
  m.receiveShadow = o.receive ?? true;
  if (o.name) m.name = o.name;
  if (o.renderOrder !== undefined) m.renderOrder = o.renderOrder;
  parent.add(m);
  return m;
}

const box = (p, w, h, d, mat, x, y, z, o) =>
  add(p, new THREE.BoxGeometry(w, h, d), mat, x, y, z, o);
const cyl = (p, rTop, rBot, h, mat, x, y, z, o = {}) =>
  add(p, new THREE.CylinderGeometry(rTop, rBot, h, o.seg ?? 18), mat, x, y, z, o);
const ball = (p, r, mat, x, y, z, o = {}) =>
  add(p, new THREE.SphereGeometry(r, o.seg ?? 20, o.segY ?? 14), mat, x, y, z, o);
const cone = (p, r, h, mat, x, y, z, o = {}) =>
  add(p, new THREE.ConeGeometry(r, h, o.seg ?? 18), mat, x, y, z, o);
const torus = (p, r, tube, mat, x, y, z, o = {}) =>
  add(p, new THREE.TorusGeometry(r, tube, o.seg ?? 10, o.segT ?? 28, o.arc ?? Math.PI * 2), mat, x, y, z, o);
const disc = (p, r, mat, x, y, z, o = {}) =>
  add(p, new THREE.CircleGeometry(r, o.seg ?? 28), mat, x, y, z, o);
// A soft slab: capsule laid along X, squashed flat — body bags, cushions, sacks.
const slab = (p, len, h, wid, mat, x, y, z, o = {}) =>
  add(p, new THREE.CapsuleGeometry(h / 2, Math.max(0.01, len - h), 6, 14), mat, x, y, z,
    { ...o, rz: (o.rz ?? 0) + Math.PI / 2, sz: (o.sz ?? 1) * (wid / h) });

// Cylinder strut between two points — rigging, rails, ropes, depth line.
function strut(parent, a, b, r, mat, o = {}) {
  const va = V3(a); const vb = V3(b);
  const dir = vb.clone().sub(va);
  const len = dir.length();
  const m = add(parent, new THREE.CylinderGeometry(r, r, len, o.seg ?? 8), mat,
    (va.x + vb.x) / 2, (va.y + vb.y) / 2, (va.z + vb.z) / 2, o);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  return m;
}

// Smooth tube through points — cap rails, hoses, sagging rope.
function tubePath(parent, points, r, mat, o = {}) {
  const curve = new THREE.CatmullRomCurve3(points.map(V3), o.closed ?? false, 'catmullrom', 0.12);
  return add(parent, new THREE.TubeGeometry(curve, o.seg ?? 64, r, o.segR ?? 8, o.closed ?? false),
    mat, 0, 0, 0, o);
}

// Instanced scatter with optional per-instance colour.
function instanced(parent, geo, mat, items, o = {}) {
  const mesh = new THREE.InstancedMesh(geo, mat, items.length);
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  items.forEach((it, i) => {
    e.set(it.rx ?? 0, it.ry ?? 0, it.rz ?? 0);
    q.setFromEuler(e);
    m4.compose(V3(it.p), q, new THREE.Vector3(it.s?.[0] ?? 1, it.s?.[1] ?? 1, it.s?.[2] ?? 1));
    mesh.setMatrixAt(i, m4);
    if (it.c) mesh.setColorAt(i, new THREE.Color(it.c));
  });
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.castShadow = o.cast ?? true;
  mesh.receiveShadow = o.receive ?? true;
  if (o.name) mesh.name = o.name;
  parent.add(mesh);
  return mesh;
}

// Lathe profile helper (barrels, funnel cap, buoy, vent mushroom).
function lathe(parent, profile, mat, x, y, z, o = {}) {
  const pts = profile.map(([r, h]) => new THREE.Vector2(r, h));
  return add(parent, new THREE.LatheGeometry(pts, o.seg ?? 22), mat, x, y, z, o);
}

// ------------------------------------------------------------- hull lofting
// A hull is lofted from stations along X. Each station is a U-section from
// the port deck edge, down around the keel, to the starboard deck edge.
// cfg: {length, beam (half), deckY, keelY, bowStart, sternWidth, sheerBow,
//       sheerStern, bulwarkH, colors:{top, stripe, bottom, stripeY}}

function halfBreadth(cfg, x) {
  const u = clamp((x + cfg.length / 2) / cfg.length, 0, 1);
  let f = 1;
  if (u < 0.2) f = lerp(cfg.sternWidth, 1, smooth(u / 0.2));
  if (u > cfg.bowStart) {
    const t = (u - cfg.bowStart) / (1 - cfg.bowStart);
    f = Math.max(0.045, Math.pow(Math.sqrt(Math.max(0, 1 - t * t)), 0.72));
  }
  return cfg.beam * f;
}

function sheerY(cfg, x) {
  const u = clamp((x + cfg.length / 2) / cfg.length, 0, 1);
  const bow = Math.pow(clamp((u - 0.52) / 0.48, 0, 1), 2) * cfg.sheerBow;
  const stern = Math.pow(clamp((0.3 - u) / 0.3, 0, 1), 2) * cfg.sheerStern;
  return cfg.deckY + bow + stern;
}

function keelYAt(cfg, x) {
  const u = clamp((x + cfg.length / 2) / cfg.length, 0, 1);
  const riseBow = Math.pow(clamp((u - 0.7) / 0.3, 0, 1), 2) * 0.62;
  const riseStern = Math.pow(clamp((0.16 - u) / 0.16, 0, 1), 2) * 0.3;
  return lerp(cfg.keelY, cfg.deckY - 0.35, Math.max(riseBow, riseStern));
}

// Point on the hull side at a given height (for seams, portholes, fenders).
function hullSideZ(cfg, x, y) {
  const top = sheerY(cfg, x);
  const depth = top - keelYAt(cfg, x);
  const frac = clamp((top - y) / depth, 0, 1);
  const s = Math.acos(clamp(Math.pow(frac, 1 / 0.58), 0, 1)) / (Math.PI / 2);
  return s * halfBreadth(cfg, x) * (0.82 + 0.18 * Math.abs(s));
}

function buildHull(parent, cfg, mat) {
  const stations = 44;
  const section = 26;
  const pos = [];
  const col = [];
  const idx = [];
  const cTop = new THREE.Color(cfg.colors.top);
  const cStripe = new THREE.Color(cfg.colors.stripe);
  const cBottom = new THREE.Color(cfg.colors.bottom);
  const cRust = new THREE.Color(0x9a4218);
  const cSalt = new THREE.Color(0xf0e2bc);
  const cAlgae = new THREE.Color(0x149a6e);
  const tmp = new THREE.Color();
  for (let i = 0; i <= stations; i++) {
    const x = -cfg.length / 2 + (i / stations) * cfg.length;
    const hb = halfBreadth(cfg, x);
    const top = sheerY(cfg, x);
    const keel = keelYAt(cfg, x);
    for (let j = 0; j <= section; j++) {
      const s = -1 + (j / section) * 2;
      const y = top - (top - keel) * Math.pow(Math.cos((s * Math.PI) / 2), 0.58);
      const z = s * hb * (0.82 + 0.18 * Math.abs(s));
      pos.push(x, y, z);
      if (y < cfg.colors.stripeY - 0.14) tmp.copy(cBottom);
      else if (y < cfg.colors.stripeY + 0.14) tmp.copy(cStripe);
      else tmp.copy(cTop);
      // Per-plate tone (plate columns/rows match the shader seams). Rust
      // is subtle and seam/waterline-aligned only: a vertex tints toward
      // rust just beside a vertical/horizontal plate seam or at the
      // waterline stripe, gated by slow variation so only some seam
      // stretches weather. Plate faces stay clean. Salt above and algae
      // below the stripe form one narrow waterline band.
      const plateTone = 0.88 + hash01(Math.floor((x + cfg.length / 2) / 1.7) * 13.7
        + Math.floor(y / 0.62) * 7.3) * 0.24;
      const seamDx = Math.abs((((x + 0.85) % 1.7) + 1.7) % 1.7 - 0.85);
      const seamDy = Math.abs((((y + 0.31) % 0.62) + 0.62) % 0.62 - 0.31);
      const wl = Math.abs(y - cfg.colors.stripeY);
      const edgeFactor = Math.max(
        clamp(1 - seamDx / 0.22, 0, 1),
        clamp(1 - seamDy / 0.14, 0, 1) * 0.8,
        clamp(1 - wl / 0.3, 0, 1));
      const rustN = 0.5 + 0.5 * Math.sin(x * 1.35 + Math.sin(y * 2.1) * 1.8)
        * Math.sin(y * 1.15 - x * 0.42);
      if (rustN > 0.84 && y < cfg.deckY - 0.15) {
        tmp.lerp(cRust, (rustN - 0.84) * 0.9 * edgeFactor);
      }
      if (wl < 0.26) tmp.lerp(y > cfg.colors.stripeY ? cSalt : cAlgae, (0.26 - wl) * 0.38);
      const drift = plateTone * (0.96 + 0.07 * Math.sin(i * 1.7 + j * 0.9));
      col.push(tmp.r * drift, tmp.g * drift, tmp.b * drift);
    }
  }
  for (let i = 0; i < stations; i++) {
    for (let j = 0; j < section; j++) {
      const a = i * (section + 1) + j;
      const b = a + section + 1;
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const hull = add(parent, geo, mat, 0, 0, 0, { name: 'hull' });

  // Flat transom closing the stern.
  const tx = -cfg.length / 2;
  const tPos = [tx, (sheerY(cfg, tx) + keelYAt(cfg, tx)) / 2, 0];
  const tCol = [cTop.r, cTop.g, cTop.b];
  const tIdx = [];
  for (let j = 0; j <= section; j++) {
    const s = -1 + (j / section) * 2;
    const top = sheerY(cfg, tx);
    const y = top - (top - keelYAt(cfg, tx)) * Math.pow(Math.cos((s * Math.PI) / 2), 0.58);
    tPos.push(tx, y, s * halfBreadth(cfg, tx) * (0.82 + 0.18 * Math.abs(s)));
    const c = y < cfg.colors.stripeY ? cBottom : cTop;
    tCol.push(c.r, c.g, c.b);
    if (j < section) tIdx.push(0, j + 2, j + 1);
  }
  const tGeo = new THREE.BufferGeometry();
  tGeo.setAttribute('position', new THREE.Float32BufferAttribute(tPos, 3));
  tGeo.setAttribute('color', new THREE.Float32BufferAttribute(tCol, 3));
  tGeo.setIndex(tIdx);
  tGeo.computeVertexNormals();
  add(parent, tGeo, mat, 0, 0, 0, { name: 'transom' });
  return hull;
}

// Flat deck plate under the planks, following the hull outline.
function buildDeckPlate(parent, cfg, mat) {
  const stations = 40;
  const pos = [];
  const idx = [];
  for (let i = 0; i <= stations; i++) {
    const x = -cfg.length / 2 + (i / stations) * cfg.length;
    const hb = Math.max(0.05, halfBreadth(cfg, x) - 0.04);
    pos.push(x, cfg.deckY + 0.01, -hb, x, cfg.deckY + 0.01, hb);
    if (i < stations) {
      const a = i * 2;
      idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return add(parent, geo, mat, 0, 0, 0, { cast: false, name: 'deckPlate' });
}

// Deck planks as instanced tiles that follow the tapering outline; tone and
// butt joints vary per tile so the deck reads as laid timber, not a slab.
function buildDeckPlanks(parent, cfg, mat, rng, toneA, toneB) {
  const items = [];
  const rowH = 0.46;
  const rows = Math.floor((cfg.beam * 2 - 0.2) / rowH);
  const cA = new THREE.Color(toneA);
  const cB = new THREE.Color(toneB);
  for (let r = 0; r < rows; r++) {
    const z = -((rows - 1) * rowH) / 2 + r * rowH;
    let x = -cfg.length / 2 + 0.25 + (r % 3) * 0.55;
    while (x < cfg.length / 2 - 0.3) {
      const len = 1.5 + rng() * 0.9;
      const cx = x + len / 2;
      if (halfBreadth(cfg, cx) > Math.abs(z) + rowH * 0.62 && halfBreadth(cfg, x) > Math.abs(z) + 0.18) {
        const c = cA.clone().lerp(cB, rng());
        // Occasional oil-stained or sun-bleached plank, from position hash
        // only (no extra rng draws, so downstream scatter is unchanged).
        const stain = hash01(r * 31.7 + Math.round(cx * 2.3) * 7.9);
        if (stain > 0.86) c.multiplyScalar(0.7);
        else if (stain < 0.12) c.lerp(new THREE.Color(0xf2d894), 0.45);
        items.push({
          p: [cx, cfg.deckY + 0.045 + (stain - 0.5) * 0.014, z],
          s: [len - 0.05, 0.07, rowH - 0.045],
          c: `#${c.getHexString()}`,
        });
      }
      x += len;
    }
  }
  return instanced(parent, new THREE.BoxGeometry(1, 1, 1), mat, items, { name: 'deckPlanks' });
}

// Bulwark ribbon + cap rail following the sheer, both sides and the transom.
function buildBulwark(parent, cfg, mat, capMat, capR) {
  const stations = 44;
  for (const side of [-1, 1]) {
    const pos = [];
    const idx = [];
    const capPts = [];
    for (let i = 0; i <= stations; i++) {
      const x = -cfg.length / 2 + (i / stations) * cfg.length;
      const hb = halfBreadth(cfg, x);
      const topY = sheerY(cfg, x) + cfg.bulwarkH;
      pos.push(x, cfg.deckY - 0.06, side * (hb - 0.05), x, topY, side * (hb + 0.03));
      capPts.push([x, topY + capR * 0.55, side * (hb + 0.03)]);
      if (i < stations) {
        const a = i * 2;
        if (side > 0) idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
        else idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    add(parent, geo, mat, 0, 0, 0, { name: side > 0 ? 'bulwarkNear' : 'bulwarkFar' });
    tubePath(parent, capPts, capR, capMat, { seg: 72, name: 'capRail' });
  }
  // Transom bulwark and its cap.
  const tx = -cfg.length / 2;
  const hb = halfBreadth(cfg, tx);
  const topY = sheerY(cfg, tx) + cfg.bulwarkH;
  box(parent, 0.09, cfg.bulwarkH + 0.1, hb * 2, mat, tx + 0.02, cfg.deckY + cfg.bulwarkH / 2, 0);
  strut(parent, [tx, topY + capR * 0.55, -hb], [tx, topY + capR * 0.55, hb], capR, capMat);
}

// Stanchion posts + two rails along a stretch of bulwark (foreground depth
// on the near side, silhouette on the far side).
function buildRailRun(parent, cfg, x0, x1, side, mat) {
  const topPts = [];
  const midPts = [];
  const n = Math.max(2, Math.round(Math.abs(x1 - x0) / 1.55));
  for (let i = 0; i <= n; i++) {
    const x = lerp(x0, x1, i / n);
    const z = side * (halfBreadth(cfg, x) - 0.02);
    const baseY = sheerY(cfg, x) + cfg.bulwarkH;
    cyl(parent, 0.045, 0.055, 0.62, mat, x, baseY + 0.31, z, { seg: 10 });
    ball(parent, 0.07, mat, x, baseY + 0.64, z, { seg: 10, segY: 8 });
    topPts.push([x, baseY + 0.62, z]);
    midPts.push([x, baseY + 0.34, z]);
  }
  tubePath(parent, topPts, 0.04, mat, { seg: 40 });
  tubePath(parent, midPts, 0.028, mat, { seg: 40 });
}

// Horizontal strake seams + vertical plate seams + rivets on the hull sides.
function buildPlating(parent, cfg, seamMat, rivetMat, levels, seamXs) {
  const rivets = [];
  for (const side of [-1, 1]) {
    for (const y of levels) {
      const pts = [];
      for (let i = 0; i <= 36; i++) {
        const x = -cfg.length / 2 + 0.15 + (i / 36) * (cfg.length - 0.3);
        pts.push([x, y, side * (hullSideZ(cfg, x, y) + 0.025)]);
      }
      tubePath(parent, pts, 0.035, seamMat, { seg: 72, segR: 6, cast: false });
      for (let x = -cfg.length / 2 + 0.6; x < cfg.length / 2 - 0.4; x += 0.42) {
        rivets.push({ p: [x, y + 0.1, side * (hullSideZ(cfg, x, y + 0.1) + 0.03)], s: [1, 1, 0.6] });
        rivets.push({ p: [x + 0.21, y - 0.1, side * (hullSideZ(cfg, x + 0.21, y - 0.1) + 0.03)], s: [0.85, 0.85, 0.55] });
      }
    }
    for (const x of seamXs) {
      let prev = null;
      for (let k = 0; k <= 4; k++) {
        const y = lerp(cfg.deckY - 0.12, SEA_Y + 0.32, k / 4);
        const p = [x, y, side * (hullSideZ(cfg, x, y) + 0.02)];
        if (prev) strut(parent, prev, p, 0.028, seamMat, { cast: false, seg: 6 });
        prev = p;
      }
    }
  }
  if (rivets.length) {
    instanced(parent, new THREE.SphereGeometry(0.045, 8, 6), rivetMat, rivets,
      { cast: false, name: 'rivets' });
  }
}

// Layered weathering geometry on the hull sides, clean toon style: rust
// is small, thin and aligned — horizontal smears tucked under strake seams
// and along the waterline stripe, short vertical weeps on vertical plate
// seams / rivet lines — never scattered blotches on plate faces. Faint
// narrow salt streaks drop from the sheer at seam/rivet columns, and two
// strake lines follow the bulwark. Local seeded PRNG only.
function addHullWeathering(parent, cfg, M, seed, count, seamMat) {
  const rng = mulberry32(seed);
  const rustTones = [0xa84818, 0xc05a1c, 0x8a3a16, 0xd06a24, 0x9a4e20, 0xb44a1e];
  const rust = [];
  const salt = [];
  const xMax = cfg.length * 0.38;
  const xMin = -cfg.length / 2 + 0.5;
  // Anchor lines the weathering is allowed to sit on: waterline stripe,
  // strake seams above it, and just under the sheer/deck edge.
  const strakeYs = [cfg.colors.stripeY, cfg.colors.stripeY + 0.38,
    cfg.colors.stripeY + 0.98, cfg.colors.stripeY + 1.58, cfg.deckY - 0.16]
    .filter((y) => y < cfg.deckY - 0.05);
  const snapSeamX = (x) => clamp(Math.round(x / 1.7) * 1.7, xMin, xMax);
  const perSide = Math.ceil(count * 0.7);
  for (const side of [-1, 1]) {
    for (let i = 0; i < perSide; i++) {
      const kind = rng();
      let x; let y; let sx; let sy;
      if (kind < 0.55) {
        // Horizontal smear under a strake seam / along the waterline.
        x = lerp(xMin, xMax, rng());
        const lineY = strakeYs[Math.floor(rng() * strakeYs.length)];
        y = lineY - 0.03 - rng() * 0.1;
        sx = 0.2 + rng() * 0.26;
        sy = 0.035 + rng() * 0.05;
      } else if (kind < 0.85) {
        // Short vertical weep on a vertical plate seam (rivet line).
        x = snapSeamX(lerp(xMin, xMax, rng())) + (rng() - 0.5) * 0.07;
        const lineY = strakeYs[1 + Math.floor(rng() * (strakeYs.length - 1))];
        sy = 0.16 + rng() * 0.24;
        y = lineY - sy / 2 - rng() * 0.06;
        sx = 0.04 + rng() * 0.045;
      } else {
        // Waterline rust kiss, hugging the stripe.
        x = lerp(xMin, xMax, rng());
        y = cfg.colors.stripeY + (rng() - 0.5) * 0.12;
        sx = 0.26 + rng() * 0.26;
        sy = 0.04 + rng() * 0.04;
      }
      y = clamp(y, SEA_Y + 0.14, cfg.deckY - 0.1);
      rust.push({
        p: [x, y, side * (hullSideZ(cfg, x, y) + 0.008)],
        s: [sx, sy, 0.02],
        ry: side > 0 ? 0 : Math.PI,
        rz: (rng() - 0.5) * 0.06,
        c: rustTones[Math.floor(rng() * rustTones.length)],
      });
    }
    for (let i = 0; i < Math.round(count / 4); i++) {
      // Salt streaks only at seam/rivet columns, short, from the sheer.
      const rawX = lerp(xMin + 0.1, xMax, rng());
      const x = rng() < 0.5
        ? snapSeamX(rawX)
        : clamp(Math.round(rawX / 0.42) * 0.42, xMin, xMax);
      const len = 0.22 + rng() * 0.3;
      const y = cfg.deckY - 0.14 - len / 2;
      salt.push({
        p: [x, y, side * (hullSideZ(cfg, x, y) + 0.01)],
        s: [0.02 + rng() * 0.025, len, 0.015],
      });
    }
    // Bulwark strake lines following the sheer.
    for (const f of [0.38, 0.74]) {
      const pts = [];
      for (let i = 0; i <= 36; i++) {
        const x = -cfg.length / 2 + 0.15 + (i / 36) * (cfg.length - 0.3);
        pts.push([x, sheerY(cfg, x) + cfg.bulwarkH * f,
          side * (halfBreadth(cfg, x) + 0.045 - (1 - f) * 0.05)]);
      }
      tubePath(parent, pts, 0.026, seamMat, { seg: 72, segR: 6, cast: false });
    }
  }
  instanced(parent, new THREE.SphereGeometry(0.5, 10, 7), M.rustPatch, rust,
    { cast: false, receive: true, name: 'rustPatches' });
  instanced(parent, new THREE.BoxGeometry(1, 1, 1), M.saltStreak, salt,
    { cast: false, receive: false, name: 'saltStreaks' });
}

// Foam collar where the hull meets the sea, plus hard opaque foam wake
// streaks astern and bow-wave wedges — crisp comic shapes, no soft fans.
function buildFoamCollar(parent, cfg, M, rng, wakeLen) {
  const blobs = [];
  for (const side of [-1, 1]) {
    for (let x = -cfg.length / 2 + 0.2; x < cfg.length / 2 - 0.1; x += 0.42) {
      const z = side * (hullSideZ(cfg, x, SEA_Y) + 0.14 + rng() * 0.22);
      blobs.push({
        p: [x + (rng() - 0.5) * 0.2, SEA_Y + 0.05 + rng() * 0.05, z],
        s: [0.65 + rng() * 0.95, 0.13 + rng() * 0.1, 0.42 + rng() * 0.4],
        ry: (rng() - 0.5) * 0.7,
      });
    }
  }
  for (let i = 0; i < 16; i++) {
    blobs.push({
      p: [-cfg.length / 2 - rng() * 0.9, SEA_Y + 0.05, (rng() - 0.5) * cfg.beam * 1.7],
      s: [0.75 + rng() * 1.0, 0.13, 0.48 + rng() * 0.4],
      ry: (rng() - 0.5) * 0.9,
    });
  }
  instanced(parent, new THREE.SphereGeometry(0.5, 10, 7), M.foam, blobs,
    { cast: false, receive: false, name: 'foamHullCollar' });
  // Wake: two diverging rows of hard elongated foam streaks trailing from
  // the stern quarters, shrinking astern. Deterministic placement (no rng
  // draws) so downstream scatter is unchanged.
  const wakeStreaks = [];
  for (const side of [-1, 1]) {
    const steps = 9;
    for (let i = 0; i < steps; i++) {
      const t = i / (steps - 1);
      wakeStreaks.push({
        p: [-cfg.length / 2 + 0.2 - t * wakeLen,
            SEA_Y + 0.05,
            side * (cfg.beam * 0.5 + t * wakeLen * 0.3)],
        s: [1.15 - t * 0.55, 0.1, 0.34 - t * 0.12],
        ry: side * (0.28 + t * 0.1),
      });
      if (i % 2 === 0) {
        wakeStreaks.push({
          p: [-cfg.length / 2 - 0.3 - t * wakeLen * 0.85,
              SEA_Y + 0.045,
              side * cfg.beam * 0.16],
          s: [0.9 - t * 0.4, 0.09, 0.26 - t * 0.08],
          ry: side * 0.08,
        });
      }
    }
  }
  instanced(parent, new THREE.SphereGeometry(0.5, 10, 7), M.foam, wakeStreaks,
    { cast: false, receive: false, name: 'foamWake' });
  // Bow wave wedges: opaque faceted cones with a hard silhouette.
  for (const side of [-1, 1]) {
    const bx = cfg.length / 2 - 1.1;
    add(parent, new THREE.ConeGeometry(0.7, 2.8, 9), M.foamSoft,
      bx, SEA_Y + 0.08, side * (hullSideZ(cfg, bx, SEA_Y) + 0.35),
      { rx: Math.PI / 2, rz: side * 0.5, sy: 1, sz: 0.32, cast: false, receive: false, name: 'foamBowWave' });
  }
}

// ------------------------------------------------------------ deck props

function crate(parent, M, x, y, z, size, ry = 0) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = ry;
  parent.add(g);
  box(g, size, size, size, M.crateWood, 0, size / 2, 0);
  const b = size * 0.11;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    box(g, b, size * 1.02, b, M.darkWood, sx * (size / 2 - b / 2), size / 2, sz * (size / 2 - b / 2));
  }
  for (const yy of [b / 2, size - b / 2]) {
    box(g, size * 1.02, b, b, M.darkWood, 0, yy, size / 2 - b / 2);
    box(g, size * 1.02, b, b, M.darkWood, 0, yy, -size / 2 + b / 2);
    box(g, b, b, size * 1.02, M.darkWood, size / 2 - b / 2, yy, 0);
    box(g, b, b, size * 1.02, M.darkWood, -size / 2 + b / 2, yy, 0);
  }
  box(g, size * 1.24, b * 0.9, b * 0.7, M.darkWood, 0, size / 2, size / 2 + 0.01, { rz: Math.PI / 4 });
  return g;
}

function barrel(parent, M, x, y, z, mat, r = 0.34, h = 0.92) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  parent.add(g);
  lathe(g, [[0.01, 0], [r * 0.88, 0.02], [r, h * 0.32], [r * 1.04, h * 0.52],
            [r, h * 0.72], [r * 0.88, h - 0.02], [0.01, h]], mat, 0, 0, 0);
  for (const f of [0.16, 0.52, 0.86]) {
    torus(g, r * (f === 0.52 ? 1.05 : 0.97), 0.028, M.steelDark, 0, h * f, 0, { rx: Math.PI / 2 });
  }
  return g;
}

function ropeCoil(parent, M, x, y, z, r = 0.42, layers = 3) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  parent.add(g);
  for (let i = 0; i < layers; i++) {
    torus(g, r - i * 0.055, 0.075, i % 2 ? M.ropeDark : M.rope, 0, 0.08 + i * 0.13, 0,
      { rx: Math.PI / 2, segT: 36 });
  }
  tubePath(g, [[r * 0.8, 0.1, r * 0.4], [r * 1.7, 0.06, r * 0.9], [r * 2.3, 0.05, r * 0.2]],
    0.055, M.rope, { seg: 24 });
  return g;
}

function lifeRing(parent, M, x, y, z, o = {}) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  if (o.ry) g.rotation.y = o.ry;
  if (o.rx) g.rotation.x = o.rx;
  parent.add(g);
  const r = o.r ?? 0.42;
  torus(g, r, r * 0.26, M.white, 0, 0, 0, { segT: 36 });
  for (let i = 0; i < 4; i++) {
    torus(g, r, r * 0.285, M.redPaint, 0, 0, 0,
      { segT: 10, arc: Math.PI / 3.4, rz: i * (Math.PI / 2) + 0.32 });
  }
  return g;
}

function porthole(parent, M, x, y, z, r = 0.21, lit = true) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  parent.add(g);
  torus(g, r, r * 0.22, M.brass, 0, 0, 0.02, { segT: 28 });
  disc(g, r * 0.92, lit ? M.windowWarm : M.windowCool, 0, 0, 0.015, { cast: false });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    ball(g, 0.028, M.steelDark, Math.cos(a) * r, Math.sin(a) * r, 0.055, { seg: 8, segY: 6, cast: false });
  }
  return g;
}

function bollard(parent, M, x, y, z) {
  cyl(parent, 0.09, 0.11, 0.42, M.ironBlack, x - 0.14, y + 0.21, z, { seg: 12 });
  cyl(parent, 0.09, 0.11, 0.42, M.ironBlack, x + 0.14, y + 0.21, z, { seg: 12 });
  box(parent, 0.52, 0.09, 0.2, M.ironBlack, x, y + 0.45, z);
}

function bucket(parent, M, x, y, z, mat) {
  lathe(parent, [[0.16, 0], [0.2, 0.03], [0.26, 0.42], [0.28, 0.46]], mat, x, y, z);
  torus(parent, 0.27, 0.022, M.steelDark, x, y + 0.46, z, { arc: Math.PI, segT: 20 });
}

// Waving flag: a subdivided plane with a frozen sine ripple, on its staff.
function flag(parent, mat, x, y, z, w, h, dir = 1) {
  const geo = new THREE.PlaneGeometry(w, h, 14, 5);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const px = p.getX(i);
    const t = (px + w / 2) / w;
    p.setZ(i, Math.sin(t * 6.2) * 0.09 * t);
    p.setY(i, p.getY(i) + Math.sin(t * 4.4) * 0.05 * t);
  }
  geo.computeVertexNormals();
  const m = add(parent, geo, mat, x + (dir * w) / 2, y, z, { side: THREE.DoubleSide });
  if (dir < 0) m.rotation.y = Math.PI;
  return m;
}

// Puff cluster — funnel smoke, galley steam. Hard comic FX: low-segment
// faceted balls (flatShading materials, near-opaque, depthWrite on) in
// stepped sizes with a crisp silhouette. Named smoke*/steam* so the
// stills outline pass can include them. Same rng draw count as before.
function puffs(parent, mat, x, y, z, n, r0, drift, rng, kind = 'smoke') {
  for (let i = 0; i < n; i++) {
    const t = i / Math.max(1, n - 1);
    const stepped = Math.round(t * 4) / 4;
    ball(parent, r0 * (0.55 + stepped * 0.95), mat,
      x + drift[0] * t + (rng() - 0.5) * 0.14,
      y + drift[1] * t,
      z + drift[2] * t + (rng() - 0.5) * 0.14,
      { cast: false, receive: false, sy: 0.82, seg: 10, segY: 7,
        name: `${kind}Puff${i}` });
  }
}

// ------------------------------------------------------------- sky and sea

function buildSky(parent, M, rng) {
  const sky = new THREE.Group();
  sky.name = 'sky';
  parent.add(sky);

  // Gradient backdrop with a dawn glow baked into the shader; the visible
  // sun disc and halo rings are separate geometry in front of it.
  const skyMat = new THREE.ShaderMaterial({
    depthWrite: true,
    fog: false,
    uniforms: {
      uSun: { value: new THREE.Vector2(0.579, 0.13) },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      varying vec2 vUv;
      uniform vec2 uSun;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      void main() {
        float h = clamp(vUv.y, 0.0, 1.0);
        vec3 horizon = vec3(1.0, 0.74, 0.32);
        vec3 apricot = vec3(1.0, 0.62, 0.30);
        vec3 haze    = vec3(0.88, 0.68, 0.50);
        vec3 rose    = vec3(0.88, 0.58, 0.52);
        vec3 blue    = vec3(0.16, 0.48, 0.86);
        vec3 deep    = vec3(0.08, 0.30, 0.72);
        vec3 col = mix(horizon, apricot, smoothstep(0.0, 0.14, h));
        col = mix(col, haze, smoothstep(0.12, 0.30, h));
        // Only a faint, narrow rose band — never a pink wash.
        float roseBand = smoothstep(0.18, 0.28, h)
          * (1.0 - smoothstep(0.30, 0.44, h));
        col = mix(col, rose, roseBand * 0.22);
        col = mix(col, blue, smoothstep(0.32, 0.64, h));
        col = mix(col, deep, smoothstep(0.62, 1.0, h));
        vec2 d = (vUv - uSun) * vec2(2.6, 1.0);
        float glow = exp(-dot(d, d) * 9.0);
        col += vec3(1.0, 0.66, 0.28) * glow * 0.60;
        col += vec3(1.0, 0.84, 0.50) * exp(-dot(d, d) * 42.0) * 0.65;
        // Thin dawn strata bands low in the sky, warm-lit from below,
        // shadowed blue (not mauve) between them.
        float strata = sin(h * 90.0 + sin(vUv.x * 14.0) * 1.6) * 0.5 + 0.5;
        col += vec3(1.0, 0.60, 0.30) * strata * smoothstep(0.34, 0.05, h) * 0.06;
        col = mix(col, vec3(0.30, 0.42, 0.72),
          (1.0 - strata) * smoothstep(0.30, 0.08, h) * 0.06);
        // Last stars dissolving into the dawn at the top of frame.
        vec2 cell = floor(vUv * vec2(220.0, 130.0));
        float star = step(0.997, hash(cell)) * smoothstep(0.55, 0.95, h);
        col += vec3(0.9, 0.95, 1.0) * star * 0.35;
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  const backdrop = add(sky, new THREE.PlaneGeometry(190, 53), skyMat, 0, 55.5, -18,
    { cast: false, receive: false, name: 'skyBackdrop' });
  backdrop.renderOrder = -10;

  // Sun disc + halo rings, low over the bow quarter.
  const sunX = 15; const sunY = 35.9;
  const haloMat = plain(0xf6bc7a, { transparent: true, opacity: 0.28, depthWrite: false, emissive: 0xea9c4e, emissiveIntensity: 1.0 });
  const haloMat2 = plain(0xf8d8a4, { transparent: true, opacity: 0.16, depthWrite: false, emissive: 0xeda95e, emissiveIntensity: 0.9 });
  disc(sky, 6.4, haloMat2, sunX, sunY, -17.86, { cast: false, receive: false, renderOrder: -9 });
  disc(sky, 4.3, haloMat, sunX, sunY, -17.8, { cast: false, receive: false, renderOrder: -8 });
  disc(sky, 2.55, plain(0xfff0c4, { emissive: 0xf6bc62, emissiveIntensity: 2.3, roughness: 0.4 }),
    sunX, sunY, -17.72, { cast: false, receive: false, renderOrder: -7, name: 'sunDisc' });
  torus(sky, 3.35, 0.09, haloMat, sunX, sunY, -17.76, { cast: false, receive: false, renderOrder: -8, segT: 56 });

  // Geometry clouds: flattened puff clusters, warm tops, mauve bellies.
  const cloudSpots = [
    [-26, 47, -14.8, 1.5], [-13, 52, -15.1, 1.9], [2, 55, -15.3, 2.2],
    [17, 50, -14.9, 1.6], [29, 45, -14.6, 1.3], [-34, 42, -14.5, 1.1],
    [9, 43.5, -14.2, 0.95], [-5, 45.5, -14.6, 1.05], [36, 53, -15.2, 1.7],
  ];
  cloudSpots.forEach(([cx, cy, cz, cs], ci) => {
    const cloud = new THREE.Group();
    cloud.name = `cloudCluster${ci}`;
    cloud.position.set(cx, cy, cz);
    sky.add(cloud);
    const n = 7 + Math.floor(rng() * 5);
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1);
      const px = (t - 0.5) * 7.5 * cs;
      const py = Math.sin(t * Math.PI) * 0.85 * cs + (rng() - 0.5) * 0.5;
      const r = (0.9 + Math.sin(t * Math.PI) * 0.95 + rng() * 0.35) * cs;
      // Opaque faceted puffs, named cloud* for the outline pass.
      ball(cloud, r, py > 0.35 * cs ? M.cloudLit : M.cloudShade, px, py, (rng() - 0.5) * 0.8,
        { cast: false, receive: false, sx: 1.45, sy: 0.52, sz: 0.45, seg: 11, segY: 8,
          name: `cloudPuff${ci}_${i}` });
    }
  });

  // Distant headlands either side of the horizon, a tiny lighthouse, and a
  // far ship silhouette so the surface never reads as an empty stage.
  const islandAt = (x, z, s, mat) => {
    const g = new THREE.Group();
    g.position.set(x, SEA_Y, z);
    sky.add(g);
    ball(g, 6, mat, 0, -1.6, 0, { cast: false, receive: false, sx: 1.7 * s, sy: 0.52 * s, sz: 0.34 });
    ball(g, 4, mat, 5.2 * s, -1.9, 0.4, { cast: false, receive: false, sx: 1.5 * s, sy: 0.44 * s, sz: 0.32 });
    ball(g, 3, mat, -5.4 * s, -2.1, -0.3, { cast: false, receive: false, sx: 1.4 * s, sy: 0.4 * s, sz: 0.3 });
    return g;
  };
  islandAt(-33, -15.7, 1.15, M.islandFar);
  const headland = islandAt(34, -15.6, 1.0, M.island);
  cyl(headland, 0.34, 0.46, 2.6, M.white, -2.2, 2.2, 0, { cast: false, receive: false, seg: 12 });
  cyl(headland, 0.37, 0.4, 0.55, M.redPaint, -2.2, 2.9, 0, { cast: false, receive: false, seg: 12 });
  ball(headland, 0.3, M.lampWarm, -2.2, 3.75, 0, { cast: false, receive: false, seg: 12, segY: 9 });
  cone(headland, 0.48, 0.55, M.ironBlack, -2.2, 4.2, 0, { cast: false, receive: false, seg: 12 });

  const farShip = new THREE.Group();
  farShip.position.set(-21, SEA_Y, -15.2);
  sky.add(farShip);
  box(farShip, 6.4, 0.85, 0.7, M.silhouette, 0, 0.42, 0, { cast: false, receive: false });
  box(farShip, 1.5, 1.15, 0.62, M.silhouette, -1.5, 1.35, 0, { cast: false, receive: false });
  cyl(farShip, 0.09, 0.12, 2.6, M.silhouette, 1.7, 2.0, 0, { cast: false, receive: false, seg: 8 });
  cyl(farShip, 0.16, 0.2, 1.5, M.silhouette, -2.6, 1.9, 0, { cast: false, receive: false, seg: 10 });
  ball(farShip, 0.14, M.lampWarm, 1.7, 3.35, 0, { cast: false, receive: false, seg: 10, segY: 8 });

  // Gulls: two swept wing struts and a body, frozen mid-glide.
  const gullSpots = [[-9, 42.5, -13], [6.5, 44.5, -14], [12, 41.2, -12.4], [-16, 45, -14.6], [21, 43.4, -13.6]];
  for (const [gx, gy, gz] of gullSpots) {
    const g = new THREE.Group();
    g.position.set(gx, gy, gz);
    g.rotation.y = (rng() - 0.5) * 0.9;
    sky.add(g);
    const gm = plain(0xf4f0e6, { roughness: 0.9, emissive: 0xe6d2ae, emissiveIntensity: 0.15 });
    ball(g, 0.22, gm, 0, 0, 0, { cast: false, receive: false, sx: 1.9, sy: 0.62, sz: 0.7, seg: 12, segY: 9 });
    strut(g, [0, 0.05, 0], [-0.95, 0.42, -0.28], 0.045, gm, { cast: false, receive: false, seg: 6 });
    strut(g, [0, 0.05, 0], [0.95, 0.42, -0.28], 0.045, gm, { cast: false, receive: false, seg: 6 });
    cone(g, 0.07, 0.3, M.yellowPaint, 0.48, -0.02, 0, { rz: -Math.PI / 2, cast: false, receive: false, seg: 8 });
  }
  return sky;
}

function waveHeight(x, z) {
  // Calm dawn swell, flattened in the working water around the hulls so the
  // waterline contact stays clean in sample stills.
  const damp = smooth((Math.hypot(x / 11.5, z / 5.2) - 0.72) / 0.85);
  const swell =
    Math.sin(x * 0.32 + z * 0.55) * 0.085 +
    Math.sin(x * 0.13 - z * 0.34 + 1.7) * 0.11 +
    Math.sin((x + z) * 0.72) * 0.035;
  return swell * (0.16 + damp * 0.84);
}

function buildSea(parent, M, rng) {
  const sea = new THREE.Group();
  sea.name = 'sea';
  parent.add(sea);

  const geo = new THREE.PlaneGeometry(190, 52, 150, 46);
  geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position;
  const colors = new Float32Array(p.count * 3);
  const deep = new THREE.Color(0x0b4696);
  const mid = new THREE.Color(0x0e7ab8);
  const crest = new THREE.Color(0x18c8d8);
  const dawnPath = new THREE.Color(0xf6a83c);
  const coolPatch = new THREE.Color(0x0a3480);
  const tmp = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const z = p.getZ(i) + 8; // mesh sits at z=8: water runs z -18 .. 34
    const h = waveHeight(x, z);
    p.setY(i, h);
    const t = clamp(0.5 + h * 3.4, 0, 1);
    tmp.copy(deep).lerp(mid, t).lerp(crest, Math.pow(t, 3) * 0.75);
    // Large painterly cool patches so the sea is never one flat blue.
    const patch = 0.5 + 0.5 * Math.sin(x * 0.21 + Math.sin(z * 0.3) * 2.2)
      * Math.sin(z * 0.17 - x * 0.06 + 1.3);
    tmp.lerp(coolPatch, patch * 0.22);
    tmp.lerp(crest, Math.max(0, patch - 0.72) * 0.6);
    // Broad hand-painted colour bands rolling toward the horizon:
    // alternating cobalt troughs and bright cyan crests, wobbled by patch.
    const band = 0.5 + 0.5 * Math.sin(z * 0.85 + Math.sin(x * 0.16) * 2.4 + patch * 3.0);
    tmp.lerp(crest, clamp((band - 0.55) / 0.45, 0, 1) * 0.35);
    tmp.lerp(coolPatch, clamp((0.45 - band) / 0.45, 0, 1) * 0.30);
    // Warm gold reflection lane under the sun disc.
    const lane = Math.exp(-Math.pow((x - 15) / 7.5, 2)) * clamp((-z + 4) / 22, 0, 1);
    tmp.lerp(dawnPath, lane * (0.34 + t * 0.40));
    colors[i * 3] = tmp.r; colors[i * 3 + 1] = tmp.g; colors[i * 3 + 2] = tmp.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const seaMat = patterned(0xffffff, 4, { roughness: 0.3, metalness: 0.06, vertexColors: true, warm: 0xfcae3e, cool: 0x0a3d8c });
  add(sea, geo, seaMat, 0, SEA_Y, 8, { cast: false, receive: true, name: 'seaSurface' });

  // Whitecap crescents scattered off the working water.
  const caps = [];
  for (let i = 0; i < 130; i++) {
    const x = (rng() - 0.5) * 95;
    const z = -16 + rng() * 34;
    if (Math.abs(x) < 12 && Math.abs(z) < 5.5) continue;
    caps.push({
      p: [x, SEA_Y + waveHeight(x, z) + 0.05, z],
      s: [0.9 + rng() * 1.9, 1, 0.7 + rng() * 0.8],
      rx: Math.PI / 2, ry: (rng() - 0.5) * 1.1,
    });
  }
  instanced(sea, new THREE.TorusGeometry(0.5, 0.11, 6, 14, Math.PI), M.foamSoft, caps,
    { cast: false, receive: false, name: 'foamWhitecaps' });

  // Sun-glitter strips: thin emissive slats lying on the swell.
  const glitter = [];
  const glitterMat = plain(0xfce4a0, {
    emissive: 0xf6b83e, emissiveIntensity: 1.3, roughness: 0.4,
    transparent: true, opacity: 0.85, depthWrite: false,
  });
  for (let i = 0; i < 90; i++) {
    const inLane = i < 62;
    const x = inLane ? 15 + (rng() - 0.5) * 15 : (rng() - 0.5) * 70;
    const z = -16.5 + rng() * 26;
    if (Math.abs(x) < 10.5 && Math.abs(z) < 4.6) continue;
    glitter.push({
      p: [x, SEA_Y + waveHeight(x, z) + 0.055, z],
      s: [0.7 + rng() * 1.9, 0.035, 0.14 + rng() * 0.18],
      ry: (rng() - 0.5) * 0.35,
    });
  }
  instanced(sea, new THREE.BoxGeometry(1, 1, 1), glitterMat, glitter,
    { cast: false, receive: false, name: 'sunGlitter' });

  // Channel buoys marking the approach, port and starboard.
  const buoyAt = (x, z, mat) => {
    const g = new THREE.Group();
    g.position.set(x, SEA_Y + waveHeight(x, z), z);
    g.rotation.z = (rng() - 0.5) * 0.16;
    sea.add(g);
    lathe(g, [[0.02, -0.25], [0.52, -0.12], [0.58, 0.22], [0.34, 0.62], [0.3, 0.95]], mat, 0, 0, 0);
    torus(g, 0.57, 0.09, M.white, 0, 0.16, 0, { rx: Math.PI / 2 });
    cyl(g, 0.05, 0.05, 0.85, M.steelDark, 0, 1.3, 0, { seg: 8 });
    cone(g, 0.3, 0.55, mat, 0, 1.95, 0, { seg: 12 });
    ball(g, 0.13, M.lampWarm, 0, 1.62, 0, { seg: 10, segY: 8 });
    const foamRing = [];
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      foamRing.push({ p: [Math.cos(a) * 0.78, 0.04, Math.sin(a) * 0.78], s: [0.55, 0.12, 0.4], ry: -a });
    }
    instanced(g, new THREE.SphereGeometry(0.5, 10, 7), M.foam, foamRing, { cast: false, receive: false, name: 'foamBuoyRing' });
  };
  buoyAt(-14.5, -6.5, M.redPaint);
  buoyAt(13.5, 4.5, M.greenPaint);
  return sea;
}

// Foreground framing: the near rail of an unseen neighbouring boat at the
// frame edges (z > 0), so sample stills get real foreground occlusion
// without anything crossing the acting area in the middle.
function buildForeground(parent, M, rng) {
  const fg = new THREE.Group();
  fg.name = 'foregroundRail';
  parent.add(fg);
  for (const side of [-1, 1]) {
    const g = new THREE.Group();
    fg.add(g);
    // Dark gunwale wedge low in the corner.
    box(g, 5.6, 1.5, 1.15, M.silhouette, side * 11.6, SEA_Y + 0.55, 8.2, { ry: side * -0.22 });
    box(g, 5.6, 0.22, 1.3, M.darkWood, side * 11.6, SEA_Y + 1.38, 8.2, { ry: side * -0.22 });
    const posts = [];
    for (let i = 0; i < 3; i++) {
      const x = side * (9.1 + i * 2.35);
      const z = 8.2 - i * 0.52;
      cyl(g, 0.11, 0.14, 3.1, M.silhouette, x, SEA_Y + 2.7, z, { seg: 12 });
      ball(g, 0.17, M.darkWood, x, SEA_Y + 4.32, z, { seg: 12, segY: 9 });
      posts.push([x, SEA_Y + 4.18, z]);
    }
    tubePath(g, posts, 0.09, M.darkWood, { seg: 32 });
    tubePath(g, posts.map(([x, y, z]) => [x, y - 1.05, z]), 0.055, M.silhouette, { seg: 32 });
    // Sagging rope between the inner posts.
    const [ax, ay, az] = posts[0];
    const [bx, by, bz] = posts[1];
    tubePath(g, [[ax, ay - 0.1, az], [(ax + bx) / 2, ay - 0.95, (az + bz) / 2], [bx, by - 0.1, bz]],
      0.05, M.ropeDark, { seg: 28 });
    if (side < 0) {
      // Hanging lantern on the left rail.
      strut(g, [ax, ay, az], [ax + 0.55, ay - 0.85, az + 0.25], 0.03, M.ironBlack, { seg: 6 });
      const lx = ax + 0.55; const ly = ay - 1.2; const lz = az + 0.25;
      cyl(g, 0.3, 0.36, 0.14, M.ironBlack, lx, ly + 0.42, lz, { seg: 14 });
      cyl(g, 0.24, 0.28, 0.62, M.lampWarm, lx, ly, lz, { seg: 14, cast: false });
      cyl(g, 0.34, 0.3, 0.12, M.ironBlack, lx, ly - 0.38, lz, { seg: 14 });
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + 0.4;
        strut(g, [lx + Math.cos(a) * 0.3, ly - 0.36, lz + Math.sin(a) * 0.3],
          [lx + Math.cos(a) * 0.3, ly + 0.4, lz + Math.sin(a) * 0.3], 0.028, M.ironBlack, { seg: 6 });
      }
    } else {
      ropeCoil(g, M, 10.4, SEA_Y + 1.5, 8.35, 0.55, 3);
      barrel(g, M, 12.6, SEA_Y + 1.45, 7.6, M.bluePaint, 0.42, 1.1);
    }
    // Foam where the unseen hull shoulders the water.
    const blobs = [];
    for (let i = 0; i < 12; i++) {
      blobs.push({
        p: [side * (8.6 + rng() * 5.6), SEA_Y + 0.06, 8.9 + (rng() - 0.5) * 0.9],
        s: [0.7 + rng() * 0.9, 0.12, 0.4 + rng() * 0.3],
        ry: (rng() - 0.5) * 0.8,
      });
    }
    instanced(g, new THREE.SphereGeometry(0.5, 10, 7), M.foam, blobs, { cast: false, receive: false, name: 'foamForeground' });
  }
  return fg;
}

// ------------------------------------------------------------- the dawn tug

const TUG = {
  length: 17, beam: 2.78, deckY: TUG_DECK_Y, keelY: 28.85,
  bowStart: 0.6, sternWidth: 0.8, sheerBow: 0.3, sheerStern: 0.15, bulwarkH: 0.62,
  colors: { top: 0x0f7a7c, stripe: 0xfbe3a0, bottom: 0xa83c1c, stripeY: SEA_Y + 0.34 },
};

function tugWindow(parent, M, x, y, z, w, h, ry = 0) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = ry;
  parent.add(g);
  box(g, w + 0.16, h + 0.16, 0.1, M.hullDark, 0, 0, 0);
  box(g, w, h, 0.06, M.windowWarm, 0, 0, 0.045, { cast: false });
  box(g, 0.055, h, 0.05, M.hullDark, 0, 0, 0.085, { cast: false });
  box(g, w, 0.055, 0.05, M.hullDark, 0, 0, 0.085, { cast: false });
  // Dawn glint slashing across the glass.
  box(g, w * 0.32, h * 1.15, 0.02, M.creamBright, -w * 0.2, 0, 0.085,
    { rz: 0.5, cast: false, receive: false });
  return g;
}

function buildWheelhouse(parent, M, rng) {
  const g = new THREE.Group();
  g.name = 'wheelhouse';
  parent.add(g);
  const deck = TUG_DECK_Y;
  // Main cabin block with a stepped lower casing.
  box(g, 5.3, 0.5, 4.15, M.hullDark, -1.55, deck + 0.25, 0);
  box(g, 4.8, 2.55, 3.7, M.cream, -1.55, deck + 1.72, 0);
  // Corner pilasters and a waist trim line so walls never read blank.
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    box(g, 0.24, 2.55, 0.24, M.creamBright, -1.55 + sx * 2.36, deck + 1.72, sz * 1.81);
  }
  box(g, 4.92, 0.14, 3.82, M.roofRed, -1.55, deck + 0.62, 0);
  box(g, 4.92, 0.12, 3.82, M.hullDark, -1.55, deck + 2.86, 0);
  // Wall panel seams between the windows + a seam line under them, both
  // long sides, so the cream walls read as built panels, not blank boxes.
  for (const sz of [-1, 1]) {
    for (const px of [-3.72, -2.45, -1.05, 0.62]) {
      box(g, 0.07, 2.3, 0.05, M.hullDark, px, deck + 1.72, sz * 1.87, { cast: false });
    }
    box(g, 4.8, 0.06, 0.05, M.hullDark, -1.55, deck + 1.3, sz * 1.87, { cast: false });
    box(g, 4.8, 0.06, 0.05, M.roofRed, -1.55, deck + 0.95, sz * 1.87, { cast: false });
  }
  // Roof slab with overhang and edge trim.
  box(g, 5.45, 0.24, 4.3, M.roofRed, -1.55, deck + 3.1, 0);
  box(g, 5.6, 0.1, 4.45, M.darkWood, -1.55, deck + 2.96, 0);
  // Thin rust weep strips hugging the roof edges only.
  for (const sz of [-1, 1]) {
    box(g, 5.5, 0.055, 0.05, M.rustPatch, -1.55, deck + 3.02, sz * 2.16, { cast: false });
  }

  // Windows: three along the camera side, two facing the bow, portholes aft.
  for (const wx of [-3.15, -1.75, -0.35]) tugWindow(g, M, wx, deck + 2.05, 1.87, 0.95, 1.05);
  for (const wz of [-0.92, 0.92]) tugWindow(g, M, 0.87, deck + 2.05, wz, 1.15, 1.05, Math.PI / 2);
  for (const wx of [-3.15, -1.75, -0.35]) tugWindow(g, M, wx, deck + 2.05, -1.87, 0.95, 1.05, Math.PI);
  porthole(g, M, -3.97, deck + 1.95, 0.95, 0.24);
  porthole(g, M, -3.97, deck + 1.95, -0.95, 0.24);
  g.children.slice(-2).forEach((p) => { p.rotation.y = -Math.PI / 2; });

  // Side door (camera side) with its own porthole, handle and threshold.
  const door = new THREE.Group();
  door.position.set(0.42, deck, 1.87);
  g.add(door);
  box(door, 0.98, 2.35, 0.12, M.hullDark, 0, 1.18, 0);
  box(door, 0.82, 2.18, 0.08, M.tealFabric, 0, 1.12, 0.045);
  porthole(door, M, 0, 1.72, 0.1, 0.2);
  ball(door, 0.075, M.brass, 0.3, 1.05, 0.14, { seg: 12, segY: 9 });
  box(door, 1.15, 0.12, 0.42, M.darkWood, 0, 0.06, 0.2);
  // Small vent grille beside the door: real slats, not a painted patch.
  for (let i = 0; i < 5; i++) {
    box(g, 0.62, 0.055, 0.05, M.steelDark, -3.62, deck + 1.05 + i * 0.13, 1.88, { cast: false });
  }

  // Roof furniture: searchlight, horns, radar bar, whip aerials, vent.
  const roofY = deck + 3.22;
  const search = new THREE.Group();
  search.position.set(0.35, roofY, 0.9);
  g.add(search);
  cyl(search, 0.09, 0.13, 0.42, M.steelDark, 0, 0.21, 0, { seg: 12 });
  cyl(search, 0.34, 0.4, 0.55, M.ironBlack, 0.12, 0.62, 0, { rz: Math.PI / 2 - 0.28, seg: 18 });
  disc(search, 0.3, M.lampWarm, 0.42, 0.7, 0, { ry: Math.PI / 2, cast: false });
  torus(search, 0.33, 0.045, M.brass, 0.42, 0.7, 0, { ry: Math.PI / 2, segT: 24 });
  for (const hz of [-0.28, 0.28]) {
    cone(g, 0.17, 0.72, M.brass, 0.15, roofY + 0.42, hz - 0.9, { rz: Math.PI / 2 + 0.16, seg: 14 });
    cyl(g, 0.055, 0.055, 0.34, M.steelDark, -0.28, roofY + 0.3, hz - 0.9, { rz: Math.PI / 2, seg: 8 });
  }
  cyl(g, 0.16, 0.22, 0.5, M.creamBright, -2.3, roofY + 0.25, -0.7, { seg: 14 });
  box(g, 1.7, 0.11, 0.3, M.creamBright, -2.3, roofY + 0.58, -0.7, { ry: 0.5 });
  for (const [ax, az, ah] of [[-3.6, 1.5, 2.3], [-3.6, -1.5, 1.9], [0.55, -1.55, 1.6]]) {
    strut(g, [ax, roofY, az], [ax + 0.14, roofY + ah, az], 0.022, M.ironBlack, { seg: 6 });
    ball(g, 0.05, M.lampRed, ax + 0.14, roofY + ah + 0.04, az, { seg: 10, segY: 8, cast: false });
  }
  lathe(g, [[0.3, 0], [0.3, 0.34], [0.52, 0.52], [0.55, 0.66], [0.2, 0.78], [0.02, 0.8]],
    M.roofRed, -0.9, roofY, -1.25);
  // Life ring and extinguisher on the camera-side wall.
  lifeRing(g, M, -2.45, deck + 1.15, 1.95, { r: 0.44 });
  cyl(g, 0.11, 0.11, 0.52, M.redPaint, 0.95, deck + 0.32, 1.72, { seg: 14 });
  cone(g, 0.05, 0.16, M.ironBlack, 0.95, deck + 0.66, 1.72, { seg: 10 });
  puffs(g, M.steam, -0.9, roofY + 0.95, -1.25, 4, 0.22, [-0.7, 0.9, -0.2], rng, 'steam');
  return g;
}

function buildFunnel(parent, M, rng) {
  const g = new THREE.Group();
  g.name = 'funnel';
  g.position.set(-5.35, TUG_DECK_Y, 0);
  parent.add(g);
  box(g, 1.9, 0.85, 2.5, M.cream, 0, 0.42, 0);
  const stack = cyl(g, 0.78, 0.92, 3.5, M.creamBright, 0, 2.5, 0, { seg: 26 });
  stack.scale.z = 0.74;
  const band = cyl(g, 0.83, 0.86, 0.72, M.roofRed, 0, 3.55, 0, { seg: 26 });
  band.scale.z = 0.74;
  const cap = cyl(g, 0.8, 0.82, 0.5, M.ironBlack, 0, 4.12, 0, { seg: 26 });
  cap.scale.z = 0.74;
  const mouth = disc(g, 0.72, M.ironBlack, 0, 4.38, 0, { rx: -Math.PI / 2, cast: false });
  mouth.scale.y = 0.74;
  for (const fy of [1.35, 2.35]) {
    const ring = torus(g, 0.9 - fy * 0.03, 0.045, M.hullDark, 0, fy, 0, { rx: Math.PI / 2, segT: 32 });
    ring.scale.y = 0.74;
  }
  for (const fy of [0.95, 3.05]) {
    const rustBand = torus(g, 0.92 - fy * 0.03, 0.038, M.rustPatch, 0, fy, 0, { rx: Math.PI / 2, segT: 32 });
    rustBand.scale.y = 0.74;
  }
  // Ladder up the camera side of the casing.
  for (let i = 0; i < 5; i++) {
    box(g, 0.5, 0.05, 0.05, M.steelDark, 0.55, 0.35 + i * 0.34, 1.28, { cast: false });
  }
  strut(g, [0.3, 0.1, 1.28], [0.3, 1.85, 1.28], 0.032, M.steelDark, { seg: 6 });
  strut(g, [0.8, 0.1, 1.28], [0.8, 1.85, 1.28], 0.032, M.steelDark, { seg: 6 });
  puffs(g, M.smoke, 0, 4.75, 0, 8, 0.52, [-3.4, 2.1, -0.7], rng, 'smoke');
  return g;
}

function buildMast(parent, M) {
  const g = new THREE.Group();
  g.name = 'mast';
  parent.add(g);
  const deck = TUG_DECK_Y;
  const mx = 3.35;
  cyl(g, 0.42, 0.55, 0.5, M.hullDark, mx, deck + 0.25, 0, { seg: 18 });
  cyl(g, 0.075, 0.14, 6.4, M.darkWood, mx, deck + 3.6, 0, { seg: 14 });
  cyl(g, 0.05, 0.05, 2.5, M.darkWood, mx, deck + 5.55, 0, { rx: Math.PI / 2, seg: 10 });
  ball(g, 0.13, M.brass, mx, deck + 6.88, 0, { seg: 12, segY: 9 });
  // Cargo boom angled over the galley hatch, with pulley blocks and hook.
  const boomTip = [mx + 2.5, deck + 3.15, -0.55];
  strut(g, [mx, deck + 1.15, 0], boomTip, 0.085, M.darkWood, { seg: 12 });
  strut(g, [mx, deck + 6.15, 0], boomTip, 0.028, M.ironBlack, { seg: 6 });
  strut(g, boomTip, [boomTip[0], deck + 1.55, boomTip[2]], 0.026, M.ropeDark, { seg: 6 });
  box(g, 0.2, 0.34, 0.14, M.ironBlack, boomTip[0], deck + 1.42, boomTip[2]);
  torus(g, 0.16, 0.04, M.steel, boomTip[0], deck + 1.08, boomTip[2], { arc: Math.PI * 1.35, rz: 2.4, segT: 18 });
  // Rigging: forestay to the stem, backstays to the quarters, shrouds to rails.
  const top = [mx, deck + 6.7, 0];
  strut(g, top, [8.15, deck + 0.95, 0], 0.026, M.ironBlack, { seg: 6 });
  strut(g, top, [-7.9, deck + 0.95, 1.55], 0.026, M.ironBlack, { seg: 6 });
  strut(g, top, [-7.9, deck + 0.95, -1.55], 0.026, M.ironBlack, { seg: 6 });
  for (const side of [-1, 1]) {
    strut(g, [mx, deck + 5.55, side * 1.22], [mx - 0.5, deck + 0.8, side * 2.45], 0.024, M.ironBlack, { seg: 6 });
    strut(g, [mx, deck + 5.55, side * 1.22], [mx + 0.7, deck + 0.8, side * 2.4], 0.024, M.ironBlack, { seg: 6 });
    ball(g, 0.11, side > 0 ? M.lampGreen : M.lampRed, mx, deck + 5.42, side * 1.28,
      { seg: 12, segY: 9, cast: false });
  }
  // Masthead lamp in a cage and the house flag.
  cyl(g, 0.17, 0.2, 0.34, M.lampWarm, mx, deck + 6.28, 0.22, { seg: 14, cast: false });
  torus(g, 0.2, 0.028, M.ironBlack, mx, deck + 6.28, 0.22, { rx: Math.PI / 2, segT: 18 });
  const flagMat = patterned(0xd43c2a, 3, { roughness: 0.95, side: THREE.DoubleSide });
  flag(g, flagMat, mx + 0.06, deck + 6.45, 0, 1.35, 0.78, 1);
  return g;
}

function buildAnchorGear(parent, M) {
  const g = new THREE.Group();
  g.name = 'anchorGear';
  parent.add(g);
  const deck = TUG_DECK_Y;
  // Windlass on the foredeck.
  box(g, 1.15, 0.42, 1.5, M.hullDark, 7.05, deck + 0.21, 0);
  const drum = cyl(g, 0.34, 0.34, 1.15, M.ironBlack, 7.05, deck + 0.68, 0, { rx: Math.PI / 2, seg: 18 });
  drum.rotation.x = Math.PI / 2;
  for (const sz of [-0.62, 0.62]) {
    cyl(g, 0.46, 0.46, 0.1, M.steelDark, 7.05, deck + 0.68, sz, { rx: Math.PI / 2, seg: 18 });
  }
  cyl(g, 0.16, 0.2, 0.55, M.brass, 7.05, deck + 1.12, 0, { seg: 12 });
  // Anchor hung on the camera-side bow, chain running up to the hawse.
  const ax = 6.55; const ay = deck - 0.55;
  const az = hullSideZ(TUG, ax, ay) + 0.16;
  const anchor = new THREE.Group();
  anchor.position.set(ax, ay, az);
  anchor.rotation.z = 0.1;
  g.add(anchor);
  cyl(anchor, 0.055, 0.055, 1.25, M.ironBlack, 0, 0, 0, { seg: 10 });
  box(anchor, 0.72, 0.09, 0.09, M.ironBlack, 0, 0.48, 0);
  torus(anchor, 0.17, 0.04, M.ironBlack, 0, 0.72, 0, { segT: 18 });
  for (const s of [-1, 1]) {
    strut(anchor, [0, -0.55, 0], [s * 0.52, -0.18, 0], 0.055, M.ironBlack, { seg: 8 });
    cone(anchor, 0.19, 0.42, M.ironBlack, s * 0.58, -0.05, 0, { rz: s * -0.7, seg: 10 });
  }
  const links = [];
  for (let i = 0; i < 9; i++) {
    const t = i / 8;
    links.push({
      p: [lerp(ax, 7.35, t), lerp(ay + 0.85, deck + 0.55, t) + Math.sin(t * Math.PI) * -0.14,
          lerp(az, 0.55, t)],
      rx: i % 2 ? Math.PI / 2 : 0.2, ry: i % 2 ? 0.2 : Math.PI / 2,
    });
  }
  instanced(g, new THREE.TorusGeometry(0.11, 0.032, 6, 14), M.steelDark, links, { name: 'anchorChain' });
  disc(g, 0.19, M.ironBlack, 7.42, deck + 0.42, 0.62, { rx: -Math.PI / 2.6, cast: false });
  return g;
}

function buildDawnShip(M, rng) {
  const ship = new THREE.Group();
  ship.name = 'dawnShip';
  const deck = TUG_DECK_Y;

  buildHull(ship, TUG, M.tugHull);
  buildDeckPlate(ship, TUG, M.darkWood);
  buildDeckPlanks(ship, TUG, M.deckWood, rng, 0x9a5c22, 0xe09a3c);
  buildBulwark(ship, TUG, M.bulwarkIn, M.darkWood, 0.09);
  buildPlating(ship, TUG, M.hullDark, M.steelDark,
    [SEA_Y + 0.72, SEA_Y + 1.32, SEA_Y + 1.92], [-6.8, -5.1, -3.4, -1.7, 0, 1.7, 3.4, 5.1, 6.8]);
  addHullWeathering(ship, TUG, M, 771203, 36, M.hullDark);
  buildFoamCollar(ship, TUG, M, rng, 6.5);

  // Bulwark stays and scupper slots along the camera side.
  for (let x = -7.6; x <= 7.6; x += 1.52) {
    const hb = halfBreadth(TUG, x);
    box(ship, 0.09, 0.66, 0.3, M.hullDark, x, deck + 0.3, hb - 0.22, { rx: -0.22 });
    box(ship, 0.09, 0.66, 0.3, M.hullDark, x, deck + 0.3, -hb + 0.22, { rx: 0.22 });
    if (Math.abs(x) > 1.2) {
      box(ship, 0.62, 0.14, 0.06, M.ironBlack, x + 0.7, deck + 0.16, hb + 0.02, { cast: false });
    }
  }
  // Portholes along both hull sides, warm from the lit cabins below.
  for (const side of [-1, 1]) {
    for (const px of [-6.1, -4.3, -2.5, -0.7, 1.1, 2.9, 4.7]) {
      const py = deck - 0.78;
      const p = porthole(ship, M, px, py, side * (hullSideZ(TUG, px, py) + 0.03), 0.21, px !== 2.9);
      if (side < 0) p.rotation.y = Math.PI;
    }
  }
  // Plain name boards: bow quarter (angled to the hull) and across the stern.
  const board = new THREE.Group();
  board.position.set(6.15, deck - 0.28, hullSideZ(TUG, 6.15, deck - 0.28) + 0.07);
  board.rotation.y = -0.34;
  ship.add(board);
  box(board, 2.15, 0.52, 0.07, M.creamBright, 0, 0, 0);
  box(board, 1.95, 0.36, 0.05, M.hullDark, 0, 0, 0.045);
  box(ship, 0.08, 0.55, 2.5, M.creamBright, -8.56, deck - 0.3, 0);
  box(ship, 0.06, 0.4, 2.3, M.hullDark, -8.62, deck - 0.3, 0);

  // Tire fenders hanging on the camera side.
  for (const fx of [-5.9, -2.2, 1.6, 5.2]) {
    const fy = SEA_Y + 0.85;
    const fz = hullSideZ(TUG, fx, fy) + 0.24;
    torus(ship, 0.42, 0.17, M.tire, fx, fy, fz, { segT: 26 });
    strut(ship, [fx, fy + 0.45, fz - 0.05],
      [fx, sheerY(TUG, fx) + TUG.bulwarkH, halfBreadth(TUG, fx) - 0.05], 0.035, M.ropeDark, { seg: 6 });
  }

  buildWheelhouse(ship, M, rng);
  buildFunnel(ship, M, rng);
  buildMast(ship, M);
  buildAnchorGear(ship, M);

  // Galley hatch beside Harrison's deck spot: raised coaming, sloped lid,
  // glowing skylight, steam vent — the cook's workplace reads at a glance.
  const hatch = new THREE.Group();
  hatch.name = 'galleyHatch';
  hatch.position.set(4.55, deck, -1.18);
  ship.add(hatch);
  box(hatch, 1.85, 0.78, 1.35, M.cream, 0, 0.39, 0);
  box(hatch, 2.0, 0.14, 1.5, M.roofRed, 0, 0.86, 0, { rz: -0.07 });
  box(hatch, 0.95, 0.07, 0.8, M.windowWarm, -0.28, 0.95, 0, { rz: -0.07, cast: false });
  box(hatch, 0.05, 0.09, 0.8, M.hullDark, -0.28, 0.97, 0, { cast: false });
  for (const hx of [-0.75, 0.75]) {
    torus(hatch, 0.13, 0.032, M.steelDark, hx, 0.62, 0.7, { segT: 16 });
  }
  tubePath(hatch, [[0.68, 0.8, -0.4], [0.68, 1.55, -0.4], [0.92, 1.78, -0.4]], 0.11, M.steel, { seg: 20 });
  lathe(hatch, [[0.24, 0], [0.26, 0.1], [0.1, 0.24], [0.02, 0.26]], M.roofRed, 0.98, 1.72, -0.4);
  puffs(hatch, M.steam, 1.05, 2.1, -0.4, 6, 0.3, [-1.15, 1.25, 0.25], rng, 'steam');
  // Sacks and a bucket waiting by the hatch.
  slab(ship, 0.95, 0.55, 0.7, patterned(0xcdb98f, 3, { roughness: 1 }), 4.3, deck + 0.3, 1.62, { ry: 0.4 });
  slab(ship, 0.85, 0.5, 0.65, patterned(0xbda87f, 3, { roughness: 1 }), 4.42, deck + 0.82, 1.58, { ry: -0.25 });
  bucket(ship, M, 5.45, deck + 0.08, -1.75, M.steel);

  // Deck dressing: crates, barrels, rope, bollards, towing gear aft.
  crate(ship, M, 6.75, deck + 0.08, -1.35, 0.92, 0.18);
  crate(ship, M, 6.6, deck + 1.0, -1.42, 0.72, -0.12);
  crate(ship, M, -7.15, deck + 0.08, 1.25, 1.0, -0.1);
  crate(ship, M, -7.3, deck + 0.08, -1.3, 0.88, 0.22);
  barrel(ship, M, -6.35, deck + 0.08, 1.62, M.bluePaint);
  barrel(ship, M, -6.3, deck + 0.08, -1.66, M.roofRed);
  barrel(ship, M, 2.15, deck + 0.08, -1.95, M.greenPaint, 0.3, 0.82);
  ropeCoil(ship, M, 6.15, deck + 0.08, 1.55, 0.46, 3);
  ropeCoil(ship, M, -6.9, deck + 0.08, 0.1, 0.55, 4);
  ropeCoil(ship, M, 1.55, deck + 0.08, 2.05, 0.36, 2);
  bollard(ship, M, 7.6, deck + 0.08, 1.05);
  bollard(ship, M, 7.6, deck + 0.08, -1.05);
  bollard(ship, M, -7.85, deck + 0.08, 1.35);
  bollard(ship, M, -7.85, deck + 0.08, -1.35);
  // Towing hook and H-bitt on the aft deck.
  cyl(ship, 0.14, 0.18, 0.85, M.ironBlack, -6.55, deck + 0.5, 0, { seg: 14 });
  torus(ship, 0.3, 0.075, M.steelDark, -6.55, deck + 1.05, 0, { arc: Math.PI * 1.3, rz: 2.2, segT: 20 });
  tubePath(ship, [[-6.55, deck + 0.95, 0], [-7.5, deck + 0.55, 0.5], [-8.3, deck + 0.35, 0.9]],
    0.07, M.ropeDark, { seg: 28 });
  // Aft hatch and a deck lamp post.
  box(ship, 1.5, 0.42, 1.25, M.hullDark, -4.35, deck + 0.29, 1.55);
  box(ship, 1.62, 0.1, 1.37, M.darkWood, -4.35, deck + 0.55, 1.55);
  cyl(ship, 0.05, 0.07, 2.1, M.ironBlack, -7.7, deck + 1.05, 0, { seg: 10 });
  ball(ship, 0.17, M.lampWarm, -7.7, deck + 2.25, 0, { seg: 14, segY: 10, cast: false });
  cone(ship, 0.3, 0.26, M.ironBlack, -7.7, deck + 2.5, 0, { seg: 14 });
  const ensignMat = patterned(0x1a6aa8, 3, { roughness: 0.95, side: THREE.DoubleSide });
  strut(ship, [-8.35, deck + 0.55, 0], [-8.95, deck + 2.6, 0], 0.045, M.darkWood, { seg: 8 });
  flag(ship, ensignMat, -8.95, deck + 2.35, 0, 1.15, 0.68, -1);

  // Rail runs fore and aft on both sides; the middle stays open where the
  // crew work and the camera looks in.
  for (const side of [-1, 1]) {
    buildRailRun(ship, TUG, 4.9, 7.9, side, M.steelDark);
    buildRailRun(ship, TUG, -8.1, -4.9, side, M.steelDark);
  }
  return ship;
}

// ----------------------------------------------------------- the rescue boat

const RESCUE = {
  length: 9, beam: 1.68, deckY: RESCUE_DECK_Y, keelY: 29.62,
  bowStart: 0.56, sternWidth: 0.86, sheerBow: 0.22, sheerStern: 0.08, bulwarkH: 0.36,
  colors: { top: 0xfff3d0, stripe: 0xf2541a, bottom: 0x0e5a7c, stripeY: SEA_Y + 0.42 },
};

function foldedBag(parent, M, x, y, z, ry) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = ry;
  parent.add(g);
  slab(g, 1.85, 0.34, 0.78, M.bagFabric, 0, 0.17, 0);
  // Zipper line and carry handles — clearly a folded, empty bag.
  box(g, 1.55, 0.045, 0.07, M.steelDark, 0, 0.35, 0, { cast: false });
  for (const hx of [-0.55, 0.55]) {
    torus(g, 0.16, 0.035, M.ironBlack, hx, 0.38, 0, { arc: Math.PI, segT: 16 });
    box(g, 0.07, 0.05, 0.84, M.orangeFabric, hx, 0.2, 0, { cast: false });
  }
  box(g, 0.3, 0.02, 0.2, M.white, 0.72, 0.36, 0.22, { ry: 0.3, cast: false });
  return g;
}

function buildRescueBoat(M, rng) {
  const boat = new THREE.Group();
  boat.name = 'rescueBoat';
  const deck = RESCUE_DECK_Y;

  buildHull(boat, RESCUE, M.rescueHull);
  buildDeckPlate(boat, RESCUE, M.steelDark);
  buildDeckPlanks(boat, RESCUE, M.deckWood, rng, 0xb07a34, 0xf0b45c);
  buildBulwark(boat, RESCUE, M.rescueBulwark, M.orange, 0.11);
  buildPlating(boat, RESCUE, M.orange, M.steelDark,
    [SEA_Y + 0.78, SEA_Y + 1.18], [-3.2, -1.6, 0, 1.6, 3.2]);
  addHullWeathering(boat, RESCUE, M, 445102, 14, M.orange);
  buildFoamCollar(boat, RESCUE, M, rng, 3.2);

  // Plain name boards on the bow quarters.
  for (const side of [-1, 1]) {
    const b = new THREE.Group();
    b.position.set(3.05, deck - 0.22, side * (hullSideZ(RESCUE, 3.05, deck - 0.22) + 0.06));
    b.rotation.y = side > 0 ? -0.42 : Math.PI + 0.42;
    boat.add(b);
    box(b, 1.5, 0.4, 0.06, M.orange, 0, 0, 0);
    box(b, 1.32, 0.26, 0.045, M.white, 0, 0, 0.04);
  }
  // Rubbing strake fenders, white capsules hung along the camera side.
  for (const fx of [-2.9, -0.6, 1.8]) {
    const fz = hullSideZ(RESCUE, fx, SEA_Y + 0.8) + 0.2;
    add(boat, new THREE.CapsuleGeometry(0.17, 0.5, 6, 12), M.white, fx, SEA_Y + 0.82, fz);
    strut(boat, [fx, SEA_Y + 1.25, fz - 0.04],
      [fx, sheerY(RESCUE, fx) + RESCUE.bulwarkH, halfBreadth(RESCUE, fx) - 0.04],
      0.03, M.ropeDark, { seg: 6 });
  }

  // --- Helm console: sloped dash, wheel, gauges, windshield, throttle.
  const helm = new THREE.Group();
  helm.name = 'helm';
  helm.position.set(-0.7, deck, 0);
  boat.add(helm);
  box(helm, 0.95, 1.18, 1.5, M.white, 0, 0.59, 0);
  box(helm, 1.05, 0.16, 1.62, M.orange, 0, 0.1, 0);
  // Panel seams + warm trim so the white console is not a blank block.
  for (const sz of [-1, 1]) {
    box(helm, 0.06, 0.95, 0.05, M.orange, -0.28, 0.62, sz * 0.76, { cast: false });
    box(helm, 0.06, 0.95, 0.05, M.tealFabric, 0.3, 0.62, sz * 0.76, { cast: false });
    box(helm, 0.9, 0.06, 0.05, M.orange, 0, 0.92, sz * 0.76, { cast: false });
  }
  const dash = box(helm, 0.72, 0.14, 1.42, M.steelDark, -0.08, 1.28, 0, { rz: 0.42 });
  dash.name = 'dash';
  for (const [gz, gr, gm] of [[-0.42, 0.13, M.windowCool], [0, 0.16, M.lampWarm], [0.42, 0.13, M.windowCool]]) {
    const gauge = cyl(helm, gr, gr, 0.06, M.ironBlack, -0.28, 1.38, gz, { seg: 18 });
    gauge.rotation.z = Math.PI / 2 - 0.42;
    disc(helm, gr * 0.8, gm, -0.325, 1.4, gz, { ry: -Math.PI / 2, cast: false });
  }
  // Wheel on a raked column, spokes and hub.
  const wheel = new THREE.Group();
  wheel.position.set(-0.62, 1.32, 0);
  wheel.rotation.z = 0.42;
  helm.add(wheel);
  torus(wheel, 0.42, 0.05, M.ironBlack, 0, 0, 0, { ry: Math.PI / 2, segT: 32 });
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.5;
    strut(wheel, [0, 0, 0], [0, Math.cos(a) * 0.4, Math.sin(a) * 0.4], 0.032, M.steelDark, { seg: 8 });
  }
  ball(wheel, 0.11, M.orange, 0, 0, 0, { seg: 14, segY: 10 });
  strut(helm, [-0.3, 0.95, 0], [-0.6, 1.3, 0], 0.06, M.steelDark, { seg: 10 });
  // Windshield in a tube frame, raked back over the dash.
  const shield = box(helm, 0.045, 0.95, 1.55, M.glass, 0.34, 1.78, 0,
    { rz: 0.34, cast: false, renderOrder: 3 });
  shield.name = 'windshield';
  for (const sz of [-0.78, 0.78]) {
    strut(helm, [0.52, 1.32, sz], [0.18, 2.24, sz], 0.04, M.steelDark, { seg: 8 });
  }
  strut(helm, [0.18, 2.24, -0.78], [0.18, 2.24, 0.78], 0.04, M.steelDark, { seg: 8 });
  strut(helm, [0.52, 1.32, -0.78], [0.52, 1.32, 0.78], 0.04, M.steelDark, { seg: 8 });
  // Throttle lever, radio box with handset, compass binnacle.
  box(helm, 0.34, 0.42, 0.2, M.ironBlack, -0.25, 1.05, 0.86);
  strut(helm, [-0.25, 1.24, 0.86], [-0.42, 1.62, 0.86], 0.035, M.steel, { seg: 8 });
  ball(helm, 0.075, M.redPaint, -0.44, 1.66, 0.86, { seg: 12, segY: 9 });
  box(helm, 0.5, 0.34, 0.62, M.steelDark, 0.18, 1.02, -0.95);
  box(helm, 0.34, 0.16, 0.06, M.lampGreen, 0.18, 1.08, -1.27, { cast: false });
  tubePath(helm, [[0.05, 0.95, -1.24], [-0.25, 0.7, -1.3], [-0.45, 0.95, -1.2]], 0.028, M.ironBlack, { seg: 20 });
  cyl(helm, 0.13, 0.16, 0.3, M.brass, 0.32, 1.42, 0, { seg: 14 });
  ball(helm, 0.13, M.glass, 0.32, 1.6, 0, { seg: 14, segY: 10, cast: false, renderOrder: 3 });

  // Slim T-top over the helm: four legs and a fabric-look roof panel.
  for (const [lx, lz] of [[-1.35, -0.95], [-1.35, 0.95], [0.05, -0.95], [0.05, 0.95]]) {
    strut(boat, [lx, deck + 0.1, lz], [lx - 0.08, deck + 2.95, lz * 0.92], 0.05, M.steel, { seg: 10 });
  }
  box(boat, 1.95, 0.1, 2.25, M.orangeFabric, -0.72, deck + 3.0, 0);
  box(boat, 2.05, 0.07, 2.35, M.white, -0.72, deck + 2.93, 0);
  cyl(boat, 0.2, 0.24, 0.34, M.ironBlack, 0.05, deck + 3.22, 0, { rz: Math.PI / 2 - 0.2, seg: 16 });
  disc(boat, 0.17, M.lampWarm, 0.24, deck + 3.26, 0, { ry: Math.PI / 2, cast: false });
  strut(boat, [-1.5, deck + 3.05, -0.8], [-1.72, deck + 4.6, -0.85], 0.02, M.ironBlack, { seg: 6 });
  ball(boat, 0.055, M.lampRed, -1.72, deck + 4.64, -0.85, { seg: 10, segY: 8, cast: false });
  for (const side of [-1, 1]) {
    ball(boat, 0.1, side > 0 ? M.lampGreen : M.lampRed, -0.15, deck + 2.82, side * 1.12,
      { seg: 12, segY: 9, cast: false });
  }

  // --- Recovery stretcher on the foredeck, straps ready, blanket folded.
  const stretcher = new THREE.Group();
  stretcher.name = 'stretcher';
  stretcher.position.set(2.15, deck + 0.08, -0.68);
  stretcher.rotation.y = 0.05;
  boat.add(stretcher);
  slab(stretcher, 2.75, 0.17, 0.82, M.orangeFabric, 0, 0.52, 0);
  slab(stretcher, 0.62, 0.2, 0.56, M.white, -1.02, 0.66, 0);
  slab(stretcher, 0.85, 0.24, 0.72, M.blanket, 0.85, 0.68, 0);
  for (const sz of [-0.44, 0.44]) {
    strut(stretcher, [-1.5, 0.5, sz], [1.5, 0.5, sz], 0.045, M.steel, { seg: 10 });
  }
  for (const lx of [-0.95, 0.95]) {
    strut(stretcher, [lx - 0.3, 0.02, -0.38], [lx + 0.3, 0.48, -0.38], 0.04, M.steelDark, { seg: 8 });
    strut(stretcher, [lx + 0.3, 0.02, -0.38], [lx - 0.3, 0.48, -0.38], 0.04, M.steelDark, { seg: 8 });
    strut(stretcher, [lx - 0.3, 0.02, 0.38], [lx + 0.3, 0.48, 0.38], 0.04, M.steelDark, { seg: 8 });
    strut(stretcher, [lx + 0.3, 0.02, 0.38], [lx - 0.3, 0.48, 0.38], 0.04, M.steelDark, { seg: 8 });
  }
  for (const sx of [-0.55, 0.25]) {
    box(stretcher, 0.12, 0.05, 0.92, M.ironBlack, sx, 0.64, 0, { cast: false });
    box(stretcher, 0.16, 0.07, 0.2, M.steel, sx, 0.66, 0.3, { cast: false });
  }

  // --- Folded body bags stacked aft, bench, and recovery kit.
  foldedBag(boat, M, -3.05, deck + 0.08, -0.72, 0.06);
  foldedBag(boat, M, -3.0, deck + 0.44, -0.7, -0.09);
  foldedBag(boat, M, -3.12, deck + 0.8, -0.74, 0.16);
  const bench = new THREE.Group();
  bench.position.set(-3.05, deck + 0.08, 0.78);
  boat.add(bench);
  box(bench, 1.9, 0.55, 0.78, M.white, 0, 0.28, 0);
  slab(bench, 1.95, 0.24, 0.82, M.tealFabric, 0, 0.66, 0);
  box(bench, 1.7, 0.06, 0.05, M.orange, 0, 0.34, 0.4, { cast: false });
  // Life jackets folded on the bench, first-aid box, oxygen bottle.
  for (let i = 0; i < 2; i++) {
    const jx = -0.45 + i * 0.85;
    slab(bench, 0.68, 0.3, 0.55, M.orangeFabric, jx, 0.92, 0, { ry: (i ? -1 : 1) * 0.14 });
    box(bench, 0.08, 0.06, 0.58, M.ironBlack, jx, 1.02, 0, { cast: false });
  }
  const aid = new THREE.Group();
  aid.position.set(0.95, deck + 0.08, 1.02);
  aid.rotation.y = -0.2;
  boat.add(aid);
  box(aid, 0.72, 0.5, 0.42, M.white, 0, 0.25, 0);
  box(aid, 0.34, 0.11, 0.04, M.redPaint, 0, 0.27, 0.22, { cast: false });
  box(aid, 0.11, 0.34, 0.04, M.redPaint, 0, 0.27, 0.22, { cast: false });
  torus(aid, 0.17, 0.03, M.steelDark, 0, 0.54, 0, { arc: Math.PI, segT: 16 });
  const oxy = new THREE.Group();
  oxy.position.set(0.35, deck + 0.08, -1.08);
  boat.add(oxy);
  cyl(oxy, 0.17, 0.17, 0.95, M.greenPaint, 0, 0.48, 0, { seg: 16 });
  ball(oxy, 0.17, M.greenPaint, 0, 0.96, 0, { sy: 0.7, seg: 16, segY: 10 });
  cyl(oxy, 0.05, 0.05, 0.18, M.brass, 0, 1.14, 0, { seg: 10 });
  torus(oxy, 0.11, 0.028, M.steelDark, 0, 1.26, 0, { rx: Math.PI / 2, segT: 16 });
  box(boat, 0.85, 0.55, 0.6, M.bluePaint, 1.15, deck + 0.36, 1.0, { ry: 0.12 });
  box(boat, 0.9, 0.12, 0.65, M.white, 1.15, deck + 0.69, 1.0, { ry: 0.12 });
  ropeCoil(boat, M, 3.55, deck + 0.08, 0.55, 0.38, 3);
  bucket(boat, M, -1.95, deck + 0.08, 1.05, M.orange);
  lifeRing(boat, M, -1.62, deck + 1.7, 1.0, { r: 0.4 });
  cyl(boat, 0.1, 0.1, 0.46, M.redPaint, -0.05, deck + 0.31, -1.15, { seg: 14 });
  cone(boat, 0.045, 0.14, M.ironBlack, -0.05, deck + 0.61, -1.15, { seg: 10 });
  // Boat hook laid along the far gunwale.
  strut(boat, [-2.6, deck + 0.52, -1.42], [1.9, deck + 0.52, -1.42], 0.035, M.darkWood, { seg: 8 });
  torus(boat, 0.14, 0.03, M.brass, 2.02, deck + 0.52, -1.42, { arc: Math.PI * 1.2, ry: Math.PI / 2, segT: 14 });

  // --- Outboard motor on the transom.
  const motor = new THREE.Group();
  motor.name = 'outboard';
  motor.position.set(-4.62, deck + 0.42, 0);
  boat.add(motor);
  box(motor, 0.34, 0.7, 0.62, M.steelDark, 0.12, -0.1, 0);
  slab(motor, 0.95, 1.05, 0.72, M.ironBlack, -0.22, 0.42, 0);
  slab(motor, 0.8, 0.34, 0.76, M.orange, -0.22, 0.78, 0);
  box(motor, 0.5, 0.1, 0.78, M.steelDark, -0.22, 0.12, 0, { cast: false });
  strut(motor, [0.18, 0.32, 0.2], [0.95, 0.48, 0.34], 0.045, M.ironBlack, { seg: 8 });
  ball(motor, 0.07, M.ironBlack, 0.98, 0.49, 0.35, { seg: 10, segY: 8 });
  box(motor, 0.16, 1.55, 0.3, M.steelDark, -0.28, -0.85, 0);
  box(motor, 0.85, 0.09, 0.42, M.steelDark, -0.35, -1.32, 0);
  const prop = new THREE.Group();
  prop.position.set(-0.52, -1.58, 0);
  motor.add(prop);
  ball(prop, 0.11, M.brass, 0, 0, 0, { sx: 1.6, seg: 12, segY: 9 });
  for (let i = 0; i < 3; i++) {
    const blade = box(prop, 0.04, 0.52, 0.2, M.brass, 0, 0.3, 0, { ry: 0.6 });
    const holder = new THREE.Group();
    holder.rotation.x = (i / 3) * Math.PI * 2;
    prop.add(holder);
    holder.add(blade);
  }
  box(motor, 0.55, 0.5, 0.08, M.steelDark, -0.42, -1.72, 0, { rz: 0.35 });

  // Bow rail: posts and a top tube sweeping to the stem.
  const railPts = [];
  for (const side of [-1, 1]) {
    const pts = [];
    for (const rx of [1.7, 2.7, 3.6, 4.25]) {
      const z = side * (halfBreadth(RESCUE, rx) - 0.06);
      const baseY = sheerY(RESCUE, rx) + RESCUE.bulwarkH;
      cyl(boat, 0.04, 0.05, 0.58, M.steel, rx, baseY + 0.29, z, { seg: 10 });
      pts.push([rx, baseY + 0.58, z]);
    }
    tubePath(boat, pts, 0.038, M.steel, { seg: 36 });
    if (side > 0) railPts.push(pts[pts.length - 1]);
    else railPts.unshift(pts[pts.length - 1]);
  }
  tubePath(boat, [railPts[0], [4.48, sheerY(RESCUE, 4.4) + RESCUE.bulwarkH + 0.58, 0], railPts[1]],
    0.038, M.steel, { seg: 24 });
  bollard(boat, M, 4.05, deck + 0.16, 0);
  bollard(boat, M, -4.05, deck + 0.1, 1.05);
  bollard(boat, M, -4.05, deck + 0.1, -1.05);
  // Small anchor in a bow roller.
  strut(boat, [4.35, deck + 0.42, 0], [4.72, deck + 0.18, 0], 0.045, M.ironBlack, { seg: 8 });
  cone(boat, 0.16, 0.38, M.ironBlack, 4.78, deck + 0.1, 0.16, { rz: 2.2, seg: 10 });
  cone(boat, 0.16, 0.38, M.ironBlack, 4.78, deck + 0.1, -0.16, { rz: 2.2, seg: 10 });

  // --- Marker buoy and the depth line running down from the boat.
  // The line leaves the near gunwale, the buoy floats off the bow quarter,
  // and the weighted line drops straight into the water column with
  // alternating marker tags so depth reads in any framing.
  const lineTop = [3.45, deck + 0.52, 1.02];
  const buoyPos = [4.35, SEA_Y + 0.12, 2.35];
  const buoy = new THREE.Group();
  buoy.name = 'markerBuoy';
  buoy.position.set(buoyPos[0], buoyPos[1], buoyPos[2]);
  buoy.rotation.z = 0.1;
  boat.add(buoy);
  lathe(buoy, [[0.02, -0.3], [0.46, -0.16], [0.52, 0.18], [0.3, 0.55], [0.26, 0.85]], M.orange, 0, 0, 0);
  torus(buoy, 0.51, 0.085, M.white, 0, 0.14, 0, { rx: Math.PI / 2 });
  cyl(buoy, 0.045, 0.045, 0.7, M.steelDark, 0, 1.15, 0, { seg: 8 });
  ball(buoy, 0.14, M.lampWarm, 0, 1.58, 0, { seg: 12, segY: 9, cast: false });
  cone(buoy, 0.26, 0.42, M.orange, 0, 1.92, 0, { seg: 12 });
  const buoyFoam = [];
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    buoyFoam.push({ p: [Math.cos(a) * 0.72, -0.02, Math.sin(a) * 0.72], s: [0.55, 0.13, 0.4], ry: -a });
  }
  instanced(buoy, new THREE.SphereGeometry(0.5, 10, 7), M.foam, buoyFoam, { cast: false, receive: false, name: 'foamMarkerBuoy' });
  // Safety line boat -> buoy (gentle sag), then the depth line itself.
  tubePath(boat, [lineTop, [3.95, SEA_Y + 0.55, 1.85], [buoyPos[0] - 0.15, SEA_Y + 0.72, buoyPos[2] - 0.2]],
    0.032, M.rope, { seg: 28 });
  const dropX = 3.45; const dropZ = 1.38;
  strut(boat, lineTop, [dropX, deck + 0.52, dropZ], 0.04, M.steelDark, { seg: 8 });
  ball(boat, 0.09, M.brass, dropX, deck + 0.52, dropZ, { seg: 12, segY: 9 });
  const lineBottomY = 21.6;
  strut(boat, [dropX, deck + 0.52, dropZ], [dropX, lineBottomY, dropZ], 0.034,
    patterned(0xe7dcc0, 3, { roughness: 0.9 }), { seg: 8, name: 'depthLine' });
  for (let y = SEA_Y - 0.7, i = 0; y > lineBottomY + 0.5; y -= 1.45, i++) {
    box(boat, 0.34, 0.2, 0.05, i % 2 ? M.white : M.orange, dropX + 0.2, y, dropZ, { cast: false });
    ball(boat, 0.055, M.ironBlack, dropX, y, dropZ, { seg: 10, segY: 8, cast: false });
  }
  cone(boat, 0.2, 0.55, M.steelDark, dropX, lineBottomY - 0.2, dropZ, { rx: Math.PI, seg: 14 });
  torus(boat, 0.17, 0.04, M.steel, dropX, lineBottomY + 0.22, dropZ, { segT: 18 });

  return boat;
}

// ------------------------------------------------------------------- export

export function buildSurface() {
  const rng = mulberry32(19071203);
  const M = makePalette();

  const group = new THREE.Group();
  group.name = 'surface';

  buildSky(group, M, rng);
  buildSea(group, M, rng);

  const dawnShip = buildDawnShip(M, rng);
  const rescueBoat = buildRescueBoat(M, rng);
  // Both boats share the same water at x=0; the tug is the default state,
  // the rescue boat is toggled in for its beats.
  dawnShip.visible = true;
  rescueBoat.visible = false;
  group.add(dawnShip);
  group.add(rescueBoat);

  buildForeground(group, M, rng);

  const anchors = {
    deckY: TUG_DECK_Y,
    harrisonDeck: [5.55, TUG_DECK_Y, 0.5],
    captainDeck: [-1.95, RESCUE_DECK_Y, 0],
    diverGunwale: [2.6, 31.92, 1.48],
    rescueDeckY: RESCUE_DECK_Y,
    boatCenter: [0, RESCUE_DECK_Y, 0],
  };

  return { group, dawnShip, rescueBoat, anchors };
}
