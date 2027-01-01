/* ============================================================
   NEON INFANTRY — PARTS 2 & 3: THE MOVES & THE SQUAD (neon/infantry_moves.js)
   30 procedural combat animations as key-pose arrays, zero-allocation poseAt(name, t),
   and buildSquadFrames(THREE, side, list, name, opts) for single-draw-call GPU morphing.
   Metres, x forward, y up, z right, ground at y = 0.
   ============================================================ */

import { buildSoldier, POSES, createSoldierMB, ensureSoldierMaterials } from './infantry_body.js';

const DEF_LK = [1, 0.15, -0.22];
const DEF_RK = [1, 0.15, 0.22];
const DEF_ELL = [-0.15, -1, -0.75];
const DEF_ELR = [-0.15, -1, 0.75];

/* Helper to build a complete, normalized pose object from overrides onto a base pose. */
function P(base, o = {}) {
  return {
    hip: o.hip ? [...o.hip] : [...base.hip],
    sh: o.sh ? [...o.sh] : [...base.sh],
    head: o.head ? [...o.head] : [...base.head],
    la: o.la ? [...o.la] : [...base.la],
    ra: o.ra ? [...o.ra] : [...base.ra],
    butt: o.butt ? [...o.butt] : [...base.butt],
    pitch: o.pitch !== undefined ? o.pitch : base.pitch,
    yaw: o.yaw !== undefined ? o.yaw : (base.yaw || 0),
    twist: o.twist !== undefined ? o.twist : (base.twist || 0),
    headYaw: o.headYaw !== undefined ? o.headYaw : (base.headYaw || 0),
    headPitch: o.headPitch !== undefined ? o.headPitch : (base.headPitch !== undefined ? base.headPitch : 0.06),
    footPitchL: o.footPitchL !== undefined ? o.footPitchL : (base.footPitchL || 0),
    footPitchR: o.footPitchR !== undefined ? o.footPitchR : (base.footPitchR || 0),
    lk: o.lk ? [...o.lk] : [...(base.lk || DEF_LK)],
    rk: o.rk ? [...o.rk] : [...(base.rk || DEF_RK)],
    elL: o.elL ? [...o.elL] : [...(base.elL || DEF_ELL)],
    elR: o.elR ? [...o.elR] : [...(base.elR || DEF_ELR)],
    flat: o.flat !== undefined ? o.flat : (base.flat || 0),
    shirt: o.shirt !== undefined ? o.shirt : (base.shirt !== undefined ? base.shirt : 1),
    handL: o.handL !== undefined ? (o.handL ? [...o.handL] : null) : (base.handL ? [...base.handL] : null),
    handR: o.handR !== undefined ? (o.handR ? [...o.handR] : null) : (base.handR ? [...base.handR] : null),
    handLMix: o.handLMix !== undefined ? o.handLMix : (o.handL ? 1 : (base.handLMix || 0)),
    handRMix: o.handRMix !== undefined ? o.handRMix : (o.handR ? 1 : (base.handRMix || 0)),
    rocket: o.rocket !== undefined ? o.rocket : (base.rocket !== undefined ? base.rocket : 1),
    magHand: o.magHand !== undefined ? o.magHand : (base.magHand || 0),
    wepDrop: o.wepDrop !== undefined ? o.wepDrop : (base.wepDrop || 0),
  };
}

// Canonical anchor poses so transitions stitch to neighbours with exact first/last frames
const A_STAND = P(POSES.stand);
const A_KNEEL = P(POSES.kneel, {
  ra: [-0.54, 0.14, 0.16],
  footPitchR: 1.05,
});
const A_PRONE = P(POSES.prone, {
  hip: [-0.50, 0.16, 0],
  sh: [-0.04, 0.27, 0],
  head: [0.13, 0.42, 0.03],
  la: [-1.32, 0.11, -0.27],
  ra: [-1.29, 0.11, 0.30],
  butt: [0.09, 0.28, 0.15],
  footPitchL: 1.25,
  footPitchR: 1.25,
});

/* Build a symmetric 8-frame locomotion cycle where stance foot moves backward
   by exact -distance/8 per frame (0.0 cm foot slide!). */
function makeLocomotion({
  hipX, hipY, hipZ, shX, shY, headX, headY,
  buttX, buttY, buttZ, pitch, yaw, twistAmp,
  stride, footL, footR, headYawSeq, shirt = 1,
}) {
  const frames = [];
  for (let i = 0; i < 8; i++) {
    const fL = footL[i];
    const fR = footR[i];
    const hy = hipY[i];
    const hz = hipZ[i];
    const tw = twistAmp[i];
    const dy = hy - hipY[0];
    frames.push(P(POSES.run, {
      hip: [hipX, hy, hz],
      sh: [shX, shY + dy * 0.92, hz * 0.65],
      head: [headX, headY + dy * 0.85, hz * 0.4],
      la: [fL[0], fL[1], -0.12 + (fL[3] || 0)],
      ra: [fR[0], fR[1], 0.12 + (fR[3] || 0)],
      butt: [buttX - tw * 0.08, buttY + dy * 0.85, buttZ + hz * 0.5 - tw * 0.1],
      pitch: pitch + (i % 4 === 1 ? -0.03 : i % 4 === 3 ? 0.04 : 0),
      yaw: yaw + tw * 0.45,
      twist: tw,
      headYaw: headYawSeq ? headYawSeq[i] : -tw * 0.25,
      headPitch: 0.08,
      footPitchL: fL[2],
      footPitchR: fR[2],
      lk: [1, 0.18, -0.18],
      rk: [1, 0.18, 0.18],
      shirt,
    }));
  }
  return frames;
}

/* 1. RUN (8 frames, loop, 3.6 m/s with pack: D = 2.16 m, T = 0.60 s, dx = 0.27 m/frame)
   Stance frames 0..3 for L (+0.36, +0.09, -0.18, -0.45), shifted by 4 for R. */
const RUN_L = [
  [0.36, 0.10, -0.06],  // 0: L strike
  [0.09, 0.095, 0.00],  // 1: L midstance (exact -0.27)
  [-0.18, 0.105, 0.22], // 2: L heel lift (exact -0.27)
  [-0.45, 0.185, 0.55], // 3: L toe-off push (exact -0.27)
  [-0.40, 0.34, 0.72],  // 4: L swing back
  [-0.08, 0.37, 0.35],  // 5: L knee drive
  [0.24, 0.28, 0.06],   // 6: L reach forward
  [0.40, 0.17, -0.10],  // 7: L descend to strike
];
const RUN_R = RUN_L.map((_, i) => RUN_L[(i + 4) % 8]);
const RUN_FRAMES = makeLocomotion({
  hipX: -0.03,
  hipY: [0.89, 0.84, 0.88, 0.93, 0.89, 0.84, 0.88, 0.93],
  hipZ: [-0.025, -0.035, -0.02, 0.0, 0.025, 0.035, 0.02, 0.0],
  shX: 0.18, shY: 1.33,
  headX: 0.32, headY: 1.53,
  buttX: 0.22, buttY: 1.07, buttZ: 0.20,
  pitch: 0.34, yaw: -0.72,
  twistAmp: [-0.16, -0.10, 0.04, 0.16, 0.16, 0.10, -0.04, -0.16],
  footL: RUN_L, footR: RUN_R,
  shirt: 0.92,
});
const A_RUN = RUN_FRAMES[0];

/* 2. RUSH_LOW (8 frames, loop, 3.57 m/s crouched low: D = 2.00 m, T = 0.56 s, dx = 0.25 m/frame) */
const RUSH_L = [
  [0.34, 0.10, -0.05],
  [0.09, 0.095, 0.00],
  [-0.16, 0.105, 0.22],
  [-0.41, 0.18, 0.52],
  [-0.36, 0.31, 0.68],
  [-0.06, 0.33, 0.32],
  [0.24, 0.25, 0.05],
  [0.38, 0.16, -0.08],
];
const RUSH_R = RUSH_L.map((_, i) => RUSH_L[(i + 4) % 8]);
const RUSH_LOW_FRAMES = makeLocomotion({
  hipX: -0.08,
  hipY: [0.69, 0.64, 0.68, 0.72, 0.69, 0.64, 0.68, 0.72],
  hipZ: [-0.03, -0.04, -0.02, 0.0, 0.03, 0.04, 0.02, 0.0],
  shX: 0.26, shY: 1.00,
  headX: 0.44, headY: 1.16,
  buttX: 0.26, buttY: 0.79, buttZ: 0.20,
  pitch: 0.28, yaw: -0.78,
  twistAmp: [-0.14, -0.08, 0.04, 0.14, 0.14, 0.08, -0.04, -0.14],
  footL: RUSH_L, footR: RUSH_R,
  shirt: 0.72,
});

/* 3. WALK (8 frames, loop, patrol walk: D = 1.44 m, T = 1.04 s, dx = 0.18 m/frame)
   5-frame stance (4 intervals) for double support; head scanning left/right. */
const WALK_L = [
  [0.34, 0.11, -0.18],  // 0: L heel strike
  [0.16, 0.095, 0.00],  // 1: L flat load (-0.18)
  [-0.02, 0.095, 0.00], // 2: L midstance (-0.18)
  [-0.20, 0.11, 0.20],  // 3: L heel lift (-0.18)
  [-0.38, 0.17, 0.48],  // 4: L toe-off (-0.18)
  [-0.20, 0.23, 0.25],  // 5: L swing
  [0.08, 0.20, 0.02],   // 6: L swing forward
  [0.28, 0.14, -0.12],  // 7: L reach
];
const WALK_R = WALK_L.map((_, i) => WALK_L[(i + 4) % 8]);
const WALK_FRAMES = makeLocomotion({
  hipX: -0.02,
  hipY: [0.91, 0.94, 0.96, 0.93, 0.91, 0.94, 0.96, 0.93],
  hipZ: [-0.02, -0.03, -0.02, 0.0, 0.02, 0.03, 0.02, 0.0],
  shX: 0.07, shY: 1.38,
  headX: 0.15, headY: 1.60,
  buttX: 0.15, buttY: 1.15, buttZ: 0.19,
  pitch: -0.32, yaw: -0.52,
  twistAmp: [-0.10, -0.06, 0.02, 0.09, 0.10, 0.06, -0.02, -0.09],
  headYawSeq: [0.0, 0.18, 0.34, 0.24, 0.0, -0.20, -0.36, -0.22],
  footL: WALK_L, footR: WALK_R,
  shirt: 1.0,
});

