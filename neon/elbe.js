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
};

export const ELBE_NAMES = Object.keys(ELBE_LIMITS);

// Muted North German autumn 1985 palette (Elbe dikes, Lüneburg Heath, North German brick)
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

// 1. Farmhouse Heath (Niedersachsenhaus — long low half-timbered farmhouse, big thatched roof, barn door in +z gable)
function buildFarmhouseHeath(b) {
  // Low fieldstone plinth (0.5 m)
  b.box(0, 0, 0, 11.4, 0.50, 22.4, C.STONE_D, true);
  // Low white/brick-infill walls (y = 0.5 to 2.9)
  b.box(0, 0.50, 0, 11.0, 2.40, 22.0, C.PLASTER, true, C.THATCH_D);

  // Dark oak half-timbering posts along sides (+/-x) & front/rear gables
  for (let i = -4; i <= 4; i++) {
    const pz = i * 2.5;
    b.box(5.55, 0.50, pz, 0.16, 2.40, 0.20, C.TIMBER, true);
    b.box(-5.55, 0.50, pz, 0.16, 2.40, 0.20, C.TIMBER, true);
  }
  // Horizontal wall plate & sill beams (+/-x)
  b.box(5.55, 2.74, 0, 0.18, 0.20, 22.0, C.TIMBER, true);
  b.box(-5.55, 2.74, 0, 0.18, 0.20, 22.0, C.TIMBER, true);

  // Big sweeping thatched roof (y = 2.65 to 9.6, wide eaves overhang, half-hipped ends)
  b.hipRoofZ(0, 2.65, 0, 12.6, 6.9, 24.0, 17.5, C.THATCH, C.THATCH_D);
  // Thatched ridge cap & crossed horse-head gable finials (Pferdeköpfe) at front +z
  b.box(0, 9.40, 0, 0.45, 0.35, 17.6, C.THATCH_L, true);
  b.rotBox(-0.25, 9.95, 8.9, 0.14, 1.1, 0.14, 0, 0, -0.45, C.TIMBER_L);
  b.rotBox(0.25, 9.95, 8.9, 0.14, 1.1, 0.14, 0, 0, 0.45, C.TIMBER_L);
  // Brick chimney emerging from living-quarters rear half (-z)
  b.box(-1.6, 7.2, -5.5, 0.95, 3.0, 0.95, C.BRICK, true);

  // Iconic wide double barn door (Groot Dör) recessed in the front (+z) gable
  b.box(0, 0.50, 11.06, 4.0, 3.3, 0.24, C.TIMBER, true);
  b.faceQuad(0, 0.52, 11.20, 3.4, 3.0, '+z', C.WOOD_D);
  // Flanking small stable windows on front (+z) and living windows on sides & rear (-z)
  b.faceQuad(-3.6, 1.4, 11.06, 1.2, 1.0, '+z', C.GLASS);
  b.faceQuad(3.6, 1.4, 11.06, 1.2, 1.0, '+z', C.GLASS);
  for (const wz of [-8.0, -4.5, -1.0, 3.5, 7.0]) {
    b.faceQuad(5.58, 1.3, wz, 1.1, 1.05, '+x', C.GLASS);
    b.faceQuad(-5.58, 1.3, wz, 1.1, 1.05, '-x', C.GLASS);
  }
  for (const wx of [-3.2, 0, 3.2]) {
    b.faceQuad(wx, 1.3, -11.06, 1.3, 1.15, '-z', C.GLASS);
  }
}

function buildFarmhouseHeathFar(b) {
  b.box(0, 0, 0, 11.2, 2.8, 22.0, C.PLASTER, true, C.THATCH_D);
  b.hipRoofZ(0, 2.65, 0, 12.6, 6.9, 24.0, 17.5, C.THATCH, C.THATCH_D);
  b.faceQuad(0, 0.5, 11.06, 3.5, 2.8, '+z', C.WOOD_D);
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

// 12. Juniper (Lüneburg Heath Wacholder — tall narrow columnar dark-green evergreen, ~4.0 m)
function buildJuniper(b) {
  b.cylY(0, 0, 0, 0.14, 0.10, 0.75, 4, C.WOOD_D, false, false);
  b.cylY(0, 0.55, 0, 0.72, 0.42, 1.55, 5, C.JUNIPER_D, false, false);
  b.cylY(0.18, 1.50, 0.10, 0.55, 0.24, 1.45, 5, C.JUNIPER, false, false);
  b.cylY(-0.15, 1.25, -0.14, 0.52, 0.16, 1.55, 5, C.JUNIPER_L, false, false);
  b.cylY(0.04, 2.55, 0.02, 0.34, 0.03, 1.45, 5, C.JUNIPER, false, false);
}

// 13. Heather Patch (low mounded Lüneburg Heath Calluna vulgaris autumn heather patch)
function buildHeatherPatch(b) {
  b.cylY(0, 0, 0, 2.2, 1.4, 0.24, 5, C.HEATH_B, true, false);
  b.cylY(-0.75, 0.10, 0.45, 1.15, 0.50, 0.28, 4, C.HEATH_P, true, false);
  b.cylY(0.80, 0.08, -0.35, 1.05, 0.45, 0.30, 4, C.HEATH_D, true, false);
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
};

export function buildElbeGeo(THREE, name) {
  const fn = BUILDERS[name];
  if (!fn) throw new Error(`Unknown Elbe piece: ${name}`);
  const b = makeBuilder(THREE);
  fn(b);
  return b.build();
}
