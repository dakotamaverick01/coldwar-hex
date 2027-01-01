/* Salang road (south of the tunnel), Afghanistan — October 1985 (Autumn Forge).
   Preview in neon/salang.html.
   Exports SALANG_LIMITS, SALANG_NAMES, buildSalangGeo(THREE, name, variant = 0).
   Metres, true sizes, y up, ground at y = 0, origin in the middle of the base.
   People, animals, and doors face +z.
   One BufferGeometry per name with position, normal, color (no uv), never indexed, outward-wound faces.
   Muted, dusty October 1985 palette; no writing, no flags, no emblems, no company names.
   For people, variants 0..3 change only the colors of clothes and hats. */

export const SALANG_LIMITS = {
  // Part 1: The village on the slope
  house_af_a: 240,
  house_af_a_far: 40,
  house_af_b: 280,
  house_af_b_far: 40,
  house_af_c: 260,
  house_af_c_far: 40,
  tower_house_af: 300,
  tower_house_af_far: 40,
  mosque_village: 320,
  mosque_village_far: 40,
  teahouse_road: 300,
  teahouse_road_far: 40,
  house_af_ruin_a: 260,
  house_af_ruin_b: 260,
  watermill_af: 200,
  wall_mud_6: 40,
  terrace_wall_12: 80,
  fruit_drying: 60,
  hay_stack_af: 40,
  firewood_af: 50,
  well_af: 60,
};

export const SALANG_NAMES = Object.keys(SALANG_LIMITS);

// Muted, dusty Salang valley palette (October 1985)
// Houses use warm sandy mud-brick tones lighter/warmer than grey-brown mountain rock.
const C = {
  // Mud-brick & plaster walls
  MUD_LIGHT: 0xcab08a,
  MUD_MAIN: 0xbd9f78,
  MUD_WARM: 0xc6a57c,
  MUD_DARK: 0xa48864,
  MUD_ROOF: 0x9b8668,
  MUD_PARAPET: 0xd1ba96,
  MUD_SHADOW: 0x5c4c3a,     // crisp under-eave shadow line

  // Fieldstone & rock foundations
  STONE_LIGHT: 0x7e776c,
  STONE_MAIN: 0x6c665d,
  STONE_DARK: 0x57524b,
  STONE_DEEP: 0x45413b,

  // Timber, doors, windows
  WOOD_LIGHT: 0x7c6044,
  WOOD_MAIN: 0x624a34,
  WOOD_DARK: 0x473524,
  DOOR_DARK: 0x2a1f16,
  WIN_VOID: 0x1b1714,

  // Village props & teahouse
  CARPET_RED: 0x803730,
  CARPET_OCHRE: 0x9e7a3c,
  CARPET_BLUE: 0x334252,
  AWNING: 0xcbc1a8,
  AWNING_D: 0xafa48c,
  BRASS: 0xb29244,
  BRASS_D: 0x886e30,
  STRAW: 0xb49c64,
  STRAW_D: 0x947e4c,
  APRICOT: 0xc27834,
  MULBERRY_DRY: 0x7a5c3a,
  MAT: 0xa4926c,
  WATER: 0x4e6e78,
  WATER_FOAM: 0x9db4ba,
  ROPE: 0x9c8862,
  BUCKET: 0x5a4c3e,
  RUBBLE: 0x86745c,
  SOOT: 0x2c2926,
};