/* 4. DRAG_COMRADE (8 frames, loop, moves BACKWARD: D = -1.12 m, T = 1.12 s, dx = -0.14 m/frame)
   Planted foot moves +0.14 m/frame in local x so world foot position is fixed! */
const DRAG_L = [
  [-0.30, 0.10, 0.00],  // 0: L plants behind
  [-0.16, 0.095, 0.00], // 1: L pulls (+0.14)
  [-0.02, 0.095, 0.00], // 2: L mid (+0.14)
  [0.12, 0.10, 0.00],   // 3: L pushes (+0.14)
  [0.26, 0.11, -0.10],  // 4: L lift (+0.14)
  [0.14, 0.21, 0.08],   // 5: L swing back
  [-0.08, 0.21, 0.08],  // 6: L reach back
  [-0.25, 0.15, 0.04],  // 7: L descend
];
const DRAG_R = DRAG_L.map((_, i) => DRAG_L[(i + 4) % 8]);
const DRAG_FRAMES = DRAG_L.map((fL, i) => {
  const fR = DRAG_R[i];
  const hy = [0.68, 0.65, 0.67, 0.70, 0.68, 0.65, 0.67, 0.70][i];
  const tw = [-0.10, -0.05, 0.04, 0.10, 0.10, 0.05, -0.04, -0.10][i];
  const hz = [-0.03, -0.035, -0.015, 0.0, 0.03, 0.035, 0.015, 0.0][i];
  return P(POSES.stand, {
    hip: [-0.08, hy, hz],
    sh: [0.16, hy + 0.38, hz * 0.6],
    head: [0.30, hy + 0.56, hz * 0.3],
    la: [fL[0], fL[1], -0.16],
    ra: [fR[0], fR[1], 0.16],
    butt: [-0.02, hy + 0.08, 0.22],
    pitch: -0.65,
    yaw: -0.25,
    twist: tw,
    headYaw: 0,
    headPitch: 0.28,
    footPitchL: fL[2],
    footPitchR: fR[2],
    handL: [0.54, hy + 0.04, -0.16],
    handR: [0.54, hy + 0.04, 0.16],
    handLMix: 1,
    handRMix: 1,
    shirt: 0.75,
  });
});

/* 5. POSTURE TRANSITIONS (exact anchor match on first & last frame) */
const STAND_TO_KNEEL_FRAMES = [
  A_STAND,
  P(A_STAND, {
    hip: [-0.06, 0.84, 0.01],
    sh: [0.06, 1.29, 0.01],
    head: [0.14, 1.50, 0.03],
    la: [0.30, 0.10, -0.14],
    ra: [-0.36, 0.13, 0.16],
    butt: [0.14, 1.30, 0.15],
    footPitchR: 0.35,
    shirt: 0.90,
  }),
  P(A_KNEEL, {
    hip: [-0.10, 0.68, 0.01],
    sh: [0.04, 1.13, 0.01],
    head: [0.12, 1.34, 0.03],
    la: [0.33, 0.10, -0.14],
    ra: [-0.48, 0.14, 0.16],
    butt: [0.12, 1.14, 0.15],
    footPitchR: 0.78,
    rk: [0.45, -0.8, 0.12],
    shirt: 0.76,
  }),
  P(A_KNEEL, {
    hip: [-0.13, 0.50, 0],
    sh: [0.01, 0.95, 0],
    head: [0.10, 1.17, 0.03],
    la: [0.34, 0.10, -0.14],
    ra: [-0.54, 0.14, 0.16],
    butt: [0.11, 0.96, 0.15],
    footPitchR: 1.05,
    shirt: 0.60,
  }),
  A_KNEEL,
];

const KNEEL_TO_PRONE_FRAMES = [
  A_KNEEL,
  P(A_KNEEL, {
    hip: [-0.16, 0.52, 0],
    sh: [0.10, 0.84, 0],
    head: [0.22, 1.02, 0.02],
    la: [0.30, 0.10, -0.15],
    ra: [-0.62, 0.13, 0.18],
    butt: [0.14, 0.76, 0.18],
    pitch: -0.25,
    yaw: -0.25,
    rk: [0.25, -0.75, 0.2],
    handL: [0.36, 0.34, -0.20],
    handLMix: 0.8,
    footPitchR: 1.15,
    shirt: 0.50,
  }),
  P(A_PRONE, {
    hip: [-0.28, 0.36, 0],
    sh: [0.08, 0.56, 0],
    head: [0.22, 0.70, 0.02],
    la: [-0.30, 0.13, -0.20],
    ra: [-0.90, 0.12, 0.24],
    butt: [0.14, 0.52, 0.18],
    pitch: -0.18,
    yaw: -0.15,
    handL: [0.32, 0.12, -0.22],
    handLMix: 0.9,
    footPitchL: 0.65,
    footPitchR: 1.25,
    flat: 0.45,
    shirt: 0.30,
  }),
  P(A_PRONE, {
    hip: [-0.42, 0.23, 0],
    sh: [0.00, 0.34, 0],
    head: [0.16, 0.48, 0.02],
    la: [-0.95, 0.11, -0.25],
    ra: [-1.18, 0.11, 0.28],
    butt: [0.10, 0.33, 0.17],
    pitch: -0.06,
    footPitchL: 1.15,
    footPitchR: 1.25,
    flat: 0.80,
    shirt: 0.10,
  }),
  P(A_PRONE, {
    hip: [-0.49, 0.15, 0],
    sh: [-0.05, 0.24, 0],
    head: [0.12, 0.39, 0.03],
    butt: [0.09, 0.26, 0.15],
    flat: 0.96,
    shirt: 0.02,
  }),
  A_PRONE,
];

const PRONE_TO_RUN_FRAMES = [
  A_PRONE,
  P(A_PRONE, {
    hip: [-0.42, 0.26, 0],
    sh: [-0.02, 0.42, 0],
    head: [0.14, 0.58, 0.02],
    la: [-1.05, 0.11, -0.22],
    ra: [-0.75, 0.14, 0.20],
    butt: [0.06, 0.40, 0.20],
    pitch: 0.10,
    yaw: -0.40,
    handL: [0.22, 0.12, -0.20],
    handLMix: 0.8,
    footPitchL: 1.10,
    footPitchR: 0.80,
    flat: 0.65,
    shirt: 0.20,
  }),
  P(A_RUN, {
    hip: [-0.24, 0.48, 0],
    sh: [0.10, 0.78, 0],
    head: [0.26, 0.96, 0],
    la: [0.18, 0.11, -0.15],
    ra: [-0.56, 0.14, 0.16],
    butt: [0.14, 0.68, 0.22],
    pitch: 0.24,
    yaw: -0.62,
    footPitchL: 0.0,
    footPitchR: 0.85,
    flat: 0.25,
    shirt: 0.55,
  }),
  P(A_RUN, {
    hip: [-0.12, 0.70, -0.02],
    sh: [0.16, 1.08, -0.01],
    head: [0.31, 1.28, 0],
    la: [0.28, 0.10, -0.13],
    ra: [-0.46, 0.16, 0.14],
    butt: [0.19, 0.90, 0.21],
    pitch: 0.30,
    yaw: -0.70,
    footPitchL: 0.0,
    footPitchR: 0.60,
    flat: 0.05,
    shirt: 0.80,
  }),
  P(A_RUN, {
    hip: [-0.06, 0.84, -0.02],
    sh: [0.18, 1.26, -0.01],
    head: [0.32, 1.46, 0],
    la: [0.34, 0.12, -0.12],
    ra: [-0.44, 0.28, 0.12],
    butt: [0.21, 1.02, 0.20],
    pitch: 0.34,
    yaw: -0.72,
    footPitchL: -0.04,
    footPitchR: 0.68,
    shirt: 0.90,
  }),
  A_RUN,
];

const RUN_TO_KNEEL_FRAMES = [
  A_RUN,
  P(A_RUN, {
    // Heavy braking stride: front foot plants hard, hips drop back to absorb momentum
    hip: [-0.10, 0.76, -0.02],
    sh: [0.06, 1.18, 0],
    head: [0.17, 1.38, 0.01],
    la: [0.40, 0.10, -0.14],
    ra: [-0.42, 0.16, 0.15],
    butt: [0.12, 1.04, 0.19],
    pitch: 0.16,
    yaw: -0.45,
    twist: -0.08,
    footPitchL: 0.0,
    footPitchR: 0.55,
    shirt: 0.82,
  }),
  P(A_KNEEL, {
    // Deep decelerating lunge, rifle swinging onto target
    hip: [-0.12, 0.62, 0],
    sh: [0.04, 1.06, 0],
    head: [0.13, 1.26, 0.02],
    la: [0.36, 0.10, -0.14],
    ra: [-0.52, 0.14, 0.16],
    butt: [0.12, 1.02, 0.16],
    pitch: 0.04,
    yaw: -0.15,
    footPitchR: 0.85,
    rk: [0.35, -0.85, 0.12],
    shirt: 0.70,
  }),
  P(A_KNEEL, {
    // Settle overshoot on knee
    hip: [-0.14, 0.50, 0],
    sh: [0.02, 0.95, 0],
    head: [0.11, 1.17, 0.03],
    la: [0.34, 0.10, -0.14],
    ra: [-0.54, 0.14, 0.16],
    butt: [0.11, 0.96, 0.15],
    pitch: -0.02,
    footPitchR: 1.05,
    shirt: 0.60,
  }),
  A_KNEEL,
];

