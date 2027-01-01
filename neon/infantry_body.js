/* ============================================================
   NEON INFANTRY — PART 1: THE BODY (neon/infantry_body.js)
   Pose-object soldier builder for US, SU, SF, MUJ and UK (autumn 1985).
   Metres, x forward, y up, z right, ground at y = 0.
   Guarantees identical vertex count and vertex order across ALL poses
   for a given (side, role, seed, near) so vertex-shader morphing works.
   No external assets, no textures, code only.
   ============================================================ */

export const SOLDIER_VMAT = {
  // Base materials from kit.js referenced by soldiers
  blk: [0x0d0e0c, 0],
  net: [0x465030, 0],
  skin: [0xb98c6c, 0],
  // Soldier materials from tools/vehicles/soldier.js
  bdu: [0xf2f2f2, 1],
  bdh: [0xd2d8cc, 1],
  alc: [0x3f4430, 0],
  bt: [0x1a1917, 0],
  khk: [0x665d3b, 0],
  ssh: [0x46532f, 0],
  lth: [0x4a3421, 0],
  bag: [0x4f4c31, 0],
  fac: [0xb88a69, 0],
  arm: [0x232423, 0],
  lam: [0x5a351a, 0],
  bak: [0x5e2f17, 0],
  olv: [0x4c5433, 0],
  shA: [0x8d8068, 0],
  shB: [0x5f635a, 0],
  shC: [0xa1967f, 0],
  shD: [0x6f5f4c, 0],
  vst: [0x3b372f, 0],
  pak: [0x6d543b, 0],
  brd: [0x281d16, 0],
  ptu: [0x57483a, 0],
  // British infantry materials from neon/british.js
  uk_smock: [0x505a3c, 1],
  uk_web: [0x4c4d34, 0],
  uk_web2: [0x3e402b, 0],
  uk_helm: [0x3c442d, 0],
  uk_scrim: [0x565c38, 0],
  uk_wood: [0x5b3b22, 0],
  uk_boot: [0x1a1917, 0],
  uk_gun: [0x242624, 0],
  uk_msl: [0x4c5433, 0],
};

export function ensureSoldierMaterials(vmat) {
  if (!vmat) return;
  for (const [k, v] of Object.entries(SOLDIER_VMAT)) {
    if (!vmat[k]) vmat[k] = [v[0], v[1]];
  }
}

/* Minimal MB-compatible builder fallback when tools/vehicles/kit.js MB is not on globalThis.
   Produces identical position/normal/color/aCamo BufferGeometry and vertex counts. */
export function createSoldierMB(THREE, near, camo = 0, up = false, vmat = SOLDIER_VMAT) {
  const mats = vmat || SOLDIER_VMAT;
  return {
    near: !!near,
    camo,
    up: up ? 0.25 : 0,
    P: [],
    N: [],
    C: [],
    K: [],
    col: {},
    put(t, mat, o = {}) {
      const n = t.length / 9;
      if (!n) return this;
      let vol = 0;
      const [cx, cy, cz] = t;
      for (let i = 0; i < t.length; i += 9) {
        const ax = t[i] - cx, ay = t[i + 1] - cy, az = t[i + 2] - cz;
        const bx = t[i + 3] - cx, by = t[i + 4] - cy, bz = t[i + 5] - cz;
        const dx = t[i + 6] - cx, dy = t[i + 7] - cy, dz = t[i + 8] - cz;
        vol += ax * (by * dz - bz * dy) + ay * (bz * dx - bx * dz) + az * (bx * dy - by * dx);
      }
      if (vol < 0 && !o.asis) {
        for (let i = 0; i < t.length; i += 9) {
          for (let j = 0; j < 3; j++) {
            const q = t[i + 3 + j];
            t[i + 3 + j] = t[i + 6 + j];
            t[i + 6 + j] = q;
          }
        }
      }
      const F = new Float32Array(n * 3);
      const cos = Math.cos(((o.cr || 32) * Math.PI) / 180);
      const at = new Map();
      const keys = new Array(n * 3);
      const N = this.N;
      for (let i = 0; i < n; i++) {
        const j = i * 9;
        const ax = t[j + 3] - t[j], ay = t[j + 4] - t[j + 1], az = t[j + 5] - t[j + 2];
        const bx = t[j + 6] - t[j], by = t[j + 7] - t[j + 1], bz = t[j + 8] - t[j + 2];
        F[i * 3] = ay * bz - az * by;
        F[i * 3 + 1] = az * bx - ax * bz;
        F[i * 3 + 2] = ax * by - ay * bx;
        for (let c = 0; c < 3; c++) {
          const q = j + c * 3;
          const k = (Math.round(t[q] * 1000) * 73856093) ^ (Math.round(t[q + 1] * 1000) * 19349663) ^ (Math.round(t[q + 2] * 1000) * 83492791);
          keys[i * 3 + c] = k;
          const l = at.get(k);
          if (l) l.push(i);
          else at.set(k, [i]);
        }
      }
      const L = new Float32Array(n);
      for (let i = 0; i < n; i++) L[i] = Math.hypot(F[i * 3], F[i * 3 + 1], F[i * 3 + 2]) || 1e-12;
      for (let i = 0; i < n; i++) {
        if (L[i] < 1e-9) continue;
        for (let c = 0; c < 3; c++) {
          let x = 0, y = 0, z = 0;
          for (const f of at.get(keys[i * 3 + c])) {
            const d = (F[f * 3] * F[i * 3] + F[f * 3 + 1] * F[i * 3 + 1] + F[f * 3 + 2] * F[i * 3 + 2]) / (L[f] * L[i]);
            if (d > cos) {
              x += F[f * 3];
              y += F[f * 3 + 1];
              z += F[f * 3 + 2];
            }
          }
          const l = Math.hypot(x, y, z) || 1;
          const q = i * 9 + c * 3;
          N.push(x / l, y / l, z / l);
          this.P.push(t[q], t[q + 1], t[q + 2]);
        }
        const m = o.mats ? o.mats[i] : mat;
        const def = mats[m] || SOLDIER_VMAT[m] || [0x808080, 0];
        const c = this.col[m] || (this.col[m] = new THREE.Color(def[0]));
        const k = (def[1] ? this.camo : def[2] || 0) + this.up;
        for (let q = 0; q < 3; q++) {
          this.C.push(c.r, c.g, c.b);
          this.K.push(k);
        }
      }
      return this;
    },
    skin(mat, rings, o = {}) {
      const t = [];
      const n = rings[0].length;
      const tri = (a, b, c) => t.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
      for (let r = 0; r < rings.length - 1; r++) {
        for (let i = 0; i < n; i++) {
          const a = rings[r][i];
          const b = rings[r][(i + 1) % n];
          const c = rings[r + 1][(i + 1) % n];
          const d = rings[r + 1][i];
          tri(a, b, c);
          tri(a, c, d);
        }
      }
      const cap = (R, flip) => {
        let x = 0, y = 0, z = 0;
        for (let i = 0; i < n; i++) {
          const a = R[i], b = R[(i + 1) % n];
          x += (a[1] - b[1]) * (a[2] + b[2]);
          y += (a[2] - b[2]) * (a[0] + b[0]);
          z += (a[0] - b[0]) * (a[1] + b[1]);
        }
        const ax = Math.abs(x), ay = Math.abs(y), az = Math.abs(z);
        const u = ax >= ay && ax >= az ? 1 : 0;
        const v = ax >= ay && ax >= az ? 2 : ay >= az ? 2 : 1;
        const s = R.map((q) => new THREE.Vector2(q[u], q[v]));
        const cw = THREE.ShapeUtils.area(s) < 0;
        const ring = cw ? s.slice().reverse() : s;
        const ix = (i) => (cw ? n - 1 - i : i);
        const want = flip ? -1 : 1;
        for (const f of THREE.ShapeUtils.triangulateShape(ring, [])) {
          const [a, b, c] = f.map((i) => R[ix(i)]);
          const nx = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]);
          const ny = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]);
          const nz = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
          if ((nx * x + ny * y + nz * z) * want > 0) tri(a, b, c);
          else tri(a, c, b);
        }
      };
      if (!o.open) {
        if (!o.back) cap(rings[0], true);
        cap(rings[rings.length - 1], false);
      }
      return this.put(t, mat, o);
    },
    geo(S = 1) {
      if (!this.P.length) return null;
      const g = new THREE.BufferGeometry();
      const P = new Float32Array(this.P);
      if (S !== 1) for (let i = 0; i < P.length; i++) P[i] *= S;
      g.setAttribute('position', new THREE.BufferAttribute(P, 3));
      g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(this.N), 3));
      g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(this.C), 3));
      g.setAttribute('aCamo', new THREE.BufferAttribute(new Float32Array(this.K), 1));
      return g;
    },
  };
}

