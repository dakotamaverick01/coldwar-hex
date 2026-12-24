/* Burnt-out ground vehicle wrecks (Autumn Forge, 1985).
   Preview in neon/wrecks.html.
   buildWreckGeo(THREE, name) -> one BufferGeometry with position, normal, color (no uv), facing +z.
   Metres, y up, ground at y = 0, outward-wound faces.
   Colors: burnt black, ash grey, rust, with small patches of original 1985 paint remaining. */

export const WRECK_LIMITS = {
  // Part 1: Tanks (420 max; lower is better)
  t72_a: 420,
  t72_b: 420,
  t64_a: 420,
  t64_b: 420,
  t80_a: 420,
  t80_b: 420,
  t55_a: 420,
  t55_b: 420,
  m1_a: 420,
  m1_b: 420,
  m60_a: 420,
  m60_b: 420,
  leo1_a: 420,
  leo1_b: 420,
  cent_a: 420,
  cent_b: 420,
};

export const WRECK_NAMES = Object.keys(WRECK_LIMITS);

// Burnt-out wreck palette: charcoal/black, ash grey, rust, and muted original paint remnants
const C = {
  HOLE: 0x100f0e,      // blackened interior / turret ring crater
  BLACK: 0x1c1b1a,     // heavy soot / burnt rubber / charred track
  SOOT: 0x2b2927,      // scorched hull steel
  CHAR: 0x3b3835,      // heat-darkened armor
  ASH_D: 0x5c5954,     // dark ash grey
  ASH: 0x77736c,       // pale ash / scorched aluminum oxide
  RUST_D: 0x533122,    // dark burnt rust
  RUST: 0x6f3e27,      // oxidized rust panel
  RUST_L: 0x854e32,    // lighter orange-brown rust
  STEEL: 0x454442,     // scorched gun metal / bare steel
  US_OD: 0x464e3a,     // remaining US olive drab patch
  SU_GRN: 0x3d4935,    // remaining Soviet green patch
  NO_GRN: 0x3e4938,    // remaining NATO/Danish/Norwegian green
  ALUM: 0x646762,      // heat-warped aluminum
  WOOD: 0x3e3228,      // charred unditching log / wood
};

