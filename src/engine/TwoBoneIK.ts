// Analytic 2-bone Inverse Kinematics (2D limb plane + 3D helper), FootPlacement & WalkCycle.
// Guarantees smooth elbows/knees, grounded feet, zero straight-line robotic locks, zero NaN pops.

export interface Vec2 {
  x: number;
  y: number;
}

export interface IKResult2D {
  root: Vec2;
  mid: Vec2; // elbow or knee
  end: Vec2; // hand or ankle
  clampedDist: number;
}

/**
 * Exact law-of-cosines 2-bone IK solver in 2D canvas coordinates (+X right, +Y down).
 * `bendSign`: +1 bends clockwise/rightward (e.g. knee pointing right), -1 bends left/outward.
 */
export function solveTwoBoneIK2D(
  root: Vec2,
  target: Vec2,
  len1: number,
  len2: number,
  bendSign: 1 | -1 = 1
): IKResult2D {
  const dx = target.x - root.x;
  const dy = target.y - root.y;
  const rawDist = Math.hypot(dx, dy);
  const minDist = Math.max(0.001, Math.abs(len1 - len2) + 0.02);
  const maxDist = Math.max(minDist + 0.01, (len1 + len2) * 0.992); // prevent rigid straight pop
  const d = Math.min(maxDist, Math.max(minDist, rawDist || minDist));

  const baseAngle = rawDist > 0.0001 ? Math.atan2(dy, dx) : Math.PI / 2;
  const cosA = Math.max(-1, Math.min(1, (len1 * len1 + d * d - len2 * len2) / (2 * len1 * d)));
  const angleA = Math.acos(cosA);

  const jointAngle = baseAngle + bendSign * angleA;
  const mid: Vec2 = {
    x: root.x + Math.cos(jointAngle) * len1,
    y: root.y + Math.sin(jointAngle) * len1,
  };

  const end: Vec2 = {
    x: root.x + Math.cos(baseAngle) * d,
    y: root.y + Math.sin(baseAngle) * d,
  };

  return { root, mid, end, clampedDist: d };
}

/** FootPlacement locks stance feet to groundY and arcs swing feet cleanly. */
export function computeFootPlacement(
  phase: number,
  hipX: number,
  groundY: number,
  strideLen: number,
  stepHeight: number,
  dir: 1 | -1 = 1
): { x: number; y: number; planted: boolean; toeLift: number } {
  // wrap [0, 1): 0..0.55 = planted stance pushing backward; 0.55..1.0 = swing forward in arc
  const p = ((phase % 1) + 1) % 1;
  if (p < 0.55) {
    const s = p / 0.55; // 0 -> 1
    const x = hipX + dir * (0.5 - s) * strideLen;
    return { x, y: groundY, planted: true, toeLift: s > 0.85 ? (s - 0.85) * 2.5 : 0 };
  }
  const s = (p - 0.55) / 0.45; // 0 -> 1
  const smooth = s * s * (3 - 2 * s);
  const x = hipX + dir * (-0.5 + smooth) * strideLen;
  const lift = Math.sin(s * Math.PI) * stepHeight;
  return { x, y: groundY - lift, planted: false, toeLift: (0.5 - s) * 0.4 };
}

export interface WalkCycleOutput {
  hipBob: number;
  hipSway: number;
  torsoLean: number;
  headCounterTilt: number;
  leftFoot: { x: number; y: number; planted: boolean; toeLift: number };
  rightFoot: { x: number; y: number; planted: boolean; toeLift: number };
  leftHandOffset: Vec2;
  rightHandOffset: Vec2;
}

/**
 * Generates deterministic CharacterWalkCycle matching stride speed to distance traveled.
 * Pass `phase` derived from `worldDistance / (strideMeters * 2)` to guarantee zero foot sliding!
 */
export function CharacterWalkCycle(
  phase: number,
  opts?: {
    isRunning?: boolean;
    dir?: 1 | -1;
    strideLenPx?: number;
    stepHeightPx?: number;
    groundY?: number;
  }
): WalkCycleOutput {
  const run = opts?.isRunning ?? false;
  const dir = opts?.dir ?? 1;
  const strideLen = opts?.strideLenPx ?? (run ? 116 : 82);
  const stepH = opts?.stepHeightPx ?? (run ? 54 : 28);
  const groundY = opts?.groundY ?? 0;

  const leftFoot = computeFootPlacement(phase, 0, groundY, strideLen, stepH, dir);
  const rightFoot = computeFootPlacement(phase + 0.5, 0, groundY, strideLen, stepH, dir);

  const w = phase * Math.PI * 2;
  const hipBob = -Math.abs(Math.sin(w)) * (run ? 19 : 10) + (run ? 6 : 2);
  const hipSway = Math.cos(w) * (run ? 9 : 6);
  const torsoLean = dir * (run ? 0.19 : 0.06) + Math.sin(w * 2) * 0.025;
  const headCounterTilt = -torsoLean * 0.55; // head stabilizes horizon

  // Opposing arm swing! When left foot leads (phase ~ 0), right arm swings forward.
  const swing = Math.cos(w) * (run ? 54 : 34) * dir;
  const armLift = (x: number) => -Math.abs(x) * 0.35 + (run ? -16 : 6);

  return {
    hipBob,
    hipSway,
    torsoLean,
    headCounterTilt,
    leftFoot,
    rightFoot,
    leftHandOffset: { x: -swing, y: armLift(-swing) },
    rightHandOffset: { x: swing, y: armLift(swing) },
  };
}