/* 6. AIM LOOPS (4 frames each, loop): breathing, tiny weapon sway, look to side */
const AIM_STAND_FRAMES = [
  A_STAND,
  P(A_STAND, { sh: [0.05, 1.435, 0.006], head: [0.13, 1.652, 0.035], butt: [0.14, 1.442, 0.154], pitch: 0.015, yaw: 0.02, headYaw: 0.06 }),
  P(A_STAND, { sh: [0.048, 1.425, 0.003], head: [0.13, 1.645, 0.03], butt: [0.14, 1.432, 0.15], pitch: 0.005, yaw: -0.015, headYaw: 0.24 }),
  P(A_STAND, { sh: [0.05, 1.412, -0.005], head: [0.13, 1.635, 0.026], butt: [0.14, 1.422, 0.147], pitch: -0.01, yaw: -0.01, headYaw: -0.12 }),
];

const AIM_KNEEL_FRAMES = [
  A_KNEEL,
  P(A_KNEEL, { sh: [0.0, 1.005, 0.005], head: [0.09, 1.222, 0.034], butt: [0.10, 1.012, 0.154], pitch: 0.015, yaw: 0.02, headYaw: 0.05 }),
  P(A_KNEEL, { sh: [-0.004, 0.995, 0.0], head: [0.09, 1.214, 0.03], butt: [0.10, 1.002, 0.15], pitch: 0.004, yaw: -0.015, headYaw: -0.22 }),
  P(A_KNEEL, { sh: [0.0, 0.984, -0.005], head: [0.09, 1.204, 0.026], butt: [0.10, 0.994, 0.147], pitch: -0.01, yaw: 0.01, headYaw: 0.16 }),
];

const AIM_PRONE_FRAMES = [
  A_PRONE,
  P(A_PRONE, { sh: [-0.04, 0.282, 0.004], head: [0.13, 0.432, 0.033], butt: [0.09, 0.29, 0.153], pitch: 0.03, yaw: 0.015, headYaw: 0.04 }),
  P(A_PRONE, { sh: [-0.042, 0.274, 0.0], head: [0.13, 0.424, 0.03], butt: [0.09, 0.282, 0.15], pitch: 0.02, yaw: -0.015, headYaw: 0.22 }),
  P(A_PRONE, { sh: [-0.04, 0.264, -0.004], head: [0.13, 0.415, 0.027], butt: [0.09, 0.275, 0.147], pitch: 0.012, yaw: 0.008, headYaw: -0.14 }),
];

/* 7. FIRING LOOPS (4 frames each, loop): recoil through shoulder, chest twist, and head */
const FIRE_STAND_FRAMES = [
  A_STAND,
  P(A_STAND, {
    sh: [-0.01, 1.43, 0.02],
    head: [0.08, 1.66, 0.04],
    butt: [0.08, 1.45, 0.16],
    pitch: 0.10,
    yaw: 0.03,
    twist: 0.10,
    headPitch: -0.06,
  }),
  P(A_STAND, {
    sh: [0.02, 1.422, 0.01],
    head: [0.10, 1.648, 0.035],
    butt: [0.11, 1.438, 0.155],
    pitch: 0.065,
    yaw: 0.015,
    twist: 0.06,
    headPitch: 0.0,
  }),
  P(A_STAND, {
    sh: [0.06, 1.415, -0.005],
    head: [0.14, 1.635, 0.028],
    butt: [0.145, 1.426, 0.148],
    pitch: -0.015,
    twist: -0.02,
    headPitch: 0.08,
  }),
];

const FIRE_KNEEL_FRAMES = [
  A_KNEEL,
  P(A_KNEEL, {
    sh: [-0.055, 1.005, 0.02],
    head: [0.04, 1.23, 0.04],
    butt: [0.045, 1.02, 0.16],
    pitch: 0.095,
    yaw: 0.025,
    twist: 0.09,
    headPitch: -0.05,
  }),
  P(A_KNEEL, {
    sh: [-0.025, 0.996, 0.01],
    head: [0.065, 1.218, 0.035],
    butt: [0.075, 1.008, 0.155],
    pitch: 0.06,
    yaw: 0.015,
    twist: 0.05,
    headPitch: 0.01,
  }),
  P(A_KNEEL, {
    sh: [0.01, 0.985, -0.004],
    head: [0.098, 1.205, 0.028],
    butt: [0.105, 0.996, 0.148],
    pitch: -0.01,
    twist: -0.02,
    headPitch: 0.07,
  }),
];

const FIRE_PRONE_FRAMES = [
  A_PRONE,
  P(A_PRONE, {
    sh: [-0.08, 0.282, 0.012],
    head: [0.09, 0.435, 0.036],
    butt: [0.045, 0.295, 0.155],
    pitch: 0.075,
    twist: 0.06,
    headPitch: -0.11,
  }),
  P(A_PRONE, {
    sh: [-0.06, 0.275, 0.006],
    head: [0.11, 0.426, 0.033],
    butt: [0.068, 0.286, 0.152],
    pitch: 0.05,
    twist: 0.03,
    headPitch: -0.08,
  }),
  P(A_PRONE, {
    sh: [-0.035, 0.268, -0.003],
    head: [0.135, 0.418, 0.028],
    butt: [0.092, 0.278, 0.148],
    pitch: 0.015,
    headPitch: -0.04,
  }),
];

/* 8. MACHINE GUN (prone) */
const MG_PRONE_FRAMES = [
  A_PRONE,
  P(A_PRONE, {
    sh: [-0.075, 0.282, 0.014],
    head: [0.10, 0.432, 0.040],
    butt: [0.055, 0.292, 0.158],
    pitch: 0.055,
    yaw: 0.02,
    twist: 0.06,
    headPitch: -0.09,
  }),
  P(A_PRONE, {
    sh: [-0.05, 0.268, -0.012],
    head: [0.12, 0.420, 0.024],
    butt: [0.078, 0.278, 0.144],
    pitch: 0.032,
    yaw: -0.02,
    twist: -0.04,
    headPitch: -0.06,
  }),
  P(A_PRONE, {
    sh: [-0.07, 0.278, 0.010],
    head: [0.105, 0.428, 0.036],
    butt: [0.06, 0.288, 0.155],
    pitch: 0.048,
    yaw: 0.012,
    twist: 0.04,
    headPitch: -0.08,
  }),
];

const MG_FEED_FRAMES = [
  A_PRONE,
  P(A_PRONE, {
    // Left hand lifts to open top cover
    sh: [-0.04, 0.30, 0.01],
    head: [0.14, 0.45, 0.02],
    headYaw: -0.15,
    headPitch: 0.16,
    handL: [0.46, 0.38, 0.06],
    handLMix: 1,
  }),
  P(A_PRONE, {
    // Reach down to ammo box on left
    sh: [-0.03, 0.31, -0.02],
    head: [0.14, 0.45, -0.02],
    headYaw: -0.32,
    headPitch: 0.26,
    twist: -0.14,
    handL: [0.36, 0.15, -0.16],
    handLMix: 1,
  }),
  P(A_PRONE, {
    // Lay new belt across feed tray
    sh: [-0.04, 0.30, 0.0],
    head: [0.14, 0.45, 0.01],
    headYaw: -0.10,
    headPitch: 0.20,
    handL: [0.48, 0.31, 0.04],
    handLMix: 1,
  }),
  P(A_PRONE, {
    // Slap feed cover shut
    sh: [-0.04, 0.285, 0.01],
    head: [0.13, 0.435, 0.03],
    headYaw: -0.05,
    headPitch: 0.08,
    handL: [0.46, 0.34, 0.08],
    handLMix: 1,
  }),
  A_PRONE,
];

/* 9. RELOAD (kneel & prone, 8 frames each): left hand removes mag, reaches pouch, inserts new mag, pulls charging handle */
const RELOAD_KNEEL_FRAMES = [
  A_KNEEL,
  P(A_KNEEL, {
    // Tilt rifle slightly up/inward, left hand grips magazine
    sh: [0.02, 0.98, 0.01],
    head: [0.12, 1.19, 0.02],
    butt: [0.08, 0.92, 0.17],
    pitch: 0.26,
    yaw: -0.22,
    headPitch: 0.24,
    headYaw: -0.12,
    handL: [0.42, 0.90, 0.05],
    handLMix: 1,
    magHand: 0,
  }),
  P(A_KNEEL, {
    // Pull magazine out downward
    sh: [0.02, 0.97, 0.01],
    head: [0.12, 1.18, 0.02],
    butt: [0.08, 0.92, 0.17],
    pitch: 0.28,
    yaw: -0.24,
    headPitch: 0.28,
    handL: [0.36, 0.72, -0.06],
    handLMix: 1,
    magHand: 1,
  }),
  P(A_KNEEL, {
    // Reach to waist pouch for fresh magazine
    sh: [0.01, 0.96, -0.01],
    head: [0.11, 1.17, 0.0],
    butt: [0.08, 0.93, 0.17],
    pitch: 0.30,
    yaw: -0.26,
    twist: -0.12,
    headPitch: 0.32,
    headYaw: -0.22,
    handL: [0.14, 0.66, -0.22],
    handLMix: 1,
    magHand: 1,
  }),
  P(A_KNEEL, {
    // Bring fresh magazine up under magwell
    sh: [0.02, 0.97, 0.0],
    head: [0.12, 1.18, 0.02],
    butt: [0.08, 0.92, 0.17],
    pitch: 0.26,
    yaw: -0.22,
    twist: -0.04,
    headPitch: 0.26,
    handL: [0.39, 0.80, 0.0],
    handLMix: 1,
    magHand: 1,
  }),
  P(A_KNEEL, {
    // Seat fresh magazine firmly
    sh: [0.02, 0.98, 0.01],
    head: [0.12, 1.19, 0.02],
    butt: [0.08, 0.93, 0.17],
    pitch: 0.22,
    yaw: -0.18,
    headPitch: 0.22,
    handL: [0.44, 0.91, 0.06],
    handLMix: 1,
    magHand: 0,
  }),
  P(A_KNEEL, {
    // Pull charging handle back
    sh: [0.01, 0.985, 0.02],
    head: [0.10, 1.20, 0.03],
    butt: [0.09, 0.96, 0.16],
    pitch: 0.14,
    yaw: -0.12,
    twist: 0.06,
    headPitch: 0.14,
    handL: [0.32, 0.99, 0.12],
    handLMix: 1,
    magHand: 0,
  }),
  A_KNEEL,
];

