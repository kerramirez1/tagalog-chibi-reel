import {
  ball,
  rod,
  tube,
  hoop,
  dye,
  group,
  plum,
  shapePiece,
  seam,
  disk,
} from './ink.mjs';
import { detail } from './weave.mjs';
export const gold = 0xe5a829,
  cream = 0xffedcb,
  ink = plum,
  milk = 0xf8f3eb,
  ochre = 0xb36719;
export const both = [-1, 1];

export function panel(p, c, z, points, line = 0.009, depth = 0.014, finish) {
  const [[x, y], ...rest] = points;
  const root = shapePiece(p, c, z, x, y, rest, line, depth);
  if (finish) detail(root.children[0], finish);
  return root;
}
export function oval(p, c, x, y, z, w, h, r = 0.008, angle = 0) {
  const part = group(p, x, y, z);
  if (r) ball(part, dye(plum), 0, 0, -0.006, w + r, h + r, 0.011);
  ball(part, dye(c), 0, 0, 0, w, h, 0.012);
  part.rotation.z = angle;
  return part;
}
export function spot(p, c, x, y, z, r = 0.012) {
  return disk(p, dye(c), x, y, z, r, 0.009, 18);
}
export function bead(p, x, y, z, r = 0.02, c = gold) {
  spot(p, plum, x, y, z, r + 0.005);
  spot(p, c, x, y, z + 0.007, r);
  spot(p, 0xffdfa0, x - r * 0.26, y + r * 0.31, z + 0.013, r * 0.257);
}
export function line(p, c, z, w, ...pts) {
  const v = pts.map(([x, y]) => [x, y, z]);
  return pts.length === 2 ? rod(p, dye(c), ...v, w) : tube(p, dye(c), v, w, true);
}
export function stitch(p, c, z, ...points) {
  seam(
    p,
    points.map(([x, y]) => [x, y, z]),
    c,
    0.039,
    0.0033,
  );
}
export function ring(p, c, x, y, z, r, w = 0.009) {
  return hoop(p, dye(c), x, y, z, r, w);
}
export function flower(p, x, y, z, size, petal = cream) {
  const root = group(p, x, y, z);
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    oval(
      root,
      petal,
      0.59 * Math.cos(a),
      0.59 * Math.sin(a),
      0.013 * i,
      0.434,
      0.247,
      0.044,
      a,
    );
  }
  bead(root, 0, 0, 0.24, 0.33);
  root.scale.setScalar(size);
  return root;
}
export function wings(p, x, y, z, r) {
  const g = group(p, x, y, z);
  for (const s of both)
    for (let i = 0; i < 3; i++) {
      line(
        g,
        gold,
        0,
        0.009,
        [s * 0.044, 0.018 - 0.019 * i],
        [s * (0.177 - i * 0.028), 0.036 - 0.023 * i],
      );
    }
  bead(g, 0, 0, 0.014, 0.047);
  g.scale.setScalar(r);
  return g;
}
export function pocket(p, c, x, y, z, w = 0.136, h = 0.153) {
  const g = group(p, x, y, z);
  panel(
    g,
    c,
    0,
    [
      [-w / 2, 0],
      [w / 2, 0],
      [w / 2, -h * 0.84],
      [0, -h],
      [-w / 2, -h * 0.84],
    ],
    0.006,
  );
  line(g, ink, 0.013, 0.005, [-w / 2, 0], [0, -h * 0.27], [w / 2, 0]);
  bead(g, 0, -h * 0.24, 0.021, 0.01);
  return g;
}
export function ribbon(p, c, x, y, z, w, h, angle = 0) {
  const g = group(p, x, y, z);
  for (const s of both) {
    panel(
      g,
      c,
      0,
      [
        [0, 0.01],
        [0.52 * w * s, h, 1.1 * w * s, 1.12 * h, w * s, 0.68 * h],
        [0.886 * w * s, -h],
        [0.728 * w * s, -h * 1.32, 0.036 * s, -0.02, 0, 0.01],
      ],
      0.009,
    );
    line(g, ink, 0.016, 0.004, [s * 0.036, 0], [s * w * 0.71, h * 0.27]);
  }
  oval(g, c, 0, 0, 0.03, 0.048, 0.049);
  g.rotation.z = angle;
  return g;
}
