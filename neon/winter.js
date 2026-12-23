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
  // Tapered 3D branch tube from pA to pB (n sides, outward-wound)
  function branch(pA, pB, rA, rB, n, hex) {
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
    }
  }
  function finish() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    return g;
  }
  return { tri, quad, box, rotBox, cylY, coneY, cylX, branch, finish };
}

// ---------------- Part 3: Winter trees (high + _far <= 40 tris) ----------------

function buildSnowSpruce(b, H, baseR, tiers, far, seed) {
  if (far) {
    // <= 40 tris: 4-sided trunk (8) + 4 snow-capped dark-underlayered cones (4 * 8 = 32 -> 40 tris? Keep <= 38!)
    b.cylY(0, 0, 0, baseR * 0.14, baseR * 0.05, H * 0.35, 4, WC.BARK_DARK, false, false);
    const nT = 3;
    for (let i = 0; i < nT; i++) {
      const f = i / nT;
      const y0 = H * (0.14 + f * 0.56);
      const r = baseR * (1 - f * 0.62);
      const ch = H * (0.34 - f * 0.05);
      // Dark foliage lower ring (4 tris) + snow cap cone (4 tris) = 8 tris per tier -> 24 + 8 = 32 tris <= 40!
      b.coneY(0, y0, 0, r, ch * 0.72, 4, WC.SPRUCE_DARK, false, i * 0.4 + seed);
      b.coneY(0, y0 + ch * 0.22, 0, r * 0.94, ch * 0.88, 4, WC.SNOW, false, i * 0.4 + seed);
    }
    return;
  }
  // High-detail snow-laden Franconian spruce (<= 420 tris): trunk + tiered dark spruce & layered snow caps
  b.cylY(0, 0, 0, baseR * 0.13, baseR * 0.03, H * 0.86, 6, WC.BARK_DARK, false, false);
  for (let i = 0; i < tiers; i++) {
    const f = i / (tiers - 1);
    const y0 = H * (0.12 + f * 0.72);
    const r = baseR * (1.0 - f * 0.76) * (0.94 + 0.12 * Math.sin(i * 2.3 + seed));
    const hDark = H * (0.16 - f * 0.05);
    const hSnow = H * (0.19 - f * 0.06);
    const rot = i * 0.55 + seed;
    // Dark shadowed spruce bough underside with bottom cap (dark gap between snow layers)
    b.coneY(0, y0, 0, r, hDark, 7, i % 2 ? WC.SPRUCE_DARK : WC.SPRUCE_MID, true, rot);
    // Thick snow layer resting on top of the boughs (slightly narrower, higher)
    b.coneY(0, y0 + hDark * 0.34, 0, r * 0.92, hSnow, 7, i % 3 === 0 ? WC.SNOW_SHADE : WC.SNOW, false, rot + 0.15);
  }
  // Snow-capped leader tip
  b.coneY(0, H * 0.86, 0, baseR * 0.24, H * 0.14, 6, WC.SNOW, false, seed);
}

