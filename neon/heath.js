/* Lüneburg Heath plants & stone, October 1985 (Autumn Forge).
   Preview in neon/heath.html.
   Exports HEATH_LIMITS, HEATH_NAMES, buildHeathGeo(THREE, name).
   Metres, y up, ground at y = 0, outward-wound solid faces only (no alpha/cutout textures),
   non-indexed BufferGeometry with position, normal, color (no uv).
   Mid-October palette: spent brown heather with hints of dull purple, pale yellow-ochre moor grass,
   dark grey-green ragged junipers with lighter tips, green upright broom rods, white-stemmed young
   birches with sparse yellow leaves, crooked lone Scots pine, and lichened glacial erratic stone. */

export const HEATH_LIMITS = {
  juniper_1: 120,
  juniper_1_far: 12,
  juniper_2: 120,
  juniper_2_far: 12,
  juniper_3: 120,
  juniper_3_far: 12,
  juniper_4: 120,
  juniper_4_far: 12,

  heather_1: 60,
  heather_1_far: 12,
  heather_2: 60,
  heather_2_far: 12,
  heather_3: 60,
  heather_3_far: 12,

  moorgrass_1: 40,
  moorgrass_1_far: 12,
  moorgrass_2: 40,
  moorgrass_2_far: 12,

  broom_1: 90,
  broom_1_far: 12,

  birch_young_1: 120,
  birch_young_1_far: 12,
  birch_young_2: 120,
  birch_young_2_far: 12,

  pine_lone: 120,
  pine_lone_far: 12,

  heath_stone: 50,
};

export const HEATH_NAMES = Object.keys(HEATH_LIMITS);

const C = {
  // Junipers: dark grey-green core, dusty blue-green mid, lighter frosty tips, woody stem
  JUN_DARK: 0x263528,
  JUN_MID:  0x354836,
  JUN_TIP:  0x576d53,
  JUN_PALE: 0x697f62,
  WOOD_DK:  0x45382d,
  WOOD_MD:  0x5c4b3b,

  // Mid-October heather (past bloom: brown-russet with dull faded purple)
  HTH_BASE: 0x45342b,
  HTH_BRN1: 0x5c4335,
  HTH_BRN2: 0x6e5140,
  HTH_PURP: 0x6f4d5b,
  HTH_MAUV: 0x7c5a68,

  // October moor grass (Molinia: pale straw yellow-ochre, darker base)
  GRS_BASE: 0x7b6742,
  GRS_MID:  0xb69e56,
  GRS_TIP:  0xd2be74,
  GRS_GOLD: 0xc5aa5c,

  // Broom (Besenginster: upright deep olive-green switchy rods)
  BRM_BASE: 0x4a3f2d,
  BRM_DK:   0x344a27,
  BRM_MID:  0x486234,
  BRM_TIP:  0x5e7844,

  // Young silver birch (white bark, dark base/dashes, sparse October yellow leaves)
  BRC_WHT:  0xdad7ce,
  BRC_GRY:  0xbcb9b0,
  BRC_DARK: 0x3b3833,
  BRC_Y1:   0xd4ab36,
  BRC_Y2:   0xe0be4a,
  BRC_Y3:   0xb88928,

  // Crooked Scots pine (grey-brown lower bark, russet-orange upper bark, dark blue-green needles)
  PIN_LOW:  0x54473c,
  PIN_UP:   0x8c593c,
  PIN_DK:   0x2a3d2d,
  PIN_MID:  0x394f39,
  PIN_HI:   0x4c6449,

  // Glacial erratic boulder + pale sage/yellow-grey lichen
  STN_DK:   0x63615c,
  STN_MD:   0x797670,
  STN_LT:   0x8d8981,
  LICHEN1:  0x8c996f,
  LICHEN2:  0xa5a87a,
};

