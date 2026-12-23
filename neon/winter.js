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


