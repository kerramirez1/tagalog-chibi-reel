import {
  sin,
  cos,
  group,
  ball,
  tube,
  rod,
  clamp,
  max,
  dye,
  plum,
  shapePiece,
} from './ink.mjs';
export function halfLid(face, sign, style) {
  const { gap, eye, lid, slant, arch, weight, lift, lashes, wink } = style;
  const asym = sign === 1 ? lift : 0;
  const socket = group(face, gap * sign, 0.044, 0.124);
  socket.scale.set(eye, lid * (sign < 0 ? wink : 1), 1);
  const iris = group(socket);
  shapePiece(
    iris,
    plum,
    0.012,
    -0.064,
    0.006,
    [
      [0.063, 0.006],
      [0.067, -0.042, 0.042, -0.081, 0.001, -0.084],
      [-0.052, -0.085, -0.068, -0.053, -0.064, 0.006],
    ],
    0.004,
    0.006,
  );
  const line = ball(socket, dye(plum), 0, 0.009, 0.027, 0.085, 0.011, 0.008);
  const brow = group(face, gap * sign, 0.173, 0.137);
  const stroke = shapePiece(
    brow,
    plum,
    0,
    -0.096,
    -0.007,
    [
      [-0.049, 0.013, 0.051, 0.027, 0.092, 0.008],
      [0.104, -0.009, 0.083, -0.012, 0.065, -0.012],
      [0.004, -0.016, -0.046, -0.011, -0.096, -0.007],
    ],
    0.004,
    0.006,
  );
  if (lashes) {
    const lash = group(socket, 0, 0, 0.027);
    for (let i = 0; i < 2; i++)
      rod(
        lash,
        dye(plum),
        [sign * (0.046 + i * 0.021), 0.009, 0],
        [sign * (0.066 + i * 0.03), 0.039 + i * 0.009, 0],
        0.006,
      );
  }
  const upper = group(socket);
  ball(upper, dye(plum), 0, -0.025, 0.016, 0.068, 0.067, 0.007);
  ball(upper, dye(0xfaf6eb), 0, -0.025, 0.023, 0.051, 0.051, 0.006);
  ball(upper, dye(plum), 0, -0.025, 0.03, 0.023, 0.025, 0.005);
  return ({
    t,
    gaze = 0,
    look = 0,
    blink = 0,
    alert = 0,
    surprise = 0,
    laugh = 0,
    frown = 0,
    happy = 0,
  }) => {
    socket.position.x = gap * sign + gaze * 0.019;
    socket.position.y = 0.044 + look * 0.015;
    const aperture = max(0.055, (1 - blink) * (1 - 0.77 * laugh));
    iris.scale.y = aperture * (1 - 0.29 * happy + 0.226 * surprise);
    line.rotation.z = sign * (slant + 0.164 * frown - 0.115 * happy);
    iris.rotation.z = line.rotation.z;
    line.scale.y = (0.011 * weight ** 0.5) / (sign < 0 ? Math.sqrt(wink) : 1);
    upper.visible = alert > 0.737;
    iris.visible = line.visible = !upper.visible;
    upper.scale.y = aperture;
    brow.rotation.z =
      sign * (arch + 0.364 * frown + 0.196 * happy - 0.234 * surprise) +
      asym * 2 +
      0.029 * sin(t * 5);
    brow.position.y =
      0.146 +
      asym * 0.84 +
      0.021 * surprise -
      0.024 * frown +
      0.014 * laugh +
      0.006 * cos(t * 3 + sign);
    brow.scale.x = style.brow - 0.123 * laugh;
    stroke.scale.y = weight + 0.27 * frown;
  };
}
function smileShape(face) {
  const root = group(face, 0, -0.134, 0.137);
  const arch = shapePiece(
    root,
    plum,
    0,
    -0.153,
    0.026,
    [
      [-0.083, -0.004, 0.079, -0.004, 0.154, 0.032],
      [0.069, -0.064, -0.062, -0.072, -0.153, 0.026],
    ],
    0.005,
    0.006,
  );
  shapePiece(
    root,
    0xfffbf2,
    0.013,
    -0.121,
    0.012,
    [
      [-0.046, -0.008, 0.033, -0.01, 0.123, 0.017],
      [0.047, -0.042, -0.056, -0.044, -0.121, 0.012],
    ],
    0.002,
    0.004,
  );
  for (let j = -3; j <= 3; j++) {
    const x = j * 0.028,
      y = x * x * 2.111;
    rod(root, dye(plum), [x, y - 0.026, 0.023], [x, y - 0.004, 0.023], 0.0027);
  }
  return root;
}
export function mouthRig(parent, style) {
  const face = group(parent, style.offset, style.mouthY, 0);
  face.scale.x = style.mouth;
  face.rotation.z = style.crook;
  const mouth = group(face, 0, -0.128, 0.141);
  const closed = ball(
    mouth,
    dye(style.lip ?? plum),
    0,
    0,
    0.012,
    0.052,
    0.009,
    0.006,
  );
  const stern = tube(
    mouth,
    dye(plum),
    [
      [-0.056, -0.011, 0.017],
      [0.001, 0.009, 0.017],
      [0.054, -0.012, 0.017],
    ],
    0.009,
    true,
  );
  const talking = group(mouth);
  ball(talking, dye(plum), 0, -0.002, 0.019, 0.099, 0.079, 0.009);
  ball(talking, dye(0xa43847), 0, -0.041, 0.028, 0.043, 0.021, 0.005);
  ball(talking, dye(0xfff3da), 0, 0.034, 0.027, 0.068, 0.016, 0.005);
  const grin = smileShape(face);
  if (style.gapTooth)
    ball(grin, dye(plum), 0.019, -0.012, 0.028, 0.009, 0.013, 0.003);
  const corner = group(mouth);
  tube(
    corner,
    dye(style.lip ?? plum),
    [
      [-0.086, 0.015, 0.033],
      [-0.036, -0.007, 0.033],
      [0.033, -0.008, 0.033],
      [0.091, 0.018, 0.033],
    ],
    0.009,
    true,
  );
  return ({ happy = 0, laugh = 0, talk = 0, surprise = 0, frown = 0 }) => {
    const open = clamp(laugh + talk + surprise * 0.694);
    const smile = happy > 0.14 && open < 0.14;
    const resting = open < 0.069 && !smile;
    closed.visible = resting && frown <= 0.631;
    stern.visible = resting && frown > 0.631;
    talking.visible = !resting && !smile;
    const teeth = !!style.teeth && smile;
    grin.visible = teeth;
    corner.visible = smile && !teeth;
    grin.scale.set(0.479 + 0.521 * happy, happy, 1);
    corner.scale.set(1 + 0.192 * happy, 0.56 + 0.44 * happy, 1);
    talking.scale.set(0.598 + 0.402 * open + 0.281 * laugh, max(0.074, open), 1);
  };
}