// ============================================================================
// GEOMETRY BUILDER (Outward-wound, flat-shaded vertex colors, no UV)
// ============================================================================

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

  function quad(a, b, c, d, hex) {
    tri(a, b, c, hex);
    tri(a, c, d, hex);
  }

  // Outward-wound axis-aligned box from y0 to y0 + sy
  function box(cx, y0, cz, sx, sy, sz, hex, skipBottom = false, skipTop = false) {
    const x0 = cx - sx / 2, x1 = cx + sx / 2, y1 = y0 + sy, z0 = cz - sz / 2, z1 = cz + sz / 2;
    quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], hex); // +z
    quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], hex); // -z
    quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], hex); // +x
    quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], hex); // -x
    if (!skipTop) quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], hex); // +y
    if (!skipBottom) quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], hex); // -y
  }

  // Outward-wound tapered box (battered walls: bottom sx0 x sz0 at y0, top sx1 x sz1 at y0 + sy)
  function taperBox(cx, y0, cz, sx0, sz0, sx1, sz1, sy, hex, skipBottom = false, skipTop = false) {
    const y1 = y0 + sy;
    const bx0 = cx - sx0 / 2, bx1 = cx + sx0 / 2, bz0 = cz - sz0 / 2, bz1 = cz + sz0 / 2;
    const tx0 = cx - sx1 / 2, tx1 = cx + sx1 / 2, tz0 = cz - sz1 / 2, tz1 = cz + sz1 / 2;
    quad([bx0, y0, bz1], [bx1, y0, bz1], [tx1, y1, tz1], [tx0, y1, tz1], hex); // +z
    quad([bx1, y0, bz0], [bx0, y0, bz0], [tx0, y1, tz0], [tx1, y1, tz0], hex); // -z
    quad([bx1, y0, bz1], [bx1, y0, bz0], [tx1, y1, tz0], [tx1, y1, tz1], hex); // +x
    quad([bx0, y0, bz0], [bx0, y0, bz1], [tx0, y1, tz1], [tx0, y1, tz0], hex); // -x
    if (!skipTop) quad([tx0, y1, tz1], [tx1, y1, tz1], [tx1, y1, tz0], [tx0, y1, tz0], hex); // +y
    if (!skipBottom) quad([bx0, y0, bz0], [bx1, y0, bz0], [bx1, y0, bz1], [bx0, y0, bz1], hex); // -y
  }

  // Outward-wound rotated box centered at (cx, cy, cz), Euler Z then X then Y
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

  // Outward-wound tapered elliptical frustum along Y
  function ellipY(cx, y0, cz, rx0, rz0, rx1, rz1, h, n, hex, capTop = true, capBot = false, tiltZ = 0, shiftZ = 0) {
    const y1 = y0 + h;
    const step = Math.PI * 2 / n;
    const cz1 = cz + shiftZ + Math.sin(tiltZ) * h;
    for (let i = 0; i < n; i++) {
      const a0 = i * step, a1 = (i + 1) * step;
      const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
      const p00 = [cx + rx0 * c0, y0, cz + rz0 * s0];
      const p10 = [cx + rx0 * c1, y0, cz + rz0 * s1];
      const p11 = [cx + rx1 * c1, y1, cz1 + rz1 * s1];
      const p01 = [cx + rx1 * c0, y1, cz1 + rz1 * s0];
      quad(p10, p00, p01, p11, hex);
      if (capTop && (rx1 > 1e-4 || rz1 > 1e-4)) tri([cx, y1, cz1], p11, p01, hex);
      if (capBot && (rx0 > 1e-4 || rz0 > 1e-4)) tri([cx, y0, cz], p00, p10, hex);
    }
  }

  // Outward-wound tapered tube connecting 3D points a -> b with n sides
  function limb(a, b, rA, rB, n, hex, capA = false, capB = true) {
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
    const len = Math.hypot(dx, dy, dz);
    if (len < 1e-5) return;
    const ux = dx / len, uy = dy / len, uz = dz / len;
    let rx, ry, rz;
    if (Math.abs(uy) < 0.9) { rx = -uz; ry = 0; rz = ux; }
    else { rx = 1; ry = 0; rz = 0; }
    const rl = Math.hypot(rx, ry, rz);
    rx /= rl; ry /= rl; rz /= rl;
    const sx = uy * rz - uz * ry, sy = uz * rx - ux * rz, sz = ux * ry - uy * rx;
    const step = Math.PI * 2 / n;
    const ringA = [], ringB = [];
    for (let i = 0; i < n; i++) {
      const ang = i * step, ca = Math.cos(ang), sa = Math.sin(ang);
      ringA.push([a[0] + (rx * ca + sx * sa) * rA, a[1] + (ry * ca + sy * sa) * rA, a[2] + (rz * ca + sz * sa) * rA]);
      ringB.push([b[0] + (rx * ca + sx * sa) * rB, b[1] + (ry * ca + sy * sa) * rB, b[2] + (rz * ca + sz * sa) * rB]);
    }
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      quad(ringA[j], ringA[i], ringB[i], ringB[j], hex);
      if (capA && rA > 1e-4) tri(a, ringA[i], ringA[j], hex);
      if (capB && rB > 1e-4) tri(b, ringB[j], ringB[i], hex);
    }
  }

  // Outward-wound cylinder along X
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

  // Outward-wound cylinder along Z
  function cylZ(cx, cy, cz, r0, r1, len, n, hex, capFront = true, capBack = true) {
    const z0 = cz - len / 2, z1 = cz + len / 2;
    const step = Math.PI * 2 / n;
    for (let i = 0; i < n; i++) {
      const a0 = i * step, a1 = (i + 1) * step;
      const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
      const p00 = [cx + r0 * c0, cy + r0 * s0, z0];
      const p10 = [cx + r0 * c1, cy + r0 * s1, z0];
      const p11 = [cx + r1 * c1, cy + r1 * s1, z1];
      const p01 = [cx + r1 * c0, cy + r1 * s0, z1];
      quad(p00, p10, p11, p01, hex);
      if (capFront && r1 > 1e-4) tri([cx, cy, z1], p01, p11, hex);
      if (capBack && r0 > 1e-4) tri([cx, cy, z0], p10, p00, hex);
    }
  }

  // Outward-facing flat panel on +/-Z plane
  function panelZ(cx, cy, z, sx, sy, dirZ, hex) {
    const x0 = cx - sx / 2, x1 = cx + sx / 2, y0 = cy - sy / 2, y1 = cy + sy / 2;
    if (dirZ > 0) quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], hex);
    else quad([x1, y0, z], [x0, y0, z], [x0, y1, z], [x1, y1, z], hex);
  }

  // Outward-facing flat panel on +/-X plane
  function panelX(x, cy, cz, sy, sz, dirX, hex) {
    const y0 = cy - sy / 2, y1 = cy + sy / 2, z0 = cz - sz / 2, z1 = cz + sz / 2;
    if (dirX > 0) quad([x, y0, z1], [x, y0, z0], [x, y1, z0], [x, y1, z1], hex);
    else quad([x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0], hex);
  }

  // Transform wrapper: apply rotation around Y and translation (ox, oy, oz)
  function transformed(ox, oy, oz, ry, fn) {
    const startIdx = pos.length;
    fn();
    if (ry === 0 && ox === 0 && oy === 0 && oz === 0) return;
    const cy = Math.cos(ry), sy = Math.sin(ry);
    for (let i = startIdx; i < pos.length; i += 3) {
      const x = pos[i], y = pos[i + 1], z = pos[i + 2];
      pos[i] = ox + x * cy + z * sy;
      pos[i + 1] = oy + y;
      pos[i + 2] = oz - x * sy + z * cy;
      const nx = nor[i], nz = nor[i + 2];
      nor[i] = nx * cy + nz * sy;
      nor[i + 2] = -nx * sy + nz * cy;
    }
  }

  function finish() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    return g;
  }

  return { tri, quad, box, taperBox, rotBox, ellipY, limb, cylX, cylZ, panelZ, panelX, transformed, finish };
}

// ============================================================================
// PART 1: THE VILLAGE ON THE SLOPE
// ============================================================================

// Stone foundation plinth going 4 m below y = 0 on all sides (for steep slopes)
function addFoundation(b, cx, cz, sx, sz, detailed = true) {
  // Lower main stone base: -4.0 to -0.35 (slightly wider at bottom for solidity)
  b.taperBox(cx, -4.0, cz, sx + 0.35, sz + 0.35, sx + 0.14, sz + 0.14, 3.65, C.STONE_DARK, true, true);
  // Upper stone plinth course: -0.35 to +0.35
  b.box(cx, -0.35, cz, sx + 0.16, 0.70, sz + 0.16, C.STONE_MAIN, true, false);
  if (detailed) {
    // Stepped stone corner quoins / ledge accents so foundation reads as dry-laid stone
    b.box(cx, -1.65, cz, sx + 0.28, 0.22, sz + 0.28, C.STONE_LIGHT, true, false);
  }
}