function hash(a, b = 0) {
  const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

function makePlantBuilder(THREE) {
  const pos = [];
  const nor = [];
  const col = [];
  const cCache = new Map();
  const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), vn = new THREE.Vector3();

  const getC = (hex) => {
    let c = cCache.get(hex);
    if (!c) { c = new THREE.Color(hex); cCache.set(hex, c); }
    return c;
  };

  function tri(a, b, c, hexA, hexB = hexA, hexC = hexA) {
    v1.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    v2.set(c[0] - a[0], c[1] - a[1], c[2] - a[2]);
    vn.crossVectors(v1, v2);
    const len = vn.length();
    if (len < 1e-8) return;
    vn.divideScalar(len);
    const ca = getC(hexA), cb = getC(hexB), cc = getC(hexC);
    pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
    nor.push(vn.x, vn.y, vn.z, vn.x, vn.y, vn.z, vn.x, vn.y, vn.z);
    col.push(ca.r, ca.g, ca.b, cb.r, cb.g, cb.b, cc.r, cc.g, cc.b);
  }

  // Outward-wound 3-sided pointed pyramid/spike from base center p0 (radius r0) to tip p1 (3 tris, no bottom cap)
  function spike3(p0, p1, r0, colBase, colTip, rot = 0) {
    const dx = p1[0] - p0[0], dy = p1[1] - p0[1], dz = p1[2] - p0[2];
    const len = Math.hypot(dx, dy, dz) || 1;
    const ux = dx / len, uy = dy / len, uz = dz / len;
    // Build orthonormal basis (tx,ty,tz) and (bx,by,bz) perpendicular to u
    let rx = Math.abs(uy) < 0.9 ? 0 : 1, ry = Math.abs(uy) < 0.9 ? 1 : 0, rz = 0;
    let tx = ry * uz - rz * uy, ty = rz * ux - rx * uz, tz = rx * uy - ry * ux;
    const tl = Math.hypot(tx, ty, tz) || 1;
    tx /= tl; ty /= tl; tz /= tl;
    const bx = uy * tz - uz * ty, by = uz * tx - ux * tz, bz = ux * ty - uy * tx;

    const ring = [];
    for (let i = 0; i < 3; i++) {
      const a = rot + (i / 3) * Math.PI * 2;
      const ca = Math.cos(a) * r0, sa = -Math.sin(a) * r0;
      ring.push([
        p0[0] + tx * ca + bx * sa,
        p0[1] + ty * ca + by * sa,
        p0[2] + tz * ca + bz * sa,
      ]);
    }
    // Check orientation: (ring[1]-ring[0]) x (p1-ring[0]) should point outward from axis
    // Since ring goes CCW around u, (ring[i] -> ring[i+1] -> p1) is outward!
    for (let i = 0; i < 3; i++) {
      const j = (i + 1) % 3;
      tri(ring[i], ring[j], p1, colBase, colBase, colTip);
    }
  }

  // Outward-wound closed bipyramid / tuft: bottom apex -> mid ring (sides=3 or 4) -> top apex (6 or 8 tris)
  // Tilts from base p0 to tip p1, widest at frac `midT` with radius `rx, rz`.
  function tuft(p0, p1, rMid, midT, sides, colBot, colMid, colTop, rot = 0, seed = 1) {
    const dx = p1[0] - p0[0], dy = p1[1] - p0[1], dz = p1[2] - p0[2];
    const len = Math.hypot(dx, dy, dz) || 1;
    const ux = dx / len, uy = dy / len, uz = dz / len;
    let rx = Math.abs(uy) < 0.9 ? 0 : 1, ry = Math.abs(uy) < 0.9 ? 1 : 0, rz = 0;
    let tx = ry * uz - rz * uy, ty = rz * ux - rx * uz, tz = rx * uy - ry * ux;
    const tl = Math.hypot(tx, ty, tz) || 1;
    tx /= tl; ty /= tl; tz /= tl;
    const bx = uy * tz - uz * ty, by = uz * tx - ux * tz, bz = ux * ty - uy * tx;

    const mc = [p0[0] + dx * midT, p0[1] + dy * midT, p0[2] + dz * midT];
    const ring = [];
    for (let i = 0; i < sides; i++) {
      const a = rot + (i / sides) * Math.PI * 2 + (hash(i, seed) - 0.5) * 0.35;
      const rr = rMid * (0.78 + hash(i + 7, seed) * 0.44);
      const ca = Math.cos(a) * rr, sa = -Math.sin(a) * rr;
      ring.push([
        mc[0] + tx * ca + bx * sa,
        mc[1] + ty * ca + by * sa,
        mc[2] + tz * ca + bz * sa,
      ]);
    }
    for (let i = 0; i < sides; i++) {
      const j = (i + 1) % sides;
      tri(ring[i], ring[j], p1, colMid, colMid, colTop);
      tri(ring[j], ring[i], p0, colMid, colMid, colBot);
    }
  }

  // Outward-wound tapered tube/stem segment from p0 (r0) to p1 (r1) with `sides` faces (2*sides tris)
  function stem(p0, p1, r0, r1, sides, col0, col1 = col0, rot = 0) {
    const dx = p1[0] - p0[0], dy = p1[1] - p0[1], dz = p1[2] - p0[2];
    const len = Math.hypot(dx, dy, dz) || 1;
    const ux = dx / len, uy = dy / len, uz = dz / len;
    let rx = Math.abs(uy) < 0.9 ? 0 : 1, ry = Math.abs(uy) < 0.9 ? 1 : 0, rz = 0;
    let tx = ry * uz - rz * uy, ty = rz * ux - rx * uz, tz = rx * uy - ry * ux;
    const tl = Math.hypot(tx, ty, tz) || 1;
    tx /= tl; ty /= tl; tz /= tl;
    const bx = uy * tz - uz * ty, by = uz * tx - ux * tz, bz = ux * ty - uy * tx;

    const rA = [], rB = [];
    for (let i = 0; i < sides; i++) {
      const a = rot + (i / sides) * Math.PI * 2;
      const ca = Math.cos(a), sa = -Math.sin(a);
      rA.push([p0[0] + (tx * ca + bx * sa) * r0, p0[1] + (ty * ca + by * sa) * r0, p0[2] + (tz * ca + bz * sa) * r0]);
      rB.push([p1[0] + (tx * ca + bx * sa) * r1, p1[1] + (ty * ca + by * sa) * r1, p1[2] + (tz * ca + bz * sa) * r1]);
    }
    for (let i = 0; i < sides; i++) {
      const j = (i + 1) % sides;
      tri(rA[i], rA[j], rB[j], col0, col0, col1);
      tri(rA[i], rB[j], rB[i], col0, col1, col1);
    }
  }

  // Outward-wound solid flat-ish foliage pad / irregular cushion (top + bottom cap around N-gon = 2*N tris)
  function pad(cx, cy, cz, rx, ry, rz, sides, colBot, colTop, seed = 1, tiltX = 0, tiltZ = 0) {
    const ring = [];
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * Math.PI * 2 + (hash(i, seed) - 0.5) * 0.3;
      const rj = 0.78 + hash(i + 11, seed) * 0.44;
      const lx = Math.cos(a) * rx * rj;
      const lz = -Math.sin(a) * rz * rj;
      const ly = lx * tiltX + lz * tiltZ + (hash(i + 23, seed) - 0.5) * ry * 0.35;
      ring.push([cx + lx, cy + ly, cz + lz]);
    }
    const topP = [cx + (hash(seed, 1) - 0.5) * rx * 0.3, cy + ry * 0.65, cz + (hash(seed, 2) - 0.5) * rz * 0.3];
    const botP = [cx, cy - ry * 0.45, cz];
    for (let i = 0; i < sides; i++) {
      const j = (i + 1) % sides;
      tri(ring[i], ring[j], topP, colBot, colBot, colTop);
      tri(ring[j], ring[i], botP, colBot, colBot, colBot);
    }
  }

  function finish() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    return g;
  }

  return { tri, spike3, tuft, stem, pad, finish };
}

// ============================================================================
// JUNIPERS (juniper_1..4, 2..5 m, max 120 tris; _far <= 12 tris)
// Ragged outline with tufts and gaps, open at the foot, grey-green with lighter tips.
// ============================================================================

