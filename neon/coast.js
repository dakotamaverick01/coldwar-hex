/* Baltic coast scenery, buildings and vessels (Autumn Forge, October 1985).
   Contract: handoff/NEON_COAST_BRIEF.md. Preview in neon/coast.html.
   buildCoastGeo(THREE, name) -> one BufferGeometry with position, normal, color (no uv), facing +z.
   Metres, y up, ground or waterline at y = 0, outward-wound faces, muted greyed 1985 Baltic palette. */

export const COAST_LIMITS = {
  // Part 2: Harbor and beach
  quay_12: 90,
  quay_corner: 90,
  pier_12: 110,
  breakwater_12: 160,
  harbor_crane: 420,
  warehouse: 220,
  fish_hall: 260,
  grain_silo: 260,
  harbor_light: 80,
  lighthouse: 260,
  boat_fishing_a: 380,
  boat_fishing_b: 380,
  boat_row: 60,
  net_rack: 90,
  beach_chair: 60,
  beach_kiosk: 140,
  groyne_12: 60,
  beach_steel: 90,
  beach_bunker: 160,
  // Part 3: Coast houses (+ _far <= 40)
  house_thatch: 260,
  house_thatch_far: 40,
  house_brick: 220,
  house_brick_far: 40,
  house_danish: 220,
  house_danish_far: 40,
  holiday_flat: 320,
  holiday_flat_far: 40,
  church_coast: 420,
  church_coast_far: 40,
};

export const COAST_NAMES = Object.keys(COAST_LIMITS);

// Muted, greyed 1985 Baltic coast palette (no bright saturation, no wall camo noise)
const C = {
  STONE: 0x6f7270,
  STONE_D: 0x525654,
  STONE_L: 0x868882,
  CONCRETE: 0x8a8c86,
  CONCRETE_D: 0x676a65,
  ASPHALT: 0x434648,
  ROCK_A: 0x5a5e5e,
  ROCK_B: 0x484c4d,
  ROCK_C: 0x6b6d68,
  WOOD: 0x6c5947,
  WOOD_D: 0x4c3f33,
  WOOD_WET: 0x3b352d,
  WOOD_PALE: 0x8a7861,
  BRICK: 0x7b473b,
  BRICK_D: 0x5e342b,
  PLASTER: 0xb4afa2,
  PLASTER_D: 0x938f83,
  DANISH_YEL: 0xb89f5d,
  THATCH: 0x6e6653,
  THATCH_D: 0x564f40,
  WHITE: 0xc2c0b6,
  WHITE_D: 0xa1a097,
  ROOF_SLATE: 0x3b4046,
  ROOF_RED: 0x7d4436,
  ROOF_TIN: 0x636c70,
  CRANE_BLU: 0x445a68,
  CRANE_D: 0x2f3f4a,
  STEEL: 0x4c5256,
  STEEL_D: 0x2f3336,
  RUST: 0x644333,
  RUBBER: 0x242626,
  GLASS: 0x233038,
  RED_SIG: 0x883730,
  GRN_HULL: 0x395043,
  BLU_HULL: 0x3a4f61,
  OCHRE: 0x9c824c,
  CREAM: 0xbab49e,
  WICKER: 0x9a8866,
  CANVAS_B: 0x4c6274,
  SAND: 0xa4997c,
  SAND_D: 0x867c63,
  DUNE_GR: 0x5e6848,
  NET_D: 0x3a372f,
  COPPER: 0x4f6d61,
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
    quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], hex); // +z
    quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], hex); // -z
    quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], hex); // +x
    quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], hex); // -x
    quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], hex); // +y
    if (!skipBottom) quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], hex); // -y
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

  function extrudeX(cx, sx, zyPts, hex) {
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
      quad([x0, a[1], a[0]], [x1, a[1], a[0]], [x1, b[1], b[0]], [x0, b[1], b[0]], hex);
    }
    for (let i = 1; i < n - 1; i++) {
      const p0 = pts[0], p1 = pts[i], p2 = pts[i + 1];
      tri([x1, p0[1], p0[0]], [x1, p2[1], p2[0]], [x1, p1[1], p1[0]], hex);
      tri([x0, p0[1], p0[0]], [x0, p1[1], p1[0]], [x0, p2[1], p2[0]], hex);
    }
  }

  function extrudeZ(cz, sz, xyPts, hex) {
    const z0 = cz - sz / 2, z1 = cz + sz / 2;
    const n = xyPts.length;
    let area = 0;
    for (let i = 0; i < n; i++) {
      const a = xyPts[i], b = xyPts[(i + 1) % n];
      area += a[0] * b[1] - b[0] * a[1];
    }
    const pts = area >= 0 ? xyPts : xyPts.slice().reverse();
    for (let i = 0; i < n; i++) {
      const a = pts[i], b = pts[(i + 1) % n];
      quad([a[0], a[1], z0], [b[0], b[1], z0], [b[0], b[1], z1], [a[0], a[1], z1], hex);
    }
    for (let i = 1; i < n - 1; i++) {
      const p0 = pts[0], p1 = pts[i], p2 = pts[i + 1];
      tri([p0[0], p0[1], z1], [p1[0], p1[1], z1], [p2[0], p2[1], z1], hex);
      tri([p0[0], p0[1], z0], [p2[0], p2[1], z0], [p1[0], p1[1], z0], hex);
    }
  }

  function loftZ(rings, hex, capBack = true, capFront = true) {
    const m = rings[0].pts.length;
    let area = 0;
    for (let i = 0; i < m; i++) {
      const a = rings[0].pts[i], b = rings[0].pts[(i + 1) % m];
      area += a[0] * b[1] - b[0] * a[1];
    }
    const norm = rings.map((r) => ({ z: r.z, pts: area >= 0 ? r.pts : r.pts.slice().reverse() }));
    for (let s = 0; s < norm.length - 1; s++) {
      const r0 = norm[s], r1 = norm[s + 1];
      for (let i = 0; i < m; i++) {
        const j = (i + 1) % m;
        quad(
          [r0.pts[i][0], r0.pts[i][1], r0.z],
          [r0.pts[j][0], r0.pts[j][1], r0.z],
          [r1.pts[j][0], r1.pts[j][1], r1.z],
          [r1.pts[i][0], r1.pts[i][1], r1.z],
          hex
        );
      }
    }
    if (capBack) {
      const r0 = norm[0];
      for (let i = 1; i < m - 1; i++) {
        tri([r0.pts[0][0], r0.pts[0][1], r0.z], [r0.pts[i + 1][0], r0.pts[i + 1][1], r0.z], [r0.pts[i][0], r0.pts[i][1], r0.z], hex);
      }
    }
    if (capFront) {
      const rN = norm[norm.length - 1];
      for (let i = 1; i < m - 1; i++) {
        tri([rN.pts[0][0], rN.pts[0][1], rN.z], [rN.pts[i][0], rN.pts[i][1], rN.z], [rN.pts[i + 1][0], rN.pts[i + 1][1], rN.z], hex);
      }
    }
  }

  function tube(pA, pB, rA, rB, n, hex, capA = false, capB = false) {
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

  function finish() {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    return geo;
  }

  return { tri, quad, box, rotBox, cylX, cylY, cylZ, extrudeX, extrudeZ, loftZ, tube, finish };
}

// ---------------- Part 2: Harbor and beach ----------------

// 12 m stone quay wall along x (-6..+6, joins flush without gap), water side +z, bollards & hanging tyre fenders (<= 90 tris)
function buildQuay12(b) {
  // Main stone quay body from y = -2.0 (below waterline) to y = 1.65 (10 tris)
  b.box(0, -2.0, -2.2, 12.0, 3.65, 4.4, C.STONE, true);
  // Darkened wet tidal plinth band at waterline (+z face, 2 tris)
  b.quad([-6.0, -0.4, 0.02], [6.0, -0.4, 0.02], [6.0, 0.55, 0.02], [-6.0, 0.55, 0.02], C.STONE_D);
  // Granite coping curb along water edge (+z) (10 tris)
  b.box(0, 1.65, -0.28, 12.0, 0.22, 0.62, C.STONE_L, true);
  // Quay apron paving behind coping (2 tris)
  b.quad([-6.0, 1.72, -0.59], [6.0, 1.72, -0.59], [6.0, 1.72, -4.4], [-6.0, 1.72, -4.4], C.ASPHALT);
  // 2 cast-iron mooring bollards (5-sided = 15 tris each -> 30 tris)
  for (const bx of [-3.6, 3.6]) {
    b.cylY(bx, 1.87, -0.32, 0.16, 0.19, 0.44, 5, C.STEEL_D, true, false);
  }
  // 3 hanging black rubber tyre fenders on +z face (4-sided cylZ = 12 tris each? Use 3*12=36 -> 24+30+36 = 90 exact!)
  for (const tx of [-4.0, 0.0, 4.0]) {
    b.cylZ(tx, 1.05, 0.16, 0.36, 0.36, 0.26, 4, C.RUBBER, true, false);
  }
}

// 90-degree stone quay corner (joins quay_12 at x = -6 and z = -6; water on +z and +x, <= 90 tris)
function buildQuayCorner(b) {
  // Corner stone block x: -6..0, z: -6..0, y: -2.0..1.65 (10 tris)
  b.box(-3.0, -2.0, -3.0, 6.0, 3.65, 6.0, C.STONE, true);
  // Wet tidal band on both water faces (+z and +x, 4 tris)
  b.quad([-6.0, -0.4, 0.02], [0.0, -0.4, 0.02], [0.0, 0.55, 0.02], [-6.0, 0.55, 0.02], C.STONE_D);
  b.quad([0.02, -0.4, 0.0], [0.02, -0.4, -6.0], [0.02, 0.55, -6.0], [0.02, 0.55, 0.0], C.STONE_D);
  // Granite coping along +z and +x edges (20 tris)
  b.box(-3.0, 1.65, -0.28, 6.0, 0.22, 0.62, C.STONE_L, true);
  b.box(-0.28, 1.65, -3.28, 0.62, 0.22, 5.44, C.STONE_L, true);
  // Asphalt paving inset (2 tris)
  b.quad([-6.0, 1.72, -0.59], [-0.59, 1.72, -0.59], [-0.59, 1.72, -6.0], [-6.0, 1.72, -6.0], C.ASPHALT);
  // Corner bollard (6-sided = 18 tris)
  b.cylY(-0.55, 1.87, -0.55, 0.18, 0.21, 0.46, 6, C.STEEL_D, true, false);
  // 2 tyre fenders on +z and +x faces (2 * 16 = 32 tris -> 36+18+32 = 86 <= 90)
  b.cylZ(-3.0, 1.05, 0.16, 0.36, 0.36, 0.26, 5, C.RUBBER, true, false);
  b.cylX(0.16, 1.05, -3.0, 0.36, 0.26, 5, C.RUBBER);
}