// Vector math helpers
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const len = (a) => Math.hypot(a[0], a[1], a[2]);
const unit = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const hash2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };

/* Two-bone IK: elbow or knee between a and b for bone lengths l1, l2, bent toward pole. */
function joint(a, b, l1, l2, pole) {
  const v = sub(b, a);
  const rawD = len(v);
  const D = Math.max(0.02, Math.min(rawD, (l1 + l2) * 0.995));
  const u = rawD > 1e-5 ? [v[0] / rawD, v[1] / rawD, v[2] / rawD] : [0, -1, 0];
  const k = (l1 * l1 - l2 * l2 + D * D) / (2 * D);
  const h = Math.sqrt(Math.max(0, l1 * l1 - k * k));
  let pv = sub(pole, [u[0] * dot(pole, u), u[1] * dot(pole, u), u[2] * dot(pole, u)]);
  if (len(pv) < 1e-4) pv = Math.abs(u[1]) < 0.9 ? cross(u, [0, 1, 0]) : cross(u, [1, 0, 0]);
  const p = unit(pv);
  return [add(add(a, u, k), p, h), add(a, u, D)];
}

/* Round limb through points with a radius at each. Uses parallel transport with fallback guard. */
function limb(H, mat, pts, rad, n) {
  let ref = null;
  const rings = pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)];
    const b = pts[Math.min(pts.length - 1, i + 1)];
    const dv = sub(b, a);
    const d = len(dv) > 1e-6 ? unit(dv) : [1, 0, 0];
    let u = ref ? sub(ref, [d[0] * dot(ref, d), d[1] * dot(ref, d), d[2] * dot(ref, d)]) : null;
    if (!u || len(u) < 1e-4) {
      u = Math.abs(d[2]) > 0.9 ? cross(d, [0, 1, 0]) : cross(d, [0, 0, 1]);
    }
    u = unit(u);
    ref = u;
    const w = cross(d, u);
    const r = rad[i];
    return Array.from({ length: n }, (_, j) => {
      const ang = ((j + 0.5) / n) * Math.PI * 2;
      return add(add(p, u, Math.cos(ang) * r), w, Math.sin(ang) * r);
    });
  });
  return H.skin(mat, rings, { cr: 75 });
}

/* Flat-sided bar from a to b, h tall and w wide. */
function bar(H, mat, a, b, h, w, up = [0, 1, 0]) {
  const dv = sub(b, a);
  const d = len(dv) > 1e-6 ? unit(dv) : [1, 0, 0];
  let s = cross(d, up);
  if (len(s) < 0.05) s = cross(d, [0, 0, 1]);
  if (len(s) < 0.05) s = [0, 1, 0];
  s = unit(s);
  const u = cross(s, d);
  const R = (p) => [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([i, j]) => add(add(p, u, (i * h) / 2), s, (j * w) / 2));
  return H.skin(mat, [R(a), R(b)]);
}