// juniper_1: slim column (~4.3 m tall, ~1.25 m wide), open woody foot, ragged layered spire tufts
function buildJuniper1(B, far) {
  if (far) {
    // Open foot stem (3 tris) + 3 ragged vertical overlapping 3-sided spires (9 tris) = 12 tris!
    B.spike3([0, -0.1, 0], [0, 1.3, 0], 0.14, C.WOOD_DK, C.WOOD_MD, 0.2);
    B.spike3([0.04, 0.55, 0.04], [0.06, 4.35, -0.04], 0.58, C.JUN_DARK, C.JUN_TIP, 0.3);
    B.spike3([-0.22, 0.85, 0.14], [-0.28, 3.1, 0.18], 0.38, C.JUN_MID, C.JUN_PALE, 1.4);
    B.spike3([0.24, 1.35, -0.16], [0.30, 3.65, -0.18], 0.34, C.JUN_MID, C.JUN_TIP, 2.5);
    return;
  }
  // Open woody foot (two gnarled trunks rising from y=-0.15 to ~1.2 m) = 12 tris
  B.stem([-0.06, -0.15, 0.04], [0.02, 1.45, -0.02], 0.12, 0.06, 3, C.WOOD_DK, C.WOOD_MD, 0.2);
  B.stem([0.08, -0.10, -0.05], [0.16, 1.05, -0.10], 0.08, 0.04, 3, C.WOOD_DK, C.WOOD_MD, 1.1);

  // 14 ragged upward-flaring foliage tufts (6 tris each = 84 tris) + 4 fine spire tips (12 tris) = 108 tris <= 120
  const tufts = [
    // [x0,y0,z0, x1,y1,z1, rMid, midT, colBot, colMid, colTop]
    [0.0,  0.55,  0.0,   0.04, 2.05,  0.02, 0.56, 0.35, C.JUN_DARK, C.JUN_MID, C.JUN_TIP],
    [-0.24, 0.62, 0.22, -0.46, 1.95,  0.34, 0.34, 0.38, C.JUN_DARK, C.JUN_MID, C.JUN_PALE],
    [0.26, 0.72, -0.18,  0.48, 2.15, -0.28, 0.34, 0.36, C.JUN_DARK, C.JUN_MID, C.JUN_TIP],
    [0.18, 0.80,  0.26,  0.32, 2.25,  0.44, 0.30, 0.38, C.JUN_DARK, C.JUN_MID, C.JUN_PALE],
    [-0.20, 0.95, -0.24,-0.36, 2.40, -0.38, 0.32, 0.36, C.JUN_DARK, C.JUN_MID, C.JUN_TIP],
    // Mid tier with distinct notches/gaps
    [0.02, 1.65, -0.02,  0.06, 3.25, -0.04, 0.48, 0.34, C.JUN_DARK, C.JUN_MID, C.JUN_TIP],
    [-0.22, 1.80, 0.14, -0.42, 3.05,  0.24, 0.28, 0.36, C.JUN_MID,  C.JUN_MID, C.JUN_PALE],
    [0.24, 1.95,  0.10,  0.44, 3.18,  0.18, 0.26, 0.36, C.JUN_MID,  C.JUN_MID, C.JUN_TIP],
    [-0.12, 2.10, -0.20,-0.26, 3.38, -0.34, 0.26, 0.35, C.JUN_DARK, C.JUN_MID, C.JUN_PALE],
    [0.14, 2.35, -0.14,  0.30, 3.55, -0.24, 0.24, 0.35, C.JUN_MID,  C.JUN_MID, C.JUN_TIP],
    // Upper ragged crown & protruding needle tips
    [-0.02, 2.80, 0.02, -0.08, 4.10,  0.08, 0.32, 0.32, C.JUN_MID,  C.JUN_TIP, C.JUN_PALE],
    [0.10, 2.95, -0.04,  0.20, 4.02, -0.10, 0.22, 0.34, C.JUN_MID,  C.JUN_TIP, C.JUN_PALE],
    [0.0,  3.35,  0.0,   0.04, 4.45, -0.02, 0.22, 0.30, C.JUN_MID,  C.JUN_TIP, C.JUN_PALE],
    [-0.14, 1.35, 0.08, -0.38, 2.55, -0.02, 0.26, 0.36, C.JUN_DARK, C.JUN_MID, C.JUN_TIP],
  ];
  tufts.forEach((t, i) => B.tuft([t[0], t[1], t[2]], [t[3], t[4], t[5]], t[6], t[7], 3, t[8], t[9], t[10], i * 0.9, 10 + i));
  B.spike3([-0.26, 2.55, 0.16], [-0.42, 3.30, 0.26], 0.14, C.JUN_MID, C.JUN_PALE, 0.5);
  B.spike3([0.22, 2.65, 0.12],  [0.38, 3.42, 0.20], 0.14, C.JUN_MID, C.JUN_PALE, 1.6);
  B.spike3([-0.08, 3.55, -0.06],[-0.16, 4.25, -0.12], 0.12, C.JUN_TIP, C.JUN_PALE, 2.3);
  B.spike3([0.08, 3.45, 0.08],  [0.18, 4.18, 0.16], 0.12, C.JUN_TIP, C.JUN_PALE, 0.9);
}

// juniper_2: wind-bent leaning juniper (~3.7 m tall, leaning strongly +x/+z)
function buildJuniper2(B, far) {
  if (far) {
    B.spike3([0, -0.1, 0], [0.35, 1.2, 0.1], 0.15, C.WOOD_DK, C.WOOD_MD, 0.4);
    B.spike3([0.12, 0.55, 0.05], [1.15, 3.75, 0.32], 0.62, C.JUN_DARK, C.JUN_TIP, 0.5);
    B.spike3([-0.15, 0.85, -0.12], [0.45, 2.85, -0.25], 0.40, C.JUN_MID, C.JUN_PALE, 1.8);
    B.spike3([0.45, 1.45, 0.22], [1.35, 3.15, 0.48], 0.36, C.JUN_MID, C.JUN_PALE, 2.9);
    return;
  }
  // Leaning gnarled woody trunk (open at foot)
  B.stem([-0.10, -0.15, 0.0], [0.38, 1.35, 0.12], 0.14, 0.08, 3, C.WOOD_DK, C.WOOD_MD, 0.3);
  B.stem([0.38, 1.30, 0.12], [0.82, 2.35, 0.24], 0.08, 0.04, 3, C.WOOD_DK, C.WOOD_MD, 0.7);
  B.stem([0.05, -0.10, -0.08], [0.10, 0.95, -0.22], 0.08, 0.04, 3, C.WOOD_DK, C.WOOD_MD, 1.5);

  const tufts = [
    [0.10, 0.58,  0.04,  0.55, 1.95,  0.18, 0.56, 0.35, C.JUN_DARK, C.JUN_MID, C.JUN_TIP],
    [-0.18, 0.68, -0.14, 0.16, 1.98, -0.34, 0.36, 0.36, C.JUN_DARK, C.JUN_MID, C.JUN_PALE],
    [0.36, 0.75,  0.24,  0.92, 1.92,  0.46, 0.34, 0.38, C.JUN_DARK, C.JUN_MID, C.JUN_TIP],
    [0.02, 0.85,  0.26,  0.44, 2.15,  0.48, 0.32, 0.36, C.JUN_DARK, C.JUN_MID, C.JUN_PALE],
    [0.32, 1.35, -0.14,  0.80, 2.65, -0.28, 0.36, 0.36, C.JUN_DARK, C.JUN_MID, C.JUN_TIP],
    [0.44, 1.52,  0.12,  0.96, 2.95,  0.28, 0.46, 0.34, C.JUN_DARK, C.JUN_MID, C.JUN_TIP],
    [0.16, 1.65,  0.18,  0.58, 2.85,  0.38, 0.30, 0.36, C.JUN_MID,  C.JUN_MID, C.JUN_PALE],
    [0.68, 1.85,  0.28,  1.28, 3.05,  0.52, 0.32, 0.36, C.JUN_MID,  C.JUN_TIP, C.JUN_PALE],
    [0.52, 2.15, -0.06,  0.96, 3.35, -0.16, 0.30, 0.34, C.JUN_MID,  C.JUN_TIP, C.JUN_PALE],
    [0.74, 2.45,  0.20,  1.26, 3.68,  0.36, 0.30, 0.32, C.JUN_MID,  C.JUN_TIP, C.JUN_PALE],
    [0.92, 2.62,  0.34,  1.45, 3.48,  0.50, 0.24, 0.34, C.JUN_MID,  C.JUN_TIP, C.JUN_PALE],
    [-0.08, 1.20, 0.04,  0.24, 2.42,  0.02, 0.28, 0.36, C.JUN_DARK, C.JUN_MID, C.JUN_TIP],
    [0.62, 2.85,  0.14,  1.06, 3.82,  0.26, 0.22, 0.30, C.JUN_MID,  C.JUN_TIP, C.JUN_PALE],
  ];
  tufts.forEach((t, i) => B.tuft([t[0], t[1], t[2]], [t[3], t[4], t[5]], t[6], t[7], 3, t[8], t[9], t[10], i * 1.1, 30 + i));
  B.spike3([0.85, 2.95, 0.22], [1.38, 3.72, 0.38], 0.14, C.JUN_TIP, C.JUN_PALE, 0.4);
  B.spike3([0.38, 2.30, -0.18], [0.76, 3.12, -0.32], 0.14, C.JUN_MID, C.JUN_PALE, 1.7);
}