// Flat mud-brick roof with crisp shadow band under eave, projecting roof lip, and raised parapet edge
function addFlatRoof(b, cx, yEave, cz, sx, sz, wallHex, parapetH = 0.34, detailed = true) {
  // Crisp dark shadow strip right beneath roof overhang
  b.box(cx, yEave - 0.16, cz, sx + 0.08, 0.16, sz + 0.08, C.MUD_SHADOW, true, true);
  // Projecting roof slab
  b.box(cx, yEave, cz, sx + 0.28, 0.18, sz + 0.28, C.MUD_PARAPET, false, false);
  // Packed-earth roof surface slightly recessed inside parapet
  if (detailed && parapetH > 0) {
    const t = 0.24;
    const yP = yEave + 0.18;
    b.box(cx, yP, cz + sz / 2 - t / 2 + 0.10, sx + 0.20, parapetH, t, C.MUD_PARAPET, true);
    b.box(cx, yP, cz - sz / 2 + t / 2 - 0.10, sx + 0.20, parapetH, t, C.MUD_PARAPET, true);
    b.box(cx + sx / 2 - t / 2 + 0.10, yP, cz, t, parapetH, sz - t * 2 + 0.20, wallHex, true);
    b.box(cx - sx / 2 + t / 2 - 0.10, yP, cz, t, parapetH, sz - t * 2 + 0.20, wallHex, true);
    // Flat packed-earth roof deck
    b.box(cx, yP, cz, sx - 0.15, 0.05, sz - 0.15, C.MUD_ROOF, true, false);
  }
}

// Recessed dark wooden door on +z face (14 tris)
function addDoorZ(b, cx, y0, zFace, w, h, dirZ = 1) {
  const s = dirZ > 0 ? 1 : -1;
  b.panelZ(cx, y0 + h / 2 + 0.04, zFace + s * 0.03, w + 0.24, h + 0.10, dirZ, C.WOOD_DARK);
  b.panelZ(cx, y0 + h / 2, zFace + s * 0.06, w, h, dirZ, C.DOOR_DARK);
  b.box(cx, y0 + h + 0.06, zFace + s * 0.05, w + 0.50, 0.14, 0.12, C.WOOD_MAIN, true);
}

// Small high window on +/-Z or +/-X face (4 tris)
function addWindowZ(b, cx, cy, zFace, w, h, dirZ = 1) {
  const s = dirZ > 0 ? 1 : -1;
  b.panelZ(cx, cy, zFace + s * 0.025, w + 0.18, h + 0.14, dirZ, C.WOOD_DARK);
  b.panelZ(cx, cy, zFace + s * 0.05, w, h, dirZ, C.WIN_VOID);
}

function addWindowX(b, xFace, cy, cz, w, h, dirX = 1) {
  const s = dirX > 0 ? 1 : -1;
  b.panelX(xFace + s * 0.025, cy, cz, h + 0.14, w + 0.18, dirX, C.WOOD_DARK);
  b.panelX(xFace + s * 0.05, cy, cz, h, w, dirX, C.WIN_VOID);
}

// 1. house_af_a (240): one floor, 9 x 6 m, roof beam ends showing, wooden door, firewood on the roof
function buildHouseAfA(b) {
  addFoundation(b, 0, 0, 9.0, 6.0, true);
  // Main mud-brick volume: 9 x 6 m, height 2.95 m above 0.35 plinth
  b.taperBox(0, 0.35, 0, 9.0, 6.0, 8.85, 5.88, 2.95, C.MUD_LIGHT, true, true);
  addFlatRoof(b, 0, 3.30, 0, 8.85, 5.88, C.MUD_MAIN, 0.32, true);

  // Protruding poplar roof beam ends along +z and -z eaves
  for (const bx of [-3.0, -1.0, 1.0, 3.0]) {
    b.box(bx, 3.04, 3.04, 0.18, 0.16, 0.36, C.WOOD_MAIN, true, false);
  }
  for (const bx of [-2.2, 2.2]) {
    b.box(bx, 3.04, -3.04, 0.18, 0.16, 0.32, C.WOOD_MAIN, true, false);
  }

  // Wooden door (+z face) with low stone step
  b.box(-1.2, 0.0, 3.24, 1.7, 0.35, 0.55, C.STONE_LIGHT, true);
  addDoorZ(b, -1.2, 0.35, 2.98, 1.15, 1.95, 1);

  // Small high windows (+z, +x, -x)
  addWindowZ(b, 1.6, 2.15, 2.96, 0.95, 0.85, 1);
  addWindowZ(b, 3.2, 2.15, 2.96, 0.85, 0.80, 1);
  addWindowX(b, 4.46, 2.15, 0.2, 0.85, 0.80, 1);
  addWindowX(b, -4.46, 2.15, -0.4, 0.85, 0.80, -1);

  // Firewood stack on the roof (distinctive silhouette on flat Afghan roofs)
  b.box(2.0, 3.53, -0.6, 2.5, 0.55, 1.25, C.WOOD_DARK, true);
  b.box(2.0, 4.08, -0.6, 1.9, 0.36, 0.95, C.WOOD_LIGHT, true);
  // Mud chimney/smoke-hole rim on roof
  b.box(-1.8, 3.53, -0.8, 0.72, 0.48, 0.72, C.MUD_DARK, true);
}

function buildHouseAfAFar(b) {
  b.box(0, -4.0, 0, 9.2, 4.35, 6.2, C.STONE_DARK, true, true);
  b.box(0, 0.35, 0, 9.0, 2.95, 6.0, C.MUD_LIGHT, true, true);
  b.box(0, 3.30, 0, 9.2, 0.45, 6.2, C.MUD_PARAPET, false, false);
  b.panelZ(-1.2, 1.32, 3.03, 1.2, 1.95, 1, C.DOOR_DARK);
  b.panelZ(2.2, 2.15, 3.03, 1.0, 0.85, 1, C.WIN_VOID);
}

