// props.mjs — Harrison (Round Windows cast) attachable props.
//
// Strictly real 3D geometry + MeshStandardMaterial. No canvas, no
// CanvasTexture, no 2D drawing, no text. Props only attach to the cast
// characters; nothing here redesigns or covers a character's face/design.
//
// Scale reference (cast body-local units, before body.scale):
//   character total height ~2.9, face width ~1.05, hand ball radius ~0.052.
//   +Z is toward camera / out of the face, +Y is up.
//
// Exports and origins:
//   createSodaBottle(opts)
//     Group, total height 0.34, body radius 0.058.
//     Origin = grip point at the neck/upper shoulder (where the palm closes).
//     Cap top at y +0.10, bottle bottom at y -0.24, so with the hand at the
//     character's side the bottle hangs upright below the hand.
//     Attach with character.attach(side, bottle); the grip offset is ours,
//     so no extra local translation should be needed beyond small tweaks.
//
//   createDiverKit(opts) -> { mask, tank, torch, finL, finR }
//     mask : origin at face center on the eye line, +Z out of the face.
//            Place the origin on the face surface at eye height; the frame
//            sits proud of the surface (+Z) and the strap arcs back (-Z)
//            around the head. Width 0.62, height 0.26 — eyes only, well
//            inside the ~1.05 face width; it must not cover the whole face.
//     tank : origin at back center. Place the origin on the back surface;
//            the cylinder (r 0.13, total height 0.85 incl. rounded ends)
//            sits behind it at z -0.14, valve on top at y ~+0.47.
//     torch: origin at the grip, beam axis +Z. Total length 0.30
//            (tail z -0.06, lens face z +0.24). Lens is emissive only —
//            add a real light in the scene if a beam is wanted.
//     finL / finR: origin at the heel at sole level, blade extends +Z
//            (forward, same direction the toes point), length 0.42,
//            max width 0.16, foot pocket rising above the heel.
//            If attaching at an ankle joint above the sole, offset y down
//            by the ankle height.
//
//   createCrate(opts)
//     Group, 0.90 wide x 0.55 high x 0.60 deep, origin at floor center
//     (y 0 = floor, seat top at y 0.55). Plank construction with gaps and
//     corner posts; sized as a seat block for a sitting pose.
//
// Every export takes optional color params; defaults are given inline.

import * as THREE from 'three';

// ---------------------------------------------------------------- helpers

function std(color, extra = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.55,
    metalness: 0.0,
    ...extra,
  });
}

function mesh(geometry, material, name, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geometry, material);
  m.name = name;
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

// Rounded-rectangle THREE.Shape centered on the origin (for mask frame/glass).
function roundedRectShape(width, height, radius) {
  const w = width / 2;
  const h = height / 2;
  const r = Math.min(radius, w, h);
  const s = new THREE.Shape();
  s.moveTo(-w + r, -h);
  s.lineTo(w - r, -h);
  s.quadraticCurveTo(w, -h, w, -h + r);
  s.lineTo(w, h - r);
  s.quadraticCurveTo(w, h, w - r, h);
  s.lineTo(-w + r, h);
  s.quadraticCurveTo(-w, h, -w, h - r);
  s.lineTo(-w, -h + r);
  s.quadraticCurveTo(-w, -h, -w + r, -h);
  return s;
}

function roundedRectPath(width, height, radius) {
  const shape = roundedRectShape(width, height, radius);
  const path = new THREE.Path(shape.getPoints(24));
  return path;
}

// ------------------------------------------------------------ soda bottle

