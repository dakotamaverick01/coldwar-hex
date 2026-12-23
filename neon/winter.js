/* Winter war (Autumn Forge, Hof Gap, January 1985 — REFORGER 85 "Central Guardian").
   Contract: handoff/NEON_WINTER_BRIEF.md. Preview in neon/winter.html.
   Metres, y up, ground at y = 0, front facing +z, outward-wound BufferGeometries (no uv). */

// Part 1: Snow paint GLSL (at most 2 calls to lt_noise(vec2), no loops, no textures, no dFdx).
// wp is in map units (1 unit = 12.5 m), amount in [0, 1].
export const SNOW_GLSL = /* glsl */`vec3 snowCoat(vec3 c, vec3 n, vec3 wp, float amount) {
  float amt = clamp(amount, 0.0, 1.0);
  if (amt <= 0.001) return c;
  // Two low-frequency world-space noise calls (smooth at 800 m, no shimmer)
  float nDrift = lt_noise(wp.xz * 0.55 + vec2(wp.y * 0.25, -wp.y * 0.15));
  float nGrain = lt_noise(wp.xz * 2.10 + vec2(3.7, 8.2) + wp.y * 0.40);
  float up = max(n.y, 0.0);
  // Snow lies on upward surfaces, thins out on slopes steeper than 45 degrees (cos 45 = 0.707)
  float slopeMask = smoothstep(0.48, 0.82, up + (nDrift - 0.5) * 0.14);
  // Walls stay bare except for a faint wind-blown dusting on ledges
  float ledgeDust = smoothstep(0.20, 0.56, up) * 0.20 * amt * nGrain;
  // Wind-blown patchy transition: 0.3 = light dusting with grass/tiles showing, 1.0 = closed cover
  float patchCov = smoothstep(1.05 - amt * 1.35, 1.35 - amt * 1.15, nDrift * 0.65 + nGrain * 0.35 + up * 0.45);
  float cover = clamp(max(slopeMask * patchCov * smoothstep(0.0, 0.85, amt), ledgeDust), 0.0, 1.0);
  cover = mix(cover, slopeMask, smoothstep(0.75, 1.0, amt) * 0.85);
  // Fresh snow ~0.80 linear, slightly cool-blue in hollows and wind-shaded dips
  float hollow = clamp(1.0 - nDrift * 0.85 - max(0.0, n.y - 0.85) * 1.4, 0.0, 1.0);
  vec3 snowCol = mix(vec3(0.80, 0.815, 0.835), vec3(0.70, 0.755, 0.835), hollow * 0.55);
  snowCol *= 0.96 + 0.06 * nGrain;
  return mix(c, snowCol, cover);
}`;

// Part 2: Worn vehicle winter whitewash GLSL (at most 2 calls to lt_noise(vec2), no loops).
// lp is in metres in the vehicle's own local space; side 0 = US, side 1 = Soviet.
// UNSURE: exact GSFG Soviet winter whitewash coverage in Jan 1985 combat — peacetime exercises
// rarely applied full lime wash; modeled as broad brushed bands over 4BO green per Soviet field manuals,
// while US REFORGER 85 vehicles used white chalk/MERDC winter patches over part of the pattern.
export const WHITEWASH_GLSL = /* glsl */`vec3 whitewash(vec3 c, vec3 lp, vec3 n, float side, float seed) {
  float isSU = step(0.5, side);
  // Keep tracks, wheels, running gear (low y), dark tires/rubber, and undersides unpainted
  float lum = dot(c, vec3(0.299, 0.587, 0.114));
  float bodyMask = smoothstep(0.58, 1.05, lp.y) * smoothstep(-0.25, 0.15, n.y) * smoothstep(0.035, 0.075, lum);
  if (bodyMask <= 0.001) return c;
  vec2 sOff = vec2(seed * 7.31, seed * 13.17);
  // Two noise calls: broad pattern (bands/patches) + brush wear / edge rub-through
  vec2 pPat = mix(lp.xz * 0.48 + vec2(lp.y * 0.35), vec2(lp.z * 0.28 + lp.y * 0.42, lp.x * 0.22 - lp.y * 0.30), isSU);
  float nPat = lt_noise(pPat + sOff);
  float nBrush = lt_noise(vec2(lp.z * 2.4 + lp.x * 1.9, lp.y * 1.6) + sOff * 1.7);
  // US (side 0): white replaces part of the camouflage pattern (~45-55% coverage)
  // SU (side 1): broad brushed diagonal/horizontal chalk bands (~65-75% coverage)
  float covUS = smoothstep(0.42, 0.58, nPat) * (0.62 + 0.38 * nBrush);
  float covSU = smoothstep(0.26, 0.54, nPat * 0.72 + nBrush * 0.38) * (0.70 + 0.30 * nBrush);
  float cov = mix(covUS, covSU, isSU);
  // Rubbed-through edges where crew boots/brush scrape off chalk (steep horizontal edges & lower hull)
  float edgeWear = smoothstep(0.70, 0.96, abs(n.x) * abs(n.z) * 2.4 + (1.0 - smoothstep(0.85, 1.45, lp.y)) * 0.55);
  cov *= (1.0 - edgeWear * 0.55) * bodyMask;
  // Chalky worn lime/whitewash (muted ~0.72 linear, slightly warm-grey dirty tone)
  vec3 washCol = mix(vec3(0.68, 0.69, 0.67), vec3(0.76, 0.77, 0.76), nBrush);
  return mix(c, washCol, clamp(cov, 0.0, 0.88));
}`;

// ---------------- Shared outward-wound BufferGeometry builder (no uv) ----------------