// juniper_3: multi-tipped juniper (~3.5 m tall, 3-4 distinct ragged upright spires with clear gaps)
function buildJuniper3(B, far) {
  if (far) {
    // 4 distinct diverging ragged spires = 12 tris!
    B.spike3([-0.38, -0.05,  0.18], [-0.58, 3.45,  0.26], 0.46, C.JUN_DARK, C.JUN_TIP, 0.2);
    B.spike3([ 0.38, -0.05, -0.16], [ 0.62, 3.15, -0.26], 0.46, C.JUN_DARK, C.JUN_PALE, 1.3);
    B.spike3([ 0.04, -0.05,  0.34], [ 0.12, 2.65,  0.64], 0.40, C.JUN_MID,  C.JUN_TIP, 2.4);
    B.spike3([-0.06, -0.05, -0.32], [-0.14, 2.90, -0.58], 0.40, C.JUN_DARK, C.JUN_PALE, 0.8);
    return;
  }
  // Open multi-stemmed woody foot
  B.stem([-0.08, -0.15,  0.04], [-0.36, 1.10,  0.16], 0.10, 0.05, 3, C.WOOD_DK, C.WOOD_MD, 0.1);
  B.stem([ 0.08, -0.15, -0.04], [ 0.36, 1.05, -0.14], 0.10, 0.05, 3, C.WOOD_DK, C.WOOD_MD, 1.2);
  B.stem([ 0.02, -0.15,  0.08], [ 0.08, 0.90,  0.32], 0.08, 0.04, 3, C.WOOD_DK, C.WOOD_MD, 2.1);

  // 4 distinct spire arms with visible air gaps between upper tips (14 tufts x 6 = 84 tris + 18 stem + 12 spikes = 114 <= 120)
  const tufts = [
    // Spire A (-x, tallest ~3.55 m)
    [-0.26, 0.55,  0.14, -0.44, 2.05,  0.22, 0.46, 0.35, C.JUN_DARK, C.JUN_MID, C.JUN_TIP],
    [-0.42, 1.45,  0.20, -0.56, 2.95,  0.26, 0.36, 0.34, C.JUN_DARK, C.JUN_MID, C.JUN_TIP],
    [-0.50, 2.25,  0.22, -0.62, 3.55,  0.28, 0.24, 0.32, C.JUN_MID,  C.JUN_TIP, C.JUN_PALE],
    // Spire B (+x, ~3.2 m)
    [ 0.26, 0.58, -0.12,  0.46, 2.00, -0.22, 0.46, 0.35, C.JUN_DARK, C.JUN_MID, C.JUN_TIP],
    [ 0.42, 1.40, -0.18,  0.58, 2.82, -0.28, 0.34, 0.34, C.JUN_DARK, C.JUN_MID, C.JUN_PALE],
    [ 0.52, 2.15, -0.24,  0.66, 3.25, -0.32, 0.22, 0.32, C.JUN_MID,  C.JUN_TIP, C.JUN_PALE],
    // Spire C (+z, ~2.7 m)
    [ 0.06, 0.52,  0.24,  0.12, 1.85,  0.52, 0.42, 0.36, C.JUN_DARK, C.JUN_MID, C.JUN_TIP],
    [ 0.10, 1.35,  0.44,  0.18, 2.68,  0.68, 0.28, 0.34, C.JUN_MID,  C.JUN_TIP, C.JUN_PALE],
    // Spire D (-z, ~2.95 m)
    [-0.06, 0.56, -0.22, -0.12, 1.95, -0.48, 0.42, 0.36, C.JUN_DARK, C.JUN_MID, C.JUN_TIP],
    [-0.10, 1.45, -0.42, -0.18, 2.92, -0.62, 0.28, 0.34, C.JUN_MID,  C.JUN_TIP, C.JUN_PALE],
    // Ragged outer side tufts
    [-0.58, 0.85,  0.02, -0.92, 1.90, -0.08, 0.28, 0.38, C.JUN_DARK, C.JUN_MID, C.JUN_PALE],
    [ 0.56, 0.90,  0.18,  0.90, 1.95,  0.34, 0.28, 0.38, C.JUN_DARK, C.JUN_MID, C.JUN_TIP],
    [ 0.0,  0.75,  0.0,   0.02, 2.20,  0.02, 0.36, 0.38, C.JUN_DARK, C.JUN_MID, C.JUN_MID],
    [-0.22, 1.15,  0.38, -0.42, 2.30,  0.62, 0.24, 0.36, C.JUN_MID,  C.JUN_TIP, C.JUN_PALE],
  ];
  tufts.forEach((t, i) => B.tuft([t[0], t[1], t[2]], [t[3], t[4], t[5]], t[6], t[7], 3, t[8], t[9], t[10], i * 0.8, 50 + i));
  B.spike3([-0.55, 2.75, 0.24], [-0.72, 3.45, 0.34], 0.13, C.JUN_TIP, C.JUN_PALE, 0.2);
  B.spike3([ 0.56, 2.55, -0.26],[ 0.74, 3.22, -0.38], 0.13, C.JUN_TIP, C.JUN_PALE, 1.4);
  B.spike3([ 0.14, 2.05, 0.56], [ 0.26, 2.75, 0.78], 0.13, C.JUN_TIP, C.JUN_PALE, 2.2);
  B.spike3([-0.14, 2.20, -0.52],[-0.26, 2.98, -0.72], 0.13, C.JUN_TIP, C.JUN_PALE, 0.9);
}