export function createSodaBottle({
  bodyColor = 0x2e8b57, // translucent green plastic
  sodaColor = 0x2a1408, // dark cola
  labelColor = 0xc1272d, // red label band (geometry only, no text)
  capColor = 0xc1272d,
} = {}) {
  const bottle = new THREE.Group();
  bottle.name = 'sodaBottle';

  // Outer shell: lathe profile from bottom (y -0.24) to neck lip (y +0.082).
  // Grip origin (y 0) falls on the shoulder just under the neck.
  const profile = [
    [0.0, -0.24],
    [0.042, -0.24],
    [0.055, -0.232],
    [0.058, -0.215],
    [0.058, -0.03],
    [0.056, -0.012],
    [0.048, 0.012],
    [0.034, 0.034],
    [0.025, 0.05],
    [0.024, 0.072],
    [0.028, 0.074], // neck lip ring
    [0.028, 0.082],
    [0.0, 0.082],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const shell = mesh(
    new THREE.LatheGeometry(profile, 40),
    std(bodyColor, {
      transparent: true,
      opacity: 0.45,
      roughness: 0.15,
      depthWrite: false, // let the soda fill show through cleanly
    }),
    'bottleShell',
  );
  shell.castShadow = false;
  bottle.add(shell);

  // Soda fill: lower 55% of the 0.34 height => top surface at y -0.053.
  const fillTop = -0.24 + 0.55 * 0.34;
  const fillProfile = [
    [0.0, -0.236],
    [0.04, -0.236],
    [0.052, -0.228],
    [0.053, -0.21],
    [0.053, fillTop],
    [0.0, fillTop],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  bottle.add(
    mesh(
      new THREE.LatheGeometry(fillProfile, 32),
      std(sodaColor, { roughness: 0.25 }),
      'sodaFill',
    ),
  );

  // Label band: open cylinder hugging the body, slightly proud of the shell.
  bottle.add(
    mesh(
      new THREE.CylinderGeometry(0.0595, 0.0595, 0.095, 40, 1, true),
      std(labelColor, { roughness: 0.45, side: THREE.DoubleSide }),
      'labelBand',
      0,
      -0.135,
      0,
    ),
  );
  // Thin pale pinstripes top and bottom of the label (geometry, not texture).
  const stripeMat = std(0xf3ead8, { roughness: 0.45, side: THREE.DoubleSide });
  for (const y of [-0.09, -0.18]) {
    bottle.add(
      mesh(
        new THREE.CylinderGeometry(0.0598, 0.0598, 0.008, 40, 1, true),
        stripeMat,
        'labelStripe',
        0,
        y,
        0,
      ),
    );
  }

  // Cap: knurled-look cylinder (low segment count reads as ridges) + top disc.
  const capMat = std(capColor, { roughness: 0.4 });
  bottle.add(
    mesh(new THREE.CylinderGeometry(0.027, 0.027, 0.03, 18), capMat, 'cap', 0, 0.085, 0),
  );
  bottle.add(
    mesh(new THREE.CylinderGeometry(0.024, 0.027, 0.006, 18), capMat, 'capTop', 0, 0.097, 0),
  );
  // Tamper ring under the cap.
  bottle.add(
    mesh(
      new THREE.CylinderGeometry(0.026, 0.026, 0.007, 24),
      std(0xf3ead8, { roughness: 0.5 }),
      'capRing',
      0,
      0.068,
      0,
    ),
  );

  return bottle;
}

// -------------------------------------------------------------- diver kit

function createMask({ frameColor, glassColor, strapColor }) {
  const mask = new THREE.Group();
  mask.name = 'diverMask';
  // Origin: face center on the eye line, +Z out of the face.
  // Overall 0.62 wide x 0.26 high — eyes only, never the whole face.

  // Frame: extruded rounded rectangle with a rounded-rectangle window.
  const frameShape = roundedRectShape(0.62, 0.26, 0.11);
  frameShape.holes.push(roundedRectPath(0.52, 0.17, 0.08));
  const frameGeo = new THREE.ExtrudeGeometry(frameShape, {
    depth: 0.07,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.012,
    bevelSegments: 2,
    curveSegments: 24,
  });
  frameGeo.translate(0, 0, -0.035); // frame spans z -0.047..+0.047 incl. bevel
  mask.add(mesh(frameGeo, std(frameColor, { roughness: 0.5 }), 'maskFrame', 0, 0, 0.02));

  // Glass: solid rounded-rect pane set into the front of the frame.
  const glassGeo = new THREE.ExtrudeGeometry(roundedRectShape(0.54, 0.185, 0.085), {
    depth: 0.018,
    bevelEnabled: false,
    curveSegments: 24,
  });
  glassGeo.translate(0, 0, -0.009);
  const glass = mesh(
    glassGeo,
    std(glassColor, {
      transparent: true,
      opacity: 0.38,
      roughness: 0.08,
      metalness: 0.1,
      depthWrite: false,
    }),
    'maskGlass',
    0,
    0,
    0.055,
  );
  glass.castShadow = false;
  mask.add(glass);

  // Center bridge divider between the two eyes (thin vertical bar).
  mask.add(
    mesh(
      new THREE.BoxGeometry(0.035, 0.17, 0.03),
      std(frameColor, { roughness: 0.5 }),
      'maskBridge',
      0,
      0,
      0.055,
    ),
  );

  // Nose pocket: small tapered wedge below the bridge, short enough to
  // sit over the nose without hanging onto the mouth (mouth center is
  // ~0.16 below the eye line on this cast).
  const nose = mesh(
    new THREE.CylinderGeometry(0.032, 0.052, 0.06, 4),
    std(frameColor, { roughness: 0.6 }),
    'maskNosePocket',
    0,
    -0.115,
    0.03,
  );
  nose.rotation.y = Math.PI / 4;
  nose.scale.z = 0.7;
  mask.add(nose);

  // Strap: torus arc around the back of the head. Face plate half-width
  // is 0.489 in head-local units, so radius 0.48 keeps the arc ends
  // inside the head silhouette instead of sticking out sideways; arc
  // center 0.30 behind the mask origin puts the band behind the plate.
  // Flattened vertically so it reads as a band.
  const strapGeo = new THREE.TorusGeometry(0.46, 0.03, 10, 40, Math.PI);
  strapGeo.rotateX(Math.PI / 2); // into the XZ plane, arc toward +Z...
  strapGeo.rotateY(Math.PI); // ...flipped so the arc runs around the back (-Z)
  const strap = mesh(strapGeo, std(strapColor, { roughness: 0.7 }), 'maskStrap', 0, 0, -0.3);
  strap.scale.y = 1.5; // widen the band vertically
  mask.add(strap);

  // Side buckles at the frame edges, plus angled strap segments running
  // from each buckle back to the ends of the rear arc
  // (arc ends at x +/-0.48, z -0.30), hugging the sides of the head.
  const buckleMat = std(0x22262b, { roughness: 0.45 });
  const strapMat = std(strapColor, { roughness: 0.7 });
  for (const side of [-1, 1]) {
    mask.add(
      mesh(
        new THREE.BoxGeometry(0.045, 0.09, 0.08),
        buckleMat,
        'maskBuckle',
        side * 0.322,
        0,
        -0.01,
      ),
    );
    const from = new THREE.Vector3(side * 0.335, 0, -0.02);
    const to = new THREE.Vector3(side * 0.46, 0, -0.3);
    const delta = to.clone().sub(from);
    const segment = mesh(
      new THREE.BoxGeometry(0.035, 0.085, delta.length()),
      strapMat,
      'maskStrapSide',
      (from.x + to.x) / 2,
      0,
      (from.z + to.z) / 2,
    );
    segment.rotation.y = Math.atan2(delta.x, delta.z);
    mask.add(segment);
  }

  return mask;
}

function createTank({ tankColor, bandColor, valveColor }) {
  const tank = new THREE.Group();
  tank.name = 'diverTank';
  // Origin: back center. Cylinder center offset z -0.14 so the tank body
  // (r 0.13) sits just behind the back surface the origin rests on.
  const z = -0.14;

  // Capsule total height = length 0.59 + 2*r 0.13 = 0.85.
  tank.add(
    mesh(
      new THREE.CapsuleGeometry(0.13, 0.59, 8, 28),
      std(tankColor, { roughness: 0.35, metalness: 0.55 }),
      'tankBody',
      0,
      0,
      z,
    ),
  );

  // Two retaining bands around the cylinder.
  const bandMat = std(bandColor, { roughness: 0.7 });
  for (const y of [-0.22, 0.22]) {
    const bandGeo = new THREE.TorusGeometry(0.132, 0.02, 10, 36);
    bandGeo.rotateX(Math.PI / 2);
    const band = mesh(bandGeo, bandMat, 'tankBand', 0, y, z);
    band.scale.y = 1.6; // band-like, not a round cord
    tank.add(band);
  }

  // Valve block + handwheel on top.
  const valveMat = std(valveColor, { roughness: 0.3, metalness: 0.7 });
  tank.add(mesh(new THREE.CylinderGeometry(0.038, 0.045, 0.09, 16), valveMat, 'tankValve', 0, 0.455, z));
  const wheelGeo = new THREE.TorusGeometry(0.045, 0.011, 8, 24);
  wheelGeo.rotateX(Math.PI / 2);
  tank.add(mesh(wheelGeo, valveMat, 'tankValveWheel', 0, 0.515, z));
  tank.add(mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.035, 10), valveMat, 'tankValveStem', 0, 0.5, z));

  // Short regulator hose arcing off the valve toward the wearer's right
  // shoulder; ends mid-air by design (scene can hide/extend the end).
  const hoseCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.03, 0.47, z),
    new THREE.Vector3(0.16, 0.5, z + 0.02),
    new THREE.Vector3(0.26, 0.42, z + 0.1),
    new THREE.Vector3(0.28, 0.3, z + 0.18),
  ]);
  tank.add(
    mesh(
      new THREE.TubeGeometry(hoseCurve, 24, 0.018, 10),
      std(0x1c1f23, { roughness: 0.8 }),
      'tankHose',
    ),
  );

  return tank;
}

