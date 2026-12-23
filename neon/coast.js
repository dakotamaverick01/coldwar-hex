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
  warehouse: 300,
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
  // Part 4: Ships and landing craft (hulls extend 2 m below y = 0)
  landing_ship: 1800,
  landing_ship_door: 260,
  hovercraft_su: 900,
  ferry: 1500,
  patrol_boat: 1300,
  osa: 1100,
  frigate_su: 1500,
  tornado: 400,
  barge: 160,
  landing_ship_wreck: 1100,
  // Working harbor (Faxe Ladeplads limestone port, October 1985)
  lime_loader: 420,
  lime_heap: 60,
  lime_shed: 260,
  quay_clutter: 200,
  harbor_office: 200,
  fuel_tank: 160,
  coaster: 900,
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
  STEEL_L: 0x6b7276,
  RUST: 0x644333,
  RUST_D: 0x493024,
  HULL_RED: 0x512e28,
  WATERLINE: 0x252a2d,
  RUBBER: 0x242626,
  RUBBER_L: 0x343738,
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
  NAVY_SU: 0x657075,
  NAVY_SU_M: 0x5a6469,
  NAVY_SU_D: 0x4a5358,
  NAVY_SU_L: 0x7b868b,
  DECK_SU: 0x6c4338,
  DECK_SU_D: 0x55342b,
  NAVY_NATO: 0x70787e,
  NAVY_NATO_M: 0x636b71,
  NAVY_NATO_D: 0x525a60,
  NAVY_NATO_L: 0x848d93,
  FERRY_HULL: 0x32404d,
  FERRY_HULL_M: 0x2a3642,
  FERRY_HULL_L: 0x445463,
  LIFEBOAT: 0x9e5332,
  CHAR: 0x242220,
  SCORCH: 0x3d3530,
  LIME: 0xc8c5ba,
  LIME_D: 0xa9a69b,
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

  function loftZBands(rings, edgeColorFn, capBackHex = null, capFrontHex = null) {
    const m = rings[0].pts.length;
    let area = 0;
    for (let i = 0; i < m; i++) {
      const a = rings[0].pts[i], b = rings[0].pts[(i + 1) % m];
      area += a[0] * b[1] - b[0] * a[1];
    }
    const rev = area < 0;
    const norm = rings.map((r) => ({ z: r.z, pts: rev ? r.pts.slice().reverse() : r.pts }));
    for (let s = 0; s < norm.length - 1; s++) {
      const r0 = norm[s], r1 = norm[s + 1];
      for (let i = 0; i < m; i++) {
        const j = (i + 1) % m;
        const origEdge = rev ? (m - 1 - i) : i;
        const hex = typeof edgeColorFn === 'function' ? edgeColorFn(s, origEdge) : edgeColorFn;
        quad(
          [r0.pts[i][0], r0.pts[i][1], r0.z],
          [r0.pts[j][0], r0.pts[j][1], r0.z],
          [r1.pts[j][0], r1.pts[j][1], r1.z],
          [r1.pts[i][0], r1.pts[i][1], r1.z],
          hex
        );
      }
    }
    if (capBackHex !== null) {
      const r0 = norm[0];
      for (let i = 1; i < m - 1; i++) {
        tri([r0.pts[0][0], r0.pts[0][1], r0.z], [r0.pts[i + 1][0], r0.pts[i + 1][1], r0.z], [r0.pts[i][0], r0.pts[i][1], r0.z], capBackHex);
      }
    }
    if (capFrontHex !== null) {
      const rN = norm[norm.length - 1];
      for (let i = 1; i < m - 1; i++) {
        tri([rN.pts[0][0], rN.pts[0][1], rN.z], [rN.pts[i][0], rN.pts[i][1], rN.z], [rN.pts[i + 1][0], rN.pts[i + 1][1], rN.z], capFrontHex);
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

  return { tri, quad, box, rotBox, cylX, cylY, cylZ, extrudeX, extrudeZ, loftZ, loftZBands, tube, finish };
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

// North German / Baltic brick harbor warehouse (Speicher, ~18 x 11 m, loading doors, concrete ramp, roof lights, <= 300 tris)
function buildWarehouse(b) {
  // Main 2.5-story brick hull (18 x 10.5 m, eaves y = 6.8, ridge y = 10.2) + stone plinth
  b.box(0, 0, -0.35, 18.0, 6.8, 10.5, C.BRICK, true);
  b.box(0, 0, -0.35, 18.20, 0.90, 10.70, C.STONE_D, true);
  // Brick wall pilasters breaking up the front loading facade
  for (const px of [-8.85, -2.95, 2.95, 8.85]) {
    b.box(px, 0.90, 4.94, 0.42, 5.90, 0.16, C.BRICK_D, true);
  }
  // Gable pitched dark-slate roof with slight overhang
  b.extrudeX(0, 18.6, [
    [-5.95, 6.65], [5.25, 6.65], [-0.35, 10.35],
  ], C.ROOF_SLATE);
  // Brick gable end triangles filling ends cleanly
  for (const sx of [-9.02, 9.02]) {
    if (sx > 0) b.tri([sx, 6.8, 4.9], [sx, 6.8, -5.6], [sx, 10.2, -0.35], C.BRICK);
    else b.tri([sx, 6.8, -5.6], [sx, 6.8, 4.9], [sx, 10.2, -0.35], C.BRICK);
  }
  // Glazed industrial roof lights (skylight frames + glass panels on both roof slopes)
  for (const rx of [-5.2, 5.2]) {
    b.rotBox(rx, 8.45,  2.42, 5.4, 0.14, 1.85,  0.58, 0, 0, C.STEEL_D);
    b.quad([rx - 2.45, 8.08,  3.10], [rx + 2.45, 8.08,  3.10], [rx + 2.45, 9.00,  1.80], [rx - 2.45, 9.00,  1.80], C.GLASS);
    b.rotBox(rx, 8.45, -3.12, 5.4, 0.14, 1.85, -0.58, 0, 0, C.STEEL_D);
    b.quad([rx + 2.45, 8.08, -3.80], [rx - 2.45, 8.08, -3.80], [rx - 2.45, 9.00, -2.50], [rx + 2.45, 9.00, -2.50], C.GLASS);
  }
  // Raised concrete loading dock platform on +z + sloped concrete truck/forklift ramp on +x end
  b.box(0, 0, 5.75, 17.6, 1.15, 1.85, C.CONCRETE, true);
  b.extrudeZ(5.75, 1.75, [[8.8, 0.0], [12.4, 0.0], [8.8, 1.15]], C.CONCRETE_D); // concrete loading ramp
  b.box(10.6, 0.0, 6.65, 3.6, 0.30, 0.14, C.STONE_D, true); // ramp edge curb
  // Overhanging corrugated loading canopy + 4 steel support brackets
  b.rotBox(0, 4.05, 5.85, 17.8, 0.14, 2.05, 0.20, 0, 0, C.ROOF_TIN);
  for (const bx of [-7.5, -2.5, 2.5, 7.5]) {
    b.tube([bx, 3.15, 4.95], [bx, 3.95, 6.45], 0.06, 0.06, 3, C.STEEL_D, false, false);
  }
  // 3 framed sliding warehouse loading doors on +z with overhead rails
  for (const dx of [-5.8, 0.0, 5.8]) {
    b.quad([dx - 1.55, 1.15, 4.93], [dx + 1.55, 1.15, 4.93], [dx + 1.55, 3.55, 4.93], [dx - 1.55, 3.55, 4.93], C.STEEL_D);
    b.quad([dx - 1.38, 1.18, 4.96], [dx + 1.38, 1.18, 4.96], [dx + 1.38, 3.42, 4.96], [dx - 1.38, 3.42, 4.96], C.WOOD_D);
    b.box(dx, 3.58, 5.02, 3.6, 0.14, 0.12, C.STEEL, true);
  }
  // Upper-story framed industrial windows on +z and -z
  for (const wx of [-5.8, 0.0, 5.8]) {
    b.quad([wx - 0.90, 4.65, 4.94], [wx + 0.90, 4.65, 4.94], [wx + 0.90, 6.05, 4.94], [wx - 0.90, 6.05, 4.94], C.WHITE_D);
    b.quad([wx - 0.78, 4.75, 4.97], [wx + 0.78, 4.75, 4.97], [wx + 0.78, 5.95, 4.97], [wx - 0.78, 5.95, 4.97], C.GLASS);
    b.quad([wx + 0.85, 4.65, -5.64], [wx - 0.85, 4.65, -5.64], [wx - 0.85, 6.05, -5.64], [wx + 0.85, 6.05, -5.64], C.GLASS);
  }
  // Central roof hoist dormer (Speicherluke) facing +z with hoist beam
  b.box(0, 6.9, 3.85, 2.8, 2.85, 2.4, C.BRICK_D, true);
  b.extrudeZ(3.95, 2.75, [[-1.55, 9.65], [1.55, 9.65], [0, 10.65]], C.ROOF_SLATE);
  b.box(0, 9.95, 5.45, 0.22, 0.22, 1.45, C.STEEL_D, true);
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
  b.cylY(0, 4.45, 0, 0.70, 0.98, 0.35, 6, C.STEEL_D, true, false); // flared gallery corbel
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

// ---------------- Part 4: Ships and landing craft (hulls extend >= 2 m below y = 0) ----------------

// Reusable ship detail helpers (all outward-wound for one-sided FrontSide rendering)
function portholeX(b, x, cy, cz, r, dir, rimHex = C.NAVY_SU_L, glassHex = C.GLASS) {
  const x0 = x + dir * 0.022, x1 = x + dir * 0.042;
  const ro = r * 1.28;
  if (dir > 0) {
    b.quad([x0, cy - ro, cz + ro], [x0, cy - ro, cz - ro], [x0, cy + ro, cz - ro], [x0, cy + ro, cz + ro], rimHex);
    b.quad([x1, cy - r, cz + r], [x1, cy - r, cz - r], [x1, cy + r, cz - r], [x1, cy + r, cz + r], glassHex);
  } else {
    b.quad([x0, cy - ro, cz - ro], [x0, cy - ro, cz + ro], [x0, cy + ro, cz + ro], [x0, cy + ro, cz - ro], rimHex);
    b.quad([x1, cy - r, cz - r], [x1, cy - r, cz + r], [x1, cy + r, cz + r], [x1, cy + r, cz - r], glassHex);
  }
}

function doorX(b, x, y0, cz, w, h, dir, frameHex = C.NAVY_SU_L, doorHex = C.NAVY_SU_D) {
  const hw = w * 0.5, x0 = x + dir * 0.025, x1 = x + dir * 0.048;
  if (dir > 0) {
    b.quad([x0, y0, cz + hw + 0.08], [x0, y0, cz - hw - 0.08], [x0, y0 + h + 0.08, cz - hw - 0.08], [x0, y0 + h + 0.08, cz + hw + 0.08], frameHex);
    b.quad([x1, y0 + 0.06, cz + hw], [x1, y0 + 0.06, cz - hw], [x1, y0 + h, cz - hw], [x1, y0 + h, cz + hw], doorHex);
  } else {
    b.quad([x0, y0, cz - hw - 0.08], [x0, y0, cz + hw + 0.08], [x0, y0 + h + 0.08, cz + hw + 0.08], [x0, y0 + h + 0.08, cz - hw - 0.08], frameHex);
    b.quad([x1, y0 + 0.06, cz - hw], [x1, y0 + 0.06, cz + hw], [x1, y0 + h, cz + hw], [x1, y0 + h, cz - hw], doorHex);
  }
}

function doorZ(b, cx, y0, z, w, h, dir, frameHex = C.NAVY_SU_L, doorHex = C.NAVY_SU_D) {
  const hw = w * 0.5, z0 = z + dir * 0.025, z1 = z + dir * 0.048;
  if (dir > 0) {
    b.quad([cx - hw - 0.08, y0, z0], [cx + hw + 0.08, y0, z0], [cx + hw + 0.08, y0 + h + 0.08, z0], [cx - hw - 0.08, y0 + h + 0.08, z0], frameHex);
    b.quad([cx - hw, y0 + 0.06, z1], [cx + hw, y0 + 0.06, z1], [cx + hw, y0 + h, z1], [cx - hw, y0 + h, z1], doorHex);
  } else {
    b.quad([cx + hw + 0.08, y0, z0], [cx - hw - 0.08, y0, z0], [cx - hw - 0.08, y0 + h + 0.08, z0], [cx + hw + 0.08, y0 + h + 0.08, z0], frameHex);
    b.quad([cx + hw, y0 + 0.06, z1], [cx - hw, y0 + 0.06, z1], [cx - hw, y0 + h, z1], [cx + hw, y0 + h, z1], doorHex);
  }
}

function railing(b, pA, pB, h, posts, rails, hex) {
  const dx = pB[0] - pA[0], dy = pB[1] - pA[1], dz = pB[2] - pA[2];
  for (let i = 0; i < posts; i++) {
    const t = posts > 1 ? i / (posts - 1) : 0.5;
    const x = pA[0] + dx * t, y = pA[1] + dy * t, z = pA[2] + dz * t;
    b.cylY(x, y, z, 0.032, 0.028, h, 3, hex, false, false);
  }
  const levels = rails === 1 ? [h] : [h * 0.52, h];
  for (const ry of levels) {
    b.tube([pA[0], pA[1] + ry, pA[2]], [pB[0], pB[1] + ry, pB[2]], 0.030, 0.030, 3, hex, false, false);
  }
}

function ladder(b, pA, pB, w, rungs, axis, hex) {
  const ox = axis === 'x' ? w * 0.5 : 0;
  const oz = axis === 'z' ? w * 0.5 : 0;
  b.tube([pA[0] - ox, pA[1], pA[2] - oz], [pB[0] - ox, pB[1], pB[2] - oz], 0.035, 0.035, 3, hex, false, false);
  b.tube([pA[0] + ox, pA[1], pA[2] + oz], [pB[0] + ox, pB[1], pB[2] + oz], 0.035, 0.035, 3, hex, false, false);
  for (let i = 1; i <= rungs; i++) {
    const t = i / (rungs + 1);
    const mx = pA[0] + (pB[0] - pA[0]) * t;
    const my = pA[1] + (pB[1] - pA[1]) * t;
    const mz = pA[2] + (pB[2] - pA[2]) * t;
    b.tube([mx - ox, my, mz - oz], [mx + ox, my, mz + oz], 0.025, 0.025, 3, hex, false, false);
  }
}

// Flat-face hull number digit rendered onto an angled bow hull plane (side s = +1 starboard, -1 port)
function hullNumber(b, str, s, zStart, yBot, h, xAtZ, hex = C.WHITE) {
  const w = h * 0.58, th = h * 0.14, step = h * 0.78;
  // 7-segment style strokes in local (u in 0..w along hull, v in 0..h up)
  const segs = {
    '0': [[0, 0, w, th], [0, h - th, w, h], [0, 0, th, h], [w - th, 0, w, h]],
    '1': [[w * 0.42, 0, w * 0.42 + th * 1.15, h]],
    '2': [[0, h - th, w, h], [w - th, h * 0.48, w, h], [0, h * 0.44, w, h * 0.44 + th], [0, 0, th, h * 0.52], [0, 0, w, th]],
    '4': [[0, h * 0.45, th, h], [0, h * 0.45, w, h * 0.45 + th], [w - th, 0, w, h]],
    '5': [[0, h - th, w, h], [0, h * 0.46, th, h], [0, h * 0.46, w, h * 0.46 + th], [w - th, 0, w, h * 0.54], [0, 0, w, th]],
    '7': [[0, h - th, w, h], [w - th, 0, w, h]],
  };
  for (let idx = 0; idx < str.length; idx++) {
    const strokes = segs[str[idx]];
    if (!strokes) continue;
    // Left-to-right reading from outside: on starboard (+x) left is +z, right is -z; on port (-x) left is -z, right is +z
    const zBase = s > 0 ? zStart - idx * step : zStart - (str.length - 1 - idx) * step;
    for (const [u0, v0, u1, v1] of strokes) {
      const za = s > 0 ? zBase - u0 : zBase + u0 - w;
      const zb = s > 0 ? zBase - u1 : zBase + u1 - w;
      const xa = s * (xAtZ(za) + 0.055);
      const xb = s * (xAtZ(zb) + 0.055);
      const ya = yBot + v0, yb = yBot + v1;
      // Outward normal: starboard (+x) needs z-decreasing -> y-increasing = +x; port (-x) needs z-increasing -> y-increasing = -x
      b.quad([xa, ya, za], [xb, ya, zb], [xb, yb, zb], [xa, yb, za], hex);
    }
  }
}

// Project 771 Polnocny-B medium landing ship (built Stocznia Polnocna Gdansk, in Soviet/Polish Baltic service by 1985;
// confirmed 75.15 m long, ~9.2 m beam; hull down to y = -2.2 m, <= 1800 tris)
// UNSURE: exact porthole count and foredeck hatch bay divisions on Baltic Fleet SDK-107 in Oct 1985
function buildLandingShip(b) {
  // Multi-band lofted hull (10-pt CCW cross-section: underwater red, dark waterline, plated grey, lighter sheer edge, brick-red deck)
  const makeRing = (z, xKeel, xWl, xDeck, yDeck) => ({
    z,
    pts: [
      [-xKeel, -2.2], [xKeel, -2.2],
      [xWl, -0.45], [xWl + 0.08, 0.45], [xDeck - 0.05, yDeck - 0.58], [xDeck, yDeck],
      [-xDeck, yDeck], [-(xDeck - 0.05), yDeck - 0.58], [-(xWl + 0.08), 0.45], [-xWl, -0.45],
    ],
  });
  const hullRings = [
    makeRing(-37.5, 3.0, 4.05, 4.20, 3.10),
    makeRing(-28.0, 4.0, 4.52, 4.62, 3.18),
    makeRing(-16.0, 4.15, 4.58, 4.65, 3.22),
    makeRing( -4.0, 4.20, 4.60, 4.65, 3.26),
    makeRing(  8.0, 4.15, 4.58, 4.65, 3.35),
    makeRing( 20.0, 3.90, 4.46, 4.58, 3.60),
    makeRing( 28.5, 3.25, 3.95, 4.22, 3.95),
    makeRing( 34.4, 2.55, 3.28, 3.72, 4.30),
    makeRing( 37.6, 2.00, 2.38, 2.65, 4.50),
  ];
  b.loftZBands(hullRings, (s, e) => {
    if (e === 0 || e === 1 || e === 9) return C.HULL_RED;
    if (e === 2 || e === 8) return C.WATERLINE;
    if (e === 4 || e === 6) return C.NAVY_SU_L;
    if (e === 5) return s % 2 ? C.DECK_SU : C.DECK_SU_D;
    return s % 2 ? C.NAVY_SU : C.NAVY_SU_M;
  }, C.NAVY_SU_D, C.NAVY_SU_D);

  // Subtle vertical hull plating seam strips & rust streaks under scuppers and bow anchors
  const xHullMid = (z) => {
    if (z <= 20.0) return 4.62;
    if (z <= 28.5) return 4.58 + (4.18 - 4.58) * ((z - 20.0) / 8.5);
    if (z <= 34.4) return 4.18 + (3.64 - 4.18) * ((z - 28.5) / 5.9);
    return 3.64 + (2.60 - 3.64) * ((z - 34.4) / 3.2);
  };
  for (const s of [-1, 1]) {
    // Scupper rust streaks along hull sides
    for (const rz of [-22.0, -9.0, 5.5, 16.5, 25.0]) {
      const rx = s * (xHullMid(rz) + 0.03);
      if (s > 0) b.quad([rx, 0.48, rz + 0.22], [rx, 0.48, rz - 0.22], [rx, 2.75, rz - 0.14], [rx, 2.75, rz + 0.14], C.RUST);
      else b.quad([rx, 0.48, rz - 0.22], [rx, 0.48, rz + 0.22], [rx, 2.75, rz + 0.14], [rx, 2.75, rz - 0.14], C.RUST);
    }
    // Bow anchor hawsepipe, recessed stockless anchor & heavy rust streak underneath (z = 32.8)
    const ax = s * (xHullMid(32.8) + 0.04);
    b.box(ax, 3.05, 32.8, 0.26, 0.55, 0.55, C.STEEL_D); // hawsepipe pocket
    b.rotBox(ax + s * 0.12, 2.55, 32.8, 0.16, 1.05, 0.62, 0.12, 0, s * -0.14, C.STEEL_D); // anchor flukes & shank
    if (s > 0) b.quad([ax, 0.45, 33.18], [ax, 0.45, 32.45], [ax, 3.05, 32.55], [ax, 3.05, 33.05], C.RUST);
    else b.quad([ax, 0.45, 32.45], [ax, 0.45, 33.18], [ax, 3.05, 33.05], [ax, 3.05, 32.55], C.RUST);

    // Large white Baltic Fleet hull number "107" on both bow flanks (flat faces aligned to hull)
    hullNumber(b, '107', s, 27.6, 1.35, 1.55, (z) => xHullMid(z), C.WHITE);
  }

  // Bow clamshell door center seam, locking dogs & reinforced bow frame (+z = 37.6)
  b.box(0, 0.55, 37.68, 0.24, 3.92, 0.16, C.NAVY_SU_D, true);
  for (const hy of [1.4, 2.5, 3.6]) {
    b.box(0, hy, 37.74, 0.56, 0.16, 0.14, C.STEEL_D, true);
  }

  // Foredeck raised tank-deck hatch covers with raised coaming edges & transverse stiffeners (z = 4..28)
  b.box(0, 3.35, 16.2, 5.4, 0.34, 24.4, C.NAVY_SU_D, true);
  for (const hz of [7.2, 13.2, 19.2, 25.2]) {
    b.box(0, 3.69, hz, 5.0, 0.18, 5.2, C.NAVY_SU, true);
    b.quad([-2.55, 3.88, hz + 0.14], [2.55, 3.88, hz + 0.14], [2.55, 3.88, hz - 0.14], [-2.55, 3.88, hz - 0.14], C.NAVY_SU_L);
  }
  // Tank-deck side bulwarks with lighter top cap & ventilation trunks
  for (const s of [-1, 1]) {
    b.box(s * 4.35, 3.30, 5.5, 0.36, 0.72, 34.0, C.NAVY_SU_D, true);
    b.box(s * 4.35, 4.02, 5.5, 0.42, 0.10, 34.0, C.NAVY_SU_L, true);
    for (const sz of [6.5, 14.5, 22.0]) {
      b.box(s * 3.72, 3.35, sz, 0.68, 0.92, 1.35, C.NAVY_SU, true);
    }
    // Foredeck & stern deck edge railings (thin posts + 2 rails)
    railing(b, [s * 4.35, 3.75, 22.8], [s * 3.55, 4.30, 34.0], 0.95, 4, 2, C.NAVY_SU_L);
    railing(b, [s * 4.25, 3.16, -27.2], [s * 4.05, 3.10, -36.8], 0.95, 3, 2, C.NAVY_SU_L);
  }
  // Bow capstan / winch & mooring bollards
  b.cylY(0, 4.18, 32.4, 0.52, 0.46, 0.78, 6, C.STEEL_D, true, false);
  for (const s of [-1, 1]) {
    b.cylY(s * 2.4, 4.22, 34.2, 0.16, 0.18, 0.48, 4, C.STEEL_D, true, false);
    b.cylY(s * 3.2, 3.12, -35.8, 0.16, 0.18, 0.48, 4, C.STEEL_D, true, false);
  }

  // Twin 140 mm WM-18 multiple rocket launchers on elevated sponsons forward of bridge (visible tubes!)
  for (const s of [-1, 1]) {
    b.box(s * 3.45, 3.45, 1.5, 1.35, 1.05, 1.65, C.NAVY_SU_D, true); // sponson pedestal
    b.cylY(s * 3.45, 4.50, 1.5, 0.45, 0.42, 0.45, 5, C.STEEL_D, true, false); // turret base
    // 2 rows x 4 visible 140 mm rocket tubes elevated ~22 deg toward bow (+z)
    for (let row = 0; row < 2; row++) {
      for (let col = 0; col < 4; col++) {
        const tx = s * 3.45 + (col - 1.5) * 0.24;
        const ty0 = 4.88 + row * 0.24;
        b.tube([tx, ty0, 0.85], [tx, ty0 + 0.62, 2.38], 0.085, 0.085, 3, C.STEEL_D, false, true);
      }
    }
  }

  // Iconic Polnocny-B stepped aft deckhouse & bridge superstructure (z = -27..-6)
  b.box(0, 3.20, -17.0, 7.66, 0.55, 20.56, C.NAVY_SU_D, true);
  b.box(0, 3.75, -17.0, 7.60, 2.10, 20.50, C.NAVY_SU, true);
  b.box(0, 5.85, -17.0, 7.72, 0.16, 20.62, C.NAVY_SU_L, true);
  // Upper deckhouse
  b.box(0, 6.00, -14.2, 6.40, 2.45, 13.50, C.NAVY_SU, true);
  b.box(0, 8.45, -14.2, 6.54, 0.15, 13.64, C.NAVY_SU_L, true);
  // Portholes & watertight doors in deckhouse sides and front/aft bulkheads
  for (const s of [-1, 1]) {
    for (const pz of [-9.5, -12.5, -15.5, -18.5, -21.5, -24.2]) {
      portholeX(b, s * 3.80, 4.85, pz, 0.22, s);
    }
    for (const pz of [-10.0, -13.0, -16.0, -19.0]) {
      portholeX(b, s * 3.20, 7.45, pz, 0.21, s);
    }
    doorX(b, s * 3.80, 3.30, -8.0, 0.85, 1.85, s);
    doorX(b, s * 3.20, 6.05, -8.5, 0.80, 1.75, s);
  }
  doorZ(b, -1.8, 3.30, -6.75, 0.90, 1.85, 1);
  doorZ(b,  1.8, 3.30, -27.25, 0.90, 1.85, -1);

  // External ladders connecting deck levels
  ladder(b, [3.95, 3.25, -25.8], [3.95, 6.02, -25.8], 0.48, 3, 'z', C.STEEL_D);
  ladder(b, [-3.95, 3.25, -25.8], [-3.95, 6.02, -25.8], 0.48, 3, 'z', C.STEEL_D);
  ladder(b, [3.35, 6.02, -19.8], [3.35, 8.60, -19.8], 0.45, 3, 'z', C.STEEL_D);

  // Overhanging bridge wings, enclosed pilothouse, dark windows & bridge railings
  b.box(0, 8.60, -10.8, 7.8, 1.80, 5.2, C.NAVY_SU, true);
  b.box(0, 10.40, -10.8, 8.15, 0.18, 5.55, C.NAVY_SU_L, true);
  // Bridge front windows (segmented with mullions so not one giant strip)
  for (const wx of [-2.4, -0.8, 0.8, 2.4]) {
    b.quad([wx - 0.65, 9.28, -8.16], [wx + 0.65, 9.28, -8.16], [wx + 0.65, 10.02, -8.16], [wx - 0.65, 10.02, -8.16], C.GLASS);
  }
  for (const s of [-1, 1]) {
    const sx = s * 3.94;
    if (s > 0) b.quad([sx, 9.28, -8.4], [sx, 9.28, -12.6], [sx, 10.02, -12.6], [sx, 10.02, -8.4], C.GLASS);
    else b.quad([sx, 9.28, -12.6], [sx, 9.28, -8.4], [sx, 10.02, -8.4], [sx, 10.02, -12.6], C.GLASS);
    // Bridge wing & upper deckhouse railings
    railing(b, [s * 3.80, 6.00, -10.2], [s * 3.80, 6.00, -25.0], 0.90, 4, 1, C.NAVY_SU_L);
    railing(b, [s * 3.95, 10.58, -8.2], [s * 3.95, 10.58, -13.3], 0.85, 3, 1, C.NAVY_SU_L);
  }

  // Forward AK-230 30 mm twin turret on bridge fore-step (z = -5.4) + aft AK-230 turret (z = -24.5)
  for (const [tz, ty] of [[-5.4, 6.00], [-24.5, 6.00]]) {
    b.cylY(0, ty, tz, 1.15, 0.95, 1.05, 6, C.NAVY_SU_D, true, false);
    b.cylY(0, ty + 1.05, tz, 0.92, 0.45, 0.55, 6, C.NAVY_SU_L, true, false);
    const dir = tz > -10 ? 1 : -1;
    b.cylZ(-0.18, ty + 0.72, tz + dir * 1.4, 0.06, 0.05, 1.85, 3, C.STEEL_D);
    b.cylZ( 0.18, ty + 0.72, tz + dir * 1.4, 0.06, 0.05, 1.85, 3, C.STEEL_D);
  }

  // Twin raked side-by-side exhaust funnels behind bridge (z = -17.2) with steam pipes
  for (const s of [-1, 1]) {
    b.rotBox(s * 1.65, 10.4, -17.2, 1.25, 3.8, 2.35, -0.18, 0, 0, C.NAVY_SU_D);
    b.rotBox(s * 1.65, 12.2, -17.55, 1.30, 0.55, 2.40, -0.18, 0, 0, C.CHAR);
    b.tube([s * 1.65, 8.8, -18.55], [s * 1.65, 11.9, -19.0], 0.08, 0.07, 3, C.STEEL_L, false, false);
  }

  // Proper raked tripod lattice mainmast with radar platform, yardarms, navigation radar & whip antennas
  b.tube([0, 10.55, -10.4], [0, 22.4, -12.5], 0.30, 0.11, 5, C.NAVY_SU_D, false, true);
  for (const s of [-1, 1]) {
    b.tube([s * 1.55, 10.55, -12.7], [0, 18.6, -11.9], 0.17, 0.10, 4, C.NAVY_SU_D, false, false);
    // Diagonal lattice cross-braces
    b.tube([s * 1.05, 13.4, -12.3], [0, 15.6, -11.3], 0.07, 0.07, 3, C.STEEL_D, false, false);
  }
  b.box(0, 15.2, -11.3, 2.2, 0.18, 1.6, C.NAVY_SU_L, true); // mid mast radar platform
  b.box(0, 17.6, -11.7, 5.8, 0.18, 0.18, C.STEEL_D, true); // main yardarm
  b.box(0, 20.1, -12.1, 3.0, 0.15, 0.15, C.STEEL_D, true); // upper yardarm
  b.box(0, 15.8, -10.6, 1.55, 0.24, 0.24, C.WHITE_D, true); // Don-2 / Spin Trough nav radar bar
  // Whip antennas on bridge wings and masthead
  b.tube([0, 22.2, -12.5], [0, 25.0, -12.8], 0.04, 0.02, 3, C.STEEL_D, false, false);
  for (const s of [-1, 1]) {
    b.tube([s * 3.7, 10.55, -9.2], [s * 3.7, 15.2, -9.6], 0.035, 0.018, 3, C.STEEL_D, false, false);
  }
  // MR-104 Drum Tilt fire-control radar dome aft of bridge
  b.cylY(0, 8.55, -14.8, 0.78, 0.65, 1.35, 6, C.NAVY_SU_D, true, false);
  b.cylZ(0, 10.25, -14.8, 0.80, 0.72, 1.18, 6, C.WHITE_D, true, true);

  // White cylindrical life-raft canisters along superstructure
  for (const s of [-1, 1]) {
    for (const lz of [-12.0, -16.2]) {
      b.cylZ(s * 4.02, 5.45, lz, 0.34, 0.34, 1.18, 5, C.WHITE, true, true);
    }
  }
  // Stern kedge anchor winch with horizontal cable drum
  b.box(0, 3.16, -32.2, 2.3, 0.78, 1.65, C.STEEL_D, true);
  b.cylX(0, 3.68, -32.2, 0.42, 1.65, 5, C.STEEL_L);
}

// Separate Polnocny-B bow doors swung open & heavy tank ramp lowered to beach (pivot at ship bow z = +37.6, ramp foot z = 44.8, y = 0, <= 260 tris)
function buildLandingShipDoor(b) {
  // Dark tank-deck opening vestibule right at the bow (z = 37.62..38.05) so dark interior reads behind the ramp without clipping ship bow
  b.quad([-2.32, 1.45, 37.66], [2.32, 1.45, 37.66], [2.32, 4.18, 37.66], [-2.32, 4.18, 37.66], C.CHAR);
  b.box(-2.46, 1.35, 37.84, 0.30, 3.05, 0.42, C.NAVY_SU_D, true); // port jamb
  b.box( 2.46, 1.35, 37.84, 0.30, 3.05, 0.42, C.NAVY_SU_D, true); // starboard jamb
  b.box(0, 4.15, 37.84, 5.22, 0.34, 0.46, C.NAVY_SU_L, true); // top lintel header

  // Two heavy armored clamshell bow doors swung wide open (port & starboard, hinged at z = 37.6, x = ±2.55)
  for (const s of [-1, 1]) {
    const yaw = s * 0.36;
    // Outer door leaf + lighter upper trim
    b.rotBox(s * 3.22, 2.48, 39.65, 0.38, 4.10, 4.20, 0, yaw, 0, C.NAVY_SU);
    b.rotBox(s * 3.22, 4.35, 39.65, 0.42, 0.36, 4.22, 0, yaw, 0, C.NAVY_SU_L);
    // Ribbed interior of each bow door (2 horizontal + 2 vertical stiffening ribs facing inward toward ramp)
    for (const ry of [1.65, 3.25]) {
      b.rotBox(s * 3.00, ry, 39.62, 0.18, 0.16, 3.85, 0, yaw, 0, C.NAVY_SU_D);
    }
    for (const f of [-0.95, 0.95]) {
      const rx = s * (3.00 - f * Math.sin(0.36));
      const rz = 39.62 + f * Math.cos(0.36);
      b.rotBox(rx, 2.48, rz, 0.16, 3.55, 0.16, 0, yaw, 0, C.STEEL);
    }
  }

  // Lowered ribbed steel bow vehicle ramp sloping from tank deck (z = 37.64, y = 1.62) down to beach (z = 44.8, y = 0.0)
  b.extrudeX(0, 4.6, [
    [37.64, 1.32], [44.8, 0.0], [44.8, 0.22], [37.64, 1.64],
  ], C.STEEL);
  // Ramp side guide curbs
  for (const s of [-1, 1]) {
    b.rotBox(s * 2.22, 1.00, 41.22, 0.22, 0.36, 7.20, 0.20, 0, 0, C.NAVY_SU_D);
  }
  // 3 traction cleat bars across ramp surface (alternating steel & rust wear) + twin lifting chains
  for (let i = 0; i < 3; i++) {
    const f = 0.22 + i * 0.28;
    const rz = 37.5 + 7.2 * f;
    const ry = 1.64 - 1.46 * f;
    b.box(0, ry, rz, 4.1, 0.09, 0.16, i % 2 ? C.RUST : C.STEEL_D, true);
  }
  for (const s of [-1, 1]) {
    b.tube([s * 2.15, 4.12, 37.7], [s * 2.15, 0.42, 43.9], 0.06, 0.06, 3, C.STEEL_D, false, false);
  }
}

// Soviet Project 1232.1 Dzheyran (NATO: Aist-class) assault hovercraft (Baltic Fleet from 1970;
// confirmed 47.3 m long, 17.8 m wide, 2x AK-230 30 mm turrets, 4x four-bladed shrouded propellers;
// UNSURE: exact skirt finger count and shroud spacing; skirt extends to y = -2.0 m, <= 900 tris)
function buildHovercraftSu(b) {
  // Multi-tier air-cushion rubber skirt with inflated upper bag + pleated lower finger folds
  const makeSkirt = (z, xBot, xBulge, xTop) => ({
    z,
    pts: [
      [-xBot, -2.0], [xBot, -2.0],
      [xBulge, -0.25], [xBulge + 0.25, 0.55], [xTop, 1.50],
      [-xTop, 1.50], [-(xBulge + 0.25), 0.55], [-xBulge, -0.25],
    ],
  });
  const skirtRings = [
    makeSkirt(-23.6, 6.7, 8.0, 7.6),
    makeSkirt(-15.5, 7.6, 8.9, 8.5),
    makeSkirt( -2.0, 7.6, 8.9, 8.5),
    makeSkirt( 13.5, 7.6, 8.9, 8.5),
    makeSkirt( 21.0, 6.0, 7.2, 6.8),
    makeSkirt( 23.8, 4.1, 4.7, 4.4),
  ];
  b.loftZBands(skirtRings, (s, e) => {
    if (e === 4) return C.NAVY_SU_D;
    if (e === 2 || e === 6) return s % 2 ? C.RUBBER : C.RUBBER_L;
    if (e === 3 || e === 5) return C.RUBBER_L;
    return C.RUBBER;
  }, C.RUBBER, C.RUBBER);

  // Sculpted vertical skirt finger folds along port & starboard flanks and bow (6 per side + 3 bow = 15 folded panels)
  for (const s of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const fz = -14.0 + i * 5.2;
      b.box(s * 8.96, -0.40, fz, 0.34, 1.45, 2.05, i % 2 ? C.RUBBER_L : C.RUBBER, true);
    }
  }
  for (let i = -1; i <= 1; i++) {
    b.box(i * 2.2, -0.35, 23.86, 1.45, 1.45, 0.34, Math.abs(i) % 2 ? C.RUBBER_L : C.RUBBER, true);
  }

  // Broad flat armored hull buoyancy platform above skirt (mid grey + lighter deck edge)
  b.box(0, 1.50, -0.5, 16.2, 1.63, 42.4, C.NAVY_SU, true);
  b.box(0, 3.13, -0.5, 16.35, 0.14, 42.6, C.NAVY_SU_L, true);

  // Prominent folded armored bow vehicle ramp at +z with side coamings, ribs & lifting chains
  b.extrudeX(0, 6.8, [
    [20.4, 1.55], [24.0, 1.55], [23.3, 4.15], [20.4, 4.15],
  ], C.NAVY_SU_D);
  for (const rx of [-2.2, 0.0, 2.2]) {
    b.rotBox(rx, 2.85, 23.72, 0.22, 2.45, 0.18, -0.26, 0, 0, C.STEEL_D);
  }
  for (const s of [-1, 1]) {
    b.box(s * 3.55, 1.70, 22.1, 0.34, 2.55, 3.2, C.NAVY_SU_L, true);
    b.tube([s * 3.45, 5.25, 17.8], [s * 3.45, 4.05, 23.2], 0.06, 0.06, 3, C.STEEL_D, false, false);
  }

  // Twin side superstructures flanking the central covered vehicle bay (port & starboard)
  for (const s of [-1, 1]) {
    b.box(s * 6.0, 3.27, -2.0, 4.0, 3.05, 34.0, C.NAVY_SU, true);
    b.box(s * 6.0, 6.32, -2.0, 4.12, 0.14, 34.1, C.NAVY_SU_L, true);
    for (const lz of [-10.0, -3.0]) {
      b.box(s * 8.06, 4.15, lz, 0.20, 1.65, 5.2, C.NAVY_SU_D, true);
    }
    for (const pz of [4.5, 9.5]) {
      portholeX(b, s * 8.0, 4.95, pz, 0.22, s);
    }
  }
  // Central covered vehicle bay roof
  b.box(0, 5.45, -1.5, 8.4, 0.95, 32.5, C.NAVY_SU_D, true);

  // Elevated command bridge deckhouse on port-forward superstructure (+z = +8.5, x = -4.2) + starboard observation pod
  b.box(-4.2, 6.46, 8.5, 4.6, 2.30, 7.2, C.NAVY_SU, true);
  b.box(-4.2, 8.76, 8.5, 4.8, 0.16, 7.4, C.NAVY_SU_L, true);
  for (const wx of [-5.5, -4.2, -2.9]) {
    b.quad([wx - 0.52, 7.42, 12.14], [wx + 0.52, 7.42, 12.14], [wx + 0.52, 8.32, 12.14], [wx - 0.52, 8.32, 12.14], C.GLASS);
  }
  b.box(4.6, 6.46, 9.2, 3.4, 1.75, 5.2, C.NAVY_SU, true);
  b.quad([3.2, 7.10, 11.84], [6.0, 7.10, 11.84], [6.0, 7.88, 11.84], [3.2, 7.88, 11.84], C.GLASS);

  // Two forward AK-230 30 mm twin turrets mounted solidly on forward superstructure roof corners (port & starboard, z = +13.8)
  for (const s of [-1, 1]) {
    b.cylY(s * 5.6, 6.44, 13.8, 1.12, 0.92, 0.85, 5, C.NAVY_SU_D, true, false);
    b.cylY(s * 5.6, 7.29, 13.8, 0.88, 0.42, 0.52, 5, C.NAVY_SU_L, true, false);
    b.cylZ(s * 5.6 - 0.16, 7.03, 15.2, 0.06, 0.05, 1.85, 3, C.STEEL_D);
    b.cylZ(s * 5.6 + 0.16, 7.03, 15.2, 0.06, 0.05, 1.85, 3, C.STEEL_D);
  }

  // Iconic Aist-class propulsion: twin massive hollow ducted air propeller shrouds aft with visible 4-blade propellers & twin rudders
  const hollowShroud = (cx, cy, cz, rOut, rIn, len, n) => {
    const z0 = cz - len * 0.5, z1 = cz + len * 0.5;
    const step = Math.PI * 2 / n;
    for (let i = 0; i < n; i++) {
      const a0 = i * step, a1 = (i + 1) * step;
      const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
      const o00 = [cx + rOut * c0, cy + rOut * s0, z0], o10 = [cx + rOut * c1, cy + rOut * s1, z0];
      const o11 = [cx + rOut * c1, cy + rOut * s1, z1], o01 = [cx + rOut * c0, cy + rOut * s0, z1];
      const i00 = [cx + rIn * c0, cy + rIn * s0, z0], i10 = [cx + rIn * c1, cy + rIn * s1, z0];
      const i11 = [cx + rIn * c1, cy + rIn * s1, z1], i01 = [cx + rIn * c0, cy + rIn * s0, z1];
      b.quad(o00, o10, o11, o01, i < n / 2 ? C.NAVY_SU_L : C.NAVY_SU);
      b.quad(i10, i00, i01, i11, C.STEEL_D);
      b.quad(o01, o11, i11, i01, C.NAVY_SU_D);
      b.quad(i00, i10, o10, o00, C.NAVY_SU_D);
    }
  };
  for (const s of [-1, 1]) {
    const px = s * 5.2, py = 9.95, pz = -16.8;
    b.box(px, 6.40, pz, 2.1, 1.95, 4.0, C.NAVY_SU_D, true);
    hollowShroud(px, py, pz, 2.85, 2.42, 2.45, 7);
    // Central gearbox spinner nacelle + 4-blade propeller (2 full-diameter crossed pitched blades)
    b.cylZ(px, py, pz, 0.52, 0.42, 2.95, 4, C.STEEL_D, true, true);
    b.rotBox(px, py, pz + 0.18, 4.65, 0.42, 0.14, 0.30, 0, 0.35, C.STEEL_L);
    b.rotBox(px, py, pz + 0.18, 4.65, 0.42, 0.14, 0.30, 0, 0.35 + Math.PI * 0.5, C.STEEL_L);
    // Twin vertical aerodynamic steering rudders behind each ducted prop
    b.box(px - 1.0, 7.25, -19.8, 0.22, 5.2, 1.85, C.NAVY_SU_D, true);
    b.box(px + 1.0, 7.25, -19.8, 0.22, 5.2, 1.85, C.NAVY_SU_D, true);
  }

  // Central raked radar mast, yardarm & Drum Tilt fire-control radar dome
  b.tube([0, 6.5, 2.5], [0, 14.6, 1.1], 0.26, 0.12, 4, C.NAVY_SU_D, false, true);
  b.box(0, 12.6, 1.4, 4.0, 0.20, 0.20, C.STEEL_D, true);
  b.box(0, 14.3, 1.2, 1.8, 0.22, 0.22, C.WHITE_D, true);
  b.cylY(0, 6.5, -3.5, 0.85, 0.72, 1.45, 5, C.WHITE_D, true, false);
}

// 1970s Baltic car & passenger ferry (~118 m long, 18.6 m beam, UNSURE: composite Baltic Ro-Ro ferry proportions,
// hull extends 2 m below y = 0, <= 1500 tris)
function buildFerry(b) {
  // Multi-band dark blue-grey hull with underwater red, dark waterline, plated sides, lighter sheer & flared bow visor
  const makeRing = (z, xKeel, xWl, xDeck, yDeck) => ({
    z,
    pts: [
      [-xKeel, -2.2], [xKeel, -2.2],
      [xWl, -0.45], [xWl + 0.15, 0.65], [xDeck - 0.05, yDeck - 0.85], [xDeck, yDeck],
      [-xDeck, yDeck], [-(xDeck - 0.05), yDeck - 0.85], [-(xWl + 0.15), 0.65], [-xWl, -0.45],
    ],
  });
  const hullRings = [
    makeRing(-58.5, 7.1, 8.9, 9.3, 6.8),
    makeRing(-44.0, 8.1, 9.2, 9.4, 6.8),
    makeRing(-22.0, 8.2, 9.2, 9.4, 6.8),
    makeRing(  0.0, 8.2, 9.2, 9.4, 6.8),
    makeRing( 24.0, 8.1, 9.1, 9.4, 6.8),
    makeRing( 42.0, 5.8, 7.2, 8.1, 7.3),
    makeRing( 53.5, 2.5, 3.6, 4.6, 8.0),
    makeRing( 59.5, 0.2, 0.4, 0.55, 8.6),
  ];
  b.loftZBands(hullRings, (s, e) => {
    if (e === 0 || e === 1 || e === 9) return C.HULL_RED;
    if (e === 2 || e === 8) return C.WATERLINE;
    if (e === 4 || e === 6) return C.FERRY_HULL_L;
    if (e === 5) return C.DECK_SU_D;
    return s % 2 ? C.FERRY_HULL : C.FERRY_HULL_M;
  }, C.FERRY_HULL_M, C.FERRY_HULL_M);

  // Varied waterline rust patches & scupper/anchor rust streaks along both hull flanks
  const rustSpots = [
    [-46.5, 2.8, 1.25, 9.35], [-29.0, 1.6, 1.55, 9.36], [-11.5, 3.4, 1.15, 9.36],
    [  7.0, 1.9, 1.45, 9.36], [ 21.5, 2.6, 1.20, 9.35], [ 33.5, 1.5, 1.40, 8.70],
  ];
  for (const s of [-1, 1]) {
    for (const [rz, rw, rh, rx0] of rustSpots) {
      const rx = s * rx0;
      if (s > 0) b.quad([rx, 0.58, rz + rw], [rx, 0.58, rz - rw], [rx, rh, rz - rw * 0.65], [rx, rh, rz + rw * 0.72], C.RUST);
      else b.quad([rx, 0.58, rz - rw], [rx, 0.58, rz + rw], [rx, rh, rz + rw * 0.72], [rx, rh, rz - rw * 0.65], C.RUST);
    }
    b.box(s * 6.0, 5.4, 48.5, 0.35, 0.85, 0.85, C.STEEL_D);
    if (s > 0) b.quad([5.85, 0.6, 49.0], [5.85, 0.6, 48.0], [5.85, 5.4, 48.1], [5.85, 5.4, 48.9], C.RUST);
    else b.quad([-5.85, 0.6, 48.0], [-5.85, 0.6, 49.0], [-5.85, 5.4, 48.9], [-5.85, 5.4, 48.1], C.RUST);
    b.box(s * 5.8, 3.8, 49.2, 0.14, 3.6, 0.18, C.STEEL_D, true);
  }

  // Closed stern Ro-Ro vehicle loading door (-z = -58.5) with heavy frame, vertical seam & locking cleats
  b.box(0, 0.8, -58.62, 9.6, 5.2, 0.28, C.STEEL_D, true);
  b.box(0, 1.0, -58.74, 8.8, 4.7, 0.14, C.FERRY_HULL_L, true);
  b.box(0, 1.0, -58.82, 0.24, 4.7, 0.10, C.STEEL_D, true);
  for (const hy of [1.8, 3.3, 4.8]) {
    b.box(0, hy, -58.84, 8.6, 0.16, 0.10, C.STEEL, true);
  }

  // White/cream passenger superstructure decks (3 stepped tiers with darker shadow sills & lighter deck edges)
  b.box(0,  6.8, -4.0, 18.2, 3.55, 94.0, C.WHITE, true);
  b.box(0, 10.35, -4.0, 18.4, 0.18, 94.2, C.WHITE_D, true);
  b.box(0, 10.53, -3.0, 17.6, 3.35, 84.0, C.CREAM, true);
  b.box(0, 13.88, -3.0, 17.8, 0.18, 84.2, C.WHITE_D, true);
  b.box(0, 14.06, -1.0, 15.8, 2.90, 66.0, C.WHITE, true);
  b.box(0, 16.96, -1.0, 16.0, 0.18, 66.2, C.WHITE_D, true);

  // Distinct rows of individual windows on every passenger deck (port, starboard, forward & aft bulkheads)
  const decks = [
    [ 8.0, 9.14, -46, 38, 12, 1.25],
    [11.6, 8.84, -40, 34, 11, 1.30],
    [14.9, 7.94, -30, 28,  9, 1.20],
  ];
  for (const [wy, sx, z0, z1, count, wh] of decks) {
    const span = (z1 - z0) / count;
    const ww = span * 0.62;
    for (let i = 0; i < count; i++) {
      const cz = z0 + (i + 0.5) * span;
      b.quad([ sx, wy, cz + ww * 0.5], [ sx, wy, cz - ww * 0.5], [ sx, wy + wh, cz - ww * 0.5], [ sx, wy + wh, cz + ww * 0.5], C.GLASS);
      b.quad([-sx, wy, cz - ww * 0.5], [-sx, wy, cz + ww * 0.5], [-sx, wy + wh, cz + ww * 0.5], [-sx, wy + wh, cz - ww * 0.5], C.GLASS);
    }
  }
  // Forward-facing and aft-facing salon windows on passenger decks
  for (const wx of [-5.2, -1.8, 1.8, 5.2]) {
    b.quad([wx - 1.15,  8.1,  43.05], [wx + 1.15,  8.1,  43.05], [wx + 1.15,  9.35,  43.05], [wx - 1.15,  9.35,  43.05], C.GLASS);
    b.quad([wx - 1.15, 11.6,  39.05], [wx + 1.15, 11.6,  39.05], [wx + 1.15, 12.90,  39.05], [wx - 1.15, 12.90,  39.05], C.GLASS);
    b.quad([wx - 1.05, 15.0,  32.05], [wx + 1.05, 15.0,  32.05], [wx + 1.05, 16.20,  32.05], [wx - 1.05, 16.20,  32.05], C.GLASS);
    b.quad([wx + 1.1, 11.6, -45.05], [wx - 1.1, 11.6, -45.05], [wx - 1.1, 12.9, -45.05], [wx + 1.1, 12.9, -45.05], C.GLASS);
    b.quad([wx + 1.1, 15.0, -34.05], [wx - 1.1, 15.0, -34.05], [wx - 1.1, 16.2, -34.05], [wx + 1.1, 16.2, -34.05], C.GLASS);
  }

  // Forward panoramic navigation bridge with wide overhanging bridge wings & segmented glass windows
  b.box(0, 17.14, 25.5, 16.4, 2.80, 14.5, C.WHITE, true);
  b.box(0, 17.60, 30.8, 22.8, 2.25, 4.2, C.WHITE, true);
  b.box(0, 19.94, 26.8, 16.8, 0.24, 15.2, C.NAVY_NATO_D, true);
  for (let i = -3; i <= 3; i++) {
    const wx = i * 2.9;
    b.quad([wx - 1.15, 18.25, 32.94], [wx + 1.15, 18.25, 32.94], [wx + 1.15, 19.40, 32.94], [wx - 1.15, 19.40, 32.94], C.GLASS);
  }

  // Prominent raked 1970s Baltic ferry funnel amidships (muted blue-grey + plain ochre color band + soot cap)
  b.rotBox(0, 21.4, -2.0, 4.4, 7.6, 8.8, -0.22, 0, 0, C.FERRY_HULL);
  b.rotBox(0, 22.2, -2.2, 4.52, 1.85, 8.92, -0.22, 0, 0, C.OCHRE);
  b.rotBox(0, 25.2, -2.85, 4.52, 1.20, 8.92, -0.22, 0, 0, C.CHAR);
  for (const s of [-1, 1]) {
    b.cylY(s * 0.9, 25.4, -2.9, 0.45, 0.42, 1.1, 5, C.STEEL_D, true, false);
  }

  // Forward radar mast atop bridge + aft mast + bow jackstaff & forecastle windlass
  b.tube([0, 20.1, 29.0], [0, 30.8, 26.5], 0.44, 0.18, 5, C.WHITE_D, false, true);
  b.box(0, 26.5, 27.4, 6.4, 0.24, 0.24, C.WHITE_D, true);
  b.box(0, 29.2, 26.8, 3.2, 0.22, 0.22, C.STEEL_D, true);
  b.tube([0, 17.1, -28.0], [0, 24.8, -29.2], 0.30, 0.15, 4, C.WHITE_D, false, true);
  b.tube([0, 8.3, 56.5], [0, 14.5, 57.2], 0.12, 0.06, 3, C.WHITE_D, false, false);
  b.box(0, 7.8, 50.5, 3.6, 0.95, 2.2, C.STEEL_D, true); // bow anchor windlass

  // 6 orange-rust lifeboats slung in gravity davit arms along port & starboard boat deck (3 per side)
  for (const s of [-1, 1]) {
    for (const lz of [-21.0, -7.5, 6.0]) {
      b.extrudeX(s * 8.65, 2.05, [
        [lz - 4.1, 14.6], [lz + 4.1, 14.6], [lz + 3.1, 15.85], [lz - 3.1, 15.85],
      ], C.LIFEBOAT);
      for (const dz of [-3.2, 3.2]) {
        b.tube([s * 7.85, 14.0, lz + dz], [s * 9.05, 16.45, lz + dz], 0.11, 0.09, 3, C.WHITE_D, false, false);
        b.tube([s * 9.05, 16.45, lz + dz], [s * 9.05, 15.65, lz + dz], 0.06, 0.06, 3, C.STEEL_D, false, false);
      }
    }
    for (const rz of [-47.0, -51.0]) {
      b.cylZ(s * 7.8, 11.2, rz, 0.36, 0.36, 1.35, 5, C.WHITE, true, true);
    }
  }

  // Aft stepped sun-decks & deck railings along aft decks, bow forecastle, promenade & bridge wings
  b.box(0, 10.45, -49.5, 16.8, 0.22, 9.5, C.DECK_SU, true);
  b.box(0, 14.00, -39.5, 15.4, 0.22, 11.5, C.DECK_SU, true);
  for (const s of [-1, 1]) {
    railing(b, [s * 8.2, 10.65, -45.0], [s * 8.2, 10.65, -54.0], 1.05, 4, 2, C.WHITE);
    railing(b, [s * 7.5, 14.20, -34.0], [s * 7.5, 14.20, -45.0], 1.05, 4, 2, C.WHITE);
    railing(b, [s * 7.8,  7.40,  43.0], [s * 4.4,  8.05,  54.0], 1.05, 4, 2, C.WHITE);
    railing(b, [s * 7.8, 17.14, -32.0], [s * 7.8, 17.14,  17.0], 1.05, 6, 2, C.WHITE);
    railing(b, [s * 11.2, 19.85, 29.0], [s * 11.2, 19.85, 32.8], 0.95, 3, 1, C.WHITE);
  }
  railing(b, [-8.2, 10.65, -54.0], [8.2, 10.65, -54.0], 1.05, 5, 2, C.WHITE);
  railing(b, [-7.5, 14.20, -45.0], [7.5, 14.20, -45.0], 1.05, 5, 2, C.WHITE);
}

// Royal Danish Navy Willemoes-class fast attack craft (46.0 m long, 7.4 m beam, commissioned 1976-1978, in service Oct 1985;
// confirmed 76 mm OTO Melara forward, 8x Harpoon SSM canisters + 2x 533 mm torpedo tubes aft, PEAB 9LV200 radar;
// UNSURE: exact bridge porthole spacing and Harpoon canister elevation angle; hull extends 2 m below y = 0, <= 1300 tris)
function buildPatrolBoat(b) {
  // Sleek sharp-prowed flush-deck Danish FAC hull (z = -23.0..+23.0, beam 7.4 m, y = -2.0..+3.25 bow sheer)
  const makeRing = (z, xKeel, xWl, xDeck, yDeck) => ({
    z,
    pts: [
      [-xKeel, -2.0], [xKeel, -2.0],
      [xWl, -0.35], [xWl + 0.08, 0.40], [xDeck - 0.05, yDeck - 0.45], [xDeck, yDeck],
      [-xDeck, yDeck], [-(xDeck - 0.05), yDeck - 0.45], [-(xWl + 0.08), 0.40], [-xWl, -0.35],
    ],
  });
  const hullRings = [
    makeRing(-23.0, 2.5, 3.25, 3.35, 2.05),
    makeRing(-15.0, 2.9, 3.55, 3.68, 2.12),
    makeRing( -5.0, 3.0, 3.60, 3.70, 2.22),
    makeRing(  5.0, 2.8, 3.50, 3.65, 2.38),
    makeRing( 13.5, 1.8, 2.45, 2.75, 2.68),
    makeRing( 19.5, 0.7, 1.15, 1.50, 3.00),
    makeRing( 23.0, 0.08, 0.14, 0.20, 3.25),
  ];
  b.loftZBands(hullRings, (s, e) => {
    if (e === 0 || e === 1 || e === 9) return C.HULL_RED;
    if (e === 2 || e === 8) return C.WATERLINE;
    if (e === 4 || e === 6) return C.NAVY_NATO_L;
    if (e === 5) return s % 2 ? C.NAVY_NATO_D : C.STEEL;
    return s % 2 ? C.NAVY_NATO : C.NAVY_NATO_M;
  }, C.NAVY_NATO_D, C.NAVY_NATO_D);

  // Bow hull number "547" (HDMS Sehested P547), anchor pocket & rust streaks along hull sides
  const xHullMid = (z) => {
    if (z <= 5.0) return 3.64;
    if (z <= 13.5) return 3.64 + (2.72 - 3.64) * ((z - 5.0) / 8.5);
    if (z <= 19.5) return 2.72 + (1.46 - 2.72) * ((z - 13.5) / 6.0);
    return 1.46 + (0.20 - 1.46) * ((z - 19.5) / 3.5);
  };
  for (const s of [-1, 1]) {
    hullNumber(b, '547', s, 14.5, 1.02, 0.92, (z) => xHullMid(z) + 0.08, C.WHITE);
    const ax = s * (xHullMid(19.0) + 0.04);
    b.box(ax, 2.10, 19.0, 0.18, 0.36, 0.36, C.STEEL_D);
    if (s > 0) b.quad([ax, 0.40, 19.25], [ax, 0.40, 18.78], [ax, 2.10, 18.85], [ax, 2.10, 19.18], C.RUST);
    else b.quad([ax, 0.40, 18.78], [ax, 0.40, 19.25], [ax, 2.10, 19.18], [ax, 2.10, 18.85], C.RUST);
    for (const rz of [-14.0, -3.0, 6.5]) {
      const rx = s * (xHullMid(rz) + 0.03);
      if (s > 0) b.quad([rx, 0.42, rz + 0.16], [rx, 0.42, rz - 0.16], [rx, 1.85, rz - 0.10], [rx, 1.85, rz + 0.10], C.RUST);
      else b.quad([rx, 0.42, rz - 0.16], [rx, 0.42, rz + 0.16], [rx, 1.85, rz + 0.10], [rx, 1.85, rz - 0.10], C.RUST);
    }
  }

  // Forward V-shaped spray breakwater + OTO Melara 76 mm Compact gun turret (z = +13.4)
  for (const s of [-1, 1]) {
    b.rotBox(s * 0.95, 2.95, 17.8, 2.0, 0.42, 0.12, 0, s * -0.45, 0, C.NAVY_NATO_L);
  }
  b.cylY(0, 2.62, 13.4, 1.25, 1.10, 0.85, 8, C.NAVY_NATO_D, false, false);
  b.cylY(0, 3.47, 13.4, 1.10, 0.55, 0.58, 8, C.NAVY_NATO_L, true, false);
  b.tube([0, 3.30, 14.3], [0, 3.52, 18.8], 0.10, 0.065, 5, C.STEEL_D, false, true);

  // Low sleek Willemoes-class deckhouse & stepped bridge superstructure (z = -6.0..+7.5)
  b.box(0, 2.25, 0.6, 4.9, 0.45, 13.4, C.NAVY_NATO_D, true);
  b.box(0, 2.70, 0.6, 4.8, 1.75, 13.2, C.NAVY_NATO, true);
  b.box(0, 4.45, 0.6, 4.95, 0.14, 13.4, C.NAVY_NATO_L, true);
  // Forward-raked enclosed bridge house (z = 1.5..7.2) with segmented dark glass windows & side windows
  b.extrudeX(0, 4.5, [
    [0.8, 4.55], [7.0, 4.55], [6.2, 6.15], [1.2, 6.15],
  ], C.NAVY_NATO);
  b.box(0, 6.15, 3.7, 4.7, 0.14, 5.2, C.NAVY_NATO_L, true);
  for (const wx of [-1.4, 0.0, 1.4]) {
    b.quad([wx - 0.55, 5.05, 6.72], [wx + 0.55, 5.05, 6.72], [wx + 0.55, 5.82, 6.38], [wx - 0.55, 5.82, 6.38], C.GLASS);
  }
  for (const s of [-1, 1]) {
    const sx = s * 2.28;
    if (s > 0) b.quad([sx, 5.05, 5.9], [sx, 5.05, 2.4], [sx, 5.82, 2.4], [sx, 5.82, 5.9], C.GLASS);
    else b.quad([sx, 5.05, 2.4], [sx, 5.05, 5.9], [sx, 5.82, 5.9], [sx, 5.82, 2.4], C.GLASS);
  }
  // Low turbine exhaust / air-intake trunk directly behind bridge (z = -5.5..+0.8) with exhaust vents
  b.box(0, 4.55, -2.5, 3.4, 1.35, 5.8, C.NAVY_NATO_D, true);
  b.box(0, 5.90, -2.5, 3.55, 0.14, 5.95, C.CHAR, true);
  // Portholes, watertight doors, ladders & life-raft canisters on superstructure flanks
  for (const s of [-1, 1]) {
    for (const pz of [-4.2, -1.8, 0.8, 3.4]) {
      portholeX(b, s * 2.40, 3.55, pz, 0.18, s, C.NAVY_NATO_L, C.GLASS);
    }
    doorX(b, s * 2.40, 2.35, 5.4, 0.72, 1.65, s, C.NAVY_NATO_L, C.NAVY_NATO_D);
    b.cylZ(s * 2.05, 4.92, -4.8, 0.28, 0.28, 1.05, 5, C.WHITE, true, true);
    ladder(b, [s * 2.55, 2.35, -3.2], [s * 2.55, 4.60, -3.2], 0.42, 3, 'z', C.STEEL_D);
  }
  doorZ(b, 0, 2.35, -6.02, 0.85, 1.75, -1, C.NAVY_NATO_L, C.NAVY_NATO_D);

  // Compact Danish lattice mast with PEAB 9LV200 fire-control radome, nav radar scanner, yardarm & whip antennas
  b.tube([0, 6.25, 2.6], [0, 14.0, 0.8], 0.20, 0.09, 4, C.NAVY_NATO_D, false, true);
  for (const s of [-1, 1]) {
    b.tube([s * 1.15, 6.25, 0.6], [0, 11.8, 1.2], 0.11, 0.07, 3, C.NAVY_NATO_D, false, false);
    b.tube([s * 0.75, 8.6, 1.0], [0, 10.2, 1.6], 0.06, 0.06, 3, C.STEEL_D, false, false);
  }
  b.cylY(0, 6.28, 4.6, 0.45, 0.45, 0.75, 6, C.NAVY_NATO_D, true, false);
  b.cylY(0, 7.03, 4.6, 0.65, 0.72, 0.65, 8, C.WHITE, false, false);
  b.cylY(0, 7.68, 4.6, 0.72, 0.15, 0.48, 8, C.WHITE_D, true, false);
  b.box(0, 11.4, 1.3, 3.4, 0.14, 0.16, C.STEEL_D, true);
  b.box(0, 13.8, 0.9, 1.85, 0.26, 0.28, C.WHITE_D, true);
  b.tube([0, 14.0, 0.8], [0, 16.6, 0.6], 0.03, 0.015, 3, C.STEEL_D, false, false);
  for (const s of [-1, 1]) {
    b.tube([s * 2.1, 6.25, 1.8], [s * 2.1, 10.5, 1.4], 0.03, 0.015, 3, C.STEEL_D, false, false);
  }

  // Aft 8x RGM-84 Harpoon anti-ship missile cylindrical canisters (2 quad 2x2 clusters firing diagonally port & starboard)
  const harpoonClusters = [
    { cx: -1.15, cz: -9.5, yaw:  0.46 },
    { cx:  1.15, cz: -12.0, yaw: -0.46 },
  ];
  for (const cl of harpoonClusters) {
    b.box(cl.cx, 2.22, cl.cz, 1.65, 0.55, 2.2, C.STEEL_D, true);
    const cy = Math.cos(cl.yaw), sy = Math.sin(cl.yaw);
    // Blast deflector plate behind each cluster
    b.rotBox(cl.cx - 2.35 * sy, 3.05, cl.cz - 2.35 * cy, 1.45, 1.15, 0.12, 0.35, cl.yaw, 0, C.STEEL_D);
    for (let row = 0; row < 2; row++) {
      for (let col = 0; col < 2; col++) {
        const lx = (col - 0.5) * 0.62;
        const y0 = 2.82 + row * 0.62;
        const pA = [cl.cx + lx * cy - 1.95 * sy, y0,        cl.cz - lx * sy - 1.95 * cy];
        const pB = [cl.cx + lx * cy + 2.35 * sy, y0 + 1.45, cl.cz - lx * sy + 2.35 * cy];
        b.tube(pA, pB, 0.24, 0.24, 5, C.NAVY_NATO_L, true, true);
      }
    }
  }

  // Aft twin 533 mm wire-guided torpedo tubes (port & starboard, z = -15.5..-21.8) + stern decoy launchers & bollards
  for (const s of [-1, 1]) {
    b.box(s * 2.25, 2.12, -18.5, 0.72, 0.42, 3.6, C.STEEL_D, true);
    b.tube([s * 2.15, 2.75, -21.8], [s * 2.55, 2.75, -15.4], 0.30, 0.30, 6, C.NAVY_NATO_D, true, true);
    b.rotBox(s * 1.15, 2.45, -21.2, 0.55, 0.65, 0.85, -0.45, s * 0.35, 0, C.STEEL); // chaff/decoy launcher
  }

  // Deck edge railings (foredeck, superstructure roof & stern) + bow & stern bollards
  for (const s of [-1, 1]) {
    railing(b, [s * 3.45, 2.40, 6.2], [s * 1.45, 3.00, 19.4], 0.85, 5, 2, C.NAVY_NATO_L);
    railing(b, [s * 3.45, 2.15, -14.5], [s * 3.20, 2.06, -22.4], 0.85, 4, 2, C.NAVY_NATO_L);
    railing(b, [s * 2.35, 4.60, -5.6], [s * 2.35, 4.60, 0.8], 0.85, 3, 2, C.NAVY_NATO_L);
    b.cylY(s * 2.1, 2.08, -22.2, 0.15, 0.17, 0.42, 4, C.STEEL_D, true, false);
  }
  railing(b, [-3.1, 2.06, -22.5], [3.1, 2.06, -22.5], 0.85, 4, 2, C.NAVY_NATO_L);
  b.cylY(0, 3.05, 20.4, 0.24, 0.22, 0.45, 5, C.STEEL_D, true, false);
}

// Baltic coastal steel cargo barge (~36 m long, 8.6 m beam, open bulk hold, hull extends 2 m below y = 0, <= 160 tris)
function buildBarge(b) {
  // Raked-end flat-bottomed steel barge hull (y = -2.0..+1.85, z = -18..+18, 12 tris)
  b.extrudeX(0, 8.6, [
    [-16.2, -2.0], [16.2, -2.0], [18.2, 0.35], [18.2, 1.85], [-18.2, 1.85], [-18.2, 0.35],
  ], C.STEEL_D);
  // Raised steel cargo hold coaming walls around open hold (4 boxes = 40 tris)
  b.box(-3.85, 1.85, 1.2, 0.48, 1.25, 25.0, C.RUST, true);
  b.box( 3.85, 1.85, 1.2, 0.48, 1.25, 25.0, C.RUST, true);
  b.box(0, 1.85,  13.45, 7.6, 1.25, 0.48, C.RUST, true);
  b.box(0, 1.85, -11.05, 7.6, 1.25, 0.48, C.RUST, true);
  // Mounded muted gravel/aggregate bulk cargo inside the hold (12 tris)
  b.extrudeX(0, 7.1, [
    [-10.6, 1.85], [13.0, 1.85], [10.5, 3.25], [1.5, 3.65], [-8.0, 3.15],
  ], C.STONE);
  // Small aft steering/crew cabin & exhaust pipe (-z = -14.2, 32 tris)
  b.box(0, 1.85, -14.4, 4.6, 2.25, 3.6, C.STEEL, true);
  b.box(0, 4.10, -14.4, 4.8, 0.16, 3.8, C.STEEL_D, true);
  b.quad([-1.8, 2.95, -12.56], [1.8, 2.95, -12.56], [1.8, 3.75, -12.56], [-1.8, 3.75, -12.56], C.GLASS);
  b.cylY(1.6, 4.25, -15.4, 0.14, 0.12, 1.65, 4, C.CHAR, true, false);
  // 4 corner mooring bollards (4 * 9? Use 3-sided capTop = 9 -> 36 tris -> total ~136 <= 160)
  for (const sx of [-3.6, 3.6]) {
    for (const sz of [-16.8, 16.4]) {
      b.cylY(sx, 1.85, sz, 0.18, 0.20, 0.55, 3, C.STEEL_D, true, false);
    }
  }
}

// Burnt-out Project 771 Polnocny-B landing ship wreck, lying aground and tilted (tilted in buildCoastGeo, <= 1100 tris)
function buildLandingShipWreck(b) {
  // Deeper hull down to y = -3.4 so even tilted 14 deg to starboard & pitched bow-up no gap shows at waterline.
  // Color gradient: original Soviet grey surviving at stern (s=0..1), fading through rust to charred black midships/bridge!
  const makeRing = (z, xKeel, xWl, xDeck, yDeck) => ({
    z,
    pts: [
      [-xKeel, -3.4], [xKeel, -3.4],
      [xWl, -0.45], [xWl + 0.08, 0.45], [xDeck - 0.05, yDeck - 0.58], [xDeck, yDeck],
      [-xDeck, yDeck], [-(xDeck - 0.05), yDeck - 0.58], [-(xWl + 0.08), 0.45], [-xWl, -0.45],
    ],
  });
  const hullRings = [
    makeRing(-37.5, 3.0, 4.05, 4.20, 3.10),
    makeRing(-28.0, 4.0, 4.52, 4.62, 3.18),
    makeRing(-16.0, 4.15, 4.58, 4.65, 3.22),
    makeRing( -4.0, 4.20, 4.60, 4.65, 3.26),
    makeRing(  8.0, 4.15, 4.58, 4.65, 3.35),
    makeRing( 20.0, 3.90, 4.46, 4.58, 3.60),
    makeRing( 28.5, 3.25, 3.95, 4.22, 3.95),
    makeRing( 34.4, 2.55, 3.28, 3.72, 4.30),
    makeRing( 37.6, 2.00, 2.38, 2.65, 4.50),
  ];
  b.loftZBands(hullRings, (s, e) => {
    if (e === 0 || e === 1 || e === 9) return C.HULL_RED;
    if (e === 2 || e === 8) return C.WATERLINE;
    if (e === 5) return s <= 1 ? C.DECK_SU_D : (s <= 4 ? C.CHAR : C.SCORCH);
    if (s === 0) return (e === 4 || e === 6) ? C.NAVY_SU_L : C.NAVY_SU; // original grey left at stern
    if (s === 1) return (e === 4 || e === 6) ? C.NAVY_SU_M : C.NAVY_SU_D;
    if (s === 2 || s === 3) return (e === 4 || e === 6) ? C.CHAR : C.SCORCH; // fire epicenter charred black
    if (s === 4 || s === 5) return (e === 4 || e === 6) ? C.SCORCH : C.RUST; // fading to rust
    return (e === 4 || e === 6) ? C.RUST : C.RUST_D;
  }, C.NAVY_SU_D, C.CHAR);

  // Torn holes in the hull sides (dark breach cavities framed by jagged outward-bent steel plates)
  const breaches = [
    [ 1,  12.5, 1.85, 3.4, 1.75, 4.60],
    [ 1,  -3.5, 1.75, 4.0, 1.85, 4.64],
    [-1,   7.0, 1.80, 3.6, 1.75, 4.64],
    [-1, -11.5, 1.90, 3.2, 1.70, 4.64],
  ];
  for (const [s, bz, by, bw, bh, hx] of breaches) {
    const px = s * (hx + 0.04);
    const hw = bw * 0.5, hh = bh * 0.5;
    // Dark torn cavity opening
    if (s > 0) b.quad([px, by - hh, bz + hw], [px, by - hh, bz - hw], [px, by + hh, bz - hw], [px, by + hh, bz + hw], C.CHAR);
    else b.quad([px, by - hh, bz - hw], [px, by - hh, bz + hw], [px, by + hh, bz + hw], [px, by + hh, bz - hw], C.CHAR);
    // 4 jagged bent steel plates peeled outward around each hole
    b.rotBox(px + s * 0.25, by + hh + 0.12, bz - 0.3, 0.12, 0.58, bw * 0.55, 0.08, s * 0.22, s * -0.52, C.RUST);
    b.rotBox(px + s * 0.28, by - hh - 0.08, bz + 0.4, 0.12, 0.52, bw * 0.50, -0.10, s * -0.18, s * 0.48, C.CHAR);
    b.rotBox(px + s * 0.30, by + 0.1, bz + hw + 0.18, 0.12, bh * 0.65, 0.65, 0.14, s * 0.62, s * -0.15, C.RUST_D);
    b.rotBox(px + s * 0.28, by - 0.1, bz - hw - 0.18, 0.12, bh * 0.60, 0.62, -0.12, s * -0.58, s * 0.18, C.SCORCH);
  }

  // Buckled, warped & torn foredeck plates and smashed hatch coamings
  b.rotBox(-0.6, 3.65, 22.5, 5.2, 0.24, 7.2, 0.06, 0.04, -0.09, C.RUST);
  b.rotBox( 0.8, 3.82, 14.5, 5.0, 0.24, 6.8, -0.09, -0.06, 0.14, C.CHAR);
  b.rotBox(-0.4, 3.55,  6.5, 5.4, 0.26, 6.4, 0.07, 0.08, -0.11, C.SCORCH);
  b.quad([-2.2, 3.44, 18.2], [2.2, 3.44, 18.2], [2.2, 3.44, 10.6], [-2.2, 3.44, 10.6], C.CHAR); // scorched open hold gap
  // Damaged bulwarks (broken into bent sections)
  for (const s of [-1, 1]) {
    b.box(s * 4.35, 3.30, 17.5, 0.36, 0.72, 13.0, C.RUST_D, true);
    b.rotBox(s * 4.42, 3.58, 4.5, 0.36, 0.68, 9.5, 0.04, 0, s * 0.24, C.CHAR); // bent outward bulwark
    b.box(s * 4.35, 3.22, -31.5, 0.36, 0.68, 8.5, C.NAVY_SU_D, true); // intact stern grey bulwark
  }

  // Blown-open crooked bow doors (with inner ribs) & twisted collapsed tank ramp at +z
  b.rotBox(-3.18, 2.38, 39.4, 0.38, 4.05, 4.15, 0.12, -0.48, -0.18, C.CHAR);
  b.rotBox(-2.96, 2.38, 39.3, 0.16, 0.18, 3.70, 0.12, -0.48, -0.18, C.RUST);
  b.rotBox( 3.25, 2.02, 39.2, 0.38, 3.95, 4.10, -0.16, 0.64,  0.22, C.RUST);
  b.rotBox( 3.02, 2.02, 39.1, 0.16, 0.18, 3.65, -0.16, 0.64,  0.22, C.CHAR);
  b.quad([-2.3, 1.4, 37.68], [2.3, 1.4, 37.68], [2.3, 4.1, 37.68], [-2.3, 4.1, 37.68], C.CHAR);
  b.rotBox(0.35, 0.85, 40.9, 4.5, 0.26, 7.4, 0.24, 0.08, -0.11, C.CHAR);
  b.rotBox(0.25, 1.22, 39.4, 4.1, 0.12, 0.24, 0.24, 0.08, -0.11, C.RUST);

  // Burnt-out stepped aft superstructure (charred black at front/mid, fading to rust & original grey at stern end)
  b.box(0, 3.20, -11.5, 7.6, 2.75, 9.6, C.CHAR, true);
  b.box(0, 3.20, -21.8, 7.6, 2.75, 11.0, C.SCORCH, true);
  b.box(0, 3.20, -26.4, 7.62, 2.72, 2.0, C.NAVY_SU_D, true); // surviving grey patch on stern bulkhead
  b.box(0, 5.95, -14.2, 6.4, 2.50, 13.5, C.CHAR, true);
  b.box(0, 5.95, -20.2, 6.42, 2.48, 2.4, C.RUST_D, true);
  // Blown-out blackened portholes along deckhouse flanks
  for (const s of [-1, 1]) {
    for (const pz of [-9.5, -13.0, -16.5, -20.0, -23.5]) {
      portholeX(b, s * 3.82, 4.80, pz, 0.24, s, C.RUST, C.CHAR);
    }
    for (const pz of [-10.5, -14.5, -18.5]) {
      portholeX(b, s * 3.22, 7.35, pz, 0.22, s, C.RUST_D, C.CHAR);
    }
  }

  // Caved-in scorched bridge & blown-out window cavity
  b.rotBox(0.22, 9.25, -10.8, 7.6, 1.75, 5.0, 0.06, 0, -0.11, C.CHAR);
  b.rotBox(0.26, 10.22, -10.8, 7.9, 0.18, 5.3, 0.09, 0, -0.14, C.RUST_D);
  b.quad([-3.1, 9.0, -8.22], [3.1, 9.0, -8.22], [3.1, 9.8, -8.22], [-3.1, 9.8, -8.22], C.CHAR);
  b.box(-1.6, 8.5, -15.5, 2.8, 1.4, 4.2, C.RUST, true);

  // Damaged AK-230 turret shells (forward charred, aft rust-grey) & wrecked WM-18 rocket sponson
  b.cylY(0, 5.95, -5.4, 1.10, 0.85, 1.15, 6, C.CHAR, true, false);
  b.cylY(0, 5.95, -24.5, 1.10, 0.85, 1.15, 6, C.NAVY_SU_D, true, false);
  b.cylZ(0.18, 6.6, -25.8, 0.06, 0.05, 1.65, 4, C.RUST);
  b.rotBox(-3.45, 4.15, 1.5, 1.35, 0.95, 1.55, 0.15, 0.2, -0.25, C.RUST_D);
  b.rotBox( 3.45, 4.05, 1.5, 1.35, 0.95, 1.55, -0.12, -0.15, 0.35, C.CHAR);

  // Twin burnt-out raked funnels (port leaning, starboard crumpled over)
  b.rotBox(-1.65, 10.2, -17.2, 1.25, 3.6, 2.35, -0.18, 0, -0.12, C.CHAR);
  b.rotBox( 2.05,  9.4, -17.4, 1.25, 2.9, 2.35, -0.32, 0, -0.48, C.RUST);

  // Collapsed & snapped tripod mainmast toppled across starboard side with bent yardarms
  b.tube([0, 10.1, -10.5], [1.2, 15.2, -11.4], 0.28, 0.20, 4, C.CHAR, false, false);
  b.tube([1.2, 15.2, -11.4], [6.4, 10.8, -13.6], 0.18, 0.09, 4, C.RUST, false, true);
  b.tube([-1.45, 10.2, -12.6], [1.1, 14.9, -11.5], 0.15, 0.10, 3, C.CHAR, false, false);
  b.tube([ 1.45, 10.2, -12.6], [3.6, 12.6, -12.4], 0.15, 0.10, 3, C.RUST_D, false, false);
  b.rotBox(3.8, 12.9, -12.6, 5.2, 0.18, 0.18, 0.22, 0.35, -0.72, C.CHAR);
  b.rotBox(5.2, 11.6, -13.2, 2.8, 0.14, 0.14, -0.15, 0.25, -0.85, C.RUST);

  // Twisted hull & deck debris plates + stern grey winch surviving fire + bent railings & hanging anchor
  b.rotBox(-1.4, 4.05, 18.5, 2.6, 0.16, 3.4, 0.28, 0.42, 0.22, C.RUST);
  b.rotBox( 1.7, 3.92,  8.5, 2.4, 0.16, 3.0, -0.22, -0.32, -0.24, C.CHAR);
  b.rotBox(-0.8, 3.95, 26.5, 2.2, 0.15, 2.8, 0.18, -0.5, 0.15, C.SCORCH);
  b.box(0, 3.16, -32.2, 2.2, 0.78, 1.65, C.NAVY_SU_D, true);
  b.cylX(0, 3.68, -32.2, 0.40, 1.55, 5, C.STEEL_D);
  // Surviving stern railings (grey) + bent foredeck railings (rust/char)
  railing(b, [ 4.25, 3.16, -27.5], [ 4.05, 3.10, -36.5], 0.90, 3, 2, C.NAVY_SU_L);
  railing(b, [-4.25, 3.16, -27.5], [-4.05, 3.10, -36.5], 0.90, 3, 2, C.NAVY_SU_L);
  railing(b, [-4.30, 3.72, 23.0], [-3.65, 4.15, 33.0], 0.85, 3, 1, C.RUST);
  // Collapsed Drum Tilt radar dome & bent whip antennas
  b.rotBox(0.55, 9.15, -14.8, 1.35, 1.15, 1.35, 0.25, 0.4, -0.45, C.SCORCH);
  b.tube([3.6, 10.1, -9.4], [5.8, 12.6, -10.2], 0.04, 0.02, 3, C.RUST, false, false);
  b.tube([-3.6, 10.2, -9.4], [-4.4, 14.2, -9.0], 0.04, 0.02, 3, C.CHAR, false, false);
  // Crooked bow anchor hanging from port hawsepipe
  b.box(-3.72, 3.05, 32.8, 0.26, 0.52, 0.52, C.CHAR);
  b.rotBox(-3.92, 2.25, 32.8, 0.18, 1.15, 0.64, 0.18, 0.2, 0.28, C.RUST);
}

// ---------------- Working harbor (Faxe Ladeplads limestone port, October 1985) ----------------

// Limestone ship-loading conveyor bridge on steel portal legs (Faxe Ladeplads style, no brand names;
// UNSURE: exact gantry height and chute reach at Faxe Ladeplads in 1985; <= 420 tris)
function buildLimeLoader(b) {
  // 4 concrete quay footings + 4 steel portal tower legs rising to y = 8.4 m (open underneath for quay road)
  const legPos = [[-2.4, -2.4], [2.4, -2.4], [-2.4, 2.2], [2.4, 2.2]];
  for (const [lx, lz] of legPos) {
    b.box(lx, 0, lz, 0.95, 0.55, 0.95, C.CONCRETE_D, true);
    b.tube([lx, 0.50, lz], [lx * 0.72, 8.45, lz * 0.72], 0.24, 0.18, 4, C.STEEL, false, false);
  }
  // Portal X-bracing struts & horizontal cross-girders
  b.tube([-2.3, 1.2, -2.3], [ 2.0, 5.4, -2.0], 0.08, 0.08, 3, C.STEEL_D, false, false);
  b.tube([ 2.3, 1.2, -2.3], [-2.0, 5.4, -2.0], 0.08, 0.08, 3, C.STEEL_D, false, false);
  b.tube([-2.3, 1.2,  2.1], [ 2.0, 5.4,  1.8], 0.08, 0.08, 3, C.STEEL_D, false, false);
  b.tube([ 2.3, 1.2,  2.1], [-2.0, 5.4,  1.8], 0.08, 0.08, 3, C.STEEL_D, false, false);
  b.box(0, 8.20, 0, 3.8, 0.45, 3.8, C.STEEL_D, true);

  // Rear feed hopper & short support trestle (-z = -10.5) with pale limestone pile inside
  b.box(0, 0, -10.5, 3.8, 0.45, 3.8, C.CONCRETE, true);
  b.cylY(0, 0.45, -10.5, 1.35, 2.15, 2.55, 4, C.STEEL, false, false);
  b.cylY(0, 2.85, -10.5, 1.90, 0.25, 0.85, 5, C.LIME, false, false);
  for (const s of [-1, 1]) {
    b.tube([s * 1.4, 0.0, -6.2], [s * 1.2, 5.2, -6.2], 0.14, 0.12, 3, C.STEEL_D, false, false);
  }

  // Inclined enclosed corrugated conveyor gallery rising from feed hopper (-10.5, y=2.6) to tower (0, y=8.8)
  b.rotBox(0, 5.75, -5.2, 1.85, 1.65, 12.2, -0.50, 0, 0, C.ROOF_TIN);
  b.rotBox(0, 6.62, -5.2, 1.98, 0.14, 12.3, -0.50, 0, 0, C.LIME_D); // lime-dusted gallery roof
  // Transfer motor house atop steel portal tower (z = 0, y = 8.65..11.45)
  b.box(0, 8.65, 0, 3.6, 2.75, 3.8, C.ROOF_TIN, true);
  b.box(0, 11.40, 0, 3.8, 0.22, 4.0, C.ROOF_SLATE, true);
  b.quad([-1.1, 9.6, 1.94], [1.1, 9.6, 1.94], [1.1, 10.6, 1.94], [-1.1, 10.6, 1.94], C.GLASS);

  // Cantilevered ship-loading conveyor boom extending seaward (+z = +1.8..+12.2) with truss struts & walkway
  b.rotBox(0, 9.95, 7.0, 1.55, 1.35, 11.0, -0.14, 0, 0, C.CRANE_BLU);
  b.rotBox(0, 10.68, 7.0, 1.68, 0.12, 11.1, -0.14, 0, 0, C.LIME); // lime-dusted top cover
  // Suspension tie-rods from A-frame atop motor house to boom tip
  for (const s of [-1, 1]) {
    b.tube([s * 1.2, 11.5, -0.6], [s * 0.75, 14.4, 0.4], 0.12, 0.10, 3, C.CRANE_D, false, false);
    b.tube([s * 0.75, 14.4, 0.4], [s * 0.80, 10.8, 11.4], 0.07, 0.07, 3, C.STEEL_D, false, false);
  }
  b.box(0, 14.3, 0.4, 1.8, 0.22, 0.22, C.STEEL_D, true);
  // Telescoping dust-hood loading chute joined solidly into boom underside at +z = +11.6
  b.cylY(0, 8.2, 11.6, 0.65, 0.78, 2.45, 6, C.STEEL_D, true, false);
  b.cylY(0, 5.2, 11.6, 0.52, 0.62, 3.05, 6, C.LIME_D, false, false);
  b.cylY(0, 4.4, 11.6, 0.78, 0.52, 0.85, 6, C.LIME, false, false); // dust skirt bell

  // Inspection walkway railing along boom & access ladder on tower leg
  railing(b, [1.05, 9.45, 2.0], [1.05, 10.75, 11.6], 0.95, 5, 1, C.STEEL_L);
  ladder(b, [2.35, 0.5, 2.25], [1.80, 8.5, 1.75], 0.44, 6, 'x', C.STEEL_D);
}

// White-grey crushed limestone stockpile heap (~12 m across, <= 60 tris)
function buildLimeHeap(b) {
  // Main irregular 8-sided ridged limestone mound (~12 m x 9.6 m, 4.1 m high -> 16 side + 8 ridge = 24 tris)
  const base = [
    [-6.0, 0, -0.6], [-4.3, 0, -3.6], [ 0.2, 0, -4.8], [ 4.5, 0, -3.5],
    [ 6.1, 0,  0.4], [ 4.2, 0,  3.8], [-0.4, 0,  4.7], [-4.6, 0,  3.4],
  ];
  const mid = [
    [-3.6, 2.1, -0.3], [-2.5, 2.3, -2.0], [ 0.1, 2.4, -2.6], [ 2.6, 2.2, -1.9],
    [ 3.7, 2.0,  0.2], [ 2.4, 2.2,  2.1], [-0.2, 2.3,  2.5], [-2.7, 2.1,  1.9],
  ];
  const peak = [0.2, 4.15, -0.1];
  for (let i = 0; i < 8; i++) {
    const j = (i + 1) % 8;
    const cLow = i % 2 ? C.LIME_D : C.PLASTER;
    const cHi = i % 2 ? C.LIME : C.WHITE;
    b.quad(base[j], base[i], mid[i], mid[j], cLow); // 8 * 2 = 16 tris
    b.tri(mid[j], mid[i], peak, cHi); // 8 tris -> 24 tris
  }
  // Two smaller limestone spill mounds at toe (2 * 16 = 32 -> total 56 <= 60 tris!)
  const spill = (cx, cz, rx, rz, h) => {
    const pts = [];
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3;
      pts.push([cx + Math.cos(a) * rx, 0, cz + Math.sin(a) * rz]);
    }
    const top = [cx, h, cz];
    for (let i = 0; i < 6; i++) {
      b.tri(pts[(i + 1) % 6], pts[i], top, i % 2 ? C.LIME : C.LIME_D);
    }
  };
  spill(-4.2, 2.8, 2.4, 2.0, 1.55);
  spill( 4.1, -2.6, 2.3, 1.9, 1.45);
  spill( 3.8,  2.5, 2.1, 1.8, 1.35);
  spill(-3.9, -2.5, 2.0, 1.8, 1.25);
  // 24 + 4*6 = 48? Let's add 1 more spill = 54 tris (90% of 60!)
  spill( 0.0,  3.8, 2.2, 1.6, 1.30);
}

// Long open-sided bulk limestone storage shed with corrugated tin roof (~24 m x 11 m, <= 260 tris)
// UNSURE: exact bay count of Faxe Ladeplads lime storage sheds in 1985
function buildLimeShed(b) {
  // Concrete slab floor + concrete push-walls along rear (-z) and both ends (±x), open along front (+z)
  b.box(0, 0, 0, 24.4, 0.24, 11.4, C.CONCRETE_D, true);
  b.box(0, 0.24, -5.35, 24.0, 2.65, 0.45, C.CONCRETE, true);
  b.box(-11.8, 0.24, -0.5, 0.45, 2.65, 9.8, C.CONCRETE, true);
  b.box( 11.8, 0.24, -0.5, 0.45, 2.65, 9.8, C.CONCRETE, true);
  // Upper corrugated cladding wall on rear (-z) and end gables (open on +z for front-end loaders)
  b.box(0, 2.89, -5.38, 24.0, 3.65, 0.18, C.ROOF_TIN, true);
  for (const s of [-1, 1]) {
    b.box(s * 11.82, 2.89, -0.5, 0.18, 3.65, 9.8, C.ROOF_TIN, true);
    if (s > 0) b.tri([11.92, 6.50, 5.2], [11.92, 6.50, -5.4], [11.92, 9.15, -0.1], C.ROOF_TIN);
    else b.tri([-11.92, 6.50, -5.4], [-11.92, 6.50, 5.2], [-11.92, 9.15, -0.1], C.ROOF_TIN);
  }
  // 4 front steel portal columns along open +z side + knee braces
  for (const px of [-11.6, -3.9, 3.9, 11.6]) {
    b.box(px, 0.24, 5.15, 0.34, 6.30, 0.34, C.STEEL_D, true);
    b.tube([px, 5.15, 5.15], [px, 6.45, 3.65], 0.09, 0.09, 3, C.STEEL, false, false);
  }
  // Front steel eaves girder beam
  b.box(0, 6.25, 5.15, 23.8, 0.42, 0.34, C.STEEL_D, true);
  // Pitched corrugated tin roof + raised ridge cap & corrugation rib strips
  b.extrudeX(0, 24.8, [
    [-5.85, 6.42], [5.65, 6.42], [-0.10, 9.25],
  ], C.ROOF_TIN);
  b.box(0, 9.18, -0.10, 24.9, 0.18, 0.42, C.LIME_D, true);
  for (const rx of [-7.5, 0.0, 7.5]) {
    b.rotBox(rx, 7.88,  2.78, 0.22, 0.12, 6.2,  0.46, 0, 0, C.STEEL_L);
    b.rotBox(rx, 7.88, -2.98, 0.22, 0.12, 6.2, -0.46, 0, 0, C.STEEL_L);
  }
  // Long low pale-limestone bulk pile stored inside the open shed
  b.extrudeX(0, 21.4, [
    [-4.9, 0.24], [3.6, 0.24], [1.6, 2.35], [-1.8, 3.05], [-4.5, 2.45],
  ], C.LIME);
}

// Working quay clutter cluster (~8 m across: crates, rope coils, fish boxes, oil drums, <= 200 tris)
function buildQuayClutter(b) {
  // Wooden shipping pallet + stacked timber crates (-x side)
  b.box(-2.4, 0, 0.2, 2.6, 0.16, 1.8, C.WOOD_D, true);
  b.box(-2.9, 0.16, 0.3, 1.35, 1.15, 1.25, C.WOOD, true);
  b.box(-1.7, 0.16, 0.1, 1.05, 0.95, 1.15, C.WOOD_PALE, true);
  b.rotBox(-2.5, 1.62, 0.25, 1.05, 0.82, 0.98, 0, 0.22, 0, C.WOOD_PALE);
  // 4 steel 200 L oil drums (3 upright, 1 resting on side, muted blue/rust/dark steel)
  b.cylY(0.15, 0, -1.05, 0.30, 0.30, 0.92, 5, C.BLU_HULL, true, false);
  b.cylY(0.85, 0, -0.90, 0.30, 0.30, 0.92, 5, C.RUST, true, false);
  b.cylY(0.45, 0, -0.30, 0.30, 0.30, 0.92, 5, C.STEEL_D, true, false);
  b.cylX(1.35, 0.30, -0.25, 0.30, 0.92, 5, C.CRANE_BLU);
  // Stacked slatted wooden/blue fish boxes (+x side)
  b.box(2.55, 0.00, 0.85, 1.05, 0.42, 0.68, C.WOOD_PALE, true);
  b.box(2.55, 0.42, 0.85, 1.05, 0.42, 0.68, C.CANVAS_B, true);
  b.box(3.55, 0.00, 0.35, 0.95, 0.42, 0.68, C.WOOD, true);
  b.box(3.55, 0.42, 0.35, 0.95, 0.42, 0.68, C.WOOD_PALE, true);
  // 2 coiled mooring hawsers / coils of rope on quay apron (flat hexagonal coils)
  b.cylY(-0.55, 0.0, 1.45, 0.72, 0.66, 0.24, 6, C.WICKER, true, false);
  b.cylY(-0.55, 0.24, 1.45, 0.38, 0.34, 0.10, 4, C.THATCH_D, true, false);
  b.cylY( 0.95, 0.0, 1.35, 0.62, 0.58, 0.22, 6, C.THATCH, true, false);
}

// Small Danish brick harbor master's office with gable clock (~9.5 x 6.5 m, <= 200 tris)
function buildHarborOffice(b) {
  // Stone plinth + red-brick walls (9.4 x 6.4 m, eaves y = 3.55)
  b.box(0, 0, 0, 9.6, 0.48, 6.6, C.STONE_D, true);
  b.box(0, 0.48, 0, 9.4, 3.08, 6.4, C.BRICK, true);
  b.box(0, 3.48, 0, 9.6, 0.18, 6.6, C.WHITE, true);
  // Steep red clay tile gable roof along Z (gable faces harbor +z for the clock!)
  b.extrudeZ(0, 6.8, [
    [-5.05, 3.50], [5.05, 3.50], [0, 6.85],
  ], C.ROOF_RED);
  // Brick gable end triangles placed just proud of roof ends (+z and -z)
  b.tri([-4.6, 3.55,  3.43], [ 4.6, 3.55,  3.43], [0, 6.65,  3.43], C.BRICK);
  b.tri([ 4.6, 3.55, -3.43], [-4.6, 3.55, -3.43], [0, 6.65, -3.43], C.BRICK);
  // Front harbor entrance door (+z), stone doorstep & small pitched porch canopy with timber posts
  b.box(0, 0, 3.65, 1.85, 0.22, 0.85, C.STONE, true);
  b.quad([-0.55, 0.22, 3.24], [0.55, 0.22, 3.24], [0.55, 2.35, 3.24], [-0.55, 2.35, 3.24], C.BLU_HULL);
  b.rotBox(0, 2.65, 3.72, 2.15, 0.12, 1.05, 0.22, 0, 0, C.ROOF_SLATE);
  b.cylY(-0.85, 0.22, 3.98, 0.06, 0.06, 2.35, 3, C.WHITE_D, false, false);
  b.cylY( 0.85, 0.22, 3.98, 0.06, 0.06, 2.35, 3, C.WHITE_D, false, false);
  // Prominent circular harbor clock mounted proud on the +z front gable (z = 3.52..3.64)!
  b.cylZ(0, 4.95, 3.52, 0.78, 0.78, 0.14, 8, C.STEEL_D, true, false);
  b.cylZ(0, 4.95, 3.58, 0.64, 0.64, 0.08, 8, C.WHITE, true, false);
  b.quad([-0.05, 4.95, 3.65], [0.05, 4.95, 3.65], [0.05, 5.48, 3.65], [-0.05, 5.48, 3.65], C.CHAR);
  b.quad([0.0, 4.90, 3.65], [0.40, 4.90, 3.65], [0.40, 5.00, 3.65], [0.0, 5.00, 3.65], C.CHAR);
  // White-framed windows on all 4 walls
  for (const wx of [-2.8, 2.8]) {
    winZ(b, wx, 1.85,  3.2, 1.05, 1.20,  1);
    winZ(b, wx, 1.85, -3.2, 1.05, 1.20, -1);
  }
  winZ(b, 0.0, 1.85, -3.2, 1.05, 1.20, -1);
  for (const wz of [-1.4, 1.4]) {
    winX(b,  4.7, 1.85, wz, 0.95, 1.15,  1);
    winX(b, -4.7, 1.85, wz, 0.95, 1.15, -1);
  }
  // Brick chimney with stone cap & small harbor roof mast/wind vane
  b.box(-2.2, 5.2, -1.2, 0.78, 2.35, 0.78, C.BRICK_D, true);
  b.box(-2.2, 7.55, -1.2, 0.92, 0.14, 0.92, C.STONE_D, true);
  b.cylY(0, 6.75, 2.6, 0.05, 0.03, 1.85, 3, C.STEEL_D, false, false);
}

// Upright harbor marine diesel fuel tank (~8 m tall, concrete bund, vertical ladder, pipes, <= 160 tris)
function buildFuelTank(b) {
  // Concrete containment bund base pad (8-sided)
  b.cylY(0, 0, 0, 3.25, 3.15, 0.65, 8, C.CONCRETE_D, true, false);
  // Upright cylindrical steel tank (8 m tall total: darker lower rust/shadow band + pale grey upper shell + conical roof)
  b.cylY(0, 0.65, 0, 2.55, 2.55, 1.85, 8, C.STEEL, false, false);
  b.cylY(0, 2.50, 0, 2.55, 2.55, 4.75, 8, C.WHITE_D, false, false);
  b.cylY(0, 7.25, 0, 2.62, 0.15, 0.85, 8, C.STEEL_L, false, false);
  // Rooftop inspection hatch
  b.cylY(0.85, 7.55, 0.85, 0.36, 0.36, 0.35, 5, C.STEEL_D, true, false);
  // Vertical steel access ladder up +x flank
  ladder(b, [2.72, 0.60, 0.0], [2.72, 7.55, 0.0], 0.45, 4, 'z', C.STEEL_D);
  // Vertical fill/vent standpipe on -x flank + horizontal delivery manifold pipe toward +z with support pier
  b.tube([-2.72, 0.65, 0.0], [-2.72, 7.45, 0.0], 0.11, 0.11, 3, C.RUST, false, true);
  b.tube([-2.72, 7.45, 0.0], [-1.85, 7.45, 0.0], 0.10, 0.10, 3, C.RUST, false, false);
  b.tube([0.0, 1.15, 2.45], [0.0, 1.15, 4.25], 0.13, 0.13, 3, C.STEEL_D, false, true);
  b.box(0.0, 0.0, 3.65, 0.45, 1.15, 0.45, C.CONCRETE, true);
}

// Small 1965 Baltic coastal cargo ship (Küstenmotorschiff / coaster, 50 m long, 8.6 m beam,
// hull extends 2 m below y = 0, bow toward +z, <= 900 tris)
// UNSURE: composite 1965 German/Danish 499-GRT Kümo proportions
function buildCoaster(b) {
  // Classic 1965 coaster hull with raised forecastle bow (+z), low cargo waist, raised aft poop (-z)
  const makeRing = (z, xKeel, xWl, xDeck, yDeck) => ({
    z,
    pts: [
      [-xKeel, -2.0], [xKeel, -2.0],
      [xWl, -0.35], [xWl + 0.10, 0.45], [xDeck - 0.05, yDeck - 0.55], [xDeck, yDeck],
      [-xDeck, yDeck], [-(xDeck - 0.05), yDeck - 0.55], [-(xWl + 0.10), 0.45], [-xWl, -0.35],
    ],
  });
  const hullRings = [
    makeRing(-25.0, 2.5, 3.65, 3.80, 3.35),
    makeRing(-18.5, 3.5, 4.20, 4.30, 3.25),
    makeRing(-10.5, 3.7, 4.25, 4.32, 2.75),
    makeRing(  0.0, 3.7, 4.25, 4.32, 2.75),
    makeRing( 12.5, 3.5, 4.15, 4.25, 2.90),
    makeRing( 19.5, 2.3, 3.10, 3.45, 3.75),
    makeRing( 23.2, 0.8, 1.35, 1.80, 4.15),
    makeRing( 25.0, 0.10, 0.18, 0.25, 4.35),
  ];
  b.loftZBands(hullRings, (s, e) => {
    if (e === 0 || e === 1 || e === 9) return C.HULL_RED;
    if (e === 2 || e === 8) return C.WATERLINE;
    if (e === 4 || e === 6) return C.FERRY_HULL_L;
    if (e === 5) return s % 2 ? C.DECK_SU : C.DECK_SU_D;
    return s % 2 ? C.FERRY_HULL : C.FERRY_HULL_M;
  }, C.FERRY_HULL_M, C.FERRY_HULL_M);

  // Bow anchors, rust streaks under anchors & scuppers
  for (const s of [-1, 1]) {
    b.box(s * 2.45, 3.15, 21.8, 0.24, 0.48, 0.48, C.STEEL_D);
    if (s > 0) b.quad([2.38, 0.45, 22.1], [2.38, 0.45, 21.5], [2.38, 3.15, 21.6], [2.38, 3.15, 22.0], C.RUST);
    else b.quad([-2.38, 0.45, 21.5], [-2.38, 0.45, 22.1], [-2.38, 3.15, 22.0], [-2.38, 3.15, 21.6], C.RUST);
    for (const rz of [-14.0, -3.5, 6.5]) {
      const rx = s * 4.34;
      if (s > 0) b.quad([rx, 0.45, rz + 0.25], [rx, 0.45, rz - 0.25], [rx, 2.25, rz - 0.16], [rx, 2.25, rz + 0.16], C.RUST);
      else b.quad([rx, 0.45, rz - 0.25], [rx, 0.45, rz + 0.25], [rx, 2.25, rz + 0.16], [rx, 2.25, rz - 0.16], C.RUST);
    }
  }

  // Long central cargo hold with raised coaming & ribbed folding MacGregor steel hatch covers (z = -7..+14)
  b.box(0, 2.75, 3.2, 6.2, 1.05, 20.4, C.FERRY_HULL_L, true);
  for (const hz of [-4.2, 0.6, 5.4, 10.2]) {
    b.box(0, 3.80, hz, 6.0, 0.22, 4.4, C.RUST, true);
    b.quad([-2.95, 4.03, hz + 0.18], [2.95, 4.03, hz + 0.18], [2.95, 4.03, hz - 0.18], [-2.95, 4.03, hz - 0.18], C.LIME_D);
  }
  // Low cargo waist bulwarks with white cap rail
  for (const s of [-1, 1]) {
    b.box(s * 4.18, 2.75, 2.5, 0.24, 0.92, 23.0, C.FERRY_HULL, true);
    b.box(s * 4.18, 3.67, 2.5, 0.28, 0.10, 23.0, C.WHITE_D, true);
  }

  // Two classic 1965 cargo derrick masts & angled cargo booms (fore mast z = +15.4, aft mast z = -8.4)
  for (const [mz, dir] of [[15.4, -1], [-8.4, 1]]) {
    b.box(0, 2.95, mz, 2.8, 0.95, 1.8, C.STEEL_D, true);
    b.cylY(0, 3.90, mz, 0.24, 0.14, 10.6, 5, C.OCHRE, true, false);
    b.box(0, 12.2, mz, 3.2, 0.18, 0.18, C.OCHRE, true);
    for (const s of [-1, 1]) {
      b.tube([s * 0.45, 4.6, mz + dir * 0.3], [s * 1.15, 9.8, mz + dir * 7.8], 0.11, 0.08, 4, C.CREAM, false, true);
      b.tube([s * 0.65, 12.2, mz], [s * 1.15, 9.8, mz + dir * 7.8], 0.03, 0.03, 3, C.STEEL_D, false, false);
    }
  }

  // Aft 2-story white/cream crew deckhouse & wheelhouse (z = -22.2..-11.2)
  b.box(0, 3.25, -16.8, 7.2, 2.65, 10.6, C.WHITE, true);
  b.box(0, 5.90, -16.8, 7.4, 0.16, 10.8, C.WHITE_D, true);
  b.box(0, 6.06, -15.6, 5.8, 2.25, 6.2, C.CREAM, true);
  b.box(0, 8.31, -15.6, 6.1, 0.16, 6.5, C.WOOD_D, true);
  // Bridge windows (+z & flanks), portholes, doors & external access ladder
  for (const wx of [-1.8, -0.6, 0.6, 1.8]) {
    b.quad([wx - 0.48, 6.85, -12.46], [wx + 0.48, 6.85, -12.46], [wx + 0.48, 7.80, -12.46], [wx - 0.48, 7.80, -12.46], C.GLASS);
  }
  for (const s of [-1, 1]) {
    const sx = s * 2.94;
    if (s > 0) b.quad([sx, 6.85, -13.0], [sx, 6.85, -16.2], [sx, 7.80, -16.2], [sx, 7.80, -13.0], C.GLASS);
    else b.quad([sx, 6.85, -16.2], [sx, 6.85, -13.0], [sx, 7.80, -13.0], [sx, 7.80, -16.2], C.GLASS);
    for (const pz of [-13.2, -16.2, -19.2]) {
      portholeX(b, s * 3.60, 4.55, pz, 0.22, s, C.STEEL_D, C.GLASS);
    }
    doorX(b, s * 3.60, 3.35, -20.8, 0.78, 1.75, s, C.WHITE_D, C.WOOD_D);
  }
  ladder(b, [3.75, 3.25, -12.2], [3.75, 6.06, -12.2], 0.46, 3, 'z', C.STEEL_D);
  // Raked coaster funnel with plain red/ochre band & soot top + radar mast on bridge roof
  b.rotBox(0, 9.95, -18.2, 1.55, 3.4, 2.45, -0.18, 0, 0, C.OCHRE);
  b.rotBox(0, 10.15, -18.25, 1.62, 0.85, 2.52, -0.18, 0, 0, C.RED_SIG);
  b.rotBox(0, 11.45, -18.50, 1.60, 0.55, 2.50, -0.18, 0, 0, C.CHAR);
  b.tube([0, 8.45, -14.2], [0, 13.8, -14.8], 0.14, 0.07, 4, C.WHITE_D, false, true);
  b.box(0, 12.2, -14.6, 2.2, 0.14, 0.14, C.STEEL_D, true);

  // Orange lifeboat on starboard poop davits + railings on forecastle, bridge & stern + bow/stern bollards
  b.extrudeX(3.15, 1.45, [[-21.4, 6.15], [-17.4, 6.15], [-18.0, 7.05], [-20.8, 7.05]], C.LIFEBOAT);
  for (const dz of [-20.8, -18.0]) {
    b.tube([2.55, 6.06, dz], [3.45, 7.65, dz], 0.08, 0.07, 3, C.WHITE_D, false, false);
  }
  for (const s of [-1, 1]) {
    railing(b, [s * 3.40, 3.78, 19.6], [s * 1.75, 4.18, 23.4], 0.90, 3, 2, C.WHITE);
    railing(b, [s * 3.55, 6.06, -12.0], [s * 3.55, 6.06, -21.8], 0.90, 4, 2, C.WHITE);
    railing(b, [s * 3.85, 3.30, -22.2], [s * 3.65, 3.35, -24.8], 0.90, 2, 2, C.WHITE);
    b.cylY(s * 2.4, 3.35, -24.2, 0.15, 0.16, 0.42, 4, C.STEEL_D, true, false);
  }
  railing(b, [-3.65, 3.35, -24.8], [3.65, 3.35, -24.8], 0.90, 4, 2, C.WHITE);
  b.box(0, 3.85, 21.2, 1.85, 0.72, 1.25, C.STEEL_D, true);
}

/* ---- the sea battle in Faxe Bay (Claude): Osa missile boat, Krivak frigate, German Navy Tornado ---- */
function hullSU(b, L, B, D, sheer) {
  const R = (z, k, w, d, y) => ({ z, pts: [[-k, -1.6], [k, -1.6], [w, -0.3], [w + 0.06, 0.4], [d - 0.03, y - 0.4], [d, y], [-d, y], [-(d - 0.03), y - 0.4], [-(w + 0.06), 0.4], [-w, -0.3]] });
  const h = L / 2, w = B / 2;
  b.loftZBands([R(-h, w * 0.7, w * 0.9, w * 0.92, D), R(-h * 0.5, w * 0.85, w * 0.98, w, D), R(0, w * 0.85, w * 0.97, w, D * 1.02), R(h * 0.45, w * 0.55, w * 0.74, w * 0.9, D + sheer * 0.3), R(h * 0.8, w * 0.2, w * 0.33, w * 0.5, D + sheer * 0.7), R(h, 0.05, 0.1, 0.16, D + sheer)],
    (s, e) => e <= 1 || e === 9 ? C.HULL_RED : e === 2 || e === 8 ? C.WATERLINE : e === 5 ? C.DECK_SU_D : C.NAVY_SU, C.NAVY_SU_D, C.NAVY_SU_D);
}
function buildOsa(b) {
  hullSU(b, 38.6, 7.6, 2.0, 0.9);
  b.extrudeX(0, 3.6, [[-7, 2], [8.5, 2], [7.4, 4.4], [4.6, 5.4], [-6, 4.4]], C.NAVY_SU_L);
  b.box(0, 5.2, 3.2, 2.6, 1.1, 3.0, C.NAVY_SU_L); for (const x of [-0.8, 0, 0.8]) b.box(x, 5.55, 4.72, 0.55, 0.5, 0.06, C.GLASS);
  for (const s of [-1, 1]) for (const z of [2.2, -9.5]) { b.rotBox(s * 2.55, 3.35, z, 1.75, 1.9, 7.2, -0.22, s * 0.06, 0, C.NAVY_SU_M); b.rotBox(s * 2.55, 4.2, z + 3.62, 1.5, 1.6, 0.12, -0.22, 0, 0, C.NAVY_SU_D); }
  for (const z of [13.2, -15.6]) { const y = z > 0 ? 2.6 : 2.0; b.cylY(0, y, z, 1.05, 0.95, 0.6, 9, C.NAVY_SU_D); b.cylY(0, y + 0.6, z, 0.95, 0.4, 0.55, 9, C.NAVY_SU_L); for (const x of [-0.25, 0.25]) b.tube([x, y + 0.75, z], [x, y + 1.1, z + (z > 0 ? 2.4 : -2.4)], 0.07, 0.05, 4, C.STEEL_D); }
  b.tube([0, 6.2, 2.4], [0, 11.6, 1.6], 0.22, 0.1, 5, C.NAVY_SU_D); b.box(0, 9.6, 2.0, 2.6, 0.7, 0.35, C.NAVY_SU_L); b.box(0, 8.0, 2.1, 1.6, 0.1, 0.1, C.STEEL_D);
  b.cylY(0, 4.4, -4.6, 0.35, 0.3, 1.5, 6, C.NAVY_SU_D); b.cylY(0, 5.9, -4.6, 0.75, 0.75, 0.9, 8, C.NAVY_SU_L);
}
function buildFrigateSu(b) {
  hullSU(b, 123, 14, 4.6, 2.6);
  for (let i = 0; i < 4; i++) b.tube([(i - 1.5) * 1.9, 6.6, 34], [(i - 1.5) * 1.9, 8.2, 43.5], 0.95, 0.95, 8, C.NAVY_SU_M, true, true);
  b.box(0, 4.6, 2, 11, 3.4, 48, C.NAVY_SU); b.box(0, 8, 14, 9.6, 3.0, 17, C.NAVY_SU_L); b.box(0, 11, 16, 8.4, 2.2, 10, C.NAVY_SU_L); b.box(0, 11.7, 21.05, 7.6, 0.8, 0.1, C.GLASS);
  b.box(0, 8, -14, 6, 4.6, 8, C.NAVY_SU); b.box(0, 12.6, -14, 5.6, 1.2, 7, C.CHAR);
  b.tube([0, 13, 12], [0, 28, 10], 1.1, 0.4, 5, C.NAVY_SU_D); for (const s of [-1, 1]) b.tube([s * 2.6, 13, 8], [0, 24, 10], 0.3, 0.2, 4, C.NAVY_SU_D);
  b.box(0, 24, 10.4, 7, 2.4, 0.6, C.NAVY_SU_L); b.box(0, 18, 10.4, 8, 0.3, 0.3, C.STEEL_D); b.box(0, 13.2, 20, 3.4, 2.6, 0.7, C.NAVY_SU_L);
  b.tube([0, 11, -4], [0, 21, -4], 0.6, 0.3, 5, C.NAVY_SU_D); b.box(0, 20, -4, 5, 1.8, 0.5, C.NAVY_SU_L);
  for (const z of [-36, -46]) { b.box(0, 4.6, z, 4.6, 2.2, 5, C.NAVY_SU_L); for (const x of [-0.8, 0.8]) b.tube([x, 6.0, z - 2.4], [x, 7.0, z - 7], 0.2, 0.15, 4, C.STEEL_D); }
  b.cylY(0, 5.6, 27, 2.0, 2.0, 1.2, 9, C.NAVY_SU_M); for (const s of [-1, 1]) { b.box(s * 5.2, 8, -4, 1.6, 1.4, 7, C.LIFEBOAT); b.rotBox(s * 5.6, 5.4, -22, 1.4, 1.4, 8, 0, s * 0.25, 0, C.NAVY_SU_D); railing(b, [s * 6.6, 4.8, -28], [s * 6.2, 4.7, -59], 1.0, 6, 2, C.NAVY_SU_L); }
}
function buildTornado(b) {                    // nose +z, wings half swept, y = 0 through the middle of the body
  const R = (z, w, lo, hi) => ({ z, pts: [[-w * 0.75, lo], [w * 0.75, lo], [w, (lo + hi) / 2], [w * 0.6, hi], [-w * 0.6, hi], [-w, (lo + hi) / 2]] }), G = C.NAVY_NATO_D, L = C.NAVY_NATO_L;
  b.loftZBands([R(-7.2, 1.0, -0.7, 0.5), R(-3, 1.35, -0.95, 0.8), R(1.5, 1.35, -0.95, 0.85), R(3.4, 0.95, -0.8, 0.85), R(6.6, 0.5, -0.5, 0.35), R(8.6, 0.06, -0.12, 0.0)], (s, e) => (e === 0 ? L : s === 4 ? C.CHAR : G), C.CHAR, G);
  b.extrudeX(0, 0.85, [[2.6, 0.8], [6.0, 0.4], [5.2, 0.95], [4.0, 1.35], [2.8, 1.3]], C.GLASS);
  for (const s of [-1, 1]) {
    const wing = (p, y, h, c) => { const q = p.map(([x, z]) => [x * s, z]); if (s < 0) q.reverse(); for (let i = 1; i + 1 < q.length; i++) { b.tri([q[0][0], y + h, q[0][1]], [q[i + 1][0], y + h, q[i + 1][1]], [q[i][0], y + h, q[i][1]], c); b.tri([q[0][0], y, q[0][1]], [q[i][0], y, q[i][1]], [q[i + 1][0], y, q[i + 1][1]], L); b.tri([q[0][0], y + h, q[0][1]], [q[i][0], y + h, q[i][1]], [q[i + 1][0], y + h, q[i + 1][1]], c); } };
    wing([[1.1, 2.2], [5.6, -1.6], [5.5, -2.7], [1.1, -1.4]], 0.45, 0.12, G); wing([[0.9, -4.6], [3.3, -6.6], [3.3, -7.6], [0.9, -7.2]], 0.1, 0.1, G);
    b.box(s * 1.35, -0.85, 1.6, 0.7, 1.3, 2.6, G); b.cylZ(s * 0.5, -0.1, -7.4, 0.42, 0.45, 0.6, 7, C.CHAR);
    b.cylZ(s * 2.6, 0.05, -0.4, 0.17, 0.17, 3.6, 6, C.WHITE);
  }
  b.extrudeX(0, 0.18, [[-2.6, 0.7], [-7.0, 0.5], [-8.0, 3.5], [-6.6, 3.5]], G);
}
const COAST_BUILDERS = {
  tornado: buildTornado,
  osa: buildOsa,
  frigate_su: buildFrigateSu,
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
  landing_ship: buildLandingShip,
  landing_ship_door: buildLandingShipDoor,
  hovercraft_su: buildHovercraftSu,
  ferry: buildFerry,
  patrol_boat: buildPatrolBoat,
  barge: buildBarge,
  landing_ship_wreck: buildLandingShipWreck,
  lime_loader: buildLimeLoader,
  lime_heap: buildLimeHeap,
  lime_shed: buildLimeShed,
  quay_clutter: buildQuayClutter,
  harbor_office: buildHarborOffice,
  fuel_tank: buildFuelTank,
  coaster: buildCoaster,
};

export function buildCoastGeo(THREE, name) {
  const fn = COAST_BUILDERS[name];
  if (!fn) throw new Error(`Unknown coast piece: ${name}`);
  const b = makeBuilder(THREE);
  fn(b);
  const geo = b.finish();
  if (name === 'landing_ship_wreck') {
    // Lying aground and tilted: 14 deg starboard roll, 4 deg bow-up pitch, settled into shoal
    geo.rotateZ(-0.24);
    geo.rotateX(-0.07);
    geo.translate(0, -0.35, 0);
  }
  return geo;
}

