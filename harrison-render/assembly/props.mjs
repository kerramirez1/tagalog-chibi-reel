// Assembly-only geometry props: seven-segment digits, counter/day tiles,
// covered forms, blanket, ladle, newspaper, beams, bubbles, breath fog.
// Real 3D geometry + code materials only. No canvas art anywhere.
import * as THREE from 'three';

export const std = (color, extra = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.62, metalness: 0.02, ...extra });

function mesh(parent, geo, mat, x = 0, y = 0, z = 0, name = '') {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  if (name) m.name = name;
  parent.add(m);
  return m;
}
export const box = (p, w, h, d, mat, x, y, z, name) =>
  mesh(p, new THREE.BoxGeometry(w, h, d), mat, x, y, z, name);
export const ball = (p, r, mat, x, y, z, name) =>
  mesh(p, new THREE.SphereGeometry(r, 18, 13), mat, x, y, z, name);
export const cyl = (p, rt, rb, h, mat, x, y, z, name, seg = 18) =>
  mesh(p, new THREE.CylinderGeometry(rt, rb, h, seg), mat, x, y, z, name);

// ---- seven-segment digit (geometry only) ---------------------------------
const SEG = {
  0: [1, 1, 1, 1, 1, 1, 0], 1: [0, 1, 1, 0, 0, 0, 0],
  2: [1, 1, 0, 1, 1, 0, 1], 3: [1, 1, 1, 1, 0, 0, 1],
  4: [0, 1, 1, 0, 0, 1, 1], 5: [1, 0, 1, 1, 0, 1, 1],
  6: [1, 0, 1, 1, 1, 1, 1], 7: [1, 1, 1, 0, 0, 0, 0],
  8: [1, 1, 1, 1, 1, 1, 1], 9: [1, 1, 1, 1, 0, 1, 1],
};
// segment layout: a top, b upper-right, c lower-right, d bottom,
// e lower-left, f upper-left, g middle. Unit digit: w 0.62, h 1.1.
const SEG_POS = [
  [0, 0.52, 0.56, 0.13], [0.28, 0.27, 0.13, 0.46], [0.28, -0.27, 0.13, 0.46],
  [0, -0.52, 0.56, 0.13], [-0.28, -0.27, 0.13, 0.46], [-0.28, 0.27, 0.13, 0.46],
  [0, 0, 0.56, 0.13],
];
export function makeDigit(color = 0xffe9a8) {
  const g = new THREE.Group();
  const on = std(color, { emissive: color, emissiveIntensity: 0.95, roughness: 0.4 });
  const off = std(0x24333a, { roughness: 0.8 });
  const segs = SEG_POS.map(([x, y, w, h]) => box(g, w, h, 0.09, off, x, y, 0, 'digitSeg'));
  g.userData.set = (n) => {
    const bits = SEG[Math.max(0, Math.min(9, Math.round(n)))] || SEG[0];
    segs.forEach((s, i) => { s.material = on; s.visible = !!bits[i]; });
  };
  g.userData.blank = () => segs.forEach((s) => { s.visible = false; });
  g.userData.set(0);
  return g;
}
// Multi-digit readout on a dark plate. set(value, pad) right-aligns.
export function makeReadout(digits = 3, plateColor = 0x17323e, digitColor = 0xffe9a8) {
  const g = new THREE.Group();
  const w = digits * 0.78 + 0.35;
  box(g, w, 1.5, 0.14, std(plateColor, { roughness: 0.5 }), 0, 0, -0.08, 'readoutPlate');
  box(g, w + 0.12, 0.14, 0.18, std(0xf2a516), 0, 0.8, -0.08, 'readoutTrim');
  box(g, w + 0.12, 0.14, 0.18, std(0xf2a516), 0, -0.8, -0.08, 'readoutTrim');
  const ds = [];
  for (let i = 0; i < digits; i++) {
    const d = makeDigit(digitColor);
    d.position.set((i - (digits - 1) / 2) * 0.78, 0, 0.02);
    g.add(d); ds.push(d);
  }
  g.userData.set = (value) => {
    const s = String(Math.max(0, Math.round(value))).padStart(digits, ' ');
    ds.forEach((d, i) => (s[i] === ' ' ? d.userData.blank() : d.userData.set(+s[i])));
  };
  g.userData.set(0);
  return g;
}
// Flip tile: plate that rotates on its top hinge; digit swaps mid-flip.
export function makeFlipTile(digitColor = 0xfff3d6) {
  const g = new THREE.Group();
  box(g, 1.7, 2.0, 0.16, std(0x8a4b1d, { roughness: 0.7 }), 0, 0, -0.12, 'tileFrame');
  const hinge = new THREE.Group();
  hinge.position.set(0, 0.82, 0);
  g.add(hinge);
  const plate = box(hinge, 1.42, 1.64, 0.09, std(0x1d4e5e, { roughness: 0.45 }), 0, -0.82, 0, 'tilePlate');
  const digit = makeDigit(digitColor);
  digit.scale.setScalar(1.25);
  digit.position.set(0, -0.82, 0.08);
  hinge.add(digit);
  // hinge knuckles + side posts
  for (const x of [-0.55, 0, 0.55]) {
    const k = cyl(g, 0.09, 0.09, 0.34, std(0xd8b25a, { metalness: 0.5, roughness: 0.35 }), x, 0.82, 0.02, 'tileHinge');
    k.rotation.z = Math.PI / 2;
  }
  g.userData.hinge = hinge;
  g.userData.plate = plate;
  g.userData.set = (n) => digit.userData.set(n);
  // flip: 0..1 progress, digit for `next` appears after halfway.
  g.userData.flip = (p, next) => {
    hinge.rotation.x = -Math.sin(Math.min(1, Math.max(0, p)) * Math.PI) * 1.15;
    if (p >= 0.5) digit.userData.set(next);
  };
  return g;
}
// Row of day tiles (ARAW 1/2/3 as three flip tiles side by side).
export function makeDayTiles() {
  const g = new THREE.Group();
  const tiles = [1, 2, 3].map((n, i) => {
    const t = makeFlipTile();
    t.position.x = (i - 1) * 1.95;
    t.userData.set(n);
    t.scale.setScalar(0.82);
    g.add(t);
    return t;
  });
  g.userData.tiles = tiles;
  return g;
}