// juniper_4: wide and low sprawling juniper (~2.15 m tall, ~2.8 m wide), open woody base, ragged outer limbs
function buildJuniper4(B, far) {
  if (far) {
    // 4 wide sprawling ragged wedges = 12 tris!
    B.spike3([-0.55, -0.05,  0.22], [-1.18, 1.75,  0.42], 0.58, C.JUN_DARK, C.JUN_TIP, 0.3);
    B.spike3([ 0.52, -0.05, -0.18], [ 1.15, 1.85, -0.36], 0.58, C.JUN_DARK, C.JUN_PALE, 1.4);
    B.spike3([ 0.08, -0.05,  0.48], [ 0.22, 1.65,  1.10], 0.54, C.JUN_MID,  C.JUN_TIP, 2.5);
    B.spike3([-0.05, -0.05, -0.28], [ 0.06, 2.15, -0.55], 0.62, C.JUN_DARK, C.JUN_PALE, 0.9);
    return;
  }
  // Open spreading woody limbs near ground (18 tris)
  B.stem([0, -0.15, 0], [-0.62, 0.55,  0.22], 0.10, 0.05, 3, C.WOOD_DK, C.WOOD_MD, 0.2);
  B.stem([0, -0.15, 0], [ 0.60, 0.58, -0.18], 0.10, 0.05, 3, C.WOOD_DK, C.WOOD_MD, 1.3);
  B.stem([0, -0.15, 0], [ 0.10, 0.52,  0.58], 0.09, 0.04, 3, C.WOOD_DK, C.WOOD_MD, 2.4);

  // 15 wide ragged outward-and-upward tufts (90 tris) + 4 tips (12 tris) -> 120 tris max (let's use 14 tufts + 3 tips = 111 tris!)
  const tufts = [
    [-0.18, 0.42, -0.10, -0.25, 2.05, -0.20, 0.55, 0.38, C.JUN_DARK, C.JUN_MID, C.JUN_TIP],
    [ 0.24, 0.45,  0.08,  0.38, 1.92,  0.16, 0.50, 0.38, C.JUN_DARK, C.JUN_MID, C.JUN_PALE],
    [-0.56, 0.40,  0.20, -1.25, 1.52,  0.46, 0.44, 0.38, C.JUN_DARK, C.JUN_MID, C.JUN_TIP],
    [ 0.55, 0.42, -0.16,  1.28, 1.62, -0.38, 0.44, 0.38, C.JUN_DARK, C.JUN_MID, C.JUN_PALE],
    [ 0.08, 0.38,  0.48,  0.24, 1.48,  1.18, 0.42, 0.38, C.JUN_DARK, C.JUN_MID, C.JUN_TIP],
    [-0.12, 0.40, -0.46, -0.28, 1.58, -1.12, 0.42, 0.38, C.JUN_DARK, C.JUN_MID, C.JUN_PALE],
    [-0.62, 0.36, -0.42, -1.20, 1.32, -0.82, 0.38, 0.40, C.JUN_DARK, C.JUN_MID, C.JUN_TIP],
    [ 0.62, 0.36,  0.44,  1.18, 1.35,  0.84, 0.38, 0.40, C.JUN_DARK, C.JUN_MID, C.JUN_PALE],
    [-0.45, 0.85,  0.16, -0.88, 1.92,  0.30, 0.32, 0.36, C.JUN_MID,  C.JUN_TIP, C.JUN_PALE],
    [ 0.46, 0.88, -0.12,  0.86, 1.98, -0.24, 0.32, 0.36, C.JUN_MID,  C.JUN_TIP, C.JUN_PALE],
    [ 0.06, 0.82,  0.36,  0.14, 1.82,  0.76, 0.30, 0.36, C.JUN_MID,  C.JUN_TIP, C.JUN_TIP],
    [-0.08, 0.90, -0.32, -0.16, 2.08, -0.68, 0.30, 0.36, C.JUN_MID,  C.JUN_TIP, C.JUN_PALE],
    [-0.95, 0.55,  0.02, -1.48, 1.15,  0.06, 0.28, 0.40, C.JUN_DARK, C.JUN_MID, C.JUN_TIP],
    [ 0.92, 0.55,  0.06,  1.45, 1.18,  0.12, 0.28, 0.40, C.JUN_DARK, C.JUN_MID, C.JUN_PALE],
  ];
  tufts.forEach((t, i) => B.tuft([t[0], t[1], t[2]], [t[3], t[4], t[5]], t[6], t[7], 3, t[8], t[9], t[10], i * 0.9, 70 + i));
  B.spike3([-0.22, 1.45, -0.16], [-0.30, 2.22, -0.24], 0.16, C.JUN_TIP, C.JUN_PALE, 0.4);
  B.spike3([ 0.34, 1.38,  0.14], [ 0.48, 2.08,  0.22], 0.15, C.JUN_TIP, C.JUN_PALE, 1.5);
  B.spike3([-0.82, 1.05,  0.32], [-1.32, 1.68,  0.52], 0.15, C.JUN_TIP, C.JUN_PALE, 2.6);
}

// ============================================================================
// HEATHER (heather_1..3, 1.5..3 m across, ~0.5 m high, uneven, NEVER a smooth mound;
// max 60 tris; _far <= 12 tris)
// Mid-October: brown-russet with a little dull purple.
// ============================================================================
function buildHeather(B, variant, far) {
  const seed = 100 + variant * 37;
  // Variant radii: heather_1 (~1.7 m), heather_2 (~2.4 m), heather_3 (~2.9 m)
  const rad = [0.85, 1.20, 1.45][variant - 1];

  if (far) {
    // 4 uneven low 3-sided hummock cushions (4 * 3 = 12 tris!) in brown + dull purple
    const pts = [
      [-rad * 0.42,  rad * 0.18, rad * 0.62, 0.44, C.HTH_BRN1, C.HTH_PURP],
      [ rad * 0.38, -rad * 0.22, rad * 0.58, 0.50, C.HTH_BRN2, C.HTH_MAUV],
      [ rad * 0.08,  rad * 0.42, rad * 0.52, 0.36, C.HTH_BASE, C.HTH_BRN2],
      [-rad * 0.22, -rad * 0.44, rad * 0.54, 0.40, C.HTH_BASE, C.HTH_PURP],
    ];
    pts.forEach(([x, z, r, h, c0, c1], i) => {
      B.spike3([x, -0.05, z], [x + (hash(i, seed) - 0.5) * 0.18, h, z + (hash(i + 5, seed) - 0.5) * 0.18], r, c0, c1, i * 1.1 + variant);
    });
    return;
  }

  // Near: 9 uneven, lumpy, low shaggy heather cushions (9 * 6 = 54 tris <= 60!)
  // Varied heights (0.24..0.54 m), notched uneven outline, spent brown with patches of dull purple
  const sub = [
    [-0.45,  0.18, 0.48, 0.38, 0.44, C.HTH_BASE, C.HTH_BRN2],
    [ 0.38, -0.22, 0.52, 0.46, 0.48, C.HTH_BRN1, C.HTH_PURP],
    [ 0.02,  0.42, 0.42, 0.34, 0.38, C.HTH_BASE, C.HTH_MAUV],
    [-0.24, -0.44, 0.46, 0.40, 0.42, C.HTH_BASE, C.HTH_BRN2],
    [ 0.58,  0.26, 0.38, 0.32, 0.36, C.HTH_BRN1, C.HTH_BRN2],
    [-0.60, -0.18, 0.36, 0.30, 0.34, C.HTH_BASE, C.HTH_PURP],
    [ 0.08, -0.04, 0.50, 0.52, 0.46, C.HTH_BRN1, C.HTH_PURP],
    [-0.14,  0.16, 0.40, 0.44, 0.38, C.HTH_BRN1, C.HTH_MAUV],
    [ 0.32,  0.48, 0.34, 0.28, 0.32, C.HTH_BASE, C.HTH_BRN2],
  ];
  sub.forEach(([ux, uz, rrx, h, rrz, c0, c1], i) => {
    const rot = variant * 1.15;
    const cr = Math.cos(rot), sr = Math.sin(rot);
    const x = (ux * cr - uz * sr) * rad;
    const z = (ux * sr + uz * cr) * rad;
    const j = 0.85 + hash(i, seed) * 0.30;
    const cy = h * j * 0.48;
    B.pad(x, cy, z, rrx * rad * j, h * j * 0.85, rrz * rad * j, 3, c0, c1, seed + i * 11, (hash(i + 2, seed) - 0.5) * 0.18, (hash(i + 5, seed) - 0.5) * 0.18);
  });
}

