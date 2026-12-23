import { Group, Box3, Vector3 } from 'three';
import { cast } from './profiles.mjs';
import { motion, actions } from './motion.mjs';
import {
  V,
  group,
  ball,
  dye,
  plum,
  flexibleStroke,
  makeGrip,
  sin,
  cos,
  ease,
} from './ink.mjs';
import { portrait } from './portrait.mjs';
import { wardrobe } from './wardrobe.mjs';

export { cast, actions };
const resourceCount = new WeakMap();
function retain(root) {
  const assets = new Set();
  root.traverse((part) => {
    if (part.isMesh) {
      assets.add(part.geometry);
      assets.add(part.material);
    }
  });
  for (const asset of assets)
    resourceCount.set(asset, (resourceCount.get(asset) || 0) + 1);
  return () => {
    for (const asset of assets) {
      const n = resourceCount.get(asset) - 1;
      if (n) resourceCount.set(asset, n);
      else {
        resourceCount.delete(asset);
        asset.dispose();
      }
    }
    assets.clear();
  };
}

function number(value, min, max, key) {
  if (!Number.isFinite(value)) throw new TypeError('Invalid number for ' + key);
  return Math.max(min, Math.min(max, value));
}
function settings(o, a) {
  const out = { t: o.t ?? 0 };
  if (!Number.isFinite(out.t)) throw new TypeError('Expected time in seconds');
  for (const key of [
    'happy',
    'laugh',
    'surprise',
    'talk',
    'frown',
    'alert',
    'grip',
  ])
    out[key] = number(
      o[key] ?? (key === 'happy' ? a.happy : key === 'grip' ? 0.67 : 0),
      0,
      1,
      key,
    );
  if (o.blink !== undefined) out.blink = number(o.blink, 0, 1, 'blink');
  for (const key of ['look', 'gaze', 'nod', 'yaw'])
    out[key] = number(o[key] ?? 0, -1, 1, key);
  out.lean = number(o.lean ?? 0, -0.32, 0.32, 'lean');
  out.tilt = number(o.tilt ?? 0, -0.38, 0.38, 'tilt');
  out.bounce = number(o.bounce ?? 0, -0.239, 0.095, 'bounce');
  // Ibigay ang tatlong coordinate. Bawal ang NaN o kulang na axis dahil sisira ito sa buong kurba.
  for (const key of ['gripL', 'gripR', 'footL', 'footR']) {
    const target = o[key];
    if (target === undefined) continue;
    if (
      !Array.isArray(target) ||
      target.length !== 3 ||
      ![target[0], target[1], target[2]].every(Number.isFinite)
    )
      throw new TypeError(key + ' needs [x,y,z]');
    out[key] = target.map((v) => number(v, -4, 4, key));
  }
  return out;
}

// Huwag hilahin ang palad lampas sa abot ng braso. Ang totoong target ay ang
// dulo pagkatapos ng limit, kaya dito rin ikabit ang anumang hawak na bagay.
function reach(start, end, limit) {
  const delta = V().subVectors(end, start);
  if (delta.length() > limit) end.copy(start).add(delta.setLength(limit));
  if (delta.length() < 0.04) end.copy(start).add(V(0, -0.04, 0.025));
  return end;
}