// 12 m wooden pier on timber pilings along x (-6..+6, joins flush without gap, <= 110 tris)
function buildPier12(b) {
  // Decking plank platform (12 m flush, 3.8 m wide, y = 1.25..1.44, 10 tris)
  b.box(0, 1.25, 0, 12.0, 0.19, 3.8, C.WOOD, true);
  // Longitudinal timber edge curbs on +z and -z (20 tris)
  b.box(0, 1.44,  1.80, 12.0, 0.14, 0.18, C.WOOD_D, true);
  b.box(0, 1.44, -1.80, 12.0, 0.14, 0.18, C.WOOD_D, true);
  // 4 bents of twin timber pilings (8 posts, 4-sided cylY no caps = 8 tris each -> 64 tris)
  // Plus 4 transverse cross-bearers under deck (actually 4 * 4 = 16? No, 64 + 30 = 94; use 3 bents = 6 posts * 8 = 48!)
  const bents = [-4.0, 0.0, 4.0];
  for (const px of bents) {
    // Twin round timber pilings going down to y = -2.0 (6 * 8 = 48 tris)
    b.cylY(px, -2.0,  1.55, 0.18, 0.16, 3.85, 4, C.WOOD_WET, true, false);
    b.cylY(px, -2.0, -1.55, 0.18, 0.16, 3.85, 4, C.WOOD_WET, true, false);
    // Transverse cap beam under deck (3 * 10? Too much -> use 4 tris front+back? Actually 30 + 6*12 = 102!)
  }
  // 2 longitudinal bearer beams under deck (2 * 4 = 8? box skipBottom = 10; 30 + 72 = 102! Wait: cylY n=4 capTop=true is 12 tris * 6 = 72; 30 + 72 = 102 <= 110!)
  // Add 2 mooring cleats on deck (2 * 4? No, 102 + 2*4? Keep 102 or add 1 diagonal cross-brace? 102 + 6 = 108 <= 110!)
  b.tube([-4.0, 0.25, 1.55], [0.0, 1.18, 1.55], 0.07, 0.07, 3, C.WOOD_D, false, false);
}

// 12 m piled-rock breakwater along x (-6..+6, overlapping rocks at ends so sections join without gap, <= 160 tris)
function buildBreakwater12(b) {
  // Low submerged/tidal rubble core (-6..+6 flush, y = -1.5..+0.95, 12 tris)
  b.extrudeX(0, 12.0, [
    [-3.4, -1.5], [3.4, -1.5], [2.2, 0.55], [0.7, 0.95], [-0.8, 0.90], [-2.3, 0.45],
  ], C.ROCK_B);
  // 14 large jagged armour boulders piled irregularly across crest and both slopes (14 * 10 = 140 -> 152 <= 160)
  const rocks = [
    [-5.5, -0.1,  0.3, 2.25, 1.85, 2.35, 0.2, C.ROCK_A],
    [-4.1,  0.3, -0.7, 2.35, 2.05, 2.20, 0.8, C.ROCK_C],
    [-2.9, -0.2,  1.2, 2.20, 1.65, 2.15, 1.4, C.ROCK_B],
    [-1.7,  0.5,  0.0, 2.55, 2.10, 2.45, 0.5, C.ROCK_A],
    [-0.6, -0.1, -1.3, 2.30, 1.75, 2.25, 2.1, C.ROCK_C],
    [ 0.4,  0.5,  0.4, 2.50, 2.05, 2.35, 1.1, C.ROCK_A],
    [ 1.6, -0.2,  1.3, 2.25, 1.65, 2.10, 0.3, C.ROCK_B],
    [ 2.6,  0.4, -0.5, 2.60, 2.15, 2.40, 1.8, C.ROCK_C],
    [ 3.8, -0.1,  0.9, 2.30, 1.80, 2.20, 0.9, C.ROCK_A],
    [ 4.9,  0.3, -0.6, 2.35, 1.95, 2.25, 2.4, C.ROCK_B],
    [ 5.6, -0.1,  0.4, 2.20, 1.75, 2.30, 0.4, C.ROCK_C],
    [-3.7, -0.3, -1.5, 2.15, 1.50, 2.05, 1.2, C.ROCK_B],
    [ 0.9, -0.3, -1.6, 2.20, 1.55, 2.10, 0.7, C.ROCK_A],
    [ 4.1, -0.3,  1.5, 2.10, 1.45, 2.00, 1.9, C.ROCK_C],
  ];
  for (const [rx, ry, rz, sx, sy, sz, yaw, hex] of rocks) {
    const cy = Math.cos(yaw), syw = Math.sin(yaw);
    const xf = (x, y, z) => [rx + x * cy + z * syw, ry + y, rz - x * syw + z * cy];
    const b0 = xf(-sx * 0.55, 0, -sz * 0.50);
    const b1 = xf( sx * 0.50, 0, -sz * 0.55);
    const b2 = xf( sx * 0.55, 0,  sz * 0.48);
    const b3 = xf(-sx * 0.48, 0,  sz * 0.55);
    const t0 = xf(-sx * 0.30, sy * 0.92, -sz * 0.28);
    const t1 = xf( sx * 0.32, sy * 1.04, -sz * 0.25);
    const t2 = xf( sx * 0.26, sy * 0.88,  sz * 0.30);
    const t3 = xf(-sx * 0.28, sy * 0.98,  sz * 0.26);
    b.quad(b1, b0, t0, t1, hex);
    b.quad(b2, b1, t1, t2, hex);
    b.quad(b3, b2, t2, t3, hex);
    b.quad(b0, b3, t3, t0, hex);
    b.quad(t0, t3, t2, t1, hex);
  }
}

// 1960s Baltic rail-mounted portal harbor crane (Kampnagel/TAKRAF style, UNSURE: exact span ~6 m, jib ~16 m, <= 420 tris)
function buildHarborCrane(b) {
  // Twin steel crane rails along x (10 m run, gauge 5.8 m)
  b.box(0, 0,  2.9, 10.0, 0.16, 0.22, C.STEEL_D, true);
  b.box(0, 0, -2.9, 10.0, 0.16, 0.22, C.STEEL_D, true);
  // 4 rail bogies at corners
  for (const sx of [-2.8, 2.8]) {
    for (const sz of [-2.9, 2.9]) {
      b.box(sx, 0.16, sz, 1.55, 0.52, 0.58, C.STEEL_D, true);
    }
  }
  // 4 sloped portal legs rising to portal table at y = 6.2 m (open arch underneath for trucks/rail)
  const legPts = [[-2.7, 2.9], [2.7, 2.9], [-2.7, -2.9], [2.7, -2.9]];
  for (const [lx, lz] of legPts) {
    b.tube([lx, 0.65, lz], [lx * 0.62, 6.25, lz * 0.62], 0.34, 0.26, 4, C.CRANE_BLU, false, false);
  }
  // Portal cross-girders at y = 5.6..6.4 m
  b.box(0, 5.75,  1.80, 3.85, 0.55, 0.42, C.CRANE_D, true);
  b.box(0, 5.75, -1.80, 3.85, 0.55, 0.42, C.CRANE_D, true);
  b.box( 1.75, 5.75, 0, 0.42, 0.55, 3.85, C.CRANE_D, true);
  b.box(-1.75, 5.75, 0, 0.42, 0.55, 3.85, C.CRANE_D, true);
  // Slewing pedestal column (8-sided)
  b.cylY(0, 6.25, 0, 1.45, 1.25, 1.55, 8, C.CRANE_BLU, true, false);
  // Rotating machinery house & rear counterweight (-z) + glazed operator cab (+z)
  b.box(0, 7.80, -0.85, 3.10, 2.75, 4.35, C.CRANE_BLU);
  b.box(0, 7.90, -3.25, 2.95, 1.85, 0.95, C.CONCRETE_D, true); // rear counterweight block
  b.box(0, 10.55, -0.85, 3.22, 0.16, 4.48, C.CRANE_D, true); // house roof
  // Protruding front operator cab (+z) with angled glass bay
  b.box(0, 7.75, 1.85, 1.75, 2.25, 1.45, C.CRANE_D);
  b.box(0, 8.45, 2.60, 1.55, 1.15, 0.08, C.GLASS, true);
  for (const s of [-1, 1]) {
    b.box(s * 0.90, 8.45, 1.95, 0.08, 1.15, 1.15, C.GLASS, true);
  }
  // A-frame gantry mast above machinery house
  for (const s of [-1, 1]) {
    b.tube([s * 1.05, 10.55, -0.2], [s * 0.55, 15.2, 0.6], 0.16, 0.13, 4, C.CRANE_D, false, false);
    b.tube([s * 1.05, 10.55, -2.4], [s * 0.55, 15.2, 0.6], 0.14, 0.12, 4, C.CRANE_D, false, false);
  }
  b.box(0, 15.05, 0.60, 1.35, 0.28, 0.28, C.STEEL_D, true);
  // Twin-chord level-luffing jib boom reaching forward (+z, up to y = 20.5, z = 11.8)
  for (const s of [-1, 1]) {
    b.tube([s * 0.95, 9.6, 1.3], [s * 0.45, 19.6, 9.6], 0.19, 0.14, 4, C.CRANE_BLU, false, false);
    // Upper luffing link / tie-rod from gantry apex to mid-boom
    b.tube([s * 0.55, 15.1, 0.6], [s * 0.48, 18.8, 8.4], 0.09, 0.08, 3, C.STEEL_D, false, false);
    // Articulated jib beak extending forward to hook sheave (z = 13.4, y = 21.0)
    b.tube([s * 0.45, 19.6, 9.6], [s * 0.24, 21.0, 13.4], 0.13, 0.09, 3, C.CRANE_BLU, false, false);
  }
  // Cross-braces along main boom
  for (const f of [0.28, 0.56, 0.84]) {
    const by = 9.6 + (19.6 - 9.6) * f;
    const bz = 1.3 + (9.6 - 1.3) * f;
    const bw = 1.9 - 0.95 * f;
    b.box(0, by, bz, bw, 0.18, 0.18, C.CRANE_D, true);
  }
  // Tip sheave, hanging hoist cable & steel hook block
  b.cylX(0, 21.0, 13.4, 0.34, 0.55, 6, C.STEEL_D);
  b.tube([0, 20.7, 13.4], [0, 11.5, 13.4], 0.04, 0.04, 3, C.STEEL_D, false, false);
  b.box(0, 10.8, 13.4, 0.42, 0.72, 0.32, C.OCHRE);
}