// ---- covered form (respectful sheet over a stretcher) --------------------
export function makeCoveredForm(sheetColor = 0xe8e2d2) {
  const g = new THREE.Group();
  const sheet = std(sheetColor, { roughness: 0.92 });
  const sheetShade = std(new THREE.Color(sheetColor).multiplyScalar(0.82), { roughness: 0.95 });
  // stretcher rails + legs
  for (const z of [-0.34, 0.34]) {
    const rail = cyl(g, 0.045, 0.045, 2.7, std(0x9aa4a8, { metalness: 0.55, roughness: 0.35 }), 0, 0.34, z, 'stretcherRail');
    rail.rotation.z = Math.PI / 2;
  }
  for (const x of [-1.05, 1.05]) for (const z of [-0.3, 0.3])
    cyl(g, 0.035, 0.035, 0.34, std(0x6d777c, { metalness: 0.5 }), x, 0.17, z, 'stretcherLeg');
  box(g, 2.45, 0.09, 0.78, std(0x2e6e5e, { roughness: 0.85 }), 0, 0.4, 0, 'stretcherBed');
  // sheet: capsule-ish body with a head-end rise, drape skirt with sag folds
  const body = ball(g, 0.5, sheet, 0.1, 0.62, 0, 'coveredSheet');
  body.scale.set(2.35, 0.62, 0.78);
  const head = ball(g, 0.34, sheet, -0.95, 0.68, 0, 'coveredSheetHead');
  head.scale.set(1.05, 0.78, 0.92);
  const feet = ball(g, 0.3, sheetShade, 1.12, 0.6, 0, 'coveredSheetFeet');
  feet.scale.set(0.8, 0.66, 0.8);
  for (let i = 0; i < 7; i++) {
    const x = -1.05 + i * 0.35;
    const fold = box(g, 0.16, 0.34, 0.05, i % 2 ? sheet : sheetShade, x, 0.42, 0.4, 'sheetFold');
    fold.rotation.x = 0.16;
    const fold2 = box(g, 0.16, 0.34, 0.05, i % 2 ? sheetShade : sheet, x, 0.42, -0.4, 'sheetFold');
    fold2.rotation.x = -0.16;
  }
  return g;
}
// Folded body bag (flat, clearly empty) + recovery stretcher board.
export function makeFoldedBag(color = 0x27313a) {
  const g = new THREE.Group();
  const mat = std(color, { roughness: 0.9 });
  box(g, 1.5, 0.14, 0.62, mat, 0, 0.07, 0, 'foldedBag');
  box(g, 1.1, 0.12, 0.55, std(new THREE.Color(color).multiplyScalar(1.25), { roughness: 0.9 }), -0.1, 0.19, 0, 'foldedBagTop');
  for (const x of [-0.45, 0.05, 0.5]) box(g, 0.09, 0.3, 0.66, std(0xf2a516), x, 0.13, 0, 'bagStrap');
  return g;
}