function makeBuilder(THREE) {
  const pos = [], nor = [], col = [];
  const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), vn = new THREE.Vector3();
  const cCache = new Map();
  const color = (hex) => {
    let c = cCache.get(hex);
    if (!c) { c = new THREE.Color(hex); cCache.set(hex, c); }
    return c;
  };

  // Optional rigid transform stack (proper rotation + translation preserves outward winding)
  const matStack = [];
  const curMat = new THREE.Matrix4();
  const tmpV = new THREE.Vector3();
  let hasXform = false;

  function pushXform(tx, ty, tz, rx = 0, ry = 0, rz = 0) {
    matStack.push(curMat.clone());
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ'));
    m.compose(new THREE.Vector3(tx, ty, tz), q, new THREE.Vector3(1, 1, 1));
    curMat.multiply(m);
    hasXform = true;
  }

  function popXform() {
    curMat.copy(matStack.pop());
    hasXform = matStack.length > 0;
  }

  function withXform(tx, ty, tz, rx, ry, rz, fn) {
    pushXform(tx, ty, tz, rx, ry, rz);
    fn();
    popXform();
  }

  function xpt(p) {
    if (!hasXform) return p;
    tmpV.set(p[0], p[1], p[2]).applyMatrix4(curMat);
    return [tmpV.x, tmpV.y, tmpV.z];
  }

  function tri(a0, b0, c0, hex) {
    const a = xpt(a0), b = xpt(b0), c = xpt(c0);
    v1.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    v2.set(c[0] - a[0], c[1] - a[1], c[2] - a[2]);
    vn.crossVectors(v1, v2);
    const len = vn.length();
    if (len < 1e-8) return;
    vn.divideScalar(len);
    const cc = color(hex);
    for (const p of [a, b, c]) {
      pos.push(p[0], p[1], p[2]);
      nor.push(vn.x, vn.y, vn.z);
      col.push(cc.r, cc.g, cc.b);
    }
  }

  function quad(a, b, c, d, hex) {
    tri(a, b, c, hex);
    tri(a, c, d, hex);
  }

  // Axis-aligned box from y0 to y0 + sy
  function box(cx, y0, cz, sx, sy, sz, hex, skipBottom = true) {
    const x0 = cx - sx / 2, x1 = cx + sx / 2, y1 = y0 + sy, z0 = cz - sz / 2, z1 = cz + sz / 2;
    quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], hex); // +z
    quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], hex); // -z
    quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], hex); // +x
    quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], hex); // -x
    quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], hex); // +y
    if (!skipBottom) quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], hex); // -y
  }

  // Rotated box centered at (cx, cy, cz)
  function rotBox(cx, cy, cz, sx, sy, sz, rx, ry, rz, hex, skipBottom = false) {
    withXform(cx, cy, cz, rx, ry, rz, () => {
      box(0, -sy / 2, 0, sx, sy, sz, hex, skipBottom);
    });
  }

  // Extrude 2D (z, y) polygon along X (width sx centered at cx)
  function extrudeX(cx, sx, zyPts, hex, hexTop = hex, hexSide = hex) {
    const x0 = cx - sx / 2, x1 = cx + sx / 2;
    const n = zyPts.length;
    let area = 0;
    for (let i = 0; i < n; i++) {
      const a = zyPts[i], b = zyPts[(i + 1) % n];
      area += a[0] * b[1] - b[0] * a[1];
    }
    const pts = area >= 0 ? zyPts : zyPts.slice().reverse();
    for (let i = 0; i < n; i++) {
      const a = pts[i], b = pts[(i + 1) % n];
      const dz = b[0] - a[0], dy = b[1] - a[1];
      // Outward normal in (y, z) is (-dz, dy): upward if dz < 0
      const faceHex = dz < -0.05 && Math.abs(dz) > Math.abs(dy) * 0.4 ? hexTop : hex;
      quad([x0, a[1], a[0]], [x1, a[1], a[0]], [x1, b[1], b[0]], [x0, b[1], b[0]], faceHex);
    }
    for (let i = 1; i < n - 1; i++) {
      const p0 = pts[0], p1 = pts[i], p2 = pts[i + 1];
      tri([x1, p0[1], p0[0]], [x1, p2[1], p2[0]], [x1, p1[1], p1[0]], hexSide);
      tri([x0, p0[1], p0[0]], [x0, p1[1], p1[0]], [x0, p2[1], p2[0]], hexSide);
    }
  }

  // Multi-ring loft along Y (rings ordered bottom -> top; each ring is array of [x, y, z] CCW when viewed from +y,
  // i.e. increasing angle from +x toward -z: x = cos(a)*rx, z = -sin(a)*rz, OR we auto-orient using signed area in (x, -z))
  function loftY(rings, hexSide, hexTop = hexSide, capTop = true, capBot = false) {
    const n = rings[0].length;
    // Check winding of ring 0 in (x, z): for outward normal going ring[r]->ring[r+1] (upward),
    // edge i->i+1 crossed with +y must point outward.
    // (dx, 0, dz) x (0, 1, 0) = (-dz, 0, dx). For circle x=cos(t), z=sin(t), dx=-sin, dz=cos -> (-cos, 0, -sin) INWARD!
    // So for outward, we want x=cos(t), z=-sin(t) (CCW viewed from +y), where signed area sum(x0*(-z1) - x1*(-z0)) > 0.
    let area = 0;
    const r0 = rings[0];
    for (let i = 0; i < n; i++) {
      const a = r0[i], b = r0[(i + 1) % n];
      area += a[0] * (-b[2]) - b[0] * (-a[2]);
    }
    const R = area >= 0 ? rings : rings.map((r) => r.slice().reverse());
    for (let k = 0; k < R.length - 1; k++) {
      const a = R[k], b = R[k + 1];
      const h = Array.isArray(hexSide) ? hexSide[k % hexSide.length] : hexSide;
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        quad(a[i], a[j], b[j], b[i], h);
      }
    }
    if (capTop) {
      const top = R[R.length - 1];
      let cx = 0, cy = 0, cz = 0;
      for (const p of top) { cx += p[0]; cy += p[1]; cz += p[2]; }
      cx /= n; cy /= n; cz /= n;
      for (let i = 0; i < n; i++) {
        tri([cx, cy, cz], top[i], top[(i + 1) % n], hexTop);
      }
    }
    if (capBot) {
      const bot = R[0];
      let cx = 0, cy = 0, cz = 0;
      for (const p of bot) { cx += p[0]; cy += p[1]; cz += p[2]; }
      cx /= n; cy /= n; cz /= n;
      for (let i = 0; i < n; i++) {
        tri([cx, cy, cz], bot[(i + 1) % n], bot[i], hexBotOr(hexSide));
      }
    }
  }
  function hexBotOr(h) { return Array.isArray(h) ? h[0] : h; }

  // Cylinder along X (for road wheels, drums). capOut = +x or -x cap only to save tris.
  function cylX(cx, cy, cz, r, len, n, hex, capPos = true, capNeg = true) {
    const x0 = cx - len / 2, x1 = cx + len / 2;
    const step = Math.PI * 2 / n;
    for (let i = 0; i < n; i++) {
      const a0 = i * step, a1 = (i + 1) * step;
      const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
      const p00 = [x0, cy + r * c0, cz + r * s0];
      const p01 = [x0, cy + r * c1, cz + r * s1];
      const p11 = [x1, cy + r * c1, cz + r * s1];
      const p10 = [x1, cy + r * c0, cz + r * s0];
      quad(p00, p01, p11, p10, hex);
      if (capPos) tri([x1, cy, cz], p10, p11, hex);
      if (capNeg) tri([x0, cy, cz], p01, p00, hex);
    }
  }

  // Cylinder along Y (cupolas, turret ring)
  function cylY(cx, y0, cz, r0, r1, h, n, hex, capTop = true, capBot = false) {
    const y1 = y0 + h;
    const step = Math.PI * 2 / n;
    for (let i = 0; i < n; i++) {
      const a0 = i * step, a1 = (i + 1) * step;
      const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
      const p00 = [cx + r0 * c0, y0, cz + r0 * s0];
      const p10 = [cx + r0 * c1, y0, cz + r0 * s1];
      const p11 = [cx + r1 * c1, y1, cz + r1 * s1];
      const p01 = [cx + r1 * c0, y1, cz + r1 * s0];
      quad(p10, p00, p01, p11, hex);
      if (capTop && r1 > 1e-4) tri([cx, y1, cz], p11, p01, hex);
      if (capBot && r0 > 1e-4) tri([cx, y0, cz], p00, p10, hex);
    }
  }

  // Tapered cylinder between arbitrary 3D points p0 -> p1 (great for gun barrels!)
  function segCyl(p0, p1, r0, r1, n, hex, cap0 = false, cap1 = true) {
    const dx = p1[0] - p0[0], dy = p1[1] - p0[1], dz = p1[2] - p0[2];
    const len = Math.hypot(dx, dy, dz);
    if (len < 1e-6) return;
    const ax = dx / len, ay = dy / len, az = dz / len;
    // Build orthonormal basis (u, v, axis) with u x v = axis
    let ux, uy, uz;
    if (Math.abs(ay) < 0.9) { ux = az; uy = 0; uz = -ax; }
    else { ux = 1; uy = 0; uz = 0; }
    const ulen = Math.hypot(ux, uy, uz);
    ux /= ulen; uy /= ulen; uz /= ulen;
    const vx = ay * uz - az * uy, vy = az * ux - ax * uz, vz = ax * uy - ay * ux;
    const step = Math.PI * 2 / n;
    for (let i = 0; i < n; i++) {
      const a0 = i * step, a1 = (i + 1) * step;
      const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
      const q00 = [p0[0] + r0 * (c0 * ux + s0 * vx), p0[1] + r0 * (c0 * uy + s0 * vy), p0[2] + r0 * (c0 * uz + s0 * vz)];
      const q10 = [p0[0] + r0 * (c1 * ux + s1 * vx), p0[1] + r0 * (c1 * uy + s1 * vy), p0[2] + r0 * (c1 * uz + s1 * vz)];
      const q11 = [p1[0] + r1 * (c1 * ux + s1 * vx), p1[1] + r1 * (c1 * uy + s1 * vy), p1[2] + r1 * (c1 * uz + s1 * vz)];
      const q01 = [p1[0] + r1 * (c0 * ux + s0 * vx), p1[1] + r1 * (c0 * uy + s0 * vy), p1[2] + r1 * (c0 * uz + s0 * vz)];
      quad(q00, q10, q11, q01, hex);
      if (cap1 && r1 > 1e-4) tri(p1, q01, q11, hex);
      if (cap0 && r0 > 1e-4) tri(p0, q10, q00, hex);
    }
  }

  function finish() {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    geo.computeBoundingBox();
    geo.computeBoundingSphere();
    return geo;
  }

  return { tri, quad, box, rotBox, extrudeX, loftY, cylX, cylY, segCyl, withXform, finish };
}