// 2. house_af_b (280): two floors, 8 x 7 m, wooden balcony on the +z side, small windows high up
function buildHouseAfB(b) {
  addFoundation(b, 0, 0, 8.0, 7.0, true);
  // Ground floor: 8 x 7 m, height 2.85 m
  b.taperBox(0, 0.35, 0, 8.0, 7.0, 7.88, 6.90, 2.85, C.MUD_MAIN, true, true);
  // Upper floor slightly set back on +z for balcony recess
  b.taperBox(0, 3.20, -0.35, 7.88, 6.20, 7.72, 6.06, 2.75, C.MUD_LIGHT, true, true);
  addFlatRoof(b, 0, 5.95, -0.35, 7.72, 6.06, C.MUD_MAIN, 0.34, true);

  // Wooden balcony on the +z side at y = 3.20
  b.box(0, 3.04, 3.45, 7.4, 0.18, 1.25, C.WOOD_DARK, false);
  // Supporting timber brackets underneath
  for (const bx of [-3.0, 0, 3.0]) {
    b.box(bx, 2.82, 3.55, 0.18, 0.22, 0.95, C.WOOD_MAIN, true);
  }
  // Vertical wooden balcony posts supporting a timber eaves beam
  for (const px of [-3.4, -1.15, 1.15, 3.4]) {
    b.box(px, 3.22, 3.92, 0.16, 2.55, 0.16, C.WOOD_MAIN, true, true);
  }
  // Balcony railing
  b.box(0, 4.10, 3.92, 7.0, 0.12, 0.11, C.WOOD_LIGHT, true);
  b.box(0, 3.66, 3.92, 7.0, 0.10, 0.09, C.WOOD_MAIN, true);
  // Balcony roof overhang
  b.box(0, 5.75, 3.45, 7.7, 0.20, 1.45, C.WOOD_DARK, false);

  // Ground floor door & small upper windows
  addDoorZ(b, -1.8, 0.35, 3.48, 1.15, 1.95, 1);
  addWindowZ(b, 1.8, 1.95, 3.48, 0.80, 0.75, 1);
  // Upper floor doorway onto balcony + high windows
  addDoorZ(b, 0.0, 3.22, 2.72, 1.05, 1.85, 1);
  addWindowZ(b, -2.2, 4.65, 2.72, 0.75, 0.70, 1);
  addWindowZ(b, 2.2, 4.65, 2.72, 0.75, 0.70, 1);
  addWindowX(b, 3.90, 4.75, -0.5, 0.75, 0.70, 1);
  addWindowX(b, -3.90, 4.75, -0.5, 0.75, 0.70, -1);
}

function buildHouseAfBFar(b) {
  b.box(0, -4.0, 0, 8.2, 4.35, 7.2, C.STONE_DARK, true, true);
  b.box(0, 0.35, 0, 8.0, 5.60, 7.0, C.MUD_LIGHT, true, true);
  b.box(0, 5.95, 0, 8.2, 0.45, 7.2, C.MUD_PARAPET, false, false);
  b.box(0, 3.10, 3.65, 7.2, 0.95, 0.75, C.WOOD_MAIN, false);
}

// 3. house_af_c (260): L-shaped, with a walled yard and a gate
function buildHouseAfC(b) {
  // Foundation under whole 10 x 8 m compound footprint
  addFoundation(b, 0, 0, 10.0, 8.0, true);

  // Main back wing along -z: 9.6 x 4.0 m, height 2.90 m
  b.taperBox(0, 0.35, -1.9, 9.6, 4.0, 9.45, 3.90, 2.90, C.MUD_WARM, true, true);
  addFlatRoof(b, 0, 3.25, -1.9, 9.45, 3.90, C.MUD_MAIN, 0.30, true);

  // Side wing on -x: 4.0 x 3.8 m, height 2.85 m
  b.taperBox(-2.8, 0.35, 1.9, 4.0, 3.8, 3.90, 3.72, 2.85, C.MUD_LIGHT, true, true);
  addFlatRoof(b, -2.8, 3.20, 1.9, 3.90, 3.72, C.MUD_MAIN, 0.30, false);

  // Courtyard packed-earth floor on +x/+z quadrant
  b.box(2.0, 0.35, 1.9, 5.4, 0.06, 3.8, C.MUD_ROOF, true, false);

  // Walled yard enclosing +x and +z sides (height 2.05 m)
  b.box(4.65, 0.35, 1.9, 0.42, 2.05, 3.8, C.MUD_MAIN, true);
  // Front wall (+z) split for timber gate
  b.box(0.25, 0.35, 3.78, 2.2, 2.05, 0.42, C.MUD_MAIN, true);
  b.box(3.95, 0.35, 3.78, 1.7, 2.05, 0.42, C.MUD_MAIN, true);
  // Gate lintel & double wooden gate leaf
  b.box(2.25, 2.20, 3.78, 2.0, 0.28, 0.46, C.WOOD_DARK, false);
  b.box(2.25, 0.35, 3.76, 1.65, 1.85, 0.14, C.DOOR_DARK, true, true);
  b.panelZ(2.25, 1.25, 3.85, 1.65, 0.14, 1, C.WOOD_MAIN);

  // Doors & windows facing into the courtyard and out
  addDoorZ(b, 1.6, 0.35, 0.08, 1.05, 1.90, 1);
  addWindowZ(b, 3.4, 2.05, 0.08, 0.80, 0.75, 1);
  addWindowZ(b, -2.8, 2.05, 3.78, 0.85, 0.75, 1);
  addWindowX(b, -0.82, 2.00, 1.9, 0.80, 0.75, 1);
}

function buildHouseAfCFar(b) {
  b.box(0, -4.0, 0, 10.2, 4.35, 8.2, C.STONE_DARK, true, true);
  b.box(0, 0.35, -1.9, 9.6, 3.15, 4.0, C.MUD_WARM, true, false);
  b.box(-2.8, 0.35, 1.9, 4.0, 3.10, 3.8, C.MUD_LIGHT, true, false);
  b.box(2.1, 0.35, 3.75, 5.4, 2.05, 0.45, C.MUD_MAIN, true, false);
}