function createTorch({ torchColor, lensColor }) {
  const torch = new THREE.Group();
  torch.name = 'diverTorch';
  // Origin: grip. Beam axis +Z; total length 0.30 (z -0.06 .. +0.24).
  const bodyMat = std(torchColor, { roughness: 0.4, metalness: 0.35 });

  // Handle along Z (cylinders are Y-axis by default; rotate to Z).
  const handleGeo = new THREE.CylinderGeometry(0.032, 0.036, 0.19, 20);
  handleGeo.rotateX(Math.PI / 2);
  torch.add(mesh(handleGeo, bodyMat, 'torchHandle', 0, 0, 0.035));

  // Grip rings on the handle.
  const ringMat = std(0x1c1f23, { roughness: 0.8 });
  for (const zPos of [-0.02, 0.02, 0.06]) {
    const ringGeo = new THREE.TorusGeometry(0.035, 0.006, 8, 24);
    // Torus lies in XY plane by default: already rings around the Z axis.
    torch.add(mesh(ringGeo, ringMat, 'torchGripRing', 0, 0, zPos));
  }

  // Tail cap.
  const tailGeo = new THREE.CylinderGeometry(0.037, 0.034, 0.025, 20);
  tailGeo.rotateX(Math.PI / 2);
  torch.add(mesh(tailGeo, ringMat, 'torchTail', 0, 0, -0.055));

  // Head: flared cone from handle to lens bezel. CylinderGeometry's top
  // radius (0.058, wide end) is at +Y; rotateX(+PI/2) maps +Y to +Z, so
  // the wide end faces forward at the lens (z 0.13..0.22).
  const headGeo = new THREE.CylinderGeometry(0.058, 0.034, 0.09, 24);
  headGeo.rotateX(Math.PI / 2);
  torch.add(mesh(headGeo, bodyMat, 'torchHead', 0, 0, 0.175));

  // Bezel ring + emissive lens at the front face (z +0.24).
  const bezelGeo = new THREE.TorusGeometry(0.052, 0.009, 10, 28);
  torch.add(mesh(bezelGeo, ringMat, 'torchBezel', 0, 0, 0.222));
  const lensGeo = new THREE.CylinderGeometry(0.05, 0.05, 0.012, 24);
  lensGeo.rotateX(Math.PI / 2);
  const lens = mesh(
    lensGeo,
    std(lensColor, {
      emissive: lensColor,
      emissiveIntensity: 2.2,
      roughness: 0.2,
    }),
    'torchLens',
    0,
    0,
    0.224,
  );
  lens.castShadow = false;
  torch.add(lens);

  return torch;
}