// North German / Baltic brick harbor warehouse (Speicher, ~18 x 11 m, loading dock, pitched roof, <= 220 tris)
function buildWarehouse(b) {
  // Main 2.5-story brick hull (18 x 10.5 m, eaves y = 6.8, ridge y = 10.2)
  b.box(0, 0, -0.35, 18.0, 6.8, 10.5, C.BRICK, true);
  // Stone plinth foundation band
  b.box(0, 0, -0.35, 18.18, 0.85, 10.68, C.STONE_D, true);
  // Gable pitched dark-slate roof with slight overhang
  b.extrudeX(0, 18.6, [
    [-5.95, 6.65], [5.25, 6.65], [-0.35, 10.35],
  ], C.ROOF_SLATE);
  // Brick gable end triangles filling ends cleanly
  for (const sx of [-9.02, 9.02]) {
    if (sx > 0) b.tri([sx, 6.8, 4.9], [sx, 6.8, -5.6], [sx, 10.2, -0.35], C.BRICK);
    else b.tri([sx, 6.8, -5.6], [sx, 6.8, 4.9], [sx, 10.2, -0.35], C.BRICK);
  }
  // Raised concrete loading dock platform on +z with overhanging corrugated canopy
  b.box(0, 0, 5.65, 17.6, 1.15, 1.65, C.CONCRETE, true);
  b.rotBox(0, 3.85, 5.75, 17.6, 0.14, 1.95, 0.22, 0, 0, C.ROOF_TIN);
  // 3 sliding warehouse cargo doors on +z loading dock (3 * 2 = 6 tris)
  for (const dx of [-5.4, 0.0, 5.4]) {
    b.quad([dx - 1.3, 1.15, 4.94], [dx + 1.3, 1.15, 4.94], [dx + 1.3, 3.45, 4.94], [dx - 1.3, 3.45, 4.94], C.WOOD_D);
  }
  // Upper-story industrial window row on +z and -z (10 * 2 = 20 tris)
  for (const wx of [-6.4, -3.2, 0.0, 3.2, 6.4]) {
    b.quad([wx - 0.75, 4.55, 4.94], [wx + 0.75, 4.55, 4.94], [wx + 0.75, 5.95, 4.94], [wx - 0.75, 5.95, 4.94], C.GLASS);
    b.quad([wx + 0.75, 4.55, -5.64], [wx - 0.75, 4.55, -5.64], [wx - 0.75, 5.95, -5.64], [wx + 0.75, 5.95, -5.64], C.GLASS);
  }
  // Central roof hoist dormer (Speicherluke) facing +z with hoist beam
  b.box(0, 6.9, 3.85, 2.8, 2.85, 2.4, C.BRICK_D, true);
  b.extrudeZ(3.95, 2.75, [[-1.55, 9.65], [1.55, 9.65], [0, 10.65]], C.ROOF_SLATE);
  b.box(0, 9.95, 5.45, 0.22, 0.22, 1.35, C.STEEL_D, true);
  // Brick chimney stack
  b.box(-6.8, 8.2, -2.5, 0.85, 2.9, 0.85, C.BRICK_D, true);
}

// Baltic harbor fish auction & packing hall (Fischhalle, ~20 x 12 m, monitor roof, loading bays, <= 260 tris)
function buildFishHall(b) {
  // Lower brick dado + upper pale-plaster hall walls (20 x 11.4 m)
  b.box(0, 0, -0.3, 20.0, 2.2, 11.4, C.BRICK, true);
  b.box(0, 2.2, -0.3, 19.9, 3.4, 11.3, C.PLASTER, true);
  // Shallow pitched hall roof (20.6 x 12.2 m)
  b.extrudeX(0, 20.6, [
    [-6.35, 5.50], [5.75, 5.50], [-0.30, 7.35],
  ], C.ROOF_TIN);
  // Raised clerestory skylight monitor along roof ridge
  b.box(0, 6.75, -0.3, 14.5, 1.35, 3.2, C.PLASTER_D, true);
  b.extrudeX(0, 14.9, [
    [-2.05, 8.05], [1.45, 8.05], [-0.30, 8.85],
  ], C.ROOF_SLATE);
  // Clerestory glass bands along +z and -z of roof monitor
  b.quad([-6.8, 7.15, 1.34], [6.8, 7.15, 1.34], [6.8, 7.85, 1.34], [-6.8, 7.85, 1.34], C.GLASS);
  b.quad([6.8, 7.15, -1.94], [-6.8, 7.15, -1.94], [-6.8, 7.85, -1.94], [6.8, 7.85, -1.94], C.GLASS);
  // Front concrete loading apron + sloped truck ramp (+z)
  b.box(0, 0, 6.1, 19.6, 0.95, 1.6, C.CONCRETE, true);
  b.extrudeZ(6.1, 1.5, [[9.8, 0], [11.8, 0], [9.8, 0.95]], C.CONCRETE_D);
  // Overhanging corrugated awning supported by 4 steel posts
  b.rotBox(0, 4.15, 6.2, 19.6, 0.14, 2.1, 0.18, 0, 0, C.ROOF_TIN);
  for (const px of [-8.8, -3.0, 3.0, 8.8]) {
    b.box(px, 0.95, 6.75, 0.16, 3.15, 0.16, C.STEEL_D, true);
  }
  // 3 wide roller-shutter auction doors on +z + rear doors on -z
  for (const dx of [-6.0, 0.0, 6.0]) {
    b.quad([dx - 1.75, 0.95, 5.44], [dx + 1.75, 0.95, 5.44], [dx + 1.75, 3.65, 5.44], [dx - 1.75, 3.65, 5.44], C.STEEL);
    b.quad([dx + 1.4, 0.2, -6.04], [dx - 1.4, 0.2, -6.04], [dx - 1.4, 3.2, -6.04], [dx + 1.4, 3.2, -6.04], C.STEEL_D);
  }
  // Side office windows
  for (const wz of [-3.2, 0.0, 3.0]) {
    b.quad([10.04, 2.8, wz + 0.85], [10.04, 2.8, wz - 0.85], [10.04, 4.3, wz - 0.85], [10.04, 4.3, wz + 0.85], C.GLASS);
    b.quad([-10.04, 2.8, wz - 0.85], [-10.04, 2.8, wz + 0.85], [-10.04, 4.3, wz + 0.85], [-10.04, 4.3, wz - 0.85], C.GLASS);
  }
  // Stacked wooden fish crates on loading apron
  b.box(-8.0, 0.95, 6.2, 1.15, 0.72, 0.85, C.WOOD_PALE, true);
  b.box( 8.0, 0.95, 6.2, 1.25, 0.64, 0.85, C.WOOD, true);
}

// Harbor concrete grain elevator & silo battery (~15 x 10 m, 23 m tall, <= 260 tris)
function buildGrainSilo(b) {
  // Concrete base podium
  b.box(0, 0, 0, 14.8, 2.6, 8.6, C.CONCRETE_D, true);
  // 4 tall cylindrical concrete silo bins (8-sided, r = 2.15, h = 17.5 m -> 4 * 24 = 96 tris)
  const bins = [[-4.8, -2.0], [-4.8, 2.0], [-0.8, -2.0], [-0.8, 2.0]];
  for (const [bx, bz] of bins) {
    b.cylY(bx, 2.5, bz, 2.15, 2.15, 16.5, 8, C.CONCRETE, true, false);
  }
  // Conveyor gallery bridge atop the 4 silos
  b.box(-2.8, 19.0, 0, 8.8, 2.2, 3.1, C.CONCRETE_D, true);
  b.box(-2.8, 21.2, 0, 9.1, 0.25, 3.35, C.ROOF_SLATE, true);
  // Taller square concrete headhouse / elevator tower on +x (23.5 m tall)
  b.box(4.6, 2.5, 0, 5.2, 19.5, 6.4, C.CONCRETE, true);
  b.box(4.6, 22.0, 0, 4.6, 2.2, 5.4, C.CONCRETE_D, true);
  b.box(4.6, 24.2, 0, 4.9, 0.25, 5.7, C.ROOF_SLATE, true);
  // Headhouse vertical window strips (+z and -z)
  for (const wy of [6.5, 11.5, 16.5, 22.5]) {
    b.quad([3.4, wy, 3.24], [5.8, wy, 3.24], [5.8, wy + 1.35, 3.24], [3.4, wy + 1.35, 3.24], C.GLASS);
    b.quad([5.8, wy, -3.24], [3.4, wy, -3.24], [3.4, wy + 1.35, -3.24], [5.8, wy + 1.35, -3.24], C.GLASS);
  }
  // Ground-level truck/rail loading canopy & grain chute on +z
  b.box(4.6, 0, 4.4, 4.6, 0.22, 2.6, C.ASPHALT, true);
  b.box(4.6, 4.2, 4.3, 4.8, 0.22, 2.4, C.ROOF_TIN, true);
  b.box(2.4, 0, 5.3, 0.22, 4.2, 0.22, C.STEEL_D, true);
  b.box(6.8, 0, 5.3, 0.22, 4.2, 0.22, C.STEEL_D, true);
  // Angled ship-loading grain chute pipe toward +z
  b.tube([4.6, 13.5, 3.1], [4.6, 8.8, 6.6], 0.28, 0.24, 5, C.STEEL, false, true);
}

// Pier-head harbor entrance light / mole beacon (~7.5 m tall, red/white iron tower, <= 80 tris)
function buildHarborLightClean(b) {
  // Octagonal/hex stone base (6-sided, capTop=true -> 18 tris)
  b.cylY(0, 0, 0, 1.35, 1.18, 1.25, 6, C.STONE, true, false);
  // Tapered red-white-red tower (6-sided, no caps -> 3 * 12 = 36 tris)
  b.cylY(0, 1.25, 0, 0.90, 0.78, 2.15, 6, C.RED_SIG, false, false);
  b.cylY(0, 3.40, 0, 0.78, 0.70, 1.05, 6, C.WHITE, false, false);
  b.cylY(0, 4.45, 0, 0.70, 0.98, 0.35, 6, C.STEEL_D, false, false); // flared gallery corbel
  // Glazed lantern room (5-sided = 10 tris) + conical red dome (5-sided = 10 tris) -> 18+36+10+10 = 74 <= 80!
  b.cylY(0, 4.80, 0, 0.68, 0.68, 1.15, 5, C.GLASS, false, false);
  b.cylY(0, 5.95, 0, 0.78, 0.02, 0.95, 5, C.RED_SIG, false, false);
}