// 4. tower_house_af (300): tall fortified house (qala watchtower), three floors, walls leaning slightly inward, tiny openings
function buildTowerHouseAf(b) {
  addFoundation(b, 0, 0, 6.8, 6.8, true);
  // Three-storey battered mud-brick tower: 6.6 x 6.6 m at base tapering to 5.4 x 5.4 m at 9.2 m height
  b.taperBox(0, 0.35, 0, 6.6, 6.6, 5.4, 5.4, 8.85, C.MUD_WARM, true, true);

  // Horizontal mud-course bands / timber stringcourses between floors
  b.taperBox(0, 3.25, 0, 6.32, 6.32, 6.26, 6.26, 0.22, C.MUD_DARK, true, true);
  b.taperBox(0, 6.15, 0, 5.92, 5.92, 5.86, 5.86, 0.22, C.MUD_DARK, true, true);
  // Protruding timber tie-beam ends on +z and -z
  for (const bx of [-1.8, 0, 1.8]) {
    b.box(bx, 6.16, 2.98, 0.16, 0.16, 0.28, C.WOOD_MAIN, true);
  }

  // Crisp shadow band & crenellated / slightly overhanging fortified parapet at top (y = 9.20)
  b.box(0, 9.04, 0, 5.56, 0.16, 5.56, C.MUD_SHADOW, true, true);
  b.box(0, 9.20, 0, 5.76, 0.22, 5.76, C.MUD_PARAPET, false, false);
  // Corner merlons / raised corner battlements (classic Afghan qala silhouette)
  const cOff = 2.45;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      b.box(sx * cOff, 9.42, sz * cOff, 0.85, 0.85, 0.85, C.MUD_PARAPET, true);
    }
  }
  // Mid-wall parapet walls between corners
  b.box(0, 9.42, 2.66, 3.9, 0.55, 0.32, C.MUD_LIGHT, true);
  b.box(0, 9.42, -2.66, 3.9, 0.55, 0.32, C.MUD_LIGHT, true);
  b.box(2.66, 9.42, 0, 0.32, 0.55, 3.9, C.MUD_MAIN, true);
  b.box(-2.66, 9.42, 0, 0.32, 0.55, 3.9, C.MUD_MAIN, true);
  // Roof deck
  b.box(0, 9.42, 0, 5.0, 0.06, 5.0, C.MUD_ROOF, true, false);

  // Small fortified entrance door at base (+z)
  addDoorZ(b, 0, 0.35, 3.24, 1.05, 1.80, 1);

  // Tiny high firing slits / loophole openings on all 4 sides
  for (const yL of [4.6, 7.6]) {
    const t = (yL - 0.35) / 8.85;
    const halfW = 3.3 * (1 - t) + 2.7 * t + 0.03;
    for (const ox of [-1.2, 1.2]) {
      b.panelZ(ox, yL, halfW, 0.30, 0.58, 1, C.WIN_VOID);
      b.panelZ(ox, yL, -halfW, 0.30, 0.58, -1, C.WIN_VOID);
      b.panelX(halfW, yL, ox, 0.58, 0.30, 1, C.WIN_VOID);
      b.panelX(-halfW, yL, ox, 0.58, 0.30, -1, C.WIN_VOID);
    }
  }
}

function buildTowerHouseAfFar(b) {
  b.box(0, -4.0, 0, 7.0, 4.35, 7.0, C.STONE_DARK, true, true);
  b.taperBox(0, 0.35, 0, 6.6, 6.6, 5.4, 5.4, 8.85, C.MUD_WARM, true, true);
  b.box(0, 9.20, 0, 5.8, 0.70, 5.8, C.MUD_PARAPET, false, false);
}

// 5. mosque_village (320): small village mosque, flat roof, open front with carved wooden posts, plain, no large dome, no tall minaret
function buildMosqueVillage(b) {
  // Raised stone terrace foundation (11 x 8 m)
  addFoundation(b, 0, 0, 11.0, 8.0, true);
  // Stone veranda floor platform
  b.box(0, 0.35, 0, 10.8, 0.25, 7.8, C.STONE_LIGHT, true, false);
  // Broad low steps along +z front
  b.box(0, 0.0, 4.18, 5.4, 0.35, 0.55, C.STONE_MAIN, true);

  // Enclosed prayer hall at back (-z): 10.4 x 5.0 m, height 3.50 m
  b.taperBox(0, 0.60, -1.25, 10.4, 5.0, 10.25, 4.90, 3.50, C.MUD_LIGHT, true, true);
  // Side return walls enclosing veranda ends
  b.box(-5.0, 0.60, 2.35, 0.42, 3.50, 2.5, C.MUD_MAIN, true, true);
  b.box(5.0, 0.60, 2.35, 0.42, 3.50, 2.5, C.MUD_MAIN, true, true);

  // Full flat roof covering both hall and open front veranda
  addFlatRoof(b, 0, 4.10, 0.0, 10.4, 7.5, C.MUD_MAIN, 0.40, true);

  // Open front colonnade (+z): 5 carved wooden posts with stone plinths and flared carved capitals
  for (const px of [-3.6, -1.8, 0, 1.8, 3.6]) {
    b.box(px, 0.60, 3.35, 0.34, 0.22, 0.34, C.STONE_DARK, true, true);
    b.box(px, 0.82, 3.35, 0.22, 2.80, 0.22, C.WOOD_MAIN, true, true);
    b.taperBox(px, 3.62, 3.35, 0.22, 0.22, 0.56, 0.36, 0.32, C.WOOD_LIGHT, true, true);
  }
  // Heavy carved timber lintel beam across the front posts
  b.box(0, 3.94, 3.35, 10.2, 0.22, 0.34, C.WOOD_DARK, false, true);

  // Prayer hall recessed facade under veranda: central double door + flanked tall narrow windows
  addDoorZ(b, 0, 0.60, 1.22, 1.60, 2.35, 1);
  addWindowZ(b, -2.7, 2.10, 1.22, 0.95, 1.15, 1);
  addWindowZ(b, 2.7, 2.10, 1.22, 0.95, 1.15, 1);
  // Subtle mihrab niche bump on back (-z) wall
  b.box(0, 0.60, -3.90, 1.8, 2.9, 0.45, C.MUD_MAIN, true, true);
  // Small wooden roof lantern / raised skylight box (plain village mosque, no big dome/minaret)
  b.box(0, 4.55, -1.2, 2.2, 0.65, 1.8, C.MUD_PARAPET, true, true);
  b.box(0, 5.20, -1.2, 2.45, 0.16, 2.05, C.WOOD_DARK, true);
}

function buildMosqueVillageFar(b) {
  b.box(0, -4.0, 0, 11.2, 4.6, 8.2, C.STONE_DARK, true, true);
  b.box(0, 0.60, -1.2, 10.4, 3.5, 5.0, C.MUD_LIGHT, true, true);
  b.box(0, 4.10, 0, 10.6, 0.55, 7.7, C.MUD_PARAPET, false, false);
  b.box(-3.6, 0.60, 3.35, 0.30, 3.5, 0.30, C.WOOD_MAIN, true, true);
}