const WC = {
  SNOW: 0xd4dde5,
  SNOW_SHADE: 0xb5c3d0,
  ICE: 0x9fb5c6,
  ICE_DARK: 0x768fa4,
  SPRUCE_DARK: 0x263326,
  SPRUCE_MID: 0x303f2e,
  BARK: 0x453b31,
  BARK_DARK: 0x332c25,
  BIRCH: 0xc2c0b7,
  BIRCH_MARK: 0x43403a,
  TWIG: 0x4b433a,
  ORANGE: 0xb35d28,
  STEEL: 0x4a4f52,
  STEEL_DARK: 0x2e3235,
  RUBBER: 0x232423,
  WOOD: 0x614f3d,
  WOOD_DARK: 0x47392b,
  GLASS: 0x243038,
  HAY: 0x8e7c52,
  CAR_BODY: 0x5d676f,
  RUST: 0x5b4032,
  PARKA_US: 0xd0d6db,
  PARKA_SU: 0xc8ced3,
  PARKA_SHADOW: 0xacb5be,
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
  function tri(a, b, c, hex) {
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
  function quad(a, b, c, d, hex) { tri(a, b, c, hex); tri(a, c, d, hex); }
  function box(cx, y0, cz, sx, sy, sz, hex, skipBottom = false) {
    const x0 = cx - sx / 2, x1 = cx + sx / 2, y1 = y0 + sy, z0 = cz - sz / 2, z1 = cz + sz / 2;
    quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], hex);
    quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], hex);
    quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], hex);
    quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], hex);
    quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], hex);
    if (!skipBottom) quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], hex);
  }
  function rotBox(cx, cy, cz, sx, sy, sz, rx, ry, rz, hex) {
    const hx = sx / 2, hy = sy / 2, hz = sz / 2;
    const cx0 = Math.cos(rx), sx0 = Math.sin(rx);
    const cy0 = Math.cos(ry), sy0 = Math.sin(ry);
    const cz0 = Math.cos(rz), sz0 = Math.sin(rz);
    const xf = (x, y, z) => {
      const x1 = x * cz0 - y * sz0, y1 = x * sz0 + y * cz0, z1 = z;
      const y2 = y1 * cx0 - z1 * sx0, z2 = y1 * sx0 + z1 * cx0, x2 = x1;
      const x3 = x2 * cy0 + z2 * sy0, z3 = -x2 * sy0 + z2 * cy0, y3 = y2;
      return [cx + x3, cy + y3, cz + z3];
    };
    const p = [
      xf(-hx, -hy, hz), xf(hx, -hy, hz), xf(hx, hy, hz), xf(-hx, hy, hz),
      xf(-hx, -hy, -hz), xf(hx, -hy, -hz), xf(hx, hy, -hz), xf(-hx, hy, -hz),
    ];
    quad(p[0], p[1], p[2], p[3], hex);
    quad(p[5], p[4], p[7], p[6], hex);
    quad(p[1], p[5], p[6], p[2], hex);
    quad(p[4], p[0], p[3], p[7], hex);
    quad(p[3], p[2], p[6], p[7], hex);
    quad(p[4], p[5], p[1], p[0], hex);
  }
  function cylY(cx, y0, cz, r0, r1, h, n, hex, capTop = true, capBot = false, rot = 0) {
    const y1 = y0 + h;
    const step = Math.PI * 2 / n;
    for (let i = 0; i < n; i++) {
      const a0 = i * step + rot, a1 = (i + 1) * step + rot;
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
  function coneY(cx, y0, cz, r, h, n, hex, capBot = false, rot = 0) {
    const apex = [cx, y0 + h, cz];
    const step = Math.PI * 2 / n;
    for (let i = 0; i < n; i++) {
      const a0 = i * step + rot, a1 = (i + 1) * step + rot;
      const p0 = [cx + Math.cos(a0) * r, y0, cz + Math.sin(a0) * r];
      const p1 = [cx + Math.cos(a1) * r, y0, cz + Math.sin(a1) * r];
      tri(p1, p0, apex, hex);
      if (capBot) tri([cx, y0, cz], p0, p1, hex);
    }
  }
  function cylX(cx, cy, cz, r, len, n, hex) {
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
      tri([x1, cy, cz], p10, p11, hex);
      tri([x0, cy, cz], p01, p00, hex);
    }
  }
  // Tapered 3D branch tube from pA to pB (n sides, outward-wound, optional end caps)
  function branch(pA, pB, rA, rB, n, hex, capA = false, capB = false) {
    const dx = pB[0] - pA[0], dy = pB[1] - pA[1], dz = pB[2] - pA[2];
    const len = Math.hypot(dx, dy, dz);
    if (len < 1e-4) return;
    const ux = dx / len, uy = dy / len, uz = dz / len;
    // Orthonormal basis (tx, ty, tz) and (bx, by, bz) perpendicular to u
    let rx = 0, ry = 1, rz = 0;
    if (Math.abs(uy) > 0.9) { rx = 1; ry = 0; rz = 0; }
    let tx = uy * rz - uz * ry, ty = uz * rx - ux * rz, tz = ux * ry - uy * rx;
    const tl = Math.hypot(tx, ty, tz); tx /= tl; ty /= tl; tz /= tl;
    const bx = uy * tz - uz * ty, by = uz * tx - ux * tz, bz = ux * ty - uy * tx;
    const step = Math.PI * 2 / n;
    for (let i = 0; i < n; i++) {
      const a0 = i * step, a1 = (i + 1) * step;
      const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
      const nx0 = tx * c0 + bx * s0, ny0 = ty * c0 + by * s0, nz0 = tz * c0 + bz * s0;
      const nx1 = tx * c1 + bx * s1, ny1 = ty * c1 + by * s1, nz1 = tz * c1 + bz * s1;
      const q00 = [pA[0] + nx0 * rA, pA[1] + ny0 * rA, pA[2] + nz0 * rA];
      const q10 = [pA[0] + nx1 * rA, pA[1] + ny1 * rA, pA[2] + nz1 * rA];
      const q11 = [pB[0] + nx1 * rB, pB[1] + ny1 * rB, pB[2] + nz1 * rB];
      const q01 = [pB[0] + nx0 * rB, pB[1] + ny0 * rB, pB[2] + nz0 * rB];
      quad(q00, q10, q11, q01, hex);
      if (capA && rA > 1e-4) tri(pA, q10, q00, hex);
      if (capB && rB > 1e-4) tri(pB, q01, q11, hex);
    }
  }
  // 3D tapered twig cone from pA (radius rA) to tip pB (n sides, n tris, outward-wound)
  function coneBetween(pA, pB, rA, n, hex) {
    const dx = pB[0] - pA[0], dy = pB[1] - pA[1], dz = pB[2] - pA[2];
    const len = Math.hypot(dx, dy, dz);
    if (len < 1e-4) return;
    const ux = dx / len, uy = dy / len, uz = dz / len;
    let rx = 0, ry = 1, rz = 0;
    if (Math.abs(uy) > 0.9) { rx = 1; ry = 0; rz = 0; }
    let tx = uy * rz - uz * ry, ty = uz * rx - ux * rz, tz = ux * ry - uy * rx;
    const tl = Math.hypot(tx, ty, tz); tx /= tl; ty /= tl; tz /= tl;
    const bx = uy * tz - uz * ty, by = uz * tx - ux * tz, bz = ux * ty - uy * tx;
    const step = Math.PI * 2 / n;
    for (let i = 0; i < n; i++) {
      const a0 = i * step, a1 = (i + 1) * step;
      const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
      const q0 = [pA[0] + (tx * c0 + bx * s0) * rA, pA[1] + (ty * c0 + by * s0) * rA, pA[2] + (tz * c0 + bz * s0) * rA];
      const q1 = [pA[0] + (tx * c1 + bx * s1) * rA, pA[1] + (ty * c1 + by * s1) * rA, pA[2] + (tz * c1 + bz * s1) * rA];
      tri(q0, q1, pB, hex);
    }
  }
  function finish() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    return g;
  }
  return { tri, quad, box, rotBox, cylY, coneY, cylX, branch, coneBetween, finish };
}

// Deterministic pseudo-random helper for organic tree variation
function tHash(n) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

// ---------------- Part 3: Winter trees (near <= 420 spruce / <= 380 bare, _far <= 40 tris) ----------------