const RELOAD_PRONE_FRAMES = [
  A_PRONE,
  P(A_PRONE, {
    sh: [-0.03, 0.30, 0.03],
    head: [0.14, 0.44, 0.04],
    butt: [0.08, 0.30, 0.16],
    pitch: 0.18,
    yaw: -0.16,
    headPitch: 0.18,
    handL: [0.42, 0.26, 0.08],
    handLMix: 1,
    magHand: 0,
  }),
  P(A_PRONE, {
    sh: [-0.03, 0.31, 0.04],
    head: [0.14, 0.45, 0.05],
    butt: [0.08, 0.31, 0.17],
    pitch: 0.20,
    yaw: -0.18,
    twist: 0.10,
    headPitch: 0.22,
    handL: [0.34, 0.16, -0.08],
    handLMix: 1,
    magHand: 1,
  }),
  P(A_PRONE, {
    sh: [-0.04, 0.31, 0.05],
    head: [0.13, 0.45, 0.05],
    butt: [0.08, 0.31, 0.17],
    pitch: 0.20,
    yaw: -0.20,
    twist: 0.14,
    headPitch: 0.24,
    headYaw: -0.20,
    handL: [0.04, 0.16, -0.26],
    handLMix: 1,
    magHand: 1,
  }),
  P(A_PRONE, {
    sh: [-0.03, 0.31, 0.04],
    head: [0.14, 0.45, 0.04],
    butt: [0.08, 0.31, 0.17],
    pitch: 0.18,
    yaw: -0.16,
    twist: 0.08,
    headPitch: 0.20,
    handL: [0.36, 0.18, -0.04],
    handLMix: 1,
    magHand: 1,
  }),
  P(A_PRONE, {
    sh: [-0.03, 0.30, 0.02],
    head: [0.14, 0.44, 0.03],
    butt: [0.08, 0.30, 0.16],
    pitch: 0.14,
    yaw: -0.12,
    headPitch: 0.12,
    handL: [0.43, 0.25, 0.08],
    handLMix: 1,
    magHand: 0,
  }),
  P(A_PRONE, {
    sh: [-0.04, 0.29, 0.02],
    head: [0.13, 0.43, 0.03],
    butt: [0.09, 0.29, 0.15],
    pitch: 0.08,
    yaw: -0.06,
    headPitch: 0.04,
    handL: [0.32, 0.30, 0.11],
    handLMix: 1,
    magHand: 0,
  }),
  A_PRONE,
];

/* 10. AT_KNEEL (8 frames): shoulder RPG-7/Dragon, aim, fire (grenade shrinks), rock back, lower */
const AT_KNEEL_FRAMES = [
  P(A_KNEEL, { butt: [0.10, 0.78, 0.22], pitch: -0.25, yaw: -0.28, headPitch: 0.12, rocket: 1 }),
  P(A_KNEEL, { sh: [0.02, 0.99, 0.01], head: [0.10, 1.21, 0.01], butt: [0.08, 0.92, 0.18], pitch: -0.06, yaw: -0.10, rocket: 1 }),
  P(A_KNEEL, { sh: [0.02, 1.00, 0.0], head: [0.10, 1.20, 0.05], butt: [0.09, 1.00, 0.16], pitch: 0.02, yaw: 0.0, headPitch: 0.04, rocket: 1 }),
  P(A_KNEEL, { sh: [0.03, 1.00, 0.0], head: [0.11, 1.195, 0.055], butt: [0.10, 1.00, 0.16], pitch: 0.03, yaw: 0.0, headPitch: 0.05, rocket: 1 }),
  P(A_KNEEL, {
    // FIRE! Grenade gone (rocket: 0), sharp launch jolt
    sh: [-0.04, 0.99, 0.02],
    head: [0.05, 1.18, 0.05],
    butt: [0.04, 1.01, 0.16],
    pitch: 0.10,
    twist: 0.08,
    headPitch: 0.12,
    rocket: 0,
  }),
  P(A_KNEEL, {
    // Rock back from blast
    sh: [-0.07, 0.97, 0.02],
    head: [0.02, 1.19, 0.04],
    butt: [0.03, 0.99, 0.17],
    pitch: 0.06,
    twist: 0.10,
    rocket: 0,
  }),
  P(A_KNEEL, {
    // Lower empty tube
    sh: [-0.01, 0.98, 0.0],
    head: [0.08, 1.20, 0.02],
    butt: [0.09, 0.86, 0.20],
    pitch: -0.15,
    yaw: -0.18,
    rocket: 0,
  }),
  P(A_KNEEL, { butt: [0.10, 0.78, 0.22], pitch: -0.25, yaw: -0.28, headPitch: 0.12, rocket: 0 }),
];

/* 11. STINGER_STAND (8 frames): raise, track sky target, fire, lower */
const STINGER_STAND_FRAMES = [
  P(A_STAND, { butt: [0.12, 1.16, 0.22], pitch: -0.20, yaw: -0.30 }),
  P(A_STAND, { sh: [0.04, 1.42, 0.0], head: [0.12, 1.64, 0.02], butt: [0.12, 1.38, 0.18], pitch: 0.20, yaw: -0.22, headPitch: -0.18 }),
  P(A_STAND, { sh: [0.02, 1.43, 0.0], head: [0.10, 1.65, 0.04], butt: [0.10, 1.44, 0.16], pitch: 0.44, yaw: -0.18, twist: -0.14, headYaw: -0.18, headPitch: -0.36 }),
  P(A_STAND, { sh: [0.01, 1.43, 0.0], head: [0.09, 1.65, 0.05], butt: [0.10, 1.44, 0.16], pitch: 0.52, yaw: 0.08, twist: 0.06, headYaw: 0.08, headPitch: -0.42 }),
  P(A_STAND, { sh: [0.0, 1.43, 0.0], head: [0.08, 1.65, 0.05], butt: [0.09, 1.44, 0.16], pitch: 0.58, yaw: 0.18, twist: 0.14, headYaw: 0.18, headPitch: -0.46 }),
  P(A_STAND, {
    // FIRE! Brace knees & rock back
    hip: [-0.08, 0.90, 0.01],
    sh: [-0.06, 1.37, 0.02],
    head: [0.02, 1.59, 0.05],
    butt: [0.04, 1.39, 0.17],
    pitch: 0.64,
    yaw: 0.20,
    twist: 0.18,
    headYaw: 0.18,
    headPitch: -0.40,
  }),
  P(A_STAND, { sh: [0.02, 1.42, 0.0], head: [0.10, 1.64, 0.03], butt: [0.11, 1.34, 0.19], pitch: 0.18, yaw: -0.05, headPitch: -0.12 }),
  P(A_STAND, { butt: [0.12, 1.16, 0.22], pitch: -0.20, yaw: -0.30 }),
];

/* 12. DUCK (5 frames): near impact — head down, shoulders up, hand on helmet, back up */
const DUCK_FRAMES = [
  A_KNEEL,
  P(A_KNEEL, {
    hip: [-0.14, 0.53, 0],
    sh: [0.06, 0.88, 0],
    head: [0.18, 0.98, 0.0],
    butt: [0.12, 0.78, 0.18],
    pitch: -0.25,
    yaw: -0.35,
    headPitch: 0.55,
    rk: [0.25, -0.75, 0.2],
    handL: [0.16, 1.10, -0.08],
    handLMix: 1,
    shirt: 0.52,
  }),
  P(A_KNEEL, {
    hip: [-0.16, 0.52, 0],
    sh: [0.10, 0.80, 0],
    head: [0.22, 0.88, 0.0],
    butt: [0.12, 0.70, 0.19],
    pitch: -0.35,
    yaw: -0.45,
    headPitch: 0.72,
    rk: [0.35, -0.65, 0.25],
    handL: [0.20, 1.02, -0.06],
    handLMix: 1,
    shirt: 0.46,
  }),
  P(A_KNEEL, {
    hip: [-0.13, 0.53, 0],
    sh: [0.03, 0.94, 0],
    head: [0.12, 1.12, 0.02],
    butt: [0.11, 0.92, 0.16],
    pitch: -0.10,
    yaw: -0.15,
    headPitch: 0.25,
    handL: [0.24, 1.04, -0.12],
    handLMix: 0.5,
    shirt: 0.58,
  }),
  A_KNEEL,
];