// ---- blanket drape over shoulders: flat front/back panels + shoulder
// yoke + side folds, hem below the chin. Reads as cloth over shoulders,
// never as a cone/dress covering the body.
export function makeBlanket(color = 0xc94f38) {
  const g = new THREE.Group();
  const mat = std(color, { roughness: 0.95, side: THREE.DoubleSide });
  const shade = std(new THREE.Color(color).multiplyScalar(0.78), { roughness: 0.95, side: THREE.DoubleSide });
  const trim = std(0xf2d492, { roughness: 0.95 });
  // Shoulder yoke across the top (below chin height at placement).
  const yoke = box(g, 1.28, 0.16, 0.78, mat, 0, 0, 0, 'blanketYoke');
  yoke.rotation.x = 0.06;
  box(g, 1.34, 0.09, 0.84, trim, 0, 0.09, 0, 'blanketCollar');
  // Front panel hanging flat over the chest, slight outward tilt at hem.
  for (const sd of [-1, 1]) {
    const half = box(g, 0.62, 1.02, 0.09, sd < 0 ? mat : shade, sd * 0.29, -0.56, 0.42, 'blanketFront');
    half.rotation.set(0.1, sd * -0.22, sd * 0.04);
  }
  const back = box(g, 1.18, 1.06, 0.1, shade, 0, -0.58, -0.42, 'blanketBack');
  back.rotation.x = -0.08;
  // Side panels angled from shoulder to hip.
  for (const sd of [-1, 1]) {
    const side = box(g, 0.1, 0.92, 0.72, sd < 0 ? shade : mat, sd * 0.62, -0.5, 0, 'blanketSide');
    side.rotation.z = sd * 0.1;
  }
  // Vertical fold ridges on the front panel + hem stripe + fringe.
  for (let i = 0; i < 5; i++) {
    const fold = box(g, 0.07, 0.94, 0.05, i % 2 ? shade : mat,
      -0.44 + i * 0.22, -0.56, 0.47, 'blanketFold');
    fold.rotation.x = 0.1;
  }
  box(g, 1.2, 0.1, 0.12, trim, 0, -1.05, 0.45, 'blanketHem');
  for (let i = 0; i < 7; i++)
    box(g, 0.05, 0.14, 0.04, -0.5 + i * 0.17, -1.16, 0.46, trim, 'blanketFringe');
  return g;
}

