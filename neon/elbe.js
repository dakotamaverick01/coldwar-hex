/* Elbe River & Lüneburg Heath (October 1985 — Autumn Forge) landscape, crossing gear, and wrecks.
   Preview in neon/elbe.html.
   Exports: ELBE_LIMITS, ELBE_NAMES, buildElbeGeo(THREE, name)
   One BufferGeometry per name with position, normal, color (no uv), facing +z.
   Metres, y up, ground or waterline at y = 0, outward-wound faces.
   Muted, greyed autumn 1985 North German palette; no writing or logos. */

export const ELBE_LIMITS = {
  // Part 4: Elbe and Heath Landscape
  farmhouse_heath: 320,
  farmhouse_heath_far: 40,
  farmhouse_brick: 260,
  farmhouse_brick_far: 40,
  sheepfold: 160,
  windmill: 320,
  windmill_far: 40,
  church_brick: 380,
  church_brick_far: 40,
  dike_12: 60,
  sluice: 200,
  river_groyne: 60,
  ferry_ramp: 90,
  river_barge: 420,
  buoy: 40,
  juniper: 60,
  heather_patch: 40,
  beehive_shelter: 90,
  pylon: 160,
  pylon_far: 40,
  // Part 5: River Crossing Gear and Wrecks
  m2_rig_drive: 700,
  m2_rig_float: 700,
  bridge_layer_nato: 700,
  bridge_laid_24: 160,
  pmp_section_12: 160,
  pmp_truck: 600,
  gsp_ferry: 600,
  assault_boat: 160,
  wreck_chieftain: 420,
  wreck_chieftain_far: 40,
  wreck_challenger: 420,
  wreck_challenger_far: 40,
  wreck_fv432: 300,
  wreck_fv432_far: 40,
  wreck_scimitar: 300,
  wreck_scimitar_far: 40,
  wreck_pmp_section: 160,
  wreck_pmp_section_far: 40,
};

export const ELBE_NAMES = Object.keys(ELBE_LIMITS);

// Muted North German autumn 1985 palette (Elbe dikes, Lüneburg Heath, North German brick, military & wrecks)
const C = {
  THATCH: 0x6b604a,
  THATCH_D: 0x524937,
  THATCH_L: 0x7d7158,
  PLASTER: 0xa8a293,
  PLASTER_D: 0x868174,
  TIMBER: 0x45372b,
  TIMBER_L: 0x5e4c3c,
  WOOD: 0x6c5640,
  WOOD_D: 0x4a392a,
  BRICK: 0x7c4337,
  BRICK_D: 0x5d3128,
  BRICK_L: 0x8f5042,
  ROOF_RED: 0x753e30,
  ROOF_RED_D: 0x5a2f24,
  ROOF_SLATE: 0x3d4348,
  COPPER: 0x4c6e5f,
  COPPER_D: 0x385347,
  STONE: 0x74736c,
  STONE_D: 0x575650,
  STONE_L: 0x8c8a82,
  CONC: 0x8b8d86,
  CONC_D: 0x6a6c66,
  CONC_L: 0xa0a29a,
  GRASS: 0x596644,
  GRASS_D: 0x475236,
  GRASS_L: 0x6b7852,
  TRACK: 0x7c7460,
  HEATH_P: 0x6d5260,
  HEATH_D: 0x56414c,
  HEATH_B: 0x635744,
  JUNIPER: 0x3b4a36,
  JUNIPER_D: 0x2c3828,
  JUNIPER_L: 0x4b5c44,
  STRAW: 0x9c8b5e,
  STEEL: 0x50565a,
  STEEL_D: 0x33373a,
  STEEL_L: 0x70777c,
  PYLON: 0x666d6a,
  PYLON_D: 0x4c524f,
  HULL: 0x2d3236,
  HULL_RED: 0x6f322c,
  CABIN_W: 0xb4b2a8,
  CARGO: 0x5c5346,
  GLASS: 0x22303a,
  GLASS_L: 0x364956,
  BUOY_R: 0x8e3830,
  BUOY_W: 0xb6b4a8,
  SAIL: 0x9a927c,
  // Military 1985 NATO / Soviet & Wreck palette (matching neon/wrecks.js)
  UK_GRN: 0x46523b,
  UK_GRN_D: 0x353f2d,
  UK_BLK: 0x2a2d28,
  SU_GRN: 0x48563c,
  SU_GRN_D: 0x38432f,
  DECK_GRY: 0x5b5f5c,
  TIRE: 0x202122,
  HOLE: 0x100f0e,
  BLACK: 0x1c1b1a,
  SOOT: 0x2b2927,
  CHAR: 0x3b3835,
  ASH_D: 0x5c5954,
  ASH: 0x77736c,
  RUST_D: 0x533122,
  RUST: 0x6f3e27,
  RUST_L: 0x854e32,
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

  function box(cx, y0, cz, sx, sy, sz, hex, skipBot = true, topHex = null, skipXEnds = false) {
    const x0 = cx - sx / 2, x1 = cx + sx / 2, y1 = y0 + sy, z0 = cz - sz / 2, z1 = cz + sz / 2;
    quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], hex);
    quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], hex);
    if (!skipXEnds) {
      quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], hex);
      quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], hex);
    }
    quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], topHex ?? hex);
    if (!skipBot) quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], hex);
  }

  function rotBox(cx, cy, cz, sx, sy, sz, rx, ry, rz, hex, topHex = null) {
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
    quad(p[3], p[2], p[6], p[7], topHex ?? hex);
    quad(p[4], p[5], p[1], p[0], hex);
  }

  function cylY(cx, y0, cz, r0, r1, h, n, hex, capTop = true, capBot = false, topHex = null) {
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
      if (capTop && r1 > 1e-4) tri([cx, y1, cz], p11, p01, topHex ?? hex);
      if (capBot && r0 > 1e-4) tri([cx, y0, cz], p00, p10, hex);
    }
  }

  function cylX(cx, cy, cz, r, len, n, hex, capEnds = true) {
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
      if (capEnds) {
        tri([x1, cy, cz], p10, p11, hex);
        tri([x0, cy, cz], p01, p00, hex);
      }
    }
  }

  function faceQuad(cx, y0, cz, w, h, face = '+z', hex = C.GLASS) {
    const hw = w / 2, y1 = y0 + h;
    if (face === '+z') quad([cx - hw, y0, cz], [cx + hw, y0, cz], [cx + hw, y1, cz], [cx - hw, y1, cz], hex);
    else if (face === '-z') quad([cx + hw, y0, cz], [cx - hw, y0, cz], [cx - hw, y1, cz], [cx + hw, y1, cz], hex);
    else if (face === '+x') quad([cx, y0, cz + hw], [cx, y0, cz - hw], [cx, y1, cz - hw], [cx, y1, cz + hw], hex);
    else if (face === '-x') quad([cx, y0, cz - hw], [cx, y0, cz + hw], [cx, y1, cz + hw], [cx, y1, cz - hw], hex);
  }

  function gableRoof(cx, y0, cz, sx, sy, sz, hex, gableHex, ridgeAxis = 'x') {
    const x0 = cx - sx / 2, x1 = cx + sx / 2, y1 = y0 + sy, z0 = cz - sz / 2, z1 = cz + sz / 2;
    if (ridgeAxis === 'x') {
      quad([x0, y0, z1], [x1, y0, z1], [x1, y1, cz], [x0, y1, cz], hex);
      quad([x1, y0, z0], [x0, y0, z0], [x0, y1, cz], [x1, y1, cz], hex);
      tri([x1, y0, z1], [x1, y0, z0], [x1, y1, cz], gableHex);
      tri([x0, y0, z0], [x0, y0, z1], [x0, y1, cz], gableHex);
    } else {
      quad([x1, y0, z1], [x1, y0, z0], [cx, y1, z0], [cx, y1, z1], hex);
      quad([x0, y0, z0], [x0, y0, z1], [cx, y1, z1], [cx, y1, z0], hex);
      tri([x0, y0, z1], [x1, y0, z1], [cx, y1, z1], gableHex);
      tri([x1, y0, z0], [x0, y0, z0], [cx, y1, z0], gableHex);
    }
  }

  // Half-hipped roof (Krüppelwalmdach) along Z axis — classic North German thatched roof
  function hipRoofZ(cx, y0, cz, sx, sy, sz, ridgeLen, hex, ridgeHex) {
    const x0 = cx - sx / 2, x1 = cx + sx / 2, y1 = y0 + sy;
    const z0 = cz - sz / 2, z1 = cz + sz / 2;
    const rz0 = cz - ridgeLen / 2, rz1 = cz + ridgeLen / 2;
    // +x slope, -x slope, +z hip, -z hip
    quad([x1, y0, z1], [x1, y0, z0], [cx, y1, rz0], [cx, y1, rz1], hex);
    quad([x0, y0, z0], [x0, y0, z1], [cx, y1, rz1], [cx, y1, rz0], hex);
    tri([x0, y0, z1], [x1, y0, z1], [cx, y1, rz1], ridgeHex ?? hex);
    tri([x1, y0, z0], [x0, y0, z0], [cx, y1, rz0], ridgeHex ?? hex);
  }

  function strut(pA, pB, r, hex) {
    const dx = pB[0] - pA[0], dy = pB[1] - pA[1], dz = pB[2] - pA[2];
    const len = Math.hypot(dx, dy, dz);
    if (len < 1e-4) return;
    const ux = dx / len, uy = dy / len, uz = dz / len;
    let rx = 0, ry = 1, rz = 0;
    if (Math.abs(uy) > 0.9) { rx = 1; ry = 0; rz = 0; }
    let tx = uy * rz - uz * ry, ty = uz * rx - ux * rz, tz = ux * ry - uy * rx;
    const tl = Math.hypot(tx, ty, tz); tx /= tl; ty /= tl; tz /= tl;
    const bx = uy * tz - uz * ty, by = uz * tx - ux * tz, bz = ux * ty - uy * tx;
    const pts = (p) => [
      [p[0] + r * tx, p[1] + r * ty, p[2] + r * tz],
      [p[0] + r * bx, p[1] + r * by, p[2] + r * bz],
      [p[0] - r * tx, p[1] - r * ty, p[2] - r * tz],
      [p[0] - r * bx, p[1] - r * by, p[2] - r * bz],
    ];
    const a = pts(pA), b = pts(pB);
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      quad(a[i], a[j], b[j], b[i], hex);
    }
  }

  function build() {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    return geo;
  }

  return { tri, quad, box, rotBox, cylY, cylX, faceQuad, gableRoof, hipRoofZ, strut, build };
}