/* 13. HIT / FALLING (7 frames each, no blood/wounds, last frame still man on ground, weapon beside him) */
const HIT_FALL_BACK_FRAMES = [
  A_STAND,
  P(A_STAND, {
    // Hit stagger backward
    hip: [-0.08, 0.90, 0.01],
    sh: [-0.14, 1.34, 0.02],
    head: [-0.18, 1.56, 0.02],
    la: [0.26, 0.10, -0.15],
    ra: [-0.26, 0.11, 0.18],
    butt: [-0.04, 1.24, 0.20],
    pitch: 0.45,
    yaw: -0.25,
    twist: 0.18,
    headPitch: -0.35,
  }),
  P(A_STAND, {
    // Knees buckle, falling back
    hip: [-0.26, 0.66, 0.02],
    sh: [-0.46, 1.04, 0.04],
    head: [-0.56, 1.24, 0.04],
    la: [0.22, 0.11, -0.16],
    ra: [-0.16, 0.14, 0.20],
    butt: [-0.22, 0.88, 0.30],
    pitch: 0.30,
    yaw: 0.20,
    twist: 0.24,
    headPitch: -0.45,
    handL: [-0.24, 1.02, -0.34],
    handLMix: 1,
    shirt: 0.80,
  }),
  P(A_STAND, {
    // Hips hit ground
    hip: [-0.42, 0.24, 0.02],
    sh: [-0.76, 0.50, 0.04],
    head: [-0.90, 0.64, 0.04],
    la: [0.16, 0.12, -0.18],
    ra: [0.06, 0.14, 0.22],
    butt: [-0.28, 0.34, 0.42],
    pitch: 0.05,
    yaw: 0.35,
    headPitch: -0.55,
    handL: [-0.56, 0.46, -0.38],
    handR: [-0.44, 0.40, 0.36],
    handLMix: 1,
    handRMix: 1,
    wepDrop: 0.4,
    flat: 0.5,
    shirt: 0.45,
  }),
  P(A_STAND, {
    // Back slams ground, feet bounce slightly
    hip: [-0.48, 0.25, 0.02],
    sh: [-0.92, 0.27, 0.03],
    head: [-1.14, 0.29, 0.02],
    la: [0.28, 0.18, -0.22],
    ra: [0.22, 0.16, 0.26],
    butt: [-0.36, 0.12, 0.46],
    pitch: 0.0,
    yaw: 0.45,
    headPitch: -0.95,
    footPitchL: 0.5,
    footPitchR: 0.5,
    elL: [0.0, 0.15, -1],
    elR: [0.0, 0.15, 1],
    handL: [-0.82, 0.18, -0.44],
    handR: [-0.74, 0.18, 0.42],
    handLMix: 1,
    handRMix: 1,
    wepDrop: 0.85,
    flat: 0.9,
    shirt: 0.15,
  }),
  P(A_STAND, {
    // Settle
    hip: [-0.48, 0.25, 0.02],
    sh: [-0.93, 0.265, 0.03],
    head: [-1.15, 0.27, 0.02],
    la: [0.32, 0.11, -0.22],
    ra: [0.28, 0.11, 0.25],
    butt: [-0.38, 0.10, 0.48],
    pitch: 0.0,
    yaw: 0.50,
    headPitch: -1.10,
    footPitchL: 0.65,
    footPitchR: 0.70,
    elL: [0.0, 0.15, -1],
    elR: [0.0, 0.15, 1],
    handL: [-0.84, 0.16, -0.42],
    handR: [-0.78, 0.16, 0.40],
    handLMix: 1,
    handRMix: 1,
    wepDrop: 1.0,
    flat: 1.0,
    shirt: 0.05,
  }),
  P(A_STAND, {
    // Final still man on ground, weapon beside him
    hip: [-0.48, 0.25, 0.02],
    sh: [-0.93, 0.26, 0.03],
    head: [-1.15, 0.265, 0.02],
    la: [0.32, 0.105, -0.22],
    ra: [0.28, 0.105, 0.25],
    butt: [-0.38, 0.10, 0.48],
    pitch: 0.0,
    yaw: 0.50,
    headPitch: -1.12,
    footPitchL: 0.65,
    footPitchR: 0.70,
    elL: [0.0, 0.15, -1],
    elR: [0.0, 0.15, 1],
    handL: [-0.84, 0.16, -0.42],
    handR: [-0.78, 0.16, 0.40],
    handLMix: 1,
    handRMix: 1,
    wepDrop: 1.0,
    flat: 1.0,
    shirt: 0.05,
  }),
];

const HIT_FALL_SIDE_FRAMES = [
  A_STAND,
  P(A_STAND, {
    hip: [-0.04, 0.88, 0.08],
    sh: [0.02, 1.30, 0.18],
    head: [0.08, 1.50, 0.24],
    butt: [0.10, 1.24, 0.30],
    pitch: -0.15,
    yaw: 0.25,
    twist: 0.25,
    headYaw: 0.22,
  }),
  P(A_STAND, {
    hip: [-0.06, 0.62, 0.22],
    sh: [-0.02, 0.94, 0.44],
    head: [0.02, 1.10, 0.56],
    la: [0.22, 0.11, -0.12],
    ra: [-0.14, 0.12, 0.22],
    butt: [0.10, 0.82, 0.56],
    pitch: -0.35,
    yaw: 0.45,
    handL: [0.12, 0.84, 0.12],
    handLMix: 0.9,
    shirt: 0.70,
  }),
  P(A_STAND, {
    hip: [-0.10, 0.28, 0.36],
    sh: [0.04, 0.46, 0.70],
    head: [0.12, 0.54, 0.88],
    la: [0.10, 0.14, -0.18],
    ra: [-0.18, 0.12, 0.12],
    butt: [0.20, 0.24, 0.78],
    pitch: -0.10,
    yaw: 0.65,
    elL: [0.3, 0.2, -0.8],
    elR: [0.3, 0.2, 0.8],
    handL: [0.18, 0.32, 0.42],
    handR: [0.22, 0.24, 0.84],
    handLMix: 1,
    handRMix: 1,
    wepDrop: 0.5,
    flat: 0.6,
    shirt: 0.35,
  }),
  P(A_STAND, {
    hip: [-0.20, 0.21, 0.36],
    sh: [0.08, 0.23, 0.74],
    head: [0.20, 0.24, 0.94],
    la: [-0.52, 0.14, -0.10],
    ra: [-0.60, 0.14, 0.18],
    butt: [0.26, 0.12, 0.74],
    pitch: 0.0,
    yaw: 0.80,
    footPitchL: 0.85,
    footPitchR: 0.85,
    lk: [0.4, 0.25, -0.8],
    rk: [0.4, 0.15, 0.8],
    elL: [0.3, 0.25, -0.8],
    elR: [0.3, 0.25, 0.8],
    handL: [0.28, 0.16, 0.50],
    handR: [0.34, 0.15, 0.88],
    handLMix: 1,
    handRMix: 1,
    wepDrop: 0.9,
    flat: 0.95,
    shirt: 0.10,
  }),
  P(A_STAND, {
    hip: [-0.20, 0.21, 0.36],
    sh: [0.08, 0.22, 0.75],
    head: [0.20, 0.23, 0.96],
    la: [-0.54, 0.12, -0.10],
    ra: [-0.62, 0.12, 0.18],
    butt: [0.26, 0.10, 0.74],
    pitch: 0.0,
    yaw: 0.82,
    footPitchL: 0.95,
    footPitchR: 0.95,
    lk: [0.4, 0.25, -0.8],
    rk: [0.4, 0.15, 0.8],
    elL: [0.3, 0.25, -0.8],
    elR: [0.3, 0.25, 0.8],
    handL: [0.28, 0.15, 0.52],
    handR: [0.34, 0.14, 0.90],
    handLMix: 1,
    handRMix: 1,
    wepDrop: 1.0,
    flat: 1.0,
    shirt: 0.05,
  }),
  P(A_STAND, {
    hip: [-0.20, 0.21, 0.36],
    sh: [0.08, 0.22, 0.75],
    head: [0.20, 0.225, 0.96],
    la: [-0.54, 0.11, -0.10],
    ra: [-0.62, 0.11, 0.18],
    butt: [0.26, 0.10, 0.74],
    pitch: 0.0,
    yaw: 0.82,
    footPitchL: 0.95,
    footPitchR: 0.95,
    lk: [0.4, 0.25, -0.8],
    rk: [0.4, 0.15, 0.8],
    elL: [0.3, 0.25, -0.8],
    elR: [0.3, 0.25, 0.8],
    handL: [0.28, 0.15, 0.52],
    handR: [0.34, 0.14, 0.90],
    handLMix: 1,
    handRMix: 1,
    wepDrop: 1.0,
    flat: 1.0,
    shirt: 0.05,
  }),
];