// ---- ladle + pot lid (deck cook beat) ------------------------------------
export function makeLadle() {
  const g = new THREE.Group();
  const steel = std(0xc9d4d8, { metalness: 0.65, roughness: 0.3 });
  const handle = cyl(g, 0.028, 0.028, 0.85, steel, 0, 0.3, 0, 'ladleHandle');
  handle.rotation.z = 0.5;
  const cup = ball(g, 0.17, steel, -0.24, -0.08, 0, 'ladleCup');
  cup.scale.set(1, 0.55, 1);
  const soup = ball(g, 0.145, std(0xf28c28, { roughness: 0.35 }), -0.24, -0.045, 0, 'ladleSoup');
  soup.scale.set(1, 0.32, 1);
  ball(g, 0.05, std(0x8a4b1d), 0.2, 0.68, 0, 'ladleKnob');
  return g;
}
export function makePotLid() {
  const g = new THREE.Group();
  const steel = std(0xb9c8cc, { metalness: 0.6, roughness: 0.32 });
  const lid = cyl(g, 0.42, 0.46, 0.09, steel, 0, 0, 0, 'potLid', 26);
  lid.rotation.x = 0.35;
  ball(g, 0.09, std(0x33302c), 0, 0.12, -0.05, 'potLidKnob');
  return g;
}
export function makeSoupPot() {
  const g = new THREE.Group();
  const steel = std(0xaebfc4, { metalness: 0.6, roughness: 0.35 });
  cyl(g, 0.52, 0.46, 0.62, steel, 0, 0.31, 0, 'soupPot', 26);
  const soup = cyl(g, 0.48, 0.48, 0.05, std(0xf28c28, { roughness: 0.3 }), 0, 0.6, 0, 'soupSurface', 26);
  soup.castShadow = false;
  for (const s of [-1, 1]) {
    const h = mesh(g, new THREE.TorusGeometry(0.14, 0.035, 8, 18, Math.PI), steel, s * 0.54, 0.48, 0, 'potHandle');
    h.rotation.z = s * -Math.PI / 2;
  }
  return g;
}

// ---- newspaper (two leaves, headline bars as geometry) -------------------
export function makeNewspaper() {
  const g = new THREE.Group();
  const paper = std(0xf4ecd8, { roughness: 0.95, side: THREE.DoubleSide });
  const ink = std(0x2c2c30, { roughness: 0.9 });
  for (const s of [-1, 1]) {
    const leaf = new THREE.Group();
    leaf.rotation.y = s * 0.32;
    g.add(leaf);
    box(leaf, 0.78, 1.0, 0.025, paper, s * 0.39, 0, 0, 'newsLeaf');
    box(leaf, 0.62, 0.13, 0.03, ink, s * 0.39, 0.36, 0.012, 'newsHeadline');
    for (let r = 0; r < 5; r++)
      box(leaf, 0.6 - (r % 2) * 0.14, 0.045, 0.03, std(0x8b8578), s * 0.39, 0.16 - r * 0.14, 0.012, 'newsLine');
    box(leaf, 0.3, 0.24, 0.03, std(0x7fa8b8), s * 0.3, -0.32, 0.012, 'newsPhoto');
  }
  return g;
}

// ---- light beam cone (light itself: no ink outline, name has 'beam') -----
export function makeBeam(color = 0xfff2c4, opacity = 0.16) {
  const geo = new THREE.ConeGeometry(1, 1, 26, 1, true);
  geo.translate(0, -0.5, 0); // apex at origin, opens toward -Y
  const mat = new THREE.MeshBasicMaterial({
    color, transparent: true, opacity, depthWrite: false,
    blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
  });
  const m = new THREE.Mesh(geo, mat);
  m.name = 'beamCone';
  m.renderOrder = 6;
  m.castShadow = false; m.receiveShadow = false;
  // aim(from, to, radius): place apex at from, base toward to.
  m.userData.aim = (from, to, radius) => {
    const dir = new THREE.Vector3().subVectors(to, from);
    const len = Math.max(0.01, dir.length());
    m.position.copy(from);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir.normalize());
    m.scale.set(radius, len, radius);
  };
  return m;
}