function buildSnowSpruce(b, cfg, far) {
  const { H, baseR, startFrac, tiers, leanX, leanZ, asym, snowBias, seed } = cfg;

  if (far) {
    // <= 40 tris: 3-sided trunk (6) + 3 unequal tilted dark-green ragged cones (15)
    // + 3 offset partial snow caps (12) + leader tip (3) = 36 tris <= 40
    const topX = leanX * H * 0.65, topZ = leanZ * H * 0.65;
    b.branch([0, 0, 0], [topX, H * 0.72, topZ], baseR * 0.13, baseR * 0.04, 3, WC.BARK_DARK);
    const tierFracs = [startFrac, startFrac + (0.76 - startFrac) * 0.44, startFrac + (0.76 - startFrac) * 0.84];
    for (let i = 0; i < 3; i++) {
      const f = i / 3;
      const y0 = H * tierFracs[i];
      const cx = leanX * y0 + (tHash(seed + i * 7.1) - 0.5) * baseR * 0.14;
      const cz = leanZ * y0 + (tHash(seed + i * 11.3) - 0.5) * baseR * 0.14;
      const r = baseR * (1.0 - f * 0.58) * (0.9 + 0.18 * tHash(seed + i * 3.7));
      const ch = H * (0.36 - f * 0.07);
      const rot = seed + i * 1.15;
      const apex = [cx + leanX * ch * 0.5, y0 + ch, cz + leanZ * ch * 0.5];
      // 5-sided irregular dark-green bough cone (5 tris)
      const nG = 5;
      const pts = [];
      for (let k = 0; k < nG; k++) {
        const a = rot + (k / nG) * Math.PI * 2;
        const rk = r * (0.76 + 0.36 * tHash(seed + i * 19 + k * 5.3)) * (1 + asym * Math.cos(a - seed));
        const dy = (tHash(seed + i * 23 + k * 3.1) - 0.5) * ch * 0.24;
        pts.push([cx + Math.cos(a) * rk, y0 + dy, cz + Math.sin(a) * rk]);
      }
      for (let k = 0; k < nG; k++) {
        b.tri(pts[(k + 1) % nG], pts[k], apex, k % 2 ? WC.SPRUCE_DARK : WC.SPRUCE_MID);
      }
      // Partial offset snow cap seated snugly on the upper-windward slope of the cone (4 tris)
      const sApex = [apex[0] + snowBias * 0.08, apex[1] + ch * 0.04, apex[2] + 0.04];
      const sPts = [];
      for (let k = 0; k < 4; k++) {
        const a = rot + 0.3 + (k / 4) * Math.PI * 2;
        const frac = 0.44 + 0.22 * tHash(seed + i * 31 + k * 7.7);
        const rk = r * frac;
        const dy = ch * (1.0 - frac) + ch * 0.04;
        sPts.push([cx + snowBias * r * 0.08 + Math.cos(a) * rk, y0 + dy, cz + Math.sin(a) * rk]);
      }
      for (let k = 0; k < 4; k++) {
        b.tri(sPts[(k + 1) % 4], sPts[k], sApex, k % 2 ? WC.SNOW : WC.SNOW_SHADE);
      }
    }
    // Dark-and-snow spire tip (3 tris)
    const tipBase = [leanX * H * 0.80, H * 0.80, leanZ * H * 0.80];
    b.coneBetween(tipBase, [leanX * H, H, leanZ * H], baseR * 0.22, 3, WC.SPRUCE_DARK);
    return;
  }

  // High-detail snow-laden spruce (<= 420 tris):
  // Dark green ragged uneven boughs with tilted layers and partial snow pillows on top of individual branches
  const trunkTop = [leanX * H * 0.86, H * 0.86, leanZ * H * 0.86];
  b.branch([0, 0, 0], trunkTop, baseR * 0.13, baseR * 0.025, 5, WC.BARK_DARK); // 10 tris

  const span = 0.86 - startFrac;
  for (let i = 0; i < tiers; i++) {
    const f = i / (tiers - 1);
    // Unequal vertical spacing with slight jitter
    const jitter = (tHash(seed + i * 5.7) - 0.5) * (span / tiers) * 0.42;
    const yFrac = Math.min(0.87, Math.max(startFrac, startFrac + f * span + jitter));
    const y0 = H * yFrac;
    const cx = leanX * y0;
    const cz = leanZ * y0;

    // Overall tier radius with organic variation and occasional shorter/broken tier
    const tierScale = (0.82 + 0.34 * tHash(seed + i * 13.3)) * (i === cfg.gapTier ? 0.68 : 1.0);
    const rTier = baseR * Math.pow(1.0 - f * 0.78, 0.92) * tierScale;
    const hTier = H * (0.145 - f * 0.055) * (0.85 + 0.30 * tHash(seed + i * 9.1));

    // Slight layer tilt so tiers are never flat horizontal pancakes
    const tiltX = (tHash(seed + i * 17.1) - 0.5) * 0.28 + leanX * 0.6;
    const tiltZ = (tHash(seed + i * 21.7) - 0.5) * 0.28 + leanZ * 0.6;

    const lobes = i < 4 ? 6 : 5;
    const rot = seed * 2.1 + i * 1.618;
    const rim = [];
    const boughTips = [];

    for (let k = 0; k < lobes; k++) {
      // Ragged protruding bough tip
      const aTip = rot + (k / lobes) * Math.PI * 2 + (tHash(seed + i * 41 + k * 3.1) - 0.5) * 0.26;
      const tipLen = rTier * (0.72 + 0.46 * tHash(seed + i * 29 + k * 7.3)) * (1.0 + asym * Math.cos(aTip - seed));
      const droop = -hTier * (0.18 + 0.34 * tHash(seed + i * 37 + k * 5.9));
      const tx = cx + Math.cos(aTip) * tipLen;
      const tz = cz + Math.sin(aTip) * tipLen;
      const ty = y0 + droop + (tx - cx) * tiltX + (tz - cz) * tiltZ;
      const pTip = [tx, ty, tz];
      rim.push(pTip);
      boughTips.push({ pTip, aTip, tipLen, ty });

      // Deep recessed notch between boughs (ragged edge!)
      const aNotch = aTip + (Math.PI / lobes) * (0.85 + 0.30 * tHash(seed + i * 53 + k * 2.3));
      const notchLen = rTier * (0.34 + 0.20 * tHash(seed + i * 61 + k * 4.7));
      const nx = cx + Math.cos(aNotch) * notchLen;
      const nz = cz + Math.sin(aNotch) * notchLen;
      const ny = y0 + hTier * 0.24 + (nx - cx) * tiltX + (nz - cz) * tiltZ;
      rim.push([nx, ny, nz]);
    }

    const apex = [cx + leanX * hTier * 0.35, y0 + hTier, cz + leanZ * hTier * 0.35];
    const botCenter = [cx, y0 - hTier * 0.14, cz];
    const m = rim.length;
    for (let k = 0; k < m; k++) {
      const p0 = rim[k], p1 = rim[(k + 1) % m];
      const gCol = ((k + i) % 3 === 0) ? WC.SPRUCE_MID : WC.SPRUCE_DARK;
      // Upper ragged dark-green bough surface
      b.tri(p1, p0, apex, gCol);
      // Dark shadowed underside so boughs have real thickness and deep green shows from side/below
      b.tri(botCenter, p0, p1, WC.SPRUCE_DARK);
    }

    // Uneven patchy snow on top of ONLY part of selected boughs (~half of side view stays dark green)
    for (let k = 0; k < lobes; k++) {
      const bt = boughTips[k];
      // Windward bias + randomness: skip ~30-35% of boughs so dark green breaks up the snow
      const snowScore = tHash(seed + i * 73 + k * 11.7) + snowBias * Math.cos(bt.aTip - 0.6) * 0.25;
      if (snowScore < 0.32) continue;

      // Snow sits on the upper-middle part of the bough (0.14..0.82 of its length), leaving tip & underside dark green
      const innerF = 0.14 + 0.10 * tHash(seed + i * 83 + k);
      const outerF = 0.60 + 0.24 * tHash(seed + i * 89 + k);
      const halfW = bt.tipLen * (0.20 + 0.10 * tHash(seed + i * 97 + k));
      const perpX = -Math.sin(bt.aTip), perpZ = Math.cos(bt.aTip);

      const pIn = [
        cx + (bt.pTip[0] - cx) * innerF,
        apex[1] * (1 - innerF) + bt.ty * innerF + hTier * 0.24,
        cz + (bt.pTip[2] - cz) * innerF,
      ];
      const pOut = [
        cx + (bt.pTip[0] - cx) * outerF,
        apex[1] * (1 - outerF) + bt.ty * outerF + hTier * 0.14,
        cz + (bt.pTip[2] - cz) * outerF,
      ];
      const midF = (innerF + outerF) * 0.52;
      const mx = cx + (bt.pTip[0] - cx) * midF;
      const mz = cz + (bt.pTip[2] - cz) * midF;
      const my = apex[1] * (1 - midF) + bt.ty * midF + hTier * 0.22;
      const pL = [mx + perpX * halfW, my - hTier * 0.08, mz + perpZ * halfW];
      const pR = [mx - perpX * halfW, my - hTier * 0.08, mz - perpZ * halfW];
      const pTop = [mx, my + hTier * 0.16, mz];

      // 4-tri rounded snow drift pillow sitting on top of the bough
      const sCol = (k + i) % 3 === 0 ? WC.SNOW_SHADE : WC.SNOW;
      b.tri(pIn, pL, pTop, sCol);
      b.tri(pL, pOut, pTop, sCol);
      b.tri(pOut, pR, pTop, WC.SNOW_SHADE);
      b.tri(pR, pIn, pTop, WC.SNOW_SHADE);
    }
  }

  // Ragged leader crown tip (dark green + small crooked snow cap)
  const tipY = H * 0.86;
  const tipBase = [leanX * tipY, tipY, leanZ * tipY];
  const tipApex = [leanX * H, H, leanZ * H];
  b.coneBetween(tipBase, tipApex, baseR * 0.22, 5, WC.SPRUCE_DARK); // 5 tris
  b.coneBetween([tipBase[0] + snowBias * 0.08, tipY + H * 0.04, tipBase[2]], [tipApex[0] + snowBias * 0.05, H + 0.08, tipApex[2]], baseR * 0.15, 4, WC.SNOW); // 4 tris
}