function createFin(finColor, name) {
  const fin = new THREE.Group();
  fin.name = name;
  // Origin: heel at sole level. Blade extends +Z, length 0.42, width 0.16.

  // Blade outline (x = width, y = length before rotation), slight taper:
  // narrow at heel, widest mid-blade, rounded narrower tip.
  const s = new THREE.Shape();
  s.moveTo(-0.062, 0.0);
  s.lineTo(-0.08, 0.16);
  s.quadraticCurveTo(-0.082, 0.3, -0.062, 0.39);
  s.quadraticCurveTo(-0.04, 0.425, 0.0, 0.425);
  s.quadraticCurveTo(0.04, 0.425, 0.062, 0.39);
  s.quadraticCurveTo(0.082, 0.3, 0.08, 0.16);
  s.lineTo(0.062, 0.0);
  s.quadraticCurveTo(0.0, -0.018, -0.062, 0.0);
  const bladeGeo = new THREE.ExtrudeGeometry(s, {
    depth: 0.024,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.006,
    bevelSegments: 1,
    curveSegments: 16,
  });
  bladeGeo.translate(0, 0, -0.012);
  bladeGeo.rotateX(Math.PI / 2); // shape +Y (length) -> +Z (forward)
  const bladeMat = std(finColor, { roughness: 0.55 });
  fin.add(mesh(bladeGeo, bladeMat, 'finBlade', 0, 0.012, 0));

  // Two stiffening ribs running the blade length.
  const ribMat = std(finColor, { roughness: 0.45 });
  ribMat.color.multiplyScalar(0.8);
  for (const x of [-0.038, 0.038]) {
    const rib = mesh(new THREE.BoxGeometry(0.014, 0.012, 0.3), ribMat, 'finRib', x, 0.026, 0.24);
    fin.add(rib);
  }

  // Foot pocket over the heel: tapered box + heel strap arc.
  const pocket = mesh(
    new THREE.CylinderGeometry(0.055, 0.068, 0.2, 4),
    std(0x22262b, { roughness: 0.7 }),
    'finFootPocket',
    0,
    0.045,
    0.07,
  );
  pocket.rotation.x = Math.PI / 2;
  pocket.rotation.y = Math.PI / 4;
  pocket.scale.set(1.15, 1, 0.75);
  fin.add(pocket);

  const strapGeo = new THREE.TorusGeometry(0.062, 0.013, 8, 24, Math.PI);
  const strap = mesh(strapGeo, std(0x22262b, { roughness: 0.7 }), 'finHeelStrap', 0, 0.02, -0.01);
  strap.scale.y = 1.3;
  fin.add(strap);

  return fin;
}