// ---- bubble stream (instanced hard spheres, deterministic in t) ----------
export function makeBubbles(count = 46, color = 0xcdf2f6) {
  const geo = new THREE.SphereGeometry(1, 10, 8);
  const mat = std(color, { transparent: true, opacity: 0.78, roughness: 0.15, depthWrite: false });
  const inst = new THREE.InstancedMesh(geo, mat, count);
  inst.name = 'bubbleStream';
  inst.castShadow = false; inst.receiveShadow = false;
  inst.renderOrder = 4;
  const seeds = Array.from({ length: count }, (_, i) => {
    const h = Math.sin(i * 127.1 + 311.7) * 43758.5453;
    const f = (n) => { const v = Math.sin(i * n + n) * 24634.63; return v - Math.floor(v); };
    return { x: f(12.9) - 0.5, z: f(78.2) - 0.5, ph: f(37.7), sp: 0.55 + f(91.3) * 0.8, r: 0.035 + f(53.1) * 0.075, wob: 2 + f(17.3) * 4 };
  });
  const dummy = new THREE.Object3D();
  // update(t, origin, height, spread, rate): bubbles rise origin.y..+height.
  inst.userData.update = (t, origin, height = 3, spread = 1.6, rate = 1) => {
    seeds.forEach((s, i) => {
      const p = ((t * 0.14 * s.sp * rate + s.ph) % 1 + 1) % 1;
      dummy.position.set(
        origin.x + s.x * spread + Math.sin(t * s.wob + s.ph * 9) * 0.09,
        origin.y + p * height,
        origin.z + s.z * spread * 0.7);
      const r = s.r * (0.7 + p * 0.7);
      dummy.scale.set(r, r * 1.12, r);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    });
    inst.instanceMatrix.needsUpdate = true;
  };
  return inst;
}

// ---- breath fog puffs (near-opaque, outlined: name has 'steam') ----------
export function makeBreathFog() {
  const g = new THREE.Group();
  const mat = std(0xeaf6f8, { transparent: true, opacity: 0.82, roughness: 1 });
  const puffs = [];
  for (let i = 0; i < 5; i++) {
    const p = ball(g, 0.16, mat, 0, 0, 0, 'steamBreath');
    p.castShadow = false;
    puffs.push(p);
  }
  // update(phase 0..1, strength): puffs drift forward (+Z) and grow/fade.
  g.userData.update = (phase, strength = 1) => {
    puffs.forEach((p, i) => {
      const q = ((phase + i / puffs.length) % 1 + 1) % 1;
      p.position.set(Math.sin(q * 5 + i) * 0.07, q * 0.12, 0.12 + q * 0.4);
      const s = (0.25 + q * 0.9) * strength;
      p.scale.set(s, s * 0.72, s * 0.8);
      p.visible = strength > 0.03 && q < 0.92;
    });
  };
  return g;
}

// ---- ice crystals creeping on a wall plane --------------------------------
export function makeIcePatch() {
  const g = new THREE.Group();
  const mat = std(0xbfe8f2, { transparent: true, opacity: 0.9, roughness: 0.25 });
  const shards = [];
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2;
    const r = 0.16 + ((i * 37) % 10) / 10 * 0.75;
    const s = mesh(g, new THREE.ConeGeometry(0.05, 0.34, 5), mat,
      Math.cos(a) * r, Math.sin(a) * r * 0.8, 0.03, 'iceCrystal');
    s.rotation.z = a - Math.PI / 2;
    s.castShadow = false;
    shards.push(s);
  }
  g.userData.grow = (p) => shards.forEach((s, i) => {
    const k = Math.max(0.001, Math.min(1, p * 1.6 - i / shards.length * 0.6));
    s.scale.set(k, k, k);
    s.visible = k > 0.02;
  });
  return g;
}

// ---- wrist slate with digit + check/heart tile ----------------------------
export function makeSlate() {
  const g = new THREE.Group();
  box(g, 0.72, 0.92, 0.08, std(0x22303a, { roughness: 0.5 }), 0, 0, 0, 'slatePlate');
  const digit = makeDigit(0xffd76a);
  digit.scale.setScalar(0.72);
  digit.position.set(0, 0.08, 0.07);
  g.add(digit);
  const check = new THREE.Group();
  const cm = std(0x37d67a, { emissive: 0x1d9e4b, emissiveIntensity: 0.7 });
  const a = box(check, 0.16, 0.42, 0.07, cm, -0.14, -0.08, 0, 'slateCheck');
  a.rotation.z = 0.7;
  const b = box(check, 0.16, 0.72, 0.07, cm, 0.13, 0.05, 0, 'slateCheck');
  b.rotation.z = -0.55;
  check.position.set(0, 0.05, 0.08);
  check.visible = false;
  g.add(check);
  g.userData.setDigit = (n) => { digit.visible = true; check.visible = false; digit.userData.set(n); };
  g.userData.setCheck = () => { digit.visible = false; check.visible = true; };
  return g;
}