/* The four classic poses of tools/vehicles/soldier.js expressed as pose objects. */
export const POSES = {
  stand: {
    hip: [-0.03, 0.96, 0],
    sh: [0.05, 1.42, 0],
    head: [0.13, 1.64, 0.03],
    la: [0.27, 0.10, -0.15],
    ra: [-0.24, 0.10, 0.17],
    butt: [0.14, 1.43, 0.15],
    pitch: 0,
    yaw: 0,
    twist: 0,
    headYaw: 0,
    headPitch: 0.06,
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
  },
  kneel: {
    hip: [-0.12, 0.54, 0],
    sh: [0.00, 0.99, 0],
    head: [0.09, 1.21, 0.03],
    la: [0.34, 0.10, -0.14],
    ra: [-0.55, 0.12, 0.16],
    butt: [0.10, 1.00, 0.15],
    pitch: 0,
    yaw: 0,
    twist: 0,
    headYaw: 0,
    headPitch: 0.06,
    footPitchL: 0,
    footPitchR: 1.15,
    lk: [1, 0.15, -0.22],
    rk: [0.05, -1, 0.1],
    elL: [-0.15, -1, -0.75],
    elR: [-0.15, -1, 0.75],
    flat: 0,
    shirt: 0.62,
    handL: null,
    handR: null,
    handLMix: 0,
    handRMix: 0,
    rocket: 1,
    magHand: 0,
    wepDrop: 0,
  },
  prone: {
    hip: [-0.50, 0.15, 0],
    sh: [-0.04, 0.25, 0],
    head: [0.13, 0.40, 0.03],
    la: [-1.33, 0.09, -0.27],
    ra: [-1.30, 0.09, 0.30],
    butt: [0.09, 0.27, 0.15],
    pitch: 0.02,
    yaw: 0,
    twist: 0,
    headYaw: 0,
    headPitch: -0.05,
    footPitchL: 1.35,
    footPitchR: 1.35,
    lk: [0, -0.25, -1],
    rk: [0, -0.25, 1],
    elL: [0.1, -1, -0.7],
    elR: [0.1, -1, 0.7],
    flat: 1,
    shirt: 0,
    handL: null,
    handR: null,
    handLMix: 0,
    handRMix: 0,
    rocket: 1,
    magHand: 0,
    wepDrop: 0,
  },
  run: {
    hip: [-0.02, 0.93, 0],
    sh: [0.17, 1.36, 0],
    head: [0.31, 1.56, 0],
    la: [0.42, 0.16, -0.10],
    ra: [-0.56, 0.42, 0.11],
    butt: [0.20, 1.06, 0.22],
    pitch: 0.42,
    yaw: -0.75,
    twist: 0,
    headYaw: 0,
    headPitch: 0.06,
    footPitchL: 0,
    footPitchR: 0.95,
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
  },
};

export const POSE_STAND = POSES.stand;
export const POSE_KNEEL = POSES.kneel;
export const POSE_PRONE = POSES.prone;
export const POSE_RUN = POSES.run;

/* Weapon geometry builder for US/SU/SF/MUJ. Exact same triangle counts as soldier.js.
   rocket (0..1): shrinks RPG-7 PG-7 warhead smoothly into tube mouth (min scale 0.02 so MB never drops tris).
   magOff: optional world offset for detachable rifle magazine during reload. */
function buildWeaponStd(H, su, role, P, near, flat, rocket, magPos) {
  const B = (m, a, b, h, w) => bar(H, m, P(...a), P(...b), h, w);
  const rod = (m, a, b, r, n = 5) => limb(H, m, [P(...a), P(...b)], [r, r], n);

  if (role === 'stinger') {
    limb(H, 'olv', [P(-0.55, 0, 0), P(0.92, 0, 0)], [0.05, 0.05], near ? 8 : 5);
    limb(H, 'olv', [P(0.86, 0, 0), P(0.98, 0, 0)], [0.066, 0.066], near ? 8 : 5);
    B('arm', [0.3, -0.06, 0], [0.66, -0.06, 0], 0.11, 0.07);
    B('arm', [0.6, 0.1, 0], [0.75, 0.1, 0], 0.13, 0.03);
    return;
  }
  if (role === 'at' && !su) {
    // M47 Dragon
    limb(H, 'olv', [P(-0.42, 0, 0), P(-0.3, 0, 0), P(-0.16, 0, 0), P(0.62, 0, 0), P(0.7, 0, 0)], [0.14, 0.14, 0.076, 0.076, 0.105], near ? 9 : 6);
    B('arm', [0.12, 0.03, -0.15], [0.4, 0.03, -0.15], 0.15, 0.13);
    if (near) rod('blk', [0.4, 0.05, -0.15], [0.43, 0.05, -0.15], 0.04, 7);
    return;
  }
  if (role === 'at') {
    // RPG-7 with PG-7 grenade (shrinks to tiny point inside tube when fired so vertex count stays identical)
    rod('arm', [-0.42, 0, 0], [0.5, 0, 0], 0.024, near ? 7 : 5);
    limb(H, 'arm', [P(-0.58, 0, 0), P(-0.42, 0, 0)], [0.062, 0.026], near ? 8 : 5);
    rod('lam', [-0.22, 0, 0], [0.12, 0, 0], 0.036, near ? 7 : 5);
    const rs = Math.max(0.025, Math.min(1, rocket));
    const gx = (t) => 0.48 + (t - 0.48) * rs;
    limb(H, 'olv', [P(gx(0.48), 0, 0), P(gx(0.6), 0, 0), P(gx(0.7), 0, 0), P(gx(0.86), 0, 0)],
      [0.02 * rs, 0.043 * rs, 0.043 * rs, 0.008 * rs], near ? 8 : 5);
    B('lam', [0.2, -0.02, 0], [0.16, -0.14, 0], 0.05, 0.035);
    if (near) {
      B('arm', [0.34, -0.02, 0], [0.32, -0.12, 0], 0.045, 0.03);
      B('arm', [0.17, 0.08, -0.05], [0.31, 0.08, -0.05], 0.05, 0.035);
    }
    return;
  }
  if (role === 'mg') {
    if (su) {
      B('lam', [0, -0.02, 0], [0.26, 0, 0], 0.1, 0.04);
      B('arm', [0.26, 0, 0], [0.58, 0, 0], 0.09, 0.05);
      rod('arm', [0.58, 0.01, 0], [1.13, 0.01, 0], 0.014);
      B('olv', [0.36, -0.13, 0.02], [0.53, -0.13, 0.02], 0.15, 0.08);
    } else {
      B('arm', [0, -0.01, 0], [0.28, 0, 0], 0.1, 0.045);
      B('arm', [0.28, 0, 0], [0.62, 0, 0], 0.095, 0.07);
      B('arm', [0.62, -0.005, 0], [0.84, -0.005, 0], 0.075, 0.06);
      rod('arm', [0.84, 0.01, 0], [1.1, 0.01, 0], 0.016);
      B('olv', [0.4, -0.1, -0.08], [0.55, -0.1, -0.08], 0.14, 0.08);
    }
    for (const s of [-1, 1]) {
      const a = [0.92, -0.02 * (1 - flat), s * 0.01];
      const b = [0.66 + (0.98 - 0.66) * flat, -0.04 + (-0.25 - -0.04) * flat, s * (0.025 + (0.13 - 0.025) * flat)];
      rod('arm', a, b, 0.011, 3);
    }
    if (near) B('arm', [0.35, -0.04, 0], [0.31, -0.14, 0], 0.04, 0.03);
    return;
  }
  if (su) {
    // AK-74
    B('lam', [0, -0.045, 0], [0.25, -0.005, 0], 0.1, 0.035);
    B('arm', [0.25, 0, 0], [0.5, 0, 0], 0.075, 0.04);
    B('lam', [0.5, 0.0, 0], [0.68, 0.005, 0], 0.06, 0.045);
    rod('arm', [0.68, 0, 0], [0.94, 0, 0], 0.013, near ? 5 : 3);
    const mA = magPos ? add(magPos, [0, 0.05, 0]) : P(0.42, -0.03, 0);
    const mB = magPos ? add(magPos, [0.02, -0.05, 0]) : P(0.47, -0.13, 0);
    bar(H, 'bak', mA, mB, 0.06, 0.028);
    if (near) {
      const mC = magPos ? add(magPos, [0.02, -0.045, 0]) : P(0.468, -0.125, 0);
      const mD = magPos ? add(magPos, [0.06, -0.12, 0]) : P(0.54, -0.21, 0);
      bar(H, 'bak', mC, mD, 0.056, 0.028);
      B('lam', [0.29, -0.03, 0], [0.25, -0.13, 0], 0.035, 0.03);
      B('arm', [0.8, 0, 0], [0.81, 0.06, 0], 0.02, 0.012);
      rod('arm', [0.6, 0.035, 0], [0.76, 0.03, 0], 0.012, 4);
    }
  } else {
    // M16A2
    B('arm', [0, -0.03, 0], [0.24, -0.005, 0], 0.095, 0.04);
    B('arm', [0.24, 0, 0], [0.45, 0, 0], 0.075, 0.04);
    rod('arm', [0.45, 0.005, 0], [0.75, 0.005, 0], 0.031, near ? 7 : 4);
    rod('arm', [0.75, 0.005, 0], [1.0, 0.005, 0], 0.012, near ? 5 : 3);
    const mA = magPos ? add(magPos, [0, 0.06, 0]) : P(0.4, -0.03, 0);
    const mB = magPos ? add(magPos, [0.01, -0.09, 0]) : P(0.43, -0.19, 0);
    bar(H, 'arm', mA, mB, 0.06, 0.025);
    if (near) {
      B('arm', [0.27, 0.07, 0], [0.43, 0.07, 0], 0.03, 0.018);
      B('arm', [0.28, -0.03, 0], [0.24, -0.13, 0], 0.035, 0.03);
      B('arm', [0.77, 0, 0], [0.76, 0.075, 0], 0.025, 0.012);
    }
  }
}