// 6. teahouse_road (300): roadside teahouse (chaikhana), open front, raised platform with carpets, big samovar, awning on poles
function buildTeahouseRoad(b) {
  addFoundation(b, 0, 0, 8.4, 6.2, true);
  // Back kitchen/storage room (-z): 8.2 x 3.2 m
  b.taperBox(0, 0.35, -1.35, 8.2, 3.2, 8.08, 3.12, 2.85, C.MUD_WARM, true, true);
  addFlatRoof(b, 0, 3.20, -1.35, 8.08, 3.12, C.MUD_MAIN, 0.28, true);

  // Open-front raised wooden/mud takht seating platforms (+z side)
  b.box(-1.8, 0.35, 1.55, 3.6, 0.52, 2.4, C.WOOD_DARK, true);
  b.box(1.9, 0.35, 1.55, 3.4, 0.52, 2.4, C.WOOD_DARK, true);
  // Bright dusty Afghan carpets laid on the platforms (flat top panels + low trim)
  b.box(-1.8, 0.87, 1.55, 3.2, 0.08, 2.05, C.CARPET_RED, true);
  b.box(1.9, 0.87, 1.55, 3.0, 0.08, 2.05, C.CARPET_RED, true);
  b.quad([-2.9, 0.96, 2.20], [-0.7, 0.96, 2.20], [-0.7, 0.96, 0.90], [-2.9, 0.96, 0.90], C.CARPET_OCHRE);
  b.quad([0.8, 0.96, 2.20], [3.0, 0.96, 2.20], [3.0, 0.96, 0.90], [0.8, 0.96, 0.90], C.CARPET_BLUE);
  // Bolster cushions along back edge of platforms
  b.box(-1.8, 0.95, 0.65, 2.6, 0.28, 0.32, C.CARPET_BLUE, true);
  b.box(1.9, 0.95, 0.65, 2.4, 0.28, 0.32, C.CARPET_OCHRE, true);

  // Big brass samovar on a stone hearth counter near the center-front
  b.box(0.05, 0.35, 0.85, 0.95, 0.82, 0.85, C.STONE_LIGHT, true);
  b.ellipY(0.05, 1.17, 0.85, 0.24, 0.24, 0.30, 0.30, 0.58, 6, C.BRASS, true, false);
  b.ellipY(0.05, 1.75, 0.85, 0.26, 0.26, 0.12, 0.12, 0.22, 6, C.BRASS_D, true, false);
  b.ellipY(0.05, 1.97, 0.85, 0.08, 0.08, 0.07, 0.07, 0.55, 4, C.SOOT, true, false);

  // Wooden awning poles along the front (+z)
  for (const px of [-3.7, -1.2, 1.2, 3.7]) {
    b.box(px, 0.35, 2.85, 0.14, 2.45, 0.14, C.WOOD_MAIN, true, true);
  }
  // Sloped cloth/canvas awning extending from roof eave to front poles
  const aBackY = 3.15, aFrontY = 2.72, aZ0 = 0.20, aZ1 = 3.05;
  b.quad([-4.0, aFrontY, aZ1], [4.0, aFrontY, aZ1], [4.0, aBackY, aZ0], [-4.0, aBackY, aZ0], C.AWNING);
  b.quad([4.0, aFrontY - 0.06, aZ1], [-4.0, aFrontY - 0.06, aZ1], [-4.0, aBackY - 0.06, aZ0], [4.0, aBackY - 0.06, aZ0], C.AWNING_D);
  // Front valance flap
  b.box(0, aFrontY - 0.26, aZ1, 8.0, 0.26, 0.06, C.AWNING_D, false);

  // Kitchen door & windows in back wall
  addDoorZ(b, 0.0, 0.35, 0.22, 1.05, 1.90, 1);
  addWindowZ(b, -2.5, 1.95, 0.22, 0.85, 0.75, 1);
  addWindowZ(b, 2.5, 1.95, 0.22, 0.85, 0.75, 1);
}

function buildTeahouseRoadFar(b) {
  b.box(0, -4.0, 0, 8.6, 4.35, 6.4, C.STONE_DARK, true, true);
  b.box(0, 0.35, -1.35, 8.2, 3.0, 3.2, C.MUD_WARM, true, false);
  b.box(0, 2.75, 1.60, 8.0, 0.25, 2.9, C.AWNING, false, false);
  b.box(0, 0.35, 1.55, 7.0, 0.62, 2.2, C.CARPET_RED, true, false);
}

// 7. house_af_ruin_a (260): bombed house, roof fallen in, broken walls, loose beams and bricks
function buildHouseAfRuinA(b) {
  addFoundation(b, 0, 0, 8.6, 6.2, true);
  // Back wall (-z), stepped break
  b.box(-1.6, 0.35, -2.85, 5.2, 2.95, 0.45, C.MUD_MAIN, true);
  b.box(2.5, 0.35, -2.85, 3.0, 1.65, 0.45, C.MUD_DARK, true);
  // Left wall (-x)
  b.box(-4.05, 0.35, -0.4, 0.45, 2.85, 5.2, C.MUD_LIGHT, true);
  b.box(-4.05, 0.35, 2.55, 0.45, 1.35, 0.9, C.MUD_DARK, true);
  // Right wall (+x), low jagged stump
  b.box(4.05, 0.35, -1.1, 0.45, 1.45, 3.4, C.MUD_MAIN, true);
  b.box(4.05, 0.35, 1.7, 0.45, 0.75, 2.2, C.RUBBLE, true);
  // Front wall (+z) with blown-out breach on right and scorched doorway on left
  b.box(-2.4, 0.35, 2.85, 3.4, 2.15, 0.45, C.MUD_LIGHT, true);
  b.panelZ(-2.2, 1.25, 3.10, 1.05, 1.75, 1, C.SOOT);
  b.box(2.6, 0.35, 2.85, 2.6, 0.95, 0.45, C.MUD_DARK, true);

  // Fallen roof slab tilted into the interior
  b.rotBox(-1.4, 2.15, -0.8, 3.8, 0.24, 3.6, 0.34, 0.08, -0.28, C.MUD_ROOF);
  // Rubble mounds & soot scorch inside
  b.taperBox(0.8, 0.35, 0.2, 4.4, 3.8, 1.6, 1.2, 1.15, C.RUBBLE, true, false);
  b.taperBox(-1.8, 0.35, 0.6, 3.0, 2.4, 1.0, 0.8, 0.85, C.SOOT, true, false);

  // Loose fallen roof beams poking out at angles
  b.rotBox(-0.6, 2.1, -1.6, 0.16, 0.16, 3.6, 0.42, 0.15, 0.1, C.WOOD_MAIN);
  b.rotBox(0.8, 1.45, -0.4, 0.16, 0.16, 3.4, -0.28, -0.35, 0.18, C.WOOD_DARK);
  b.rotBox(2.2, 1.05, 0.9, 0.15, 0.15, 2.8, 0.22, 0.65, -0.15, C.WOOD_LIGHT);
  // Scattered mud bricks around the front breach
  b.rotBox(0.6, 0.55, 2.5, 0.75, 0.42, 0.65, 0.1, 0.4, 0.15, C.MUD_MAIN);
  b.rotBox(1.8, 0.48, 3.1, 0.65, 0.35, 0.55, -0.1, -0.3, 0.1, C.RUBBLE);
  b.rotBox(-0.3, 0.48, 3.2, 0.55, 0.32, 0.48, 0.15, 0.7, -0.1, C.MUD_DARK);
}