// Classic Baltic coastal lighthouse (~25 m tall, white masonry with red daymark band, gallery & lantern, <= 260 tris)
function buildLighthouse(b) {
  // Octagonal stone base plinth (8-sided, capTop -> 24 tris)
  b.cylY(0, 0, 0, 3.65, 3.40, 2.40, 8, C.STONE_D, true, false);
  // Small entrance porch on +z with pitched roof & dark oak door (24 tris)
  b.box(0, 0, 3.65, 2.4, 2.85, 1.85, C.WHITE_D, true);
  b.extrudeZ(3.65, 2.05, [[-1.35, 2.80], [1.35, 2.80], [0, 3.65]], C.ROOF_SLATE);
  b.quad([-0.55, 0.1, 4.60], [0.55, 0.1, 4.60], [0.55, 2.15, 4.60], [-0.55, 2.15, 4.60], C.WOOD_D);
  // Tapered masonry shaft: white lower, muted red daymark band, white upper (10-sided, 3 * 20 = 60 tris)
  b.cylY(0, 2.40, 0, 3.15, 2.55, 7.80, 10, C.WHITE, false, false);
  b.cylY(0, 10.20, 0, 2.55, 2.30, 3.40, 10, C.RED_SIG, false, false);
  b.cylY(0, 13.60, 0, 2.30, 1.95, 5.40, 10, C.WHITE, false, false);
  // Recessed dark tower windows at 3 heights (+z and -z, 6 * 2 = 12 tris)
  for (const [wy, wr] of [[6.2, 2.87], [11.6, 2.45], [16.4, 2.13]]) {
    b.quad([-0.38, wy, wr + 0.04], [0.38, wy, wr + 0.04], [0.38, wy + 1.05, wr + 0.04], [-0.38, wy + 1.05, wr + 0.04], C.GLASS);
    b.quad([0.38, wy, -wr - 0.04], [-0.38, wy, -wr - 0.04], [-0.38, wy + 1.05, -wr - 0.04], [0.38, wy + 1.05, -wr - 0.04], C.GLASS);
  }
  // Flared stone/iron gallery corbel & walkway deck (10-sided: 20 + 30 = 50 tris)
  b.cylY(0, 19.00, 0, 1.95, 2.75, 0.85, 10, C.CONCRETE_D, false, false);
  b.cylY(0, 19.85, 0, 2.75, 2.75, 0.35, 10, C.STEEL_D, true, false);
  // Gallery railing ring (8-sided open band = 16 tris)
  b.cylY(0, 20.95, 0, 2.68, 2.68, 0.14, 8, C.STEEL_D, false, false);
  // Watchroom drum + glazed lantern house (8-sided: 16 + 16 = 32 tris)
  b.cylY(0, 20.20, 0, 1.75, 1.75, 1.15, 8, C.WHITE_D, false, false);
  b.cylY(0, 21.35, 0, 1.65, 1.65, 1.95, 8, C.GLASS, false, false);
  // Copper-patina cupola dome (2-tier 8-sided = 16 + 16 = 32 tris) + lightning finial (6 tris) -> total ~256 <= 260!
  b.cylY(0, 23.30, 0, 1.82, 1.15, 0.95, 8, C.COPPER, false, false);
  b.cylY(0, 24.25, 0, 1.15, 0.04, 0.75, 8, C.COPPER, false, false);
  b.cylY(0, 25.00, 0, 0.06, 0.02, 0.85, 3, C.STEEL_D, false, false);
}

// Wooden Baltic fishing cutter A (17 m Ostseekutter, blue-grey hull, aft wheelhouse, derrick mast, <= 380 tris)
function buildBoatFishingA(b) {
  // Curved lofted wooden hull (y = -1.6 below waterline to +1.75 bow sheer, z = -8.2..+8.6)
  // 8-pt cross-section rings (8 * 2 * 5 = 80 tris + caps = 92 tris)
  const hullRings = [
    { z: -8.1, pts: [[-0.45, -1.0], [0.45, -1.0], [1.65, -0.1], [1.85, 1.15], [1.65, 1.25], [-1.65, 1.25], [-1.85, 1.15], [-1.65, -0.1]] },
    { z: -5.2, pts: [[-0.75, -1.55], [0.75, -1.55], [2.25, -0.2], [2.45, 1.15], [2.25, 1.25], [-2.25, 1.25], [-2.45, 1.15], [-2.25, -0.2]] },
    { z: -1.0, pts: [[-0.85, -1.65], [0.85, -1.65], [2.45, -0.25], [2.60, 1.20], [2.40, 1.30], [-2.40, 1.30], [-2.60, 1.20], [-2.45, -0.25]] },
    { z:  3.5, pts: [[-0.65, -1.55], [0.65, -1.55], [2.05, -0.15], [2.25, 1.38], [2.05, 1.48], [-2.05, 1.48], [-2.25, 1.38], [-2.05, -0.15]] },
    { z:  6.6, pts: [[-0.30, -1.25], [0.30, -1.25], [1.10, 0.0], [1.32, 1.65], [1.15, 1.75], [-1.15, 1.75], [-1.32, 1.65], [-1.10, 0.0]] },
    { z:  8.5, pts: [[-0.08, -0.70], [0.08, -0.70], [0.16, 0.2], [0.22, 1.92], [0.16, 2.00], [-0.16, 2.00], [-0.22, 1.92], [-0.16, 0.2]] },
  ];
  b.loftZ(hullRings, C.BLU_HULL, true, true);
  // Rust-red lower antifouling hull band (subtle chine below waterline)
  b.box(0, -1.68, -0.2, 0.34, 0.45, 13.5, C.RUST, true); // keel bar
  // Timber working deck & raised gunwale cap rails
  b.box(0, 1.22, -0.4, 4.35, 0.14, 13.4, C.WOOD, true);
  for (const s of [-1, 1]) {
    b.box(s * 2.28, 1.25, -0.6, 0.22, 0.48, 12.2, C.CREAM, true);
  }
  // Forward fish-hold hatch coaming + wooden deck boxes
  b.box(0, 1.36, 1.6, 2.1, 0.52, 2.4, C.WOOD_D, true);
  b.box(0, 1.88, 1.6, 2.2, 0.10, 2.5, C.WOOD_PALE, true);
  // Trawl winch drum forward of wheelhouse
  b.cylX(0, 1.72, -0.65, 0.36, 1.55, 6, C.STEEL_D);
  // Aft wooden/cream wheelhouse with raked front brow, dark bridge windows & exhaust stack
  b.box(0, 1.36, -4.15, 2.65, 2.25, 3.15, C.CREAM, true);
  b.box(0, 3.61, -4.05, 2.88, 0.16, 3.45, C.WOOD_D, true); // wheelhouse roof overhang
  b.quad([-1.15, 2.55, -2.54], [1.15, 2.55, -2.54], [1.15, 3.35, -2.54], [-1.15, 3.35, -2.54], C.GLASS);
  for (const s of [-1, 1]) {
    const sx = s * 1.35;
    if (s > 0) b.quad([sx, 2.55, -2.85], [sx, 2.55, -4.85], [sx, 3.35, -4.85], [sx, 3.35, -2.85], C.GLASS);
    else b.quad([sx, 2.55, -4.85], [sx, 2.55, -2.85], [sx, 3.35, -2.85], [sx, 3.35, -4.85], C.GLASS);
  }
  b.cylY(0.55, 3.75, -4.85, 0.16, 0.15, 1.45, 5, C.STEEL_D, true, false); // exhaust funnel
  // Foremast + angled cargo/net derrick boom + aft mizzen/radar mast + stays
  b.cylY(0, 1.36, 4.35, 0.16, 0.09, 7.6, 5, C.WOOD_PALE, true, false);
  b.tube([0, 2.8, 4.25], [0, 6.4, 0.4], 0.09, 0.07, 4, C.WOOD, false, true); // derrick boom
  b.cylY(0, 3.75, -3.55, 0.09, 0.06, 3.6, 4, C.STEEL_D, true, false); // wheelhouse mast
  // Stern trawl gallows frame (-z)
  for (const s of [-1, 1]) {
    b.tube([s * 1.45, 1.35, -7.2], [s * 1.15, 3.55, -7.4], 0.10, 0.09, 4, C.STEEL, false, false);
  }
  b.box(0, 3.50, -7.4, 2.45, 0.18, 0.18, C.STEEL, true);
}