// Helper: symmetric outline in (x, z) from half-profile (x >= 0, front to back) -> CCW ring from +y
function symRing(halfXZ, y) {
  const pts = [];
  // Right half (+x, front to back)
  for (let i = 0; i < halfXZ.length; i++) pts.push([halfXZ[i][0], y, halfXZ[i][1]]);
  // Left half (-x, back to front)
  for (let i = halfXZ.length - 1; i >= 0; i--) {
    if (halfXZ[i][0] > 1e-5) pts.push([-halfXZ[i][0], y, halfXZ[i][1]]);
  }
  return pts;
}

// Helper: gun barrel with bore evacuator along +z with pitch (rad, negative = drooping down)
function addGun(b, ox, oy, oz, len, pitch, rBase, rTip, evFrac, evLen, evR, hex = C.STEEL, hexEv = C.SOOT) {
  const cp = Math.cos(pitch), sp = Math.sin(pitch);
  const pt = (t) => [ox, oy + t * sp, oz + t * cp];
  const e0 = len * evFrac, e1 = Math.min(len - 0.12, e0 + evLen);
  b.segCyl(pt(0), pt(len), rBase, rTip, 4, hex, false, true);
  b.segCyl(pt(e0), pt(e1), evR, evR, 4, hexEv, true, true);
}

// Helper: low-poly burnt track assembly (hull sits low, y = 0 at bottom of burnt wheels/tracks)
function addTankTrack(b, side, xOff, w, zFront, zBack, wheelZs, wheelR, opts = {}) {
  const x = side * xOff;
  const r = wheelR * 0.88; // burnt rubber tires gone, sitting lower on rims
  const hTop = opts.hTop || (r * 2 + 0.16);
  const sag = opts.sag || 0;
  const prof = opts.broken
    ? [[zFront - 0.25, 0.0], [zBack + 0.45, 0.0], [zBack + 0.1, hTop * 0.65], [zFront - 0.5, hTop * 0.7]]
    : [[zFront - 0.4, 0.0], [zBack + 0.4, 0.0], [zBack, hTop * 0.78], [zBack + 0.6, hTop - sag], [zFront - 0.6, hTop - sag], [zFront, hTop * 0.76]];
  b.extrudeX(x, w * 0.88, prof, C.BLACK, C.SOOT, C.BLACK);
  // Road wheels: 5-sided outward-facing wheel discs proud of the outer track face (5 tris/wheel -> exact wheel count!)
  const wx = x + side * (w * 0.46);
  const n = 5, step = Math.PI * 2 / n;
  for (let i = 0; i < wheelZs.length; i++) {
    if (opts.skipWheel === i) continue;
    const hexW = i % 2 === 0 ? C.RUST_D : C.CHAR;
    const cz = wheelZs[i];
    for (let k = 0; k < n; k++) {
      const a0 = k * step, a1 = (k + 1) * step;
      const p0 = [wx, r + r * Math.cos(a0), cz + r * Math.sin(a0)];
      const p1 = [wx, r + r * Math.cos(a1), cz + r * Math.sin(a1)];
      if (side > 0) b.tri([wx, r, cz], p0, p1, hexW);
      else b.tri([wx, r, cz], p1, p0, hexW);
    }
  }
}