/* ============================================================================
   PART 4: ELBE AND HEATH LANDSCAPE
   ============================================================================ */

// 1. Farmhouse Heath (Niedersachsenhaus — long low half-timbered farmhouse, big thatched roof with long ridge & half-hipped ends, tall barn door in +z gable)
function buildFarmhouseHeath(b) {
  const hw = 5.4, hl = 11.4; // 10.8 m wide x 22.8 m long
  // Low fieldstone plinth (0.45 m) & pale plaster walls (y = 0.45 to 3.10 m)
  b.box(0, 0, 0, hw * 2 + 0.3, 0.45, hl * 2 + 0.3, C.STONE_D, true);
  b.box(0, 0.45, 0, hw * 2, 2.65, hl * 2, C.PLASTER, true, C.THATCH_D);

  // Dark timber frame clearly visible on pale walls (flush faceQuads: 2 tris each)
  for (const sx of [-1, 1]) {
    const wx = sx * (hw + 0.03), face = sx > 0 ? '+x' : '-x';
    b.faceQuad(wx, 0.45, 0, hl * 2, 0.22, face, C.TIMBER);
    b.faceQuad(wx, 1.72, 0, hl * 2, 0.18, face, C.TIMBER);
    b.faceQuad(wx, 2.88, 0, hl * 2, 0.22, face, C.TIMBER);
    for (let i = -4; i <= 4; i++) {
      b.faceQuad(wx, 0.45, i * 2.75, 0.22, 2.65, face, C.TIMBER);
    }
  }
  // Vertical gable walls rising into the half-hip (y = 3.10 to 5.40 m, trapezoidal pale plaster with dark timber framing)
  const gy0 = 3.10, gy1 = 5.40, rw = 2.65;
  for (const sz of [1, -1]) {
    const gz = sz * hl, fz = gz + sz * 0.03, face = sz > 0 ? '+z' : '-z';
    if (sz > 0) b.quad([-hw, gy0, gz], [hw, gy0, gz], [rw, gy1, gz], [-rw, gy1, gz], C.PLASTER);
    else b.quad([hw, gy0, gz], [-hw, gy0, gz], [-rw, gy1, gz], [rw, gy1, gz], C.PLASTER);
    b.faceQuad(0, 0.45, fz, hw * 2, 0.22, face, C.TIMBER);
    b.faceQuad(0, 1.72, fz, hw * 2, 0.18, face, C.TIMBER);
    b.faceQuad(0, 3.00, fz, hw * 2, 0.22, face, C.TIMBER);
    b.faceQuad(0, 4.20, fz, 8.2, 0.18, face, C.TIMBER);
    b.faceQuad(0, 5.24, fz, rw * 2 + 0.1, 0.20, face, C.TIMBER);
    for (const gx of [-5.25, -3.6, -2.0, 2.0, 3.6, 5.25]) {
      const h = Math.abs(gx) > 4.5 ? 2.65 : Math.abs(gx) > 3.0 ? 3.85 : 4.90;
      b.faceQuad(gx, 0.45, fz, 0.22, h, face, C.TIMBER);
    }
  }

  // Big sweeping thatched roof with LONG ridge (19.0 m) and true half-hipped ends (Krüppelwalm)
  const ex = 6.35, ey = 2.85, ez = 11.85, ry = 7.75, rz = 9.5, hx = 2.85, hy = 5.45;
  b.quad([ex, ey, ez], [ex, ey, -ez], [hx, hy, -ez], [hx, hy, ez], C.THATCH);
  b.quad([hx, hy, ez], [hx, hy, -ez], [0, ry, -rz], [0, ry, rz], C.THATCH);
  b.quad([-ex, ey, -ez], [-ex, ey, ez], [-hx, hy, ez], [-hx, hy, -ez], C.THATCH);
  b.quad([-hx, hy, -ez], [-hx, hy, ez], [0, ry, rz], [0, ry, -rz], C.THATCH);
  b.tri([-hx, hy, ez], [hx, hy, ez], [0, ry, rz], C.THATCH_D);
  b.tri([hx, hy, -ez], [-hx, hy, -ez], [0, ry, -rz], C.THATCH_D);
  // Thatched ridge cap & brick chimney on living-quarters half (-z)
  b.box(0, ry - 0.15, 0, 0.45, 0.30, rz * 2 + 0.1, C.THATCH_L, true);
  b.box(-1.5, 5.8, -5.2, 0.85, 2.7, 0.85, C.BRICK, true);

  // Tall wide barn door (Groot Dör) rising high into the front (+z) gable
  b.box(0, 0.45, hl + 0.08, 3.8, 4.15, 0.22, C.TIMBER, true);
  b.faceQuad(0, 0.48, hl + 0.20, 3.2, 3.85, '+z', C.WOOD_D);
  // Windows on gables and long side walls
  b.faceQuad(-3.8, 1.92, hl + 0.05, 0.95, 0.88, '+z', C.GLASS);
  b.faceQuad(3.8, 1.92, hl + 0.05, 0.95, 0.88, '+z', C.GLASS);
  for (const wz of [-8.2, -4.1, 0.0, 4.1, 8.2]) {
    b.faceQuad(hw + 0.05, 1.92, wz, 0.95, 0.88, '+x', C.GLASS);
    b.faceQuad(-hw - 0.05, 1.92, wz, 0.95, 0.88, '-x', C.GLASS);
  }
  for (const wx of [-2.8, 0, 2.8]) {
    b.faceQuad(wx, 1.92, -hl - 0.05, 1.05, 0.90, '-z', C.GLASS);
  }
}

function buildFarmhouseHeathFar(b) {
  const hw = 5.4, hl = 11.4, ex = 6.3, ey = 2.85, ez = 11.8, ry = 7.75, rz = 9.5, hx = 2.85, hy = 5.45;
  // Long low pale walls + visible dark timber eaves band
  b.box(0, 0, 0, hw * 2, 3.10, hl * 2, C.PLASTER, true, C.THATCH_D);
  b.quad([-hw, 3.10, hl], [hw, 3.10, hl], [hx, hy, hl], [-hx, hy, hl], C.PLASTER);
  b.quad([hw, 3.10, -hl], [-hw, 3.10, -hl], [-hx, hy, -hl], [hx, hy, -hl], C.PLASTER);
  // Half-hipped thatched roof with long ridge
  b.quad([ex, ey, ez], [ex, ey, -ez], [0, ry, -rz], [0, ry, rz], C.THATCH);
  b.quad([-ex, ey, -ez], [-ex, ey, ez], [0, ry, rz], [0, ry, -rz], C.THATCH);
  b.tri([-hx, hy, ez], [hx, hy, ez], [0, ry, rz], C.THATCH_D);
  b.tri([hx, hy, -ez], [-hx, hy, -ez], [0, ry, -rz], C.THATCH_D);
  // Tall dark barn door in +z gable
  b.faceQuad(0, 0.45, hl + 0.08, 3.4, 3.9, '+z', C.WOOD_D);
  // Timber fascia hint along sides
  b.faceQuad(hw + 0.05, 2.78, 0, hl * 2, 0.28, '+x', C.TIMBER);
  b.faceQuad(-hw - 0.05, 2.78, 0, hl * 2, 0.28, '-x', C.TIMBER);
}

// 2. Farmhouse Brick (North German red-brick farmhouse, ~18 m x 10.5 m, clay tile gable roof)
function buildFarmhouseBrick(b) {
  b.box(0, 0, 0, 10.4, 0.45, 18.4, C.STONE_D, true);
  b.box(0, 0.45, 0, 10.0, 3.85, 18.0, C.BRICK, true, C.ROOF_RED_D);
  b.gableRoof(0, 4.30, 0, 10.8, 4.8, 18.6, C.ROOF_RED, C.BRICK, 'z');
  b.box(0, 9.0, 0, 0.35, 0.25, 18.6, C.ROOF_RED_D, true);
  b.box(1.4, 7.6, -4.5, 0.85, 2.4, 0.85, C.BRICK_D, true);
  b.box(-1.4, 7.6, 4.0, 0.85, 2.0, 0.85, C.BRICK_D, true);
  // Two roof dormers on +x and -x slopes
  b.box(3.4, 5.2, -3.5, 1.8, 1.5, 2.2, C.BRICK_D, true, C.ROOF_RED_D);
  b.box(-3.4, 5.2, -3.5, 1.8, 1.5, 2.2, C.BRICK_D, true, C.ROOF_RED_D);
  // Corner brick pilasters
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      b.box(sx * 5.02, 0.45, sz * 9.02, 0.32, 3.85, 0.32, C.BRICK_D, true);
    }
  }

  // Front (+z) wide barn gate + loft loading hatch
  b.faceQuad(0, 0.45, 9.06, 3.4, 3.1, '+z', C.WOOD_D);
  b.faceQuad(0, 5.2, 9.06, 1.4, 1.6, '+z', C.WOOD);
  b.faceQuad(-3.3, 1.6, 9.06, 1.2, 1.4, '+z', C.GLASS);
  b.faceQuad(3.3, 1.6, 9.06, 1.2, 1.4, '+z', C.GLASS);

  for (const wz of [-6.5, -3.2, 0.2, 3.6, 6.8]) {
    b.faceQuad(5.06, 1.5, wz, 1.2, 1.5, '+x', C.GLASS);
    b.faceQuad(-5.06, 1.5, wz, 1.2, 1.5, '-x', C.GLASS);
  }
  for (const wx of [-2.8, 0, 2.8]) {
    b.faceQuad(wx, 1.5, -9.06, 1.2, 1.5, '-z', C.GLASS);
  }
  // Side brick porch & tool shed annex
  b.box(5.6, 0, -4.8, 1.4, 2.85, 2.6, C.BRICK_D, true, C.ROOF_RED_D);
  b.box(-6.4, 0, 3.0, 2.8, 2.6, 5.2, C.BRICK_D, true, C.ROOF_RED_D);
}