// Wooden Baltic fishing cutter B (~14.5 m green-hulled transom cutter, forward wheelhouse, twin outrigger booms, <= 380 tris)
function buildBoatFishingB(b) {
  // Distinct shorter beamier green hull (z = -7.0..+7.4, y = -1.5..+1.8)
  const hullRings = [
    { z: -6.9, pts: [[-0.65, -0.95], [0.65, -0.95], [1.95, -0.10], [2.15, 1.10], [1.95, 1.22], [-1.95, 1.22], [-2.15, 1.10], [-1.95, -0.10]] },
    { z: -3.2, pts: [[-0.85, -1.48], [0.85, -1.48], [2.35, -0.20], [2.50, 1.15], [2.30, 1.28], [-2.30, 1.28], [-2.50, 1.15], [-2.35, -0.20]] },
    { z:  1.2, pts: [[-0.78, -1.50], [0.78, -1.50], [2.25, -0.18], [2.42, 1.28], [2.22, 1.40], [-2.22, 1.40], [-2.42, 1.28], [-2.25, -0.18]] },
    { z:  4.8, pts: [[-0.38, -1.25], [0.38, -1.25], [1.28, -0.05], [1.48, 1.55], [1.30, 1.66], [-1.30, 1.66], [-1.48, 1.55], [-1.28, -0.05]] },
    { z:  7.3, pts: [[-0.08, -0.65], [0.08, -0.65], [0.16, 0.25], [0.22, 1.85], [0.16, 1.94], [-0.16, 1.94], [-0.22, 1.85], [-0.16, 0.25]] },
  ];
  b.loftZ(hullRings, C.GRN_HULL, true, true);
  // Deck & ochre sheer bulwark
  b.box(0, 1.18, -0.3, 4.15, 0.14, 11.4, C.WOOD_D, true);
  for (const s of [-1, 1]) {
    b.box(s * 2.18, 1.22, -0.5, 0.20, 0.45, 10.6, C.OCHRE, true);
  }
  // Forward-set timber wheelhouse (z = +1.8, classic Baltic Krabbenkutter silhouette)
  b.box(0, 1.32, 1.75, 2.45, 2.15, 2.65, C.WOOD_PALE, true);
  b.box(0, 3.47, 1.85, 2.68, 0.16, 2.95, C.ROOF_RED, true);
  b.quad([-1.05, 2.45, 3.10], [1.05, 2.45, 3.10], [1.05, 3.22, 3.10], [-1.05, 3.22, 3.10], C.GLASS);
  for (const s of [-1, 1]) {
    const sx = s * 1.25;
    if (s > 0) b.quad([sx, 2.45, 2.75], [sx, 2.45, 0.95], [sx, 3.22, 0.95], [sx, 3.22, 2.75], C.GLASS);
    else b.quad([sx, 2.45, 0.95], [sx, 2.45, 2.75], [sx, 3.22, 2.75], [sx, 3.22, 0.95], C.GLASS);
  }
  b.cylY(-0.55, 3.60, 1.05, 0.15, 0.14, 1.35, 5, C.STEEL_D, true, false);
  // Central A-frame mast + twin angled outrigger net booms (classic coastal beam-trawler look!)
  for (const s of [-1, 1]) {
    b.tube([s * 1.15, 1.35, -0.45], [s * 0.25, 7.6, -0.45], 0.13, 0.08, 4, C.CREAM, false, false);
    b.tube([s * 1.15, 2.25, -0.45], [s * 4.25, 6.2, -1.65], 0.09, 0.06, 4, C.WOOD, false, true);
  }
  b.box(0, 7.45, -0.45, 0.95, 0.18, 0.18, C.CREAM, true);
  // Aft working deck fish-sorting table, net drum & stacked crates
  b.cylX(0, 1.85, -4.65, 0.58, 2.35, 8, C.NET_D);
  b.box(-1.05, 1.32, -2.55, 1.25, 0.58, 1.35, C.WOOD, true);
  b.box( 1.05, 1.32, -2.55, 1.15, 0.52, 1.25, C.CREAM, true);
}

// 4.2 m wooden Baltic rowing dinghy (pointed bow, flat transom, 2 thwarts, <= 60 tris)
function buildBoatRow(b) {
  // 4-ring lofted open-looking dinghy hull (4-pt U-section? Wait: closed 5-pt ring = 5*2*3 = 30 + 6 caps = 36 tris!)
  const rings = [
    { z: -2.05, pts: [[-0.42, -0.22], [0.42, -0.22], [0.58, 0.48], [-0.58, 0.48]] },
    { z: -0.55, pts: [[-0.58, -0.28], [0.58, -0.28], [0.76, 0.44], [-0.76, 0.44]] },
    { z:  0.85, pts: [[-0.45, -0.25], [0.45, -0.25], [0.62, 0.50], [-0.62, 0.50]] },
    { z:  2.15, pts: [[-0.04, -0.14], [0.04, -0.14], [0.08, 0.62], [-0.08, 0.62]] },
  ];
  b.loftZ(rings, C.WOOD, true, true); // 4*2*3 + 4 = 28 tris!
  // 2 dark wooden thwarts (benches) across top + bow/stern gunwale trim (2 * 10 = 20 -> 48 tris <= 60!)
  b.box(0, 0.44, -0.45, 1.44, 0.08, 0.30, C.WOOD_D, true);
  b.box(0, 0.46,  0.65, 1.22, 0.08, 0.30, C.WOOD_D, true);
  // Short moored oar resting inside (10 tris -> 58 <= 60!)
  b.rotBox(0.28, 0.54, 0.05, 0.08, 0.05, 2.45, 0, 0.14, 0, C.WOOD_PALE);
}

// 6 m wooden coastal fishing-net drying rack with sagging draped net (<= 90 tris)
function buildNetRack(b) {
  // 3 timber posts (3-sided = 6 tris each -> 18 tris) + top horizontal pole (6 tris) = 24 tris
  for (const px of [-2.8, 0.0, 2.8]) {
    b.cylY(px, 0, 0, 0.08, 0.07, 2.25, 3, C.WOOD_D, false, false);
  }
  b.tube([-3.0, 2.15, 0], [3.0, 2.15, 0], 0.06, 0.06, 3, C.WOOD, false, false);
  // Draped sagging fishing net hanging from top bar (6 panels * 2 sides * 2 tris = 24? Let's do 6 x 2 grid = 12 quads * 4 = 48 tris -> 24 + 48 = 72 <= 90!)
  const xs = [-2.65, -1.75, -0.88, 0.0, 0.88, 1.75, 2.65];
  const topY = [2.15, 1.96, 1.98, 2.15, 1.97, 1.95, 2.15];
  const botY = [0.42, 0.25, 0.52, 0.36, 0.22, 0.48, 0.34];
  const midZ = [0.06, 0.22, 0.14, 0.08, 0.24, 0.16, 0.06];
  for (let i = 0; i < 6; i++) {
    const x0 = xs[i], x1 = xs[i + 1];
    const p00 = [x0, topY[i], 0.04], p10 = [x1, topY[i + 1], 0.04];
    const p01 = [x0, (topY[i] + botY[i]) * 0.5, midZ[i]], p11 = [x1, (topY[i + 1] + botY[i + 1]) * 0.5, midZ[i + 1]];
    const p02 = [x0, botY[i], 0.12], p12 = [x1, botY[i + 1], 0.12];
    const col = i % 2 ? C.NET_D : C.WOOD_WET;
    b.quad(p01, p11, p10, p00, col); b.quad(p00, p10, p11, p01, C.NET_D);
    b.quad(p02, p12, p11, p01, C.NET_D); b.quad(p01, p11, p12, p02, col);
  }
}

// Baltic wicker beach chair (Strandkorb: 1.22 m wide, 0.78 m deep, 1.65 m high, <= 60 tris)
function buildBeachChair(b) {
  // Lower wicker seat base (10 tris)
  b.box(0, 0, -0.04, 1.22, 0.44, 0.78, C.WICKER, true);
  // Muted blue-grey seat cushion + cream backrest cushion (20 tris)
  b.box(0, 0.44, 0.02, 1.06, 0.12, 0.64, C.CANVAS_B, true);
  b.box(0, 0.56, -0.32, 1.06, 0.98, 0.12, C.CREAM, true);
  // Wicker side cheeks (20 tris) + overhanging blue-grey hood canopy (10 tris) -> 60 tris exact
  b.box(-0.56, 0.44, -0.06, 0.10, 1.10, 0.74, C.WICKER, true);
  b.box( 0.56, 0.44, -0.06, 0.10, 1.10, 0.74, C.WICKER, true);
  b.box(0, 1.54, 0.02, 1.24, 0.12, 0.88, C.CANVAS_B, true);
}

// Baltic wooden seaside beach kiosk (Imbiss, ~4.4 x 3.0 m, serving hatch, overhanging awning, <= 140 tris)
function buildBeachKiosk(b) {
  // Timber floor deck platform (10 tris)
  b.box(0, 0, 0.15, 4.5, 0.18, 3.3, C.WOOD_D, true);
  // Main planked kiosk walls (4.2 x 2.6 m, y = 0.18..2.65, 10 tris)
  b.box(0, 0.18, -0.15, 4.2, 2.48, 2.6, C.CREAM, true);
  // Lower muted blue-grey timber wainscoting around front & sides (10 tris)
  b.box(0, 0.18, -0.15, 4.26, 1.05, 2.66, C.CANVAS_B, true);
  // Recessed dark serving hatch window on +z (2 tris) + wooden counter shelf (10 tris)
  b.quad([-1.35, 1.25, 1.18], [1.35, 1.25, 1.18], [1.35, 2.25, 1.18], [-1.35, 2.25, 1.18], C.GLASS);
  b.box(0, 1.18, 1.38, 2.95, 0.10, 0.44, C.WOOD, true);
  // Open hinged wooden top shutter / awning hood propped over counter (+z, 12 tris)
  b.rotBox(0, 2.48, 1.72, 3.15, 0.09, 1.15, 0.34, 0, 0, C.CANVAS_B);
  // 2 slender timber veranda posts under front eaves (2 * 6 = 12 tris)
  b.cylY(-1.95, 0.18, 1.65, 0.06, 0.06, 2.35, 3, C.WOOD_D, false, false);
  b.cylY( 1.95, 0.18, 1.65, 0.06, 0.06, 2.35, 3, C.WOOD_D, false, false);
  // Pitched shingled/felt roof overhanging front counter (extrudeX 6-pt? 3-pt = 12 tris)
  b.extrudeX(0, 4.75, [
    [-1.75, 2.58], [1.95, 2.52], [-0.05, 3.55],
  ], C.ROOF_SLATE);
  // Fascia signboard strip above awning (no text, 10 tris) + side door (2 tris) + trash bin (12 tris) -> total ~102 <= 140!
  b.box(0, 2.62, 1.88, 3.6, 0.36, 0.10, C.OCHRE, true);
  b.quad([2.13, 0.22, -0.85], [2.13, 0.22, 0.05], [2.13, 2.15, 0.05], [2.13, 2.15, -0.85], C.WOOD_D);
  b.cylY(2.55, 0, 1.25, 0.24, 0.26, 0.72, 5, C.STEEL_D, true, false);
}