// ============================================================================
// MOOR GRASS (moorgrass_1..2, tussocks 0.8 m high, blades bending outward;
// max 40 tris; _far <= 12 tris)
// ============================================================================
function buildMoorgrass(B, variant, far) {
  const seed = 200 + variant * 41;
  if (far) {
    // 4 outward-flaring pale yellow 3-sided blade fans (4 * 3 = 12 tris!)
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + variant * 0.6;
      const spread = 0.52 + (hash(i, seed) - 0.5) * 0.14;
      const h = 0.72 + hash(i + 5, seed) * 0.14;
      B.spike3([Math.cos(a) * 0.08, -0.04, Math.sin(a) * 0.08], [Math.cos(a) * spread, h, Math.sin(a) * spread], 0.24, C.GRS_BASE, C.GRS_TIP, a);
    }
    return;
  }

  // Near: 13 outward-bending slender 3-sided blades (13 * 3 = 39 tris <= 40!)
  // Inner blades rise steep (~0.82 m), outer blades arch/splay wide outward (~0.55..0.75 m high, ~0.75 m radius)
  const count = 13;
  for (let i = 0; i < count; i++) {
    const outer = i >= 4;
    const a = (i / (outer ? 9 : 4)) * Math.PI * 2 + (outer ? 0.35 : 0) + variant * 0.8 + (hash(i, seed) - 0.5) * 0.28;
    const rBase = outer ? 0.12 : 0.04;
    const spread = outer ? (0.58 + hash(i + 10, seed) * 0.28) : (0.22 + hash(i + 10, seed) * 0.16);
    const h = outer ? (0.48 + hash(i + 20, seed) * 0.26) : (0.72 + hash(i + 20, seed) * 0.14);
    const thick = outer ? 0.11 : 0.12;
    const bx = Math.cos(a) * rBase;
    const bz = Math.sin(a) * rBase;
    const tx = Math.cos(a) * spread;
    const tz = Math.sin(a) * spread;
    const tipCol = (i % 3 === 0) ? C.GRS_GOLD : C.GRS_TIP;
    B.spike3([bx, -0.04, bz], [tx, h, tz], thick, outer ? C.GRS_BASE : C.GRS_MID, tipCol, a);
  }
}

// ============================================================================
// BROOM (broom_1: bush of thin upright green rods, 1.8 m; max 90 tris; _far <= 12 tris)
// ============================================================================
function buildBroom(B, far) {
  const seed = 301;
  if (far) {
    // 4 upright diverging slender green wedges = 12 tris!
    const rods = [
      [-0.12,  0.08, -0.45, 1.72,  0.28, 0.24],
      [ 0.14, -0.06,  0.50, 1.82, -0.22, 0.24],
      [ 0.04,  0.14,  0.16, 1.62,  0.52, 0.22],
      [-0.08, -0.14, -0.20, 1.76, -0.48, 0.22],
    ];
    rods.forEach(([x0, z0, x1, h, z1, r], i) => {
      B.spike3([x0, -0.05, z0], [x1, h, z1], r, C.BRM_DK, i & 1 ? C.BRM_TIP : C.BRM_MID, i * 1.1);
    });
    return;
  }

  // Near: 28 thin upright/slightly fanning green switchy rods (28 * 3 = 84 tris <= 90!)
  // Rising from a compact woody crown at y=0 to 1.2..1.88 m
  const count = 28;
  for (let i = 0; i < count; i++) {
    const ring = i < 8 ? 0 : (i < 18 ? 1 : 2);
    const a = (i * 2.39996) + (hash(i, seed) - 0.5) * 0.25; // golden-angle spiral distribution
    const r0 = ring === 0 ? 0.08 : (ring === 1 ? 0.18 : 0.26);
    const splay = ring === 0 ? 0.22 : (ring === 1 ? 0.52 : 0.82);
    const h = (ring === 0 ? 1.68 : (ring === 1 ? 1.48 : 1.18)) + (hash(i + 15, seed) - 0.4) * 0.34;
    const thick = 0.062 + hash(i + 25, seed) * 0.025;
    const bx = Math.cos(a) * r0;
    const bz = Math.sin(a) * r0;
    const tx = Math.cos(a) * (r0 + splay * (0.75 + hash(i + 35, seed) * 0.45));
    const tz = Math.sin(a) * (r0 + splay * (0.75 + hash(i + 35, seed) * 0.45));
    const baseC = ring === 2 ? C.BRM_BASE : C.BRM_DK;
    const tipC = (i % 3 === 0) ? C.BRM_TIP : C.BRM_MID;
    B.spike3([bx, -0.05, bz], [tx, h, tz], thick, baseC, tipC, a);
  }
}

