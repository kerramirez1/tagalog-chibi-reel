// Harrison full assembly timeline (67.16s, 1080x1920, frame-pure).
//
// USER RULE (2026-12-23, applies throughout): never place/show a character
// outside or on the vehicle hull as if visible from outside. Exterior wide
// shots show hull/wreck only. Harrison appears only in interior / deliberate
// cutaway framings (hull-plate cutaway frame around the air-pocket set).
// The 12-crew count happens on the OPEN dawn deck (flashback framing), not
// standing on the wreck underwater. Divers swim in open water with a clear
// gap from the hull, or are inside corridor/interior shots. Sinking and
// depth-ruler exteriors carry no characters (porthole glow only).
//
// Deterministic: window.__setTime(t) poses everything from t alone.
// No canvas art: WebGL surface + DOM caption/fade only.
import * as THREE from 'three';
import { createCharacter } from '../round-windows-cast/src/index.mjs';
import { createSodaBottle, createDiverKit, createCrate } from '../rw-integration/props.mjs';
import { buildSurface } from '../world/ship.mjs';
import { buildInterior } from '../world/interior.mjs';
import { buildSeabed } from '../world/seabed.mjs';
import {
  std, box, ball, cyl, makeReadout, makeFlipTile, makeDayTiles, makeCoveredForm,
  makeFoldedBag, makeBlanket, makeLadle, makePotLid, makeSoupPot, makeNewspaper,
  makeBeam, makeBubbles, makeBreathFog, makeIcePatch, makeSlate, makeRegulator,
  makeSearchlight, makeUnitTile,
} from './props.mjs';

let CAPTIONS = [];
try {
  const mod = await import('../assembly-data/captions.mjs');
  if (Array.isArray(mod.CAPTIONS)) CAPTIONS = mod.CAPTIONS;
} catch { CAPTIONS = []; }

const W = 1080, H = 1920, DUR = 67.16;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;
const smooth = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
const seg = (t, a, b) => smooth((t - a) / (b - a)); // eased 0..1 across a..b
const pulse = (t, a, b, c, d) => seg(t, a, b) * (1 - seg(t, c, d));

// Perf A/B switches (query params; defaults = production look, measured
// 2026-12-23: aa=0 saves ~20% raster but steps diagonal rigging edges, so
// AA stays ON for the GitHub 20-chunk render; shadow=1024 is pixel-equal
// to 2048 at this ortho span, so 1024 is the default; grainSin=0 weakens
// the grain, do not use). E.g. /assembly/index.html?aa=0&shadow=512
const PERF = new URLSearchParams(location.search);
const perfNum = (k, d) => (PERF.has(k) ? Number(PERF.get(k)) : d);

const renderer = new THREE.WebGLRenderer({
  antialias: perfNum('aa', 1) !== 0,
  stencil: false,
  alpha: false,
  powerPreference: 'high-performance',
});
renderer.setSize(W, H);
const SHADOW_SIZE = perfNum('shadow', 1024);
renderer.shadowMap.enabled = SHADOW_SIZE > 0;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 1.15;
document.getElementById('stage').append(renderer.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x14303e);
const camera = new THREE.PerspectiveCamera(52, W / H, 0.1, 260);

const hemi = new THREE.HemisphereLight(0xfff4e0, 0x35506a, 1.4);
const sun = new THREE.DirectionalLight(0xffe3b3, 2.4);
sun.castShadow = SHADOW_SIZE > 0;
sun.shadow.mapSize.set(Math.max(SHADOW_SIZE, 1), Math.max(SHADOW_SIZE, 1));
Object.assign(sun.shadow.camera, { left: -18, right: 18, top: 20, bottom: -8, near: 1, far: 110 });
const faceFill = new THREE.PointLight(0xdff2ff, 14, 16, 1.6); // faces readable in gloom
scene.add(hemi, sun, sun.target, faceFill);

// ---------------------------------------------------------------- worlds
const surface = buildSurface();
const interior = buildInterior();
const seabed = buildSeabed();
scene.add(surface.group, interior.group, seabed.group);
const skySea = surface.group.children.filter((c) => ['sky', 'sea', 'foregroundRail'].includes(c.name));
const seabedParts = {};
for (const c of seabed.group.children) seabedParts[c.name] = c;
function setSeabedFloor(on) {
  for (const n of ['wreck', 'seabed-floor', 'panel-and-anchor'])
    if (seabedParts[n]) seabedParts[n].visible = on;
}

// Pivots so ship/bathroom/pocket can roll around their own centres
// (world modules build in absolute stacked coordinates).
function pivotize(obj, px, py, pz) {
  const pivot = new THREE.Group();
  pivot.position.set(px, py, pz);
  obj.parent.add(pivot);
  pivot.add(obj);
  obj.position.set(-px, -py, -pz);
  return pivot;
}
const dawnPivot = pivotize(surface.dawnShip, 0, 32.2, 0);
const rescuePivot = pivotize(surface.rescueBoat, 0, 31.4, 0);
const bathPivot = pivotize(interior.bathroom, 0, 20, 0);
const pocketPivot = pivotize(interior.airPocket, 0, 10.2, 0);
pocketPivot.rotation.z = -0.035; // tilted room, deliberate cutaway

// Air-pocket water parts we can raise/lower with airLevel.
const pocketWater = [];
interior.airPocket.traverse((o) => {
  if (/^water-(surface|volume)-airpocket$|^foam-/.test(o.name || ''))
    pocketWater.push({ o, y: o.position.y, sy: o.scale.y });
});
function setPocketWater(dy) {
  for (const p of pocketWater) {
    if (p.o.name === 'water-volume-airpocket') {
      const h = 2.82 + dy;
      p.o.scale.y = p.sy * (h / 2.82);
      p.o.position.y = 8 + h / 2;
    } else p.o.position.y = p.y + dy;
  }
}

// ---------------------------------------------------------------- cast
function actor(id) {
  const a = createCharacter(id);
  a.root.userData.character = true;
  a.root.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  a.root.visible = false;
  scene.add(a.root);
  return a;
}
const harrison = actor('oscar');
const diver1 = actor('tomas');   // lead diver
const diver2 = actor('sol');     // second diver
const vera = actor('vera');      // rescuer
const bruno = actor('bruno');    // kapitan
// 11 crew + Harrison = 12. Cast has 10 rigs; two repeats at different
// scale/rotation, separated in the row (noted as a shortfall).
const crewIds = ['timo', 'lila', 'mina', 'ines', 'remy', 'vera', 'sol', 'tomas', 'bruno', 'timo', 'lila'];
const crew = crewIds.map((id, i) => {
  const a = actor(id);
  a.root.userData.crewIndex = i;
  return a;
});
const allActors = [harrison, diver1, diver2, vera, bruno, ...crew];

// Crew silhouette dimming: store original material colours once.
const crewMats = crew.map((a) => {
  const mats = new Map();
  a.root.traverse((o) => {
    if (o.isMesh && o.material && o.material.color && !mats.has(o.material))
      mats.set(o.material, o.material.color.clone());
  });
  return mats;
});
const SILHOUETTE = new THREE.Color(0x2a3644);
function dimCrew(i, k) {
  for (const [mat, orig] of crewMats[i]) mat.color.copy(orig).lerp(SILHOUETTE, k);
}
const harrisonMats = new Map();
harrison.root.traverse((o) => {
  if (o.isMesh && o.material && o.material.color && !harrisonMats.has(o.material))
    harrisonMats.set(o.material, o.material.color.clone());
});
function dimHarrison(k) {
  for (const [mat, orig] of harrisonMats) mat.color.copy(orig).lerp(SILHOUETTE, k);
}

// ---------------------------------------------------------------- props
// Created standalone so stylizeWorld() outlines them; attached afterwards.
const bottle = createSodaBottle(); bottle.scale.setScalar(1.5);
const deckBottle = createSodaBottle(); deckBottle.scale.setScalar(2.1);
const ladle = makeLadle(); ladle.scale.setScalar(1.15);
const potLid = makePotLid();
const soupPot = makeSoupPot();
const newspaper = makeNewspaper(); newspaper.scale.setScalar(1.02);
const blanket = makeBlanket();
const slate = makeSlate(); slate.scale.setScalar(0.85);
const regulator = makeRegulator();
const capProp = new THREE.Group();
{
  const crown = cyl(capProp, 0.3, 0.34, 0.22, std(0x24325a), 0, 0, 0, 'capCrown', 20);
  crown.scale.z = 0.85;
  box(capProp, 0.52, 0.05, 0.34, std(0x1a2745), 0, -0.1, 0.3, 'capBrim');
  ball(capProp, 0.07, std(0xdca531), 0, 0.13, 0, 'capButton');
}
function diverGear(a, finColor) {
  const kit = createDiverKit(finColor ? { finColor } : {});
  kit.tank.position.set(0, 0.42, -0.4); a.pelvis.add(kit.tank);
  kit.mask.position.set(0, 0.025, 0.19); kit.mask.scale.set(1.02, 0.88, 0.88);
  a.head.add(kit.mask);
  kit.finL.position.set(0, 0.02, 0.04); kit.finR.position.set(0, 0.02, 0.04);
  a.left.foot.add(kit.finL); a.right.foot.add(kit.finR);
  kit.torch.rotation.set(0.95, 0, -0.25);
  return kit;
}
const kit1 = diverGear(diver1);
const kit2 = diverGear(diver2, 0xe86a17);