// Helper: thrown track sprawled out on ground at y = 0
function addThrownTrack(b, xBase, zStart, dirX, len, w = 0.58) {
  const segs = 3;
  const dl = len / segs;
  for (let i = 0; i < segs; i++) {
    const f = i / segs;
    const cx = xBase + dirX * (0.25 + f * 0.95 + Math.sin(i * 1.6) * 0.18);
    const cz = zStart + i * dl * 0.92;
    const ry = dirX * (0.25 + Math.cos(i * 1.5) * 0.35);
    b.rotBox(cx, 0.04, cz, w, 0.07, dl * 1.05, 0, ry, 0, i % 2 ? C.BLACK : C.RUST_D, true);
  }
}

// Helper: blackened open turret ring crater in hull deck
function addTurretHole(b, zCenter, yDeck, r = 0.98) {
  b.cylY(0, yDeck - 0.02, zCenter, r * 1.08, r * 1.02, 0.07, 6, C.RUST_D, true, false);
  b.cylY(0, yDeck + 0.05, zCenter, r * 0.88, r * 0.88, 0.02, 6, C.HOLE, true, false);
}

// Helper: Soviet frying-pan cast turret (in local coords, base at y=0, facing +z)
function buildSovietTurret(b, cfg) {
  const { rzF, rzB, w, h, gunLen, gunPitch, gunEvFrac, rearSnorkel, sideBox, twoCupolas, openHatches, paint } = cfg;
  const n = 7;
  const ring = (y, k, kb = k) => {
    const pts = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const sx = Math.cos(a), sz = -Math.sin(a);
      const rz = sz >= 0 ? rzF * k : rzB * kb;
      pts.push([sx * w * k, y, sz * rz]);
    }
    return pts;
  };
  b.loftY(
    [ring(0.0, 0.92, 0.94), ring(h * 0.45, 1.0, 1.0), ring(h, 0.46, 0.54)],
    [C.SOOT, paint ? C.SU_GRN : C.RUST_D],
    C.ASH_D,
    true,
    cfg.capBot || false
  );
  // Mantlet
  b.box(0, h * 0.24, rzF * 0.88, 0.56, 0.36, 0.32, C.CHAR, true);
  // Gun barrel
  addGun(b, 0, h * 0.42, rzF * 0.92, gunLen, gunPitch, 0.13, 0.078, gunEvFrac, 0.58, 0.15, C.STEEL, C.RUST_D);
  // Cupola(s) & blown-open hatches (keep bottom face so tilted lid is visible from front!)
  if (twoCupolas) {
    b.cylY(0.46, h * 0.86, -0.15, 0.34, 0.3, 0.16, 5, C.CHAR, true, false);
    b.cylY(-0.46, h * 0.86, -0.15, 0.34, 0.3, 0.16, 5, C.CHAR, true, false);
    if (openHatches) {
      b.rotBox(0.54, h + 0.24, -0.42, 0.48, 0.05, 0.48, -1.15, 0.2, 0, C.RUST, false);
      b.rotBox(-0.54, h + 0.22, -0.38, 0.46, 0.05, 0.46, -1.05, -0.25, 0, C.SOOT, false);
    }
  } else {
    b.cylY(0.48, h * 0.84, -0.25, 0.38, 0.34, 0.18, 5, C.CHAR, true, false);
    if (openHatches) {
      b.rotBox(0.55, h + 0.24, -0.52, 0.5, 0.05, 0.48, -1.2, 0.15, 0, C.RUST, false);
      b.rotBox(-0.48, h + 0.20, -0.48, 0.45, 0.05, 0.45, -1.1, -0.3, 0, C.ASH_D, false);
    }
  }
  // Rear snorkel / stowage bins (key recognizer between T-72, T-64, T-80, T-55!)
  if (rearSnorkel) {
    b.cylX(0, h * 0.52, -rzB - 0.18, 0.12, 1.75, 4, C.RUST, true, true);
  }
  if (sideBox) {
    b.box(0.35, h * 0.25, -rzB - 0.16, 0.9, 0.36, 0.36, C.SU_GRN, true);
  }
}

// ============================================================
// PART 1: TANKS (Soviet T-72, T-64, T-80, T-55; Western M1, M60, Leo1, Cent)
// ============================================================