function buildFarmhouseBrickFar(b) {
  b.box(0, 0, 0, 10.0, 4.3, 18.0, C.BRICK, true);
  b.gableRoof(0, 4.3, 0, 10.8, 4.8, 18.6, C.ROOF_RED, C.BRICK, 'z');
}

// 3. Sheepfold (Lüneburg Heath Schafstall — low dark timber walls, huge thatched roof to near ground)
function buildSheepfold(b) {
  b.box(0, 0, 0, 7.6, 0.35, 14.0, C.STONE_D, true);
  b.box(0, 0.35, 0, 7.4, 1.30, 13.6, C.TIMBER, true, C.THATCH_D);
  b.hipRoofZ(0, 1.45, 0, 8.8, 4.65, 15.6, 10.6, C.THATCH, C.THATCH_D);
  b.box(0, 6.0, 0, 0.40, 0.28, 10.7, C.THATCH_L, true);
  b.box(0, 0.35, 6.85, 3.2, 2.2, 0.18, C.WOOD, true);
  b.faceQuad(0, 0.35, 6.96, 2.8, 2.0, '+z', C.WOOD_D);
  b.faceQuad(0, 0.35, -6.86, 2.6, 1.9, '-z', C.WOOD_D);
  for (const pz of [-5.0, -2.5, 0, 2.5, 5.0]) {
    b.box(3.75, 0.35, pz, 0.14, 1.25, 0.16, C.TIMBER_L, true);
    b.box(-3.75, 0.35, pz, 0.14, 1.25, 0.16, C.TIMBER_L, true);
  }
}

// 4. Windmill (Holländerwindmühle — Dutch-type octagonal smock mill with gallery & 4 sails facing +z)
function buildWindmill(b) {
  b.cylY(0, 0, 0, 4.8, 4.4, 4.6, 8, C.BRICK, true, false, C.WOOD_D);
  b.cylY(0, 4.55, 0, 5.8, 5.8, 0.22, 8, C.WOOD_D, true, false);
  b.cylY(0, 5.45, 0, 5.75, 5.75, 0.14, 8, C.TIMBER, false, false);
  b.cylY(0, 4.6, 0, 3.9, 2.4, 9.2, 8, C.THATCH_D, true, false);
  b.cylY(0, 13.8, 0, 2.55, 2.1, 1.4, 8, C.ROOF_SLATE, true, false);
  b.cylY(0, 15.2, 0, 2.1, 0.5, 1.3, 8, C.THATCH, true, false);
  b.rotBox(0, 11.2, -4.4, 0.22, 8.2, 0.22, 0.45, 0, 0, C.TIMBER_L);
  b.cylX(0, 14.5, -3.6, 1.25, 0.18, 6, C.TIMBER, true);

  b.box(0, 14.2, 2.2, 0.55, 0.55, 1.8, C.TIMBER, true);
  const baseAng = 0.48;
  for (let i = 0; i < 4; i++) {
    const a = baseAng + (i * Math.PI) / 2;
    const dx = Math.cos(a), dy = Math.sin(a);
    b.rotBox(dx * 4.1, 14.45 + dy * 4.1, 3.1, 8.2, 0.24, 0.20, 0, 0, a, C.TIMBER);
    const nx = -dy, ny = dx;
    b.rotBox(dx * 4.6 + nx * 0.65, 14.45 + dy * 4.6 + ny * 0.65, 3.05, 6.8, 1.15, 0.08, 0.12, 0, a, C.SAIL);
  }
  b.faceQuad(0, 0.05, 4.65, 1.4, 2.3, '+z', C.WOOD_D);
  b.faceQuad(0, 0.05, -4.65, 1.4, 2.3, '-z', C.WOOD_D);
}

function buildWindmillFar(b) {
  b.cylY(0, 0, 0, 4.6, 2.2, 15.5, 5, C.THATCH_D, true, false);
  b.rotBox(0, 14.2, 2.8, 16.0, 1.0, 0.25, 0, 0, 0.48, C.SAIL);
  b.rotBox(0, 14.2, 2.8, 1.0, 16.0, 0.25, 0, 0, 0.48, C.SAIL);
}

// 5. Church Brick (North German Backsteinkirche — red brick nave, polygonal apse, tall west tower & copper spire ~34 m)
function buildChurchBrick(b) {
  b.box(0, 0, -2.0, 11.0, 8.2, 17.0, C.BRICK, true, C.ROOF_RED_D);
  b.gableRoof(0, 8.2, -2.0, 11.8, 6.2, 17.6, C.ROOF_RED, C.BRICK, 'z');
  b.cylY(0, 0, -10.8, 4.2, 4.2, 7.2, 6, C.BRICK_D, true, false);
  b.cylY(0, 7.2, -10.8, 4.5, 0.2, 3.8, 6, C.ROOF_RED_D, false, false);
  // Small brick sacristy annex on +x flank
  b.box(7.2, 0, -6.0, 3.6, 4.2, 5.4, C.BRICK_D, true, C.ROOF_RED_D);
  b.gableRoof(7.2, 4.2, -6.0, 3.8, 1.8, 5.6, C.ROOF_RED, C.BRICK_D, 'x');

  for (const wz of [-8.0, -4.0, 0.0, 4.0]) {
    b.box(5.75, 0, wz, 0.65, 7.4, 0.75, C.BRICK_D, true);
    b.box(-5.75, 0, wz, 0.65, 7.4, 0.75, C.BRICK_D, true);
  }
  for (const wz of [-6.0, -2.0, 2.0]) {
    b.faceQuad(5.56, 2.4, wz, 1.35, 4.2, '+x', C.GLASS);
    b.faceQuad(-5.56, 2.4, wz, 1.35, 4.2, '-x', C.GLASS);
  }

  // Massive square red-brick West tower (+z = +6.5 to +13.1, height 21.5 m)
  b.box(0, 0, 9.8, 6.8, 21.5, 6.8, C.BRICK, true, C.BRICK_D);
  for (const sx of [-1, 1]) {
    b.box(sx * 3.55, 0, 13.0, 0.9, 13.5, 0.9, C.BRICK_D, true);
    b.box(sx * 3.55, 0, 6.6, 0.9, 13.5, 0.9, C.BRICK_D, true);
  }
  b.box(0, 14.0, 9.8, 7.2, 0.45, 7.2, C.BRICK_D, false);
  b.box(0, 20.8, 9.8, 7.3, 0.65, 7.3, C.BRICK_D, false);
  // West portal porch
  b.box(0, 0, 13.6, 3.6, 4.6, 1.2, C.BRICK_D, true, C.ROOF_RED_D);
  b.faceQuad(0, 0.05, 14.25, 2.0, 3.3, '+z', C.WOOD_D);
  // Belfry louvers & blank clock recesses on 4 sides
  b.faceQuad(0, 15.6, 13.26, 1.6, 3.2, '+z', C.GLASS);
  b.faceQuad(0, 15.6, 6.34, 1.6, 3.2, '-z', C.GLASS);
  b.faceQuad(3.46, 15.6, 9.8, 1.6, 3.2, '+x', C.GLASS);
  b.faceQuad(-3.46, 15.6, 9.8, 1.6, 3.2, '-x', C.GLASS);
  b.faceQuad(0, 11.2, 13.26, 1.8, 1.8, '+z', C.PLASTER);
  b.faceQuad(3.46, 11.2, 9.8, 1.8, 1.8, '+x', C.PLASTER);
  b.faceQuad(-3.46, 11.2, 9.8, 1.8, 1.8, '-x', C.PLASTER);

  // Steep octagonal patinated-copper spire (y = 21.5 to 34.0)
  b.cylY(0, 21.5, 9.8, 3.6, 0.15, 12.5, 8, C.COPPER, false, false);
}

function buildChurchBrickFar(b) {
  b.box(0, 0, -2.0, 11.0, 8.2, 17.0, C.BRICK, true);
  b.gableRoof(0, 8.2, -2.0, 11.6, 6.0, 17.4, C.ROOF_RED, C.BRICK, 'z');
  b.box(0, 0, 9.8, 6.8, 21.5, 6.8, C.BRICK_D, true);
  b.cylY(0, 21.5, 9.8, 3.6, 0.15, 12.5, 4, C.COPPER, false, false);
}

// 6. Dike 12 m (grassed Elbe river dike, joins seamlessly along X = -6..+6 with open ends)
function buildDike12(b) {
  const x0 = -6.0, x1 = 6.0;
  b.quad([x0, 0, 9.0], [x1, 0, 9.0], [x1, 1.1, 6.8], [x0, 1.1, 6.8], C.STONE_D);
  b.quad([x0, 1.1, 6.8], [x1, 1.1, 6.8], [x1, 4.0, 2.0], [x0, 4.0, 2.0], C.GRASS);
  b.quad([x0, 4.0, 2.0], [x1, 4.0, 2.0], [x1, 4.0, 1.2], [x0, 4.0, 1.2], C.GRASS_L);
  b.quad([x0, 4.0, 1.2], [x1, 4.0, 1.2], [x1, 4.0, -1.2], [x0, 4.0, -1.2], C.TRACK);
  b.quad([x0, 4.0, -1.2], [x1, 4.0, -1.2], [x1, 4.0, -2.0], [x0, 4.0, -2.0], C.GRASS_L);
  b.quad([x1, 0, -8.5], [x0, 0, -8.5], [x0, 4.0, -2.0], [x1, 4.0, -2.0], C.GRASS_D);
  for (const px of [-4.5, -1.5, 1.5, 4.5]) {
    b.box(px, 4.0, 1.85, 0.14, 0.95, 0.14, C.WOOD_D, true);
  }
}