const countReadout = makeReadout(2);           // 12 crew
box(countReadout, 0.14, 2.6, 0.14, std(0x2c343c), 0, -2.0, -0.18, 'counterPole');
const bodyReadout = makeReadout(1, 0x2c2430);  // 1-2-3-4 recovered
box(bodyReadout, 0.14, 2.4, 0.14, std(0x2c343c), 0, -1.9, -0.18, 'counterPole');
const depthReadout = makeReadout(3);           // 100 -> 0
const unitTile = makeUnitTile();
const dayTiles = makeDayTiles();
const coveredForms = [0, 1, 2, 3].map(() => makeCoveredForm());
const foldedBags = [makeFoldedBag(), makeFoldedBag(0x33404a)];
const benchCrate = createCrate();
const footCrate = createCrate();
const searchlight = makeSearchlight();
const icePatch = makeIcePatch();
const breathFog = makeBreathFog();
const beamSearch = makeBeam(0xfff6d8, 0.13);
const beamTorch1 = makeBeam(0xfff2c4, 0.17);
const beamTorch2 = makeBeam(0xfff2c4, 0.15);
const beamVent = makeBeam(0xbfe8f2, 0.07);
const bubblesLeak = makeBubbles(30);
const bubblesSea = makeBubbles(70);
const bubblesDiver = makeBubbles(36);
const spotTorch = new THREE.SpotLight(0xffe9b0, 0, 26, 0.46, 0.55, 1.1);
const spotSearch = new THREE.SpotLight(0xfff6d8, 0, 60, 0.3, 0.6, 1.0);
if (perfNum('spots', 1) !== 0)
  scene.add(spotTorch, spotTorch.target, spotSearch, spotSearch.target);
// Spotlights cost fragment time on every pixel even at intensity 0, so
// they stay invisible (out of the shader) except in beats that use them.
// Pixel-identical when off; program variant compiles once per chunk.
spotTorch.visible = false;
spotSearch.visible = false;

// Assembly set dressing: cutaway hull-plate frame, door post, gauge marks,
// bathroom flood water + rail, rescue bench.
const dressing = new THREE.Group(); scene.add(dressing);
function cutawayFrame(cx, cy, w, h, z) {
  const g = new THREE.Group();
  const plate = std(0x1d5e6b, { roughness: 0.55, metalness: 0.25 });
  const edge = std(0xf2a516, { roughness: 0.5 });
  box(g, w + 0.7, 0.55, 0.3, plate, cx, cy + h / 2 + 0.27, z, 'cutawayPlate');
  box(g, w + 0.7, 0.55, 0.3, plate, cx, cy - h / 2 - 0.27, z, 'cutawayPlate');
  box(g, 0.55, h, 0.3, plate, cx - w / 2 - 0.27, cy, z, 'cutawayPlate');
  box(g, 0.55, h, 0.3, plate, cx + w / 2 + 0.27, cy, z, 'cutawayPlate');
  box(g, w + 0.16, 0.12, 0.34, edge, cx, cy + h / 2 + 0.02, z, 'cutawayEdge');
  box(g, w + 0.16, 0.12, 0.34, edge, cx, cy - h / 2 - 0.02, z, 'cutawayEdge');
  for (let i = 0; i < 9; i++) {
    const x = cx - w / 2 + (i / 8) * w;
    ball(g, 0.07, std(0xd8b25a, { metalness: 0.5 }), x, cy + h / 2 + 0.27, z + 0.17, 'cutawayRivet');
    ball(g, 0.07, std(0xd8b25a, { metalness: 0.5 }), x, cy - h / 2 - 0.27, z + 0.17, 'cutawayRivet');
  }
  dressing.add(g);
  return g;
}
const pocketFrame = cutawayFrame(0, 10.2, 6.5, 4.4, 1.78);
const corridorFrame = cutawayFrame(0, 16.1, 9.0, 4.2, 1.82);
const doorPost = new THREE.Group(); dressing.add(doorPost);
{
  const steel = std(0x2a7d8c, { roughness: 0.45, metalness: 0.35 });
  box(doorPost, 0.34, 2.9, 0.4, steel, 0.3, 10.15, 0.42, 'doorPost');
  box(doorPost, 1.7, 0.34, 0.4, steel, 0.95, 11.72, 0.42, 'doorLintel');
  const wheel = mesh => mesh;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.04, 10, 24), std(0xe83a1e));
  rim.position.set(0.3, 10.32, 0.66); rim.name = 'doorWheel';
  rim.castShadow = true; doorPost.add(wheel(rim));
  for (let i = 0; i < 3; i++) {
    const spoke = box(doorPost, 0.4, 0.05, 0.05, std(0xe83a1e), 0.3, 10.32, 0.66, 'doorWheelSpoke');
    spoke.rotation.z = i * Math.PI / 3;
  }
}
const gauge = new THREE.Group(); dressing.add(gauge);
const gaugeMarker = box(gauge, 0.5, 0.09, 0.08,
  std(0xffd76a, { emissive: 0xffb52e, emissiveIntensity: 0.8 }), 2.82, 10.82, -1.42, 'gaugeMarker');
for (let i = 0; i < 6; i++)
  box(gauge, i % 2 ? 0.3 : 0.48, 0.06, 0.06, std(0xe8f2f2), 2.82, 10.25 + i * 0.3, -1.44, 'gaugeMark');
box(gauge, 0.08, 1.8, 0.06, std(0xe8f2f2), 2.58, 11.0, -1.44, 'gaugeRail');

const bathFlood = box(dressing, 6.9, 1, 3.2,
  std(0x0e9db8, { transparent: true, opacity: 0.72, roughness: 0.2, depthWrite: false }),
  0, 20.05, 0.05, 'bathFloodWater');
bathFlood.castShadow = false; bathFlood.renderOrder = 3;
const bathRail = new THREE.Group(); dressing.add(bathRail);
{
  const chrome = std(0xd6ecdd, { metalness: 0.7, roughness: 0.3 });
  const bar = cyl(bathRail, 0.045, 0.045, 1.7, chrome, -1.42, 22.05, 0.32, 'bathRailBar');
  bar.rotation.z = Math.PI / 2;
  for (const x of [-2.15, -0.7]) {
    const post = cyl(bathRail, 0.04, 0.04, 0.55, chrome, x, 22.05, 0.05, 'bathRailPost');
    post.rotation.x = Math.PI / 2;
  }
}
const bathRailPivot = pivotize(bathRail, 0, 20, 0);
const rescueBench = new THREE.Group(); dressing.add(rescueBench);
{
  const wood = std(0xa8661e, { roughness: 0.85 });
  box(rescueBench, 2.4, 0.14, 0.8, wood, 0.2, 31.92, 0.85, 'rescueBenchSeat');
  for (const x of [-0.75, 1.15]) box(rescueBench, 0.16, 0.52, 0.7, wood, x, 31.64, 0.85, 'rescueBenchLeg');
  box(rescueBench, 2.4, 0.5, 0.12, wood, 0.2, 32.35, 0.42, 'rescueBenchBack');
}

// Explicit hand + clasp at the grip meet point so the payoff reads at
// proof-frame size: Harrison's black-circle hand resting in the dark,
// then the diver's hand closing over it (squeeze = scale pulse).
const handProp = new THREE.Group(); dressing.add(handProp);
{
  const skin = std(0x2a2320, { roughness: 0.7 });
  ball(handProp, 0.14, skin, 0, 0, 0, 'handBall');
  for (let i = 0; i < 3; i++) {
    const f = cyl(handProp, 0.035, 0.04, 0.2, skin, -0.07 + i * 0.07, 0.13, 0.03, 'handFinger', 10);
    f.rotation.z = -0.25 + i * 0.22;
  }
  const thumb = cyl(handProp, 0.035, 0.04, 0.16, skin, 0.14, 0.02, 0.04, 'handThumb', 10);
  thumb.rotation.z = -0.9;
}
const claspProp = new THREE.Group(); dressing.add(claspProp);
{
  const diverSkin = std(0xf2c49b, { roughness: 0.75 });
  const palm = ball(claspProp, 0.15, diverSkin, 0.05, 0.06, 0.05, 'claspPalm');
  palm.scale.set(1.1, 0.85, 0.8);
  for (let i = 0; i < 3; i++) {
    const f = cyl(claspProp, 0.034, 0.038, 0.19, diverSkin, -0.06 + i * 0.07, -0.1, 0.09, 'claspFinger', 10);
    f.rotation.z = 0.5 - i * 0.18;
  }
}
for (const o of [countReadout, bodyReadout, depthReadout, unitTile, dayTiles,
  soupPot, newspaper, blanket, searchlight, icePatch, breathFog,
  beamSearch, beamTorch1, beamTorch2, beamVent, bubblesLeak, bubblesSea,
  bubblesDiver, deckBottle, benchCrate, footCrate, ...coveredForms, ...foldedBags])
  scene.add(o);