// Leafless winter deciduous tree (beech, oak, birch, fruit) with tapered boughs & thin flat twig triangles
function buildBareDeciduous(b, cfg, far) {
  const { H, rTrunk, spread, barkCol, twigCol, boughs, seed } = cfg;
  const forkY = H * cfg.forkFrac;

  if (far) {
    // <= 40 tris: 4-sided trunk (8) + 5 flat radiating branch/twig fan triangles (2-sided = 10? Use 1-sided outward-angled radial fins = 24 tris -> 32 <= 40!)
    b.cylY(0, 0, 0, rTrunk, rTrunk * 0.52, forkY, 4, barkCol, false, false);
    for (let i = 0; i < 6; i++) {
      const a = i * (Math.PI / 3) + seed;
      const c = Math.cos(a), s = Math.sin(a);
      const rOut = spread * (0.85 + 0.2 * (i % 2));
      const yTop = H * (0.86 + 0.14 * ((i + 1) % 2));
      const p0 = [c * rTrunk * 0.3, forkY * 0.9, s * rTrunk * 0.3];
      const p1 = [c * rOut, forkY + (yTop - forkY) * 0.55, s * rOut];
      const p2 = [c * rOut * 0.45, yTop, s * rOut * 0.45];
      // Two opposing triangles so the bare crown silhouette reads from every angle (2 tris per fin * 6 = 12 tris)
      b.tri(p0, p1, p2, twigCol);
      b.tri(p0, p2, p1, barkCol);
      // Secondary lower twig fin
      const p3 = [c * rOut * 0.85, forkY + (yTop - forkY) * 0.2, s * rOut * 0.85];
      b.tri(p0, p3, p1, twigCol);
    }
    return;
  }

  // High-detail bare deciduous tree (<= 380 tris): trunk + forked primary boughs + fine flat twig triangles
  b.cylY(0, 0, 0, rTrunk, rTrunk * 0.58, forkY, 6, barkCol, false, false);
  // Birch dark bark bands
  if (cfg.birchBands) {
    for (const by of [H * 0.12, H * 0.26, H * 0.38]) {
      b.cylY(0, by, 0, rTrunk * 0.92, rTrunk * 0.88, 0.32, 6, WC.BIRCH_MARK, false, false);
    }
  }
  const crownBase = [0, forkY * 0.96, 0];
  for (let i = 0; i < boughs; i++) {
    const a = (i / boughs) * Math.PI * 2 + seed;
    const elev = 0.55 + 0.35 * ((i * 3) % 4) / 3;
    const len = spread * (0.72 + 0.28 * ((i * 5) % 3) / 2);
    const pMid = [
      Math.cos(a) * len * 0.52,
      forkY + (H - forkY) * elev * 0.56,
      Math.sin(a) * len * 0.52,
    ];
    const pTip = [
      Math.cos(a + 0.12) * len,
      Math.min(H, forkY + (H - forkY) * elev),
      Math.sin(a + 0.12) * len,
    ];
    // Primary bough (4-sided = 8 tris) + upper fork (4-sided = 8 tris)
    b.branch(crownBase, pMid, rTrunk * 0.42, rTrunk * 0.22, 4, barkCol);
    b.branch(pMid, pTip, rTrunk * 0.22, rTrunk * 0.08, 4, barkCol);
    // Secondary fork off pMid
    const a2 = a - 0.42;
    const pTip2 = [
      pMid[0] + Math.cos(a2) * len * 0.46,
      Math.min(H, pMid[1] + (H - forkY) * 0.38),
      pMid[2] + Math.sin(a2) * len * 0.46,
    ];
    b.branch(pMid, pTip2, rTrunk * 0.18, rTrunk * 0.06, 3, barkCol);
    // Fine twigs as thin flat triangles fanning from both tips (6 thin tris per bough)
    for (const tip of [pTip, pTip2]) {
      for (let k = 0; k < 3; k++) {
        const ta = a + (k - 1) * 0.65;
        const tLen = len * (0.28 + 0.12 * (k % 2));
        const tx = tip[0] + Math.cos(ta) * tLen;
        const ty = Math.min(H + 0.2, tip[1] + tLen * (0.35 + 0.25 * (k === 1 ? 1 : 0)));
        const tz = tip[2] + Math.sin(ta) * tLen;
        const w = 0.08;
        b.tri(
          [tip[0] - Math.sin(ta) * w, tip[1], tip[2] + Math.cos(ta) * w],
          [tip[0] + Math.sin(ta) * w, tip[1], tip[2] - Math.cos(ta) * w],
          [tx, ty, tz],
          twigCol
        );
      }
    }
  }
}