// Leafless winter deciduous tree (beech, oak, birch, fruit)
// Trunk continues to ~70% height; side limbs leave at staggered heights/angles, split twice,
// fine 3D twigs fill a species-shaped rounded crown with no crow's-feet.
function buildBareDeciduous(b, cfg, far) {
  const { H, rTrunk, spread, barkCol, twigCol, style, seed } = cfg;

  // Compute curved/crooked trunk spine from y = 0 to y = trunkTopFrac * H (~70%)
  const trunkTopFrac = style === 'beech' ? 0.74 : style === 'birch' ? 0.72 : style === 'oak' ? 0.68 : 0.64;
  const crook = style === 'oak' ? spread * 0.12 : style === 'fruit' ? spread * 0.08 : style === 'beech' ? spread * 0.03 : spread * 0.04;
  const spineFracs = [0.0, 0.22, 0.42, 0.58, trunkTopFrac];
  const spine = spineFracs.map((fr, idx) => {
    if (idx === 0) return [0, 0, 0];
    const ox = (tHash(seed + idx * 13.7) - 0.5) * 2 * crook * fr;
    const oz = (tHash(seed + idx * 29.3) - 0.5) * 2 * crook * fr;
    return [ox, H * fr, oz];
  });
  const spinePoint = (fr) => {
    for (let i = 0; i < spineFracs.length - 1; i++) {
      if (fr <= spineFracs[i + 1] || i === spineFracs.length - 2) {
        const t = Math.max(0, Math.min(1, (fr - spineFracs[i]) / (spineFracs[i + 1] - spineFracs[i])));
        return [
          spine[i][0] + (spine[i + 1][0] - spine[i][0]) * t,
          spine[i][1] + (spine[i + 1][1] - spine[i][1]) * t,
          spine[i][2] + (spine[i + 1][2] - spine[i][2]) * t,
        ];
      }
    }
    return spine[spine.length - 1];
  };

  if (far) {
    // <= 40 tris: tapered 3-sided trunk (6 tris) + 11 separate thin 3-sided branch/twig slivers (33 tris) = 39 tris <= 40!
    // Open sky shows between the slivers and the outline matches the near tree.
    b.branch(spine[0], spine[4], rTrunk, rTrunk * 0.28, 3, barkCol); // 6 tris
    const nSlivers = 11;
    const minF = style === 'oak' ? 0.28 : style === 'fruit' ? 0.30 : style === 'beech' ? 0.34 : 0.32;
    for (let i = 0; i < nSlivers; i++) {
      const f = i / (nSlivers - 1);
      const startF = minF + f * (trunkTopFrac - minF);
      const p0 = spinePoint(startF);
      const a = seed + i * 2.39996; // golden angle
      // Species crown envelope
      let rOut, yEnd;
      if (style === 'oak') {
        const env = Math.sin((0.18 + f * 0.78) * Math.PI);
        rOut = spread * (0.55 + 0.50 * env);
        yEnd = Math.min(H, p0[1] + H * (0.18 + 0.14 * (1 - f)));
      } else if (style === 'beech') {
        const env = Math.sin((0.15 + f * 0.80) * Math.PI);
        rOut = spread * (0.35 + 0.62 * env);
        yEnd = Math.min(H, p0[1] + H * (0.24 + 0.14 * (1 - f * 0.5)));
      } else if (style === 'birch') {
        const env = Math.sin((0.15 + f * 0.82) * Math.PI);
        rOut = spread * (0.32 + 0.62 * env);
        yEnd = Math.min(H, p0[1] + H * (0.14 + 0.14 * f) - (i % 2 === 0 ? H * 0.06 : 0));
      } else {
        const env = Math.sin((0.20 + f * 0.75) * Math.PI);
        rOut = spread * (0.45 + 0.55 * env);
        yEnd = Math.min(H, p0[1] + H * (0.22 + 0.14 * (1 - f)));
      }
      const p1 = [p0[0] + Math.cos(a) * rOut, yEnd, p0[2] + Math.sin(a) * rOut];
      const rSliv = Math.max(0.06, rTrunk * (0.36 - f * 0.14));
      b.coneBetween(p0, p1, rSliv, 3, i % 2 ? twigCol : barkCol); // 3 tris each
    }
    return;
  }

  // High-detail bare deciduous tree (<= 380 tris):
  // 1. Multi-segment curved trunk up to ~70% height (4 segments: 5, 5, 4, 4 sides = 36 tris)
  const radii = [rTrunk, rTrunk * 0.78, rTrunk * 0.58, rTrunk * 0.40, rTrunk * 0.24];
  const sides = [5, 5, 4, 4];
  for (let i = 0; i < 4; i++) {
    const segCol = (cfg.birchBands && i === 0) ? WC.BIRCH_MARK : barkCol;
    b.branch(spine[i], spine[i + 1], radii[i], radii[i + 1], sides[i], segCol);
  }
  // Birch dark bark lenticel rings seated flush on white trunk (2 rings * 4 sides = 16 tris)
  if (cfg.birchBands) {
    for (const [bf, rMul] of [[0.28, 0.72], [0.46, 0.55]]) {
      const pA = spinePoint(bf), pB = spinePoint(bf + 0.022);
      b.branch(pA, pB, rTrunk * rMul, rTrunk * (rMul - 0.02), 4, WC.BIRCH_MARK);
    }
  }

  // 2. Staggered side branches leaving trunk at different heights & angles, each splitting twice
  // Plus 2 upper leader forks at the top of the trunk to complete the rounded crown.
  const limbCount = cfg.birchBands ? 8 : 9;
  const minF = style === 'oak' ? 0.26 : style === 'fruit' ? 0.28 : style === 'beech' ? 0.34 : 0.30;

  for (let i = 0; i < limbCount; i++) {
    const isLeader = i >= limbCount - 2;
    const f = isLeader ? 1.0 : i / (limbCount - 3);
    const startF = isLeader ? trunkTopFrac : (minF + f * (trunkTopFrac - minF) * 0.96);
    const p0 = spinePoint(startF);
    const a = seed + i * 2.39996 + (tHash(seed + i * 5.1) - 0.5) * 0.28;

    // Species-specific primary limb reach, rise, and crook
    let reach, rise, crookAmt, droopEnd;
    if (style === 'oak') {
      const env = Math.sin((0.18 + f * 0.74) * Math.PI);
      reach = isLeader ? spread * 0.44 : spread * (0.50 + 0.50 * env);
      rise = isLeader ? H * 0.24 : H * (0.12 + 0.14 * (1 - f * 0.40));
      crookAmt = reach * 0.24;
      droopEnd = 0;
    } else if (style === 'beech') {
      const env = Math.sin((0.15 + f * 0.78) * Math.PI);
      reach = isLeader ? spread * 0.28 : spread * (0.34 + 0.56 * env);
      rise = isLeader ? H * 0.24 : H * (0.18 + 0.15 * (1 - f * 0.45));
      crookAmt = reach * 0.08;
      droopEnd = 0;
    } else if (style === 'birch') {
      const env = Math.sin((0.15 + f * 0.80) * Math.PI);
      reach = isLeader ? spread * 0.34 : spread * (0.30 + 0.58 * env);
      rise = isLeader ? H * 0.26 : H * (0.18 + 0.14 * (1 - f * 0.3));
      crookAmt = reach * 0.06;
      droopEnd = H * 0.11; // hanging twig ends
    } else {
      const env = Math.sin((0.20 + f * 0.74) * Math.PI);
      reach = isLeader ? spread * 0.40 : spread * (0.42 + 0.52 * env);
      rise = isLeader ? H * 0.28 : H * (0.18 + 0.14 * (1 - f * 0.35));
      crookAmt = reach * 0.16;
      droopEnd = 0;
    }

    const rBase = rTrunk * (isLeader ? 0.24 : (0.38 - f * 0.15));
    const rMid = rBase * 0.56;
    const rSub = rBase * 0.32;
    const c = Math.cos(a), s = Math.sin(a);
    const perpC = -s, perpS = c;
    const bendSign = (i % 2 === 0 ? 1 : -1);

    // Primary limb segment: p0 -> p1 (first split point, ~52% of reach)
    const p1 = [
      p0[0] + c * reach * 0.52 + perpC * crookAmt * bendSign,
      Math.min(H * 0.90, p0[1] + rise * 0.55 + (style === 'oak' ? -rise * 0.10 * bendSign : 0)),
      p0[2] + s * reach * 0.52 + perpS * crookAmt * bendSign,
    ];
    b.branch(p0, p1, rBase, rMid, 4, barkCol); // 8 tris

    // First split: main continuation (p1 -> p2A) and lateral sub-branch (p1 -> p2B)
    const aA = a + bendSign * (0.24 + 0.16 * tHash(seed + i * 11.3));
    const aB = a - bendSign * (0.45 + 0.22 * tHash(seed + i * 17.7));
    const outerRise = style === 'oak' ? 0.34 : style === 'beech' ? 0.38 : 0.42;
    const p2A = [
      p1[0] + Math.cos(aA) * reach * 0.42,
      Math.min(H * 0.95, p1[1] + rise * outerRise),
      p1[2] + Math.sin(aA) * reach * 0.42,
    ];
    const p2B = [
      p1[0] + Math.cos(aB) * reach * 0.36,
      Math.min(H * 0.93, p1[1] + rise * (outerRise - 0.06) + (i % 3 === 0 ? rise * 0.10 : -rise * 0.04)),
      p1[2] + Math.sin(aB) * reach * 0.36,
    ];
    b.branch(p1, p2A, rMid, rSub, 3, barkCol); // 6 tris
    b.branch(p1, p2B, rMid * 0.85, rSub * 0.85, 3, barkCol); // 6 tris

    // Second split: staggered natural twigs off p2A and p2B (no crow's-feet)
    const addTwigPair = (pStart, pEnd, dirA, rTw, salt) => {
      const qMid = [
        pStart[0] + (pEnd[0] - pStart[0]) * 0.58,
        pStart[1] + (pEnd[1] - pStart[1]) * 0.58,
        pStart[2] + (pEnd[2] - pStart[2]) * 0.58,
      ];
      const tLen1 = reach * (0.26 + 0.12 * tHash(salt + 1.3));
      const ta1 = dirA + (salt % 2 === 0 ? 0.52 : -0.52);
      const tip1 = [
        qMid[0] + Math.cos(ta1) * tLen1,
        Math.min(H, qMid[1] + (droopEnd > 0 ? -droopEnd * 0.85 : tLen1 * (style === 'oak' ? 0.24 : 0.36))),
        qMid[2] + Math.sin(ta1) * tLen1,
      ];
      b.coneBetween(qMid, tip1, rTw * 0.82, 3, twigCol); // 3 tris

      const tLen2 = reach * (0.28 + 0.14 * tHash(salt + 3.7));
      const ta2 = dirA + (tHash(salt + 5.1) - 0.5) * 0.48;
      const tip2 = [
        pEnd[0] + Math.cos(ta2) * tLen2,
        Math.min(H + 0.15, pEnd[1] + (droopEnd > 0 ? -droopEnd : tLen2 * (style === 'oak' ? 0.16 : 0.24) + tLen2 * 0.18 * tHash(salt + 7.9))),
        pEnd[2] + Math.sin(ta2) * tLen2,
      ];
      b.coneBetween(pEnd, tip2, rTw, 3, twigCol); // 3 tris
    };

    addTwigPair(p1, p2A, aA, Math.max(0.028, rSub), seed + i * 31 + 1);
    addTwigPair(p1, p2B, aB, Math.max(0.024, rSub * 0.88), seed + i * 31 + 17);
  }
}