const HIT_KNEEL_DROP_FRAMES = [
  A_KNEEL,
  P(A_KNEEL, {
    hip: [-0.14, 0.52, 0.04],
    sh: [0.08, 0.86, 0.08],
    head: [0.20, 1.04, 0.10],
    butt: [0.14, 0.80, 0.22],
    pitch: -0.28,
    yaw: 0.10,
    headPitch: 0.35,
    rk: [0.25, -0.7, 0.2],
  }),
  P(A_KNEEL, {
    hip: [-0.22, 0.42, 0.08],
    sh: [0.12, 0.62, 0.14],
    head: [0.28, 0.74, 0.16],
    la: [0.18, 0.10, -0.16],
    ra: [-0.66, 0.12, 0.18],
    butt: [0.18, 0.46, 0.32],
    pitch: -0.35,
    yaw: 0.25,
    rk: [0.25, -0.3, 0.7],
    handL: [0.32, 0.34, -0.16],
    handLMix: 0.9,
    wepDrop: 0.35,
    flat: 0.4,
    shirt: 0.40,
  }),
  P(A_PRONE, {
    hip: [-0.36, 0.22, 0.08],
    sh: [0.08, 0.30, 0.12],
    head: [0.28, 0.32, 0.14],
    la: [-0.82, 0.11, -0.22],
    ra: [-1.05, 0.11, 0.24],
    butt: [0.12, 0.18, 0.42],
    pitch: -0.05,
    yaw: 0.32,
    elL: [0.1, 0.15, -1],
    elR: [0.1, 0.15, 1],
    handL: [0.26, 0.16, -0.26],
    handR: [0.16, 0.16, 0.36],
    handLMix: 1,
    handRMix: 1,
    wepDrop: 0.75,
    flat: 0.8,
    shirt: 0.15,
  }),
  P(A_PRONE, {
    hip: [-0.46, 0.19, 0.06],
    sh: [-0.01, 0.21, 0.08],
    head: [0.20, 0.22, 0.10],
    la: [-1.22, 0.11, -0.26],
    ra: [-1.20, 0.11, 0.28],
    butt: [0.08, 0.11, 0.46],
    pitch: 0.0,
    yaw: 0.38,
    headPitch: 0.55,
    elL: [0.1, 0.15, -1],
    elR: [0.1, 0.15, 1],
    handL: [0.18, 0.14, -0.32],
    handR: [0.12, 0.14, 0.38],
    handLMix: 1,
    handRMix: 1,
    wepDrop: 1.0,
    flat: 1.0,
    shirt: 0.02,
  }),
  P(A_PRONE, {
    hip: [-0.46, 0.19, 0.06],
    sh: [-0.01, 0.205, 0.08],
    head: [0.20, 0.21, 0.10],
    la: [-1.24, 0.105, -0.26],
    ra: [-1.22, 0.105, 0.28],
    butt: [0.08, 0.10, 0.46],
    pitch: 0.0,
    yaw: 0.38,
    headPitch: 0.60,
    elL: [0.1, 0.15, -1],
    elR: [0.1, 0.15, 1],
    handL: [0.18, 0.14, -0.32],
    handR: [0.12, 0.14, 0.38],
    handLMix: 1,
    handRMix: 1,
    wepDrop: 1.0,
    flat: 1.0,
    shirt: 0.02,
  }),
  P(A_PRONE, {
    hip: [-0.46, 0.19, 0.06],
    sh: [-0.01, 0.205, 0.08],
    head: [0.20, 0.21, 0.10],
    la: [-1.24, 0.105, -0.26],
    ra: [-1.22, 0.105, 0.28],
    butt: [0.08, 0.10, 0.46],
    pitch: 0.0,
    yaw: 0.38,
    headPitch: 0.60,
    elL: [0.1, 0.15, -1],
    elR: [0.1, 0.15, 1],
    handL: [0.18, 0.14, -0.32],
    handR: [0.12, 0.14, 0.38],
    handLMix: 1,
    handRMix: 1,
    wepDrop: 1.0,
    flat: 1.0,
    shirt: 0.02,
  }),
];

/* 14. EXIT RAMP (left & right, 8 frames each): bent out of 0.5 m rear ramp, step down, turn left/right */
function makeExitRamp(dir) {
  // dir = -1 for left, +1 for right
  return [
    P(A_RUN, {
      // 0: crouched inside carrier at y = 0.50 m deck height
      hip: [-0.06, 1.18, 0],
      sh: [0.24, 1.48, 0],
      head: [0.40, 1.62, 0],
      la: [0.26, 0.60, -0.12],
      ra: [-0.28, 0.62, 0.12],
      butt: [0.24, 1.24, 0.19],
      pitch: 0.22,
      yaw: -0.72,
      footPitchL: 0.0,
      footPitchR: 0.35,
      shirt: 0.80,
    }),
    P(A_RUN, {
      // 1: running down sloped ramp (y ≈ 0.36 m)
      hip: [-0.04, 1.04, 0],
      sh: [0.24, 1.36, 0],
      head: [0.40, 1.52, 0],
      la: [-0.20, 0.52, -0.12],
      ra: [0.30, 0.42, 0.12],
      butt: [0.24, 1.14, 0.20],
      pitch: 0.26,
      yaw: -0.72,
      footPitchL: 0.35,
      footPitchR: 0.15,
      shirt: 0.82,
    }),
    P(A_RUN, {
      // 2: stepping off ramp lip toward ground
      hip: [-0.02, 0.88, 0],
      sh: [0.22, 1.24, 0],
      head: [0.37, 1.42, 0],
      la: [0.34, 0.24, -0.12],
      ra: [-0.30, 0.40, 0.12],
      butt: [0.22, 1.02, 0.20],
      pitch: 0.30,
      yaw: -0.72,
      footPitchL: 0.05,
      footPitchR: 0.48,
      shirt: 0.85,
    }),
    P(A_RUN, {
      // 3: front foot hits ground, knees absorb 0.5 m drop
      hip: [-0.04, 0.72, dir * 0.04],
      sh: [0.18, 1.10, dir * 0.06],
      head: [0.32, 1.28, dir * 0.08],
      la: [0.26, 0.10, -0.12],
      ra: [-0.26, 0.20, 0.14],
      butt: [0.20, 0.88, 0.20 + dir * 0.05],
      pitch: 0.30,
      yaw: -0.70 + dir * 0.18,
      twist: dir * 0.14,
      headYaw: dir * 0.28,
      footPitchL: 0.0,
      footPitchR: 0.35,
      shirt: 0.82,
    }),
    P(A_RUN, {
      // 4: push off and cut left/right
      hip: [-0.02, 0.82, dir * 0.14],
      sh: [0.18, 1.22, dir * 0.20],
      head: [0.32, 1.41, dir * 0.24],
      la: [-0.18, 0.14, -0.06 + dir * 0.08],
      ra: [0.28, 0.12, 0.14 + dir * 0.16],
      butt: [0.20, 0.98, 0.20 + dir * 0.18],
      pitch: 0.32,
      yaw: -0.68 + dir * 0.38,
      twist: dir * 0.24,
      headYaw: dir * 0.42,
      footPitchL: 0.35,
      footPitchR: 0.0,
      shirt: 0.88,
    }),
    P(A_RUN, {
      // 5: accelerating into flank turn
      hip: [-0.02, 0.87, dir * 0.26],
      sh: [0.18, 1.30, dir * 0.34],
      head: [0.32, 1.50, dir * 0.38],
      la: [0.30, 0.22, -0.10 + dir * 0.26],
      ra: [-0.26, 0.15, 0.12 + dir * 0.24],
      butt: [0.22, 1.04, 0.20 + dir * 0.32],
      pitch: 0.34,
      yaw: -0.66 + dir * 0.42,
      twist: dir * 0.22,
      headYaw: dir * 0.40,
      footPitchL: 0.0,
      footPitchR: 0.42,
      shirt: 0.90,
    }),
    P(A_RUN, {
      // 6: stride settling into combat run
      hip: [-0.03, 0.86, dir * 0.36],
      sh: [0.18, 1.30, dir * 0.42],
      head: [0.32, 1.50, dir * 0.45],
      la: [0.12, 0.10, -0.12 + dir * 0.36],
      ra: [-0.34, 0.28, 0.12 + dir * 0.36],
      butt: [0.22, 1.04, 0.20 + dir * 0.40],
      pitch: 0.34,
      yaw: -0.68 + dir * 0.32,
      twist: dir * 0.14,
      headYaw: dir * 0.28,
      footPitchL: 0.0,
      footPitchR: 0.58,
      shirt: 0.92,
    }),
    P(A_RUN, {
      // 7: full combat run stride off to flank
      hip: [-0.03, 0.89, dir * 0.44],
      sh: [0.18, 1.33, dir * 0.48],
      head: [0.32, 1.53, dir * 0.50],
      la: [0.36, 0.10, -0.12 + dir * 0.44],
      ra: [-0.40, 0.34, 0.12 + dir * 0.44],
      butt: [0.22, 1.07, 0.20 + dir * 0.46],
      pitch: 0.34,
      yaw: -0.70 + dir * 0.22,
      twist: dir * 0.08,
      headYaw: dir * 0.15,
      footPitchL: -0.06,
      footPitchR: 0.68,
      shirt: 0.92,
    }),
  ];
}

/* 15. EXIT_TOP (8 frames): jumps down from 2 m BTR deck, lands with bent knees */
const EXIT_TOP_FRAMES = [
  P(A_STAND, {
    // 0: crouched on BTR roof (deck y = 2.00 m)
    hip: [-0.06, 2.74, 0],
    sh: [0.14, 3.12, 0],
    head: [0.26, 3.30, 0],
    la: [0.18, 2.10, -0.14],
    ra: [-0.14, 2.10, 0.14],
    butt: [0.18, 2.88, 0.20],
    pitch: 0.25,
    yaw: -0.65,
    headPitch: 0.35,
  }),
  P(A_STAND, {
    // 1: push off deck edge
    hip: [0.10, 2.66, 0],
    sh: [0.28, 3.06, 0],
    head: [0.38, 3.25, 0],
    la: [0.26, 2.02, -0.14],
    ra: [-0.08, 2.16, 0.14],
    butt: [0.30, 2.82, 0.20],
    pitch: 0.22,
    yaw: -0.68,
    footPitchL: 0.45,
    footPitchR: 0.55,
    headPitch: 0.40,
  }),
  P(A_STAND, {
    // 2: airborne descending (y ≈ 1.45 m)
    hip: [0.22, 2.08, 0],
    sh: [0.34, 2.50, 0],
    head: [0.44, 2.70, 0],
    la: [0.36, 1.38, -0.15],
    ra: [0.10, 1.46, 0.15],
    butt: [0.36, 2.28, 0.20],
    pitch: 0.30,
    yaw: -0.68,
    footPitchL: 0.35,
    footPitchR: 0.45,
    headPitch: 0.42,
  }),
  P(A_STAND, {
    // 3: airborne legs extending to meet ground (y ≈ 0.70 m)
    hip: [0.30, 1.36, 0],
    sh: [0.38, 1.78, 0],
    head: [0.46, 1.98, 0],
    la: [0.44, 0.58, -0.15],
    ra: [0.26, 0.62, 0.15],
    butt: [0.40, 1.56, 0.20],
    pitch: 0.32,
    yaw: -0.68,
    footPitchL: 0.22,
    footPitchR: 0.25,
    headPitch: 0.36,
  }),
  P(A_STAND, {
    // 4: touchdown on balls of feet
    hip: [0.34, 0.84, 0],
    sh: [0.46, 1.26, 0],
    head: [0.56, 1.46, 0],
    la: [0.48, 0.11, -0.15],
    ra: [0.30, 0.11, 0.16],
    butt: [0.48, 1.04, 0.20],
    pitch: 0.28,
    yaw: -0.68,
    footPitchL: 0.10,
    footPitchR: 0.12,
    headPitch: 0.24,
  }),
  P(A_STAND, {
    // 5: deep knee bend absorbing heavy 2 m landing
    hip: [0.34, 0.52, 0],
    sh: [0.56, 0.88, 0],
    head: [0.68, 1.06, 0],
    la: [0.48, 0.10, -0.16],
    ra: [0.30, 0.10, 0.16],
    butt: [0.54, 0.72, 0.20],
    pitch: 0.18,
    yaw: -0.65,
    footPitchL: 0.0,
    footPitchR: 0.0,
    headPitch: 0.28,
    shirt: 0.68,
  }),
  P(A_STAND, {
    // 6: rising out of landing crouch
    hip: [0.36, 0.78, 0],
    sh: [0.50, 1.22, 0],
    head: [0.60, 1.43, 0.02],
    la: [0.50, 0.10, -0.15],
    ra: [0.24, 0.10, 0.16],
    butt: [0.54, 1.12, 0.18],
    pitch: 0.08,
    yaw: -0.35,
    headPitch: 0.10,
    shirt: 0.90,
  }),
  P(A_STAND, {
    // 7: upright combat stance ready
    hip: [0.36, 0.94, 0],
    sh: [0.44, 1.40, 0],
    head: [0.52, 1.62, 0.03],
    la: [0.62, 0.10, -0.15],
    ra: [0.14, 0.10, 0.17],
    butt: [0.52, 1.41, 0.15],
    pitch: 0.0,
    yaw: 0.0,
    headPitch: 0.06,
    shirt: 1.0,
  }),
];