function makeSide(body, pelvis, a, s) {
  const shoulder = group(pelvis, s * a.width * 0.807, 0.766, 0.046);
  const hip = group(pelvis, s * a.width * 0.444, 0.047, 0);
  const arm = flexibleStroke(body, 0.026);
  const leg = flexibleStroke(body, 0.023);
  const hand = group(body),
    foot = group(body);
  ball(hand, dye(plum), 0, 0, 0, 0.052, 0.051, 0.048);
  const fingers = makeGrip(hand, s);
  ball(foot, dye(plum), 0, 0.041, 0.009, 0.056, 0.041, 0.053);
  const sole = group(foot, 0, 0.042, 0);
  const side = s < 0 ? 'L' : 'R';
  hand.name = 'hand' + side;
  foot.name = 'foot' + side;
  shoulder.name = 'shoulder' + side;
  hip.name = 'hip' + side;
  function update(o) {
    // Parehong local space ang simula at dulo. Ang joint ay anak ng pelvis,
    // kaya kunin ang bago nitong posisyon MATAPOS ang lean at bounce.
    const start = shoulder.position.clone().applyMatrix4(pelvis.matrix);
    const end = reach(
      start,
      V(
        ...(o['grip' + side] ?? [
          s * (a.width + 0.119),
          a.legs + 0.009 + 0.013 * sin(3 * o.t + s),
          0.168,
        ]),
      ),
      1.045,
    );
    const axis = V().subVectors(end, start).normalize();
    const cross =
      ease(0.09, 0.25, s * (start.x - end.x)) *
      ease(-0.27, -0.06, end.y - start.y);
    const pole = V(s * 1.26, -0.423, 0.193).lerp(V(0.72 * s, -1, 0.42), cross);
    pole.addScaledVector(axis, -pole.dot(axis)).normalize();
    const bend = Math.sqrt(
      Math.max(0.001, 0.478 ** 2 - start.distanceToSquared(end) * 0.25),
    );
    const mid = V().lerpVectors(start, end, 0.5).addScaledVector(pole, bend);
    // Kapag nakatiklop ang siko sa harap, ilayo sa damit ang braso para hindi ito matakpan.
    if (end.z > 0.195) mid.z = Math.max(mid.z, 0.313);
    hand.position.copy(end);
    hand.rotation.z = s * 0.18 + o.lean;
    fingers(o.t, o);
    arm.update(start, mid, hand.position);

    const thigh = hip.position.clone().applyMatrix4(pelvis.matrix);
    const ankle = V(...(o['foot' + side] ?? [s * 0.286, 0, 0.037]));
    // Ang y=0 ay ilalim ng sapatos. Huwag isama sa pagtalbog ng katawan ang paa sa sahig.
    ankle.y = number(ankle.y, 0, a.legs * 0.71, 'foot lift');
    // Limitahan ang hakbang sa lapad, hindi sa taas. Lapat pa rin ang sapatos kapag malayo ang target.
    const maxSpan = Math.sqrt(
      Math.max(0.04, (a.legs + 0.218) ** 2 - (thigh.y - ankle.y - 0.042) ** 2),
    );
    const slide = V(ankle.x - thigh.x, 0, ankle.z - thigh.z).clampLength(
      0,
      maxSpan,
    );
    foot.position.set(thigh.x + slide.x, ankle.y, thigh.z + slide.z);
    const heel = foot.position.clone().add(sole.position);
    const knee = V().lerpVectors(thigh, heel, 0.5);
    knee.z += Math.sqrt(
      Math.max(
        0.001,
        (a.legs * 0.53) ** 2 - thigh.distanceToSquared(heel) * 0.25,
      ),
    );
    knee.x += s * (0.018 + ankle.y * 0.377);
    // Mula balakang hanggang loob ng sapatos ang iisang kurba. Walang puwang sa sakong.
    leg.update(thigh, knee, heel);
  }
  return {
    hand,
    foot,
    shoulder,
    hip,
    sole,
    arm: arm.shape,
    leg: leg.shape,
    update,
  };
}
export function createCharacter(id) {
  const index = cast.findIndex((a) => a.id === id);
  if (index < 0) throw new RangeError('Use a character ID from cast');
  const a = cast[index];
  const root = new Group();
  root.name = a.name;
  const body = group(root);
  // Sa root lang ilagay ang paglakad sa eksena, pag-ikot at pag-scale ng buong tauhan.
  // Huwag i-scale nang magkahiwalay ang ulo, kamay at paa sa animation loop.
  body.scale.setScalar(a.height);
  const pelvis = group(body, 0, a.legs, 0);
  const outfit = wardrobe(pelvis, a);
  const face = portrait(body, a, index);
  const left = makeSide(body, pelvis, a, -1),
    right = makeSide(body, pelvis, a, 1);
  const release = retain(body);
  let disposed = false;
  function pose(options = {}) {
    if (disposed) throw Error('Disposed character');
    const o = settings(options, a);
    pelvis.position.y = a.legs + o.bounce;
    pelvis.rotation.z = o.lean;
    pelvis.updateMatrix();
    face.head.position.set(
      -sin(o.lean) * 1.246,
      pelvis.position.y + cos(o.lean) * 1.246,
      0.012,
    );
    face.pose(o);
    outfit?.(o.t);
    left.update(o);
    right.update(o);
    // Isang pose update bago ang bawat render. Huwag i-parent ulit ang mga joint.
    root.updateWorldMatrix(true, true);
    return api;
  }
  function animate(t, action = 'idle', overrides = {}) {
    if (!Number.isFinite(t)) throw new TypeError('Expected time in seconds');
    return pose({ ...motion(a, t, action, index), ...overrides, t });
  }
  function attach(side, prop) {
    if (disposed) throw Error('Disposed character');
    if (!['L', 'R'].includes(side) || !prop?.isObject3D)
      throw new TypeError('Use L or R and a Three.js object');
    for (let p = left.hand; p; p = p.parent)
      if (p === prop) throw Error('Invalid prop parent');
    if (root.getObjectById(prop.id)) throw Error('Use an external prop');
    // I-parent ang prop sa kamay. Local offset nito ang baguhin, hindi ang posisyon ng palad.
    const socket = side === 'L' ? left.hand : right.hand;
    socket.add(prop);
    return () => {
      if (prop.parent === socket) socket.remove(prop);
    };
  }
  function dispose() {
    if (disposed) return;
    disposed = true;
    root.removeFromParent();
    release();
  }
  const api = {
    id,
    profile: a,
    root,
    body,
    pelvis,
    head: face.head,
    headwear: face.hat,
    left,
    right,
    pose,
    animate,
    attach,
    dispose,
  };
  return pose();
}