export function buildWinterTreeGeo(THREE, name) {
  const far = name.endsWith('_far');
  const base = far ? name.slice(0, -4) : name;
  const b = makeBuilder(THREE);
  switch (base) {
    case 'spruce_snow_a':
      buildSnowSpruce(b, { H: 17.5, baseR: 3.8, startFrac: 0.10, tiers: 8, leanX: 0.024, leanZ: 0.012, asym: 0.14, snowBias: 0.8, gapTier: -1, seed: 0.4 }, far);
      break;
    case 'spruce_snow_b':
      buildSnowSpruce(b, { H: 24.5, baseR: 2.5, startFrac: 0.25, tiers: 9, leanX: -0.018, leanZ: 0.022, asym: 0.10, snowBias: -0.5, gapTier: 4, seed: 1.7 }, far);
      break;
    case 'spruce_snow_c':
      buildSnowSpruce(b, { H: 20.5, baseR: 4.3, startFrac: 0.13, tiers: 7, leanX: 0.036, leanZ: -0.028, asym: 0.26, snowBias: 0.3, gapTier: 2, seed: 3.1 }, far);
      break;
    case 'beech_bare':
      buildBareDeciduous(b, { H: 19.0, rTrunk: 0.44, spread: 5.4, barkCol: 0x625f58, twigCol: WC.TWIG, style: 'beech', seed: 0.3 }, far);
      break;
    case 'oak_bare':
      buildBareDeciduous(b, { H: 17.0, rTrunk: 0.56, spread: 7.4, barkCol: WC.BARK_DARK, twigCol: WC.BARK, style: 'oak', seed: 1.1 }, far);
      break;
    case 'birch_bare':
      buildBareDeciduous(b, { H: 14.5, rTrunk: 0.25, spread: 3.2, barkCol: WC.BIRCH, twigCol: WC.TWIG, style: 'birch', birchBands: true, seed: 2.0 }, far);
      break;
    case 'fruit_bare':
      buildBareDeciduous(b, { H: 5.2, rTrunk: 0.17, spread: 2.6, barkCol: WC.BARK, twigCol: WC.TWIG, style: 'fruit', seed: 0.7 }, far);
      break;
    default: throw new Error(`Unknown winter tree: ${name}`);
  }
  return b.finish();
}

// ---------------- Part 4: Winter pieces ----------------

export const WINTER_LIMITS = {
  drift_long: 40,
  drift_corner: 40,
  plough_bank: 40,
  snow_car: 160,
  snow_woodpile: 90,
  icicles: 40,
  ice_edge: 60,
  ice_floe_a: 24,
  ice_floe_b: 24,
  snow_fence: 90,
  snow_pole: 12,
  plough_truck: 600,
  sledge: 50,
  hay_rack_snow: 90,
  warming_barrel: 60,
  snow_hide: 80,
};

// 12 m wind-sculpted snow drift leaning against a wall or fence at z = -0.9 (<= 40 tris)
function buildDriftLong(b) {
  const segs = 4;
  const xPts = [-6.0, -3.0, 0.0, 3.0, 6.0];
  const hPts = [0.18, 0.95, 1.15, 0.82, 0.16];
  const zBack = -0.85, zFront = 1.45;
  for (let i = 0; i < segs; i++) {
    const x0 = xPts[i], x1 = xPts[i + 1];
    const h0 = hPts[i], h1 = hPts[i + 1];
    const zMid0 = zBack + 0.35, zMid1 = zBack + 0.35;
    // Back steep face against wall + crest + front wind-swept slope (3 quads = 6 tris/seg -> 24 tris)
    b.quad([x1, 0, zBack], [x0, 0, zBack], [x0, h0, zMid0], [x1, h1, zMid1], WC.SNOW_SHADE);
    b.quad([x0, h0, zMid0], [x0, 0, zFront], [x1, 0, zFront], [x1, h1, zMid1], WC.SNOW);
  }
  // End caps (2 tris)
  b.tri([xPts[0], 0, zBack], [xPts[0], 0, zFront], [xPts[0], hPts[0], zBack + 0.35], WC.SNOW_SHADE);
  b.tri([xPts[4], 0, zFront], [xPts[4], 0, zBack], [xPts[4], hPts[4], zBack + 0.35], WC.SNOW_SHADE);
}

// Corner snow drift nestled in an L-corner (<= 40 tris)
function buildDriftCorner(b) {
  const apex = [-1.4, 1.15, -1.4];
  const rim = [
    [-2.4, 0, -2.4], [2.2, 0, -2.2], [2.4, 0, -0.4],
    [0.8, 0, 1.6], [-0.8, 0, 2.2], [-2.2, 0, 2.0],
  ];
  for (let i = 0; i < rim.length; i++) {
    const p0 = rim[i], p1 = rim[(i + 1) % rim.length];
    b.tri(p1, p0, apex, i < 2 ? WC.SNOW_SHADE : WC.SNOW);
  }
}

// 12 m snowplough bank along a cleared road edge (steep road-side cut on +z, rounded back on -z)
function buildPloughBank(b) {
  const xPts = [-6.0, -3.0, 0.0, 3.0, 6.0];
  const hPts = [0.65, 0.92, 0.85, 0.98, 0.62];
  for (let i = 0; i < 4; i++) {
    const x0 = xPts[i], x1 = xPts[i + 1], h0 = hPts[i], h1 = hPts[i + 1];
    // Steep ploughed face (+z), rounded top, gentle outer slope (-z)
    b.quad([x0, 0, 0.55], [x1, 0, 0.55], [x1, h1, 0.25], [x0, h0, 0.25], WC.SNOW_SHADE);
    b.quad([x0, h0, 0.25], [x1, h1, 0.25], [x1, h1 * 0.92, -0.35], [x0, h0 * 0.92, -0.35], WC.SNOW);
    b.quad([x1, 0, -1.15], [x0, 0, -1.15], [x0, h0 * 0.92, -0.35], [x1, h1 * 0.92, -0.35], WC.SNOW);
  }
  // End caps (4 tris -> total 28 <= 40)
  b.quad([xPts[0], 0, -1.15], [xPts[0], 0, 0.55], [xPts[0], hPts[0], 0.25], [xPts[0], hPts[0] * 0.92, -0.35], WC.SNOW_SHADE);
  b.quad([xPts[4], 0, 0.55], [xPts[4], 0, -1.15], [xPts[4], hPts[4] * 0.92, -0.35], [xPts[4], hPts[4], 0.25], WC.SNOW_SHADE);
}

// Parked West German car buried under a thick snow blanket (<= 160 tris)
function buildSnowCar(b) {
  // Lower dark body & wheel wells peeking beneath snowdrifts
  b.box(0, 0.24, 0, 1.66, 0.58, 4.25, WC.CAR_BODY, true);
  // 4 partially snow-banked tires (5-sided = 20 tris * 4 = 80 tris -> total ~140 <= 160!)
  for (const s of [-1, 1]) {
    b.cylX(s * 0.80, 0.30, 1.28, 0.30, 0.18, 5, WC.RUBBER);
    b.cylX(s * 0.80, 0.30, -1.24, 0.30, 0.18, 5, WC.RUBBER);
  }
  // Thick snow pillow covering hood, cabin roof & trunk
  b.box(0, 0.82, 0.0, 1.72, 0.24, 4.32, WC.SNOW, true);
  b.box(0, 1.06, -0.18, 1.48, 0.44, 2.05, WC.GLASS, true);
  b.box(0, 1.50, -0.18, 1.56, 0.28, 2.15, WC.SNOW, true);
  // Snow drift banked along lower sills
  b.box(0, 0.0, 0, 1.98, 0.28, 4.48, WC.SNOW_SHADE, true);
}

