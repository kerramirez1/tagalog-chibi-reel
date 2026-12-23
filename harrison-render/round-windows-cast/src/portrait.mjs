import { group, range, sin } from './ink.mjs';
import { halfLid, mouthRig } from './expression.mjs';
import { hats } from './hats.mjs';
import {
  panel,
  oval,
  spot,
  line,
  ring,
  ink,
  milk,
  gold,
  both,
} from './details.mjs';

// Kaunti lang ang ikot ng 2.5D na mukha para hindi lumabas ang mata sa gilid.
function features(face, a) {
  for (const s of both) {
    const half = group(face);
    half.scale.x = s;
    switch (a.id) {
      case 'timo':
        oval(half, 0xf2cfb9, 0.285, -0.079, 0.124, 0.067, 0.024, 0);
        for (const [x, y] of [
          [0.252, -0.07],
          [0.295, -0.052],
          [0.32, -0.087],
        ])
          spot(half, 0xb87042, x, y, 0.145, 0.01);
        break;
      case 'vera':
        line(half, ink, 0.159, 0.007, [0.215, 0.042], [0.27, 0.071]);
        oval(half, 0xf2cdbb, 0.293, -0.089, 0.13, 0.056, 0.015, 0, 0.18);
        break;
      case 'bruno':
        panel(
          half,
          0xb1a69a,
          0.18,
          [
            [0, -0.06],
            [0.079, -0.013, 0.233, -0.078, 0.254, -0.206],
            [0.148, -0.166, 0.067, -0.189, 0.007, -0.117],
          ],
          0.009,
        );
        for (let k = 0; k < 3; k++)
          line(
            half,
            0xf4debc,
            0.199,
            0.005,
            [0.034 + k * 0.045, -0.083 - k * 0.008],
            [0.084 + k * 0.05, -0.131],
          );
        line(
          half,
          0x9e8173,
          0.131,
          0.005,
          [0.102, -0.035],
          [0.167, -0.049],
          [0.199, -0.032],
        );
        break;
      case 'lila':
        oval(half, 0xf4bda9, 0.284, -0.093, 0.126, 0.066, 0.034, 0);
        for (let j = 0; j < 3; j++)
          line(
            half,
            0xd5816f,
            0.146,
            0.004,
            [0.254 + j * 0.025, -0.107],
            [0.264 + j * 0.025, -0.084],
          );
        break;
      case 'oscar':
        oval(half, 0xf6b594, 0.3, -0.083, 0.128, 0.081, 0.046, 0);
        panel(
          half,
          a.hair,
          0.179,
          [
            [0, -0.105],
            [0.038, -0.021, 0.136, -0.126, 0.203, -0.098],
            [0.243, -0.091, 0.229, -0.044, 0.205, -0.058],
            [0.244, -0.018, 0.28, -0.094, 0.236, -0.132],
            [0.195, -0.179, 0.056, -0.177, 0, -0.105],
          ],
          0.008,
        );
        break;
      case 'mina':
        line(
          half,
          ink,
          0.185,
          0.015,
          [0.025, 0.05],
          [0.144, 0.096],
          [0.335, 0.112],
          [0.29, 0.011],
          [0.236, -0.047],
          [0.099, -0.054],
          [0.045, -0.013],
          [0.025, 0.05],
        );
        panel(
          half,
          0x12545d,
          0.188,
          [
            [0.03, 0.059],
            [0.178, 0.119, 0.358, 0.137],
            [0.296, 0.042],
            [0.281, 0.084],
            [0.113, 0.083, 0.03, 0.059],
          ],
          0.008,
        );
        spot(half, 0xf4be59, 0.3, 0.104, 0.21, 0.009);
        break;
      case 'tomas':
        panel(
          half,
          a.hair,
          0.111,
          [
            [-0.01, -0.261],
            [0.147, -0.301, 0.288, -0.197, 0.41, -0.038],
            [0.46, 0.077],
            [0.491, -0.144, 0.407, -0.353, 0.303, -0.405],
            [0.245, -0.394],
            [0.16, -0.484, -0.009, -0.456],
          ],
          0.011,
          0.02,
        );
        for (let i = 0; i < 4; i++)
          line(
            half,
            0x916653,
            0.143,
            0.006,
            [0.094 + i * 0.069, -0.339 + i * 0.035],
            [0.072 + i * 0.066, -0.398 + i * 0.034],
          );
        break;
      case 'ines':
        ring(half, 0x946029, 0.136, -0.02, 0.189, 0.109, 0.012);
        ring(half, gold, 0.136, -0.02, 0.203, 0.108, 0.006);
        line(half, 0x9e682a, 0.184, 0.008, [0.241, 0.002], [0.43, 0.039]);
        for (let i = 0; i < 2; i++)
          line(
            half,
            0xa88c83,
            0.139,
            0.004,
            [0.255, 0.021 - i * 0.028],
            [0.303, 0.045 - i * 0.038],
          );
        break;
      case 'remy':
        line(
          half,
          ink,
          0.161,
          0.01,
          [0.01, -0.054],
          [0.093, -0.065],
          [0.133, -0.035],
        );
        break;
      case 'sol':
        oval(half, 0xf5c7ae, 0.293, -0.084, 0.125, 0.064, 0.034, 0);
        break;
    }
  }
  switch (a.id) {
    case 'bruno':
      line(
        face,
        0x83766c,
        0.127,
        0.005,
        [-0.092, 0.21],
        [0, 0.205],
        [0.092, 0.21],
      );
      break;
    case 'lila':
      spot(face, ink, 0.257, -0.165, 0.135, 0.013);
      break;
    case 'mina':
      line(face, ink, 0.191, 0.012, [-0.04, 0.034], [0, 0.047], [0.04, 0.034]);
      spot(face, ink, -0.207, -0.149, 0.138, 0.011);
      break;
    case 'tomas':
      line(face, 0x98594d, 0.135, 0.008, [-0.246, 0.122], [-0.192, -0.053]);
      line(face, ink, 0.132, 0.005, [-0.304, 0.03], [-0.254, 0.04]);
      break;
    case 'ines':
      line(
        face,
        0xa67131,
        0.19,
        0.008,
        [-0.036, 0.004],
        [0, 0.023],
        [0.036, 0.004],
      );
      break;
    case 'remy':
      panel(
        face,
        a.hair,
        0.13,
        [
          [-0.094, -0.194],
          [0.086, -0.206],
          [0.056, -0.292, -0.019, -0.361],
          [-0.101, -0.278, -0.094, -0.194],
        ],
        0.006,
      );
      line(face, 0x75526c, 0.153, 0.007, [-0.038, -0.23], [-0.019, -0.312]);
      break;
    case 'sol':
      for (let j = 0; j < 2; j++)
        oval(
          face,
          0x73594a,
          0.29,
          -0.082 - j * 0.035,
          0.151,
          0.064 - 0.016 * j,
          0.012,
          0,
          0.34,
        );
      for (let j = 0; j < 3; j++)
        spot(
          face,
          0x995832,
          -0.247 - j * 0.038,
          -0.078 - 0.019 * (j % 2),
          0.152,
          0.01,
        );
      break;
  }
}
export function portrait(body, a, index) {
  const head = group(body);
  const plate = group(head);
  // Panatilihin ang lapad ng panga kapag gumagalaw ang mga bibig at kilay.
  const jaw = 0.489 * a.jaw;
  panel(
    plate,
    milk,
    0,
    [
      [-0.489, 0],
      [-0.489, 0.552, 0.489, 0.552, 0.489, 0],
      [0.489, -0.252, jaw * 0.815, -0.414, 0, -0.414],
      [-jaw * 0.815, -0.414, -0.489, -0.252, -0.489, 0],
    ],
    0.02,
    0.105,
  );
  const layer = group(head);
  const blinks = both.map((s) => halfLid(layer, s, a));
  const speak = mouthRig(layer, a);
  features(layer, a);
  const hat = group(head);
  hats[a.id](hat, a);
  head.scale.set(a.faceW, a.faceH, 1);
  return {
    head,
    hat,
    pose(o) {
      head.rotation.set(o.nod * 0.28, o.yaw * 0.38, o.tilt, 'YXZ');
      layer.position.set(0.065 * o.yaw, -0.041 * o.nod, 0);
      const phase = (o.t + index * 0.492) % (3.11 + index * 0.117);
      const blink = o.blink ?? range(phase, 1.64, 1.713, 1.755, 1.87);
      for (const move of blinks) move({ ...o, blink });
      speak(o);
      hat.rotation.z = -0.043 * o.tilt + 0.009 * o.laugh * sin(24 * o.t);
      hat.position.y = 0.012 * o.laugh * (1 + sin(27 * o.t));
    },
  };
}