// ============================================================================
// YOUNG BIRCHES (birch_young_1..2: 4 m, white stem, sparse yellow leaves as small solid shapes;
// max 120 tris; _far <= 12 tris)
// ============================================================================
function buildBirch(B, variant, far) {
  const seed = 400 + variant * 53;
  const leanX = variant === 1 ? 0.22 : -0.32;
  const leanZ = variant === 1 ? -0.10 : 0.18;

  if (far) {
    // Slender white stem (3 tris) + 3 small solid golden-yellow leaf spires (9 tris) = 12 tris!
    B.spike3([0, -0.1, 0], [leanX, 3.85, leanZ], 0.11, C.BRC_DARK, C.BRC_WHT, 0.3);
    B.spike3([leanX * 0.65 - 0.38, 1.95, leanZ * 0.6 + 0.15], [leanX * 0.8 - 0.48, 3.10, leanZ * 0.8 + 0.22], 0.50, C.BRC_Y3, C.BRC_Y1, 0.5);
    B.spike3([leanX * 0.70 + 0.36, 2.20, leanZ * 0.7 - 0.18], [leanX * 0.9 + 0.46, 3.40, leanZ * 0.9 - 0.24], 0.48, C.BRC_Y3, C.BRC_Y2, 1.6);
    B.spike3([leanX * 0.85, 2.85, leanZ * 0.85], [leanX * 1.05, 4.15, leanZ * 1.05], 0.52, C.BRC_Y1, C.BRC_Y2, 2.4);
    return;
  }

  // Near: curved 3-sided white stem (3 segments = 18 tris) + 5 thin upper forks (15 tris) = 33 tris
  const p0 = [0, -0.15, 0];
  const p1 = [leanX * 0.35, 1.35, leanZ * 0.35];
  const p2 = [leanX * 0.75, 2.65, leanZ * 0.75];
  const p3 = [leanX * 1.05, 3.92, leanZ * 1.05];

  B.stem(p0, p1, 0.085, 0.062, 3, C.BRC_DARK, C.BRC_WHT, 0.2);
  B.stem(p1, p2, 0.062, 0.042, 3, C.BRC_WHT, C.BRC_WHT, 0.5);
  B.stem(p2, p3, 0.042, 0.018, 3, C.BRC_WHT, C.BRC_GRY, 0.8);

  // 5 thin white-grey ascending side branches so EVERY leaf cluster is visibly attached!
  const b1 = [p1[0] - 0.56, 2.38, p1[2] + 0.32];
  const b2 = [p1[0] + 0.48, 2.25, p1[2] - 0.30];
  const b3 = [p2[0] + 0.58, 3.36, p2[2] + 0.26];
  const b4 = [p2[0] - 0.42, 3.42, p2[2] - 0.44];
  const b5 = [p2[0] + 0.14, 3.55, p2[2] + 0.48];
  B.spike3(p1, b1, 0.032, C.BRC_WHT, C.BRC_GRY, 0.4);
  B.spike3(p1, b2, 0.030, C.BRC_WHT, C.BRC_GRY, 1.2);
  B.spike3(p2, b3, 0.028, C.BRC_WHT, C.BRC_GRY, 1.9);
  B.spike3(p2, b4, 0.026, C.BRC_WHT, C.BRC_GRY, 2.6);
  B.spike3(p2, b5, 0.024, C.BRC_WHT, C.BRC_GRY, 0.9);

  const mid = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

  // 13 sparse small solid October yellow leaf clusters attached directly at branch tips/midpoints (13 * 6 = 78 tris -> 111 tris <= 120!)
  const leaves = [
    [...b1, 0.34, 0.28, 0.30, C.BRC_Y3, C.BRC_Y1],
    [...mid(p1, b1, 0.62), 0.28, 0.24, 0.26, C.BRC_Y3, C.BRC_Y2],
    [...b2, 0.32, 0.26, 0.28, C.BRC_Y3, C.BRC_Y1],
    [...mid(p1, b2, 0.65), 0.26, 0.22, 0.24, C.BRC_Y1, C.BRC_Y2],
    [...b3, 0.35, 0.28, 0.32, C.BRC_Y3, C.BRC_Y2],
    [...mid(p2, b3, 0.58), 0.28, 0.24, 0.26, C.BRC_Y3, C.BRC_Y1],
    [...b4, 0.32, 0.26, 0.30, C.BRC_Y3, C.BRC_Y1],
    [...mid(p2, b4, 0.62), 0.26, 0.22, 0.24, C.BRC_Y1, C.BRC_Y2],
    [...b5, 0.30, 0.25, 0.28, C.BRC_Y3, C.BRC_Y2],
    [p3[0], p3[1] + 0.06, p3[2], 0.36, 0.30, 0.34, C.BRC_Y1, C.BRC_Y2],
    [...mid(p2, p3, 0.72), 0.30, 0.24, 0.28, C.BRC_Y3, C.BRC_Y1],
    [p3[0] - 0.16, p3[1] - 0.18, p3[2] + 0.12, 0.26, 0.22, 0.24, C.BRC_Y3, C.BRC_Y2],
    [p3[0] + 0.16, p3[1] - 0.22, p3[2] - 0.10, 0.26, 0.22, 0.24, C.BRC_Y1, C.BRC_Y2],
  ];
  leaves.forEach(([x, y, z, rx, ry, rz, c0, c1], i) => {
    B.pad(x, y, z, rx, ry, rz, 3, c0, c1, seed + i * 7, (hash(i, seed) - 0.5) * 0.28, (hash(i + 3, seed) - 0.5) * 0.28);
  });
}

// ============================================================================
// LONE PINE (pine_lone: crooked Scots pine, 8 m; max 120 tris; _far <= 12 tris)
// ============================================================================
function buildPineLone(B, far) {
  if (far) {
    // Crooked trunk (3 tris) + 3 flat-topped dark blue-green needle wedges (9 tris) = 12 tris!
    B.spike3([0, -0.2, 0], [0.65, 7.2, -0.25], 0.30, C.PIN_LOW, C.PIN_UP, 0.3);
    B.spike3([0.55, 5.4, -0.22], [0.65, 8.15, -0.28], 2.15, C.PIN_DK, C.PIN_HI, 0.4);
    B.spike3([-0.75, 4.9, 0.45], [-1.35, 6.65, 0.72], 1.55, C.PIN_DK, C.PIN_MID, 1.5);
    B.spike3([ 1.45, 5.2, -0.65], [ 2.05, 7.05, -0.95], 1.50, C.PIN_DK, C.PIN_HI, 2.6);
    return;
  }

  // Near: crooked 4-segment Scots pine trunk (3-sided: 4 * 6 = 24 tris), grey-brown lower -> russet-orange upper
  const p0 = [0, -0.25, 0];
  const p1 = [0.28, 2.0, -0.08];
  const p2 = [-0.10, 4.1, 0.14];
  const p3 = [0.42, 5.8, -0.15];
  const p4 = [0.68, 7.2, -0.28];

  B.stem(p0, p1, 0.28, 0.22, 3, C.PIN_LOW, C.PIN_LOW, 0.2);
  B.stem(p1, p2, 0.22, 0.17, 3, C.PIN_LOW, C.PIN_UP, 0.5);
  B.stem(p2, p3, 0.17, 0.12, 3, C.PIN_UP,  C.PIN_UP, 0.8);
  B.stem(p3, p4, 0.12, 0.06, 3, C.PIN_UP,  C.PIN_UP, 1.1);

  // 4 crooked bare spreading limbs (4 * 3 = 12 tris -> 36 tris total for wood)
  const l1 = [-1.65, 5.55,  0.85];
  const l2 = [ 2.10, 6.10, -0.95];
  const l3 = [-0.85, 6.65, -1.45];
  const l4 = [ 1.25, 6.85,  1.25];
  B.spike3(p2, l1, 0.10, C.PIN_UP, C.PIN_UP, 0.3);
  B.spike3(p3, l2, 0.09, C.PIN_UP, C.PIN_UP, 1.4);
  B.spike3(p3, l3, 0.08, C.PIN_UP, C.PIN_UP, 2.2);
  B.spike3(p4, l4, 0.07, C.PIN_UP, C.PIN_UP, 0.9);

  // 7 flat-topped irregular umbrella pine foliage pads (7 * 10 = 70 tris -> 106 tris <= 120!)
  const pads = [
    // [cx, cy, cz, rx, ry, rz, cBot, cTop]
    [ 0.65, 7.65, -0.25, 1.85, 0.82, 1.65, C.PIN_DK, C.PIN_HI],
    [-1.45, 5.85,  0.82, 1.45, 0.68, 1.25, C.PIN_DK, C.PIN_MID],
    [ 1.95, 6.35, -0.90, 1.50, 0.72, 1.30, C.PIN_DK, C.PIN_HI],
    [-0.82, 6.95, -1.35, 1.35, 0.65, 1.20, C.PIN_DK, C.PIN_MID],
    [ 1.18, 7.05,  1.15, 1.25, 0.62, 1.15, C.PIN_DK, C.PIN_HI],
    [-0.35, 7.25,  0.35, 1.15, 0.60, 1.05, C.PIN_DK, C.PIN_MID],
    [ 0.85, 8.05, -0.10, 1.05, 0.55, 0.95, C.PIN_MID, C.PIN_HI],
  ];
  pads.forEach(([x, y, z, rx, ry, rz, c0, c1], i) => {
    B.pad(x, y, z, rx, ry, rz, 5, c0, c1, 500 + i * 11, (i & 1 ? 0.08 : -0.06), 0.05);
  });
}