// 12 m coastal wooden groyne (Buhne: row of weathered timber posts running into sea along +z, -6..+6, <= 60 tris)
function buildGroyne12(b) {
  // 8 slightly varied round wooden posts along z = -5.25..+5.25 (3-sided with capTop = 7? No, 3*2+1 = 7 tris * 7 = 49 + waling rail 10 = 59 <= 60!)
  // Wait: cylY with n=3, capTop=true -> 3*2 + 3 = 9 tris! 6 posts * 9 = 54? No, 6 posts * 8? Wait: cylY n=3 capTop=false is 6 tris!
  // Let's use 8 posts (cylY n=3, capTop=false -> 6 tris + 1 top tri = 7 tris! Wait: 8 * 6 = 48 + 10-tri horizontal timber waling rail = 58 <= 60!)
  const zs = [-5.3, -3.8, -2.3, -0.8, 0.7, 2.2, 3.7, 5.2];
  for (let i = 0; i < zs.length; i++) {
    const z = zs[i];
    const ox = (i % 2 ? 0.14 : -0.14);
    const h = 1.05 + ((i * 3) % 4) * 0.11 - (z + 6) * 0.025; // gently steps down toward sea (+z)
    b.cylY(ox, -1.5, z, 0.15, 0.13, h + 1.5, 3, i % 3 === 0 ? C.WOOD_WET : C.WOOD_D, false, false);
  }
  // Horizontal timber waling plank binding the 12 m groyne flush from z = -6 to +6 (10 tris -> 48 + 10 = 58 <= 60)
  b.box(0, 0.55, 0, 0.14, 0.22, 12.0, C.WOOD, true);
}

// 12 m of anti-landing steel beam obstacles at the waterline along x (-6..+6, <= 90 tris)
function buildBeachSteel(b) {
  // 4 heavy angled steel-beam landing obstacles (inspired by coastal Czech hedgehogs / steel beach ramps)
  const xs = [-4.5, -1.5, 1.5, 4.5];
  for (let i = 0; i < xs.length; i++) {
    const x = xs[i];
    // Concrete/sand anchor block at waterline (4-sided = 10 tris? 4*10=40, leaves 50 -> 4*12=48 -> 88 <= 90!)
    b.box(x, -0.35, -0.15, 0.95, 0.52, 0.95, C.CONCRETE_D, true);
    // Angled heavy steel I-beam ramming rail pointing seaward (+z) + brace (2 * 6 = 12 tris -> 4 * 22 = 88 <= 90!)
    b.tube([x, 0.05, -0.45], [x, 1.48, 0.95], 0.11, 0.09, 3, i % 2 ? C.RUST : C.STEEL_D, false, false);
    b.tube([x, 0.12,  0.25], [x, 0.95, 0.45], 0.08, 0.07, 3, C.STEEL, false, false);
  }
}

// Low concrete coastal defense bunker half-buried in a grassy sand dune (~7.5 x 6.5 m, <= 160 tris)
function buildBeachBunker(b) {
  // Irregular sand/grass dune mound wrapping rear (-z) and sides (extrudeX + side cheeks)
  b.extrudeX(0, 7.6, [
    [-3.6, 0.0], [2.4, 0.0], [1.6, 1.95], [-0.4, 2.35], [-2.5, 1.65],
  ], C.SAND);
  // Grassy dune cap over rear/top of bunker
  b.extrudeX(0, 6.4, [
    [-3.1, 1.35], [1.2, 1.85], [-0.4, 2.48], [-2.2, 1.95],
  ], C.DUNE_GR);
  // Exposed weathered concrete casemate front face (+z) emerging from the dune
  b.box(0, 0, 1.65, 4.6, 2.05, 1.65, C.CONCRETE, true);
  // Overhanging reinforced concrete blast roof slab / eyebrow over firing slit
  b.box(0, 1.92, 1.95, 5.0, 0.34, 2.15, C.CONCRETE_D, true);
  // Deep recessed horizontal firing embrasure slit (+z) framed by stepped concrete cheeks
  b.box(-1.65, 0.95, 2.52, 1.25, 0.95, 0.24, C.CONCRETE_D, true);
  b.box( 1.65, 0.95, 2.52, 1.25, 0.95, 0.24, C.CONCRETE_D, true);
  b.quad([-1.05, 1.12, 2.50], [1.05, 1.12, 2.50], [1.05, 1.68, 2.50], [-1.05, 1.68, 2.50], C.STEEL_D);
  // Steel observation cupola / periscope hood protruding slightly above concrete roof (6-sided)
  b.cylY(-1.25, 2.24, 1.55, 0.55, 0.48, 0.42, 6, C.STEEL_D, true, false);
  // Rear concrete entrance trench wing-walls & steel blast door (-z)
  b.box(-1.15, 0, -3.15, 0.35, 1.55, 1.45, C.CONCRETE_D, true);
  b.box( 1.15, 0, -3.15, 0.35, 1.55, 1.45, C.CONCRETE_D, true);
  b.quad([0.75, 0.05, -3.55], [-0.75, 0.05, -3.55], [-0.75, 1.45, -3.55], [0.75, 1.45, -3.55], C.STEEL_D);
}

// ---------------- Part 3: Coast houses (+ _far <= 40 tris) ----------------

// Helper: framed window quad on +z/-z or +x/-x face (6 tris: pale frame + recessed dark glass? Use 4 tris: 2 frame + 2 glass)
function winZ(b, cx, cy, z, w, h, dir, frameHex = C.WHITE) {
  const hw = w / 2, hh = h / 2, fw = hw + 0.09, fh = hh + 0.09;
  const zf = z + dir * 0.02, zg = z + dir * 0.04;
  if (dir > 0) {
    b.quad([cx - fw, cy - fh, zf], [cx + fw, cy - fh, zf], [cx + fw, cy + fh, zf], [cx - fw, cy + fh, zf], frameHex);
    b.quad([cx - hw, cy - hh, zg], [cx + hw, cy - hh, zg], [cx + hw, cy + hh, zg], [cx - hw, cy + hh, zg], C.GLASS);
  } else {
    b.quad([cx + fw, cy - fh, zf], [cx - fw, cy - fh, zf], [cx - fw, cy + fh, zf], [cx + fw, cy + fh, zf], frameHex);
    b.quad([cx + hw, cy - hh, zg], [cx - hw, cy - hh, zg], [cx - hw, cy + hh, zg], [cx + hw, cy + hh, zg], C.GLASS);
  }
}

function winX(b, x, cy, cz, w, h, dir, frameHex = C.WHITE) {
  const hw = w / 2, hh = h / 2, fw = hw + 0.09, fh = hh + 0.09;
  const xf = x + dir * 0.02, xg = x + dir * 0.04;
  if (dir > 0) {
    b.quad([xf, cy - fh, cz + fw], [xf, cy - fh, cz - fw], [xf, cy + fh, cz - fw], [xf, cy + fh, cz + fw], frameHex);
    b.quad([xg, cy - hh, cz + hw], [xg, cy - hh, cz - hw], [xg, cy + hh, cz - hw], [xg, cy + hh, cz + hw], C.GLASS);
  } else {
    b.quad([xf, cy - fh, cz - fw], [xf, cy - fh, cz + fw], [xf, cy + fh, cz + fw], [xf, cy + fh, cz - fw], frameHex);
    b.quad([xg, cy - hh, cz - hw], [xg, cy - hh, cz + hw], [xg, cy + hh, cz + hw], [xg, cy + hh, cz - hw], C.GLASS);
  }
}

// Long, low Baltic thatched-roof cottage (Reetdachhaus: ~15 x 8.4 m, whitewashed walls, half-hipped thick reed roof, <= 260 tris)
function buildHouseThatch(b) {
  // Dark tarred stone plinth + low whitewashed brick walls (y = 0..2.75)
  b.box(0, 0, 0, 14.8, 0.45, 8.2, C.STONE_D, true);
  b.box(0, 0.45, 0, 14.6, 2.30, 8.0, C.WHITE, true);
  // Thick hipped/half-hipped thatched roof (lofted in Z? Use 4-sided pyramid/hipped frustum via 2-ring loft or custom hipped roof!)
  // Thick overhanging reed eaves (y = 2.45..7.15), rounded/thick profile using 2-tier hipped reed shell (32 tris)
  const roofTier = (x0, z0, y0, x1, z1, y1, hex) => {
    b.quad([-x0, y0,  z0], [ x0, y0,  z0], [ x1, y1,  z1], [-x1, y1,  z1], hex); // +z
    b.quad([ x0, y0, -z0], [-x0, y0, -z0], [-x1, y1, -z1], [ x1, y1, -z1], hex); // -z
    b.quad([ x0, y0,  z0], [ x0, y0, -z0], [ x1, y1, -z1], [ x1, y1,  z1], hex); // +x
    b.quad([-x0, y0, -z0], [-x0, y0,  z0], [-x1, y1,  z1], [-x1, y1, -z1], hex); // -x
  };
  roofTier(7.95, 4.75, 2.45, 6.45, 2.35, 5.15, C.THATCH);
  roofTier(6.45, 2.35, 5.15, 4.85, 0.22, 7.10, C.THATCH_D);
  // Thick reed ridge heather cap along top
  b.box(0, 6.95, 0, 9.8, 0.32, 0.56, C.THATCH_D, true);
  // Classic thatched entrance gable dormer (Zwerchhaus) on +z
  b.box(0, 0.45, 4.05, 3.1, 3.25, 0.75, C.WHITE, true);
  b.extrudeZ(4.15, 1.35, [[-1.95, 3.45], [1.95, 3.45], [0, 5.15]], C.THATCH);
  // Dark painted wooden Dutch door + doorstep (+z)
  b.box(0, 0, 4.58, 1.65, 0.22, 0.65, C.STONE, true);
  b.quad([-0.55, 0.22, 4.46], [0.55, 0.22, 4.46], [0.55, 2.25, 4.46], [-0.55, 2.25, 4.46], C.GRN_HULL);
  // Framed windows on +z, -z, and both gable ends
  for (const wx of [-5.2, -2.7, 2.7, 5.2]) {
    winZ(b, wx, 1.55,  4.0, 1.05, 1.05,  1, C.WHITE_D);
    winZ(b, wx, 1.55, -4.0, 1.05, 1.05, -1, C.WHITE_D);
  }
  winZ(b, 0, 3.15, 4.42, 0.85, 0.80, 1, C.WHITE_D); // dormer window
  for (const wz of [-1.8, 1.8]) {
    winX(b,  7.3, 1.55, wz, 0.95, 1.05,  1, C.WHITE_D);
    winX(b, -7.3, 1.55, wz, 0.95, 1.05, -1, C.WHITE_D);
  }
  // Whitewashed brick chimney rising through thatch
  b.box(-2.4, 5.6, -0.6, 0.85, 2.55, 0.85, C.BRICK, true);
  b.box(-2.4, 8.15, -0.6, 0.98, 0.16, 0.98, C.STONE_D, true);
}