// ---- spare regulator + hose (ascent) --------------------------------------
export function makeRegulator() {
  const g = new THREE.Group();
  const dark = std(0x22262b, { roughness: 0.55 });
  const body = cyl(g, 0.13, 0.15, 0.16, dark, 0, 0, 0.1, 'regulatorBody', 18);
  body.rotation.x = Math.PI / 2;
  ball(g, 0.085, std(0xf2a516), 0, 0.02, 0.2, 'regulatorPurge');
  box(g, 0.2, 0.07, 0.12, dark, 0, -0.03, -0.02, 'regulatorMouthpiece');
  const hosePts = [
    new THREE.Vector3(0.12, 0, 0.08), new THREE.Vector3(0.42, -0.18, 0.22),
    new THREE.Vector3(0.66, -0.55, 0.1), new THREE.Vector3(0.8, -1.05, -0.15),
  ];
  const hose = mesh(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hosePts), 20, 0.045, 8),
    dark, 0, 0, 0, 'regulatorHose');
  hose.castShadow = false;
  return g;
}

// ---- searchlight fixture (surface sweep) ----------------------------------
export function makeSearchlight() {
  const g = new THREE.Group();
  const dark = std(0x2b343c, { roughness: 0.45, metalness: 0.4 });
  cyl(g, 0.16, 0.2, 0.5, dark, 0, -0.35, 0, 'searchPost');
  const drum = cyl(g, 0.42, 0.34, 0.55, dark, 0, 0, 0, 'searchDrum', 22);
  drum.rotation.x = Math.PI / 2;
  const lens = cyl(g, 0.36, 0.36, 0.06,
    std(0xfff6d8, { emissive: 0xffedb5, emissiveIntensity: 2.4 }), 0, 0, 0.3, 'searchLens', 22);
  lens.rotation.x = Math.PI / 2;
  lens.castShadow = false;
  return g;
}

// ---- TALAMPAKAN unit tile: segmented letter geometry, readable L-to-R --
export function makeUnitTile() {
  const g = new THREE.Group();
  box(g, 3.05, 0.66, 0.14, std(0x17323e, { roughness: 0.5 }), 0, 0, 0, 'unitTile');
  const mat = std(0xffe9a8, { emissive: 0xffd76a, emissiveIntensity: 0.45 });
  // segment strokes in letter-local space (w 0.2, h 0.4)
  const S = {
    a: [0, 0.185, 0.2, 0.055, 0], b: [0.085, 0.095, 0.055, 0.17, 0],
    c: [0.085, -0.095, 0.055, 0.17, 0], d: [0, -0.185, 0.2, 0.055, 0],
    e: [-0.085, -0.095, 0.055, 0.17, 0], f: [-0.085, 0.095, 0.055, 0.17, 0],
    g: [0, 0, 0.2, 0.055, 0], m: [0, 0, 0.055, 0.4, 0],
    d1: [-0.045, 0.09, 0.05, 0.24, 0.55], d2: [0.045, 0.09, 0.05, 0.24, -0.55],
    k1: [0.04, 0.1, 0.05, 0.26, -0.65], k2: [0.04, -0.1, 0.05, 0.26, 0.65],
    nd: [0, 0, 0.05, 0.46, 0.42],
  };
  const LETTERS = {
    T: ['a', 'm'], A: ['a', 'f', 'b', 'e', 'c', 'g'], L: ['f', 'e', 'd'],
    M: ['f', 'b', 'e', 'c', 'd1', 'd2'], P: ['a', 'f', 'b', 'e', 'g'],
    K: ['f', 'e', 'k1', 'k2'], N: ['f', 'b', 'e', 'c', 'nd'],
  };
  'TALAMPAKAN'.split('').forEach((ch, i) => {
    const x0 = -1.215 + i * 0.27;
    for (const key of LETTERS[ch]) {
      const [dx, dy, w, h, rz] = S[key];
      const seg = box(g, w, h, 0.06, mat, x0 + dx, dy, 0.1, 'unitLetter');
      seg.rotation.z = rz;
    }
  });
  return g;
}