// 7. Sluice (Elbe dike drainage sluice / Siel with concrete wing walls, culvert, steel gate & hoist gantry)
function buildSluice(b) {
  b.box(-3.6, 0, 0, 2.6, 4.2, 11.0, C.CONC, true, C.CONC_L);
  b.box(3.6, 0, 0, 2.6, 4.2, 11.0, C.CONC, true, C.CONC_L);
  b.box(0, 3.6, 0, 9.8, 0.65, 6.4, C.CONC_D, false, C.TRACK);
  b.box(0, 0, 0, 4.8, 0.25, 12.0, C.CONC_D, true);
  b.box(0, 0.25, 0, 4.4, 3.3, 1.6, C.STEEL_D, true);
  b.box(0, 0.35, 3.0, 4.5, 2.8, 0.26, C.STEEL, true);
  b.cylY(-1.2, 3.15, 3.0, 0.08, 0.08, 3.5, 5, C.STEEL_L, true, false);
  b.cylY(1.2, 3.15, 3.0, 0.08, 0.08, 3.5, 5, C.STEEL_L, true, false);

  b.box(-2.4, 4.25, 3.0, 0.30, 2.4, 0.30, C.STEEL, true);
  b.box(2.4, 4.25, 3.0, 0.30, 2.4, 0.30, C.STEEL, true);
  b.box(0, 6.45, 3.0, 5.4, 0.36, 0.45, C.STEEL_D, false);
  b.box(0, 6.81, 3.0, 1.6, 0.55, 0.65, C.STEEL, true);

  b.box(0, 4.25, 3.0, 9.6, 0.72, 0.14, C.STEEL_D, true);
  b.box(0, 4.25, -3.0, 9.6, 0.72, 0.14, C.STEEL_D, true);
  b.box(-4.6, 0, 5.8, 1.2, 2.8, 2.2, C.CONC_D, true);
  b.box(4.6, 0, 5.8, 1.2, 2.8, 2.2, C.CONC_D, true);
}

// 8. River Groyne (Elbe Buhne — stone riprap spur extending +z ~18 m into current, timber marker post)
function buildRiverGroyne(b) {
  const z0 = -8.5, z1 = 9.5;
  b.quad([2.4, 0, z0], [1.6, 0, z1], [0.85, 1.05, z1 - 1.2], [1.3, 1.35, z0], C.STONE_D);
  b.quad([-1.6, 0, z1], [-2.4, 0, z0], [-1.3, 1.35, z0], [-0.85, 1.05, z1 - 1.2], C.STONE_D);
  b.quad([-1.3, 1.35, z0], [1.3, 1.35, z0], [0.85, 1.05, z1 - 1.2], [-0.85, 1.05, z1 - 1.2], C.STONE);
  b.quad([-1.6, 0, z1], [1.6, 0, z1], [0.85, 1.05, z1 - 1.2], [-0.85, 1.05, z1 - 1.2], C.STONE_L);
  b.quad([2.4, 0, z0], [-2.4, 0, z0], [-1.3, 1.35, z0], [1.3, 1.35, z0], C.STONE_D);
  b.box(-0.3, 1.1, -3.0, 1.2, 0.35, 1.4, C.STONE_L, true);
  b.box(0.25, 1.0, 3.2, 1.1, 0.32, 1.2, C.STONE_D, true);
  b.cylY(0, 0.9, 8.0, 0.14, 0.12, 2.4, 5, C.WOOD_D, true, false);
}

// 9. Ferry Ramp (concrete/cobble Elbe river ferry slipway sloping from bank at -z down to y = 0 at +z)
function buildFerryRamp(b) {
  const w = 5.0, z0 = -7.0, z1 = 7.0, h = 1.9;
  b.quad([-w, 0, z1], [w, 0, z1], [w, h, z0], [-w, h, z0], C.CONC);
  b.tri([w, 0, z1], [w, 0, z0], [w, h, z0], C.CONC_D);
  b.tri([-w, 0, z0], [-w, 0, z1], [-w, h, z0], C.CONC_D);
  b.quad([w, 0, z0], [-w, 0, z0], [-w, h, z0], [w, h, z0], C.STONE_D);

  b.rotBox(-4.85, h * 0.5 + 0.18, 0, 0.35, 0.35, 14.1, Math.atan2(h, 14.0), 0, 0, C.CONC_L);
  b.rotBox(4.85, h * 0.5 + 0.18, 0, 0.35, 0.35, 14.1, Math.atan2(h, 14.0), 0, 0, C.CONC_L);

  for (const sx of [-1, 1]) {
    b.cylY(sx * 4.7, h, -6.2, 0.22, 0.18, 0.75, 4, C.STEEL_D, true, false);
    b.cylY(sx * 4.7, h * 0.5, 0, 0.20, 0.16, 0.70, 4, C.STEEL_D, true, false);
  }
}

// 10. River Barge (Elbe inland motor freighter / Motorgüterschiff, ~54 m long x 8.2 m beam, waterline at y = 0)
function buildRiverBarge(b) {
  b.box(0, 0, 0.5, 8.0, 2.1, 41.0, C.HULL, true, C.STEEL_D);
  b.faceQuad(4.04, 0, 0.5, 41.0, 0.45, '+x', C.HULL_RED);
  b.faceQuad(-4.04, 0, 0.5, 41.0, 0.45, '-x', C.HULL_RED);

  // Tapered bow (z = +21.0 to +27.0) — outward-wound
  b.quad([2.2, 0, 26.8], [4.0, 0, 21.0], [4.0, 2.1, 21.0], [2.4, 2.45, 27.0], C.HULL);
  b.quad([-4.0, 0, 21.0], [-2.2, 0, 26.8], [-2.4, 2.45, 27.0], [-4.0, 2.1, 21.0], C.HULL);
  b.quad([-2.2, 0, 26.8], [2.2, 0, 26.8], [2.4, 2.45, 27.0], [-2.4, 2.45, 27.0], C.HULL);
  b.quad([-2.4, 2.45, 27.0], [2.4, 2.45, 27.0], [4.0, 2.1, 21.0], [-4.0, 2.1, 21.0], C.STEEL);

  // Tapered stern (z = -20.0 to -25.5) — outward-wound
  b.quad([-2.8, 0, -25.5], [-4.0, 0, -20.0], [-4.0, 2.1, -20.0], [-2.8, 2.25, -25.5], C.HULL);
  b.quad([4.0, 0, -20.0], [2.8, 0, -25.5], [2.8, 2.25, -25.5], [4.0, 2.1, -20.0], C.HULL);
  b.quad([2.8, 0, -25.5], [-2.8, 0, -25.5], [-2.8, 2.25, -25.5], [2.8, 2.25, -25.5], C.HULL);
  b.quad([-4.0, 2.1, -20.0], [4.0, 2.1, -20.0], [2.8, 2.25, -25.5], [-2.8, 2.25, -25.5], C.STEEL);

  b.box(-3.88, 2.1, 1.0, 0.22, 0.42, 39.0, C.CABIN_W, true);
  b.box(3.88, 2.1, 1.0, 0.22, 0.42, 39.0, C.CABIN_W, true);

  b.box(0, 2.1, 3.8, 6.4, 1.35, 31.6, C.HULL_RED, true, C.CARGO);
  b.gableRoof(0, 3.45, 3.8, 6.2, 0.72, 31.2, C.STEEL_L, C.STEEL_D, 'z');
  for (let i = -3; i <= 3; i++) {
    b.box(0, 3.48, 3.8 + i * 4.4, 6.3, 0.16, 0.25, C.STEEL_D, true);
  }

  b.box(0, 2.25, 22.8, 2.2, 1.05, 1.8, C.CABIN_W, true, C.STEEL);
  b.cylY(0, 3.30, 23.0, 0.10, 0.06, 4.2, 5, C.CABIN_W, true, false);
  b.box(-2.4, 2.2, 22.0, 0.35, 0.55, 0.35, C.STEEL_D, true);
  b.box(2.4, 2.2, 22.0, 0.35, 0.55, 0.35, C.STEEL_D, true);

  b.box(0, 2.1, -18.2, 6.4, 1.65, 9.2, C.CABIN_W, true, C.STEEL);
  for (const wz of [-20.8, -18.2, -15.6]) {
    b.faceQuad(3.24, 2.75, wz, 1.1, 0.65, '+x', C.GLASS);
    b.faceQuad(-3.24, 2.75, wz, 1.1, 0.65, '-x', C.GLASS);
  }
  b.box(0, 3.75, -16.4, 4.4, 1.90, 3.6, C.WOOD, true, C.CABIN_W);
  b.box(0, 5.65, -16.4, 4.7, 0.18, 3.9, C.CABIN_W, false);
  b.faceQuad(0, 4.45, -14.56, 3.8, 0.95, '+z', C.GLASS_L);
  b.faceQuad(0, 4.45, -18.24, 3.6, 0.95, '-z', C.GLASS);
  b.faceQuad(2.24, 4.45, -16.4, 2.9, 0.95, '+x', C.GLASS);
  b.faceQuad(-2.24, 4.45, -16.4, 2.9, 0.95, '-x', C.GLASS);

  b.cylY(-1.5, 3.75, -19.8, 0.24, 0.22, 2.2, 5, C.STEEL_D, true, false);
  b.cylY(1.5, 3.75, -19.8, 0.24, 0.22, 2.2, 5, C.STEEL_D, true, false);
  b.cylY(0, 5.83, -16.4, 0.09, 0.06, 3.2, 5, C.CABIN_W, true, false);
  b.box(0, 8.6, -16.4, 1.4, 0.16, 0.22, C.CABIN_W, true);
  b.box(0, 3.75, -21.6, 3.4, 0.78, 1.4, C.HULL_RED, true, C.CABIN_W);
}

// 11. Buoy (Elbe navigation channel buoy floating on y = 0)
function buildBuoy(b) {
  b.cylY(0, 0, 0, 0.85, 0.90, 0.65, 5, C.BUOY_R, true, false);
  b.cylY(0, 0.65, 0, 0.55, 0.28, 1.35, 5, C.BUOY_W, true, false);
  b.cylY(0, 2.00, 0, 0.28, 0.04, 0.65, 4, C.BUOY_R, false, false);
}