function buildSovietTank(b, variant, mode) {
  // Specs from origin/main:tools/vehicles/soviet.js (axes mapped: x->z, z->x)
  const isT55 = variant === 't55';
  const isT64 = variant === 't64';
  const isT80 = variant === 't80';
  const drop = 0.14; // hull sits low on burnt suspension

  // Hull dimensions
  const zF = isT55 ? 3.22 : 3.40;
  const zB = isT55 ? -3.08 : -3.36;
  const yDeck = (isT55 ? 1.30 : 1.36) - drop;
  const hullW = isT55 ? 2.06 : 2.24;

  // Lower & upper hull (extruded along X)
  const hullProf = [
    [zF, 0.84 - drop],
    [zF - 0.55, 0.42 - drop],
    [zB + 0.32, 0.42 - drop],
    [zB, 0.72 - drop],
    [zB, yDeck - 0.12],
    [zB + 0.28, yDeck],
    [isT55 ? 2.1 : 1.85, yDeck],
    [zF, 0.88 - drop],
  ];
  b.extrudeX(0, hullW, hullProf, C.SOOT, C.CHAR, C.RUST_D);

  // T-80 distinctive projecting rear turbine exhaust box
  if (isT80) {
    b.box(0, 0.74 - drop, -3.44, 1.56, 0.48, 0.36, C.RUST_D, true);
  }

  // Tracks & road wheels
  const wheels = isT55
    ? [2.12, 1.12, 0.24, -0.64, -1.52] // 5 big wheels with front gap
    : isT64
      ? [2.10, 1.30, 0.50, -0.32, -1.16, -2.00] // 6 small wheels
      : isT80
        ? [2.12, 1.22, 0.42, -0.50, -1.34, -2.16]
        : [1.98, 1.14, 0.30, -0.52, -1.34, -2.16];
  const wR = isT55 ? 0.40 : isT64 ? 0.29 : isT80 ? 0.335 : 0.375;
  const xTrk = isT55 ? 1.32 : 1.40;
  for (const s of [-1, 1]) {
    addTankTrack(b, s, xTrk, 0.54, isT55 ? 2.78 : 2.82, isT55 ? -2.62 : -2.88, wheels, wR, {
      hTop: (isT55 ? 1.06 : 1.10) - drop,
      sag: 0.05,
      skirted: !isT55,
      skipWheel: mode === 'a' && s === 1 ? 2 : -1,
    });
    // Fenders (one partially remaining original Soviet green)
    b.box(s * (xTrk + 0.02), (isT55 ? 1.06 : 1.10) - drop, -0.05, 0.62, 0.05, 5.9, s > 0 ? C.SU_GRN : C.RUST_D, true);
    // Fender stowage boxes
    b.box(s * (xTrk + 0.10), (isT55 ? 1.10 : 1.14) - drop, isT64 || isT80 ? 0.35 : -0.6, 0.4, 0.22, 1.7, s < 0 ? C.SU_GRN : C.SOOT, true);
    // Side skirts (none on T-55; thick rubber/armor on T-80; thin burnt rubber on T-72/T-64)
    if (!isT55) {
      const skH = isT80 ? 0.42 : 0.28;
      const skY = (isT80 ? 0.72 : 0.80) - drop;
      b.box(s * 1.72, skY, 1.15, 0.05, skH, 2.5, isT80 ? C.CHAR : C.BLACK, true);
      b.rotBox(s * 1.74, skY + skH * 0.4, -1.35, 0.05, skH, 2.3, 0, s * 0.06, s * -0.14, C.RUST_D, true);
    }
  }

  // Scorched engine deck grille & rear fuel drums + unditching log
  b.box(0, yDeck, -2.15, 1.75, 0.04, 1.4, C.BLACK, true);
  const drumZ = isT80 ? -3.70 : isT55 ? -3.26 : -3.58;
  b.cylX(-0.56, yDeck - 0.14, drumZ, 0.26, 0.92, 4, C.RUST, true, true);
  if (mode === 'b') {
    b.cylX(0.56, yDeck - 0.14, drumZ, 0.26, 0.92, 4, C.SOOT, true, true);
  }
  b.cylX(0, 0.64 - drop, drumZ + 0.12, 0.10, 2.1, 4, C.WOOD, true, true);

  // Turret config
  const tZ = isT55 ? 0.30 : isT64 ? 0.20 : isT80 ? 0.18 : 0.15;
  const tCfg = isT55
    ? { rzF: 1.28, rzB: 1.20, w: 1.16, h: 0.86, gunLen: 4.65, gunPitch: -0.12, gunEvFrac: 0.82, rearSnorkel: false, sideBox: false, twoCupolas: true, openHatches: mode === 'b', paint: true }
    : isT64
      ? { rzF: 1.50, rzB: 1.20, w: 1.28, h: 0.80, gunLen: 4.60, gunPitch: -0.13, gunEvFrac: 0.48, rearSnorkel: true, sideBox: false, twoCupolas: false, openHatches: mode === 'b', paint: true }
      : isT80
        ? { rzF: 1.62, rzB: 1.30, w: 1.42, h: 0.78, gunLen: 4.60, gunPitch: -0.11, gunEvFrac: 0.48, rearSnorkel: true, sideBox: true, twoCupolas: false, openHatches: mode === 'b', paint: false }
        : { rzF: 1.50, rzB: 1.25, w: 1.34, h: 0.82, gunLen: 4.60, gunPitch: -0.14, gunEvFrac: 0.48, rearSnorkel: false, sideBox: true, twoCupolas: false, openHatches: mode === 'b', paint: true };

  if (mode === 'a') {
    // Blown-off turret lying UPSIDE DOWN beside the hull, clear of fender & barrel angled outward
    addTurretHole(b, tZ, yDeck, isT55 ? 0.92 : 1.02);
    const invCfg = { ...tCfg, gunPitch: 0.09, openHatches: false, capBot: true };
    b.withXform(3.30, tCfg.h + 0.19, -0.25, Math.PI, -0.75, 0.03, () => {
      buildSovietTurret(b, invCfg);
    });
  } else {
    // Turret still on, slightly turned, gun drooping, hatches blown open
    const yaw = isT55 ? -0.32 : isT64 ? 0.28 : isT80 ? -0.22 : 0.35;
    b.withXform(0, yDeck - 0.02, tZ, 0.03, yaw, -0.02, () => {
      buildSovietTurret(b, tCfg);
    });
  }
}

