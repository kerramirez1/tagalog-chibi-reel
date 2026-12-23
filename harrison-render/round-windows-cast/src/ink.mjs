import * as T from 'three';
export const { sin, cos, PI, abs, max, min } = Math;
export const tau = PI * 2;
export const V = (...a) => new T.Vector3(...a);
export const clamp = (x) => min(1, max(0, x));
export function ease(a, b, t) {
  const x = clamp((t - a) / (b - a));
  return x * x * (3 - 2 * x);
}
export function range(t, a, b, c, d) {
  return ease(a, b, t) * (1 - ease(c, d, t));
}
export function place(parent, object, x = 0, y = 0, z = 0) {
  parent.add(object);
  object.position.set(x, y, z);
  return object;
}
export function group(p, ...pos) {
  return place(p, new T.Group(), ...pos);
}

const geos = new Map();
export function geometry(key, build) {
  if (!geos.has(key)) {
    const geo = build();
    geo.addEventListener('dispose', () => geos.delete(key));
    geos.set(key, geo);
  }
  return geos.get(key);
}
export function mesh(p, g, c, x, y, z) {
  const m = place(p, new T.Mesh(g, c), x, y, z);
  m.castShadow = m.receiveShadow =
    !m.material.transparent && !m.material.isMeshBasicMaterial;
  return m;
}
export function ball(p, c, x, y, z, w, h = w, d = w, n = 24) {
  const m = mesh(
    p,
    geometry('sphere' + n, () => new T.SphereGeometry(1, n, Math.ceil(n * 0.7))),
    c,
    x,
    y,
    z,
  );
  m.scale.set(w, h, d);
  return m;
}
export function cyl(p, c, x, y, z, r, h, r2 = r, n = 24) {
  const g = geometry(
    ['cyl', r / r2, n].join(),
    () => new T.CylinderGeometry(r / r2, 1, 1, n),
  );
  const m = mesh(p, g, c, x, y, z);
  m.scale.set(r2, h, r2);
  return m;
}
export function disk(p, c, x, y, z, r, d = 0.04, n = 40) {
  const m = cyl(p, c, x, y, z, r, d, r, n);
  m.rotation.x = PI / 2;
  return m;
}
export function hoop(p, c, x, y, z, r, t) {
  return mesh(
    p,
    geometry(['hoop', r, t].join(), () => new T.TorusGeometry(r, t, 10, 48)),
    c,
    x,
    y,
    z,
  );
}
const up = V(0, 1, 0);
export function lineTo(m, a, b, width) {
  const v = V().subVectors(b, a);
  m.position.lerpVectors(a, b, 0.5);
  m.scale.set(width, max(0.0001, v.length()), width);
  m.quaternion.setFromUnitVectors(up, v.normalize());
  return m;
}
export function rod(p, c, a, b, r = 0.02) {
  return lineTo(cyl(p, c, 0, 0, 0, 1, 1, 1, 12), V(...a), V(...b), r);
}
export function tube(p, c, pts, r = 0.02, smooth = false) {
  const path = new T.CurvePath();
  if (smooth) path.add(new T.CatmullRomCurve3(pts.map((a) => V(...a))));
  else
    for (let i = 1; i < pts.length; i++)
      path.add(new T.LineCurve3(V(...pts[i - 1]), V(...pts[i])));
  return mesh(
    p,
    new T.TubeGeometry(path, smooth ? 32 : pts.length * 3, r, 8, false),
    c,
  );
}
export function extrude(shape, d, bevel = 0.008) {
  return new T.ExtrudeGeometry(shape, {
    depth: d,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: 8,
  }).translate(0, 0, -d / 2);
}
export const plum = 0x271824;
const dyeCache = new Map();
export function dye(color) {
  if (dyeCache.has(color)) return dyeCache.get(color);
  const m = new T.MeshStandardMaterial({
    color: new T.Color(color).multiplyScalar(0.135),
    emissive: new T.Color(color).multiplyScalar(0.864),
    metalness: 0,
    roughness: 1,
  });
  dyeCache.set(color, m);
  m.addEventListener('dispose', () => dyeCache.delete(color));
  return m;
}
export function pathShape(x, y, segments) {
  const shape = new T.Shape();
  shape.moveTo(x, y);
  for (const segment of segments) {
    if (segment.length === 2) shape.lineTo(...segment);
    else if (segment.length === 4) shape.quadraticCurveTo(...segment);
    else shape.bezierCurveTo(...segment);
  }
  shape.closePath();
  return shape;
}
export function edged(p, shape, color, z, thickness = 0.009, depth = 0.012) {
  const piece = group(p, 0, 0, z);
  const body = mesh(piece, extrude(shape, depth, 0), dye(color));
  body.castShadow = true;
  const boundary = shape.getPoints(18);
  const line = [];
  for (const v of boundary) {
    if (!line.length || v.distanceToSquared(line.at(-1)) > 1e-8) line.push(v);
  }
  if (line.at(-1).distanceToSquared(line[0]) < 0.000001) line.pop();
  const profile = line.map((v) => new T.Vector3(v.x, v.y, depth * 0.5 + 0.001));
  const contour = new T.CatmullRomCurve3(profile, true, 'catmullrom', 0.061);
  const geo = new T.TubeGeometry(
    contour,
    Math.max(100, profile.length * 3),
    thickness,
    7,
    true,
  );
  const border = mesh(piece, geo, dye(plum));
  border.castShadow = false;
  return piece;
}
export function shapePiece(p, color, z, x, y, segments, t = 0.008, d = 0.014) {
  return edged(p, pathShape(x, y, segments), color, z, t, d);
}
export function band(p, color, z, w, y, rise, depth, width = 0.009) {
  return shapePiece(
    p,
    color,
    z,
    -w,
    y,
    [
      [-w * 0.6, y + rise, w * 0.561, y + rise, w, y],
      [w - 0.008, y - depth],
      [
        w * 0.6,
        y - depth + rise * 0.816,
        -w * 0.6,
        y - depth + rise * 0.82,
        -w + 0.008,
        y - depth,
      ],
      [-w, y],
    ],
    width,
  );
}
export function seam(p, points, color, spacing = 0.034, radius = 0.0028) {
  const path = new T.CatmullRomCurve3(points.map((a) => V(...a)));
  const distance = path.getLength();
  const n = Math.floor(distance / spacing);
  for (let j = 0; j < n; j++) {
    const a = path.getPointAt((j + 0.08) / n);
    const b = path.getPointAt((j + 0.64) / n);
    rod(p, dye(color), a.toArray(), b.toArray(), radius);
  }
}
export function makeGrip(p, side) {
  const root = group(p);
  const thumb = ball(
    root,
    dye(plum),
    -0.029 * side,
    0.011,
    0.024,
    0.027,
    0.024,
    0.025,
  );
  const fingers = [];
  for (let j = 0; j < 2; j++) {
    const digit = ball(
      root,
      dye(0x35212e),
      -0.016 * side,
      -0.011 + j * 0.022,
      0.037,
      0.032,
      0.012,
      0.015,
    );
    fingers.push(digit);
  }
  return (t, options) => {
    const grip = options.grip ?? 0.72;
    root.visible = grip > 0.2;
    const amount = grip * (0.96 + 0.04 * sin(9 * t));
    thumb.position.x = -side * (0.036 + amount * 0.006);
    thumb.position.y = 0.024 + 0.006 * amount;
    for (let i = 0; i < fingers.length; i++) {
      const finger = fingers[i];
      finger.position.z = 0.033 + 0.006 * amount;
      finger.rotation.z = side * (i - 0.5) * 0.193 * amount;
    }
  };
}
export function flexibleStroke(parent, radius) {
  const count = 18,
    sides = 8;
  const geo = new T.BufferGeometry();
  const positions = new T.BufferAttribute(
    new Float32Array((count + 1) * sides * 3),
    3,
  );
  const normals = new T.BufferAttribute(
    new Float32Array(positions.array.length),
    3,
  );
  const indices = [];
  for (let i = 1; i <= count; i++)
    for (let j = 0; j < sides; j++) {
      const a = (i - 1) * sides + j,
        b = (i - 1) * sides + ((j + 1) % sides);
      indices.push(a, b, b + sides, a, b + sides, a + sides);
    }
  geo.setIndex(indices);
  geo.setAttribute('position', positions);
  geo.setAttribute('normal', normals);
  const shape = mesh(parent, geo, dye(plum));
  shape.frustumCulled = false;
  const normal = V(),
    across = V(),
    axis = V(),
    point = V(),
    tangent = V();
  const bend = new T.QuadraticBezierCurve3();
  // Iisa ang mesh mula balikat hanggang palad o balakang hanggang sakong.
  // Huwag i-animate nang hiwalay ang dalawang dulo ng kurba sa joint.
  const update = (start, mid, end) => {
    bend.v0.copy(start);
    bend.v1
      .copy(mid)
      .multiplyScalar(1.67)
      .addScaledVector(start, -0.335)
      .addScaledVector(end, -0.335);
    bend.v2.copy(end);
    axis.set(0, 0, 1);
    for (let i = 0; i <= count; i++) {
      const u = i / count;
      bend.getPoint(u, point);
      bend.getTangent(u, tangent);
      if (abs(tangent.dot(axis)) > 0.995) axis.set(1, 0, 0);
      across.crossVectors(axis, tangent).normalize();
      axis.crossVectors(tangent, across).normalize();
      for (let j = 0; j < sides; j++) {
        const a = (tau * j) / sides;
        const k = i * sides + j;
        normal.copy(across).multiplyScalar(cos(a)).addScaledVector(axis, sin(a));
        positions.setXYZ(
          k,
          point.x + radius * normal.x,
          point.y + radius * normal.y,
          point.z + radius * normal.z,
        );
        normals.setXYZ(k, normal.x, normal.y, normal.z);
      }
    }
    positions.needsUpdate = true;
    normals.needsUpdate = true;
    // Kailangang sariwa ang bounds. Kung luma ito, puwedeng mawala sa camera ang gumagalaw na kamay.
    geo.computeBoundingBox();
    geo.computeBoundingSphere();
  };
  return { update, shape };
}
