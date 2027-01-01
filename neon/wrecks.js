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
  // Part 2: Light armor (300 max; lower is better)
  m113: 300,
  bradley: 300,
  itv: 300,
  m106: 300,
  m163: 300,
  m577: 300,
  m41: 300,
  nm116: 300,
  bmp: 300,
  btr: 300,
  brdm: 300,
  mtlb: 300,
  bmd: 300,
  zsu: 300,
  s2s1: 300,
  // Part 3: Soft vehicles (220 max) and loose scrap
  truck_us_wreck: 255, // round wheels need more than the first limit of 220
  truck_su_wreck: 255,
  bv206_wreck: 220,
  uaz: 220,
  turret_loose: 120,
  track_strip: 60,
  road_wheels: 60,
  hull_plate: 30,
  scorch_debris: 80,
  turret_ring: 40, // the black hole in the deck when the turret is gone; ring centre at 0, deck at y = 0
  // Part 4: Far LOD versions (40 max each; every wreck in Parts 1-3 except loose scrap)
  t72_a_far: 40,
  t72_b_far: 40,
  t64_a_far: 40,
  t64_b_far: 40,
  t80_a_far: 40,
  t80_b_far: 40,
  t55_a_far: 40,
  t55_b_far: 40,
  m1_a_far: 40,
  m1_b_far: 40,
  m60_a_far: 40,
  m60_b_far: 40,
  leo1_a_far: 40,
  leo1_b_far: 40,
  cent_a_far: 40,
  cent_b_far: 40,
  m113_far: 40,
  bradley_far: 40,
  itv_far: 40,
  m106_far: 40,
  m163_far: 40,
  m577_far: 40,
  m41_far: 40,
  nm116_far: 40,
  bmp_far: 40,
  btr_far: 40,
  brdm_far: 40,
  mtlb_far: 40,
  bmd_far: 40,
  zsu_far: 40,
  s2s1_far: 40,
  truck_us_wreck_far: 40,
  truck_su_wreck_far: 40,
  bv206_wreck_far: 40,
  uaz_far: 40,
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
      if (a[1] <= 0 && b[1] <= 0) continue;            // lies on the ground: never seen
      const dz = b[0] - a[0], dy = b[1] - a[1];
      // Outward normal in (y, z) is (-dz, dy): upward if dz < 0
      const faceHex = dz < -0.05 && Math.abs(dz) > Math.abs(dy) * 0.4 ? hexTop : hex;
      quad([x0, a[1], a[0]], [x1, a[1], a[0]], [x1, b[1], b[0]], [x0, b[1], b[0]], faceHex);
    }
    // Ear clipping, not a fan: a sagged roof makes the profile concave, and a fan would leave holes and fins
    for (const [i0, i1, i2] of THREE.ShapeUtils.triangulateShape(pts.map((p) => new THREE.Vector2(p[0], p[1])), [])) {
      const p0 = pts[i0], p1 = pts[i1], p2 = pts[i2];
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

  // Soot: every corner is darkened by a smooth noise of its own place, so flat panels get uneven burn marks at no cost
  function soot(x, y, z) {
    const h = (i, j, k) => { const s = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return s - Math.floor(s); };
    const f = 0.9, X = x * f + 40, Y = y * f * 1.3 + 40, Z = z * f + 40, i = Math.floor(X), j = Math.floor(Y), k = Math.floor(Z);
    const e = (t) => t * t * (3 - 2 * t), u = e(X - i), v = e(Y - j), w = e(Z - k), m = (a, b, t) => a + (b - a) * t;
    return m(m(m(h(i, j, k), h(i + 1, j, k), u), m(h(i, j + 1, k), h(i + 1, j + 1, k), u), v),
      m(m(h(i, j, k + 1), h(i + 1, j, k + 1), u), m(h(i, j + 1, k + 1), h(i + 1, j + 1, k + 1), u), v), w);
  }

  // Rounded shapes at no cost: corners that meet at less than about 50 degrees share one normal, sharp edges stay sharp
  function round() {
    const at = new Map(), n0 = nor.slice(), key = (i) => Math.round(pos[i] * 500) + '_' + Math.round(pos[i + 1] * 500) + '_' + Math.round(pos[i + 2] * 500);
    for (let i = 0; i < pos.length; i += 3) { const k = key(i), l = at.get(k); if (l) l.push(i); else at.set(k, [i]); }
    for (const l of at.values()) for (const i of l) {
      let x = 0, y = 0, z = 0;
      for (const j of l) if (n0[i] * n0[j] + n0[i + 1] * n0[j + 1] + n0[i + 2] * n0[j + 2] > 0.64) { x += n0[j]; y += n0[j + 1]; z += n0[j + 2]; }
      const d = Math.hypot(x, y, z) || 1; nor[i] = x / d; nor[i + 1] = y / d; nor[i + 2] = z / d;
    }
  }

  function finish() {
    round();
    const blk = color(C.BLACK);
    for (let i = 0; i < pos.length; i += 3) {
      const t = Math.min(0.92, 0.12 + 1.15 * Math.max(0, soot(pos[i], pos[i + 1], pos[i + 2]) - 0.12));
      col[i] += (blk.r - col[i]) * t; col[i + 1] += (blk.g - col[i + 1]) * t; col[i + 2] += (blk.b - col[i + 2]) * t;
    }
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
  b.box(0, h * 0.24, rzF * 0.88, 0.56, 0.36, 0.32, C.CHAR, !cfg.capBot);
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
    b.box(0.35, h * 0.25, -rzB - 0.16, 0.9, 0.36, 0.36, C.SU_GRN, !cfg.capBot);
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

  // Turret config
  const tZ = isT55 ? 0.30 : isT64 ? 0.20 : isT80 ? 0.18 : 0.15;
  const tCfg = isT55
    ? { rzF: 1.28, rzB: 1.20, w: 1.16, h: 0.86, gunLen: 4.65, gunPitch: -0.12, gunEvFrac: 0.82, rearSnorkel: false, sideBox: false, twoCupolas: true, openHatches: mode === 'b', paint: true }
    : isT64
      ? { rzF: 1.50, rzB: 1.20, w: 1.28, h: 0.80, gunLen: 4.60, gunPitch: -0.13, gunEvFrac: 0.48, rearSnorkel: true, sideBox: false, twoCupolas: false, openHatches: mode === 'b', paint: true }
      : isT80
        ? { rzF: 1.62, rzB: 1.30, w: 1.42, h: 0.78, gunLen: 4.60, gunPitch: -0.11, gunEvFrac: 0.48, rearSnorkel: true, sideBox: true, twoCupolas: false, openHatches: mode === 'b', paint: false }
        : { rzF: 1.50, rzB: 1.25, w: 1.34, h: 0.82, gunLen: 4.60, gunPitch: -0.14, gunEvFrac: 0.48, rearSnorkel: false, sideBox: true, twoCupolas: false, openHatches: mode === 'b', paint: true };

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

  if (mode === 'a') {
    // Blown-off turret lying UPSIDE DOWN beside the hull, clear of fender & barrel angled outward
    addTurretHole(b, tZ, yDeck, isT55 ? 0.92 : 1.02);
    const invCfg = { ...tCfg, gunPitch: 0.09, openHatches: false, capBot: true };
    b.withXform(3.30, tCfg.h + 0.07, -0.25, Math.PI, -0.75, 0.03, () => {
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

// ============================================================
// PART 2: LIGHT ARMOR (300 tris max each; aluminum hulls partly melt & sag)
// ============================================================

// Shared melted/sagged M113 aluminum hull (used by m113, itv, m106, m163, m577)
function buildM113Hull(b, opts = {}) {
  const drop = 0.12;
  const sag = opts.sag ?? 0.34; // melted aluminum roof dip in center!
  const yRoof = 1.84 - drop;
  // Lower hull + melted/sagged aluminum upper box (notice deep concave sag in roof!)
  const prof = [
    [2.36, 1.02 - drop], [1.85, 0.42 - drop], [-2.20, 0.42 - drop], [-2.42, 0.60 - drop],
    [-2.42, yRoof - 0.10], [-1.70, yRoof - sag * 0.65], [-0.40, yRoof - sag],
    [0.85, yRoof - sag * 0.45], [1.48, yRoof - 0.04], [2.36, 1.08 - drop],
  ];
  b.extrudeX(0, 2.66, prof, C.ALUM, C.ASH, C.SOOT);
  // Slumped molten aluminum side panel + remaining US olive paint patch on nose
  b.rotBox(1.34, 1.30 - drop, -0.35, 0.08, 0.56, 2.1, 0, 0.04, -0.18, C.ASH, false);
  b.rotBox(0, 1.44 - drop, 1.92, 2.05, 0.05, 0.85, 0.68, 0, 0, C.US_OD, false);
  // Rear loading ramp dropped open/half-collapsed on ground
  if (opts.rampDown !== false) {
    b.rotBox(0, 0.48, -2.92, 1.86, 0.09, 1.18, 0.55, 0, 0, C.RUST_D, false);
  }
  // 5 road wheels on burnt low tracks
  const wheels = [1.36, 0.69, 0.02, -0.65, -1.32];
  for (const s of [-1, 1]) {
    addTankTrack(b, s, 1.13, 0.36, 1.90, -1.98, wheels, 0.30, {
      hTop: 0.96 - drop,
      skipWheel: s === 1 ? 2 : -1,
    });
  }
}

function buildM113(b) {
  buildM113Hull(b, { sag: 0.38 });
  // Sagged/blackened troop roof hatch opening + slumped cupola & bent .50 cal shield
  b.box(0, 1.38, -1.35, 1.45, 0.04, 1.35, C.HOLE, true);
  b.withXform(0, 1.56, 0.15, 0.14, 0.35, -0.18, () => {
    b.cylY(0, 0, 0, 0.44, 0.38, 0.18, 5, C.CHAR, true, false);
    b.box(0, 0.16, 0.44, 0.78, 0.46, 0.06, C.US_OD, false);
    b.segCyl([0, 0.42, 0.25], [0, 0.26, 1.45], 0.04, 0.025, 4, C.STEEL, false, true);
  });
}

function buildITV(b) {
  // M901 ITV: melted M113 aluminum hull + iconic "hammerhead" twin TOW pod slumped forward/sideways
  buildM113Hull(b, { sag: 0.32 });
  b.withXform(0, 1.52, 0.0, 0.28, 0.35, 0.26, () => {
    b.cylY(0, 0, 0, 0.55, 0.46, 0.20, 5, C.SOOT, true, false);
    // Two elevating arms
    for (const s of [-1, 1]) {
      b.rotBox(s * 0.42, 0.52, -0.12, 0.12, 0.85, 0.22, 0.25, 0, 0, C.RUST_D, true);
    }
    // Hammerhead twin-tube launcher pod (1.56 m wide!)
    b.box(0, 0.82, 0.0, 1.54, 0.46, 1.24, C.CHAR, false);
    for (const s of [-1, 1]) {
      b.segCyl([s * 0.50, 1.05, -0.72], [s * 0.50, 1.05, 0.72], 0.14, 0.14, 5, s > 0 ? C.US_OD : C.RUST, true, true);
    }
  });
}

function buildM106(b) {
  // M106 mortar carrier: melted M113 + folded-open rear mortar roof doors + 107 mm mortar tube + flank baseplate
  buildM113Hull(b, { sag: 0.28 });
  // Open blackened mortar bay & bent folded roof doors
  b.box(0, 1.48, -1.25, 1.55, 0.04, 1.65, C.HOLE, true);
  b.rotBox(1.02, 1.82, -1.25, 0.06, 0.56, 1.55, 0, 0, -0.58, C.RUST, false);
  b.rotBox(-1.02, 1.78, -1.25, 0.06, 0.56, 1.55, 0, 0, 0.72, C.US_OD, false);
  // 107 mm mortar barrel sticking up at an angle from the rear bay
  b.segCyl([0, 1.45, -1.45], [0.12, 2.75, -0.55], 0.10, 0.08, 5, C.STEEL, false, true);
  // Iconic circular mortar baseplate mounted on left flank
  b.cylX(-1.38, 1.28, 0.20, 0.40, 0.09, 6, C.RUST_D, false, true);
}

function buildM163(b) {
  // M163 Vulcan: melted M113 + open-top turret + 6-barrel Gatling cluster drooping + round radar dish on right
  buildM113Hull(b, { sag: 0.26 });
  // Side flotation boxes
  for (const s of [-1, 1]) {
    b.box(s * 1.40, 1.05, -0.1, 0.14, 0.46, 2.8, s < 0 ? C.US_OD : C.RUST_D, true);
  }
  b.withXform(0, 1.55, -0.40, 0.08, -0.35, 0.08, () => {
    // Open-top turret walls
    b.box(0, 0, -0.90, 1.48, 0.58, 0.08, C.CHAR, true);
    b.box(0.74, 0, -0.22, 0.08, 0.58, 1.42, C.SOOT, true);
    b.box(-0.74, 0, -0.22, 0.08, 0.58, 1.42, C.RUST_D, true);
    b.box(0, 0, 0.45, 1.40, 0.42, 0.10, C.CHAR, true);
    // Vulcan 20 mm Gatling barrel cluster drooping forward
    b.box(0, 0.30, 0.15, 0.42, 0.38, 0.70, C.SOOT, true);
    b.segCyl([0, 0.48, 0.48], [0, 0.18, 2.15], 0.11, 0.10, 5, C.STEEL, false, true);
    b.segCyl([0, 0.38, 1.15], [0, 0.34, 1.35], 0.14, 0.14, 5, C.RUST, true, true);
    // Round tracking radar dish on right side (tilted)
    b.box(0.80, 0.50, 0.25, 0.14, 0.46, 0.16, C.SOOT, true);
    b.withXform(0.82, 0.96, 0.36, 0.3, 0.25, 0, () => {
      b.segCyl([0, 0, -0.05], [0, 0, 0.06], 0.10, 0.32, 6, C.ASH, true, true);
    });
  });
}

function buildM577(b) {
  // M577 command post: M113 base + tall stepped rear box superstructure (melted/sagged aluminum roof!) + front generator + rear tent roll
  buildM113Hull(b, { sag: 0.16, rampDown: true });
  const drop = 0.12;
  // Tall stepped rear box with melted sag dip in roof!
  b.extrudeX(0, 2.58, [
    [0.52, 1.78 - drop], [-2.40, 1.78 - drop], [-2.40, 2.40 - drop],
    [-1.45, 2.16 - drop], [-0.45, 2.22 - drop], [0.34, 2.42 - drop],
  ], C.ALUM, C.ASH, C.CHAR);
  // Front roof generator box + remaining olive side panel + charred tent roll over rear ramp
  b.box(0.55, 1.84 - drop, 0.62, 0.72, 0.40, 0.58, C.RUST_D, true);
  b.box(-1.32, 1.88 - drop, -1.0, 0.10, 0.34, 1.3, C.US_OD, true);
  b.cylX(0, 2.12 - drop, -2.52, 0.18, 2.15, 5, C.BLACK, true, true);
}

function buildBradley(b) {
  // M3 Bradley: 6.20 m slab aluminum hull (partially sagged rear roof), 6 wheels, 2-man turret + 25 mm Bushmaster + left TOW box!
  const drop = 0.12;
  const yRoof = 1.96 - drop;
  b.extrudeX(0, 3.06, [
    [3.04, 1.12 - drop], [2.50, 0.44 - drop], [-2.80, 0.44 - drop], [-3.08, 0.62 - drop],
    [-3.08, yRoof - 0.18], [-1.90, yRoof - 0.28], [-0.40, yRoof - 0.08], [1.40, yRoof], [3.00, 1.22 - drop],
  ], C.ALUM, C.ASH_D, C.CHAR);
  // Bolted side armor plates (one hanging off) + twin rear stowage boxes + dropped rear ramp
  b.box(-1.58, 1.24 - drop, -0.65, 0.07, 0.64, 3.8, C.US_OD, true);
  b.rotBox(1.62, 1.46 - drop, -0.85, 0.07, 0.62, 2.6, 0, 0.06, -0.18, C.RUST_D, false);
  for (const s of [-1, 1]) {
    b.box(s * 1.28, 1.06 - drop, -3.22, 0.48, 0.80, 0.34, C.SOOT, true);
  }
  b.rotBox(0, 0.52, -3.55, 1.92, 0.10, 1.25, 0.62, 0, 0, C.CHAR, false);
  // 6 road wheels on burnt tracks
  const wheels = [1.95, 1.24, 0.53, -0.43, -1.14, -1.85];
  for (const s of [-1, 1]) {
    addTankTrack(b, s, 1.32, 0.50, 2.62, -2.60, wheels, 0.305, { hTop: 1.12 - drop, skipWheel: s === -1 ? 4 : -1 });
  }
  // 2-man Bradley turret turned slightly + drooping 25 mm cannon + unmistakable TOW pod on left!
  b.withXform(0, yRoof - 0.08, 0.05, 0.04, -0.38, 0.05, () => {
    const b0 = symRing([[0.45, 1.15], [0.95, 0.85], [1.05, -0.80], [0.80, -1.20]], 0.0);
    const t0 = symRing([[0.38, 0.72], [0.74, 0.55], [0.84, -0.75], [0.66, -1.12]], 0.62);
    b.loftY([b0, t0], C.CHAR, C.ASH, true, false);
    // 25 mm Bushmaster cannon drooping
    b.box(0, 0.18, 1.08, 0.46, 0.32, 0.46, C.SOOT, true);
    b.segCyl([0, 0.36, 1.25], [0, 0.06, 3.25], 0.07, 0.04, 4, C.STEEL, false, true);
    // Iconic twin TOW missile box on left side of turret (x = -1.16)
    b.rotBox(-1.14, 0.44, -0.05, 0.36, 0.42, 1.52, 0.18, 0, 0.12, C.US_OD, false);
    // Open hatch
    b.rotBox(0.40, 0.82, -0.58, 0.42, 0.05, 0.42, -1.15, 0.1, 0, C.RUST, false);
  });
}

function buildLightTank(b, isNM116) {
  // M41 DK-1 Walker Bulldog (5.92 m, deep rear turret bin, 76 mm) vs NM-116 Chaffee (5.32 m, compact sloped nose, 90 mm)
  const drop = 0.12;
  const zF = isNM116 ? 2.70 : 2.98;
  const zB = isNM116 ? -2.60 : -2.92;
  const yDeck = (isNM116 ? 1.46 : 1.42) - drop;
  const hullW = isNM116 ? 1.96 : 2.08;
  b.extrudeX(0, hullW, [
    [zF, 0.90 - drop], [zF - 0.62, 0.45 - drop], [zB + 0.22, 0.45 - drop], [zB, 0.68 - drop],
    [zB, yDeck - 0.10], [-0.75, yDeck], [isNM116 ? 1.45 : 1.85, yDeck], [zF, 0.92 - drop],
  ], C.SOOT, C.CHAR, C.RUST_D);

  const wheels = isNM116 ? [1.62, 0.81, 0.0, -0.81, -1.62] : [1.85, 0.95, 0.05, -0.85, -1.75];
  const xTrk = isNM116 ? 1.21 : 1.32;
  for (const s of [-1, 1]) {
    addTankTrack(b, s, xTrk, isNM116 ? 0.42 : 0.52, isNM116 ? 2.30 : 2.55, isNM116 ? -2.35 : -2.60, wheels, 0.33, {
      hTop: (isNM116 ? 1.14 : 1.16) - drop,
      skipWheel: s === 1 ? 3 : -1,
    });
    b.box(s * xTrk, (isNM116 ? 1.16 : 1.18) - drop, -0.05, isNM116 ? 0.48 : 0.60, 0.05, isNM116 ? 4.8 : 5.4, s < 0 ? C.NO_GRN : C.CHAR, true);
    b.box(s * (xTrk + 0.02), (isNM116 ? 1.21 : 1.23) - drop, -0.85, 0.44, 0.24, 1.8, C.RUST_D, true);
  }

  // Turret
  const yaw = isNM116 ? 0.48 : -0.45;
  b.withXform(0, yDeck - 0.02, isNM116 ? 0.15 : 0.20, 0.02, yaw, 0, () => {
    const b0 = isNM116
      ? symRing([[0.40, 1.02], [0.82, 0.70], [0.98, -0.35], [0.80, -1.10], [0.52, -1.42]], 0.0)
      : symRing([[0.42, 1.20], [0.82, 0.85], [0.98, -0.60], [0.78, -1.50], [0.55, -2.00]], 0.0);
    const t0 = isNM116
      ? symRing([[0.32, 0.66], [0.60, 0.42], [0.74, -0.40], [0.62, -1.05], [0.42, -1.36]], 0.66)
      : symRing([[0.34, 0.80], [0.62, 0.50], [0.74, -0.60], [0.62, -1.40], [0.48, -1.92]], 0.72);
    b.loftY([b0, t0], C.CHAR, C.ASH_D, true, false);
    b.box(0, 0.16, isNM116 ? 1.04 : 1.20, 0.64, 0.42, 0.36, C.SOOT, true);
    // Gun: NM-116 slim 90 mm with muzzle brake; M41 76 mm with bore evacuator + brake
    if (isNM116) {
      addGun(b, 0, 0.37, 1.18, 2.68, -0.14, 0.10, 0.06, 0.86, 0.30, 0.10, C.STEEL, C.RUST_D);
      b.box(0, 0.18, -1.55, 1.08, 0.36, 0.46, C.NO_GRN, true);
    } else {
      addGun(b, 0, 0.40, 1.35, 3.35, -0.13, 0.10, 0.055, 0.58, 0.42, 0.105, C.STEEL, C.RUST_D);
      b.box(0, 0.20, -2.00, 1.04, 0.40, 0.50, C.NO_GRN, true);
    }
    b.cylY(isNM116 ? -0.38 : 0.36, isNM116 ? 0.66 : 0.72, -0.35, 0.34, 0.28, 0.20, 5, C.SOOT, true, false);
    b.rotBox(isNM116 ? -0.42 : 0.40, isNM116 ? 1.02 : 1.08, -0.60, 0.40, 0.05, 0.40, -1.15, 0.15, 0, C.RUST, false);
  });
}

function buildBMPorBMD(b, isBMD) {
  // BMP-1 (6.54 m steel "flat iron") vs BMD-1 (5.45 m aluminum alloy, partly melted/sagged!)
  const sc = isBMD ? 0.84 : 1.0;
  const drop = 0.12;
  const yRoof = (isBMD ? 1.34 : 1.52) - drop;
  const sag = isBMD ? 0.22 : 0.0;
  // Flat-iron hull profile
  b.extrudeX(0, 2.64 * sc, [
    [3.30 * sc, 0.96 - drop], [2.60 * sc, 0.40 - drop], [-3.00 * sc, 0.40 - drop], [-3.22 * sc, 0.62 - drop],
    [-3.22 * sc, yRoof - sag * 0.6], [-1.60 * sc, yRoof - sag], [0.95 * sc, yRoof], [3.26 * sc, 1.04 - drop],
  ], isBMD ? C.ALUM : C.SOOT, isBMD ? C.ASH : C.CHAR, C.RUST_D);

  // Rear doors (one blown ajar on BMP; sagged rear on BMD)
  b.box(0.45 * sc, 0.72 - drop, -3.32 * sc, 0.84 * sc, 0.64, 0.14, C.SU_GRN, true);
  b.rotBox(-0.62 * sc, 1.04 - drop, -3.52 * sc, 0.84 * sc, 0.64, 0.14, 0, 0.72, 0, C.RUST_D, false);

  // Road wheels (6 on BMP, 5 on BMD)
  const wheels = isBMD
    ? [1.65, 0.82, 0.0, -0.82, -1.65]
    : [2.00, 1.20, 0.40, -0.40, -1.20, -2.00];
  for (const s of [-1, 1]) {
    addTankTrack(b, s, 1.27 * sc, 0.32 * sc, 2.72 * sc, -2.72 * sc, wheels, 0.30 * sc, {
      hTop: 1.04 * sc - drop * 0.8,
      skipWheel: s === 1 ? 2 : -1,
    });
    b.box(s * 1.38 * sc, 0.88 - drop, 0, 0.06, 0.18, 5.7 * sc, s < 0 ? C.SU_GRN : C.BLACK, true);
  }

  // Flat conical 1-man turret + short 73 mm gun drooping + Sagger rail
  b.withXform(0, yRoof - sag * 0.45 - 0.02, -0.10 * sc, isBMD ? 0.10 : 0.02, isBMD ? -0.45 : 0.38, isBMD ? -0.12 : 0, () => {
    b.cylY(0, 0, 0, 0.84 * sc, 0.48 * sc, 0.44 * sc, 7, C.CHAR, true, false);
    b.segCyl([0, 0.24 * sc, 0.55 * sc], [0, 0.02, 2.05 * sc], 0.11 * sc, 0.07 * sc, 4, C.STEEL, false, true);
    b.box(0, 0.40 * sc, 0.72 * sc, 0.12, 0.08, 0.75 * sc, C.RUST, true); // Sagger rail
    b.rotBox(-0.15, 0.62 * sc, -0.35 * sc, 0.42 * sc, 0.05, 0.42 * sc, -1.15, 0, 0, C.RUST_D, false);
  });
}

// Helper: burnt/flat wheeled tire (low-poly 6-sided tire on rim, sitting low on y = 0)
function addBurntWheel(b, x, z, r, w, missing = false) {
  const capP = x >= 0, capN = x < 0;
  if (missing) {
    // Bare axle hub + rusty rim stub
    b.cylX(x, r * 0.42, z, r * 0.42, w * 0.75, 5, C.RUST_D, capP, capN);
    return;
  }
  const rx = r * 0.82; // deflated/burnt tire sits lower
  b.cylX(x, rx, z, rx, w, 6, C.BLACK, capP, capN);
}

function buildBTR(b) {
  // BTR-60PB: 7.34 m 8-wheeled boat hull, twin rear exhausts, forward conical turret (z = +1.20)
  const drop = 0.36; // down on its rims
  const ring = (z, y0, w0, w1, y1, wt) => [
    [w0, y0 - drop, z], [w1, 1.24 - drop, z], [wt, y1 - drop, z],
    [-wt, y1 - drop, z], [-w1, 1.24 - drop, z], [-w0, y0 - drop, z],
  ];
  // Build boat hull with extrudeX? No, boat hull tapers in X at nose & tail! Let's build with 2 lofts or simple quads:
  // Actually loft along Z is super clean with direct quads between 4 Z-stations!
  const stations = [
    [-3.62, 0.92, 0.62, 1.12, 1.76, 0.86],
    [-1.40, 0.50, 0.80, 1.38, 1.98, 1.06],
    [1.90, 0.50, 0.80, 1.38, 1.98, 1.04],
    [3.70, 0.98, 0.60, 1.00, 1.26, 0.90],
  ].map((s) => ring(...s));
  for (let k = 0; k < stations.length - 1; k++) {
    const a = stations[k], c = stations[k + 1];
    for (let i = 0; i < 6; i++) {
      const j = (i + 1) % 6;
      const hex = i === 2 ? C.ASH_D : (i === 1 || i === 3) ? (k === 1 ? C.SU_GRN : C.CHAR) : C.SOOT;
      b.quad(a[i], a[j], c[j], c[i], hex);
    }
  }
  // Cap nose (+z) and tail (-z)
  const tail = stations[0], nose = stations[stations.length - 1];
  for (let i = 1; i < 5; i++) {
    b.tri(nose[0], nose[i], nose[i + 1], C.RUST_D);
    b.tri(tail[0], tail[i + 1], tail[i], C.SOOT);
  }
  // 8 big wheels (1 burnt down to bare rim for wreck realism)
  const wz = [2.30, 0.95, -0.95, -2.30];
  for (const s of [-1, 1]) {
    for (let i = 0; i < wz.length; i++) {
      addBurntWheel(b, s * 1.18, wz[i], 0.55, 0.34, s === 1 && i === 1);
    }
    // Iconic twin fat rear flank exhausts
    b.segCyl([s * 1.34, 1.60 - drop, -2.0], [s * 1.34, 1.60 - drop, -3.25], 0.13, 0.13, 4, C.RUST, true, true);
  }
  // Forward conical BPU-1 turret + drooping 14.5 mm KPVT + open troop roof hatch
  b.withXform(0, 1.96 - drop, 1.20, 0.03, 0.42, 0, () => {
    b.cylY(0, 0, 0, 0.50, 0.28, 0.38, 6, C.CHAR, true, false);
    b.segCyl([0, 0.21, 0.45], [0, 0.02, 1.80], 0.05, 0.035, 4, C.STEEL, false, true);
  });
  b.rotBox(0.45, 2.16 - drop, -0.55, 0.58, 0.05, 0.65, -1.1, 0.1, 0, C.RUST, false);
}

function buildBRDM(b) {
  // BRDM-2: 5.50 m 4-wheeled scout car, forward crew box, sloping rear engine deck, central conical turret
  const drop = 0.34; // down on its rims
  const ring = (z, y0, w0, w1, ym, y1, wt) => [
    [w0, y0 - drop, z], [w1, ym - drop, z], [wt, y1 - drop, z],
    [-wt, y1 - drop, z], [-w1, ym - drop, z], [-w0, y0 - drop, z],
  ];
  const stations = [
    [-2.76, 0.90, 0.50, 0.86, 1.20, 1.50, 0.70],
    [-0.60, 0.46, 0.66, 1.12, 1.24, 1.70, 0.84],
    [-0.45, 0.46, 0.66, 1.13, 1.30, 1.98, 0.80],
    [1.10, 0.46, 0.66, 1.13, 1.30, 1.98, 0.76],
    [1.75, 0.50, 0.64, 1.08, 1.24, 1.50, 0.80],
    [2.72, 0.92, 0.50, 0.82, 1.12, 1.24, 0.72],
  ].map((s) => ring(...s));
  for (let k = 0; k < stations.length - 1; k++) {
    const a = stations[k], c = stations[k + 1];
    for (let i = 0; i < 6; i++) {
      const j = (i + 1) % 6;
      const hex = i === 2 ? C.ASH_D : (i === 1 || i === 3) ? (k === 2 ? C.SU_GRN : C.CHAR) : C.SOOT;
      b.quad(a[i], a[j], c[j], c[i], hex);
    }
  }
  const tail = stations[0], nose = stations[stations.length - 1];
  for (let i = 1; i < 5; i++) {
    b.tri(nose[0], nose[i], nose[i + 1], C.RUST_D);
    b.tri(tail[0], tail[i + 1], tail[i], C.SOOT);
  }
  // 4 big corner wheels (front-left burnt to rim)
  for (const s of [-1, 1]) {
    addBurntWheel(b, s * 0.98, 1.55, 0.56, 0.34, s === -1);
    addBurntWheel(b, s * 0.98, -1.55, 0.56, 0.34, false);
  }
  // Central conical turret + drooping 14.5 mm gun + open front hatch
  b.withXform(0, 1.96 - drop, 0.10, 0.03, -0.52, 0, () => {
    b.cylY(0, 0, 0, 0.48, 0.28, 0.38, 6, C.CHAR, true, false);
    b.segCyl([0, 0.21, 0.42], [0, 0.02, 1.75], 0.05, 0.035, 4, C.STEEL, false, true);
  });
  b.rotBox(0.38, 2.12 - drop, 0.90, 0.44, 0.05, 0.44, -1.1, 0, 0, C.RUST, false);
}

function buildMTLB(b) {
  // MT-LB: 6.30 m very low flat Soviet tracked carrier, 6 small wheels, sloped front cab + tiny offset MG turret
  const drop = 0.12;
  const yRoof = 1.68 - drop;
  b.extrudeX(0, 2.68, [
    [3.18, 0.96 - drop], [2.55, 0.42 - drop], [-2.95, 0.42 - drop], [-3.10, 0.62 - drop],
    [-3.10, yRoof], [2.00, yRoof], [3.16, 1.04 - drop],
  ], C.SOOT, C.ASH_D, C.CHAR);
  // Remaining Soviet green side band + twin front windshield visors + rear door ajar
  b.box(-1.35, 1.12 - drop, -0.60, 0.05, 0.46, 3.6, C.SU_GRN, true);
  for (const s of [-1, 1]) {
    b.rotBox(s * 0.52, 1.52 - drop, 2.42, 0.52, 0.22, 0.05, -0.70, 0, 0, C.BLACK, true);
  }
  b.rotBox(0.55, 1.16 - drop, -3.32, 0.82, 0.82, 0.08, 0, -0.65, 0, C.RUST_D, false);
  // 6 road wheels on low tracks
  const wheels = [2.05, 1.24, 0.43, -0.38, -1.19, -2.00];
  for (const s of [-1, 1]) {
    addTankTrack(b, s, 1.20, 0.40, 2.85, -2.75, wheels, 0.335, { hTop: 0.98 - drop, skipWheel: s === -1 ? 1 : -1 });
  }
  // Tiny front right-offset MG turret + open rear roof hatch
  b.withXform(0.45, yRoof - 0.02, 1.25, 0.02, 0.45, 0, () => {
    b.cylY(0, 0, 0, 0.44, 0.24, 0.38, 6, C.CHAR, true, false);
    b.segCyl([0, 0.20, 0.38], [0, 0.06, 1.15], 0.035, 0.025, 4, C.STEEL, false, true);
  });
  b.rotBox(-0.48, yRoof + 0.22, -1.55, 0.62, 0.05, 0.62, -1.15, 0.1, 0, C.RUST, false);
}

function buildZSU(b) {
  // ZSU-23-4 Shilka: 6.27 m wide flat tracked hull, wide low box turret, 4 thin 23 mm barrels drooping + round radar dish tilted on back!
  const drop = 0.12;
  const yDeck = 1.40 - drop;
  b.extrudeX(0, 2.26, [
    [3.15, 0.85 - drop], [2.50, 0.42 - drop], [-2.85, 0.42 - drop], [-3.12, 0.66 - drop],
    [-3.12, yDeck], [1.50, yDeck], [3.10, 0.98 - drop],
  ], C.SOOT, C.CHAR, C.RUST_D);
  const wheels = [2.00, 1.20, 0.42, -0.38, -1.16, -1.95];
  for (const s of [-1, 1]) {
    addTankTrack(b, s, 1.30, 0.36, 2.65, -2.72, wheels, 0.33, { hTop: 1.04 - drop, skipWheel: s === 1 ? 4 : -1 });
    b.box(s * 1.32, 1.04 - drop, 0, 0.42, 0.05, 5.9, s < 0 ? C.SU_GRN : C.CHAR, true);
  }
  // Wide flat Shilka turret
  b.withXform(0, yDeck - 0.02, 0.05, 0.02, 0.32, 0, () => {
    const b0 = symRing([[0.90, 1.35], [1.38, 1.08], [1.42, -1.35], [1.20, -1.75]], 0.0);
    const t0 = symRing([[0.85, 1.00], [1.20, 0.90], [1.26, -1.30], [1.10, -1.65]], 0.68);
    b.loftY([b0, t0], C.CHAR, C.ASH_D, true, false);
    // Remaining Soviet green side cheek
    b.box(1.36, 0.14, -0.2, 0.08, 0.36, 1.8, C.SU_GRN, true);
    // 4 thin 23 mm barrels drooping forward in quad cluster!
    b.box(0, 0.18, 1.15, 0.84, 0.48, 0.48, C.SOOT, true);
    for (const by of [0.28, 0.52]) {
      for (const bx of [-0.22, 0.22]) {
        b.segCyl([bx, by, 1.35], [bx, by - 0.26, 3.05], 0.045, 0.032, 4, C.STEEL, false, true);
      }
    }
    // Iconic round radar dish on rear mast, bent/tilted sideways
    b.rotBox(0, 0.92, -1.20, 0.32, 0.52, 0.34, -0.22, 0, 0.28, C.RUST_D, true);
    b.withXform(0.16, 1.42, -1.06, -0.35, 0.25, 0.35, () => {
      b.segCyl([0, 0, -0.06], [0, 0, 0.08], 0.14, 0.48, 6, C.ASH, true, true);
    });
  });
}

function build2S1(b) {
  // 2S1 Gvozdika: 6.87 m long low flat hull on 7 small wheels, BIG sloped turret set WELL BACK (z = -0.75), 122 mm howitzer with brake!
  const drop = 0.12;
  const yDeck = 1.43 - drop;
  b.extrudeX(0, 2.76, [
    [3.42, 0.96 - drop], [2.75, 0.42 - drop], [-3.20, 0.42 - drop], [-3.42, 0.62 - drop],
    [-3.42, yDeck], [2.45, yDeck], [3.42, 1.04 - drop],
  ], C.SOOT, C.CHAR, C.RUST_D);
  b.box(0, yDeck, 1.75, 1.0, 0.04, 0.9, C.BLACK, true); // front engine grille
  const wheels = [2.25, 1.50, 0.75, 0.0, -0.75, -1.50, -2.25];
  for (const s of [-1, 1]) {
    addTankTrack(b, s, 1.22, 0.36, 3.00, -3.00, wheels, 0.32, { hTop: 1.00 - drop, skipWheel: s === -1 ? 5 : -1 });
  }
  // Big sloped rear-mounted turret + 122 mm howitzer with evacuator & muzzle brake
  b.withXform(0, yDeck - 0.02, -0.75, 0.02, -0.28, 0, () => {
    const b0 = symRing([[0.55, 1.35], [1.12, 1.00], [1.28, -0.90], [1.00, -1.60]], 0.0);
    const t0 = symRing([[0.45, 0.55], [0.82, 0.40], [0.98, -0.85], [0.80, -1.42]], 0.92);
    b.loftY([b0, t0], C.CHAR, C.ASH_D, true, false);
    b.box(-1.14, 0.16, -0.1, 0.08, 0.46, 1.6, C.SU_GRN, true);
    b.box(0, 0.24, 1.05, 0.56, 0.48, 0.42, C.SOOT, true);
    // 122 mm howitzer barrel + bore evacuator + muzzle brake
    addGun(b, 0, 0.48, 1.20, 3.10, -0.10, 0.13, 0.09, 0.50, 0.50, 0.145, C.STEEL, C.RUST_D);
    b.segCyl([0, 0.19, 3.96], [0, 0.16, 4.30], 0.15, 0.15, 4, C.CHAR, true, true); // muzzle brake
    // Open rear roof hatch
    b.rotBox(0.45, 1.12, -0.82, 0.46, 0.05, 0.46, -1.15, 0, 0, C.RUST, false);
  });
}

// ============================================================
// PART 3: SOFT VEHICLES (220 max) & LOOSE SCRAP
// ============================================================

function buildTruckUS(b) {
  // M35 "deuce and a half" (6.45 m x 2.36 m): 3 axles (6 wheels), burned-away canvas leaving bare connected hoop bow, slumped cab, dropped tailgate
  const drop = 0.32; // down on its rims
  b.box(0, 0.72 - drop, -0.18, 1.05, 0.18, 6.25, C.SOOT, true);
  b.box(0, 0.72 - drop, 3.06, 2.08, 0.24, 0.14, C.CHAR, true);
  const wz = [2.20, -1.35, -2.50];
  for (const s of [-1, 1]) {
    for (let i = 0; i < wz.length; i++) {
      const miss = s === 1 && i === 0;
      const r = miss ? 0.30 : 0.42;
      const w = i === 0 ? 0.24 : 0.42;
      b.cylX(s * 0.98, r, wz[i], r, w, 6, miss ? C.RUST_D : C.BLACK, s > 0, s < 0);
    }
  }
  b.rotBox(0, 1.32 - drop, 2.25, 1.18, 0.62, 1.42, -0.06, 0, 0.04, C.US_OD, true);
  for (const s of [-1, 1]) {
    b.box(s * 0.92, 1.04 - drop, 2.15, 0.50, 0.14, 1.25, C.RUST_D, true);
  }
  b.box(0, 0.92 - drop, 1.12, 1.98, 0.68, 0.96, C.CHAR, true);
  b.rotBox(0, 1.76 - drop, 1.48, 1.88, 0.46, 0.06, -0.22, 0, 0.05, C.RUST, false);
  b.box(0, 1.08 - drop, -1.45, 2.34, 0.14, 3.72, C.SOOT, true);
  b.box(1.14, 1.22 - drop, -1.45, 0.07, 0.42, 3.68, C.US_OD, true);
  b.box(-1.14, 1.22 - drop, -1.45, 0.07, 0.42, 3.68, C.RUST_D, true);
  b.rotBox(0, 0.88 - drop, -3.48, 2.26, 0.42, 0.07, 1.15, 0, 0, C.RUST, false);
  // Connected bare cargo bow hoop (left post + right post + bent top bar)
  b.box(1.12, 1.60 - drop, -1.35, 0.07, 0.82, 0.07, C.BLACK, true);
  b.box(-1.12, 1.60 - drop, -1.35, 0.07, 0.72, 0.07, C.BLACK, true);
  b.rotBox(0, 2.36 - drop, -1.35, 2.30, 0.07, 0.07, 0, 0, 0.05, C.BLACK, true);
}

function buildTruckSU(b) {
  // Ural-375 (7.00 m x 2.40 m): longer rounded nose, metal cab, 3 axles with tall single tires, burnt bed + spare tire + connected hoop bow
  const drop = 0.32; // down on its rims
  b.box(0, 0.80 - drop, -0.22, 1.05, 0.20, 6.60, C.SOOT, true);
  b.box(0, 0.82 - drop, 3.36, 2.18, 0.24, 0.15, C.CHAR, true);
  const wz = [2.45, -1.05, -2.40];
  for (const s of [-1, 1]) {
    for (let i = 0; i < wz.length; i++) {
      const miss = s === -1 && i === 2;
      const r = miss ? 0.34 : 0.48;
      b.cylX(s * 1.00, r, wz[i], r, 0.34, 6, miss ? C.RUST_D : C.BLACK, s > 0, s < 0);
    }
  }
  b.extrudeX(0, 1.24, [
    [3.22, 1.00 - drop], [1.62, 1.00 - drop], [1.62, 1.72 - drop], [3.20, 1.56 - drop],
  ], C.SU_GRN, C.RUST_D, C.CHAR);
  for (const s of [-1, 1]) {
    b.box(s * 0.90, 1.14 - drop, 2.38, 0.54, 0.16, 1.45, C.RUST_D, true);
  }
  b.extrudeX(0, 2.04, [
    [1.64, 1.02 - drop], [0.60, 1.02 - drop], [0.62, 2.24 - drop], [1.40, 2.20 - drop], [1.64, 1.68 - drop],
  ], C.CHAR, C.ASH_D, C.SOOT);
  b.box(0, 1.18 - drop, -1.70, 2.38, 0.14, 3.74, C.SOOT, true);
  b.box(1.16, 1.32 - drop, -1.70, 0.07, 0.50, 3.70, C.SU_GRN, true);
  b.rotBox(-1.26, 1.44 - drop, -1.70, 0.07, 0.50, 3.60, 0, 0, 0.38, C.RUST_D, false);
  b.box(0, 1.32 - drop, -3.55, 2.32, 0.50, 0.07, C.CHAR, true);
  // Connected bare cargo bow hoop
  b.box(1.14, 1.78 - drop, -1.95, 0.07, 0.72, 0.07, C.BLACK, true);
  b.box(-1.14, 1.78 - drop, -1.95, 0.07, 0.62, 0.07, C.BLACK, true);
  b.rotBox(0, 2.44 - drop, -1.95, 2.34, 0.07, 0.07, 0, 0, -0.05, C.BLACK, true);
}

function buildBv206(b) {
  // Bv 206 articulated tracked carrier (6.70 m x 1.88 m): two burned/sagged fiberglass cars canted at the steering link!
  const drop = 0.24;
  b.withXform(0, 0.07, 1.80, 0.02, 0.14, -0.05, () => {
    for (const s of [-1, 1]) {
      b.extrudeX(s * 0.62, 0.56, [
        [1.15, 0.0], [-1.15, 0.0], [-1.35, 0.44], [-1.00, 0.62], [1.00, 0.64], [1.32, 0.48],
      ], C.BLACK, C.SOOT, C.RUST_D);
    }
    b.extrudeX(0, 1.82, [
      [1.48, 0.82 - drop], [-1.48, 0.82 - drop], [-1.48, 2.10 - drop],
      [-0.35, 1.86 - drop], [0.55, 2.08 - drop], [0.95, 1.44 - drop], [1.46, 1.32 - drop],
    ], C.ASH, C.ALUM, C.CHAR);
    b.box(-0.92, 0.86 - drop, -0.35, 0.06, 0.55, 1.8, C.NO_GRN, true);
  });
  b.segCyl([0, 0.66 - drop, 0.45], [-0.10, 0.66 - drop, -0.45], 0.13, 0.13, 4, C.RUST, true, true);
  b.withXform(-0.18, 0.09, -1.80, -0.02, -0.22, 0.07, () => {
    for (const s of [-1, 1]) {
      b.extrudeX(s * 0.62, 0.56, [
        [1.18, 0.0], [-1.18, 0.0], [-1.38, 0.44], [-1.02, 0.60], [1.02, 0.62], [1.35, 0.46],
      ], C.BLACK, C.SOOT, C.RUST_D);
    }
    b.extrudeX(0, 1.82, [
      [1.52, 0.82 - drop], [-1.52, 0.82 - drop], [-1.52, 2.05 - drop],
      [-0.55, 1.62 - drop], [0.55, 1.72 - drop], [1.52, 2.12 - drop],
    ], C.CHAR, C.ASH_D, C.SOOT);
    b.box(0.92, 0.86 - drop, 0.1, 0.06, 0.52, 2.1, C.NO_GRN, true);
  });
}

function buildUAZ(b) {
  // UAZ-452A ambulance wreck (4.36 m x 1.94 m, facing +z): burnt out, tires burnt away onto bare rims,
  // windows gone, side and rear double doors hanging open, sagged charred roof (<= 220 tris).
  const drop = 0.20; // tyres burnt off, sitting down on bare steel rims
  // Chassis spine and front bumper
  b.box(0, 0.36 - drop * 0.5, 0.0, 0.90, 0.14, 4.10, C.SOOT, true);
  b.box(0, 0.44 - drop, 2.12, 1.84, 0.14, 0.12, C.CHAR, true);
  // 4 bare burnt steel wheel rims (no rubber tyres; wheelbase 2.30 m: +1.20 and -1.10)
  for (const s of [-1, 1]) {
    for (const wz of [1.20, -1.10]) {
      b.cylX(s * 0.74, 0.23, wz, 0.23, 0.18, 5, C.RUST_D, s > 0, s < 0);
    }
  }
  // Blackened burnt-out interior deck
  b.box(0, 0.54 - drop, -0.02, 1.72, 0.28, 3.88, C.HOLE, true);
  // Lower van body walls (left side intact/scorched, right side split for open side door, flat front nose)
  b.box(-0.91, 0.54 - drop, 0.0, 0.10, 0.68, 4.06, C.CHAR, true);
  b.box(0.91, 0.54 - drop, -0.96, 0.10, 0.68, 2.12, C.SU_GRN, true);
  b.box(0.91, 0.54 - drop, 1.34, 0.10, 0.68, 1.38, C.RUST_D, true);
  b.box(0, 0.54 - drop, 2.04, 1.88, 0.70, 0.12, C.CHAR, true);
  // Open-window corner pillars (front A-pillars + rear D-pillars: windows completely gone!)
  for (const s of [-1, 1]) {
    b.box(s * 0.86, 1.22 - drop, 1.92, 0.09, 0.66, 0.10, C.SOOT, true);
    b.box(s * 0.86, 1.22 - drop, -1.96, 0.10, 0.68, 0.12, C.SOOT, true);
  }
  // Sagged, heat-warped roof panel
  b.rotBox(0, 1.90 - drop, -0.02, 1.84, 0.14, 3.96, 0.03, 0, -0.04, C.ASH_D, false);
  // Right-side entry door hanging ajar outward
  b.rotBox(1.16, 1.12 - drop, 0.34, 0.08, 1.10, 0.80, 0.05, 0.82, -0.14, C.RUST, false);
  // Double rear doors hanging open at uneven angles
  b.rotBox(-0.88, 1.14 - drop, -2.38, 0.82, 1.16, 0.08, -0.04, 1.12, 0.06, C.SU_GRN, false);
  b.rotBox(0.84, 1.10 - drop, -2.42, 0.82, 1.16, 0.08, 0.08, -1.28, -0.08, C.CHAR, false);
}

function buildTurretLoose(b) {
  // Blown-off Soviet tank turret lying upside down on ground at y = 0 (<= 120 tris)
  const h = 0.80;
  b.withXform(0, h + 0.08, 0, Math.PI, 0.25, 0.04, () => {
    const n = 7;
    const ring = (y, k) => {
      const pts = [];
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        const sx = Math.cos(a), sz = -Math.sin(a);
        pts.push([sx * 1.32 * k, y, sz * (sz >= 0 ? 1.48 : 1.24) * k]);
      }
      return pts;
    };
    b.loftY([ring(0.0, 0.92), ring(h * 0.45, 1.0), ring(h, 0.48)], [C.SOOT, C.RUST_D], C.ASH_D, true, true);
    b.cylY(0.46, h * 0.84, -0.22, 0.36, 0.32, 0.17, 5, C.CHAR, true, false);
    addGun(b, 0, h * 0.42, 1.35, 4.45, 0.07, 0.13, 0.075, 0.48, 0.55, 0.15, C.STEEL, C.RUST_D);
  });
}

function buildTrackStrip(b) {
  // Broken, curled tank track strip lying on y = 0 (<= 60 tris)
  const segs = [
    [0.0, 0.04, -1.65, 0.0, 0.12, 0.0, 0.92, C.BLACK],
    [0.14, 0.04, -0.78, 0.0, -0.18, 0.0, 0.92, C.RUST_D],
    [0.04, 0.04, 0.10, 0.0, 0.28, 0.0, 0.92, C.BLACK],
    [0.34, 0.04, 0.94, 0.0, 0.48, 0.0, 0.92, C.SOOT],
    [0.78, 0.09, 1.68, -0.14, 0.55, 0.0, 0.82, C.RUST_D],
  ];
  for (const [x, y, z, rx, ry, rz, l, hex] of segs) {
    b.rotBox(x, y, z, 0.58, 0.08, l, rx, ry, rz, hex, true);
  }
}

function buildRoadWheels(b) {
  // Cluster of 3 burnt tank road wheels lying flat / leaning on y = 0 (<= 60 tris)
  b.cylY(-0.42, 0.0, -0.20, 0.38, 0.38, 0.22, 6, C.BLACK, true, false);
  b.cylY(0.46, 0.0, 0.28, 0.38, 0.38, 0.22, 6, C.RUST_D, true, false);
  b.withXform(0.08, 0.36, -0.12, 0.32, 0.65, 0.22, () => {
    b.cylX(0, 0, 0, 0.36, 0.22, 6, C.CHAR, true, true);
  });
}

function buildHullPlate(b) {
  // Blasted-off, bent armor hull/skirt plate lying on y = 0 (<= 30 tris)
  b.rotBox(-0.35, 0.09, 0.0, 1.15, 0.07, 1.45, 0.04, 0.18, 0.06, C.RUST_D, false);
  b.rotBox(0.58, 0.22, 0.12, 0.92, 0.07, 1.38, -0.06, 0.22, 0.32, C.US_OD, false);
}

function buildScorchDebris(b) {
  // Scattered pile of burnt metal chunks, bent beam & crushed drum resting at y = 0 (<= 80 tris)
  b.rotBox(0.0, 0.03, 0.0, 2.2, 0.06, 1.9, 0, 0.3, 0, C.BLACK, true);
  b.rotBox(-0.45, 0.23, 0.25, 0.85, 0.28, 0.65, 0.12, 0.5, -0.15, C.CHAR, true);
  b.rotBox(0.55, 0.21, -0.30, 0.72, 0.24, 0.55, -0.1, -0.4, 0.18, C.RUST_D, true);
  b.rotBox(0.15, 0.28, 0.38, 1.45, 0.10, 0.14, 0.15, 0.75, 0.12, C.STEEL, true);
  b.cylX(-0.55, 0.20, -0.45, 0.20, 0.68, 5, C.RUST, true, true);
  b.rotBox(0.65, 0.12, 0.55, 0.48, 0.16, 0.42, 0.05, 0.9, 0, C.ASH_D, true);
}

// ============================================================
// PART 4: FAR LOD VERSIONS (<= 40 tris each, matching outline & colors)
// ============================================================

// Far hull: sloped nose, dark sides (14 tris). Far turret: tapered block (12 tris). Gun without end caps (6 tris).
function farHull(b, w, h, l, noseY, noseL, top = C.CHAR, side = C.SOOT) {
  b.extrudeX(0, w, [[l / 2 - 0.35, 0.0], [-l / 2, 0.0], [-l / 2, h], [l / 2 - noseL, h], [l / 2, noseY]], side, top, C.BLACK);
}
function farTurret(b, w, h, l, z, k, side, top = C.ASH_D) {
  const ring = (y, q) => [[w / 2 * q, y, z + l / 2 * q], [w / 2 * q, y, z - l / 2 * q], [-w / 2 * q, y, z - l / 2 * q], [-w / 2 * q, y, z + l / 2 * q]];
  b.loftY([ring(0, 1), ring(h, k)], side, top, true, false);
}
const farGun = (b, y, z, len, droop, hex = C.STEEL) => b.segCyl([0, y, z], [0, y - droop, z + len], 0.13, 0.08, 3, hex, false, false);

function farSovietTank(b, variant, mode) {
  const isT55 = variant === 't55', isT80 = variant === 't80';
  const l = isT55 ? 6.30 : isT80 ? 6.95 : 6.75, w = isT55 ? 3.25 : 3.45, h = isT55 ? 1.16 : 1.22;
  const tW = isT55 ? 2.30 : isT80 ? 2.80 : 2.60, tL = isT55 ? 2.40 : 2.75, tH = isT55 ? 0.84 : 0.80;
  farHull(b, w, h, l, 0.74, 1.5);
  if (mode === 'a') {
    b.quad([-0.8, h + 0.02, 0.95], [0.8, h + 0.02, 0.95], [0.8, h + 0.02, -0.65], [-0.8, h + 0.02, -0.65], C.HOLE);
    b.withXform(3.30, tH, -0.25, Math.PI, -0.75, 0, () => {      // upside down: the wide side is on top
      const ring = (y, q) => [[tW / 2 * q, y, tL / 2 * q], [tW / 2 * q, y, -tL / 2 * q], [-tW / 2 * q, y, -tL / 2 * q], [-tW / 2 * q, y, tL / 2 * q]];
      b.loftY([ring(0, 1), ring(tH, 0.6)], C.SOOT, C.CHAR, false, true);
      farGun(b, tH * 0.42, tL * 0.45, 4.6, -0.36);
    });
  } else {
    const yaw = isT55 ? -0.32 : variant === 't64' ? 0.28 : isT80 ? -0.22 : 0.35;
    b.withXform(0, h, 0.18, 0, yaw, 0, () => {
      farTurret(b, tW, tH, tL, 0, 0.6, isT80 ? C.RUST_D : C.SU_GRN);
      farGun(b, tH * 0.45, tL * 0.45, 4.5, 0.55);
    });
  }
}

function farWesternTank(b, variant, mode) {
  const s = {
    m1:   { w: 3.60, h: 1.32, l: 7.75, tw: 3.10, th: 0.88, tl: 4.95, tz: -0.35, k: 0.86, gl: 4.0, yawA: 0.72, yawB: -0.18, trkX: 2.35 },
    m60:  { w: 3.55, h: 1.46, l: 6.64, tw: 2.50, th: 1.02, tl: 4.30, tz: -0.30, k: 0.80, gl: 3.7, yawA: -0.82, yawB: 0.20, trkX: -2.35 },
    leo1: { w: 3.35, h: 1.34, l: 6.95, tw: 2.30, th: 0.76, tl: 3.45, tz: -0.35, k: 0.76, gl: 4.3, yawA: 0.65, yawB: -0.24, trkX: 2.25 },
    cent: { w: 3.38, h: 1.46, l: 7.15, tw: 2.80, th: 0.90, tl: 3.30, tz: -0.10, k: 0.80, gl: 4.6, yawA: -0.78, yawB: 0.22, trkX: -2.25 },
  }[variant];
  farHull(b, s.w, s.h, s.l, 0.80, 1.6);
  b.withXform(0, s.h, 0.2, 0, mode === 'a' ? s.yawA : s.yawB, 0, () => {
    farTurret(b, s.tw, s.th, s.tl, s.tz, s.k, C.CHAR);
    farGun(b, s.th * 0.46, s.tz + s.tl * 0.45, s.gl, mode === 'a' ? 0.55 : 0.25);
    if (variant === 'm60') b.cylY(0.5, s.th, -0.25, 0.52, 0.40, 0.56, 3, C.CHAR, false, false);      // the tall cupola
  });
  if (mode === 'b') {      // thrown track, flat on the ground
    const x = s.trkX, d = x > 0 ? 0.6 : -0.6, q = [[x - 0.3, 0.05, 2.5], [x + 0.3, 0.05, 2.5], [x + 0.3 + d, 0.05, -1.0], [x - 0.3 + d, 0.05, -1.0]];
    b.quad(q[0], q[1], q[2], q[3], C.BLACK);
  }
}

function farM113(b, variant) {
  // Melted aluminum M113 (14 tris), and the dropped ramp (10 tris) where the limit allows
  farHull(b, 2.66, 1.52, 4.78, 0.92, 0.9, C.ASH, C.SOOT);
  if (variant !== 'itv' && variant !== 'm106') b.rotBox(0, 0.44, -2.90, 1.85, 0.10, 1.15, 0.55, 0, 0, C.RUST_D, true);
  if (variant === 'm113') {
    b.box(0, 1.56, 0.15, 0.82, 0.46, 0.82, C.US_OD, true); // 30 tris
  } else if (variant === 'itv') {
    b.box(0, 1.56, 0.0, 0.95, 0.55, 0.80, C.SOOT, true);
    b.rotBox(0.15, 2.38, 0.05, 1.56, 0.48, 1.25, 0.25, 0.3, 0.22, C.CHAR, true); // 40 tris
  } else if (variant === 'm106') {
    b.box(0, 1.56, -1.25, 1.95, 0.42, 1.55, C.RUST, true);
    b.segCyl([0, 1.55, -1.40], [0.12, 2.75, -0.55], 0.10, 0.08, 3, C.STEEL, false, true); // 37 tris
  } else if (variant === 'm163') {
    b.box(0, 1.56, -0.40, 1.48, 0.56, 1.35, C.CHAR, true);
    b.segCyl([0, 2.02, 0.10], [0, 1.72, 1.75], 0.11, 0.10, 3, C.STEEL, false, true);
    b.box(0.80, 2.12, -0.10, 0.55, 0.55, 0.20, C.ASH, true); // 40? 20+10+7+10 = 47! Omit ramp -> 37 tris!
  } else if (variant === 'm577') {
    b.box(0, 1.56, -0.95, 2.58, 0.68, 2.85, C.ASH, true); // 30 tris
  }
}

function farM163(b) {
  // 14 + 10 + 6 + 10 = 40 tris
  farHull(b, 2.76, 1.52, 4.78, 0.92, 0.9, C.ASH, C.SOOT);
  b.box(0, 1.56, -0.40, 1.48, 0.56, 1.35, C.CHAR, true);
  b.segCyl([0, 2.02, 0.10], [0, 1.72, 1.75], 0.11, 0.10, 3, C.STEEL, false, false);
  b.box(0.68, 1.92, -0.10, 0.52, 0.58, 0.22, C.ASH, true);
}

function farBradley(b) {
  // 10 + 10 + 9 + 10 = 39 tris
  b.box(0, 0.0, 0.0, 3.12, 1.76, 6.12, C.ALUM, true);
  b.withXform(0, 1.76, 0.05, 0, -0.38, 0, () => {
    b.box(0, 0.0, 0.0, 1.95, 0.64, 2.25, C.CHAR, true);
    b.segCyl([0, 0.34, 1.05], [0, 0.06, 3.15], 0.08, 0.05, 3, C.STEEL, false, true);
    b.box(-1.12, 0.22, -0.05, 0.38, 0.44, 1.50, C.US_OD, true);
  });
}

function farLightTank(b, isNM116) {
  // 10 + 10 + 9 + 10 = 39 tris
  const w = isNM116 ? 2.88 : 3.16, l = isNM116 ? 5.30 : 5.90, h = 1.32;
  b.box(0, 0.0, 0.0, w, h, l, C.SOOT, true);
  b.withXform(0, h, 0.18, 0, isNM116 ? 0.48 : -0.45, 0, () => {
    b.box(0, 0.0, -0.25, 1.75, 0.70, isNM116 ? 2.40 : 3.05, C.CHAR, true);
    b.segCyl([0, 0.38, 1.05], [0, 0.02, 1.05 + (isNM116 ? 2.65 : 3.30)], 0.10, 0.06, 3, C.STEEL, false, true);
    b.box(0, 0.20, isNM116 ? -1.55 : -1.98, 1.05, 0.38, 0.48, C.NO_GRN, true);
  });
}

function farBMPorBMD(b, isBMD) {
  // 16 + 10 + 9 = 35 tris
  const sc = isBMD ? 0.84 : 1.0;
  b.extrudeX(0, 2.70 * sc, [
    [3.25 * sc, 0.0], [-3.20 * sc, 0.0], [-3.20 * sc, 1.28 * sc], [0.95 * sc, 1.38 * sc], [3.25 * sc, 0.86 * sc],
  ], isBMD ? C.ALUM : C.SOOT, isBMD ? C.ASH : C.CHAR, C.RUST_D);
  b.withXform(0, 1.30 * sc, -0.10 * sc, 0, isBMD ? -0.45 : 0.38, 0, () => {
    b.box(0, 0.0, 0.0, 1.45 * sc, 0.44 * sc, 1.45 * sc, C.CHAR, true);
    b.segCyl([0, 0.22 * sc, 0.55 * sc], [0, 0.02, 2.00 * sc], 0.10 * sc, 0.06 * sc, 3, C.STEEL, false, true);
  });
}

function farBTR(b) {
  // 16 + 10 + 9 = 35 tris
  b.extrudeX(0, 2.68, [
    [3.68, 0.0], [-3.60, 0.0], [-3.60, 1.62], [1.90, 1.80], [3.68, 1.08],
  ], C.SOOT, C.ASH_D, C.SU_GRN);
  b.withXform(0, 1.78, 1.20, 0, 0.42, 0, () => {
    b.box(0, 0.0, 0.0, 0.90, 0.38, 0.90, C.CHAR, true);
    b.segCyl([0, 0.20, 0.42], [0, 0.02, 1.75], 0.05, 0.035, 3, C.STEEL, false, true);
  });
}

function farBRDM(b) {
  // 16 + 10 + 9 = 35 tris
  b.extrudeX(0, 2.22, [
    [2.70, 0.0], [-2.74, 0.0], [-2.74, 1.38], [1.10, 1.80], [2.70, 1.08],
  ], C.SOOT, C.ASH_D, C.SU_GRN);
  b.withXform(0, 1.80, 0.10, 0, -0.52, 0, () => {
    b.box(0, 0.0, 0.0, 0.88, 0.38, 0.88, C.CHAR, true);
    b.segCyl([0, 0.20, 0.40], [0, 0.02, 1.70], 0.05, 0.035, 3, C.STEEL, false, true);
  });
}

function farMTLB(b) {
  // 16 + 10 + 10 = 36 tris
  b.extrudeX(0, 2.72, [
    [3.16, 0.0], [-3.10, 0.0], [-3.10, 1.56], [2.00, 1.56], [3.16, 0.92],
  ], C.SOOT, C.ASH_D, C.SU_GRN);
  b.box(0.45, 1.56, 1.25, 0.78, 0.36, 0.78, C.CHAR, true);
  b.rotBox(0.55, 1.04, -3.30, 0.82, 0.80, 0.10, 0, -0.65, 0, C.RUST_D, true);
}

function farZSU(b) {
  // 10 + 10 + 9 + 10 = 39 tris
  b.box(0, 0.0, 0.0, 2.96, 1.28, 6.24, C.SOOT, true);
  b.withXform(0, 1.28, 0.05, 0, 0.32, 0, () => {
    b.box(0, 0.0, -0.20, 2.72, 0.68, 3.05, C.CHAR, true);
    b.segCyl([0, 0.38, 1.30], [0, 0.12, 3.05], 0.16, 0.12, 3, C.STEEL, false, true);
    b.rotBox(0.10, 0.96, -1.10, 0.92, 0.88, 0.24, -0.25, 0.20, 0.25, C.ASH, true);
  });
}

function far2S1(b) {
  // 10 + 10 + 7 = 27 tris
  b.box(0, 0.0, 0.0, 2.78, 1.31, 6.84, C.SOOT, true);
  b.withXform(0, 1.31, -0.75, 0, -0.28, 0, () => {
    b.box(0, 0.0, -0.10, 2.35, 0.92, 2.85, C.CHAR, true);
    b.segCyl([0, 0.48, 1.20], [0, 0.16, 4.30], 0.13, 0.10, 3, C.STEEL, false, true);
  });
}

function farTruckUS(b) {
  // 10 + 10 + 10 + 10 = 40 tris
  b.box(0, 0.0, -1.45, 2.34, 1.48, 3.72, C.SOOT, true);
  b.box(0, 0.0, 1.12, 1.98, 1.65, 0.96, C.CHAR, true);
  b.box(0, 0.0, 2.32, 1.85, 1.42, 1.48, C.US_OD, true);
  b.rotBox(0, 0.72, -3.48, 2.26, 0.42, 0.10, 1.15, 0, 0, C.RUST, true);
}

function farTruckSU(b) {
  // 10 + 10 + 10 = 30 tris
  b.box(0, 0.0, -1.70, 2.38, 1.66, 3.74, C.SOOT, true);
  b.box(0, 0.0, 1.12, 2.04, 2.08, 1.04, C.CHAR, true);
  b.box(0, 0.0, 2.48, 1.92, 1.56, 1.62, C.SU_GRN, true);
}

function farBv206(b) {
  // 10 + 10 + 12 = 32 tris
  b.rotBox(0, 1.07, 1.80, 1.84, 1.96, 2.96, 0.02, 0.14, -0.05, C.ASH, true);
  b.segCyl([0, 0.58, 0.45], [-0.10, 0.58, -0.45], 0.14, 0.14, 3, C.RUST, true, true);
  b.rotBox(-0.18, 1.06, -1.80, 1.84, 1.92, 3.04, -0.02, -0.22, 0.07, C.CHAR, true);
}

function farUAZ(b) {
  // 10 + 10 + 10 = 30 tris
  b.box(0, 0.0, 0.0, 1.88, 1.04, 4.12, C.CHAR, true);
  b.rotBox(0, 1.38, -0.02, 1.76, 0.72, 3.92, 0.03, 0, -0.04, C.ASH_D, true);
  b.rotBox(-0.82, 0.92, -2.30, 0.80, 1.12, 0.10, 0, 1.10, 0, C.SU_GRN, true);
}

const BUILDERS = {
  // Part 1: Tanks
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
  // Part 2: Light armor
  m113: (b) => buildM113(b),
  bradley: (b) => buildBradley(b),
  itv: (b) => buildITV(b),
  m106: (b) => buildM106(b),
  m163: (b) => buildM163(b),
  m577: (b) => buildM577(b),
  m41: (b) => buildLightTank(b, false),
  nm116: (b) => buildLightTank(b, true),
  bmp: (b) => buildBMPorBMD(b, false),
  btr: (b) => buildBTR(b),
  brdm: (b) => buildBRDM(b),
  mtlb: (b) => buildMTLB(b),
  bmd: (b) => buildBMPorBMD(b, true),
  zsu: (b) => buildZSU(b),
  s2s1: (b) => build2S1(b),
  // Part 3: Soft vehicles & loose scrap
  truck_us_wreck: (b) => buildTruckUS(b),
  truck_su_wreck: (b) => buildTruckSU(b),
  bv206_wreck: (b) => buildBv206(b),
  uaz: (b) => buildUAZ(b),
  turret_loose: (b) => buildTurretLoose(b),
  track_strip: (b) => buildTrackStrip(b),
  road_wheels: (b) => buildRoadWheels(b),
  hull_plate: (b) => buildHullPlate(b),
  scorch_debris: (b) => buildScorchDebris(b),
  turret_ring: (b) => addTurretHole(b, 0, 0.0, 1.02),
  // Part 4: Far LOD versions (<= 40 tris each)
  t72_a_far: (b) => farSovietTank(b, 't72', 'a'),
  t72_b_far: (b) => farSovietTank(b, 't72', 'b'),
  t64_a_far: (b) => farSovietTank(b, 't64', 'a'),
  t64_b_far: (b) => farSovietTank(b, 't64', 'b'),
  t80_a_far: (b) => farSovietTank(b, 't80', 'a'),
  t80_b_far: (b) => farSovietTank(b, 't80', 'b'),
  t55_a_far: (b) => farSovietTank(b, 't55', 'a'),
  t55_b_far: (b) => farSovietTank(b, 't55', 'b'),
  m1_a_far: (b) => farWesternTank(b, 'm1', 'a'),
  m1_b_far: (b) => farWesternTank(b, 'm1', 'b'),
  m60_a_far: (b) => farWesternTank(b, 'm60', 'a'),
  m60_b_far: (b) => farWesternTank(b, 'm60', 'b'),
  leo1_a_far: (b) => farWesternTank(b, 'leo1', 'a'),
  leo1_b_far: (b) => farWesternTank(b, 'leo1', 'b'),
  cent_a_far: (b) => farWesternTank(b, 'cent', 'a'),
  cent_b_far: (b) => farWesternTank(b, 'cent', 'b'),
  m113_far: (b) => farM113(b, 'm113'),
  bradley_far: (b) => farBradley(b),
  itv_far: (b) => farM113(b, 'itv'),
  m106_far: (b) => farM113(b, 'm106'),
  m163_far: (b) => farM163(b),
  m577_far: (b) => farM113(b, 'm577'),
  m41_far: (b) => farLightTank(b, false),
  nm116_far: (b) => farLightTank(b, true),
  bmp_far: (b) => farBMPorBMD(b, false),
  btr_far: (b) => farBTR(b),
  brdm_far: (b) => farBRDM(b),
  mtlb_far: (b) => farMTLB(b),
  bmd_far: (b) => farBMPorBMD(b, true),
  zsu_far: (b) => farZSU(b),
  s2s1_far: (b) => far2S1(b),
  truck_us_wreck_far: (b) => farTruckUS(b),
  truck_su_wreck_far: (b) => farTruckSU(b),
  bv206_wreck_far: (b) => farBv206(b),
  uaz_far: (b) => farUAZ(b),
};

export function buildWreckGeo(THREE, name) {
  const fn = BUILDERS[name];
  if (!fn) throw new Error(`Unknown wreck: ${name}`);
  const b = makeBuilder(THREE);
  fn(b);
  return b.finish();
}