// Stacked firewood pile under a thick snow cap (<= 90 tris)
function buildSnowWoodpile(b) {
  // Stacked split-log wall (3 tiers + 2 side posts + snow blanket)
  b.box(0, 0, 0, 3.2, 0.48, 0.92, WC.WOOD_DARK, true);
  b.box(0, 0.48, 0, 3.15, 0.48, 0.88, WC.WOOD, true);
  b.box(0, 0.96, 0, 3.05, 0.44, 0.84, WC.WOOD_DARK, true);
  // End retaining stakes
  b.box(-1.66, 0, 0, 0.12, 1.52, 0.12, WC.WOOD_DARK, true);
  b.box(1.66, 0, 0, 0.12, 1.52, 0.12, WC.WOOD_DARK, true);
  // Thick overhanging snow cap on top
  b.box(0, 1.40, 0, 3.35, 0.28, 1.04, WC.SNOW, true);
  b.box(0, 1.68, 0, 2.95, 0.16, 0.78, WC.SNOW_SHADE, true);
}

// 3 m row of hanging icicles for a roof eave (hangs downward from y = 0, <= 40 tris)
function buildIcicles(b) {
  // 10 downward-pointing 3-sided icicle spikes (10 * 3 = 30 tris <= 40!)
  const lens = [0.42, 0.65, 0.34, 0.72, 0.48, 0.58, 0.32, 0.68, 0.44, 0.52];
  for (let i = 0; i < 10; i++) {
    const x = -1.35 + i * 0.30;
    const h = lens[i];
    const r = 0.045 + (i % 3) * 0.012;
    const tip = [x, -h, 0];
    const p0 = [x + r, 0, 0], p1 = [x - r * 0.5, 0, r * 0.86], p2 = [x - r * 0.5, 0, -r * 0.86];
    b.tri(p0, p1, tip, WC.ICE);
    b.tri(p1, p2, tip, WC.ICE_DARK);
    b.tri(p2, p0, tip, WC.SNOW);
  }
}

// 12 m of broken jagged shore ice along a river bank (<= 60 tris)
function buildIceEdge(b) {
  // 5 jagged interlocking flat ice slabs along x (5 * 10 = 50 tris <= 60!)
  const slabs = [
    [-4.6, 0.1, 2.6, 1.8, 0.08],
    [-2.2, -0.25, 2.5, 2.1, -0.12],
    [0.1, 0.15, 2.7, 1.9, 0.06],
    [2.5, -0.2, 2.4, 2.2, -0.09],
    [4.8, 0.12, 2.5, 1.7, 0.11],
  ];
  for (let i = 0; i < slabs.length; i++) {
    const [x, z, sx, sz, ry] = slabs[i];
    b.rotBox(x, 0.08, z, sx, 0.16, sz, 0, ry, 0, i % 2 ? WC.ICE : WC.SNOW);
  }
}

// Floating river ice floe A (<= 24 tris)
function buildIceFloeA(b) {
  // 6-sided irregular flat ice plate (6*2 + 6 = 18 tris <= 24!)
  b.cylY(0, 0.0, 0, 1.65, 1.55, 0.16, 6, WC.ICE, true, false, 0.2);
}

// Floating river ice floe B (<= 24 tris)
function buildIceFloeB(b) {
  // 5-sided snow-dusted ice floe (5*2 + 5 = 15 tris <= 24!)
  b.cylY(0, 0.0, 0, 1.25, 1.15, 0.14, 5, WC.SNOW, true, false, 0.9);
}

// 12 m slatted wooden roadside snow fence (Schneezaun) on 5 posts (<= 90 tris)
function buildSnowFence(b) {
  // 5 vertical wooden posts (5 * 10 = 50 tris) + 3 horizontal slatted rails (3 * 10 = 30 -> 80 tris <= 90!)
  for (let i = 0; i < 5; i++) {
    const px = -5.8 + i * 2.9;
    b.box(px, 0, 0, 0.10, 1.42, 0.10, WC.WOOD_DARK, true);
  }
  for (const ry of [0.32, 0.72, 1.12]) {
    b.box(0, ry, 0.08, 11.8, 0.18, 0.05, WC.WOOD, true);
  }
}

// Roadside winter snow marker pole (Schneestange, <= 12 tris)
function buildSnowPole(b) {
  // Slender 2.2 m orange marker pole (4-sided with top cap = 12 tris exact!)
  b.cylY(0, 0, 0, 0.045, 0.038, 2.2, 4, WC.ORANGE, true, false);
}

// West German orange road-service truck (Winterdienst, Unimog/MB style) with front snow plough & rear grit spreader
function buildPloughTruck(b) {
  // Chassis & 4 heavy truck wheels (8-sided)
  b.box(0, 0.68, -0.1, 1.35, 0.28, 6.0, WC.STEEL_DARK);
  for (const s of [-1, 1]) {
    b.cylX(s * 0.98, 0.50, 1.75, 0.50, 0.34, 8, WC.RUBBER);
    b.cylX(s * 0.98, 0.50, -1.65, 0.50, 0.38, 8, WC.RUBBER);
  }
  // Orange cab (+z) with windshield & roof beacon
  b.box(0, 0.96, 1.78, 2.24, 1.58, 1.95, WC.ORANGE);
  b.box(0, 1.76, 2.78, 1.96, 0.58, 0.08, WC.GLASS, true);
  b.box(0, 1.76, 1.78, 2.28, 0.54, 1.25, WC.GLASS, true);
  b.cylY(0, 2.54, 2.05, 0.14, 0.12, 0.22, 6, WC.ORANGE, true, false);
  // Flatbed dump body & rear salt/grit spreader hopper (-z)
  b.box(0, 0.96, -1.25, 2.32, 0.72, 3.65, WC.ORANGE);
  b.box(0, 1.68, -1.35, 1.85, 0.85, 2.65, WC.STEEL, true); // salt hopper
  b.box(0, 0.58, -3.22, 0.95, 0.55, 0.48, WC.STEEL_DARK, true); // spinner chute
  // Heavy angled front snow plough blade (+z, swept to right)
  b.box(0, 0.62, 3.02, 1.2, 0.42, 0.52, WC.STEEL_DARK, true); // plough mount frame
  b.rotBox(0, 0.56, 3.55, 3.25, 1.05, 0.22, -0.12, 0.26, 0, WC.ORANGE);
  b.rotBox(0, 0.12, 3.62, 3.25, 0.18, 0.24, -0.12, 0.26, 0, WC.STEEL_DARK); // steel scraper edge
}

// Wooden sledge / sled (Handschlitten, <= 50 tris)
function buildSledge(b) {
  // 2 runners + 2 cross struts + slatted wooden seat (5 boxes * 10 = 50 tris exact!)
  b.box(-0.24, 0, 0, 0.06, 0.24, 1.15, WC.WOOD_DARK, true);
  b.box(0.24, 0, 0, 0.06, 0.24, 1.15, WC.WOOD_DARK, true);
  b.box(0, 0.22, 0.34, 0.56, 0.05, 0.07, WC.WOOD_DARK, true);
  b.box(0, 0.22, -0.34, 0.56, 0.05, 0.07, WC.WOOD_DARK, true);
  b.box(0, 0.27, -0.04, 0.52, 0.05, 0.96, WC.WOOD, true);
}

// Franconian forest deer hay rack (Futterraufe) with snow-covered gable roof (<= 90 tris)
function buildHayRackSnow(b) {
  // 4 corner timber legs (40 tris) + V-shaped hay trough (10) + snow-laden gable roof (16) -> 66 <= 90!
  for (const sx of [-0.95, 0.95]) {
    for (const sz of [-0.48, 0.48]) {
      b.box(sx, 0, sz, 0.12, 1.75, 0.12, WC.WOOD_DARK, true);
    }
  }
  b.box(0, 0.72, 0, 1.95, 0.72, 0.85, WC.HAY, true);
  // Gable roof with thick snow cover
  const yE = 1.72, yR = 2.45;
  b.quad([-1.25, yE, 0.82], [1.25, yE, 0.82], [1.25, yR, 0], [-1.25, yR, 0], WC.SNOW);
  b.quad([1.25, yE, -0.82], [-1.25, yE, -0.82], [-1.25, yR, 0], [1.25, yR, 0], WC.SNOW);
  b.tri([1.25, yE, 0.82], [1.25, yE, -0.82], [1.25, yR, 0], WC.WOOD);
  b.tri([-1.25, yE, -0.82], [-1.25, yE, 0.82], [-1.25, yR, 0], WC.WOOD);
  // Base feed tray
  b.box(0, 0.58, 0, 2.05, 0.14, 1.05, WC.WOOD, true);
}