function buildM1(b, mode) {
  // M1 Abrams: 7.76 m hull, 3.68 m wide, low slab wedge turret with bustle & blow-out panels
  const drop = 0.14;
  const yDeck = 1.40 - drop;
  const yRear = 1.54 - drop;
  b.extrudeX(0, 3.44, [
    [3.86, 0.98 - drop], [3.05, 0.47 - drop], [-3.40, 0.47 - drop], [-3.88, 0.72 - drop],
    [-3.88, yRear - 0.08], [-1.15, yRear], [-0.95, yDeck], [1.75, yDeck - 0.02], [3.62, 1.14 - drop],
  ], C.SOOT, C.CHAR, C.RUST_D);
  b.box(0, 0.78 - drop, -3.89, 2.8, 0.56, 0.08, C.BLACK, true);
  b.box(0, yRear, -2.6, 2.4, 0.04, 1.5, C.BLACK, true);

  const wheels = [2.35, 1.57, 0.80, 0.02, -0.75, -1.53, -2.30];
  for (const s of [-1, 1]) {
    const isThrown = mode === 'b' && s === 1;
    addTankTrack(b, s, 1.44, 0.60, 3.12, -3.22, wheels, 0.32, {
      hTop: 1.05 - drop,
      skirted: !isThrown,
      broken: isThrown,
      skipWheel: isThrown ? 1 : -1,
    });
    if (isThrown) {
      addThrownTrack(b, 1.95, 0.4, 1, 3.8, 0.60);
      b.box(1.78, 0.62 - drop, -1.65, 0.08, 0.62, 2.6, C.US_OD, true);
      b.rotBox(2.25, 0.06, 2.4, 0.62, 0.07, 1.4, 0, 0.4, 0, C.RUST, true);
    } else {
      b.box(s * 1.78, 0.62 - drop, 0.25, 0.08, 0.62, 5.8, s < 0 ? C.US_OD : C.CHAR, true);
    }
  }

  const yaw = mode === 'a' ? 0.72 : -0.18;
  const gunPitch = mode === 'a' ? -0.15 : -0.06;
  b.withXform(0, yDeck - 0.02, 0.14, 0.02, yaw, 0, () => {
    const b0 = symRing([[0.34, 2.25], [1.58, 1.50], [1.54, -1.92], [1.40, -2.46]], 0.0);
    const t0 = symRing([[0.34, 1.32], [1.30, 0.82], [1.30, -1.90], [1.24, -2.40]], 0.88);
    b.loftY([b0, t0], C.CHAR, C.ASH_D, true, false);
    b.box(0, 0.20, 1.95, 0.62, 0.46, 0.85, C.SOOT, true);
    addGun(b, 0, 0.42, 2.30, 3.50, gunPitch, 0.14, 0.08, 0.34, 0.65, 0.145, C.STEEL, C.RUST_D);
    b.box(0, 0.22, -2.80, 2.55, 0.44, 0.65, C.RUST_D, true);
    b.box(-1.54, 0.30, -0.5, 0.14, 0.36, 1.6, C.US_OD, true);
    b.cylY(0.70, 0.88, -0.30, 0.40, 0.36, 0.18, 5, C.SOOT, true, false);
    b.rotBox(0.82, 1.24, -0.58, 0.46, 0.05, 0.46, -1.15, 0.2, 0, C.RUST, false);
    if (mode === 'b') {
      b.box(0, 0.88, -1.62, 2.1, 0.04, 1.1, C.HOLE, true);
      b.rotBox(-0.65, 1.26, -1.98, 0.95, 0.05, 0.85, -1.25, -0.1, 0.15, C.RUST, false);
      b.rotBox(0.72, 1.18, -1.22, 0.9, 0.05, 0.8, 0.85, 0.2, -0.2, C.ASH_D, false);
    } else {
      b.box(0, 0.88, -1.62, 2.1, 0.05, 1.1, C.BLACK, true);
    }
  });
}

function buildM60(b, mode) {
  // M60A3: tall rounded cast hull (6.64 m), tall cast turret + big commander's cupola (total ~3.2 m)
  const drop = 0.14;
  const yDeck = 1.60 - drop;
  b.extrudeX(0, 2.16, [
    [3.42, 0.96 - drop], [2.85, 0.48 - drop], [-2.65, 0.48 - drop], [-3.22, 0.68 - drop],
    [-3.22, yDeck - 0.06], [-2.5, yDeck], [1.55, yDeck], [2.65, 1.44 - drop], [3.36, 1.10 - drop],
  ], C.SOOT, C.CHAR, C.RUST_D);
  b.box(0, 0.82 - drop, -3.23, 2.0, 0.65, 0.08, C.BLACK, true);

  const wheels = [2.20, 1.37, 0.54, -0.29, -1.12, -1.95];
  for (const s of [-1, 1]) {
    const isThrown = mode === 'b' && s === -1;
    addTankTrack(b, s, 1.46, 0.64, 2.95, -2.95, wheels, 0.33, {
      hTop: 1.24 - drop,
      sag: 0.04,
      broken: isThrown,
      skipWheel: isThrown ? 0 : -1,
    });
    if (isThrown) {
      addThrownTrack(b, -1.95, 0.6, -1, 3.5, 0.64);
    }
    b.box(s * 1.48, 1.28 - drop, -0.05, 0.68, 0.05, 6.1, C.CHAR, true);
    b.box(s * 1.50, 1.33 - drop, -1.35, 0.56, 0.28, 1.8, s > 0 ? C.US_OD : C.RUST_D, true);
    if (mode === 'b' && s === -1) {
      b.rotBox(-1.62, 1.50 - drop, 0.65, 0.52, 0.05, 1.4, 0, 0.15, 0.9, C.RUST, false);
    } else {
      b.box(s * 1.50, 1.33 - drop, 0.65, 0.56, 0.26, 1.6, C.SOOT, true);
    }
  }
  if (mode === 'b') {
    b.rotBox(0.35, yDeck + 0.32, -2.55, 0.9, 0.05, 0.95, -1.1, 0.15, 0.1, C.RUST, false);
    b.box(0, yDeck, -2.35, 1.7, 0.04, 1.2, C.HOLE, true);
  }

  const yaw = mode === 'a' ? -0.82 : 0.20;
  const gunPitch = mode === 'a' ? -0.15 : -0.07;
  b.withXform(0, yDeck - 0.02, 0.35, 0.02, yaw, 0, () => {
    const r0 = symRing([[0.36, 1.90], [1.26, 0.30], [1.28, -0.80], [0.98, -1.75], [0.64, -2.38]], 0.0);
    const r2 = symRing([[0.26, 1.30], [0.90, 0.25], [0.92, -0.80], [0.88, -1.70], [0.62, -2.20]], 1.02);
    b.loftY([r0, r2], C.CHAR, C.ASH_D, true, false);
    b.box(0, 0.22, 1.98, 0.72, 0.48, 0.62, C.US_OD, true);
    addGun(b, 0, 0.45, 2.25, 3.25, gunPitch, 0.14, 0.075, 0.42, 0.56, 0.14, C.STEEL, C.SOOT);
    b.cylY(0.50, 0.98, -0.25, 0.52, 0.42, 0.56, 6, C.CHAR, true, false);
    b.rotBox(0.58, 1.72, -0.52, 0.46, 0.05, 0.46, -1.1, 0.1, 0, C.RUST, false);
    b.box(0, 0.30, -2.65, 1.65, 0.44, 0.52, C.RUST_D, true);
  });
}