// Para sa orthographic camera na nakaharap sa +Z na gilid ng mga tauhan.
// Buuin ang bounds ng buong galaw, hindi lang ng unang frame. Kasama pati props.
// Isang beses lang i-fit kada shot para hindi mag-zoom sa bawat kumpas.
export function motionBounds(
  actor,
  action = 'idle',
  seconds = 3,
  steps = 60,
  overrides = {},
) {
  if (
    !Number.isFinite(seconds) ||
    seconds <= 0 ||
    !Number.isInteger(steps) ||
    steps < 1 ||
    steps > 10000
  )
    throw RangeError('Expected positive duration and 1 to 10000 steps');
  const bounds = new Box3();
  for (let i = 0; i <= steps; i++) {
    actor.animate((seconds * i) / steps, action, overrides);
    bounds.expandByObject(actor.root);
  }
  actor.animate(0, action, overrides);
  return bounds;
}
export function frameCamera(camera, bounds, aspect, padding = 0.12) {
  if (
    !camera?.isOrthographicCamera ||
    !bounds?.isBox3 ||
    bounds.isEmpty() ||
    !Number.isFinite(aspect) ||
    aspect <= 0 ||
    !Number.isFinite(padding) ||
    padding < 0
  )
    throw RangeError(
      'Use a valid orthographic camera, bounds, aspect and padding',
    );
  const center = bounds.getCenter(new Vector3());
  const size = bounds.getSize(new Vector3());
  // Itira ang margin sa magkabilang gilid, sa taas ng sombrero at sa ilalim ng paa.
  // Ulitin sa resize. Kapag makitid ang frame, ang nakaunat na braso ang basehan ng zoom.
  const half = Math.max(size.y, size.x / aspect) * (0.5 + padding);
  Object.assign(camera, {
    left: -half * aspect,
    right: half * aspect,
    top: half,
    bottom: -half,
    zoom: 1,
    near: 0.01,
    far: size.z + 20,
  });
  camera.position.copy(center);
  camera.position.z += size.z * 0.5 + 9;
  camera.lookAt(center);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld(true);
  return camera;
}