// 12. Juniper (Lüneburg Heath Wacholder — narrow uneven grey-green column, wider in the middle, several tips)
function buildJuniper(b) {
  const G1 = 0x526050, G2 = 0x455243, G3 = 0x62705d; // muted grey-green juniper foliage
  // Short crooked woody stem
  b.cylY(0, 0, 0, 0.11, 0.08, 0.55, 4, C.WOOD_D, false, false);
  // Narrow lower waist expanding up to a fuller middle bulge (spindle profile, NOT a Christmas tree cone!)
  b.cylY(0.00, 0.40, 0.00, 0.24, 0.56, 1.35, 5, G2, false, false);
  b.cylY(0.06, 1.55, -0.04, 0.56, 0.34, 1.35, 5, G1, false, false);
  // Several uneven narrow tips emerging at different heights and slight offsets
  b.cylY(0.04, 2.70, 0.02, 0.30, 0.03, 1.45, 4, G1, false, false);   // main central tip (~4.15 m)
  b.cylY(-0.22, 1.95, 0.14, 0.26, 0.03, 1.55, 4, G3, false, false);  // side spire (~3.50 m)
  b.cylY(0.24, 1.60, -0.18, 0.24, 0.03, 1.35, 4, G2, false, false);  // lower secondary tip (~2.95 m)
}

// 13. Heather Patch (many small, low purple-brown Calluna vulgaris cushions of different size on flat ground, no brown mound)
function buildHeatherPatch(b) {
  // Low irregular 4-sided cushion helper (4 tris per cushion, resting directly on y = 0)
  const cushion = (cx, cz, rx, rz, h, hex) => {
    const p0 = [cx - rx, 0, cz], p1 = [cx, 0, cz + rz], p2 = [cx + rx, 0, cz], p3 = [cx, 0, cz - rz];
    const top = [cx + rx * 0.1, h, cz - rz * 0.08];
    b.tri(p0, p1, top, hex);
    b.tri(p1, p2, top, hex);
    b.tri(p2, p3, top, hex);
    b.tri(p3, p0, top, hex);
  };
  // 9 small low purple-brown cushions of varied sizes scattered on flat ground (36 tris <= 40 limit)
  cushion(-1.35,  0.65, 0.62, 0.50, 0.24, C.HEATH_P);
  cushion(-0.42,  1.05, 0.48, 0.42, 0.19, C.HEATH_D);
  cushion( 0.72,  0.85, 0.68, 0.54, 0.26, C.HEATH_P);
  cushion( 1.55,  0.10, 0.50, 0.44, 0.20, C.HEATH_B);
  cushion( 0.10,  0.05, 0.76, 0.60, 0.28, C.HEATH_D);
  cushion(-1.05, -0.45, 0.58, 0.48, 0.22, C.HEATH_B);
  cushion(-0.12, -1.05, 0.64, 0.50, 0.24, C.HEATH_P);
  cushion( 0.98, -0.82, 0.52, 0.44, 0.21, C.HEATH_D);
  cushion(-1.72,  0.02, 0.40, 0.36, 0.16, C.HEATH_P);
}

// 14. Beehive Shelter (Lüneburg Heath Bienenzaun — timber shelter with woven straw skep hives)
function buildBeehiveShelter(b) {
  b.box(0, 0, -0.92, 6.0, 1.80, 0.16, C.TIMBER, true);
  b.box(-2.92, 0, 0, 0.16, 1.82, 1.95, C.TIMBER, true);
  b.box(2.92, 0, 0, 0.16, 1.82, 1.95, C.TIMBER, true);
  b.rotBox(0, 2.15, 0.05, 6.5, 0.26, 2.55, -0.22, 0, 0, C.THATCH, C.THATCH_L);
  b.box(0, 0.48, -0.15, 5.6, 0.12, 0.72, C.WOOD, false);
  // 3 traditional Lüneburger Stülper woven straw skep beehives
  for (const hx of [-1.6, 0, 1.6]) {
    b.cylY(hx, 0.60, -0.15, 0.38, 0.24, 0.68, 4, C.STRAW, true, false);
  }
}

// 15. Pylon (German 110 kV / 220 kV Donau high-voltage steel lattice mast, ~34 m tall)
function buildPylon(b) {
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  // 4 tapered main corner legs (ground y=0 to neck y=26, then peak y=34)
  for (const s of corners) {
    b.strut([s[0] * 3.2, 0, s[1] * 3.2], [s[0] * 0.8, 26.0, s[1] * 0.8], 0.18, C.PYLON);
    b.strut([s[0] * 0.8, 26.0, s[1] * 0.8], [0, 34.0, 0], 0.12, C.PYLON_D);
  }
  // Mid-height horizontal tie collar (y = 13.0)
  for (let i = 0; i < 4; i++) {
    const a = corners[i], c = corners[(i + 1) % 4];
    b.strut([a[0] * 2.0, 13.0, a[1] * 2.0], [c[0] * 2.0, 13.0, c[1] * 2.0], 0.10, C.PYLON_D);
  }
  // Lower wide Donau cross-arm (y = 21.5, span 15.6 m) + 2 diagonal braces
  b.box(0, 21.2, 0, 15.6, 0.45, 0.55, C.PYLON, false);
  b.strut([-1.2, 23.2, 0], [-7.5, 21.4, 0], 0.10, C.PYLON_D);
  b.strut([1.2, 23.2, 0], [7.5, 21.4, 0], 0.10, C.PYLON_D);
  // Upper narrower Donau cross-arm (y = 27.2, span 10.4 m)
  b.box(0, 27.0, 0, 10.4, 0.40, 0.45, C.PYLON, false);
  // 4 hanging ceramic insulator strings (2 outer lower, 2 upper)
  for (const ix of [-7.4, 7.4]) {
    b.cylY(ix, 19.6, 0, 0.14, 0.14, 1.6, 3, C.CONC_L, false, false);
  }
  for (const ix of [-4.9, 4.9]) {
    b.cylY(ix, 25.5, 0, 0.14, 0.14, 1.5, 3, C.CONC_L, false, false);
  }
}

function buildPylonFar(b) {
  b.cylY(0, 0, 0, 2.8, 0.15, 34.0, 4, C.PYLON, false, false);
  b.box(0, 21.2, 0, 15.6, 0.55, 0.55, C.PYLON_D, true);
  b.box(0, 27.0, 0, 10.4, 0.48, 0.48, C.PYLON_D, true);
}

/* ============================================================================
   PART 5: RIVER CROSSING GEAR AND WRECKS
   ============================================================================ */

// 1. M2 Amphibious Rig (driving on wheels, ~11.3 m long x 3.0 m wide x 3.55 m high, BAOR 1985)
// UNSURE: exact folded float hinge & stowed ramp bay dimensions (approximated from British Royal Engineers M2 Alligator photos)
function buildM2RigDrive(b) {
  // 4 massive off-road amphibious wheels (r = 0.82 m, wide balloon tires)
  for (const wz of [-3.3, 3.1]) {
    b.cylX(-1.26, 0.82, wz, 0.82, 0.52, 10, C.TIRE, true);
    b.cylX(1.26, 0.82, wz, 0.82, 0.52, 10, C.TIRE, true);
    // Wheel hubs
    b.cylX(-1.53, 0.82, wz, 0.32, 0.08, 6, C.UK_GRN_D, true);
    b.cylX(1.53, 0.82, wz, 0.32, 0.08, 6, C.UK_GRN_D, true);
  }
  // Boat-shaped central amphibious hull (y = 0.72 to 2.15)
  b.box(0, 0.72, -0.1, 2.35, 1.42, 8.8, C.UK_GRN, false, C.DECK_GRY);
  // Sloped bow (+z = +4.3 to +5.7) — outward-wound
  b.quad([-1.18, 1.30, 5.7], [1.18, 1.30, 5.7], [1.18, 2.14, 4.3], [-1.18, 2.14, 4.3], C.UK_GRN);
  b.quad([-1.18, 0.72, 4.3], [1.18, 0.72, 4.3], [1.18, 1.30, 5.7], [-1.18, 1.30, 5.7], C.UK_GRN_D);
  b.tri([1.18, 0.72, 4.3], [1.18, 1.30, 5.7], [1.18, 2.14, 4.3], C.UK_GRN_D);
  b.tri([-1.18, 1.30, 5.7], [-1.18, 0.72, 4.3], [-1.18, 2.14, 4.3], C.UK_GRN_D);
  // Sloped stern (-z = -4.5 to -5.5)
  b.box(0, 0.95, -4.95, 2.30, 1.15, 1.0, C.UK_GRN_D, false);

  // Forward crew cab (+z = +2.6 to +4.4, y = 2.14 to 3.32) with angled windshield
  b.box(0, 2.14, 3.45, 2.30, 1.12, 1.85, C.UK_GRN, true, C.UK_BLK);
  b.faceQuad(0, 2.48, 4.40, 1.95, 0.58, '+z', C.GLASS_L);
  b.faceQuad(1.18, 2.48, 3.45, 1.25, 0.55, '+x', C.GLASS);
  b.faceQuad(-1.18, 2.48, 3.45, 1.25, 0.55, '-x', C.GLASS);
  b.box(-0.85, 1.85, 4.8, 0.25, 0.22, 0.20, C.STEEL_L, true); // headlight
  b.box(0.85, 1.85, 4.8, 0.25, 0.22, 0.20, C.STEEL_L, true);

  // Two large folded aluminum buoyancy floats stowed upright along hull sides (+/-x)
  for (const sx of [-1, 1]) {
    b.box(sx * 1.34, 1.75, -0.8, 0.42, 1.45, 7.6, C.UK_BLK, false, C.UK_GRN_D);
    // Hydraulic hinge arms
    for (const hz of [-3.4, -0.8, 1.8]) {
      b.box(sx * 1.12, 2.05, hz, 0.35, 0.30, 0.32, C.STEEL_D, true);
    }
  }
  // Stowed aluminum roadway deck bays stacked flat along top deck (z = -4.6 to +2.3)
  b.box(0, 2.14, -1.1, 2.20, 0.52, 6.8, C.DECK_GRY, true, C.STEEL_L);
  b.box(0, 2.66, -1.2, 2.05, 0.48, 6.2, C.UK_GRN_D, true, C.DECK_GRY);
  // Twin vertical exhaust stacks & rear propulsor shrouds
  b.cylY(-0.92, 2.14, 2.25, 0.09, 0.09, 1.35, 5, C.STEEL_D, true, false);
  b.cylY(0.92, 2.14, 2.25, 0.09, 0.09, 1.35, 5, C.STEEL_D, true, false);
  b.cylY(-0.65, 0.65, -5.35, 0.34, 0.34, 0.55, 6, C.STEEL_D, true, true);
  b.cylY(0.65, 0.65, -5.35, 0.34, 0.34, 0.55, 6, C.STEEL_D, true, true);
}