function buildLeo1(b, mode) {
  // Leopard 1A4: sleek 6.98 m hull, 7 road wheels, scalloped skirts, low angular welded wedge turret + long L7 105 mm
  const drop = 0.14;
  const yDeck = 1.48 - drop;
  b.extrudeX(0, 2.24, [
    [3.52, 0.88 - drop], [2.85, 0.44 - drop], [-3.20, 0.44 - drop], [-3.44, 0.66 - drop],
    [-3.44, yDeck - 0.12], [-0.90, yDeck + 0.02], [0.25, yDeck - 0.04], [2.00, yDeck - 0.06], [3.50, 0.92 - drop],
  ], C.SOOT, C.CHAR, C.RUST_D);

  const wheels = [2.25, 1.55, 0.85, 0.15, -0.55, -1.25, -1.95];
  for (const s of [-1, 1]) {
    const isThrown = mode === 'b' && s === 1;
    addTankTrack(b, s, 1.36, 0.52, 3.00, -2.95, wheels, 0.33, {
      hTop: 1.18 - drop,
      skirted: !isThrown,
      broken: isThrown,
      skipWheel: isThrown ? 5 : -1,
    });
    if (isThrown) {
      addThrownTrack(b, 1.85, -2.6, 1, 3.4, 0.52);
    }
    b.box(s * 1.35, 1.20 - drop, -0.75, 0.54, 0.22, 4.9, s < 0 ? C.NO_GRN : C.CHAR, true);
    b.box(s * 1.62, 1.24 - drop, -2.30, 0.05, 0.16, 1.0, C.BLACK, true);
    if (isThrown) {
      b.rotBox(1.72, 0.94 - drop, 1.1, 0.05, 0.40, 2.2, 0, 0.12, -0.25, C.RUST, true);
      b.rotBox(2.15, 0.05, -0.6, 0.42, 0.05, 1.6, 0, -0.35, 0, C.SOOT, true);
    } else {
      b.box(s * 1.66, 0.78 - drop, 0.05, 0.05, 0.40, 5.2, C.SOOT, true);
    }
  }
  if (mode === 'b') {
    b.box(0, yDeck, -2.1, 1.6, 0.04, 1.3, C.HOLE, true);
    b.rotBox(-0.4, yDeck + 0.30, -2.55, 0.85, 0.05, 0.9, -1.15, -0.2, 0, C.RUST, false);
  }

  const yaw = mode === 'a' ? 0.65 : -0.24;
  const gunPitch = mode === 'a' ? -0.14 : -0.05;
  b.withXform(0, yDeck - 0.04, 0.25, 0.02, yaw, 0, () => {
    const b0 = symRing([[0.48, 1.35], [1.08, 0.92], [1.20, -1.00], [1.00, -1.75], [0.78, -2.08]], 0.0);
    const t0 = symRing([[0.40, 0.75], [0.80, 0.48], [0.92, -0.95], [0.80, -1.70], [0.66, -2.02]], 0.76);
    b.loftY([b0, t0], C.CHAR, C.ASH_D, true, false);
    b.box(0, 0.16, 1.45, 0.96, 0.46, 0.68, C.SOOT, true);
    b.box(-0.25, 0.64, 1.32, 0.46, 0.36, 0.40, C.NO_GRN, true);
    addGun(b, 0, 0.40, 1.78, 3.90, gunPitch, 0.135, 0.075, 0.40, 0.58, 0.14, C.STEEL, C.RUST_D);
    b.box(1.18, 0.22, -1.15, 0.26, 0.38, 0.95, C.RUST_D, true);
    b.box(-1.18, 0.22, -1.15, 0.26, 0.38, 0.95, C.NO_GRN, true);
    b.box(0, 0.22, -2.32, 1.55, 0.40, 0.50, C.SOOT, true);
    b.rotBox(0.45, 0.98, -0.58, 0.46, 0.05, 0.46, -1.2, 0.1, 0, C.RUST, false);
  });
}