// ------------------------------------------------- toon stylize (stills.mjs)
function stylizeWorld() {
  const steps = new Uint8Array([64, 132, 196, 255]);
  const gradientMap = new THREE.DataTexture(steps, steps.length, 1, THREE.RedFormat);
  gradientMap.minFilter = THREE.NearestFilter;
  gradientMap.magFilter = THREE.NearestFilter;
  gradientMap.needsUpdate = true;
  const meshes = [];
  scene.traverse((o) => { if (o.isMesh) meshes.push(o); });
  const inCharacter = (o) => {
    for (let p = o; p; p = p.parent) if (p.userData.character) return true;
    return false;
  };
  for (const mesh of meshes) {
    if (inCharacter(mesh)) continue; // cast carries its own ink line
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    const converted = mats.map((m) => {
      if (!m || !m.isMeshStandardMaterial) return m;
      const boosted = m.color.clone();
      const hsl = {}; boosted.getHSL(hsl);
      boosted.setHSL(hsl.h, Math.min(1, hsl.s * 1.18 + 0.03),
        Math.min(0.92, Math.max(0.06, hsl.l)));
      const toon = new THREE.MeshToonMaterial({
        color: boosted, vertexColors: m.vertexColors, emissive: m.emissive,
        emissiveIntensity: m.emissiveIntensity, transparent: m.transparent,
        opacity: m.opacity, side: m.side, flatShading: m.flatShading,
        gradientMap, alphaTest: m.alphaTest, depthWrite: m.depthWrite,
      });
      if (m.onBeforeCompile) {
        const prev = m.onBeforeCompile;
        toon.onBeforeCompile = (shader, r) => {
          prev(shader, r);
          shader.fragmentShader = shader.fragmentShader
            .replace(/roughnessFactor\s*=[^;]*;/g, '')
            .replace(/metalnessFactor\s*=[^;]*;/g, '');
        };
        toon.customProgramCacheKey = () =>
          'toon-' + (m.customProgramCacheKey ? m.customProgramCacheKey() : m.uuid);
      }
      return toon;
    });
    mesh.material = Array.isArray(mesh.material) ? converted : converted[0];
    const name = (mesh.name || '').toLowerCase();
    if (/sky|beam|glow|halo|ray|shaft|glitter/.test(name)) continue;
    if (mats.some((m) => m && m.transparent && m.opacity < 0.55)) continue;
    if (!mesh.geometry.boundingSphere) mesh.geometry.computeBoundingSphere();
    const radius = mesh.geometry.boundingSphere ? mesh.geometry.boundingSphere.radius : 0;
    if (radius < perfNum('outlineMin', 0.055)) continue;
    if (perfNum('outline', 1) === 0) continue;
    const thick = Math.min(0.026, Math.max(0.013, radius * 0.013));
    const outlineMat = new THREE.MeshBasicMaterial({ color: 0x14100e, side: THREE.BackSide, fog: true });
    outlineMat.onBeforeCompile = (shader) => {
      shader.uniforms.uThick = { value: thick };
      shader.vertexShader = 'uniform float uThick;\n' + shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\ntransformed += normal * uThick;');
    };
    outlineMat.customProgramCacheKey = () => 'ink-outline';
    let outline;
    if (mesh.isInstancedMesh) {
      outline = new THREE.InstancedMesh(mesh.geometry, outlineMat, mesh.count);
      outline.instanceMatrix.copy(mesh.instanceMatrix);
      if (mesh.instanceColor) outline.instanceColor = mesh.instanceColor;
    } else outline = new THREE.Mesh(mesh.geometry, outlineMat);
    outline.name = 'ink-outline';
    outline.castShadow = false;
    outline.receiveShadow = false;
    outline.raycast = () => {};
    mesh.add(outline);
  }
}
stylizeWorld();

// Tiny meshes (rivets, eyes, flecks) cast no readable shadow at a 1024
// map over this ortho span; dropping them from the shadow pass cuts
// shadow draw calls without changing the picture.
scene.traverse((o) => {
  if (!o.isMesh || !o.castShadow) return;
  if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
  const r = o.geometry.boundingSphere ? o.geometry.boundingSphere.radius : 1;
  if (r < 0.08) o.castShadow = false;
});