// 2. M2 Amphibious Rig (unfolded on the water at y = 0 as a floating bridge/ferry section)
function buildM2RigFloat(b) {
  // Central hull floating in water (wheels retracted, freeboard y = 0 to 1.25)
  b.box(0, 0, -0.1, 2.40, 1.25, 9.0, C.UK_GRN, true, C.DECK_GRY);
  // Sloped bow (+z = +4.4 to +5.8) — outward-wound
  b.quad([-1.20, 0.15, 5.8], [1.20, 0.15, 5.8], [1.20, 1.25, 4.4], [-1.20, 1.25, 4.4], C.UK_GRN);
  b.tri([1.20, 0, 4.4], [1.20, 0.15, 5.8], [1.20, 1.25, 4.4], C.UK_GRN_D);
  b.tri([-1.20, 0.15, 5.8], [-1.20, 0, 4.4], [-1.20, 1.25, 4.4], C.UK_GRN_D);
  b.box(0, 0, -5.0, 2.30, 1.10, 1.1, C.UK_GRN_D, true);

  // Forward crew cab sitting on foredeck (+z)
  b.box(0, 1.25, 3.45, 2.30, 1.10, 1.85, C.UK_GRN, true, C.UK_BLK);
  b.faceQuad(0, 1.58, 4.40, 1.95, 0.58, '+z', C.GLASS_L);
  b.faceQuad(1.18, 1.58, 3.45, 1.25, 0.55, '+x', C.GLASS);
  b.faceQuad(-1.18, 1.58, 3.45, 1.25, 0.55, '-x', C.GLASS);

  // Both side buoyancy floats UNFOLDED horizontally on the water (+/-x = +/-2.6 m, total beam ~6.8 m)
  for (const sx of [-1, 1]) {
    b.box(sx * 2.55, 0, -0.5, 1.65, 1.05, 8.2, C.UK_BLK, true, C.UK_GRN);
    // Pointed bow & stern float noses (+z and -z)
    b.box(sx * 2.55, 0.12, 4.05, 1.25, 0.90, 0.95, C.UK_GRN_D, true);
    b.box(sx * 2.55, 0.12, -5.05, 1.25, 0.90, 0.95, C.UK_GRN_D, true);
    // Hydraulic linkage arms connecting hull to floats
    for (const hz of [-3.4, -0.5, 2.4]) {
      b.box(sx * 1.48, 0.85, hz, 0.65, 0.24, 0.35, C.STEEL, false);
    }
  }

  // Deployed wide aluminum tank roadway deck spanning across X (width 8.8 m along X, 4.4 m along Z)
  b.box(0, 1.25, -0.6, 8.8, 0.36, 4.4, C.DECK_GRY, false, C.STEEL_L);
  // Twin wheel-guide curb beams along front & rear of roadway deck
  b.box(0, 1.61, 1.48, 8.8, 0.24, 0.24, C.UK_GRN_D, true);
  b.box(0, 1.61, -2.68, 8.8, 0.24, 0.24, C.UK_GRN_D, true);
  // Hinged tapered approach/coupling ramp flaps at +/-x ends
  b.rotBox(-5.15, 1.25, -0.6, 1.6, 0.22, 4.2, 0, 0, 0.18, C.STEEL_L);
  b.rotBox(5.15, 1.25, -0.6, 1.6, 0.22, 4.2, 0, 0, -0.18, C.STEEL_L);
  // Roadway treadway reinforcement ribs & coupling locking pins
  for (const rx of [-3.2, -1.6, 0, 1.6, 3.2]) {
    b.box(rx, 1.61, -0.6, 0.22, 0.08, 4.0, C.STEEL_D, true);
  }
  for (const sx of [-1, 1]) {
    b.cylY(sx * 4.2, 1.61, 1.48, 0.14, 0.14, 0.45, 5, C.STEEL_D, true, false);
    b.cylY(sx * 4.2, 1.61, -2.68, 0.14, 0.14, 0.45, 5, C.STEEL_D, true, false);
  }
  // Rear twin propulsor pods & exhaust stacks
  b.cylY(-0.92, 1.25, 2.25, 0.09, 0.09, 1.35, 5, C.STEEL_D, true, false);
  b.cylY(0.92, 1.25, 2.25, 0.09, 0.09, 1.35, 5, C.STEEL_D, true, false);
  b.cylY(-0.65, 0.05, -5.45, 0.34, 0.34, 0.65, 6, C.STEEL_D, true, false);
  b.cylY(0.65, 0.05, -5.45, 0.34, 0.34, 0.65, 6, C.STEEL_D, true, false);
}

// 3. Bridge Layer NATO (1985 British Chieftain AVLB carrying folded No. 8 scissor tank bridge)
function buildBridgeLayerNato(b) {
  for (const sx of [-1, 1]) {
    b.box(sx * 1.42, 0.0, 0, 0.64, 0.92, 7.1, C.TIRE, true, C.STEEL_D);
    for (let i = 0; i < 6; i++) {
      b.cylX(sx * 1.48, 0.42, -2.5 + i * 1.0, 0.36, 0.56, 6, C.UK_GRN_D, true);
    }
    b.box(sx * 1.74, 0.55, 0, 0.14, 0.72, 7.2, C.UK_BLK, true);
  }
  b.box(0, 0.45, -0.1, 2.35, 1.05, 7.2, C.UK_GRN, false, C.UK_GRN_D);
  b.rotBox(0, 1.10, 3.65, 2.35, 0.48, 1.35, 0.52, 0, 0, C.UK_GRN);
  b.cylY(-0.55, 1.50, 2.1, 0.42, 0.38, 0.35, 6, C.UK_GRN_D, true, false);
  b.box(0, 0.55, 4.35, 2.4, 0.95, 0.45, C.STEEL_D, false);
  b.rotBox(-0.95, 1.85, 3.5, 0.24, 1.45, 0.28, -0.35, 0, 0, C.UK_BLK);
  b.rotBox(0.95, 1.85, 3.5, 0.24, 1.45, 0.28, -0.35, 0, 0, C.UK_BLK);

  for (const sx of [-1, 1]) {
    const tx = sx * 1.35;
    b.box(tx, 1.95, 0.2, 1.25, 0.78, 12.2, C.UK_GRN, false, C.DECK_GRY);
    b.box(tx, 2.85, 0.2, 1.25, 0.78, 12.2, C.UK_GRN_D, false, C.DECK_GRY);
    b.cylX(tx, 2.80, 6.3, 0.36, 1.30, 6, C.STEEL_D, true);
  }
  for (const bz of [-5.2, -1.6, 2.0, 5.6]) {
    b.box(0, 2.15, bz, 1.6, 0.24, 0.28, C.STEEL, false);
    b.box(0, 3.15, bz, 1.6, 0.24, 0.28, C.STEEL, false);
  }
}

// 4. Bridge Laid 24 m (Chieftain AVLB No. 8 Tank Bridge laid across a 24 m gap, z = -12..+12, ends on y = 0)
function buildBridgeLaid24(b) {
  for (const sx of [-1, 1]) {
    const tx = sx * 1.35;
    b.box(tx, 0.35, 0, 1.35, 0.90, 18.0, C.UK_GRN_D, false, C.DECK_GRY);
    b.box(tx + sx * 0.62, 1.25, 0, 0.14, 0.26, 18.0, C.UK_BLK, true);
    // Tapered approach ramps touching y >= 0 at z = +/-12
    b.rotBox(tx, 0.68, 10.45, 1.35, 0.26, 3.25, 0.34, 0, 0, C.UK_GRN, C.DECK_GRY);
    b.rotBox(tx, 0.68, -10.45, 1.35, 0.26, 3.25, -0.34, 0, 0, C.UK_GRN, C.DECK_GRY);
  }
  for (const bz of [-8.0, -4.0, 0, 4.0, 8.0]) {
    b.box(0, 0.55, bz, 1.5, 0.28, 0.32, C.STEEL_D, false);
  }
}

// 5. PMP Section 12 m (Soviet folding ribbon pontoon bridge section floating at y = 0, joins seamlessly along X = -6..+6)
function buildPmpSection12(b) {
  b.box(0, 0, 0, 12.0, 0.92, 6.4, C.SU_GRN, true, C.DECK_GRY, true);
  b.box(0, 0.92, -1.65, 12.0, 0.10, 1.85, C.STEEL_D, true, C.STEEL, true);
  b.box(0, 0.92, 1.65, 12.0, 0.10, 1.85, C.STEEL_D, true, C.STEEL, true);
  b.quad([-6.0, 0, 4.1], [6.0, 0, 4.1], [6.0, 0.72, 3.2], [-6.0, 0.72, 3.2], C.SU_GRN_D);
  b.quad([-6.0, 0.72, 3.2], [6.0, 0.72, 3.2], [6.0, 0.92, 3.2], [-6.0, 0.92, 3.2], C.SU_GRN);
  b.quad([6.0, 0, -4.1], [-6.0, 0, -4.1], [-6.0, 0.72, -3.2], [6.0, 0.72, -3.2], C.SU_GRN_D);
  b.box(0, 0.92, 3.05, 12.0, 0.24, 0.22, C.SU_GRN_D, true, C.SU_GRN, true);
  b.box(0, 0.92, -3.05, 12.0, 0.24, 0.22, C.SU_GRN_D, true, C.SU_GRN, true);
  for (const lx of [-4.0, 0, 4.0]) {
    b.box(lx, 0.92, 3.35, 0.45, 0.30, 0.32, C.STEEL_D, true);
    b.box(lx, 0.92, -3.35, 0.45, 0.30, 0.32, C.STEEL_D, true);
  }
}