/* 16. THROW_GRENADE (7 frames): right hand leaves rifle, cocks far back, whips forward, recovers */
const THROW_GRENADE_FRAMES = [
  A_KNEEL,
  P(A_KNEEL, {
    // Pull pin at chest, left hand holds rifle low
    sh: [0.02, 0.98, 0.0],
    head: [0.11, 1.20, 0.02],
    butt: [0.06, 0.84, -0.02],
    pitch: -0.20,
    yaw: -0.65,
    twist: 0.10,
    handR: [0.26, 0.96, 0.06],
    handRMix: 1,
  }),
  P(A_KNEEL, {
    // Wind up: twist right, right arm cocked back & up
    hip: [-0.14, 0.56, 0.02],
    sh: [-0.04, 1.02, 0.04],
    head: [0.06, 1.24, 0.03],
    butt: [0.04, 0.82, -0.06],
    pitch: -0.18,
    yaw: -0.78,
    twist: 0.44,
    headYaw: -0.12,
    headPitch: -0.10,
    handR: [-0.24, 1.22, 0.36],
    handRMix: 1,
    elR: [-0.4, -0.5, 0.8],
  }),
  P(A_KNEEL, {
    // Whip overhand throw!
    hip: [-0.08, 0.58, -0.02],
    sh: [0.10, 1.02, -0.02],
    head: [0.20, 1.22, 0.0],
    butt: [0.06, 0.84, -0.05],
    pitch: -0.22,
    yaw: -0.75,
    twist: -0.34,
    headYaw: 0.10,
    headPitch: -0.12,
    handR: [0.56, 1.32, 0.16],
    handRMix: 1,
    elR: [0.2, 0.2, 0.8],
  }),
  P(A_KNEEL, {
    // Follow-through across body
    hip: [-0.10, 0.54, -0.02],
    sh: [0.12, 0.96, -0.02],
    head: [0.22, 1.16, 0.0],
    butt: [0.08, 0.86, 0.04],
    pitch: -0.18,
    yaw: -0.55,
    twist: -0.38,
    headPitch: 0.08,
    handR: [0.46, 0.88, -0.10],
    handRMix: 1,
  }),
  P(A_KNEEL, {
    // Recover rifle to shoulder
    sh: [0.02, 0.98, 0.0],
    head: [0.10, 1.20, 0.02],
    butt: [0.09, 0.95, 0.14],
    pitch: -0.05,
    yaw: -0.12,
    twist: -0.08,
    handR: [0.34, 0.90, 0.14],
    handRMix: 0.4,
  }),
  A_KNEEL,
];

/* 17. SIGNAL_FORWARD (6 frames, squad leader): left arm raises high & sweeps forward */
const SIGNAL_FORWARD_FRAMES = [
  A_KNEEL,
  P(A_KNEEL, {
    sh: [0.02, 1.00, 0.0],
    head: [0.11, 1.22, 0.02],
    butt: [0.08, 0.90, 0.18],
    pitch: -0.22,
    yaw: -0.12,
    headYaw: -0.25,
    handL: [0.02, 1.46, -0.24],
    handLMix: 1,
    elL: [-0.2, 0.1, -0.9],
  }),
  P(A_KNEEL, {
    // Sweep forward
    sh: [0.05, 1.01, 0.0],
    head: [0.14, 1.23, 0.02],
    butt: [0.08, 0.90, 0.18],
    pitch: -0.22,
    yaw: -0.12,
    twist: 0.10,
    headYaw: 0.05,
    handL: [0.46, 1.24, -0.18],
    handLMix: 1,
    elL: [0.1, -0.4, -0.8],
  }),
  P(A_KNEEL, {
    // Second raise
    sh: [0.02, 1.00, 0.0],
    head: [0.11, 1.22, 0.02],
    butt: [0.08, 0.90, 0.18],
    pitch: -0.22,
    yaw: -0.12,
    headYaw: -0.18,
    handL: [0.04, 1.48, -0.24],
    handLMix: 1,
    elL: [-0.2, 0.1, -0.9],
  }),
  P(A_KNEEL, {
    // Second forward sweep
    sh: [0.05, 1.01, 0.0],
    head: [0.14, 1.23, 0.02],
    butt: [0.08, 0.90, 0.18],
    pitch: -0.22,
    yaw: -0.12,
    twist: 0.10,
    headYaw: 0.0,
    handL: [0.48, 1.20, -0.18],
    handLMix: 1,
    elL: [0.1, -0.4, -0.8],
  }),
  A_KNEEL,
];

/* 18. RADIO (6 frames, kneeling, handset at left ear) */
const RADIO_FRAMES = [
  A_KNEEL,
  P(A_KNEEL, {
    sh: [0.02, 0.97, 0.0],
    head: [0.11, 1.19, 0.01],
    butt: [0.08, 0.86, 0.18],
    pitch: -0.26,
    yaw: -0.35,
    headPitch: 0.14,
    handL: [0.10, 1.06, -0.18],
    handLMix: 1,
  }),
  P(A_KNEEL, {
    // Handset held to left ear, talking
    sh: [0.03, 0.96, 0.0],
    head: [0.12, 1.18, 0.0],
    butt: [0.08, 0.85, 0.18],
    pitch: -0.28,
    yaw: -0.38,
    headYaw: -0.12,
    headPitch: 0.16,
    handL: [0.12, 1.16, -0.11],
    handLMix: 1,
  }),
  P(A_KNEEL, {
    // Slight nod while listening/speaking
    sh: [0.03, 0.96, 0.0],
    head: [0.13, 1.17, 0.0],
    butt: [0.08, 0.85, 0.18],
    pitch: -0.28,
    yaw: -0.38,
    headYaw: 0.08,
    headPitch: 0.22,
    handL: [0.13, 1.15, -0.11],
    handLMix: 1,
  }),
  P(A_KNEEL, {
    // Lowering handset
    sh: [0.02, 0.97, 0.0],
    head: [0.11, 1.19, 0.01],
    butt: [0.08, 0.88, 0.17],
    pitch: -0.20,
    yaw: -0.25,
    headPitch: 0.12,
    handL: [0.14, 1.02, -0.16],
    handLMix: 0.8,
  }),
  A_KNEEL,
];