// Steel oil drum warming barrel with rolled rim, hollow charred top and dark fire vent holes near base, no flame (<= 60 tris)
function buildWarmingBarrel(b) {
  const n = 7;
  const rOut = 0.30, rRim = 0.32, rIn = 0.275, h = 0.90, yAsh = 0.60;
  const step = Math.PI * 2 / n;
  const CHAR = 0x171412;
  const ASH = 0x2c2824;
  for (let i = 0; i < n; i++) {
    const a0 = i * step, a1 = (i + 1) * step;
    const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
    // Outer rusted drum wall (14 tris)
    const o00 = [rOut * c0, 0, rOut * s0];
    const o10 = [rOut * c1, 0, rOut * s1];
    const o11 = [rRim * c1, h, rRim * s1];
    const o01 = [rRim * c0, h, rRim * s0];
    b.quad(o10, o00, o01, o11, i % 2 ? WC.RUST : WC.STEEL_DARK);
    // Rolled top rim ring (14 tris)
    const i01 = [rIn * c0, h, rIn * s0];
    const i11 = [rIn * c1, h, rIn * s1];
    b.quad(o01, i01, i11, o11, WC.STEEL_DARK);
    // Inner charred upper drum wall facing inward (14 tris)
    const i00 = [rIn * c0, yAsh, rIn * s0];
    const i10 = [rIn * c1, yAsh, rIn * s1];
    b.quad(i00, i10, i11, i01, CHAR);
    // Dark ash bed inside open top (5 tris fan)
    if (i >= 1 && i < n - 1) {
      const aA = 0, aB = i * step, aC = (i + 1) * step;
      b.tri(
        [rIn * Math.cos(aA), yAsh, rIn * Math.sin(aA)],
        [rIn * Math.cos(aC), yAsh, rIn * Math.sin(aC)],
        [rIn * Math.cos(aB), yAsh, rIn * Math.sin(aB)],
        ASH
      );
    }
    // 5 punched dark fire-air vent holes near base (10 tris -> total 14+14+14+5+10 = 57 <= 60)
    if (i < 5) {
      const am = a0 + step * 0.5;
      const cm = Math.cos(am), sm = Math.sin(am);
      const tx = -sm, tz = cm;
      const hw = 0.065, y0 = 0.14, y1 = 0.34, rv = rOut + 0.008;
      const h00 = [rv * cm - tx * hw, y0, rv * sm - tz * hw];
      const h10 = [rv * cm + tx * hw, y0, rv * sm + tz * hw];
      const h11 = [rv * cm + tx * hw, y1, rv * sm + tz * hw];
      const h01 = [rv * cm - tx * hw, y1, rv * sm - tz * hw];
      b.quad(h10, h00, h01, h11, CHAR);
    }
  }
}

// Snow-camouflaged fighting foxhole with a white sheet stretched over a low timber frame (<= 80 tris)
function buildSnowHide(b) {
  // Snow-covered parapet rim around foxhole (3 banks = 30 tris) + 2 low stakes (20) + draped white camo sheet (20) = 70 <= 80!
  b.box(-1.15, 0, 0, 0.48, 0.55, 1.95, WC.SNOW_SHADE, true);
  b.box(1.15, 0, 0, 0.48, 0.55, 1.95, WC.SNOW_SHADE, true);
  b.box(0, 0, 0.85, 2.25, 0.58, 0.45, WC.SNOW, true);
  b.box(-0.95, 0, -0.85, 0.08, 0.95, 0.08, WC.WOOD_DARK, true);
  b.box(0.95, 0, -0.85, 0.08, 0.95, 0.08, WC.WOOD_DARK, true);
  // Sloped white camouflage sheet stretched over the top
  b.rotBox(0, 0.76, 0.0, 2.45, 0.08, 2.05, 0.16, 0, 0, WC.SNOW);
}

const WINTER_BUILDERS = {
  drift_long: buildDriftLong,
  drift_corner: buildDriftCorner,
  plough_bank: buildPloughBank,
  snow_car: buildSnowCar,
  snow_woodpile: buildSnowWoodpile,
  icicles: buildIcicles,
  ice_edge: buildIceEdge,
  ice_floe_a: buildIceFloeA,
  ice_floe_b: buildIceFloeB,
  snow_fence: buildSnowFence,
  snow_pole: buildSnowPole,
  plough_truck: buildPloughTruck,
  sledge: buildSledge,
  hay_rack_snow: buildHayRackSnow,
  warming_barrel: buildWarmingBarrel,
  snow_hide: buildSnowHide,
};

export function buildWinterGeo(THREE, name) {
  const fn = WINTER_BUILDERS[name];
  if (!fn) throw new Error(`Unknown winter piece: ${name}`);
  const b = makeBuilder(THREE);
  fn(b);
  return b.finish();
}

// ---------------- Part 5: Winter soldiers (kit colors + hooded white oversuit parka) ----------------

// Clothing color table matching the exact keys of PAL.US and PAL.SU in neon/infantry_hi.js
export const WINTER_KIT = {
  US: {
    base: 0xd0d6db,     // US white winter overwhites (M1950 / snow camo oversuit)
    web: 0x464d3c,      // ALICE webbing worn over whites
    pack: 0xbcc4ca,     // white snow cover on ALICE rucksack
    helmet: 0xcfd5da,   // white winter helmet cover
    band: 0x3b4036,     // dark cat-eye helmet band
    skin: 0xc49a7c,
    boot: 0x1e1e1d,     // black cold-weather vapor-barrier boots
    gun: 0x232523,
    gunDark: 0x171817,
    tube: 0x525a38,
    accent: 0xd4cfb8,
    radio: 0x454d3a,
  },
  SU: {
    base: 0xc8ced3,     // Soviet white winter oversuit (KZM snow smock)
    web: 0x554734,      // leather/canvas belt & Y-harness
    pack: 0xb2b8bd,     // snow-dusted Veshmeshok / RD-54 pack
    helmet: 0xc4cacf,   // whitewashed SSh-68 helmet / winter cover
    band: 0x434a3c,
    skin: 0xc49a7c,
    boot: 0x22211f,     // winter boots / valenki
    gun: 0x252624,
    gunDark: 0x181918,
    wood: 0x7a4b28,
    bakelite: 0x994a24,
    tube: 0x495234,
    accent: 0x3a462c,
    radio: 0x4d5438,
  },
};