// 6. PMP Truck (Soviet KrAZ-255B 6x6 carrying one folded PMP pontoon section, ~9.5 m long x 2.75 m wide)
function buildPmpTruck(b) {
  for (const wz of [-3.2, -1.75, 2.75]) {
    b.cylX(-1.12, 0.62, wz, 0.62, 0.44, 8, C.TIRE, true);
    b.cylX(1.12, 0.62, wz, 0.62, 0.44, 8, C.TIRE, true);
    b.cylX(-1.35, 0.62, wz, 0.25, 0.06, 5, C.SU_GRN_D, true);
    b.cylX(1.35, 0.62, wz, 0.25, 0.06, 5, C.SU_GRN_D, true);
  }
  b.box(0, 0.85, -0.2, 1.35, 0.35, 8.6, C.STEEL_D, false);
  b.box(0, 0.82, 4.45, 2.65, 0.34, 0.32, C.STEEL_D, true);
  b.box(0, 1.20, 3.15, 1.55, 1.05, 2.35, C.SU_GRN, true);
  b.box(-1.05, 1.28, 3.05, 0.58, 0.16, 1.75, C.SU_GRN_D, false);
  b.box(1.05, 1.28, 3.05, 0.58, 0.16, 1.75, C.SU_GRN_D, false);
  b.box(-0.98, 1.44, 3.95, 0.24, 0.22, 0.22, C.STEEL_L, true); // headlight L
  b.box(0.98, 1.44, 3.95, 0.24, 0.22, 0.22, C.STEEL_L, true);  // headlight R
  b.faceQuad(0, 1.32, 4.35, 1.25, 0.72, '+z', C.STEEL_D);
  b.box(0, 1.20, 1.35, 2.42, 1.55, 1.45, C.SU_GRN, true, C.SU_GRN_D);
  b.faceQuad(-0.55, 2.02, 2.10, 0.92, 0.52, '+z', C.GLASS_L);
  b.faceQuad(0.55, 2.02, 2.10, 0.92, 0.52, '+z', C.GLASS_L);
  b.faceQuad(1.24, 2.02, 1.35, 0.95, 0.52, '+x', C.GLASS);
  b.faceQuad(-1.24, 2.02, 1.35, 0.95, 0.52, '-x', C.GLASS);
  // Side fuel tanks under cab
  b.box(-0.95, 0.80, 0.45, 0.48, 0.48, 1.25, C.SU_GRN_D, true);
  b.box(0.95, 0.80, 0.45, 0.48, 0.48, 1.25, C.SU_GRN_D, true);

  b.box(0, 1.20, -1.9, 2.35, 0.28, 5.2, C.STEEL_D, false);
  b.box(0, 1.48, -2.05, 2.95, 1.95, 6.2, C.SU_GRN, true, C.DECK_GRY);
  b.rotBox(-0.78, 3.55, -2.05, 1.32, 0.65, 6.1, 0, 0, 0.34, C.SU_GRN_D);
  b.rotBox(0.78, 3.55, -2.05, 1.32, 0.65, 6.1, 0, 0, -0.34, C.SU_GRN_D);
  b.box(0, 1.45, 0.35, 1.15, 1.15, 0.42, C.TIRE, true);
}

// 7. GSP Ferry (Soviet GSP-55 tracked heavy amphibious tank ferry, OPEN on the water at y = 0)
function buildGspFerry(b) {
  for (const sx of [-1, 1]) {
    const hx = sx * 2.6;
    b.box(hx, 0, 0, 2.55, 1.35, 10.2, C.SU_GRN, true, C.DECK_GRY);
    b.box(hx, 0.08, 5.55, 2.15, 1.20, 1.0, C.SU_GRN_D, true);
    b.box(sx * 4.75, 0, -0.2, 1.95, 1.05, 9.6, C.SU_GRN_D, true, C.SU_GRN);
    // Pontoon bow/stern wedge noses
    b.box(sx * 4.75, 0.12, 4.95, 1.45, 0.88, 0.85, C.SU_GRN, true);
    b.box(sx * 4.75, 0.12, -5.35, 1.45, 0.88, 0.85, C.SU_GRN, true);
    // Armored driver's cab & exhaust pipe
    b.box(sx * 3.15, 1.35, 3.2, 1.15, 0.92, 1.85, C.SU_GRN, true, C.SU_GRN_D);
    b.faceQuad(sx * 3.15, 1.65, 4.15, 0.92, 0.42, '+z', C.GLASS_L);
    b.cylY(sx * 3.55, 1.35, 1.2, 0.10, 0.10, 1.15, 5, C.STEEL_D, true, false);
    // Exposed upper track run & road wheel tops along outer hull
    b.box(sx * 3.85, 0.72, 0, 0.35, 0.48, 8.2, C.TIRE, true);
    for (let i = 0; i < 5; i++) {
      b.box(sx * 3.88, 0.20, -3.2 + i * 1.6, 0.38, 0.50, 0.65, C.SU_GRN_D, true);
    }
    b.rotBox(sx * 1.15, 1.38, 5.85, 1.55, 0.22, 1.8, 0.28, 0, 0, C.STEEL_L);
    b.rotBox(sx * 1.15, 1.38, -5.85, 1.55, 0.22, 1.8, -0.28, 0, 0, C.STEEL_L);
  }
  b.box(0, 1.15, 0, 4.6, 0.38, 10.2, C.DECK_GRY, false, C.STEEL_L);
  b.box(0, 1.53, 0, 0.22, 0.14, 10.0, C.STEEL_D, true);
  b.box(-2.15, 1.53, 0, 0.22, 0.22, 9.8, C.SU_GRN_D, true);
  b.box(2.15, 1.53, 0, 0.22, 0.22, 9.8, C.SU_GRN_D, true);
}

// 8. Assault Boat (Cold War engineer assault boat floating at y = 0, ~5.5 m long x 1.8 m beam, outboard motor)
function buildAssaultBoat(b) {
  b.box(0, 0, -0.35, 1.68, 0.24, 3.85, C.SU_GRN_D, true, C.SU_GRN_D);
  b.box(-0.82, 0.20, -0.35, 0.14, 0.56, 3.85, C.SU_GRN, true);
  b.box(0.82, 0.20, -0.35, 0.14, 0.56, 3.85, C.SU_GRN, true);
  b.box(0, 0.20, -2.22, 1.76, 0.58, 0.14, C.SU_GRN_D, true);
  b.box(0, 0.20, 1.52, 1.76, 0.56, 0.14, C.SU_GRN_D, true); // forward cockpit bulkhead sealing tapered bow

  b.quad([0.28, 0.08, 2.85], [0.89, 0, 1.55], [0.89, 0.74, 1.55], [0.32, 0.88, 2.85], C.SU_GRN);
  b.quad([-0.89, 0, 1.55], [-0.28, 0.08, 2.85], [-0.32, 0.88, 2.85], [-0.89, 0.74, 1.55], C.SU_GRN);
  b.quad([-0.28, 0.08, 2.85], [0.28, 0.08, 2.85], [0.32, 0.88, 2.85], [-0.32, 0.88, 2.85], C.SU_GRN_D);
  b.quad([-0.32, 0.88, 2.85], [0.32, 0.88, 2.85], [0.89, 0.74, 1.55], [-0.89, 0.74, 1.55], C.SU_GRN_D);

  for (const bz of [-1.2, -0.1, 0.95]) {
    b.box(0, 0.44, bz, 1.52, 0.10, 0.34, C.WOOD, false);
  }
  b.box(0, 0.62, -2.42, 0.38, 0.42, 0.46, C.STEEL_D, false);
  b.box(0, 0.05, -2.45, 0.16, 0.58, 0.18, C.STEEL, true);
}

// 9. Burnt-out Wrecks (in the style of neon/wrecks.js: soot/charcoal, ash, rust, remaining 1985 paint patches, + _far <= 40)

// 9a. Wreck Chieftain (FV4201 Chieftain MBT, ~7.5 m hull, cast sloped turret blown askew, drooping 120 mm gun)
function buildWreckChieftain(b) {
  for (const sx of [-1, 1]) {
    b.box(sx * 1.40, 0, -0.05, 0.64, 0.82, 7.1, C.BLACK, true, C.SOOT);
    for (let i = 0; i < 6; i++) {
      b.cylX(sx * 1.45, 0.38, -2.45 + i * 0.98, 0.34, 0.52, 5, i % 2 ? C.RUST_D : C.CHAR, true);
    }
  }
  b.box(1.74, 0.52, -0.4, 0.12, 0.65, 5.2, C.UK_GRN_D, true);
  b.rotBox(-1.82, 0.38, 1.2, 0.12, 0.52, 2.2, 0.05, 0.15, 0.75, C.RUST);

  b.box(0, 0.42, -0.1, 2.30, 0.98, 7.2, C.SOOT, false, C.CHAR);
  b.rotBox(0, 1.02, 3.65, 2.28, 0.42, 1.35, 0.55, 0, 0, C.RUST_D);
  b.box(0, 1.40, -2.3, 2.10, 0.14, 2.2, C.RUST, true);
  b.box(0.6, 1.40, 1.6, 0.9, 0.10, 1.4, C.UK_GRN, true);

  b.cylY(0, 1.38, 0.35, 1.05, 1.05, 0.12, 8, C.HOLE, true, false);
  b.rotBox(0.32, 1.92, 0.20, 2.35, 0.88, 3.45, 0.12, 0.42, -0.16, C.CHAR, C.ASH_D);
  b.rotBox(0.15, 2.02, -1.55, 1.85, 0.68, 1.15, 0.12, 0.42, -0.16, C.RUST);
  b.rotBox(-0.15, 2.55, 0.25, 0.65, 0.10, 0.65, -0.8, 0.3, 0.2, C.SOOT);
  b.rotBox(1.55, 1.42, 2.65, 0.18, 0.18, 5.2, 0.28, 0.42, 0, C.STEEL_D);
  b.rotBox(1.15, 1.68, 1.85, 0.28, 0.28, 1.1, 0.28, 0.42, 0, C.ASH_D);
}

function buildWreckChieftainFar(b) {
  b.box(0, 0, 0, 3.4, 1.35, 7.2, C.SOOT, true, C.RUST_D);
  b.rotBox(0.28, 1.85, 0.2, 2.3, 0.85, 3.4, 0.12, 0.42, -0.16, C.CHAR, C.ASH_D);
  b.rotBox(1.5, 1.40, 2.6, 0.22, 0.22, 4.8, 0.28, 0.42, 0, C.STEEL_D);
}