function buildHouseThatchFar(b) {
  b.box(0, 0, 0, 14.6, 2.75, 8.0, C.WHITE, true); // 10 tris
  // Single-tier hipped thatched roof (8 + 2 = 10 tris)
  const x0 = 7.9, z0 = 4.7, y0 = 2.45, x1 = 5.0, z1 = 0.25, y1 = 7.10;
  b.quad([-x0, y0,  z0], [ x0, y0,  z0], [ x1, y1,  z1], [-x1, y1,  z1], C.THATCH);
  b.quad([ x0, y0, -z0], [-x0, y0, -z0], [-x1, y1, -z1], [ x1, y1, -z1], C.THATCH);
  b.quad([ x0, y0,  z0], [ x0, y0, -z0], [ x1, y1, -z1], [ x1, y1,  z1], C.THATCH_D);
  b.quad([-x0, y0, -z0], [-x0, y0,  z0], [-x1, y1,  z1], [-x1, y1, -z1], C.THATCH_D);
  b.quad([-x1, y1,  z1], [ x1, y1,  z1], [ x1, y1, -z1], [-x1, y1, -z1], C.THATCH_D);
  // Dormer (10 tris) + chimney (10 tris) -> 40 tris exact!
  b.box(0, 0.4, 4.05, 3.0, 3.6, 0.85, C.WHITE, true);
  b.box(-2.4, 5.8, -0.6, 0.85, 2.3, 0.85, C.BRICK, true);
}

// Baltic red-brick house with gable facing the street (+z, ~8.4 m wide x 13.4 m deep, <= 220 tris)
function buildHouseBrick(b) {
  // Stone foundation + 2-story red-brick body (8.4 x 13.0 m, eaves y = 5.8)
  b.box(0, 0, -0.2, 8.55, 0.55, 13.15, C.STONE_D, true);
  b.box(0, 0.55, -0.2, 8.4, 5.25, 13.0, C.BRICK, true);
  // Steep red-tile gable roof running along Z (gable faces street at +z and garden at -z)
  b.extrudeZ(-0.2, 13.7, [
    [-4.65, 5.60], [4.65, 5.60], [0, 10.35],
  ], C.ROOF_RED);
  // Brick gable triangles on +z and -z
  b.tri([-4.2, 5.8,  6.32], [ 4.2, 5.8,  6.32], [0, 10.15,  6.32], C.BRICK);
  b.tri([ 4.2, 5.8, -6.72], [-4.2, 5.8, -6.72], [0, 10.15, -6.72], C.BRICK);
  // White stone gable verge trim + front doorstep & recessed wooden street door (+z)
  b.box(0, 0, 6.75, 1.85, 0.32, 0.95, C.STONE, true);
  b.quad([-0.62, 0.32, 6.34], [0.62, 0.32, 6.34], [0.62, 2.45, 6.34], [-0.62, 2.45, 6.34], C.WOOD_D);
  // Street gable windows (+z): ground, 2nd floor, and attic gable window
  winZ(b, -2.4, 1.65, 6.3, 1.05, 1.30, 1);
  winZ(b,  2.4, 1.65, 6.3, 1.05, 1.30, 1);
  winZ(b, -2.1, 4.25, 6.3, 1.05, 1.25, 1);
  winZ(b,  0.0, 4.25, 6.3, 1.05, 1.25, 1);
  winZ(b,  2.1, 4.25, 6.3, 1.05, 1.25, 1);
  winZ(b,  0.0, 7.25, 6.3, 1.05, 1.15, 1);
  // Rear gable windows (-z)
  winZ(b, -2.0, 1.75, -6.7, 1.05, 1.25, -1);
  winZ(b,  2.0, 1.75, -6.7, 1.05, 1.25, -1);
  winZ(b, -2.0, 4.25, -6.7, 1.05, 1.25, -1);
  winZ(b,  2.0, 4.25, -6.7, 1.05, 1.25, -1);
  // Side windows (+x and -x)
  for (const wz of [-3.5, 0.0, 3.5]) {
    winX(b,  4.2, 1.65, wz, 0.95, 1.20,  1);
    winX(b,  4.2, 4.25, wz, 0.95, 1.15,  1);
    winX(b, -4.2, 1.65, wz, 0.95, 1.20, -1);
    winX(b, -4.2, 4.25, wz, 0.95, 1.15, -1);
  }
  // Small rear brick washhouse annex (-z) & brick chimney
  b.box(1.8, 0, -8.1, 3.8, 2.95, 2.8, C.BRICK_D, true);
  b.box(1.8, 2.95, -8.1, 4.0, 0.22, 3.0, C.ROOF_SLATE, true);
  b.box(-1.6, 8.2, -1.5, 0.85, 2.85, 0.85, C.BRICK_D, true);
}

function buildHouseBrickFar(b) {
  b.box(0, 0, -0.2, 8.4, 5.8, 13.0, C.BRICK, true); // 10 tris
  b.extrudeZ(-0.2, 13.4, [[-4.55, 5.65], [4.55, 5.65], [0, 10.35]], C.ROOF_RED); // 12 tris
  b.tri([-4.2, 5.8,  6.32], [ 4.2, 5.8,  6.32], [0, 10.15,  6.32], C.BRICK);
  b.tri([ 4.2, 5.8, -6.72], [-4.2, 5.8, -6.72], [0, 10.15, -6.72], C.BRICK);
  b.box(-1.6, 8.4, -1.5, 0.85, 2.6, 0.85, C.BRICK_D, true); // 10 -> 34 <= 40!
}

// Danish / Sønderjylland coastal house: muted yellow plaster walls, steep red clay tiles, white frames (<= 220 tris)
function buildHouseDanish(b) {
  // Low grey stone plinth + 1.5-story yellow plaster walls (12.8 x 7.8 m, eaves y = 3.85)
  b.box(0, 0, 0, 12.95, 0.45, 7.95, C.STONE_D, true);
  b.box(0, 0.45, 0, 12.8, 3.40, 7.8, C.DANISH_YEL, true);
  // White cornice trim band under eaves
  b.box(0, 3.72, 0, 13.0, 0.22, 8.05, C.WHITE, true);
  // Steep red clay pantile gable roof along X
  b.extrudeX(0, 13.2, [
    [-4.35, 3.80], [4.35, 3.80], [0, 7.95],
  ], C.ROOF_RED);
  // Yellow plaster gable triangles on +x and -x
  b.tri([ 6.42, 3.85,  3.9], [ 6.42, 3.85, -3.9], [ 6.42, 7.85, 0], C.DANISH_YEL);
  b.tri([-6.42, 3.85, -3.9], [-6.42, 3.85,  3.9], [-6.42, 7.85, 0], C.DANISH_YEL);
  // Central red-tiled gable dormer facing street (+z)
  b.box(0, 3.85, 2.55, 2.9, 2.15, 2.4, C.DANISH_YEL, true);
  b.extrudeZ(2.65, 2.7, [[-1.75, 5.90], [1.75, 5.90], [0, 7.15]], C.ROOF_RED);
  winZ(b, 0, 4.95, 3.75, 1.05, 1.00, 1);
  // Front stone step & dark painted wooden Danish door (+z)
  b.box(0, 0, 4.25, 1.65, 0.28, 0.72, C.STONE, true);
  b.quad([-0.55, 0.28, 3.94], [0.55, 0.28, 3.94], [0.55, 2.38, 3.94], [-0.55, 2.38, 3.94], C.BLU_HULL);
  // White-framed windows along +z, -z, and gable ends
  for (const wx of [-4.5, -2.2, 2.2, 4.5]) {
    winZ(b, wx, 1.85,  3.9, 1.05, 1.25,  1);
    winZ(b, wx, 1.85, -3.9, 1.05, 1.25, -1);
  }
  winX(b,  6.4, 1.85, -1.6, 0.95, 1.20,  1);
  winX(b,  6.4, 1.85,  1.6, 0.95, 1.20,  1);
  winX(b,  6.4, 5.15,  0.0, 0.85, 0.95,  1);
  winX(b, -6.4, 1.85, -1.6, 0.95, 1.20, -1);
  winX(b, -6.4, 1.85,  1.6, 0.95, 1.20, -1);
  winX(b, -6.4, 5.15,  0.0, 0.85, 0.95, -1);
  // Central whitewashed chimney on roof ridge
  b.box(2.1, 6.8, 0, 0.82, 2.2, 0.82, C.WHITE, true);
  b.box(2.1, 9.0, 0, 0.95, 0.14, 0.95, C.STONE_D, true);
}

function buildHouseDanishFar(b) {
  b.box(0, 0, 0, 12.8, 3.85, 7.8, C.DANISH_YEL, true); // 10 tris
  b.extrudeX(0, 13.1, [[-4.25, 3.78], [4.25, 3.78], [0, 7.95]], C.ROOF_RED); // 12 tris
  b.tri([ 6.42, 3.85,  3.9], [ 6.42, 3.85, -3.9], [ 6.42, 7.85, 0], C.DANISH_YEL);
  b.tri([-6.42, 3.85, -3.9], [-6.42, 3.85,  3.9], [-6.42, 7.85, 0], C.DANISH_YEL);
  b.box(2.1, 6.8, 0, 0.85, 2.2, 0.85, C.WHITE, true); // 10 -> 34 <= 40!
}