/* Weapon geometry builder for UK (exact same triangle counts as neon/british.js). */
function buildWeaponUK(H, role, P, near, flat, magPos) {
  const B = (m, a, b, h, w) => bar(H, m, P(...a), P(...b), h, w);
  const rod = (m, a, b, r, n = 5) => limb(H, m, [P(...a), P(...b)], [r, r], n);

  if (role === 'stinger') {
    limb(H, 'uk_msl', [P(-0.55, 0, 0), P(0.92, 0, 0)], [0.05, 0.05], near ? 8 : 5);
    limb(H, 'uk_msl', [P(0.86, 0, 0), P(0.98, 0, 0)], [0.066, 0.066], near ? 8 : 5);
    B('uk_gun', [0.3, -0.06, 0], [0.66, -0.06, 0], 0.11, 0.07);
    B('uk_gun', [0.6, 0.1, 0], [0.75, 0.1, 0], 0.13, 0.03);
    return;
  }
  if (role === 'at') {
    // Carl Gustav 84 mm L14A1 MAW
    limb(H, 'uk_msl', [P(-0.56, 0, 0), P(-0.42, 0, 0), P(-0.34, 0, 0), P(0.56, 0, 0)], [0.092, 0.048, 0.052, 0.052], near ? 7 : 5);
    B('uk_gun', [0.06, -0.04, 0], [0.04, -0.14, 0], 0.045, 0.03);
    B('uk_gun', [0.26, -0.04, 0], [0.24, -0.14, 0], 0.045, 0.03);
    if (near) B('uk_gun', [0.06, 0.06, -0.07], [0.22, 0.06, -0.07], 0.06, 0.05);
    return;
  }
  if (role === 'milan') {
    const cx = 0.42, cy = 0.34, cz = 0.06;
    limb(H, 'uk_gun', [[cx, cy - 0.08, cz], [cx + 0.30, 0.01, cz]], [0.014, 0.012], 4);
    limb(H, 'uk_gun', [[cx, cy - 0.08, cz], [cx - 0.22, 0.01, cz - 0.24]], [0.014, 0.012], 4);
    limb(H, 'uk_gun', [[cx, cy - 0.08, cz], [cx - 0.22, 0.01, cz + 0.24]], [0.014, 0.012], 4);
    bar(H, 'uk_msl', [cx - 0.14, cy, cz - 0.04], [cx + 0.14, cy, cz - 0.04], 0.14, 0.16);
    limb(H, 'uk_msl', [[cx - 0.52, cy + 0.13, cz + 0.04], [cx + 0.72, cy + 0.13, cz + 0.04]], [0.068, 0.068], near ? 7 : 5);
    if (near) bar(H, 'uk_gun', [cx - 0.08, cy + 0.06, cz - 0.14], [cx + 0.16, cy + 0.06, cz - 0.14], 0.08, 0.07);
    return;
  }
  if (role === 'mg') {
    // L7A2 GPMG
    B('uk_wood', [0, -0.02, 0], [0.28, 0, 0], 0.10, 0.042);
    B('uk_gun', [0.28, 0, 0], [0.66, 0, 0], 0.095, 0.065);
    rod('uk_gun', [0.66, 0.01, 0], [1.22, 0.01, 0], 0.015, near ? 5 : 4);
    B('uk_msl', [0.40, -0.10, -0.08], [0.56, -0.10, -0.08], 0.14, 0.08);
    for (const s of [-1, 1]) {
      const a = [0.96, -0.02 * (1 - flat), s * 0.01];
      const b = [0.68 + (1.00 - 0.68) * flat, -0.04 + (-0.25 - -0.04) * flat, s * (0.025 + (0.14 - 0.025) * flat)];
      rod('uk_gun', a, b, 0.011, 3);
    }
    if (near) B('uk_gun', [0.34, -0.04, 0], [0.30, -0.14, 0], 0.04, 0.03);
    return;
  }
  // L1A1 SLR
  B('uk_gun', [0, -0.035, 0], [0.28, -0.005, 0], 0.095, 0.038);
  B('uk_gun', [0.28, 0, 0], [0.54, 0, 0], 0.075, 0.042);
  B('uk_gun', [0.54, 0.0, 0], [0.82, 0.005, 0], 0.056, 0.042);
  rod('uk_gun', [0.82, 0.005, 0], [1.14, 0.005, 0], 0.012, near ? 5 : 3);
  const mA = magPos ? add(magPos, [0, 0.06, 0]) : P(0.44, -0.03, 0);
  const mB = magPos ? add(magPos, [0.01, -0.09, 0]) : P(0.46, -0.18, 0);
  bar(H, 'uk_gun', mA, mB, 0.058, 0.026);
  if (near) {
    B('uk_gun', [0.30, -0.03, 0], [0.26, -0.13, 0], 0.035, 0.03);
    B('uk_gun', [0.84, 0, 0], [0.84, 0.065, 0], 0.022, 0.012);
  }
}