// ============================================================================
// HEATH STONE (heath_stone: rounded glacial erratic boulder with lichen, max 50 tris)
// ============================================================================
function buildHeathStone(THREE) {
  // Smooth-shaded deformed glacial erratic boulder (3 rings x 8 sides = 48 tris <= 50!)
  const sides = 8;
  const rx = 0.95, ry = 0.72, rz = 0.74;
  const verts = [];
  const vNorms = [];
  const rings = [
    { y: -0.35, scale: 0.98 },
    { y:  0.18, scale: 1.04 },
    { y:  0.64, scale: 0.82 },
    { y:  0.96, scale: 0.42 },
  ];

  // Center top vertex
  const topV = [0.06, 1.08, -0.04];

  for (let r = 0; r < rings.length; r++) {
    const rg = rings[r];
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * Math.PI * 2;
      const w = 0.88 + 0.24 * hash(i * 11 + r * 3, 601);
      const x = Math.cos(a) * rx * rg.scale * w + (r === 2 ? 0.06 : 0);
      const z = -Math.sin(a) * rz * rg.scale * w;
      const y = rg.y + (hash(i * 17 + r * 7, 607) - 0.5) * 0.09;
      verts.push([x, y, z]);
    }
  }
  const topIdx = verts.length;
  verts.push(topV);

  const tris = [];
  // 2 lower bands (2 * 16 = 32 tris) + 1 upper cap to topV? Wait: 3 bands = 48 tris!
  // Let's use 3 rings (rings[0], rings[1], rings[2]) + topIdx = 2 * 16 + 8 = 40 tris (strictly <= 50!)
  // Wait: let's rebuild cleanly with 3 rings + topIdx = 40 tris!
  verts.length = 0;
  const r3 = [
    { y: -0.35, scale: 0.96 },
    { y:  0.22, scale: 1.05 },
    { y:  0.74, scale: 0.72 },
  ];
  for (let r = 0; r < 3; r++) {
    const rg = r3[r];
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * Math.PI * 2;
      const w = 0.86 + 0.26 * hash(i * 11 + r * 5, 601);
      const x = Math.cos(a) * rx * rg.scale * w + (r === 2 ? 0.05 : 0);
      const z = -Math.sin(a) * rz * rg.scale * w;
      const y = rg.y + (hash(i * 17 + r * 7, 607) - 0.5) * 0.08;
      verts.push([x, y, z]);
    }
  }
  const tIdx = verts.length;
  verts.push([0.05, 1.04, -0.04]);

  for (let r = 0; r < 2; r++) {
    for (let i = 0; i < sides; i++) {
      const j = (i + 1) % sides;
      const a = r * sides + i, b = r * sides + j;
      const c = (r + 1) * sides + j, d = (r + 1) * sides + i;
      tris.push([a, b, c], [a, c, d]);
    }
  }
  for (let i = 0; i < sides; i++) {
    const j = (i + 1) % sides;
    tris.push([2 * sides + i, 2 * sides + j, tIdx]);
  }

  // Smooth vertex normals for rounded glacial granite
  const accN = verts.map(() => [0, 0, 0]);
  for (const [i0, i1, i2] of tris) {
    const a = verts[i0], b = verts[i1], c = verts[i2];
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
    const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    for (const k of [i0, i1, i2]) { accN[k][0] += nx; accN[k][1] += ny; accN[k][2] += nz; }
  }
  for (const n of accN) {
    const l = Math.hypot(n[0], n[1], n[2]) || 1;
    n[0] /= l; n[1] /= l; n[2] /= l;
    vNorms.push(n);
  }

  const cDk = new THREE.Color(C.STN_DK);
  const cMd = new THREE.Color(C.STN_MD);
  const cLt = new THREE.Color(C.STN_LT);
  const cL1 = new THREE.Color(C.LICHEN1);
  const cL2 = new THREE.Color(C.LICHEN2);
  const tmp = new THREE.Color();

  const pos = [], nor = [], col = [];
  for (const [i0, i1, i2] of tris) {
    for (const vi of [i0, i1, i2]) {
      const p = verts[vi], n = vNorms[vi];
      const h = hash(Math.round(p[0] * 10) + 13, Math.round(p[2] * 10) + 29);
      tmp.copy(p[1] < 0.15 ? cDk : (h > 0.5 ? cLt : cMd));
      // Pale green-yellow lichen patches on upper/sunlit faces
      if (n[1] > 0.35 && p[1] > 0.32) {
        const lich = hash(Math.round(p[0] * 7) + 41, Math.round(p[2] * 7) + 17);
        if (lich > 0.32) {
          tmp.lerp(lich > 0.68 ? cL2 : cL1, 0.58 * Math.min(1, (n[1] - 0.3) * 1.6));
        }
      }
      pos.push(p[0], p[1], p[2]);
      nor.push(n[0], n[1], n[2]);
      col.push(tmp.r, tmp.g, tmp.b);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
}

export function buildHeathGeo(THREE, name) {
  if (name === 'heath_stone') return buildHeathStone(THREE);

  const B = makePlantBuilder(THREE);
  const far = /_far$/.test(name);
  const base = name.replace(/_far$/, '');

  if (base === 'juniper_1') buildJuniper1(B, far);
  else if (base === 'juniper_2') buildJuniper2(B, far);
  else if (base === 'juniper_3') buildJuniper3(B, far);
  else if (base === 'juniper_4') buildJuniper4(B, far);
  else if (base === 'heather_1') buildHeather(B, 1, far);
  else if (base === 'heather_2') buildHeather(B, 2, far);
  else if (base === 'heather_3') buildHeather(B, 3, far);
  else if (base === 'moorgrass_1') buildMoorgrass(B, 1, far);
  else if (base === 'moorgrass_2') buildMoorgrass(B, 2, far);
  else if (base === 'broom_1') buildBroom(B, far);
  else if (base === 'birch_young_1') buildBirch(B, 1, far);
  else if (base === 'birch_young_2') buildBirch(B, 2, far);
  else if (base === 'pine_lone') buildPineLone(B, far);
  else throw new Error('Unknown heath piece: ' + name);

  return B.finish();
}