// 8. house_af_ruin_b (260): second bombed house, collapsed corner, charred beams, interior partition showing
function buildHouseAfRuinB(b) {
  addFoundation(b, 0, 0, 8.0, 6.8, true);
  // Tall surviving rear-right corner (2-storey stub, 4.6 m high)
  b.box(1.5, 0.35, -3.1, 4.8, 4.25, 0.46, C.MUD_WARM, true);
  b.box(3.75, 0.35, -0.6, 0.46, 4.10, 5.2, C.MUD_LIGHT, true);
  b.panelX(4.00, 3.3, -1.2, 0.70, 0.70, 1, C.WIN_VOID);
  // Interior floor ledge / soot mark on surviving wall
  b.box(1.6, 2.65, -2.72, 4.2, 0.20, 0.36, C.SOOT, true);
  // Interior partition wall standing mid-ruin
  b.box(-0.6, 0.35, -1.1, 0.40, 2.45, 3.8, C.MUD_DARK, true);
  // Low broken front-left walls
  b.box(-3.75, 0.35, -0.8, 0.46, 1.85, 4.8, C.MUD_MAIN, true);
  b.box(-1.6, 0.35, 3.1, 4.2, 1.25, 0.46, C.MUD_MAIN, true);

  // Collapsed rubble & broken roof deck
  b.taperBox(-1.2, 0.35, 0.5, 4.6, 4.2, 1.8, 1.4, 1.35, C.RUBBLE, true, false);
  b.taperBox(1.8, 0.35, 1.2, 3.4, 3.0, 1.2, 1.0, 1.05, C.MUD_DARK, true, false);
  b.rotBox(1.4, 1.75, -0.8, 3.2, 0.22, 3.0, -0.38, -0.12, 0.32, C.MUD_ROOF);

  // Snapped charred roof beams
  b.rotBox(1.6, 2.85, -1.5, 0.16, 0.16, 3.2, 0.48, -0.18, 0.12, C.SOOT);
  b.rotBox(2.5, 2.50, -1.1, 0.16, 0.16, 2.9, 0.55, 0.12, -0.1, C.WOOD_DARK);
  b.rotBox(-1.8, 1.35, 0.8, 0.15, 0.15, 3.0, -0.22, 0.45, 0.25, C.WOOD_MAIN);
  b.rotBox(0.2, 0.60, 2.8, 0.85, 0.45, 0.70, 0.12, -0.45, 0.08, C.RUBBLE);
  b.rotBox(2.1, 0.55, 3.1, 0.72, 0.38, 0.60, -0.08, 0.35, -0.12, C.MUD_MAIN);
}

// 9. watermill_af (200): small stone mill (asiyab) with a wooden water channel (flume)
function buildWatermillAf(b) {
  // Stone foundation (3.0 m below y=0 for streambank placement)
  b.taperBox(0, -3.0, 0, 5.4, 4.6, 5.2, 4.4, 3.2, C.STONE_DARK, true, true);
  // Small rough-stone mill house: 5.0 x 4.2 m, height 2.65 m
  b.taperBox(0, 0.20, 0, 5.0, 4.2, 4.86, 4.08, 2.65, C.STONE_MAIN, true, true);
  // Upper mud-plaster band and flat roof
  b.box(0, 2.45, 0, 4.92, 0.40, 4.14, C.MUD_MAIN, true, true);
  addFlatRoof(b, 0, 2.85, 0, 4.86, 4.08, C.MUD_DARK, 0, false);
  // Wooden door & small window on +z
  addDoorZ(b, -0.7, 0.20, 2.08, 0.95, 1.70, 1);
  addWindowZ(b, 1.2, 1.75, 2.06, 0.65, 0.60, 1);

  // Wooden water channel (flume) coming in from uphill (-x) at a slight slope into the mill
  b.rotBox(-4.2, 2.15, -0.2, 4.6, 0.10, 0.68, 0, 0, -0.16, C.WOOD_MAIN);
  b.rotBox(-4.2, 2.34, 0.12, 4.6, 0.34, 0.08, 0, 0, -0.16, C.WOOD_LIGHT);
  b.rotBox(-4.2, 2.34, -0.52, 4.6, 0.34, 0.08, 0, 0, -0.16, C.WOOD_LIGHT);
  // Water ribbon flowing inside the flume
  b.rotBox(-4.2, 2.26, -0.2, 4.5, 0.06, 0.48, 0, 0, -0.16, C.WATER);
  // Wooden trestle supports under flume
  for (const fx of [-3.3, -5.2]) {
    const fy = fx === -3.3 ? 1.95 : 2.25;
    b.box(fx, 0.0, 0.16, 0.14, fy, 0.14, C.WOOD_DARK, true, true);
    b.box(fx, 0.0, -0.56, 0.14, fy, 0.14, C.WOOD_DARK, true, true);
    b.box(fx, fy - 0.12, -0.20, 0.16, 0.14, 0.88, C.WOOD_MAIN, true);
  }
  // Outflow water arch & foam at +x base
  b.panelX(2.50, 0.58, -0.2, 0.85, 0.95, 1, C.WIN_VOID);
  b.box(3.05, 0.04, -0.2, 1.15, 0.10, 0.85, C.WATER_FOAM, true);
}