/* Compute default weapon grip positions for a pose + side + role (used both by buildSoldier and tests). */
export function weaponFrame(side, role, p, sway = 0, yawJit = 0, pitJit = 0) {
  const uk = side === 'UK';
  const su = side === 'SU' || side === 'MUJ';
  const flat = p.flat || 0;
  const at = role === 'at' || role === 'stinger';
  const yaw = (p.yaw || 0) + yawJit;
  const pit = (p.pitch || 0) + pitJit + (role === 'at' ? (uk ? 0.08 : 0.1) * (1 - flat) : 0);
  const cp = Math.cos(pit), sp = Math.sin(pit);
  const cy = Math.cos(yaw), sy = Math.sin(yaw);
  const d = [cp * cy, sp, cp * sy];
  let s = cross(d, [0, 1, 0]);
  if (len(s) < 1e-4) s = [0, 0, 1];
  s = unit(s);
  let u = cross(s, d);
  // Optional weapon roll (e.g. rifle lying flat on the ground beside a downed soldier)
  const roll = (p.wepDrop || 0) * 1.35;
  if (roll !== 0) {
    const cr = Math.cos(roll), sr = Math.sin(roll);
    const s2 = add(add([0, 0, 0], s, cr), u, sr);
    const u2 = add(add([0, 0, 0], u, cr), s, -sr);
    s = s2;
    u = u2;
  }
  const atY = uk ? (0.13 + 0.03 * flat) : (0.13 + 0.04 * flat);
  const atZ = uk ? 0.04 : 0.03;
  const o = at ? add(p.butt, [0, atY, atZ]) : add(p.butt, [0, 0, sway]);
  const P = (t, y = 0, z = 0) => add(add(add(o, d, t), u, y), s, z);

  let rh, lh;
  if (uk) {
    rh = role === 'milan' ? [0.34, 0.28, 0.02]
      : role === 'stinger' ? P(0.38, -0.10)
      : role === 'at' ? P(0.06, -0.10)
      : P(role === 'mg' ? 0.34 : 0.28, -0.09);
    const lhMg = mix(P(0.68, -0.05), P(0.14, -0.08, -0.04), flat);
    lh = role === 'milan' ? [0.36, 0.30, -0.16]
      : role === 'stinger' ? P(0.62, -0.10)
      : role === 'at' ? P(0.25, -0.10)
      : role === 'mg' ? lhMg
      : P(0.62, -0.05);
  } else {
    rh = at && !su ? P(0.24, -0.1, -0.1) : at ? P(0.17, -0.11) : P(role === 'mg' ? 0.32 : 0.26, -0.09);
    const lhMg = mix(P(0.68, -0.05), P(0.12, -0.08, -0.04), flat);
    lh = at && !su ? P(0.4, -0.1, -0.15) : at ? P(0.33, -0.1) : role === 'mg' ? lhMg : P(0.58, -0.05);
  }
  return { P, o, d, s, u, rh, lh };
}

/* Main builder: buildSoldier(H, side, role, pose, seed = 1)
   pose may be a pose object or a legacy string ('stand', 'kneel', 'prone', 'run'). */