// Animated film grain (user: "add more grain"): crisp shader overlay plane
// locked to the camera, seeded deterministically by t. DOM caption sits
// above the WebGL surface, so captions stay clean; no soft blur anywhere.
const grainMat = new THREE.ShaderMaterial({
  transparent: true, depthTest: false, depthWrite: false, fog: false,
  uniforms: { uSeed: { value: 0 }, uAmount: { value: 0.17 } },
  vertexShader: 'void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: `
    uniform float uSeed; uniform float uAmount;
    ${perfNum('grainSin', 1) !== 0
      ? 'float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }'
      : 'float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }'}
    void main(){
      vec2 cell = floor(gl_FragCoord.xy / 2.0);
      float n = hash(cell + uSeed * 17.31);
      float fine = hash(gl_FragCoord.xy + uSeed * 29.17);
      float g = (n - 0.5) + (fine - 0.5) * 0.55;
      float a = abs(g) * uAmount;
      gl_FragColor = vec4(vec3(step(0.0, g)), a);
    }`,
});
const grain = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), grainMat);
grain.name = 'grainOverlay';
grain.renderOrder = 999;
grain.frustumCulled = false;
grain.visible = perfNum('grain', 1) !== 0;
scene.add(grain);

// Attach hand props after stylize so they keep their ink outlines.
harrison.attach('R', bottle); bottle.position.set(0.09, -0.03, 0.07); bottle.rotation.z = -0.14;
harrison.attach('R', ladle); ladle.position.set(0.05, -0.1, 0.1);
harrison.attach('L', potLid); potLid.position.set(0, -0.05, 0.12);
diver1.attach('R', kit1.torch);
diver2.attach('R', kit2.torch);
scene.add(slate); // positioned by the diver's wrist each rescue frame, facing camera
bruno.attach('L', capProp); capProp.position.set(0, -0.08, 0.1);
harrison.head.add(regulator);
regulator.position.set(0, -0.3, 0.34); regulator.scale.setScalar(0.85);
const bottleFill = bottle.getObjectByName('sodaFill');
const bottleCap = bottle.getObjectByName('cap');
function setBottleLevel(level) { // 1 full .. 0.2 nearly empty
  if (!bottleFill) return;
  const s = 0.25 + level * 0.75;
  bottleFill.scale.y = s;
  bottleFill.position.y = -0.236 * (1 - s);
}

// ---------------------------------------------------------------- camera
// [t, pos, look, fov] — continuous eased moves, reframing on nouns/verbs.
const CAM = [
  [0.0, [-0.7, 11.5, 3.5], [-1.18, 11.2, 0], 44],
  [1.15, [-0.8, 11.55, 3.9], [-1.18, 11.22, 0], 45],
  [2.95, [3.2, 10.6, 20.5], [0, 7.6, 0], 52],
  [2.99, [3.2, 10.6, 20.5], [0, 7.6, 0], 52],
  [3.0, [0, 35.4, 27.5], [0, 33.0, 0.8], 52],           // cut: crew row wide, all faces in frame
  [4.9, [-0.4, 35.2, 26.5], [-0.2, 33.1, 0.8], 50],
  [5.3, [0, 35.4, 25.5], [0, 33.0, 0.8], 52],
  [7.35, [3.2, 34.8, 16.5], [2.0, 33.2, 1.0], 50],      // push toward Harrison, row still framed
  [8.9, [9.5, 36.5, 21], [0, 32.6, 0], 54],
  [9.3, [8.6, 34.9, 7.8], [5.45, 33.55, 0.4], 50],
  [11.25, [5.7, 34.7, 7.0], [5.45, 33.6, 0.4], 50],
  [11.49, [5.7, 34.7, 7.0], [5.45, 33.6, 0.4], 50],
  [11.5, [0.7, 22.7, 8.8], [-1.7, 21.9, 0], 50],        // cut into CR (no hull closeup)
  [14.35, [-0.55, 22.35, 7.0], [-2.0, 21.85, 0.2], 50],
  [14.75, [-0.85, 21.6, 6.8], [-2.1, 21.7, 0.2], 50],   // Harrison stays framed through tilt/flood
  [15.95, [-1.0, 22.0, 6.2], [-2.15, 22.2, 0.2], 48],
  [16.19, [-1.0, 22.0, 6.2], [-2.15, 22.2, 0.2], 48],
  [16.2, [11, 18.5, 27], [0, 16.5, 0], 55],              // cut: sinking exterior
  [17.85, [8, 11.5, 26], [0, 6.5, 0], 54],
  [17.99, [8, 11.5, 26], [0, 6.5, 0], 54],
  [18.0, [1, 16.5, 40], [1.2, 15.5, 0], 58],             // cut: depth ruler
  [20.15, [0, 16.2, 38], [1.0, 15.2, 0], 58],
  [20.39, [0, 16.2, 38], [1.0, 15.2, 0], 58],
  [20.4, [1.6, 11.7, 10.8], [-0.6, 10.7, 0], 50],       // cut: pocket, readable size (not tiny)
  [20.65, [1.9, 11.65, 8.8], [-0.8, 10.9, 0], 50],
  [22.95, [1.6, 11.5, 7.6], [-0.5, 10.85, 0], 50],      // Harrison face inside left margin
  [23.45, [-2.4, 11.2, 5.8], [-1.15, 11.0, 0], 48],
  [25.45, [0.7, 11.25, 5.1], [-0.7, 11.05, 0], 48],
  [25.85, [-0.4, 11.7, 3.5], [-1.3, 11.48, 0], 46],
  [27.55, [0.2, 11.3, 5.4], [-0.55, 10.95, 0], 48],     // crates right, Harrison never leaves frame
  [27.9, [-0.45, 11.65, 3.6], [-1.3, 11.42, 0], 46],
  [29.75, [-0.45, 11.6, 3.55], [-1.3, 11.4, 0], 46],
  [30.25, [0.1, 11.55, 4.6], [-0.95, 11.2, 0.2], 48],
  [31.25, [0.35, 11.75, 4.1], [-0.8, 11.4, 0.3], 44],   // sip macro, face not cropped
  [32.45, [0.1, 11.55, 4.6], [-0.95, 11.2, 0.2], 48],
  [32.95, [1.7, 11.85, 9.4], [-0.6, 10.8, 0], 50],
  [34.35, [1.7, 11.85, 9.4], [-0.6, 10.8, 0], 50],
  [34.75, [1.25, 11.65, 8.0], [-0.7, 10.85, 0], 50],
  [35.75, [1.25, 11.65, 8.0], [-0.7, 10.85, 0], 50],
  [36.15, [-0.7, 11.5, 3.5], [-1.18, 11.18, 0], 44],
  [38.24, [-0.75, 11.48, 3.4], [-1.18, 11.16, 0], 44],
  [38.25, [7.5, 35.6, 17.5], [0, 32.0, 0], 52],         // cut under brief foam flash, scene visible
  [40.55, [4.7, 34.3, 9.6], [1.8, 32.9, 0.9], 50],
  [40.95, [3.4, 34.1, 8.2], [1.9, 33.1, 0.8], 48],
  [42.7, [3.4, 34.1, 8.2], [1.9, 33.1, 0.8], 48],
  [42.99, [3.4, 34.1, 8.2], [1.9, 33.1, 0.8], 48],
  [43.0, [7.2, 30.5, 15.5], [5.4, 27.5, 3], 54],        // cut: descent
  [44.95, [7.6, 19.5, 16.5], [5.2, 15.5, 2.5], 54],
  [45.29, [7.6, 19.5, 16.5], [5.2, 15.5, 2.5], 54],
  [45.3, [-4.6, 34.7, 11.2], [-1.2, 32.25, 0.7], 50],   // cut: recovered counter
  [47.25, [4.3, 34.9, 10.6], [1.2, 32.45, 0.6], 50],
  [47.59, [4.3, 34.9, 10.6], [1.2, 32.45, 0.6], 50],
  [47.6, [-1.9, 16.35, 8.9], [0.8, 15.7, 0], 50],       // cut: corridor
  [49.95, [-2.7, 16.15, 7.7], [1.3, 15.6, 0], 50],
  [50.19, [-2.7, 16.15, 7.7], [1.3, 15.6, 0], 50],
  [50.2, [0.6, 11.35, 4.9], [-0.25, 11.02, 0.4], 46],   // cut: hand in the dark, hand is subject
  [51.95, [0.55, 11.3, 4.6], [-0.2, 11.0, 0.45], 44],
  [52.45, [1.4, 11.7, 6.4], [-0.1, 11.15, 0.5], 46],    // diver reaction, both faces framed
  [54.35, [1.4, 11.7, 6.4], [-0.1, 11.15, 0.5], 46],
  [54.85, [0.1, 11.5, 7.0], [-0.15, 11.02, 0.4], 44],   // grip payoff wide enough for both + hands centre
  [56.45, [0.1, 11.5, 7.0], [-0.15, 11.02, 0.4], 44],
  [57.45, [0.45, 11.75, 7.4], [-0.2, 11.0, 0.3], 50],
  [58.75, [0.45, 11.75, 7.4], [-0.2, 11.0, 0.3], 50],
  [59.15, [-2.0, 11.85, 6.8], [-0.2, 11.05, 0.3], 50],
  [60.45, [-1.7, 12.15, 7.2], [-0.2, 11.1, 0.3], 50],
  [60.69, [-1.7, 12.15, 7.2], [-0.2, 11.1, 0.3], 50],
  [60.7, [7.6, 14.5, 17.5], [5.0, 12.5, 3], 54],        // cut: ascent
  [62.95, [7.6, 29.5, 17.5], [5.0, 27.5, 3], 54],
  [63.29, [7.6, 29.5, 17.5], [5.0, 27.5, 3], 54],
  [63.3, [7.5, 35.5, 16.5], [0, 32.1, 0.6], 52],        // cut: rescue surface
  [66.95, [0.9, 34.1, 11.9], [0, 33.0, 0.9], 46],    // final push-in, side faces inside margins
  [67.16, [0.9, 34.1, 11.9], [0, 33.0, 0.9], 46],
];
function camAt(t) {
  let i = 0;
  while (i < CAM.length - 2 && t > CAM[i + 1][0]) i++;
  const [t0, p0, l0, f0] = CAM[i];
  const [t1, p1, l1, f1] = CAM[i + 1];
  const k = smooth((t - t0) / Math.max(0.001, t1 - t0));
  camera.position.set(lerp(p0[0], p1[0], k), lerp(p0[1], p1[1], k), lerp(p0[2], p1[2], k));
  camera.fov = lerp(f0, f1, k);
  camera.lookAt(lerp(l0[0], l1[0], k), lerp(l0[1], l1[1], k), lerp(l0[2], l1[2], k));
  camera.updateProjectionMatrix();
  return camera.position;
}

// ---------------------------------------------------------------- light
// [t, sunPos, sunColor, sunI, hemiSky, hemiGround, hemiI, bg, fog, exposure]
const LIGHT = [
  [0, [-6, 18, 10], 0xbfd9e2, 0.85, 0x5d7d8a, 0x10262e, 0.85, 0x10262e, [0x10262e, 16, 44], 0.94],
  [3.0, [-14, 44, 18], 0xd8c9a8, 1.15, 0x8a97a2, 0x2c3a42, 0.95, 0x5a6a72, [0x5a6a72, 50, 125], 1.0],
  [7.5, [-14, 44, 18], 0xd8c9a8, 1.15, 0x8a97a2, 0x2c3a42, 0.95, 0x5a6a72, [0x5a6a72, 50, 125], 1.0],
  [8.9, [-18, 44, 18], 0xf7e3ba, 2.9, 0xe6eef2, 0x4a5f6a, 1.55, 0xb4c6d2, [0xc3d0d6, 55, 130], 1.22],
  [11.5, [-6, 27, 10], 0xf6dcb0, 2.1, 0xf2ecdc, 0x5d584c, 1.55, 0x46525c, null, 1.18],
  [16.2, [-10, 34, 16], 0xc4ded8, 1.5, 0x6d9aa0, 0x16323a, 1.2, 0x1d4552, [0x1d4552, 24, 82], 1.1],
  [20.4, [-4, 16, 8], 0xcfe0e2, 1.0, 0x7d9aa2, 0x1a323c, 1.15, 0x16303c, [0x16303c, 14, 36], 0.94],
  [28.0, [-4, 16, 8], 0x9fc4d8, 0.45, 0x4a6a76, 0x0e222a, 0.72, 0x0e222a, [0x0e222a, 12, 32], 0.9],
  [30.0, [-4, 16, 8], 0xcfe0e2, 0.95, 0x7d9aa2, 0x1a323c, 1.1, 0x16303c, [0x16303c, 14, 36], 0.94],
  [36.0, [-4, 16, 8], 0xa8c8d4, 0.55, 0x557482, 0x12262e, 0.82, 0x12262e, [0x12262e, 12, 34], 0.9],
  [38.7, [-14, 46, 16], 0xfbecc6, 3.1, 0xeef4f6, 0x526672, 1.65, 0xbdd2de, [0xc9d8de, 55, 130], 1.22],
  [43.0, [-10, 40, 16], 0xd8ecf2, 2.2, 0xa8c8cc, 0x24424a, 1.35, 0x2a5a6a, [0x2a5a6a, 26, 84], 1.12],
  [45.3, [-14, 46, 16], 0xf2e8ce, 2.7, 0xe2e8ea, 0x526672, 1.5, 0xb4c8d2, [0xc2d2da, 55, 130], 1.16],
  [47.6, [-5, 20, 9], 0xc2d8da, 0.85, 0x678a92, 0x183038, 1.05, 0x14303c, [0x14303c, 12, 32], 1.0],
  [50.2, [-4, 16, 8], 0xa8c8d4, 0.6, 0x557482, 0x12262e, 0.88, 0x12262e, [0x12262e, 12, 34], 0.92],
  [57.4, [-4, 17, 9], 0xd8ecf2, 1.25, 0x8fb2ba, 0x1a323c, 1.2, 0x1a3644, [0x1a3644, 14, 38], 1.0],
  [60.7, [-10, 38, 16], 0xd8ecf2, 2.0, 0xa8c8cc, 0x24424a, 1.3, 0x2a5a6a, [0x2a5a6a, 26, 84], 1.12],
  [63.3, [-14, 46, 16], 0xfbecc6, 3.15, 0xeef4f6, 0x526672, 1.68, 0xc4dcea, [0xcfe0e8, 55, 130], 1.24],
];
const _c1 = new THREE.Color(), _c2 = new THREE.Color();
function lightAt(t, camPos) {
  let i = 0;
  while (i < LIGHT.length - 2 && t > LIGHT[i + 1][0]) i++;
  const A = LIGHT[i], B = LIGHT[i + 1];
  const k = smooth((t - A[0]) / Math.max(0.001, B[0] - A[0]));
  sun.position.set(lerp(A[1][0], B[1][0], k), lerp(A[1][1], B[1][1], k), lerp(A[1][2], B[1][2], k));
  sun.color.copy(_c1.set(A[2])).lerp(_c2.set(B[2]), k);
  sun.intensity = lerp(A[3], B[3], k);
  hemi.color.copy(_c1.set(A[4])).lerp(_c2.set(B[4]), k);
  hemi.groundColor.copy(_c1.set(A[5])).lerp(_c2.set(B[5]), k);
  hemi.intensity = lerp(A[6], B[6], k);
  scene.background.copy(_c1.set(A[7])).lerp(_c2.set(B[7]), k);
  const fog = B[8] || A[8];
  scene.fog = fog ? new THREE.Fog(
    _c1.set((A[8] || fog)[0]).lerp(_c2.set(fog[0]), k).getHex(),
    lerp((A[8] || fog)[1], fog[1], k), lerp((A[8] || fog)[2], fog[2], k)) : null;
  renderer.toneMappingExposure = lerp(A[9], B[9], k);
  sun.target.position.set(camPos.x * 0.4, camPos.y - 4, 0);
  faceFill.position.set(camPos.x, camPos.y + 0.6, camPos.z - 1.2);
}

// ---------------------------------------------------------------- acting
const blinkAt = (t, off = 0) => {
  const p = ((t + off) % 3.7) / 3.7;
  return p < 0.035 ? Math.sin((p / 0.035) * Math.PI) : 0;
};
function place(a, x, y, z, scale, rotY, opts) {
  a.root.visible = true;
  a.root.position.set(x, y, z);
  a.root.scale.setScalar(scale);
  a.root.rotation.set(0, rotY, opts.rootTilt || 0);
  a.pose({ t: opts.t ?? 0, blink: blinkAt(opts.t ?? 0, opts.blinkOff || 0), ...opts });
}
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
function handWorld(a, side) {
  const h = side === 'L' ? a.left.hand : a.right.hand;
  return h.getWorldPosition(new THREE.Vector3());
}
function aimTorch(beam, a, target, radius, spot) {
  const from = handWorld(a, 'R').add(V3(0, 0.08, 0.22));
  beam.visible = true;
  beam.userData.aim(from, target, radius);
  if (spot) {
    spot.visible = true;
    spot.position.copy(from);
    spot.target.position.copy(target);
    spot.intensity = 55;
  }
}
// Harrison seated in the air pocket; airLevel 1 (roomy) .. 0 (chin at water).
function pocketHarrison(t, air, expr, grips = {}) {
  const slide = seg(t, 49.9, 50.6); // crawls toward the door for the rescue
  const x = lerp(-1.35, -0.88, slide);
  const y = lerp(9.52, 9.86, air) + Math.sin(t * (air < 0.25 ? 5.2 : 1.7)) * (air < 0.25 ? 0.012 : 0.02);
  place(harrison, x, y, -0.02, 0.92, 0.08, {
    t, bounce: -0.239, lean: 0.05, nod: expr.nod ?? 0.12, yaw: expr.yaw ?? 0.1,
    gaze: expr.gaze ?? 0.25, happy: expr.happy ?? 0, frown: expr.frown ?? 0.6,
    surprise: expr.surprise ?? 0.25, alert: expr.alert ?? 0.8, grip: 0.9,
    footL: [-0.34, 0.34, 0.46], footR: [0.34, 0.34, 0.46],
    gripR: grips.R || [0.68, 1.32, 0.5],
    gripL: grips.L || [-0.52, 1.0, 0.44],
  });
  return { x, y };
}
function swimPose(a, t, x, y, z, scale, rotY, expr, kick = 1) {
  const k1 = Math.sin(t * 5.4) * 0.22 * kick, k2 = Math.sin(t * 5.4 + Math.PI) * 0.22 * kick;
  place(a, x, y + Math.sin(t * 1.6) * 0.07, z, scale, rotY, {
    t, bounce: -0.1, lean: Math.sin(t * 1.6) * 0.04, nod: expr.nod ?? 0,
    yaw: expr.yaw ?? 0.12, gaze: expr.gaze ?? 0.3,
    happy: expr.happy ?? 0, frown: expr.frown ?? 0.2,
    surprise: expr.surprise ?? 0.2, alert: expr.alert ?? 0.95, grip: 0.92,
    footL: [-0.3, 0.34 + k1, -0.05], footR: [0.34, 0.34 + k2, -0.05],
    gripR: expr.gripR || [0.74, 1.52, 0.55],
    gripL: expr.gripL || [-0.6, 1.18, 0.4],
  });
}

// ---------------------------------------------------------------- timeline
const captionEl = document.getElementById('caption');
const fadeEl = document.getElementById('fade');
const HIDEABLE = [countReadout, bodyReadout, depthReadout, unitTile, dayTiles,
  soupPot, newspaper, blanket, searchlight, icePatch, breathFog, beamSearch,
  beamTorch1, beamTorch2, beamVent, bubblesLeak, bubblesSea, bubblesDiver,
  deckBottle, benchCrate, footCrate, pocketFrame, corridorFrame, doorPost,
  gauge, bathFlood, bathRailPivot, rescueBench, handProp, claspProp, ...coveredForms, ...foldedBags];

function setTime(rawT) {
  const t = clamp(Number.isFinite(rawT) ? rawT : 0, 0, DUR);
  // reset frame-pure state
  for (const a of allActors) a.root.visible = false;
  for (const o of HIDEABLE) o.visible = false;
  bottle.visible = ladle.visible = potLid.visible = slate.visible = false;
  regulator.visible = capProp.visible = false;
  spotTorch.intensity = 0; spotSearch.intensity = 0;
  spotTorch.visible = false; spotSearch.visible = false;
  surface.group.visible = interior.group.visible = seabed.group.visible = false;
  surface.dawnShip.visible = surface.rescueBoat.visible = false;
  interior.bathroom.visible = interior.airPocket.visible = interior.corridor.visible = false;
  for (const c of skySea) c.visible = true;
  setSeabedFloor(true);
  if (seabedParts['depth-ruler']) seabedParts['depth-ruler'].visible = true;
  faceFill.intensity = 14;
  beamTorch1.material.opacity = 0.17;
  dawnPivot.position.set(0, 32.2, 0); dawnPivot.rotation.set(0, 0, 0);
  rescuePivot.position.set(0, 31.4 + Math.sin(t * 0.9) * 0.05, 0);
  rescuePivot.rotation.set(Math.sin(t * 0.7) * 0.008, 0, Math.sin(t * 0.8) * 0.01);
  bathPivot.rotation.set(0, 0, 0);
  bathRailPivot.rotation.set(0, 0, 0);
  pocketPivot.rotation.z = -0.035;
  if (bruno.headwear) bruno.headwear.visible = true;
  for (const kit of [kit1, kit2]) {
    kit.mask.position.set(0, 0.025, 0.19); kit.mask.rotation.set(0, 0, 0);
  }
  crew.forEach((_, i) => dimCrew(i, 0));
  dimHarrison(0);
  setBottleLevel(1);
  if (bottleCap) bottleCap.rotation.y = 0;
  fadeEl.style.opacity = String(pulse(t, 38.08, 38.24, 38.3, 38.52) * 0.5);

  const camPos = camAt(t);
  { // grain plane follows camera; seed is a pure function of t
    const dir = camera.getWorldDirection(new THREE.Vector3());
    grain.position.copy(camPos).addScaledVector(dir, 0.6);
    grain.lookAt(camPos);
    const gh = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * 0.6 * 1.06;
    grain.scale.set(gh * (W / H), gh, 1);
    grainMat.uniforms.uSeed.value = Math.floor(t * 60);
  }
  lightAt(t, camPos);
  if (seabed.group.userData.update) seabed.group.userData.update(t);

  const showPocket = () => {
    interior.group.visible = true; interior.airPocket.visible = true;
    pocketFrame.visible = true; doorPost.visible = t >= 49.9; doorPost.position.x = 0.42; // clear of hand sightline gauge.visible = true;
    footCrate.visible = true;
    footCrate.position.set(-1.35, 9.66, 0.18); footCrate.scale.setScalar(0.9);
  };
  const showSurface = (rescue) => {
    surface.group.visible = true;
    surface.dawnShip.visible = !rescue;
    surface.rescueBoat.visible = rescue;
  };

  if (t < 3.0) {
    // L1 HOOK: macro face at waterline in cutaway room -> pull back to
    // cutaway + wreck below (deliberate cutaway, Harrison never on hull).
    showPocket();
    seabed.group.visible = seg(t, 1.5, 2.2) > 0.02;
    const air = 0.12;
    setPocketWater(0.16);
    gaugeMarker.position.y = 10.98;
    bottle.visible = true;
    pocketHarrison(t, air, { frown: 0.55, surprise: 0.45, alert: 0.95, gaze: 0.45, nod: 0.05 },
      { R: [0.62, 1.92, 0.48], L: [-0.55, 1.05, 0.42] });
    beamVent.visible = true;
    beamVent.userData.aim(V3(-0.6, 12.35, -0.6), V3(-1.25, 11.1, 0.1), 0.85);
    bubblesSea.visible = seabed.group.visible;
    bubblesSea.userData.update(t, V3(0, 0.6, 3.2), 7.5, 11, 1);
  } else if (t < 7.5) {
    // L2-L3: twelve crew counted on the OPEN dawn deck (user rule: not on
    // the wreck underwater), then dim to silhouettes; searchlight passes.
    showSurface(false);
    const rowY = 32.2, rowZ = 2.08; // deck walkway, in front of cabin
    const counted = t < 5.2 ? Math.floor(seg(t, 3.05, 4.8) * 12) : 12;
    crew.forEach((a, i) => {
      const x = -6.35 + i * 1.15;
      const pop = seg(t, 3.05 + i * 0.11, 3.22 + i * 0.11);
      if (pop <= 0.01) return;
      const dim = t < 5.2 ? 0.18 : seg(t, 5.35 + i * 0.13, 5.75 + i * 0.13) * 0.92;
      dimCrew(i, dim);
      place(a, x, rowY, rowZ, 0.82 * (0.6 + pop * 0.4), 0.08, {
        t, blinkOff: i * 0.37, happy: 0.25, alert: 0.5, yaw: 0.06,
        bounce: Math.sin(t * 2 + i) * 0.015,
        gripR: [0.62, 1.05, 0.35], gripL: [-0.62, 1.05, 0.35],
      });
    });
    const hPop = seg(t, 3.05 + 11 * 0.11, 3.22 + 11 * 0.11);
    if (hPop > 0.01) {
      dimHarrison(t < 5.2 ? 0.1 : 0.22); // Harrison stays faintly lit
      place(harrison, 6.3, rowY, rowZ, 0.84, 0.1, {
        t, happy: 0.3, frown: t > 5.2 ? 0.5 : 0, alert: 0.7, gaze: 0.3,
        gripR: [0.64, 1.2, 0.4], gripL: [-0.6, 1.02, 0.35],
      });
    }
    countReadout.visible = true;
    countReadout.position.set(0, 35.75, 1.15);
    countReadout.scale.setScalar(0.5);
    countReadout.userData.set(Math.max(1, counted));
    if (t >= 5.2) {
      const sweep = seg(t, 5.5, 6.9);
      const tx = lerp(-7.5, 9.5, sweep);
      beamSearch.visible = sweep > 0.01 && sweep < 0.99;
      beamSearch.userData.aim(V3(-13, 39.5, 9), V3(tx, 33.1, 1.3), 2.4);
      spotSearch.position.set(-13, 39.5, 9);
      spotSearch.target.position.set(tx, 33.1, 1.3);
      spotSearch.visible = beamSearch.visible;
      spotSearch.intensity = beamSearch.visible ? 900 : 0;
    }
  } else if (t < 11.5) {
    // L4-L5: dawn flashback brightens; Harrison the cook on open deck.
    showSurface(false);
    const cook = seg(t, 8.9, 9.5);
    crew.forEach((a, i) => {
      if (i % 2 || i > 4) return; // a few crew remain in deck background, clear of Harrison
      dimCrew(i, 0);
      place(a, -6.4 + i * 1.15, 32.2, 0.15, 0.8, 0.1, {
        t, blinkOff: i, happy: 0.45, alert: 0.4,
        bounce: Math.sin(t * 1.8 + i * 2) * 0.02,
        gripR: [0.6, 1.05, 0.35], gripL: [-0.6, 1.05, 0.35],
      });
    });
    const hx = lerp(6.3, 5.55, cook), hz = lerp(2.08, 0.55, cook);
    ladle.visible = potLid.visible = t > 8.9;
    soupPot.visible = t > 8.9;
    soupPot.position.set(4.85, 32.2, 1.25); soupPot.scale.setScalar(1.15);
    const tap = Math.max(0, Math.sin(t * 4.4)) * 0.16;
    place(harrison, hx, 32.2, hz, 0.95, 0.12, {
      t, happy: 0.85, alert: 0.45, gaze: 0.35, yaw: 0.12,
      bounce: Math.abs(Math.sin(t * 2.2)) * 0.03,
      gripR: [0.66, 1.28 + tap, 0.55], gripL: [-0.58, 1.32, 0.5],
    });
  } else if (t < 16.2) {
    // L6-L7: bathroom, room rolls, flood; Harrison upright, grips rail.
    interior.group.visible = true; interior.bathroom.visible = true;
    bathRailPivot.visible = true;
    bathRailPivot.rotation.z = -seg(t, 13.15, 14.1) * 0.42;
    const tilt = seg(t, 13.15, 14.1) * 0.42;
    bathPivot.rotation.z = -tilt;
    const flood = seg(t, 14.55, 15.7);
    bathFlood.visible = flood > 0.01;
    const fh = 0.12 + flood * 0.78;
    bathFlood.scale.y = fh;
    bathFlood.position.y = 20 + fh / 2;
    newspaper.visible = t < 14.4;
    newspaper.position.set(-2.42, 21.18 - tilt * 0.4, 0.72);
    newspaper.rotation.set(-0.34, 0.06, tilt * 0.55);
    const stand = seg(t, 14.7, 15.3);
    const hy = lerp(20.58, 20.66, stand);
    place(harrison, -2.42 + tilt * 0.55, hy, 0.25, 0.95, 0.08, {
      t, rootTilt: tilt * 0.72, bounce: lerp(-0.239, -0.02, stand),
      happy: t < 13.1 ? 0.5 : 0, frown: t < 13.1 ? 0 : 0.65,
      surprise: pulse(t, 13.1, 13.5, 14.6, 15.4), alert: 0.85, gaze: 0.4,
      footL: [-0.3, lerp(0.3, 0.02, stand), 0.42], footR: [0.3, lerp(0.3, 0.02, stand), 0.42],
      gripR: t < 13.2 ? [0.58, 1.42, 0.62] : [0.88, 1.72, 0.4],
      gripL: t < 13.2 ? [-0.58, 1.42, 0.62] : [-0.55, 1.25, 0.45],
    });
    if (flood > 0.05) {
      bubblesSea.visible = true;
      bubblesSea.userData.update(t * 2.2, V3(-1.2, 20.25, 0.9), 0.7, 3.4, 2.2);
    }
  } else if (t < 18.0) {
    // L8: sinking exterior — hull only, NO characters on/outside the ship.
    showSurface(false);
    seabed.group.visible = true;
    for (const c of skySea) c.visible = false;
    const sink = seg(t, 16.25, 17.75);
    const landed = sink > 0.94;
    setSeabedFloor(landed);            // only ONE ship: wreck appears on landing
    if (seabedParts['depth-ruler']) seabedParts['depth-ruler'].visible = landed;
    surface.dawnShip.visible = !landed;
    dawnPivot.position.y = lerp(32.2, 6.1, sink);
    dawnPivot.rotation.z = lerp(0, -0.1, sink);
    dawnPivot.rotation.x = lerp(0, 0.045, sink);
    bubblesSea.visible = true;
    bubblesSea.userData.update(t, V3(0, dawnPivot.position.y - 3.4, 3.4), 6.5, 13, 1.6);
  } else if (t < 20.4) {
    // L9: depth ruler exterior — wreck + digits, porthole glow only.
    seabed.group.visible = true;
    const count = Math.round(seg(t, 18.25, 19.8) * 100);
    depthReadout.visible = true;
    depthReadout.position.set(2.7, 21.8, 13);
    depthReadout.scale.setScalar(1.25);
    depthReadout.userData.set(count);
    unitTile.visible = true;
    unitTile.position.set(2.7, 20.15, 13);
    unitTile.scale.setScalar(1.25);
    bubblesSea.visible = true;
    bubblesSea.userData.update(t, V3(-2, 1, 4), 16, 12, 0.8);
  } else if (t < 38.25) {
    // L10-L18: air pocket mechanism. air 1 -> 0, bottle full -> 1/4.
    showPocket();
    const air = t < 32.8 ? lerp(0.92, 0.78, seg(t, 20.5, 32.8))
      : t < 34.6 ? lerp(0.78, 0.48, seg(t, 32.8, 34.2))
      : t < 36.0 ? lerp(0.48, 0.24, seg(t, 34.6, 35.6))
      : lerp(0.24, 0.05, seg(t, 36.0, 37.9));
    const waterDy = lerp(0.22, -0.06, air);
    setPocketWater(waterDy);
    gaugeMarker.position.y = 10.82 + waterDy;
    const bottleLevel = t < 30.1 ? 1 : t < 32.8 ? lerp(1, 0.82, seg(t, 30.1, 32.3))
      : t < 34.6 ? lerp(0.82, 0.68, seg(t, 32.8, 34.2))
      : lerp(0.68, 0.3, seg(t, 34.6, 37.9));
    setBottleLevel(bottleLevel);
    bottle.visible = true;
    dayTiles.visible = t >= 32.8;
    dayTiles.position.set(-2.35, 12.02, -1.12);   // wall-mounted upper left, clear of crates
    dayTiles.scale.setScalar(0.62);
    const curDay = t < 34.6 ? 0 : 1;             // one tile: ARAW 1, then ARAW 2
    dayTiles.userData.tiles.forEach((tile, i) => {
      tile.visible = i === curDay;
      tile.position.x = 0;
      const dayStart = [32.95, 34.75, 99][i];
      tile.userData.flip(seg(t, dayStart, dayStart + 0.55), i + 1);
    });
    const dark = pulse(t, 27.9, 28.25, 29.85, 30.2);
    const cold = seg(t, 29.0, 29.6);
    icePatch.visible = cold > 0.02;
    icePatch.position.set(-2.75, 11.45, -1.5);
    icePatch.userData.grow(cold);
    beamVent.visible = dark < 0.7;
    beamVent.userData.aim(V3(0.7, 12.35, -0.7), V3(-0.9, 10.95, 0.1), 1.0);
    beamVent.material.opacity = 0.07 * (1 - dark) *
      (t > 32.8 && t < 35.6 ? 0.55 + 0.45 * Math.sin((t - 32.8) * 2.4) : 1);
    // breath fog: thicker when cold, faster/shallower as air runs out
    breathFog.visible = true;
    const breathRate = air < 0.25 ? 0.85 : 0.34;
    if (dark > 0.02) { // Madilim/Malamig beat: gloom, face still readable
      renderer.toneMappingExposure *= 1 - dark * 0.42;
      faceFill.intensity = 14 - dark * 8;
    }
    const pos = pocketHarrison(t, air, {
      happy: 0, frown: Math.min(1, 0.55 + (1 - air) * 0.35 + dark * 0.45 + cold * 0.2),
      surprise: t < 23 ? 0.4 : 0.2 + dark * 0.55, alert: 0.85,
      gaze: t > 25.8 && t < 27.5 ? 0.75 : 0.3,
      nod: 0.1 + (1 - air) * 0.14 + (t > 34.6 ? Math.sin(t * 1.4) * 0.05 : 0),
      yaw: 0.1,
    }, t >= 30.1 && t < 32.8
      ? { R: [0.52, 1.98, 0.52], L: [-0.3, 1.78, 0.55] }   // lifts bottle, sips, re-caps
      : t >= 36.0
        ? { R: [0.62, 1.9, 0.48], L: [-0.55, 1.02, 0.42] } // hook-mirror grip
        : { R: [0.68, 1.3, 0.5], L: [-0.52, 1.0, 0.44] });
    if (t >= 30.1 && t < 32.8 && bottleCap)
      bottleCap.rotation.y = Math.sin(seg(t, 30.6, 32.0) * Math.PI) * 2.4;
    if (cold > 0.1) { // visible shiver, seat contact kept
      harrison.root.position.x += Math.sin(t * 26) * 0.03 * cold;
      harrison.root.position.y += Math.abs(Math.sin(t * 21)) * 0.014 * cold;
    }
    breathFog.position.set(pos.x + 0.05, pos.y + 1.34, 0.85);
    breathFog.userData.update((t * breathRate) % 1, 0.22 + cold * 0.3);
    // bubble leak under the door, steadier as air runs out
    bubblesLeak.visible = t > 25.8;
    bubblesLeak.userData.update(t, V3(2.35, 8.55, 0.5), 2.1, 0.5, 0.7 + (1 - air) * 1.6);
    if (t >= 20.5 && t < 22.9) {
      // door shove verb: lean + both hands push toward door side
      harrison.root.position.x += Math.sin(seg(t, 21.0, 22.4) * Math.PI) * 0.22;
    }
  } else if (t < 43.0) {
    // L19-L20: rescue boat, divers on gunwale, masks down, torch check.
    showSurface(true);
    const maskDown = seg(t, 41.0, 41.9);
    for (const kit of [kit1, kit2]) {
      kit.mask.position.y = lerp(0.44, 0.025, maskDown);
      kit.mask.position.z = lerp(0.26, 0.19, maskDown);
      kit.mask.rotation.x = lerp(-0.85, 0, maskDown);
    }
    place(bruno, -1.95, 31.4, 0.1, 0.98, 0.12, {
      t, happy: 0.15, frown: 0.35, alert: 0.8, gaze: 0.4,
      gripR: [0.66, 1.3, 0.45], gripL: [-0.62, 1.15, 0.4],
    });
    place(vera, -3.35, 31.4, 0.65, 0.96, 0.14, {
      t, happy: 0.1, frown: 0.4, alert: 0.85, gaze: 0.45,
      gripR: [0.7, 1.42, 0.45], gripL: [-0.6, 1.12, 0.38],
    });
    const shake = t > 41.9 ? Math.sin((t - 41.9) * 3.4) * 0.16 * (1 - seg(t, 42.3, 42.7)) : 0;
    place(diver1, 2.45, 31.4, 0.72, 1.0, 0.14, {
      t, bounce: -0.2, happy: 0.05, frown: 0.45, alert: 0.95, yaw: 0.14 + shake,
      footL: [-0.32, 0.02, 0.34], footR: [0.32, 0.02, 0.34],
      gripR: [0.74, 1.5, 0.55], gripL: [-0.58, 1.2, 0.42],
    });
    place(diver2, 1.05, 31.4, 0.82, 0.95, 0.1, {
      t, bounce: -0.2, happy: 0.05, frown: 0.45, alert: 0.95, yaw: 0.1 - shake,
      footL: [-0.32, 0.02, 0.34], footR: [0.32, 0.02, 0.34],
      gripR: [0.72, 1.46, 0.52], gripL: [-0.56, 1.18, 0.4],
    });
    foldedBags.forEach((bag, i) => {
      bag.visible = t > 40.9;
      bag.position.set(-0.6 + i * 1.7, 31.42, 1.12);
      bag.rotation.y = 0.15 - i * 0.2;
    });
    if (t > 41.3) {
      aimTorch(beamTorch1, diver1, V3(4.6, 32.6, 5.5), 1.15, spotTorch);
      aimTorch(beamTorch2, diver2, V3(2.8, 32.4, 5.5), 1.0, null);
    }
  } else if (t < 45.3) {
    // L21: divers descend in open water beside the ruler, clear of hull.
    seabed.group.visible = true;
    const down = seg(t, 43.05, 44.9);
    const y1 = lerp(27.5, 13.5, down), y2 = lerp(28.6, 15.2, down);
    setSeabedFloor(y1 < 15);   // sand/wreck only near the bottom
    swimPose(diver1, t, 5.1, y1, 3.6, 0.98, -0.12, { frown: 0.4, gaze: 0.1 });
    swimPose(diver2, t + 0.4, 6.5, y2, 3.1, 0.93, -0.18, { frown: 0.4, gaze: 0.1 });
    aimTorch(beamTorch1, diver1, V3(2.2, y1 - 2.6, 1.2), 1.7, spotTorch);
    aimTorch(beamTorch2, diver2, V3(3.6, y2 - 2.4, 1.0), 1.45, null);
    bubblesDiver.visible = true;
    bubblesDiver.userData.update(t, V3(5.6, y1 + 1.9, 3.6), 3.4, 1.7, 1.3);
  } else if (t < 47.6) {
    // L22: four covered forms, counter 1-2-3-4, kapitan removes cap.
    showSurface(true);
    coveredForms.forEach((form, i) => {
      form.visible = true;
      form.position.set(-2.85 + i * 1.72, 31.5, 1.05);
      form.rotation.y = Math.PI / 2 + (i % 2 ? 0.03 : -0.03);
      form.scale.setScalar(0.82);
    });
    const n = 1 + Math.floor(seg(t, 45.7, 46.9) * 3.99);
    bodyReadout.visible = true;
    bodyReadout.position.set(0.1, 33.62, 1.4);
    bodyReadout.scale.setScalar(0.72);
    bodyReadout.userData.set(clamp(n, 1, 4));
    const capOff = seg(t, 46.5, 47.1);
    if (bruno.headwear) bruno.headwear.visible = capOff < 0.5;
    capProp.visible = capOff >= 0.5;
    place(bruno, 3.2, 31.4, 0.95, 0.98, 0.1, {
      t, happy: 0, frown: 0.85, alert: 0.6, nod: 0.22, gaze: 0.05,
      gripR: [0.6, 1.05, 0.4],
      gripL: capOff < 0.5 ? [-0.45, 2.05, 0.3] : [-0.5, 1.15, 0.5],
    });
    place(vera, -3.7, 31.4, 0.9, 0.96, 0.16, {
      t, happy: 0, frown: 0.8, alert: 0.6, nod: 0.2, gaze: 0.05,
      gripR: [0.55, 1.0, 0.4], gripL: [-0.55, 1.0, 0.4],
    });
  } else if (t < 50.2) {
    // L23: lead diver inside corridor, swimming toward camera, torch sweep.
    interior.group.visible = true; interior.corridor.visible = true;
    corridorFrame.visible = true;
    const adv = seg(t, 47.7, 49.9);
    const dx = lerp(2.9, 0.55, adv);
    beamTorch1.material.opacity = 0.3;
    swimPose(diver1, t, dx, 15.08, 0.3, 1.0, 0.16, {
      frown: 0.35, surprise: 0.3, gaze: 0.55, yaw: 0.22,
      gripR: [0.8, 1.56, 0.55], gripL: [-0.62, 1.22, 0.4],
    });
    const sweepX = 3.4 + Math.sin(t * 1.5) * 1.5;
    aimTorch(beamTorch1, diver1, V3(sweepX, 15.55 + Math.sin(t * 2.1) * 0.35, -1.1), 1.5, spotTorch);
    bubblesDiver.visible = true;
    bubblesDiver.userData.update(t, V3(dx + 0.2, 16.8, 0.5), 1.6, 0.9, 1.2);
  } else if (t < 60.7) {
    // L24-L28: hand in the dark -> held -> grips back -> alive.
    showPocket();
    const air = lerp(0.08, 0.3, seg(t, 57.3, 58.6));
    setPocketWater(lerp(0.14, 0.02, seg(t, 57.3, 58.6)));
    gaugeMarker.position.y = 10.96;
    bottle.visible = true;
    setBottleLevel(0.28);
    const squeeze = seg(t, 56.5, 57.3);
    const shock = pulse(t, 57.15, 57.45, 58.0, 58.7);
    const alive = seg(t, 59.0, 59.8);
    if (t < 54.7) { // hand-in-the-dark gloom; torch pool carries the hand
      renderer.toneMappingExposure *= 0.72;
      faceFill.intensity = 6;
      beamTorch1.material.opacity = 0.32;
    }
    // Harrison: right hand rests on door post, then grips diver's hand.
    pocketHarrison(t, air, {
      happy: alive * 0.75, frown: 0.6 - alive * 0.5,
      surprise: 0.3 + shock * 0.3, alert: 0.9, gaze: 0.55,
      nod: 0.14 - alive * 0.1, yaw: 0.22,
    }, {
      R: [0.85, 1.74, 0.72],
      L: [-0.58, 1.28, 0.5], // bottle stays gripped in the other hand
    });
    harrison.pose({ t, blink: blinkAt(t), happy: alive * 0.75,
      frown: 0.6 - alive * 0.5, surprise: 0.3 + shock * 0.3, alert: 0.9,
      grip: 0.55 + squeeze * 0.45, bounce: -0.239, lean: 0.05,
      nod: 0.14 - alive * 0.1, yaw: 0.22, gaze: 0.55,
      footL: [-0.34, 0.34, 0.46], footR: [0.34, 0.34, 0.46],
      gripR: [0.85, 1.74, 0.72], gripL: [-0.58, 1.28, 0.5] });
    // Diver in the pocket water beside him (interior shot, front-facing).
    const reach = seg(t, 54.7, 55.5);
    const diverX = lerp(1.75, 0.62, seg(t, 50.2, 54.7)) + shock * 0.22;
    const thumbsUp = seg(t, 59.05, 59.5);
    swimPose(diver1, t, diverX, 9.42, 0.62, 0.98, -0.14, {
      happy: alive * 0.8, frown: t < 57.2 ? 0.65 : 0.1,
      surprise: 0.25 + shock * 0.75, alert: 1, gaze: 0.2, yaw: -0.18,
      gripL: [lerp(-0.55, -0.85, reach), lerp(1.2, 1.98, reach), 0.65], // meets Harrison's hand at centre
      gripR: thumbsUp > 0.5 ? [0.55, 2.15, 0.45] : [0.76, 1.5, 0.55],
    }, 0.55);
    handProp.visible = t >= 50.2 && t < 60.4;
    handProp.position.set(-0.1, 11.22, 0.88);
    handProp.rotation.z = -0.15 + squeeze * 0.1;
    claspProp.visible = t >= 55.2 && t < 60.4;
    claspProp.position.set(-0.08, 11.24, 0.92);
    const squeezePulse = 1 + Math.sin(seg(t, 56.5, 57.3) * Math.PI) * 0.16;
    claspProp.scale.setScalar(squeezePulse);
    handProp.scale.setScalar(2 - squeezePulse);
    slate.visible = t >= 52.3 && t < 60.4;
    slate.position.set(diverX + 1.02, 10.05, 0.95);  // small, beside diver, never blocking grip
    slate.rotation.set(-0.08, 0.1, 0.04);
    slate.scale.setScalar(0.4);
    if (t >= 59.0) slate.userData.setCheck(); else slate.userData.setDigit(5);
    const wob = shock * Math.sin(t * 22) * 0.35;
    aimTorch(beamTorch1, diver1,
      V3(-0.1 + wob, 11.16 + wob * 0.5, 0.6), t < 54.7 ? 0.62 : 0.95 + shock * 0.5, spotTorch);
    bubblesDiver.visible = shock > 0.05 || t > 59;
    bubblesDiver.userData.update(t, V3(diverX, 11.2, 0.8), 1.5, 0.8, 1.8);
    breathFog.visible = alive > 0.2;
    breathFog.position.set(-0.82, 10.92, 0.9);
    breathFog.userData.update((t * 0.4) % 1, alive * 0.3);
  } else if (t < 63.3) {
    // L29: ascent in open water beside ruler (clear gap from hull),
    // depth counts down, day tiles flip past.
    seabed.group.visible = true;
    const up = seg(t, 60.75, 62.9);
    const y = lerp(11.5, 26.8, up);
    setSeabedFloor(y < 14.5);   // water column + ruler above, sand only at bottom
    regulator.visible = true;
    bottle.visible = true;
    setBottleLevel(0.28);
    swimPose(diver1, t, 5.9, y, 3.6, 0.98, -0.1, {
      happy: 0.7, frown: 0.05, surprise: 0.2, gaze: 0.5,
      gripL: [-0.95, 1.45, 0.45], gripR: [0.74, 1.52, 0.55],
    });
    place(harrison, 4.55, y - 0.15, 3.75, 0.94, 0.1, {
      t, bounce: -0.12, happy: 0.65, frown: 0.1, surprise: 0.3, alert: 0.8,
      gaze: 0.55, yaw: 0.18, grip: 0.92,
      footL: [-0.3, 0.3 + Math.sin(t * 4.6) * 0.14, 0.05],
      footR: [0.32, 0.3 - Math.sin(t * 4.6) * 0.14, 0.05],
      gripR: [0.92, 1.5, 0.45],   // grips the diver
      gripL: [-0.58, 1.3, 0.5],   // still holding the bottle
    });
    aimTorch(beamTorch1, diver1, V3(7.6, y + 3.4, 1.5), 1.5, spotTorch);
    depthReadout.visible = true;
    depthReadout.position.set(3.35, y + 3.3, 4.6);
    depthReadout.scale.setScalar(0.9);
    depthReadout.userData.set(Math.round(lerp(100, 0, up)));
    dayTiles.visible = true;
    dayTiles.scale.setScalar(0.42);
    dayTiles.userData.tiles.forEach((tile, i) => {
      // Foreground tiles pass downward one at a time as they ascend past
      // the three days; never a floating row in mid-water.
      const pass = seg(t, 60.95 + i * 0.62, 61.55 + i * 0.62);
      tile.visible = pass > 0.02 && pass < 0.98;
      tile.position.x = 0;
      dayTiles.position.set(1.7, camPos.y + lerp(3.4, -3.4, pass), 7.2);
      tile.userData.flip(seg(t, 61.15 + i * 0.5, 61.6 + i * 0.5), i + 1);
    });
    bubblesDiver.visible = true;
    bubblesDiver.userData.update(t, V3(5.2, y + 1.9, 3.8), 3.6, 1.8, 1.5);
  } else {
    // L30: surface payoff — blanket, bottle beside him, covered forms
    // respectfully behind, smile to camera, held final frame.
    showSurface(true);
    rescueBench.visible = true;
    coveredForms.forEach((form, i) => {
      form.visible = true;
      form.position.set(-3.1 + i * 1.55, 31.42, -0.85);
      form.rotation.y = Math.PI / 2;
      form.scale.setScalar(0.74);
    });
    deckBottle.visible = true;
    deckBottle.position.set(0.95, 32.02, 1.58); deckBottle.scale.setScalar(2.3);
    blanket.visible = true;
    blanket.position.set(0.2, 32.98, 0.8);   // yoke below chin, panels over shoulders
    blanket.rotation.y = 0;
    blanket.scale.set(0.82, 0.92, 0.92);
    const smile = seg(t, 64.6, 65.6);
    place(harrison, 0.2, 31.62, 0.9, 0.96, 0.06, {
      t, bounce: -0.21, happy: 0.45 + smile * 0.55, frown: 0,
      surprise: 0.12, alert: 0.55, gaze: 0.6, yaw: 0.06, nod: 0.04,
      footL: [-0.32, 0.02, 0.52], footR: [0.32, 0.02, 0.52],
      gripR: [0.62, 1.12, 0.52], gripL: [-0.6, 1.1, 0.52],
    });
    place(diver1, 1.65, 31.4, 0.85, 0.98, -0.12, {
      t, happy: 0.85, frown: 0, alert: 0.6, gaze: 0.5, yaw: -0.14,
      gripR: [0.68, 1.95, 0.45], gripL: [-0.58, 1.15, 0.42],
    });
    place(diver2, -1.25, 31.4, 1.18, 0.94, 0.12, {
      t, happy: 0.85, frown: 0, alert: 0.6, gaze: 0.5,
      gripR: [0.66, 1.8, 0.45], gripL: [-0.56, 1.12, 0.4],
    });
    place(bruno, -2.2, 31.4, 0.95, 0.98, 0.14, {
      t, happy: 0.9, frown: 0, alert: 0.55, gaze: 0.5,
      bounce: Math.abs(Math.sin(t * 2.6)) * 0.035,
      gripR: [0.66, 1.35, 0.45], gripL: [-0.6, 1.18, 0.42],
    });
    place(vera, 2.45, 31.4, 0.95, 0.96, -0.1, {
      t, happy: 0.85, frown: 0, alert: 0.6, gaze: 0.5, yaw: -0.1,
      gripR: [0.66, 1.7, 0.45], gripL: [-0.58, 1.14, 0.4],
    });
  }

  // caption: 1-3 words from imported data, defensive if empty
  let text = '';
  for (const c of CAPTIONS) if (t >= c.start && t < c.end) { text = c.text; break; }
  if (captionEl.textContent !== text) captionEl.textContent = text;

  renderer.render(scene, camera);
}

window.__setTime = setTime;
// Profiling hook (read-only): draw calls / triangles / visible meshes.
window.__stats = () => {
  let visibleMeshes = 0, totalMeshes = 0, outlines = 0;
  scene.traverse((o) => {
    if (!o.isMesh) return;
    totalMeshes++;
    if (o.name === 'ink-outline') outlines++;
    let vis = true;
    for (let p = o; p; p = p.parent) if (!p.visible) { vis = false; break; }
    if (vis) visibleMeshes++;
  });
  return {
    calls: renderer.info.render.calls,
    triangles: renderer.info.render.triangles,
    programs: renderer.info.programs ? renderer.info.programs.length : -1,
    geometries: renderer.info.memory.geometries,
    textures: renderer.info.memory.textures,
    visibleMeshes, totalMeshes, outlines,
  };
};
window.__renderer = renderer;
const startT = Number(new URLSearchParams(location.search).get('t')) || 0;
setTime(startT);
window.__ready = true;