export function buildWinterTreeGeo(THREE, name) {
  const far = name.endsWith('_far');
  const base = far ? name.slice(0, -4) : name;
  const b = makeBuilder(THREE);
  switch (base) {
    case 'spruce_snow_a': buildSnowSpruce(b, 19.0, 3.2, 7, far, 0.2); break;
    case 'spruce_snow_b': buildSnowSpruce(b, 22.0, 3.6, 8, far, 1.4); break;
    case 'spruce_snow_c': buildSnowSpruce(b, 24.0, 3.9, 8, far, 2.7); break;
    case 'beech_bare': buildBareDeciduous(b, { H: 18.5, rTrunk: 0.42, spread: 5.8, forkFrac: 0.34, barkCol: 0x625f58, twigCol: WC.TWIG, boughs: 6, seed: 0.3 }, far); break;
    case 'oak_bare': buildBareDeciduous(b, { H: 17.0, rTrunk: 0.54, spread: 6.8, forkFrac: 0.28, barkCol: WC.BARK_DARK, twigCol: WC.BARK, boughs: 6, seed: 1.1 }, far); break;
    case 'birch_bare': buildBareDeciduous(b, { H: 14.0, rTrunk: 0.24, spread: 3.4, forkFrac: 0.38, barkCol: WC.BIRCH, twigCol: WC.TWIG, boughs: 6, birchBands: true, seed: 2.0 }, far); break;
    case 'fruit_bare': buildBareDeciduous(b, { H: 5.0, rTrunk: 0.16, spread: 2.4, forkFrac: 0.32, barkCol: WC.BARK, twigCol: WC.TWIG, boughs: 5, seed: 0.7 }, far); break;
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
  warming_barrel: 40,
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

// Steel oil drum warming barrel with dark fire vent holes near base, no flame (<= 40 tris)
function buildWarmingBarrel(b) {
  // 8-sided rusted steel drum (8*2 + 8 = 24 tris) + dark ash top + 2 vent cutouts? Use 8-sided drum (24) + charred interior (6) = 30 <= 40!
  b.cylY(0, 0, 0, 0.30, 0.30, 0.90, 8, WC.RUST, false, false);
  b.cylY(0, 0.78, 0, 0.27, 0.27, 0.04, 6, WC.STEEL_DARK, true, false);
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

// Hooded white winter oversuit parka that fits cleanly over buildSoldierGeo in neon/infantry_hi.js
// (feet at y = 0, facing +x, ~0.60 units standing height, <= 220 tris).
export function buildParkaGeo(THREE, side = 'US', pose = 'stand') {
  const b = makeBuilder(THREE);
  const isSU = side === 'SU';
  const mainCol = isSU ? WC.PARKA_SU : WC.PARKA_US;
  const shadeCol = WC.PARKA_SHADOW;

  // Exact joint coordinates from neon/infantry_hi.js for each pose
  let hip, chest, headPos, skirtEnd;
  let lSh, lElb, lHand, rSh, rElb, rHand;

  if (pose === 'prone') {
    hip     = [-0.14, 0.065, 0];
    chest   = [ 0.04, 0.095, 0];
    headPos = [ 0.15, 0.175, 0];
    skirtEnd = [-0.24, 0.055, 0];
    lSh    = [ 0.06, 0.110, -0.075]; lElb   = [ 0.16, 0.050, -0.085]; lHand  = [ 0.24, 0.115, -0.012];
    rSh    = [ 0.06, 0.110,  0.075]; rElb   = [ 0.12, 0.050,  0.090]; rHand  = [ 0.15, 0.115,  0.025];
  } else if (pose === 'kneel') {
    hip     = [-0.03, 0.185, 0];
    chest   = [ 0.02, 0.325, 0];
    headPos = [ 0.05, 0.415, 0];
    skirtEnd = [-0.05, 0.105, 0];
    lSh    = [ 0.02, 0.325, -0.078]; lElb   = [ 0.11, 0.245, -0.068]; lHand  = [ 0.20, 0.315, -0.005];
    rSh    = [ 0.01, 0.325,  0.078]; rElb   = [ 0.05, 0.255,  0.105]; rHand  = [ 0.11, 0.315,  0.030];
  } else if (pose === 'run') {
    hip     = [ 0.00, 0.270, 0];
    chest   = [ 0.06, 0.415, 0];
    headPos = [ 0.10, 0.505, 0];
    skirtEnd = [-0.02, 0.175, 0];
    lSh    = [ 0.06, 0.410, -0.078]; lElb   = [ 0.11, 0.335, -0.095]; lHand  = [ 0.19, 0.345, -0.018];
    rSh    = [ 0.05, 0.410,  0.078]; rElb   = [ 0.04, 0.335,  0.102]; rHand  = [ 0.13, 0.330,  0.042];
  } else {
    // 'stand' (default)
    hip     = [ 0.00, 0.295, 0];
    chest   = [ 0.02, 0.455, 0];
    headPos = [ 0.04, 0.545, 0];
    skirtEnd = [-0.01, 0.195, 0];
    lSh    = [ 0.02, 0.450, -0.080]; lElb   = [ 0.10, 0.375, -0.075]; lHand  = [ 0.20, 0.430, -0.005];
    rSh    = [ 0.01, 0.450,  0.080]; rElb   = [ 0.05, 0.380,  0.108]; rHand  = [ 0.11, 0.430,  0.032];
  }

  // 1. Loose oversized parka torso shell (r = 0.088..0.098 clears infantry_hi 0.068..0.080)
  b.branch(hip, chest, 0.088, 0.098, 6, mainCol);
  // 2. Flared lower parka smock skirt covering hips & upper thighs
  b.branch(skirtEnd, hip, 0.102, 0.088, 6, shadeCol);
  // 3. Broad draped shoulder yoke
  b.branch(lSh, rSh, 0.054, 0.054, 5, mainCol);
  // 4. Oversized white sleeves (stopping slightly before hands so gloves/hands grip weapon)
  const lWrist = [lElb[0] + (lHand[0] - lElb[0]) * 0.82, lElb[1] + (lHand[1] - lElb[1]) * 0.82, lElb[2] + (lHand[2] - lElb[2]) * 0.82];
  const rWrist = [rElb[0] + (rHand[0] - rElb[0]) * 0.82, rElb[1] + (rHand[1] - rElb[1]) * 0.82, rElb[2] + (rHand[2] - rElb[2]) * 0.82];
  b.branch(lSh, lElb, 0.044, 0.038, 5, mainCol);
  b.branch(lElb, lWrist, 0.037, 0.031, 5, shadeCol);
  b.branch(rSh, rElb, 0.044, 0.038, 5, mainCol);
  b.branch(rElb, rWrist, 0.037, 0.031, 5, shadeCol);
  // 5. Winter parka hood pulled up over helmet (open on +x face side, covers crown & nape)
  const hx = headPos[0] - 0.012, hy = headPos[1] - 0.032, hz = headPos[2];
  b.cylY(hx, hy, hz, 0.086, 0.078, 0.105, 6, mainCol, true, false, 0.0);
  // Neck/collar cowl bridging chest to hood
  b.branch(chest, [hx, hy + 0.025, hz], 0.068, 0.072, 5, shadeCol);

  return b.finish();
}