function buildCent(b, mode) {
  // Centurion Mk V/2: 7.20 m tall slab hull, long glacis, big flat bazooka skirts, cast turret with flanking stowage bins & long 105 mm L7
  const drop = 0.14;
  const yDeck = 1.60 - drop;
  b.extrudeX(0, 2.16, [
    [3.58, 0.94 - drop], [2.90, 0.48 - drop], [-3.30, 0.48 - drop], [-3.58, 0.74 - drop],
    [-3.58, 1.46 - drop], [-1.10, yDeck], [2.10, yDeck], [3.56, 0.98 - drop],
  ], C.SOOT, C.CHAR, C.RUST_D);

  const wheels = [2.30, 1.46, 0.50, -0.34, -1.30, -2.14];
  for (const s of [-1, 1]) {
    const isThrown = mode === 'b' && s === -1;
    addTankTrack(b, s, 1.36, 0.56, 3.05, -3.15, wheels, 0.37, {
      hTop: 1.32 - drop,
      skirted: !isThrown,
      broken: isThrown,
      skipWheel: isThrown ? 2 : -1,
    });
    if (isThrown) {
      addThrownTrack(b, -1.90, 0.2, -1, 3.6, 0.56);
    }
    b.box(s * 1.36, 1.36 - drop, 0.0, 0.64, 0.05, 6.4, C.CHAR, true);
    b.box(s * 1.38, 1.41 - drop, 1.05, 0.54, 0.30, 1.85, s > 0 ? C.NO_GRN : C.RUST_D, true);
    b.box(s * 1.38, 1.41 - drop, -1.05, 0.54, 0.30, 1.85, C.SOOT, true);
    if (isThrown) {
      b.box(-1.68, 0.62 - drop, -1.75, 0.06, 0.70, 1.75, C.RUST_D, true);
      b.rotBox(-2.22, 0.06, 1.4, 0.70, 0.06, 1.75, 0, 0.32, 0, C.NO_GRN, true);
    } else {
      b.box(s * 1.68, 0.62 - drop, 0.0, 0.06, 0.70, 5.2, s > 0 ? C.NO_GRN : C.CHAR, true);
    }
  }

  const yaw = mode === 'a' ? -0.78 : 0.22;
  const gunPitch = mode === 'a' ? -0.14 : -0.06;
  b.withXform(0, yDeck - 0.02, 0.30, 0.02, yaw, 0, () => {
    const r0 = symRing([[0.50, 1.60], [1.00, 1.22], [1.22, 0.20], [1.18, -1.00], [0.85, -1.60]], 0.0);
    const r2 = symRing([[0.42, 1.18], [0.76, 0.92], [0.94, 0.10], [0.92, -0.94], [0.68, -1.52]], 0.90);
    b.loftY([r0, r2], C.CHAR, C.ASH_D, true, false);
    b.box(0, 0.18, 1.62, 0.94, 0.56, 0.34, C.SOOT, true);
    addGun(b, 0, 0.46, 1.78, 4.25, gunPitch, 0.14, 0.075, 0.45, 0.60, 0.145, C.STEEL, C.RUST_D);
    for (const s of [-1, 1]) {
      b.box(s * 1.32, 0.24, 0.42, 0.26, 0.44, 0.95, s > 0 ? C.NO_GRN : C.RUST_D, true);
      if (mode === 'b' && s === -1) {
        b.rotBox(-1.42, 0.42, -0.65, 0.28, 0.44, 1.1, 0, 0.1, 0.45, C.RUST, false);
      } else {
        b.box(s * 1.34, 0.24, -0.65, 0.28, 0.46, 1.12, C.SOOT, true);
      }
    }
    b.cylY(0.46, 0.90, -0.35, 0.40, 0.34, 0.24, 5, C.CHAR, true, false);
    b.rotBox(0.50, 1.32, -0.62, 0.44, 0.05, 0.44, -1.15, 0.1, 0, C.RUST, false);
    b.box(0, 0.22, -1.90, 1.75, 0.42, 0.54, C.RUST_D, true);
  });
}

const BUILDERS = {
  t72_a: (b) => buildSovietTank(b, 't72', 'a'),
  t72_b: (b) => buildSovietTank(b, 't72', 'b'),
  t64_a: (b) => buildSovietTank(b, 't64', 'a'),
  t64_b: (b) => buildSovietTank(b, 't64', 'b'),
  t80_a: (b) => buildSovietTank(b, 't80', 'a'),
  t80_b: (b) => buildSovietTank(b, 't80', 'b'),
  t55_a: (b) => buildSovietTank(b, 't55', 'a'),
  t55_b: (b) => buildSovietTank(b, 't55', 'b'),
  m1_a: (b) => buildM1(b, 'a'),
  m1_b: (b) => buildM1(b, 'b'),
  m60_a: (b) => buildM60(b, 'a'),
  m60_b: (b) => buildM60(b, 'b'),
  leo1_a: (b) => buildLeo1(b, 'a'),
  leo1_b: (b) => buildLeo1(b, 'b'),
  cent_a: (b) => buildCent(b, 'a'),
  cent_b: (b) => buildCent(b, 'b'),
};

export function buildWreckGeo(THREE, name) {
  const fn = BUILDERS[name];
  if (!fn) throw new Error(`Unknown wreck: ${name}`);
  const b = makeBuilder(THREE);
  fn(b);
  return b.finish();
}