// 1970s Baltic seaside concrete holiday apartment block (5 floors, cantilevered balconies, ~22 x 10.5 x 15.8 m, <= 320 tris)
function buildHolidayFlat(b) {
  // Ground-floor recessed concrete piloti/lobby base + 5-story pale concrete slab (22 x 9.6 m, y = 0..15.2)
  b.box(0, 0, -0.3, 21.4, 2.8, 8.8, C.CONCRETE_D, true);
  b.box(0, 2.8, -0.3, 22.0, 12.4, 9.6, C.PLASTER, true);
  // Flat roof parapet + dark tar-gravel cap + rooftop elevator machine penthouse
  b.box(0, 15.2, -0.3, 22.3, 0.45, 9.9, C.CONCRETE_D, true);
  b.box(-3.2, 15.65, -1.2, 4.8, 2.35, 4.2, C.CONCRETE, true);
  b.box(-3.2, 18.0, -1.2, 5.0, 0.18, 4.4, C.ROOF_SLATE, true);
  // 4 stacked floors of cantilevered concrete balconies across the seaward +z facade (floors 2–5)
  for (let fl = 0; fl < 4; fl++) {
    const by = 2.95 + fl * 3.0;
    // Continuous concrete balcony floor slab projecting to z = +6.15
    b.box(0, by, 5.35, 21.6, 0.24, 1.75, C.CONCRETE, true);
    // Muted dark-slate/brown parapet railing strip along front of balcony
    b.box(0, by + 0.24, 6.12, 21.6, 0.92, 0.14, C.STEEL_D, true);
    // Glazed sliding balcony doors behind each balcony bay (4 bays * 2 = 8 tris per floor)
    for (const bx of [-7.8, -2.6, 2.6, 7.8]) {
      b.quad([bx - 1.85, by + 0.24, 4.54], [bx + 1.85, by + 0.24, 4.54], [bx + 1.85, by + 2.35, 4.54], [bx - 1.85, by + 2.35, 4.54], C.GLASS);
    }
  }
  // Vertical concrete privacy fins dividing the 4 balcony columns on +z (5 fins * 10 = 50 tris)
  for (const fx of [-10.7, -5.2, 0.0, 5.2, 10.7]) {
    b.box(fx, 2.95, 5.35, 0.24, 12.25, 1.72, C.CONCRETE_D, true);
  }
  // Rear (-z) protruding glazed stairwell tower + horizontal corridor windows
  b.box(-3.2, 0, -5.75, 4.2, 15.2, 1.45, C.CONCRETE_D, true);
  b.quad([-1.8, 1.2, -6.51], [-4.6, 1.2, -6.51], [-4.6, 14.4, -6.51], [-1.8, 14.4, -6.51], C.GLASS);
  for (let fl = 0; fl < 4; fl++) {
    const wy = 3.9 + fl * 3.0;
    for (const wx of [-8.2, 2.2, 7.6]) {
      b.quad([wx + 1.4, wy, -5.14], [wx - 1.4, wy, -5.14], [wx - 1.4, wy + 1.2, -5.14], [wx + 1.4, wy + 1.2, -5.14], C.GLASS);
    }
  }
  // Ground-floor entrance canopy (+z)
  b.box(0, 2.55, 5.2, 5.4, 0.22, 1.8, C.CONCRETE_D, true);
}

function buildHolidayFlatFar(b) {
  b.box(0, 0, -0.3, 22.0, 15.4, 9.6, C.PLASTER, true); // 10 tris
  // Two projecting balcony tiers reading clearly from afar (20 tris)
  b.box(0, 3.2, 5.2, 21.6, 4.2, 1.6, C.CONCRETE_D, true);
  b.box(0, 9.2, 5.2, 21.6, 4.2, 1.6, C.CONCRETE_D, true);
  // Roof penthouse (10 tris -> 40 tris exact!)
  b.box(-3.2, 15.4, -1.2, 4.8, 2.4, 4.2, C.CONCRETE, true);
}

// Helper: stepped brick gable (Treppengiebel) extruded along Z (thickness sz centered at cz, 5 steps -> 28 tris? Use 3 steps = 16-pt -> too many; use 4 stacked boxes = 40 tris!)
function steppedGableZ(b, cz, w, yBase, h, thick, hex) {
  // 4 stepped horizontal courses rising to a central pinnacle (4 * 10 = 40 tris)
  b.box(0, yBase,           cz, w,        h * 0.28, thick, hex, true);
  b.box(0, yBase + h * 0.28, cz, w * 0.72, h * 0.26, thick, hex, true);
  b.box(0, yBase + h * 0.54, cz, w * 0.44, h * 0.24, thick, hex, true);
  b.box(0, yBase + h * 0.78, cz, w * 0.20, h * 0.22, thick, hex, true);
}

// Baltic Brick Gothic coastal church with stepped gables (Backsteinkirche / Treppengiebel, ~24 m tall tower, <= 420 tris)
function buildChurchCoast(b) {
  // Stone plinth + red-brick nave (10.4 m wide x 17.6 m long along Z, z = -11.5..+6.1, eaves y = 6.8)
  b.box(0, 0, -2.7, 10.7, 0.75, 17.9, C.STONE_D, true);
  b.box(0, 0.75, -2.7, 10.4, 6.05, 17.6, C.BRICK, true);
  // Steep red clay tile nave roof
  b.extrudeZ(-2.7, 17.4, [
    [-5.55, 6.65], [5.55, 6.65], [0, 12.65],
  ], C.ROOF_RED);
  // Stepped brick east chancel gable (-z, 40 tris)
  steppedGableZ(b, -11.65, 10.5, 6.75, 6.45, 0.55, C.BRICK_D);
  // Smaller stepped-gable vestry/sacristy annex on +x side
  b.box(6.4, 0, -6.5, 3.2, 4.1, 4.8, C.BRICK_D, true);
  b.extrudeX(6.6, 3.5, [[-9.15, 4.0], [-3.85, 4.0], [-6.5, 5.85]], C.ROOF_RED);
  // 4 pairs of brick wall buttresses along nave flanks (+x and -x, 8 * 10 = 80 tris)
  for (const bz of [-8.8, -5.0, -1.2, 2.6]) {
    b.box( 5.45, 0, bz, 0.65, 5.85, 0.75, C.BRICK_D, true);
    b.box(-5.45, 0, bz, 0.65, 5.85, 0.75, C.BRICK_D, true);
  }
  // Tall Gothic lancet windows between buttresses (+x and -x, 6 * 2 = 12 tris)
  for (const wz of [-6.9, -3.1, 0.7]) {
    b.quad([ 5.24, 2.2, wz + 0.55], [ 5.24, 2.2, wz - 0.55], [ 5.24, 5.5, wz - 0.55], [ 5.24, 5.5, wz + 0.55], C.GLASS);
    b.quad([-5.24, 2.2, wz - 0.55], [-5.24, 2.2, wz + 0.55], [-5.24, 5.5, wz + 0.55], [-5.24, 5.5, wz - 0.55], C.GLASS);
  }
  // Chancel east triple lancet window (-z)
  for (const wx of [-1.8, 0.0, 1.8]) {
    b.quad([wx + 0.45, 2.4, -11.54], [wx - 0.45, 2.4, -11.54], [wx - 0.45, 5.4, -11.54], [wx + 0.45, 5.4, -11.54], C.GLASS);
  }
  // Tall square red-brick west bell tower (+z, z = +6.1..+12.3, 6.4 x 6.2 m, height 18.6 m)
  b.box(0, 0, 9.2, 6.4, 18.6, 6.2, C.BRICK, true);
  // Classic Danish/Schleswig-Holstein saddleback roof with TWO stepped brick gables (+z and -z, 2 * 40 = 80 tris)
  b.extrudeZ(9.2, 5.8, [[-3.35, 18.45], [3.35, 18.45], [0, 22.95]], C.ROOF_RED);
  steppedGableZ(b, 12.25, 6.5, 18.55, 4.95, 0.50, C.BRICK_D);
  steppedGableZ(b,  6.15, 6.5, 18.55, 4.95, 0.50, C.BRICK_D);
  // Louvered belfry sound openings on all 4 tower faces (8 * 2 = 16 tris)
  for (const ox of [-1.1, 1.1]) {
    b.quad([ox - 0.42, 14.5, 12.34], [ox + 0.42, 14.5, 12.34], [ox + 0.42, 17.2, 12.34], [ox - 0.42, 17.2, 12.34], C.STEEL_D);
  }
  for (const oz of [8.1, 10.3]) {
    b.quad([ 3.24, 14.5, oz + 0.42], [ 3.24, 14.5, oz - 0.42], [ 3.24, 17.2, oz - 0.42], [ 3.24, 17.2, oz + 0.42], C.STEEL_D);
    b.quad([-3.24, 14.5, oz - 0.42], [-3.24, 14.5, oz + 0.42], [-3.24, 17.2, oz + 0.42], [-3.24, 17.2, oz - 0.42], C.STEEL_D);
  }
  // West entrance portal & arched oak door (+z) + small stepped entrance porch
  b.box(0, 0, 12.85, 3.2, 3.4, 1.3, C.BRICK_D, true);
  b.quad([-0.95, 0.15, 13.54], [0.95, 0.15, 13.54], [0.95, 2.75, 13.54], [-0.95, 2.75, 13.54], C.WOOD_D);
  // Simple iron cross finial atop west stepped gable
  b.box(0, 23.5, 12.25, 0.14, 1.65, 0.14, C.STEEL_D, true);
  b.box(0, 24.45, 12.25, 0.85, 0.14, 0.14, C.STEEL_D, true);
}

function buildChurchCoastFar(b) {
  b.box(0, 0, -2.7, 10.4, 6.8, 17.6, C.BRICK, true); // 10 tris
  b.extrudeZ(-2.7, 17.6, [[-5.45, 6.7], [5.45, 6.7], [0, 12.6]], C.ROOF_RED); // 12 tris
  b.box(0, 0, 9.2, 6.4, 19.0, 6.2, C.BRICK_D, true); // 10 tris
  // Stepped tower cap silhouette (8 tris: 4-sided tapered roof) -> 10+12+10+8 = 40 tris exact!
  b.cylY(0, 19.0, 9.2, 4.2, 0.4, 4.4, 4, C.ROOF_RED, false, false);
}

const COAST_BUILDERS = {
  quay_12: buildQuay12,
  quay_corner: buildQuayCorner,
  pier_12: buildPier12,
  breakwater_12: buildBreakwater12,
  harbor_crane: buildHarborCrane,
  warehouse: buildWarehouse,
  fish_hall: buildFishHall,
  grain_silo: buildGrainSilo,
  harbor_light: buildHarborLightClean,
  lighthouse: buildLighthouse,
  boat_fishing_a: buildBoatFishingA,
  boat_fishing_b: buildBoatFishingB,
  boat_row: buildBoatRow,
  net_rack: buildNetRack,
  beach_chair: buildBeachChair,
  beach_kiosk: buildBeachKiosk,
  groyne_12: buildGroyne12,
  beach_steel: buildBeachSteel,
  beach_bunker: buildBeachBunker,
  house_thatch: buildHouseThatch,
  house_thatch_far: buildHouseThatchFar,
  house_brick: buildHouseBrick,
  house_brick_far: buildHouseBrickFar,
  house_danish: buildHouseDanish,
  house_danish_far: buildHouseDanishFar,
  holiday_flat: buildHolidayFlat,
  holiday_flat_far: buildHolidayFlatFar,
  church_coast: buildChurchCoast,
  church_coast_far: buildChurchCoastFar,
};

export function buildCoastGeo(THREE, name) {
  const fn = COAST_BUILDERS[name];
  if (!fn) throw new Error(`Unknown coast piece: ${name}`);
  const b = makeBuilder(THREE);
  fn(b);
  return b.finish();
}