// 10. wall_mud_6 (40): 6 m of mud wall, joins without a gap (along X: -3..+3 m)
function buildWallMud6(b) {
  b.box(0, -0.80, 0, 6.0, 1.12, 0.56, C.STONE_DARK, true, true);
  b.taperBox(0, 0.32, 0, 6.0, 0.52, 6.0, 0.38, 1.68, C.MUD_MAIN, true, true);
  b.box(0, 2.00, 0, 6.0, 0.14, 0.44, C.MUD_PARAPET, false, false);
}

// 11. terrace_wall_12 (80): 12 m of dry stone wall, 1.4 m high, joins without a gap (along X: -6..+6 m)
function buildTerraceWall12(b) {
  b.taperBox(0, -1.20, 0, 12.0, 1.10, 12.0, 0.82, 2.50, C.STONE_MAIN, true, true);
  b.box(0, 1.30, 0, 12.0, 0.10, 0.88, C.STONE_LIGHT, false, false);
  // Subtle dry-stone boulder courses on +z face for texture without breaking seamless ends
  for (const bx of [-4.0, -0.8, 2.4]) {
    b.box(bx, 0.25, 0.48, 2.0, 0.42, 0.14, C.STONE_DARK, true);
    b.box(bx + 1.0, 0.78, 0.44, 1.6, 0.36, 0.12, C.STONE_LIGHT, true);
  }
}

// 12. fruit_drying (60): flat roof mats with apricots and mulberries
function buildFruitDrying(b) {
  // Two woven reed mats side by side (flat top quads save tris for fruit mounds & stones)
  b.quad([-1.78, 0.03, 1.10], [-0.12, 0.03, 1.10], [-0.12, 0.03, -1.10], [-1.78, 0.03, -1.10], C.MAT);
  b.quad([0.14, 0.03, 1.12], [1.76, 0.03, 1.12], [1.76, 0.03, -1.03], [0.14, 0.03, -1.03], C.MAT);
  // Warm orange-ochre dried apricot mounds on left mat
  b.taperBox(-0.95, 0.03, -0.35, 1.30, 0.95, 1.10, 0.75, 0.09, C.APRICOT, true);
  b.taperBox(-0.92, 0.03, 0.52, 1.25, 0.75, 1.05, 0.58, 0.08, C.APRICOT, true);
  // Muted dark golden-brown dried mulberries on right mat
  b.taperBox(0.95, 0.03, -0.05, 1.28, 1.55, 1.08, 1.30, 0.09, C.MULBERRY_DRY, true);
  // Two anchor stones on outer corners
  b.box(-1.62, 0.03, -0.92, 0.24, 0.14, 0.22, C.STONE_MAIN, true);
  b.box(1.60, 0.03, 0.94, 0.24, 0.14, 0.22, C.STONE_MAIN, true);
}

// 13. hay_stack_af (40): dome/cone stack of October fodder hay
function buildHayStackAf(b) {
  b.ellipY(0, 0.0, 0, 1.35, 1.28, 1.24, 1.18, 0.85, 6, C.STRAW_D, false, false);
  b.ellipY(0, 0.85, 0, 1.24, 1.18, 0.68, 0.64, 0.82, 6, C.STRAW, false, false);
  b.ellipY(0, 1.67, 0, 0.68, 0.64, 0.10, 0.10, 0.42, 6, C.STRAW, false, false);
}

// 14. firewood_af (50): stacked mountain scrub & poplar firewood logs
function buildFirewoodAf(b) {
  b.box(0, 0.0, 0, 2.15, 0.45, 1.05, C.WOOD_DARK, true);
  b.taperBox(0, 0.45, 0, 2.05, 0.98, 1.55, 0.75, 0.48, C.WOOD_MAIN, true);
  b.cylX(-0.10, 0.96, -0.14, 0.11, 1.80, 4, C.WOOD_LIGHT, true, true);
  b.cylX(0.12, 0.95, 0.16, 0.10, 1.70, 4, C.WOOD_MAIN, false, false);
}

// 15. well_af (60): stone village well with wooden crossbar and bucket
function buildWellAf(b) {
  // Circular dry-stone well curb (6-sided, 1.5 m diameter, 0.90 m high)
  b.ellipY(0, 0.0, 0, 0.78, 0.78, 0.74, 0.74, 0.90, 6, C.STONE_MAIN, true, false);
  // Dark water shaft opening inside curb
  b.quad([-0.46, 0.92, 0.46], [0.46, 0.92, 0.46], [0.46, 0.92, -0.46], [-0.46, 0.92, -0.46], C.WIN_VOID);
  // Two timber uprights + windlass crossbar
  b.box(-0.78, 0.0, 0, 0.14, 2.05, 0.14, C.WOOD_DARK, true, true);
  b.box(0.78, 0.0, 0, 0.14, 2.05, 0.14, C.WOOD_DARK, true, true);
  b.box(0, 1.85, 0, 1.76, 0.13, 0.13, C.WOOD_LIGHT, false);
  // Wooden/metal bucket resting on curb
  b.box(0.38, 0.90, 0.34, 0.28, 0.32, 0.28, C.BUCKET, true);
}

// ============================================================================
// DISPATCH
// ============================================================================

const BUILDERS = {
  // Part 1
  house_af_a: buildHouseAfA,
  house_af_a_far: buildHouseAfAFar,
  house_af_b: buildHouseAfB,
  house_af_b_far: buildHouseAfBFar,
  house_af_c: buildHouseAfC,
  house_af_c_far: buildHouseAfCFar,
  tower_house_af: buildTowerHouseAf,
  tower_house_af_far: buildTowerHouseAfFar,
  mosque_village: buildMosqueVillage,
  mosque_village_far: buildMosqueVillageFar,
  teahouse_road: buildTeahouseRoad,
  teahouse_road_far: buildTeahouseRoadFar,
  house_af_ruin_a: buildHouseAfRuinA,
  house_af_ruin_b: buildHouseAfRuinB,
  watermill_af: buildWatermillAf,
  wall_mud_6: buildWallMud6,
  terrace_wall_12: buildTerraceWall12,
  fruit_drying: buildFruitDrying,
  hay_stack_af: buildHayStackAf,
  firewood_af: buildFirewoodAf,
  well_af: buildWellAf,
};

export function buildSalangGeo(THREE, name, variant = 0) {
  const fn = BUILDERS[name];
  if (!fn) throw new Error(`Unknown salang piece: ${name}`);
  const b = makeBuilder(THREE);
  fn(b, variant);
  return b.finish();
}