export function createDiverKit({
  maskColor = 0x14424e, // deep teal frame
  glassColor = 0x7fd4c9, // transparent teal glass
  strapColor = 0x14424e,
  tankColor = 0xb8bfc6, // brushed aluminium
  bandColor = 0x22262b,
  valveColor = 0x8a929c,
  torchColor = 0xf2a516, // hi-vis yellow-orange torch body
  lensColor = 0xfff2c4,
  finColor = 0x0e7c86, // teal; pass orange (e.g. 0xe86a17) for the other diver
} = {}) {
  return {
    mask: createMask({ frameColor: maskColor, glassColor, strapColor }),
    tank: createTank({ tankColor, bandColor, valveColor }),
    torch: createTorch({ torchColor, lensColor }),
    finL: createFin(finColor, 'finL'),
    finR: createFin(finColor, 'finR'),
  };
}

// ------------------------------------------------------------------ crate

export function createCrate({
  woodColor = 0x9a6b3f,
  darkColor = 0x4a3220, // shadowed interior seen through plank gaps
} = {}) {
  const crate = new THREE.Group();
  crate.name = 'crate';
  // Origin: floor center. 0.90 wide (X) x 0.55 high (Y) x 0.60 deep (Z).

  // Dark inner core so gaps between planks read as shadow, not see-through.
  crate.add(
    mesh(
      new THREE.BoxGeometry(0.8, 0.46, 0.5),
      std(darkColor, { roughness: 0.95 }),
      'crateCore',
      0,
      0.25,
      0,
    ),
  );

  // Deterministic per-plank tone variation (no textures, just material tint).
  const tones = [1.0, 0.92, 1.06, 0.97, 1.03, 0.9];
  let toneIndex = 0;
  const plankMat = () => {
    const m = std(woodColor, { roughness: 0.85 });
    m.color.multiplyScalar(tones[toneIndex++ % tones.length]);
    return m;
  };

  const rowY = [0.085, 0.255, 0.425]; // 0.15-high planks, 0.02 gaps, top at 0.50

  // Front and back plank rows.
  for (const zSide of [-1, 1]) {
    for (const y of rowY) {
      crate.add(
        mesh(new THREE.BoxGeometry(0.9, 0.15, 0.04), plankMat(), 'cratePlankFrontBack', 0, y, zSide * 0.28),
      );
    }
  }
  // Side plank rows (fit between front/back planks).
  for (const xSide of [-1, 1]) {
    for (const y of rowY) {
      crate.add(
        mesh(new THREE.BoxGeometry(0.04, 0.15, 0.52), plankMat(), 'cratePlankSide', xSide * 0.43, y, 0),
      );
    }
  }

  // Seat top: four planks running along X, top surface at y 0.55.
  for (const z of [-0.225, -0.075, 0.075, 0.225]) {
    crate.add(
      mesh(new THREE.BoxGeometry(0.9, 0.05, 0.13), plankMat(), 'crateSeatPlank', 0, 0.525, z),
    );
  }

  // Corner posts, slightly proud of the plank faces.
  for (const xSide of [-1, 1]) {
    for (const zSide of [-1, 1]) {
      crate.add(
        mesh(
          new THREE.BoxGeometry(0.07, 0.55, 0.07),
          plankMat(),
          'crateCornerPost',
          xSide * 0.42,
          0.275,
          zSide * 0.27,
        ),
      );
    }
  }

  // Bottom skids so the crate sits like a real crate, not a flat box.
  for (const z of [-0.2, 0.2]) {
    crate.add(
      mesh(new THREE.BoxGeometry(0.86, 0.03, 0.09), plankMat(), 'crateSkid', 0, 0.015, z),
    );
  }

  return crate;
}