// 9b. Wreck Challenger (FV4030/4 Challenger 1 MBT, ~8.3 m hull, angular Chobham turret with big bustle)
function buildWreckChallenger(b) {
  for (const sx of [-1, 1]) {
    b.box(sx * 1.44, 0, 0, 0.66, 0.86, 7.8, C.BLACK, true, C.SOOT);
    for (let i = 0; i < 6; i++) {
      b.cylX(sx * 1.48, 0.40, -2.75 + i * 1.10, 0.36, 0.54, 5, i % 2 ? C.CHAR : C.RUST_D, true);
    }
  }
  b.box(-1.78, 0.52, -0.3, 0.16, 0.72, 6.2, C.UK_GRN_D, true);
  b.box(1.78, 0.52, 1.8, 0.16, 0.70, 2.4, C.RUST_D, true);

  b.box(0, 0.45, 0, 2.35, 1.02, 7.8, C.SOOT, false, C.CHAR);
  b.rotBox(0, 1.05, 4.0, 2.35, 0.44, 1.45, 0.50, 0, 0, C.CHAR);
  b.box(0, 1.47, -2.6, 2.20, 0.18, 2.3, C.RUST, true);
  b.box(-0.55, 1.47, 2.0, 0.95, 0.10, 1.5, C.UK_GRN, true);

  b.cylY(0, 1.44, 0.4, 1.08, 1.08, 0.12, 8, C.HOLE, true, false);
  b.rotBox(-0.22, 1.98, 0.35, 2.75, 0.95, 3.85, -0.08, -0.52, 0.12, C.ASH_D, C.SOOT);
  b.rotBox(-0.95, 2.05, -1.35, 2.35, 0.78, 1.55, -0.08, -0.52, 0.12, C.RUST_D);
  b.rotBox(-1.65, 1.52, 2.75, 0.20, 0.20, 5.4, 0.22, -0.52, 0, C.STEEL_D);
  b.rotBox(-1.20, 1.75, 1.95, 0.30, 0.30, 1.05, 0.22, -0.52, 0, C.ASH);
}

function buildWreckChallengerFar(b) {
  b.box(0, 0, 0, 3.5, 1.42, 7.9, C.SOOT, true, C.CHAR);
  b.rotBox(-0.22, 1.95, 0.30, 2.75, 0.92, 4.4, -0.08, -0.52, 0.12, C.ASH_D, C.RUST_D);
  b.rotBox(-1.60, 1.50, 2.70, 0.22, 0.22, 5.0, 0.22, -0.52, 0, C.STEEL_D);
}

// 9c. Wreck FV432 (British tracked APC, ~5.25 m boxy hull, blown-open roof & rear door, blackened interior)
function buildWreckFv432(b) {
  for (const sx of [-1, 1]) {
    b.box(sx * 1.12, 0, 0, 0.44, 0.72, 4.9, C.BLACK, true, C.SOOT);
    for (let i = 0; i < 5; i++) {
      b.cylX(sx * 1.16, 0.34, -1.75 + i * 0.88, 0.30, 0.38, 4, i % 2 ? C.RUST_D : C.CHAR, true);
    }
  }
  b.box(0, 0.42, 0, 2.45, 1.48, 5.15, C.SOOT, false, C.CHAR);
  b.rotBox(0, 1.12, 2.55, 2.40, 0.85, 0.55, -0.55, 0, 0, C.RUST_D);
  b.faceQuad(-1.25, 0.85, -0.5, 2.2, 0.85, '-x', C.UK_GRN_D);
  b.box(0, 1.86, -0.55, 1.65, 0.12, 2.4, C.HOLE, true);
  b.rotBox(-0.98, 2.22, -0.55, 0.75, 0.10, 2.2, 0, 0, 1.15, C.RUST);
  b.rotBox(0.92, 2.18, -0.55, 0.75, 0.10, 2.2, 0, 0, -0.95, C.ASH_D);
  b.rotBox(0.55, 1.05, -2.75, 1.15, 1.25, 0.12, 0, 0.75, 0, C.CHAR);
  b.cylY(0.45, 1.90, 1.15, 0.38, 0.35, 0.30, 5, C.RUST_D, true, false);
}

function buildWreckFv432Far(b) {
  b.box(0, 0, 0, 2.65, 1.88, 5.2, C.SOOT, true, C.RUST_D);
  b.box(0, 1.86, -0.55, 1.65, 0.12, 2.4, C.HOLE, true);
}

// 9d. Wreck Scimitar (FV107 CVR(T) tracked recon vehicle, ~4.9 m compact sloped aluminum hull, 30 mm RARDEN)
function buildWreckScimitar(b) {
  for (const sx of [-1, 1]) {
    b.box(sx * 0.92, 0, 0, 0.38, 0.62, 4.4, C.BLACK, true, C.SOOT);
    for (let i = 0; i < 5; i++) {
      b.cylX(sx * 0.96, 0.28, -1.55 + i * 0.78, 0.26, 0.34, 4, i % 2 ? C.ASH_D : C.CHAR, true);
    }
  }
  b.box(0, 0.38, -0.15, 1.95, 0.88, 4.5, C.ASH_D, false, C.SOOT);
  b.rotBox(0, 0.82, 2.15, 1.92, 0.36, 1.15, 0.45, 0, 0, C.ASH);
  b.box(-0.5, 1.26, -1.2, 0.85, 0.10, 1.4, C.UK_GRN_D, true);

  b.cylY(0, 1.24, -0.25, 0.68, 0.68, 0.10, 6, C.HOLE, true, false);
  b.rotBox(0.14, 1.60, -0.35, 1.48, 0.68, 1.85, 0.08, 0.38, -0.14, C.CHAR, C.ASH);
  b.rotBox(0.75, 1.50, 1.25, 0.10, 0.10, 2.35, 0.18, 0.38, 0, C.STEEL_D);
  b.rotBox(0.18, 2.02, -0.55, 0.45, 0.08, 0.45, -0.7, 0.3, 0.1, C.RUST);
}

function buildWreckScimitarFar(b) {
  b.box(0, 0, 0, 2.18, 1.25, 4.8, C.ASH_D, true, C.SOOT);
  b.rotBox(0.14, 1.58, -0.30, 1.48, 0.65, 1.85, 0.08, 0.38, -0.14, C.CHAR, C.ASH);
  b.rotBox(0.72, 1.48, 1.20, 0.12, 0.12, 2.2, 0.18, 0.38, 0, C.STEEL_D);
}

// 9e. Wreck PMP Section (burnt/blasted Soviet PMP pontoon section half-sunk & buckled at waterline y = 0)
function buildWreckPmpSection(b) {
  b.rotBox(-2.6, 0.52, 0, 5.4, 0.72, 6.0, 0.04, 0.04, -0.05, C.SOOT, C.RUST_D);
  b.rotBox(2.8, 0.44, 0.4, 5.2, 0.58, 5.8, -0.04, -0.08, 0.05, C.CHAR, C.ASH_D);
  b.box(0, 0.68, 0.1, 2.2, 0.18, 2.8, C.HOLE, true);
  b.rotBox(-0.8, 1.15, 1.2, 1.6, 0.12, 1.8, 0.42, 0.3, -0.35, C.RUST);
  b.rotBox(1.1, 0.98, -1.1, 1.5, 0.12, 1.6, -0.38, -0.4, 0.28, C.ASH_D);
  b.rotBox(-2.8, 0.96, 2.9, 4.6, 0.24, 0.24, 0.04, 0.04, -0.05, C.SU_GRN_D);
  b.rotBox(2.6, 0.78, -2.5, 4.2, 0.22, 0.24, -0.04, -0.08, 0.05, C.RUST_D);
}

function buildWreckPmpSectionFar(b) {
  b.rotBox(-2.5, 0.50, 0, 5.4, 0.70, 5.8, 0.04, 0.04, -0.05, C.SOOT, C.RUST_D);
  b.rotBox(2.7, 0.42, 0.4, 5.2, 0.56, 5.6, -0.04, -0.08, 0.05, C.CHAR, C.ASH_D);
}

const BUILDERS = {
  farmhouse_heath: buildFarmhouseHeath,
  farmhouse_heath_far: buildFarmhouseHeathFar,
  farmhouse_brick: buildFarmhouseBrick,
  farmhouse_brick_far: buildFarmhouseBrickFar,
  sheepfold: buildSheepfold,
  windmill: buildWindmill,
  windmill_far: buildWindmillFar,
  church_brick: buildChurchBrick,
  church_brick_far: buildChurchBrickFar,
  dike_12: buildDike12,
  sluice: buildSluice,
  river_groyne: buildRiverGroyne,
  ferry_ramp: buildFerryRamp,
  river_barge: buildRiverBarge,
  buoy: buildBuoy,
  juniper: buildJuniper,
  heather_patch: buildHeatherPatch,
  beehive_shelter: buildBeehiveShelter,
  pylon: buildPylon,
  pylon_far: buildPylonFar,
  // Part 5: River Crossing Gear and Wrecks
  m2_rig_drive: buildM2RigDrive,
  m2_rig_float: buildM2RigFloat,
  bridge_layer_nato: buildBridgeLayerNato,
  bridge_laid_24: buildBridgeLaid24,
  pmp_section_12: buildPmpSection12,
  pmp_truck: buildPmpTruck,
  gsp_ferry: buildGspFerry,
  assault_boat: buildAssaultBoat,
  wreck_chieftain: buildWreckChieftain,
  wreck_chieftain_far: buildWreckChieftainFar,
  wreck_challenger: buildWreckChallenger,
  wreck_challenger_far: buildWreckChallengerFar,
  wreck_fv432: buildWreckFv432,
  wreck_fv432_far: buildWreckFv432Far,
  wreck_scimitar: buildWreckScimitar,
  wreck_scimitar_far: buildWreckScimitarFar,
  wreck_pmp_section: buildWreckPmpSection,
  wreck_pmp_section_far: buildWreckPmpSectionFar,
};

export function buildElbeGeo(THREE, name) {
  const fn = BUILDERS[name];
  if (!fn) throw new Error(`Unknown Elbe piece: ${name}`);
  const b = makeBuilder(THREE);
  fn(b);
  return b.build();
}