// Deterministic PRNG matching neon/infantry_hi.js so run-pose strideSign aligns exactly
function parkaRand(seed) {
  let s = (Math.floor(seed * 1000) ^ 0x6d2b79f5) >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Hooded white winter oversuit parka + white overtrousers over buildSoldierGeo in neon/infantry_hi.js
// (feet at y = 0, facing +x, ~0.60 units standing height, <= 220 tris).
// Every cloth shell has >= 0.012 map-unit radial clearance (measured at polygon apothem) over the
// underlying body part; pack stays outside on the back, rifle and hands stay free, boots show below cuffs.
export function buildParkaGeo(THREE, side = 'US', pose = 'stand', seed = 1) {
  const b = makeBuilder(THREE);
  const isSU = side === 'SU';
  const mainCol = isSU ? WC.PARKA_SU : WC.PARKA_US;
  const shadeCol = WC.PARKA_SHADOW;

  const rand = parkaRand(seed + (isSU ? 17 : 3));
  rand(); rand(); rand();
  const strideSign = rand() > 0.5 ? 1 : -1;

  // Exact joint coordinates from neon/infantry_hi.js for each pose
  let hip, chest, headPos, skirtEnd;
  let lHip, lKnee, lAnkle, rHip, rKnee, rAnkle;
  let lSh, lElb, lHand, rSh, rElb, rHand;

  if (pose === 'prone') {
    hip     = [-0.14, 0.065, 0];
    chest   = [ 0.04, 0.095, 0];
    headPos = [ 0.15, 0.175, 0];
    skirtEnd = [-0.21, 0.058, 0];
    lHip   = [-0.15, 0.055, -0.048]; lKnee  = [-0.28, 0.045, -0.070]; lAnkle = [-0.41, 0.032, -0.082];
    rHip   = [-0.15, 0.055,  0.048]; rKnee  = [-0.28, 0.045,  0.072]; rAnkle = [-0.41, 0.032,  0.085];
    lSh    = [ 0.06, 0.110, -0.075]; lElb   = [ 0.16, 0.050, -0.085]; lHand  = [ 0.24, 0.115, -0.012];
    rSh    = [ 0.06, 0.110,  0.075]; rElb   = [ 0.12, 0.050,  0.090]; rHand  = [ 0.15, 0.115,  0.025];
  } else if (pose === 'kneel') {
    hip     = [-0.03, 0.185, 0];
    chest   = [ 0.02, 0.325, 0];
    headPos = [ 0.05, 0.415, 0];
    skirtEnd = [-0.05, 0.118, 0];
    lHip   = [-0.02, 0.180, -0.050]; lKnee  = [ 0.09, 0.165, -0.065]; lAnkle = [ 0.08, 0.028, -0.065];
    rHip   = [-0.04, 0.175,  0.050]; rKnee  = [-0.01, 0.034,  0.065]; rAnkle = [-0.15, 0.032,  0.065];
    lSh    = [ 0.02, 0.325, -0.078]; lElb   = [ 0.11, 0.245, -0.068]; lHand  = [ 0.20, 0.315, -0.005];
    rSh    = [ 0.01, 0.325,  0.078]; rElb   = [ 0.05, 0.255,  0.105]; rHand  = [ 0.11, 0.315,  0.030];
  } else if (pose === 'run') {
    const s = strideSign;
    hip     = [ 0.00, 0.270, 0];
    chest   = [ 0.06, 0.415, 0];
    headPos = [ 0.10, 0.505, 0];
    skirtEnd = [-0.02, 0.188, 0];
    lHip   = [ 0.00, 0.265, -0.048];
    lKnee  = [ 0.07 * s, 0.155, -0.052];
    lAnkle = [ 0.09 * s - (s < 0 ? 0.04 : 0), 0.028 + (s < 0 ? 0.025 : 0), -0.052];
    rHip   = [ 0.00, 0.265,  0.048];
    rKnee  = [-0.07 * s, 0.155,  0.052];
    rAnkle = [-0.09 * s - (s > 0 ? 0.04 : 0), 0.028 + (s > 0 ? 0.025 : 0),  0.052];
    lSh    = [ 0.06, 0.410, -0.078]; lElb   = [ 0.11, 0.335, -0.095]; lHand  = [ 0.19, 0.345, -0.018];
    rSh    = [ 0.05, 0.410,  0.078]; rElb   = [ 0.04, 0.335,  0.102]; rHand  = [ 0.13, 0.330,  0.042];
  } else {
    // 'stand' (default)
    hip     = [ 0.00, 0.295, 0];
    chest   = [ 0.02, 0.455, 0];
    headPos = [ 0.04, 0.545, 0];
    skirtEnd = [-0.01, 0.205, 0];
    lHip   = [ 0.01, 0.290, -0.048]; lKnee  = [ 0.05, 0.160, -0.054]; lAnkle = [ 0.04, 0.028, -0.056];
    rHip   = [-0.01, 0.290,  0.048]; rKnee  = [-0.03, 0.160,  0.056]; rAnkle = [-0.05, 0.028,  0.060];
    lSh    = [ 0.02, 0.450, -0.080]; lElb   = [ 0.10, 0.375, -0.075]; lHand  = [ 0.20, 0.430, -0.005];
    rSh    = [ 0.01, 0.450,  0.080]; rElb   = [ 0.05, 0.380,  0.108]; rHand  = [ 0.11, 0.430,  0.032];
  }

  // Helper to extend a segment by dA before a and dB past b (wraps joints cleanly)
  const extSeg = (a, pB, dA, dB) => {
    const dx = pB[0] - a[0], dy = pB[1] - a[1], dz = pB[2] - a[2];
    const len = Math.hypot(dx, dy, dz) || 1;
    const ux = dx / len, uy = dy / len, uz = dz / len;
    return [
      [a[0] - ux * dA, a[1] - uy * dA, a[2] - uz * dA],
      [pB[0] + ux * dB, pB[1] + uy * dB, pB[2] + uz * dB],
    ];
  };
  const lerpPt = (a, pB, t) => [a[0] + (pB[0] - a[0]) * t, a[1] + (pB[1] - a[1]) * t, a[2] + (pB[2] - a[2]) * t];

  // 1. Loose oversized parka torso shell (6-sided, shifted +0.008 in +x so front ammo pouches are covered
  // while rear field pack at -0.082..-0.116 stays cleanly outside on the back; capped on top).
  const [torsoA0, torsoB0] = extSeg(hip, chest, 0.018, 0.024);
  const torsoA = [torsoA0[0] + 0.008, torsoA0[1], torsoA0[2]];
  const torsoB = [torsoB0[0] + 0.008, torsoB0[1], torsoB0[2]];
  b.branch(torsoA, torsoB, 0.104, 0.112, 6, mainCol, false, true); // 18 tris

  // 2. Flared lower parka smock skirt covering hips & upper thighs (capped bottom seals prone seat)
  b.branch([skirtEnd[0] + 0.006, skirtEnd[1], skirtEnd[2]], torsoA, 0.116, 0.104, 6, shadeCol, true, false); // 18 tris

  // 3. Broad draped shoulder yoke (extended past shoulder joints and capped on both ends)
  const [shL, shR] = extSeg(lSh, rSh, 0.022, 0.022);
  b.branch(shL, shR, 0.069, 0.069, 6, mainCol, true, true); // 24 tris

  // 4. Oversized white sleeves (6-sided, apothem >= arm + 0.013, extending to 0.95 at wrist so hands & rifle stay free)
  const lWrist = lerpPt(lElb, lHand, 0.95);
  const rWrist = lerpPt(rElb, rHand, 0.95);
  const [lUpA, lUpB] = extSeg(lSh, lElb, 0.014, 0.016);
  const [lLoA, lLoB] = extSeg(lElb, lWrist, 0.016, 0.006);
  const [rUpA, rUpB] = extSeg(rSh, rElb, 0.014, 0.016);
  const [rLoA, rLoB] = extSeg(rElb, rWrist, 0.016, 0.006);
  b.branch(lUpA, lUpB, 0.053, 0.046, 6, mainCol);  // 12 tris
  b.branch(lLoA, lLoB, 0.045, 0.039, 6, shadeCol); // 12 tris
  b.branch(rUpA, rUpB, 0.053, 0.046, 6, mainCol);  // 12 tris
  b.branch(rLoA, rLoB, 0.045, 0.039, 6, shadeCol); // 12 tris

  // 5. Closed winter parka hood over helmet (7-sided, apothem = r*0.901 >= 0.097 clears helmet 0.0825 by >=0.014)
  // Crown peak reaches headPos.y + 0.104 (clears helmet top at headPos.y + 0.082 by +0.022), fully closed on top.
  const hx = headPos[0] - 0.004, hy = headPos[1], hz = headPos[2];
  b.cylY(hx, hy - 0.016, hz, 0.109, 0.108, 0.060, 7, mainCol, false, false, 0.15); // 14 tris lower hood around helmet rim
  b.cylY(hx, hy + 0.044, hz, 0.108, 0.072, 0.042, 7, mainCol, false, false, 0.15); // 14 tris upper hood curve
  b.coneY(hx, hy + 0.086, hz, 0.072, 0.018, 7, mainCol, false, 0.15);              // 7 tris closed top dome
  // Neck/collar cowl bridging chest to back/sides of hood
  b.branch(chest, [hx - 0.010, hy + 0.006, hz], 0.082, 0.088, 6, shadeCol);        // 12 tris

  // 6. White overtrousers down to the boots (6-sided, apothem >= leg + 0.013, extending into boot tops)
  const [lThA, lThB] = extSeg(lHip, lKnee, 0.014, 0.016);
  const [lCaA, lCaB] = extSeg(lKnee, lAnkle, 0.016, 0.010);
  const [rThA, rThB] = extSeg(rHip, rKnee, 0.014, 0.016);
  const [rCaA, rCaB] = extSeg(rKnee, rAnkle, 0.016, 0.010);
  b.branch(lThA, lThB, 0.063, 0.054, 6, mainCol);  // 12 tris
  b.branch(lCaA, lCaB, 0.053, 0.046, 6, shadeCol); // 12 tris
  b.branch(rThA, rThB, 0.063, 0.054, 6, mainCol);  // 12 tris
  b.branch(rCaA, rCaB, 0.053, 0.046, 6, shadeCol); // 12 tris

  return b.finish();
}