export const INF_MOVES = {
  run:            { frames: RUN_FRAMES,             time: 0.60, loop: true,  distance: 2.16 },
  rush_low:       { frames: RUSH_LOW_FRAMES,        time: 0.56, loop: true,  distance: 2.00 },
  walk:           { frames: WALK_FRAMES,            time: 1.04, loop: true,  distance: 1.44 },
  stand_to_kneel: { frames: STAND_TO_KNEEL_FRAMES,  time: 0.55, loop: false, distance: 0 },
  kneel_to_prone: { frames: KNEEL_TO_PRONE_FRAMES,  time: 0.72, loop: false, distance: 0 },
  prone_to_run:   { frames: PRONE_TO_RUN_FRAMES,    time: 0.75, loop: false, distance: 0.35 },
  run_to_kneel:   { frames: RUN_TO_KNEEL_FRAMES,    time: 0.60, loop: false, distance: 0.75 },
  aim_stand:      { frames: AIM_STAND_FRAMES,       time: 2.40, loop: true,  distance: 0 },
  aim_kneel:      { frames: AIM_KNEEL_FRAMES,       time: 2.40, loop: true,  distance: 0 },
  aim_prone:      { frames: AIM_PRONE_FRAMES,       time: 2.60, loop: true,  distance: 0 },
  fire_kneel:     { frames: FIRE_KNEEL_FRAMES,      time: 0.48, loop: true,  distance: 0 },
  fire_prone:     { frames: FIRE_PRONE_FRAMES,      time: 0.48, loop: true,  distance: 0 },
  fire_stand:     { frames: FIRE_STAND_FRAMES,      time: 0.48, loop: true,  distance: 0 },
  mg_prone:       { frames: MG_PRONE_FRAMES,        time: 0.36, loop: true,  distance: 0 },
  mg_feed:        { frames: MG_FEED_FRAMES,         time: 1.80, loop: false, distance: 0 },
  reload_kneel:   { frames: RELOAD_KNEEL_FRAMES,    time: 2.20, loop: false, distance: 0 },
  reload_prone:   { frames: RELOAD_PRONE_FRAMES,    time: 2.40, loop: false, distance: 0 },
  at_kneel:       { frames: AT_KNEEL_FRAMES,        time: 2.60, loop: false, distance: 0 },
  stinger_stand:  { frames: STINGER_STAND_FRAMES,   time: 2.80, loop: false, distance: 0 },
  duck:           { frames: DUCK_FRAMES,            time: 1.10, loop: false, distance: 0 },
  hit_fall_back:  { frames: HIT_FALL_BACK_FRAMES,   time: 1.15, loop: false, distance: 0 },
  hit_fall_side:  { frames: HIT_FALL_SIDE_FRAMES,   time: 1.15, loop: false, distance: 0 },
  hit_kneel_drop: { frames: HIT_KNEEL_DROP_FRAMES,  time: 1.05, loop: false, distance: 0 },
  exit_ramp_l:    { frames: makeExitRamp(-1),       time: 1.35, loop: false, distance: 2.20 },
  exit_ramp_r:    { frames: makeExitRamp(1),        time: 1.35, loop: false, distance: 2.20 },
  exit_top:       { frames: EXIT_TOP_FRAMES,        time: 1.30, loop: false, distance: 1.40 },
  throw_grenade:  { frames: THROW_GRENADE_FRAMES,   time: 1.45, loop: false, distance: 0 },
  signal_forward: { frames: SIGNAL_FORWARD_FRAMES,  time: 1.30, loop: false, distance: 0 },
  radio:          { frames: RADIO_FRAMES,           time: 1.80, loop: false, distance: 0 },
  drag_comrade:   { frames: DRAG_FRAMES,            time: 1.12, loop: true,  distance: -1.12 },
};

/* Pre-allocated pose object for zero-allocation poseAt(name, t). */
const _handLBuf = [0, 0, 0];
const _handRBuf = [0, 0, 0];
const _poseOut = {
  hip: [0, 0, 0],
  sh: [0, 0, 0],
  head: [0, 0, 0],
  la: [0, 0, 0],
  ra: [0, 0, 0],
  butt: [0, 0, 0],
  pitch: 0,
  yaw: 0,
  twist: 0,
  headYaw: 0,
  headPitch: 0,
  footPitchL: 0,
  footPitchR: 0,
  lk: [1, 0.15, -0.22],
  rk: [1, 0.15, 0.22],
  elL: [-0.15, -1, -0.75],
  elR: [-0.15, -1, 0.75],
  flat: 0,
  shirt: 1,
  handL: null,
  handR: null,
  handLMix: 0,
  handRMix: 0,
  rocket: 1,
  magHand: 0,
  wepDrop: 0,
};

function lerp3(out, a, b, f) {
  out[0] = a[0] + (b[0] - a[0]) * f;
  out[1] = a[1] + (b[1] - a[1]) * f;
  out[2] = a[2] + (b[2] - a[2]) * f;
}

/* Blended pose at t seconds, written into one reused object with zero allocations. */
export function poseAt(name, t) {
  const m = INF_MOVES[name] || INF_MOVES.aim_stand;
  const frames = m.frames;
  const n = frames.length;
  const dur = m.time || 1;
  let i0, i1, f;
  if (n <= 1) {
    i0 = 0; i1 = 0; f = 0;
  } else if (m.loop) {
    let u = (t / dur) % 1;
    if (u < 0) u += 1;
    const pos = u * n;
    i0 = Math.floor(pos) % n;
    i1 = (i0 + 1) % n;
    f = pos - Math.floor(pos);
  } else {
    const u = Math.max(0, Math.min(1, t / dur));
    const pos = u * (n - 1);
    i0 = Math.min(n - 1, Math.floor(pos));
    i1 = Math.min(n - 1, i0 + 1);
    f = pos - i0;
  }
  const a = frames[i0], b = frames[i1];
  lerp3(_poseOut.hip, a.hip, b.hip, f);
  lerp3(_poseOut.sh, a.sh, b.sh, f);
  lerp3(_poseOut.head, a.head, b.head, f);
  lerp3(_poseOut.la, a.la, b.la, f);
  lerp3(_poseOut.ra, a.ra, b.ra, f);
  lerp3(_poseOut.butt, a.butt, b.butt, f);
  lerp3(_poseOut.lk, a.lk, b.lk, f);
  lerp3(_poseOut.rk, a.rk, b.rk, f);
  lerp3(_poseOut.elL, a.elL, b.elL, f);
  lerp3(_poseOut.elR, a.elR, b.elR, f);

  _poseOut.pitch = a.pitch + (b.pitch - a.pitch) * f;
  _poseOut.yaw = a.yaw + (b.yaw - a.yaw) * f;
  _poseOut.twist = a.twist + (b.twist - a.twist) * f;
  _poseOut.headYaw = a.headYaw + (b.headYaw - a.headYaw) * f;
  _poseOut.headPitch = a.headPitch + (b.headPitch - a.headPitch) * f;
  _poseOut.footPitchL = a.footPitchL + (b.footPitchL - a.footPitchL) * f;
  _poseOut.footPitchR = a.footPitchR + (b.footPitchR - a.footPitchR) * f;
  _poseOut.flat = a.flat + (b.flat - a.flat) * f;
  _poseOut.shirt = a.shirt + (b.shirt - a.shirt) * f;
  _poseOut.rocket = a.rocket + (b.rocket - a.rocket) * f;
  _poseOut.magHand = a.magHand + (b.magHand - a.magHand) * f;
  _poseOut.wepDrop = a.wepDrop + (b.wepDrop - a.wepDrop) * f;

  _poseOut.handLMix = a.handLMix + (b.handLMix - a.handLMix) * f;
  if (a.handL && b.handL) {
    lerp3(_handLBuf, a.handL, b.handL, f);
    _poseOut.handL = _handLBuf;
  } else if (a.handL || b.handL) {
    const src = a.handL || b.handL;
    _handLBuf[0] = src[0]; _handLBuf[1] = src[1]; _handLBuf[2] = src[2];
    _poseOut.handL = _handLBuf;
  } else {
    _poseOut.handL = null;
  }

  _poseOut.handRMix = a.handRMix + (b.handRMix - a.handRMix) * f;
  if (a.handR && b.handR) {
    lerp3(_handRBuf, a.handR, b.handR, f);
    _poseOut.handR = _handRBuf;
  } else if (a.handR || b.handR) {
    const src = a.handR || b.handR;
    _handRBuf[0] = src[0]; _handRBuf[1] = src[1]; _handRBuf[2] = src[2];
    _poseOut.handR = _handRBuf;
  } else {
    _poseOut.handR = null;
  }

  return _poseOut;
}

/* ============================================================
   PART 3: THE SQUAD — buildSquadFrames(THREE, side, list, name, opts)
   list = [[role, x, z, turn, seed, phase], ...]
   Returns an array of BufferGeometry (one per frame of move `name`),
   each with position, normal, color and aCamo, identical vertex count across frames.
   opts: boolean (near) or { near = true, scale = 0.382, winter = false }
   ============================================================ */
export function buildSquadFrames(THREE, side, list, name, opts = true) {
  const near = typeof opts === 'boolean' ? opts : (opts.near !== undefined ? opts.near : true);
  const scale = typeof opts === 'object' && opts.scale !== undefined ? opts.scale : 0.382;
  const winter = typeof opts === 'object' && !!opts.winter;
  const m = INF_MOVES[name] || INF_MOVES.aim_stand;
  const nFrames = m.frames.length;
  const dur = m.time || 1;
  const camo = side === 'SU' ? (winter ? 6 : 0) : side === 'MUJ' ? 0 : side === 'UK' ? 1 : 6;
  const useGlobalMB = typeof globalThis.MB === 'function';
  if (useGlobalMB && globalThis.VMAT) ensureSoldierMaterials(globalThis.VMAT);

  const outFrames = new Array(nFrames);
  for (let f = 0; f < nFrames; f++) {
    const uBase = m.loop ? f / nFrames : (nFrames > 1 ? f / (nFrames - 1) : 0);
    const gs = new Array(list.length);
    for (let i = 0; i < list.length; i++) {
      const [role, x = 0, z = 0, turn = 0, seed = i + 1, phase = 0] = list[i];
      let tMan;
      if (m.loop) {
        const u = (((uBase + phase) % 1) + 1) % 1;
        tMan = u * dur;
      } else {
        const p = Math.max(0, Math.min(0.6, phase || 0));
        const u = p > 0 ? Math.max(0, Math.min(1, (uBase - p * 0.25) / (1 - p * 0.25))) : uBase;
        tMan = u * dur;
      }
      const pose = poseAt(name, tMan);
      const H = useGlobalMB ? new globalThis.MB(near, camo, false) : createSoldierMB(THREE, near, camo, false);
      buildSoldier(H, side, role, pose, seed);
      const g = H.geo(scale);
      if (turn) g.rotateY(turn);
      if (x || z) g.translate(x, 0, z);
      gs[i] = g;
    }

    const merged = new THREE.BufferGeometry();
    for (const [k, w] of [['position', 3], ['normal', 3], ['color', 3], ['aCamo', 1]]) {
      let total = 0;
      for (let i = 0; i < gs.length; i++) total += gs[i].attributes[k].array.length;
      const arr = new Float32Array(total);
      let off = 0;
      for (let i = 0; i < gs.length; i++) {
        const src = gs[i].attributes[k].array;
        arr.set(src, off);
        off += src.length;
      }
      merged.setAttribute(k, new THREE.BufferAttribute(arr, w));
    }
    for (let i = 0; i < gs.length; i++) gs[i].dispose();
    outFrames[f] = merged;
  }
  return outFrames;
}