export function buildSoldier(H, side, role, pose, seed = 1) {
  const p = typeof pose === 'string' ? (POSES[pose] || POSES.stand) : (pose || POSES.stand);
  const uk = side === 'UK';
  const muj = side === 'MUJ';
  const sf = side === 'SF';
  const loc = muj || sf;
  const su = side === 'SU' || muj;
  const near = !!H.near;
  const rnd = (i) => hash2(seed * 1.7 + i, i * 3.1 + 5) - 0.5;
  const pick = (l, i) => l[Math.floor((rnd(i) + 0.5) * 3.999) % l.length];

  const U = uk ? 'uk_smock' : muj ? pick(['shA', 'shB', 'shC', 'shD'], 7) : su ? 'khk' : 'bdu';
  const G = uk ? 'uk_web' : su ? 'bag' : 'alc';
  const skinMat = uk ? 'skin' : 'fac';
  const bootMat = uk ? 'uk_boot' : 'bt';
  const hs = 1.07;

  const flat = p.flat || 0;
  const twist = p.twist || 0;
  const swayScale = p.noSeedJitter ? 0 : (uk ? 0.025 : 0.03);
  const sway = rnd(1) * swayScale;
  const yawJit = p.noSeedJitter ? 0 : rnd(2) * 0.03;
  const pitJit = p.noSeedJitter ? 0 : rnd(3) * 0.02;

  const hip = p.hip;
  const sh = add(p.sh, [0, 0, sway]);
  const head = add(p.head, [0, 0, sway]);

  // Weapon & hands
  const wf = weaponFrame(side, role, p, sway, yawJit, pitJit);
  const lhMix = p.handLMix !== undefined ? p.handLMix : (p.handL ? 1 : 0);
  const rhMix = p.handRMix !== undefined ? p.handRMix : (p.handR ? 1 : 0);
  const lh = (p.handL && lhMix > 0) ? mix(wf.lh, p.handL, lhMix) : wf.lh;
  const rh = (p.handR && rhMix > 0) ? mix(wf.rh, p.handR, rhMix) : wf.rh;

  const magHand = p.magHand || 0;
  const magPos = magHand > 0.01 ? mix(wf.P(uk ? 0.44 : su ? 0.44 : 0.41, -0.09, 0), lh, magHand) : null;
  const rocket = p.rocket !== undefined ? p.rocket : 1;

  if (uk) buildWeaponUK(H, role, wf.P, near, flat, magPos);
  else buildWeaponStd(H, su, role, wf.P, near, flat, rocket, magPos);

  // Spine & twisted frame along torso
  const sp = sub(sh, hip);
  const L = Math.max(0.15, len(sp));
  const up = unit(sp);
  let zz0 = [0, 0, 1];
  let fw0 = cross(up, zz0);
  if (len(fw0) < 0.05) {
    fw0 = [1, 0, 0];
    zz0 = unit(cross(fw0, up));
  } else {
    fw0 = unit(fw0);
    zz0 = unit(cross(fw0, up));
  }
  const frameAt = (t) => {
    const cT = Math.max(0, Math.min(1, t));
    const ang = twist * cT;
    const ca = Math.cos(ang), sa = Math.sin(ang);
    return [
      add(add([0, 0, 0], fw0, ca), zz0, sa),
      add(add([0, 0, 0], zz0, ca), fw0, -sa),
    ];
  };
  const [fwSh, zzSh] = frameAt(1);

  const N = uk ? (near ? 7 : 5) : (near ? 8 : 6);
  const sec = (t, w, dp, off = 0) => {
    const [fw, zz] = frameAt(t);
    const base = add(hip, up, t * L);
    return Array.from({ length: N }, (_, i) => {
      const a = ((i + 0.5) / N) * Math.PI * 2;
      return add(add(base, fw, Math.cos(a) * dp + off), zz, Math.sin(a) * w);
    });
  };

  if (uk) {
    H.skin(U, near
      ? [sec(-0.22, 0.13, 0.11), sec(-0.04, 0.185, 0.14), sec(0.26, 0.172, 0.13), sec(0.66, 0.198, 0.142, 0.01), sec(0.94, 0.20, 0.125), sec(1.12, 0.11, 0.08)]
      : [sec(-0.20, 0.14, 0.11), sec(0.22, 0.175, 0.132), sec(0.88, 0.205, 0.13), sec(1.12, 0.08, 0.08)], { cr: 75 });
  } else {
    H.skin(U, near
      ? [sec(-0.22, 0.12, 0.1), sec(-0.05, 0.178, 0.135), sec(0.25, 0.165, 0.125), sec(0.65, 0.195, 0.14, 0.01), sec(0.93, 0.2, 0.125), sec(1.08, 0.13, 0.085), sec(1.16, 0.07, 0.07)]
      : [sec(-0.2, 0.14, 0.11), sec(0.2, 0.17, 0.13), sec(0.88, 0.205, 0.13), sec(1.13, 0.08, 0.08)], { cr: 75 });
  }

  // Long shirt for MUJ / SF: ALWAYS emitted (same vertex count across all poses), length driven by p.shirt (0..1)
  if (loc) {
    const shrt = p.shirt !== undefined ? Math.max(0, Math.min(1, p.shirt)) : (1 - flat);
    const k = muj ? 1 : 0.8;
    const tBot = (-0.18 - 0.77 * shrt) * k;
    const wBot = 0.14 + 0.10 * shrt;
    const dBot = 0.11 + 0.10 * shrt;
    const offBot = shrt > 0.3 && shrt < 0.85 ? 0.08 : 0;
    H.skin(muj ? U : 'ptu', [sec(tBot, wBot, dBot, offBot), sec(-0.02, 0.17 + 0.02 * shrt, 0.13 + 0.02 * shrt)], { cr: 75 });
    H.skin(muj ? 'vst' : 'ptu', [sec(0.1, 0.19, 0.15), sec(0.62, 0.212, 0.158, 0.01), sec(1.0, 0.19, 0.12), sec(1.1, 0.12, 0.09)], { cr: 75 });
  }

  const on = (t, f, z) => {
    const [fw, zz] = frameAt(t);
    return add(add(add(hip, up, t * L), fw, f), zz, z);
  };
  const box = (m, t, f, z, h, l, w) => {
    const [fw] = frameAt(t);
    const base = on(t, f, z);
    return bar(H, m, base, add(base, up, h), l, w, fw);
  };

  // Arms (using twisted shoulder sockets and pose elbow poles)
  const defElL = [-0.15 + 0.25 * flat, -1, -(0.75 - 0.05 * flat)];
  const defElR = [-0.15 + 0.25 * flat, -1, 0.75 - 0.05 * flat];
  for (const [k, hTarget, elPole] of [[-1, lh, p.elL || defElL], [1, rh, p.elR || defElR]]) {
    const a = add(add(sh, up, -0.03), zzSh, k * 0.20);
    const [e, w] = joint(a, hTarget, 0.29, 0.27, elPole);
    if (uk) {
      limb(H, U, [add(a, up, near ? 0.035 : 0.03), e, mix(e, w, 0.93)], [0.072, 0.056, 0.038], near ? 5 : 4);
    } else {
      limb(H, U, near
        ? [add(a, up, 0.035), mix(a, e, 0.5), e, mix(e, w, 0.5), mix(e, w, 0.93)]
        : [add(a, up, 0.03), e, mix(e, w, 0.93)],
        near ? [0.072, 0.066, 0.055, 0.05, 0.037] : [0.074, 0.056, 0.038], near ? 5 : 4);
    }
    const hd = unit(sub(w, e));
    bar(H, skinMat, add(w, hd, -0.03), add(w, hd, 0.065), uk ? 0.058 : 0.06, uk ? 0.048 : 0.05);
  }

  // Legs & boots with explicit knee poles and footPitchL / footPitchR
  const defLk = flat > 0.5 ? [0, -0.25, -1] : [1, 0.15, -0.22];
  const defRk = flat > 0.5 ? [0, -0.25, 1] : [1, 0.15, 0.22];
  for (const [k, a0, pole, fp] of [
    [-1, p.la, p.lk || defLk, p.footPitchL || 0],
    [1, p.ra, p.rk || defRk, p.footPitchR || 0],
  ]) {
    // Foot orientation from footPitch (0 = flat on ground, + = toe down, - = toe up)
    const f0 = unit([0.99, 0, k * 0.1]);
    const h0 = [0, -1, 0];
    const cf = Math.cos(fp), sf2 = Math.sin(fp);
    const f = unit(add(add([0, 0, 0], f0, cf), h0, sf2));
    const heel = unit(add(add([0, 0, 0], h0, cf), f0, -sf2));
    const fz = unit(cross(heel, f));
    // Exact lowest point of the boot relative to the ankle, so no foot sinks below ground
    const minOffY = Math.min(
      heel[1] * 0.09 + f[1] * 0.20,
      heel[1] * 0.09 - f[1] * 0.075,
      heel[1] * 0.045 + f[1] * 0.20
    );
    const a0Safe = a0[1] + minOffY < -0.005 ? [a0[0], -minOffY - 0.005, a0[2]] : a0;

    const a = add(hip, [0, -0.02 * (1 - flat), k * 0.095]);
    const [kn, an] = joint(a, a0Safe, 0.45, 0.45, pole);
    const bt = uk ? 0.72 : su ? 0.42 : 0.7;
    const top = mix(kn, an, bt);
    if (uk) {
      limb(H, U, [a, kn, mix(kn, an, bt + 0.04)], [0.10, 0.07, 0.065], near ? 5 : 4);
      limb(H, bootMat, [top, an], [0.055, 0.050], near ? 5 : 4);
    } else {
      limb(H, U, near
        ? [a, mix(a, kn, 0.45), kn, mix(kn, an, bt * 0.6), mix(kn, an, bt + 0.04)]
        : [a, kn, mix(kn, an, bt + 0.04)],
        near ? [0.1, 0.088, 0.066, 0.068, su ? 0.066 : 0.064] : [0.1, 0.07, 0.066], near ? 6 : 5);
      limb(H, bootMat, [top, an], [0.056, 0.05], near ? 5 : 4);
    }

    const q = add(an, heel, 0.045);

    if (!uk && near) {
      H.skin(bootMat, [[-0.075, 0.062, 0.036], [0.06, 0.06, 0.044], [0.15, 0.035, 0.046], [0.2, 0.022, 0.034]].map(([t, hh, w]) => {
        const c = add(q, f, t);
        const b = add(c, heel, 0.045);
        return [
          add(add(b, heel, -hh * 1.6), fz, -w * 0.8),
          add(b, fz, -w),
          add(b, fz, w),
          add(add(b, heel, -hh * 1.6), fz, w * 0.8),
        ];
      }), { cr: 45 });
    } else {
      bar(H, bootMat, add(q, f, -0.07), add(q, f, 0.19), 0.09, 0.085, heel);
    }
  }

  // Head & helmet with explicit headYaw and headPitch
  const hy = (p.headYaw || 0) + (p.noSeedJitter ? 0 : rnd(4) * 0.08);
  const hpit = p.headPitch !== undefined ? p.headPitch : (0.06 - 0.11 * flat);
  const cy = Math.cos(hy), sy = Math.sin(hy);
  const cp = Math.cos(hpit), sp2 = Math.sin(hpit);
  const hp = (x, y, z) => {
    const X = x * cp + y * sp2;
    const Y = y * cp - x * sp2;
    return add(head, [X * cy - z * sy, Y, X * sy + z * cy]);
  };

  limb(H, skinMat, [add(sh, up, 0.02), add(head, [-0.03, -0.04, 0])], uk ? [0.065, 0.058] : [0.066, 0.06], uk ? (near ? 5 : 4) : (near ? 6 : 4));

  const hr = (list, m, k, k2 = 1) => H.skin(m, list.map(([y, l, w, x = 0, ear = 0]) =>
    Array.from({ length: k }, (_, i) => {
      const a = ((i + 0.5) / k) * Math.PI * 2;
      const ca = Math.cos(a), sa = Math.sin(a);
      return hp(x + ca * l * k2, y - ear * (ca < 0.55 ? Math.min(1, 0.55 - ca) : 0), sa * w * k2);
    })
  ), { cr: 75 });

  if (uk) {
    hr(near ? [[-0.12, 0.055, 0.048, 0.02], [-0.02, 0.098, 0.076, 0.005], [0.06, 0.095, 0.075]] : [[-0.12, 0.06, 0.05, 0.02], [0.05, 0.10, 0.076]], 'skin', near ? 6 : 5);
    hr(near
      ? [[0.032, 0.168, 0.158, 0.0], [0.058, 0.150, 0.142, 0.0], [0.105, 0.128, 0.122, 0.0], [0.144, 0.082, 0.078, 0.0], [0.156, 0.028, 0.026, 0.0]]
      : [[0.035, 0.168, 0.158, 0.0], [0.098, 0.132, 0.126, 0.0], [0.154, 0.045, 0.042, 0.0]],
      'uk_helm', near ? 8 : 6);
    if (near) {
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.3;
        const p0 = hp(Math.cos(a) * 0.135, 0.068, Math.sin(a) * 0.128);
        const p1 = hp(Math.cos(a) * 0.162, 0.092, Math.sin(a) * 0.154);
        bar(H, i % 2 ? 'uk_scrim' : 'net', p0, p1, 0.038, 0.046);
      }
    }
  } else {
    hr(near ? [[-0.13, 0.045, 0.04, 0.035], [-0.08, 0.085, 0.066, 0.012], [0.0, 0.1, 0.077], [0.06, 0.095, 0.075]] : [[-0.12, 0.06, 0.05, 0.02], [0.05, 0.1, 0.077]], 'fac', near ? 7 : 5);
    if (near) {
      bar(H, 'fac', hp(0.09, 0.0, 0), hp(0.118, -0.035, 0), 0.02, 0.026);
      for (const z of [-0.032, 0.032]) bar(H, 'blk', hp(0.085, 0.008, z), hp(0.1, 0.008, z), 0.012, 0.022);
      if (!loc) for (const z of [-1, 1]) bar(H, su ? 'lth' : 'alc', hp(0.0, 0.0, z * 0.082), hp(0.045, -0.125, z * 0.03), 0.02, 0.006);
    }
    if (loc) {
      hr(near ? [[0.045, 0.118, 0.1], [0.075, 0.142, 0.126], [0.105, 0.142, 0.126], [0.135, 0.12, 0.105], [0.142, 0.03, 0.03]] : [[0.045, 0.125, 0.108], [0.1, 0.142, 0.126], [0.142, 0.06, 0.05]], 'pak', near ? 9 : 6, hs);
      if (muj || rnd(9) > 0) {
        hr(near ? [[-0.17, 0.05, 0.045, 0.075], [-0.1, 0.082, 0.07, 0.035], [-0.045, 0.07, 0.078, 0.02]] : [[-0.16, 0.05, 0.05, 0.07], [-0.05, 0.08, 0.078, 0.025]], 'brd', near ? 7 : 5);
      }
    } else if (su) {
      hr(near ? [[0.0, 0.152, 0.13, 0.004, 0.05], [0.035, 0.136, 0.116, 0.0, 0.03], [0.1, 0.118, 0.1], [0.15, 0.078, 0.066], [0.17, 0.025, 0.022]] : [[0.0, 0.15, 0.128, 0, 0.05], [0.09, 0.122, 0.104], [0.165, 0.045, 0.04]], 'ssh', near ? 9 : 6, hs);
    } else {
      hr(near ? [[0.012, 0.158, 0.126, 0.008, 0.075], [0.04, 0.14, 0.128, 0, 0.06], [0.105, 0.124, 0.112], [0.155, 0.082, 0.074], [0.172, 0.028, 0.025]] : [[0.01, 0.152, 0.128, 0, 0.07], [0.095, 0.128, 0.114], [0.168, 0.046, 0.042]], 'bdh', near ? 9 : 6, hs);
      if (near) hr([[0.045, 0.1405, 0.128, 0, 0.055], [0.068, 0.1355, 0.124, 0, 0.045]], 'bt', 9, hs);
    }
  }

  // Belt, front pouches (ALWAYS emitted, tucked into chest when flat > 0 so vertex count never changes), packs & straps
  const pouchIn = 1 - 0.55 * flat;
  if (uk) {
    if (near) H.skin(G, [sec(0.05, 0.188, 0.146), sec(0.17, 0.184, 0.142)], { cr: 75 });
    if (role !== 'milan') {
      for (const z of [-0.11, 0.11]) box(G, 0.02, 0.15 * pouchIn, z, 0.17, 0.085 * pouchIn, 0.11);
    }
    if (role === 'leader') {
      box('uk_web2', 0.24, -0.21, 0, 0.34, 0.13, 0.26);
      const q = on(0.95, -0.21, -0.09);
      limb(H, 'blk', [q, add(q, [-0.04, 0.52, 0]), add(q, [-0.12, 1.02, 0])], [0.007, 0.006, 0.004], 3);
    } else {
      const cL = on(0.06, -0.20, -0.17), cR = on(0.06, -0.20, 0.17);
      limb(H, 'uk_web2', [cL, cR], [0.068, 0.068], near ? 6 : 4);
      if (near) {
        box(G, 0.22, -0.19, -0.08, 0.16, 0.10, 0.12);
        box(G, 0.22, -0.19, 0.08, 0.16, 0.10, 0.12);
      }
    }
  } else {
    if (near) H.skin(su ? 'lth' : 'alc', [sec(0.06, 0.182, 0.142), sec(0.17, 0.178, 0.138)], { cr: 75 });
    if (su) {
      box('bag', 0.0, 0.135 * pouchIn, 0.09, 0.19, 0.065 * pouchIn, 0.13);
      if (near) box('bag', -0.12, -0.02, -0.2, 0.24, 0.17, 0.09);
    } else {
      for (const z of near ? [-0.1, 0.1] : [-0.1]) box('alc', 0.0, 0.14 * pouchIn, z, 0.16, 0.07 * pouchIn, 0.1);
    }
    if (role === 'leader') {
      box(su ? 'olv' : 'alc', 0.3, -0.2, 0, 0.32, 0.12, 0.27);
      const q = on(1.0, -0.2, -0.1);
      limb(H, 'blk', [q, add(q, [-0.04, 0.5, 0]), add(q, [-0.12, 0.95, 0])], [0.007, 0.006, 0.004], 3);
    } else if (su) {
      limb(H, 'bag', [on(0.3, -0.19, 0), on(0.6, -0.21, 0), on(0.88, -0.17, 0)], [0.1, 0.12, 0.06], near ? 8 : 5);
      if (near) box('ssh', -0.1, -0.05, 0.2, 0.22, 0.1, 0.03);
    } else {
      box('alc', 0.02, -0.19, 0, 0.17, 0.12, 0.24);
      if (near) for (const z of [-0.17, 0.17]) box('alc', -0.06, -0.09, z, 0.18, 0.09, 0.07);
    }
    if (near) {
      for (const z of [-0.085, 0.085]) {
        limb(H, su ? 'lth' : 'alc', [
          on(0.15, 0.14, z),
          on(0.62, 0.155, z),
          on(0.98, 0.09, z * 1.15),
          on(1.02, -0.02, z * 1.25),
          on(0.15, -0.14, z * 0.6),
        ], [0.014, 0.016, 0.02, 0.022, 0.014], 3);
      }
    }
  }
}

export { buildSoldier as build };
