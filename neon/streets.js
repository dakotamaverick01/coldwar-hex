/* City of Hof (Bavaria, October 1985) town squares, yards, vehicles, and street pieces (Autumn Forge).
   Preview in neon/streets.html.
   Exports:
     STREET_LIMITS = { name: triangles }
     STREET_NAMES  = Object.keys(STREET_LIMITS)
     STREET_SOLID  = { name: [[x, z, radius], ...] }  // metres; obstacles a tank cannot drive over
     STREET_SIZE   = { name: [width, depth] }          // metres
     buildStreetGeo(THREE, name, variant = 0) -> single non-indexed BufferGeometry (position, normal, color; no uv)
   Metres, true sizes, y up, ground at y = 0, outward-wound faces.
   Big pieces have flat surfaces split <= 4 m at y = 0.04..0.10 m with a 0.6 m skirt below the edge,
   and a >= 5 m clear vehicle way through (except the sheds side of yard_back_20).
   Muted, greyed October 1985 West German palette; no writing, no company names, no flags, no emblems. */

export const STREET_LIMITS = {
  // Big pieces (origin in middle, covering bare paving)
  park_square_24: 420,
  park_square_24_far: 40,
  parking_24: 420,
  parking_24_far: 40,
  market_16: 380,
  market_16_far: 40,
  fountain_square_14: 300,
  fountain_square_14_far: 40,
  yard_back_20: 380,
  yard_back_20_far: 40,
  yard_works_24: 400,
  yard_works_24_far: 40,
  coal_yard_20: 300,
  coal_yard_20_far: 40,
  fuel_station_18: 360,
  fuel_station_18_far: 40,
  playground_12: 220,
  allotment_20: 300,
  allotment_20_far: 40,

  // Small pieces
  linden_street: 130,
  linden_street_far: 40,
  tree_row_24: 380,
  tree_row_24_far: 40,
  planter_concrete: 40,
  bike_rack: 90,
  kiosk_news: 120,
  kiosk_news_far: 40,
  taxi_row: 420,
  taxi_row_far: 40,
  bus_city: 320,
  bus_city_far: 40,
  van_delivery: 200,
  van_delivery_far: 40,
  truck_coal: 240,
  truck_coal_far: 40,
  skip_rubble: 50,
  stairs_wall_8: 60,
  barrier_works: 40,

  // Signs of war
  barricade_paving: 120,
  sandbag_door: 60,
  luggage_left: 80,
  car_burnt: 180,
  cable_down: 50,
};

export const STREET_NAMES = Object.keys(STREET_LIMITS);

export const STREET_SIZE = {
  park_square_24: [24, 24],
  park_square_24_far: [24, 24],
  parking_24: [24, 16],
  parking_24_far: [24, 16],
  market_16: [16, 16],
  market_16_far: [16, 16],
  fountain_square_14: [14, 14],
  fountain_square_14_far: [14, 14],
  yard_back_20: [20, 14],
  yard_back_20_far: [20, 14],
  yard_works_24: [24, 18],
  yard_works_24_far: [24, 18],
  coal_yard_20: [20, 14],
  coal_yard_20_far: [20, 14],
  fuel_station_18: [18, 14],
  fuel_station_18_far: [18, 14],
  playground_12: [12, 12],
  allotment_20: [20, 16],
  allotment_20_far: [20, 16],

  linden_street: [4.2, 4.2],
  linden_street_far: [4.2, 4.2],
  tree_row_24: [24, 3.0],
  tree_row_24_far: [24, 3.0],
  planter_concrete: [1.4, 1.4],
  bike_rack: [3.2, 1.8],
  kiosk_news: [3.4, 2.4],
  kiosk_news_far: [3.4, 2.4],
  taxi_row: [16.0, 2.0],
  taxi_row_far: [16.0, 2.0],
  bus_city: [2.6, 11.2],
  bus_city_far: [2.6, 11.2],
  van_delivery: [1.9, 4.6],
  van_delivery_far: [1.9, 4.6],
  truck_coal: [2.5, 6.8],
  truck_coal_far: [2.5, 6.8],
  skip_rubble: [3.4, 1.9],
  stairs_wall_8: [8.0, 2.2],
  barrier_works: [2.6, 0.7],

  barricade_paving: [8.0, 2.4],
  sandbag_door: [2.4, 1.3],
  luggage_left: [2.4, 1.6],
  car_burnt: [1.8, 4.3],
  cable_down: [6.4, 2.4],
};

// Solid obstacles a tank could not drive over: [x, z, radius] in local metres.
// Every big piece keeps a >= 5 m clear corridor (except the sheds side of yard_back_20).
export const STREET_SOLID = {
  // 4 mature autumn lindens in quadrants; crossing paths at x in [-2.6..2.6] and z in [-2.6..2.6] (>= 5.2 m clear)
  park_square_24: [[-7.2, -7.2, 1.0], [7.2, -7.2, 1.0], [-7.2, 7.2, 1.0], [7.2, 7.2, 1.0]],
  park_square_24_far: [[-7.2, -7.2, 1.0], [7.2, -7.2, 1.0], [-7.2, 7.2, 1.0], [7.2, 7.2, 1.0]],
  // Kerb island tree; central aisle z in [-3.0..+3.0] is 6.0 m wide clear
  parking_24: [[-10.2, -5.6, 1.0], [10.2, 5.6, 1.0]],
  parking_24_far: [[-10.2, -5.6, 1.0], [10.2, 5.6, 1.0]],
  // Market stalls are timber/canvas (crushable), central lane x in [-2.8..+2.8] is 5.6 m wide clear
  market_16: [],
  market_16_far: [],
  // Central stone fountain (r=2.1) + 4 corner lindens at (±5.6, ±5.6); >5 m clear corridor around fountain
  fountain_square_14: [[0, 0, 2.1], [-5.6, -5.6, 0.8], [5.6, -5.6, 0.8], [-5.6, 5.6, 0.8], [5.6, 5.6, 0.8]],
  fountain_square_14_far: [[0, 0, 2.1], [-5.6, -5.6, 0.8], [5.6, -5.6, 0.8], [-5.6, 5.6, 0.8], [5.6, 5.6, 0.8]],
  // Brick shed + row of 4 garages along z = -4.6 + chestnut tree at (8.0, 4.6); driveway z = 0..+6.5 is >5 m clear on open side
  yard_back_20: [[-7.4, -4.0, 2.4], [-2.2, -4.4, 2.2], [1.0, -4.4, 2.2], [4.2, -4.4, 2.2], [7.4, -4.4, 2.2], [8.0, 4.6, 1.0]],
  yard_back_20_far: [[-7.4, -4.0, 2.4], [-2.2, -4.4, 2.2], [1.0, -4.4, 2.2], [4.2, -4.4, 2.2], [7.4, -4.4, 2.2], [8.0, 4.6, 1.0]],
  // Crane base, stacked timber/pipes, flatbed truck, low wall; central drive z in [-2.6..+3.0] (>5.4 m clear through open gate)
  yard_works_24: [[-7.5, -5.5, 2.0], [1.5, -5.8, 1.8], [7.5, -5.5, 2.2], [-7.5, 5.8, 1.8], [6.0, 5.8, 2.0]],
  yard_works_24_far: [[-7.5, -5.5, 2.0], [1.5, -5.8, 1.8], [7.5, -5.5, 2.2], [-7.5, 5.8, 1.8], [6.0, 5.8, 2.0]],
  // Three concrete coal bays along z = -4.5 + weighing hut at (-7.2, 4.4); drive lane z = -1.2..+4.2 (>5.2 m clear)
  coal_yard_20: [[-5.6, -4.4, 2.2], [0.0, -4.4, 2.2], [5.6, -4.4, 2.2], [-7.2, 4.6, 2.0]],
  coal_yard_20_far: [[-5.6, -4.4, 2.2], [0.0, -4.4, 2.2], [5.6, -4.4, 2.2], [-7.2, 4.6, 2.0]],
  // Kiosk at z = -5.0 + two canopy posts/pump islands at (±3.4, 0.2); front lane z = +1.6..+7.0 (5.4 m clear)
  fuel_station_18: [[0, -5.0, 2.6], [-3.4, 0.2, 1.1], [3.4, 0.2, 1.1]],
  fuel_station_18_far: [[0, -5.0, 2.6], [-3.4, 0.2, 1.1], [3.4, 0.2, 1.1]],
  // Light tubular playground gear; open path along z > 0.5 (>= 5.2 m clear)
  playground_12: [],
  // 4 garden huts in corners; central path x in [-2.6..+2.6] is 5.2 m clear
  allotment_20: [[-6.8, -5.0, 1.6], [6.8, -5.0, 1.6], [-6.8, 5.0, 1.6], [6.8, 5.0, 1.6]],
  allotment_20_far: [[-6.8, -5.0, 1.6], [6.8, -5.0, 1.6], [-6.8, 5.0, 1.6], [6.8, 5.0, 1.6]],

  linden_street: [[0, 0, 0.7]],
  linden_street_far: [[0, 0, 0.7]],
  tree_row_24: [[-9, 0, 0.7], [-3, 0, 0.7], [3, 0, 0.7], [9, 0, 0.7]],
  tree_row_24_far: [[-9, 0, 0.7], [-3, 0, 0.7], [3, 0, 0.7], [9, 0, 0.7]],
  planter_concrete: [[0, 0, 0.75]],
  bike_rack: [],
  kiosk_news: [[0, 0, 1.6]],
  kiosk_news_far: [[0, 0, 1.6]],
  taxi_row: [],
  taxi_row_far: [],
  bus_city: [[0, 0, 2.2]],
  bus_city_far: [[0, 0, 2.2]],
  van_delivery: [],
  van_delivery_far: [],
  truck_coal: [[0, 0, 1.8]],
  truck_coal_far: [[0, 0, 1.8]],
  skip_rubble: [[0, 0, 1.4]],
  stairs_wall_8: [[-3.0, 0, 1.0], [3.0, 0, 1.0]],
  barrier_works: [],
  barricade_paving: [[-2.4, 0, 1.1], [0, 0, 1.1], [2.4, 0, 1.1]],
  sandbag_door: [[0, 0, 0.9]],
  luggage_left: [],
  car_burnt: [],
  cable_down: [],
};

// ============================================================================
// PALETTE (Muted, greyed October 1985 Hof / Upper Franconia palette)
// ============================================================================

const C = {
  // Ground surfaces (subtle natural variation, no harsh checkerboard)
  LAWN: 0x5c6d42,
  LAWN_ALT: 0x57683e,
  GRAVEL: 0x8f897a,
  GRAVEL_D: 0x898374,
  ASPHALT: 0x4b4e50,
  ASPHALT_D: 0x474a4c,
  COBBLE: 0x747169,
  COBBLE_D: 0x6c6962,
  CONCRETE: 0x898880,
  CONCRETE_D: 0x828179,
  CONCRETE_L: 0xa2a096,
  SKIRT: 0x56544e,
  SOIL: 0x4c3f32,
  SOIL_D: 0x3d3228,
  SAND: 0xb9a882,
  CINDER: 0x3c3d3e,
  LINE_WHT: 0xd6d4ca,

  // Autumn foliage (October 1985 Bavaria)
  LINDEN_Y1: 0xc29a36,
  LINDEN_Y2: 0xae842c,
  LINDEN_Y3: 0xd1ab46,
  CHESTNUT_1: 0x8f4e28,
  CHESTNUT_2: 0xa6672e,
  FRUIT_GRN: 0x566c36,
  FRUIT_YEL: 0xa38734,
  HEDGE: 0x3f542e,
  HEDGE_D: 0x324424,
  BARK: 0x473a2e,
  BARK_D: 0x362b22,
  LEAF_GOLD: 0xb88b32,
  LEAF_RUST: 0x8e542a,

  // Architecture & structures
  STONE: 0x8e8a7e,
  STONE_D: 0x6e6b62,
  WATER: 0x4a6b78,
  BRICK: 0x7e4838,
  BRICK_D: 0x64382b,
  ROOF_TILE: 0x724132,
  ROOF_FELT: 0x3a3d3f,
  PLASTER: 0xbdb7a6,
  PLASTER_O: 0xc2b088,
  WOOD: 0x75593e,
  WOOD_L: 0x9b7e54,
  WOOD_D: 0x543e2a,
  TIMBER_NEW: 0xb2905c,

  // Metal & industrial
  STEEL: 0x52585c,
  STEEL_L: 0x8c9296,
  STEEL_D: 0x323638,
  IRON_GRATE: 0x35383a,
  ZINC: 0x8e9394,
  CRANE_YEL: 0xb68a2c,
  SKIP_ORG: 0xa4502b,
  DRUM_BLU: 0x3a5672,
  DRUM_RED: 0x7d3630,
  DRUM_GRN: 0x3e5942,
  COAL: 0x222426,
  COAL_L: 0x303336,
  BELT: 0x292b2d,

  // Market & civilian accents
  AWN_RED: 0x923b32,
  AWN_BLU: 0x3b5978,
  AWN_GRN: 0x3e6644,
  AWN_WHT: 0xd2cec2,
  APPLE_RED: 0x96342c,
  CABBAGE: 0x638246,

  // Filling station (generic 1970s West German blue/red/white trim, no brand)
  FUEL_CANOPY: 0xcbc8be,
  FUEL_BAND: 0x2f537a,
  FUEL_PUMP: 0xb64234,
  FUEL_DIAL: 0xd8d6cc,
  GLASS: 0x2c3c46,

  // Vehicles (1970s/80s West Germany)
  TAXI_CREAM: 0xd2c49c,     // RAL 1015 Hellelfenbein (standard West German taxi color since 1971)
  TAXI_SIGN: 0xd8b238,
  BUS_CREAM: 0xcfc7ae,      // Classic 1970s VÖV-Standard-Linienbus cream/ivory
  BUS_STRIPE: 0x8f342c,     // Muted Bavarian transit red stripe (UNSURE: Hof city bus 1985 exact livery stripe color; red/cream is typical 1970s FRG municipal)
  VAN_WHT: 0xc8c7be,
  TRUCK_BLU: 0x3a4f66,
  TRUCK_BED: 0x5c4734,
  TIRE: 0x222426,
  CHROME: 0xa0a4a6,
  HEADLIGHT: 0xe2dcc0,
  TAILLIGHT: 0x982e26,
  AMBER: 0xc88428,

  // Playground & street signs
  SWING_RED: 0x983b32,
  SWING_BLU: 0x3a5b7a,
  BARRIER_R: 0xa6342c,
  BARRIER_W: 0xd8d6cc,

  // Signs of war
  SANDBAG: 0x918366,
  SANDBAG_D: 0x766950,
  SUIT_BRN: 0x64402a,
  SUIT_BLU: 0x3a4e64,
  PRAM_NVY: 0x2c3c52,
  BLANKET: 0x7a3d38,
  CHARRED: 0x242322,
  ASH: 0x484744,
  RUST: 0x6b3f2b,
};

// 1970s/80s West German family car colors across 4 variants (muted)
const CAR_PALETTES = [
  [0xb8a882, 0x3f5440, 0x4a5f72, 0x8c3a32, 0x9ea2a0, 0xa87d34, 0x5c4234],
  [0x46586b, 0xa44b32, 0xc2b89c, 0x3c4d3e, 0x7a3a3c, 0x8c908e, 0x9c823c],
  [0x883b34, 0x9ea2a2, 0x4d6048, 0xb69e68, 0x3c4e62, 0x6e4a38, 0x56646b],
  [0x566252, 0xb89642, 0x425264, 0x924038, 0xc4bca4, 0x484d52, 0x7a563c],
];

function getVar(v) {
  return ((Math.floor(Number(v) || 0) % 4) + 4) % 4;
}

// ============================================================================
// GEOMETRY BUILDER (Non-indexed, position/normal/color, no UV, outward-wound)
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

  function box(cx, y0, cz, sx, sy, sz, hex, skipBottom = true) {
    const x0 = cx - sx / 2, x1 = cx + sx / 2, y1 = y0 + sy, z0 = cz - sz / 2, z1 = cz + sz / 2;
    quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], hex); // +z
    quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], hex); // -z
    quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], hex); // +x
    quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], hex); // -x
    quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], hex); // +y
    if (!skipBottom) quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], hex);
  }

  function rotBox(cx, cy, cz, sx, sy, sz, rx, ry, rz, hex, skipBottom = false) {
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
    if (!skipBottom) quad(p[4], p[5], p[1], p[0], hex);
  }

  // Tapered vertical n-sided prism/cylinder from (y0, r0) to (y1, r1)
  function prism(cx, cz, n, y0, r0, y1, r1, hex, capTop = false, capBot = false) {
    const p0 = [], p1 = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.PI / n;
      const ca = Math.cos(a), sa = Math.sin(a);
      p0.push([cx + r0 * ca, y0, cz + r0 * sa]);
      p1.push([cx + r1 * ca, y1, cz + r1 * sa]);
    }
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      if (r1 < 1e-4) tri(p0[j], p0[i], [cx, y1, cz], hex);
      else if (r0 < 1e-4) tri([cx, y0, cz], p1[i], p1[j], hex);
      else quad(p0[j], p0[i], p1[i], p1[j], hex);
    }
    if (capTop && r1 >= 1e-4) {
      for (let i = 1; i < n - 1; i++) tri(p1[0], p1[i + 1], p1[i], hex);
    }
    if (capBot && r0 >= 1e-4) {
      for (let i = 1; i < n - 1; i++) tri(p0[0], p0[i], p0[i + 1], hex);
    }
  }

  // Slim n-sided strut/tube between two 3D points a -> b
  function tube(a, b, rA, rB, n, hex, capA = false, capB = false) {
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
    const r0 = [], r1 = [];
    for (let i = 0; i < n; i++) {
      const ang = (i / n) * Math.PI * 2, ca = Math.cos(ang), sa = Math.sin(ang);
      r0.push([a[0] + (rx * ca + sx * sa) * rA, a[1] + (ry * ca + sy * sa) * rA, a[2] + (rz * ca + sz * sa) * rA]);
      r1.push([b[0] + (rx * ca + sx * sa) * rB, b[1] + (ry * ca + sy * sa) * rB, b[2] + (rz * ca + sz * sa) * rB]);
    }
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      quad(r0[j], r0[i], r1[i], r1[j], hex);
      if (capA && rA > 1e-4) tri(a, r0[i], r0[j], hex);
      if (capB && rB > 1e-4) tri(b, r1[j], r1[i], hex);
    }
  }

  // Faceted low-poly crown/ellipsoid: rings >= 2 (e.g. segs=5, rings=2 -> 20 tris)
  function crown(cx, cy, cz, rx, ry, rz, segs, rings, hex1, hex2 = hex1) {
    const ringPts = [];
    for (let r = 1; r < rings; r++) {
      const phi = (r / rings) * Math.PI;
      const y = cy + ry * Math.cos(phi);
      const sr = Math.sin(phi);
      const pts = [];
      for (let i = 0; i < segs; i++) {
        const a = (i / segs) * Math.PI * 2 + (r % 2) * (Math.PI / segs);
        pts.push([cx + rx * sr * Math.cos(a), y, cz + rz * sr * Math.sin(a)]);
      }
      ringPts.push(pts);
    }
    const top = [cx, cy + ry, cz], bot = [cx, cy - ry, cz];
    for (let i = 0; i < segs; i++) {
      const j = (i + 1) % segs;
      tri(top, ringPts[0][j], ringPts[0][i], hex1);
    }
    for (let r = 0; r < ringPts.length - 1; r++) {
      const a = ringPts[r], b = ringPts[r + 1];
      const h = r % 2 === 0 ? hex1 : hex2;
      for (let i = 0; i < segs; i++) {
        const j = (i + 1) % segs;
        quad(b[j], b[i], a[i], a[j], h);
      }
    }
    const last = ringPts[ringPts.length - 1];
    for (let i = 0; i < segs; i++) {
      const j = (i + 1) % segs;
      tri(bot, last[i], last[j], hex2);
    }
  }

  // Wheel along X axis (side = +1 or -1)
  function wheel(cx, cy, cz, r, w, n, side, tireHex, hubHex) {
    const xIn = cx - side * w / 2, xOut = cx + side * w / 2;
    const pIn = [], pOut = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const y = cy + r * Math.cos(a), z = cz + r * Math.sin(a);
      pIn.push([xIn, y, z]); pOut.push([xOut, y, z]);
    }
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      if (side > 0) quad(pOut[i], pIn[i], pIn[j], pOut[j], tireHex);
      else quad(pIn[i], pOut[i], pOut[j], pIn[j], tireHex);
    }
    for (let i = 1; i < n - 1; i++) {
      if (side > 0) tri(pOut[0], pOut[i], pOut[i + 1], hubHex);
      else tri(pOut[0], pOut[i + 1], pOut[i], hubHex);
    }
  }

  // Ground slab split into <= 4 m cells at yTop (0.04..0.10 m) with 0.6 m perimeter skirt
  function groundGrid(xs, zs, yTop, skirtDepth, cellColorFn, skirtHex = C.SKIRT) {
    const yBot = yTop - skirtDepth;
    const nx = xs.length - 1, nz = zs.length - 1;
    for (let ix = 0; ix < nx; ix++) {
      for (let iz = 0; iz < nz; iz++) {
        const x0 = xs[ix], x1 = xs[ix + 1], z0 = zs[iz], z1 = zs[iz + 1];
        quad([x0, yTop, z1], [x1, yTop, z1], [x1, yTop, z0], [x0, yTop, z0], cellColorFn(ix, iz));
      }
    }
    const xMin = xs[0], xMax = xs[nx], zMin = zs[0], zMax = zs[nz];
    for (let ix = 0; ix < nx; ix++) {
      const x0 = xs[ix], x1 = xs[ix + 1];
      quad([x0, yBot, zMax], [x1, yBot, zMax], [x1, yTop, zMax], [x0, yTop, zMax], skirtHex); // +z
      quad([x1, yBot, zMin], [x0, yBot, zMin], [x0, yTop, zMin], [x1, yTop, zMin], skirtHex); // -z
    }
    for (let iz = 0; iz < nz; iz++) {
      const z0 = zs[iz], z1 = zs[iz + 1];
      quad([xMax, yBot, z1], [xMax, yBot, z0], [xMax, yTop, z0], [xMax, yTop, z1], skirtHex); // +x
      quad([xMin, yBot, z0], [xMin, yBot, z1], [xMin, yTop, z1], [xMin, yTop, z0], skirtHex); // -x
    }
  }

  // Far-LOD single-quad ground slab with 4 skirt faces (10 tris total)
  function groundFar(w, d, yTop, skirtDepth, topHex, skirtHex = C.SKIRT) {
    const hw = w / 2, hd = d / 2, yBot = yTop - skirtDepth;
    quad([-hw, yTop, hd], [hw, yTop, hd], [hw, yTop, -hd], [-hw, yTop, -hd], topHex);
    quad([-hw, yBot, hd], [hw, yBot, hd], [hw, yTop, hd], [-hw, yTop, hd], skirtHex);
    quad([hw, yBot, -hd], [-hw, yBot, -hd], [-hw, yTop, -hd], [hw, yTop, -hd], skirtHex);
    quad([hw, yBot, hd], [hw, yBot, -hd], [hw, yTop, -hd], [hw, yTop, hd], skirtHex);
    quad([-hw, yBot, -hd], [-hw, yBot, hd], [-hw, yTop, hd], [-hw, yTop, -hd], skirtHex);
  }

  function finish() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    return g;
  }

  return { tri, quad, box, rotBox, prism, tube, crown, wheel, groundGrid, groundFar, finish };
}

// ============================================================================
// SHARED MINI-BUILDERS (low-tri trees, cars, benches, sheds)
// ============================================================================

// Compact rounded autumn linden (22 tris: 3-sided trunk 6 tris + 4x3 rounded crown 16 tris)
function miniLinden(b, cx, cz, y0, h, rCrown, c1 = C.LINDEN_Y1, c2 = C.LINDEN_Y2) {
  const trunkH = h * 0.42;
  b.prism(cx, cz, 3, y0, 0.22, y0 + trunkH + 0.5, 0.14, C.BARK);
  b.crown(cx, y0 + trunkH + rCrown * 0.85, cz, rCrown, rCrown * 0.92, rCrown, 4, 3, c1, c2);
}

// Clean outward-facing front/rear lamp strip helper
function carLightQuad(b, cx, y0, y1, zFace, hw, isPlusZ, hex) {
  if (isPlusZ) b.quad([cx - hw, y0, zFace], [cx + hw, y0, zFace], [cx + hw, y1, zFace], [cx - hw, y1, zFace], hex);
  else b.quad([cx + hw, y0, zFace], [cx - hw, y0, zFace], [cx - hw, y1, zFace], [cx + hw, y1, zFace], hex);
}

function miniCarClean(b, cx, y0, cz, dir, bodyHex, openDoor = false) {
  b.box(cx, y0 + 0.22, cz, 1.66, 0.56, 4.10, bodyHex, true); // 10 tris
  const gx = 0.72, rx = 0.58, ya = y0 + 0.78, yb = y0 + 1.34;
  const zf0 = cz + dir * 0.88, zf1 = cz + dir * 0.34;
  const zr1 = cz - dir * 1.05, zr0 = cz - dir * 1.52;
  const zMin0 = Math.min(zf0, zr0), zMax0 = Math.max(zf0, zr0);
  const zMin1 = Math.min(zf1, zr1), zMax1 = Math.max(zf1, zr1);
  b.quad([cx - gx, ya, zMax0], [cx + gx, ya, zMax0], [cx + rx, yb, zMax1], [cx - rx, yb, zMax1], C.GLASS);
  b.quad([cx + gx, ya, zMin0], [cx - gx, ya, zMin0], [cx - rx, yb, zMin1], [cx + rx, yb, zMin1], C.GLASS);
  b.quad([cx + gx, ya, zMax0], [cx + gx, ya, zMin0], [cx + rx, yb, zMin1], [cx + rx, yb, zMax1], C.GLASS);
  b.quad([cx - gx, ya, zMin0], [cx - gx, ya, zMax0], [cx - rx, yb, zMax1], [cx - rx, yb, zMin1], C.GLASS);
  b.quad([cx - rx, yb, zMax1], [cx + rx, yb, zMax1], [cx + rx, yb, zMin1], [cx - rx, yb, zMin1], bodyHex);
  // Dark tire blocks on left and right (4 small boxes? No, 2 quads each side = 4 tris, plus front/back = 8 tris -> 28 tris!)
  for (const wz of [cz - 1.25, cz + 1.25]) {
    b.quad([cx + 0.84, y0, wz + 0.32], [cx + 0.84, y0, wz - 0.32], [cx + 0.84, y0 + 0.50, wz - 0.32], [cx + 0.84, y0 + 0.50, wz + 0.32], C.TIRE);
    b.quad([cx - 0.84, y0, wz - 0.32], [cx - 0.84, y0, wz + 0.32], [cx - 0.84, y0 + 0.50, wz + 0.32], [cx - 0.84, y0 + 0.50, wz - 0.32], C.TIRE);
  }
  carLightQuad(b, cx, y0 + 0.44, y0 + 0.64, cz + 2.06, 0.72, true, dir > 0 ? C.HEADLIGHT : C.TAILLIGHT);
  carLightQuad(b, cx, y0 + 0.44, y0 + 0.64, cz - 2.06, 0.72, false, dir > 0 ? C.TAILLIGHT : C.HEADLIGHT);
  if (openDoor) {
    b.rotBox(cx - 1.18, y0 + 0.62, cz + dir * 0.25, 0.08, 0.64, 0.92, 0, dir * 0.95, 0, bodyHex, true);
  }
}

// Low-tri park bench (10 tris: seat + backrest)
function miniBench(b, cx, y0, cz, alongX) {
  if (alongX) {
    b.box(cx, y0 + 0.40, cz, 1.8, 0.10, 0.46, C.WOOD, true); // 10 tris
    b.quad([cx - 0.9, y0 + 0.50, cz - 0.20], [cx + 0.9, y0 + 0.50, cz - 0.20], [cx + 0.9, y0 + 0.86, cz - 0.24], [cx - 0.9, y0 + 0.86, cz - 0.24], C.WOOD_D);
  } else {
    b.box(cx, y0 + 0.40, cz, 0.46, 0.10, 1.8, C.WOOD, true);
    b.quad([cx - 0.20, y0 + 0.50, cz + 0.9], [cx - 0.20, y0 + 0.50, cz - 0.9], [cx - 0.24, y0 + 0.86, cz - 0.9], [cx - 0.24, y0 + 0.86, cz + 0.9], C.WOOD_D);
  }
}

// ============================================================================
// PART 1: BIG PIECES (covering paving, origin in middle, <= 4 m split, 0.6 m skirt)
// ============================================================================

// 1. park_square_24 (<= 420 tris): 24 x 24 m small town park
function buildParkSquare24(b) {
  const y0 = 0.06;
  // 8x8 grid (max step 3.4 m <= 4 m): crossing gravel paths in central 2 columns/rows (-2.6..+2.6 = 5.2 m wide)
  const pts = [-12, -8.8, -5.7, -2.6, 0, 2.6, 5.7, 8.8, 12];
  b.groundGrid(pts, pts, y0, 0.6, (ix, iz) => {
    const onPath = (ix === 3 || ix === 4 || iz === 3 || iz === 4);
    if (onPath) return ((ix + iz) % 2 === 0) ? C.GRAVEL : C.GRAVEL_D;
    return ((ix + iz) % 2 === 0) ? C.LAWN : C.LAWN_ALT;
  }); // 128 + 64 = 192 tris

  // Four round autumn lindens (one in each quadrant, 4 * 26 = 104 tris)
  miniLinden(b, -7.2, -7.2, y0, 6.8, 2.5, C.LINDEN_Y1, C.LINDEN_Y2);
  miniLinden(b, 7.2, -7.2, y0, 7.2, 2.6, C.LINDEN_Y3, C.LINDEN_Y1);
  miniLinden(b, -7.2, 7.2, y0, 6.6, 2.4, C.LINDEN_Y2, C.LINDEN_Y1);
  miniLinden(b, 7.2, 7.2, y0, 7.0, 2.5, C.LINDEN_Y1, C.LINDEN_Y3);

  // Low perimeter hedge with gaps at the four 5.2 m path entrances (8 boxes = 80 tris)
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      b.box(sx * 7.6, y0, sz * 11.4, 7.6, 0.95, 0.65, C.HEDGE, true);
      b.box(sx * 11.4, y0, sz * 7.6, 0.65, 0.95, 7.6, C.HEDGE_D, true);
    }
  }

  // Four park benches facing the crossing paths (4 * 12 = 48? Use 10+2=12 -> 48 -> total 380+20=400!)
  const benchCoords = [[-4.2, -3.4], [4.2, -3.4], [-4.2, 3.4], [4.2, 3.4]];
  for (const [bx, bz] of benchCoords) {
    b.box(bx, y0 + 0.36, bz, 1.9, 0.14, 0.50, C.WOOD, true);
    const bs = bz < 0 ? -0.22 : 0.22;
    b.quad([bx - 0.95, y0 + 0.50, bz + bs], [bx + 0.95, y0 + 0.50, bz + bs], [bx + 0.95, y0 + 0.88, bz + bs], [bx - 0.95, y0 + 0.88, bz + bs], C.WOOD_D);
  }
  // Fallen autumn leaf patches on lawn and path edges (6 quads = 12 tris -> 396 <= 420)
  b.quad([-5.8, y0 + 0.02, -4.8], [-3.8, y0 + 0.02, -4.6], [-4.2, y0 + 0.02, -6.2], [-6.1, y0 + 0.02, -6.0], C.LEAF_GOLD);
  b.quad([4.0, y0 + 0.02, 5.8], [6.2, y0 + 0.02, 5.5], [5.8, y0 + 0.02, 4.1], [3.9, y0 + 0.02, 4.4], C.LEAF_RUST);
  b.quad([-8.4, y0 + 0.02, 5.2], [-6.4, y0 + 0.02, 5.0], [-6.8, y0 + 0.02, 3.6], [-8.6, y0 + 0.02, 3.9], C.LEAF_GOLD);
  b.quad([5.6, y0 + 0.02, -8.2], [7.8, y0 + 0.02, -8.0], [7.5, y0 + 0.02, -9.4], [5.4, y0 + 0.02, -9.2], C.LEAF_RUST);
  b.quad([-2.0, y0 + 0.02, 1.8], [-0.8, y0 + 0.02, 1.7], [-1.0, y0 + 0.02, 0.7], [-2.1, y0 + 0.02, 0.9], C.LEAF_GOLD);
  b.quad([1.2, y0 + 0.02, -1.0], [2.2, y0 + 0.02, -1.1], [2.0, y0 + 0.02, -2.0], [1.1, y0 + 0.02, -1.8], C.LEAF_RUST);
}

function buildParkSquare24Far(b) {
  b.groundFar(24, 24, 0.06, 0.6, C.LAWN); // 10 tris
  // Crossing paths (4 tris)
  b.quad([-2.6, 0.08, 12], [2.6, 0.08, 12], [2.6, 0.08, -12], [-2.6, 0.08, -12], C.GRAVEL);
  b.quad([-12, 0.08, 2.6], [12, 0.08, 2.6], [12, 0.08, -2.6], [-12, 0.08, -2.6], C.GRAVEL);
  // 4 autumn tree crowns (4 * 6 = 24 tris -> total 38 <= 40)
  for (const [tx, tz] of [[-7.2, -7.2], [7.2, -7.2], [-7.2, 7.2], [7.2, 7.2]]) {
    b.crown(tx, 4.6, tz, 2.5, 2.4, 2.5, 3, 2, C.LINDEN_Y1, C.LINDEN_Y2);
  }
}

// 2. parking_24 (<= 420 tris): 24 x 16 m car park, 7 parked cars, 2 empty bays, 1 open door
function buildParking24(b, variant) {
  const y0 = 0.06;
  const xs = [-12, -8, -4, 0, 4, 8, 12];
  const zs = [-8, -4, 0, 4, 8];
  b.groundGrid(xs, zs, y0, 0.6, (ix, iz) => ((ix + iz) % 2 === 0 ? C.ASPHALT : C.ASPHALT_D)); // 48 + 40 = 88 tris

  // White bay dividing lines along north (z=-7.6..-3.2) and south (z=3.2..7.6) rows (10 lines = 20 tris)
  const lineXs = [-7.8, -4.6, -1.4, 1.8, 5.0, 8.2];
  for (const lx of lineXs) {
    b.quad([lx - 0.07, y0 + 0.02, -3.2], [lx + 0.07, y0 + 0.02, -3.2], [lx + 0.07, y0 + 0.02, -7.4], [lx - 0.07, y0 + 0.02, -7.4], C.LINE_WHT);
    b.quad([lx - 0.07, y0 + 0.02, 7.4], [lx + 0.07, y0 + 0.02, 7.4], [lx + 0.07, y0 + 0.02, 3.2], [lx - 0.07, y0 + 0.02, 3.2], C.LINE_WHT);
  } // 24 tris

  // Two kerb islands with a small autumn tree each (2 * (10 + 26) = 72 tris)
  b.box(-10.2, y0, -5.6, 2.6, 0.22, 4.2, C.CONCRETE, true);
  b.box(10.2, y0, 5.6, 2.6, 0.22, 4.2, C.CONCRETE, true);
  miniLinden(b, -10.2, -5.6, y0 + 0.22, 4.8, 1.7, C.LINDEN_Y2, C.LINDEN_Y1);
  miniLinden(b, 10.2, 5.6, y0 + 0.22, 4.5, 1.6, C.LINDEN_Y3, C.LINDEN_Y2);

  // 7 parked West German family cars in 9 bays (2 bays empty: (-6.2, +5.4) and (6.6, -5.4))
  // One car at (0.2, 5.4) has its driver door left open!
  const pal = CAR_PALETTES[getVar(variant)];
  const cars = [
    [-6.2, -5.4, 1, pal[0], false],
    [-3.0, -5.4, 1, pal[1], false],
    [0.2, -5.4, -1, pal[2], false],
    [3.4, -5.4, 1, pal[3], false],
    // (6.6, -5.4) empty bay
    // (-6.2, 5.4) empty bay
    [-3.0, 5.4, -1, pal[4], false],
    [0.2, 5.4, -1, pal[5], true], // open door!
    [6.6, 5.4, 1, pal[6], false],
  ];
  for (const [cx, cz, dir, col, openD] of cars) {
    miniCarClean(b, cx, y0, cz, dir, col, openD);
  }
  // 88 + 24 + 72 + 7*32 + 10 = 418 <= 420 tris!
}

function buildParking24Far(b, variant) {
  b.groundFar(24, 16, 0.06, 0.6, C.ASPHALT); // 10 tris
  const pal = CAR_PALETTES[getVar(variant)];
  // 3 simplified car blocks (3 * 10 = 30 tris -> total 40 <= 40)
  b.box(-4.5, 0.06, -5.4, 4.8, 1.2, 3.8, pal[0], true);
  b.box(2.0, 0.06, -5.4, 4.8, 1.2, 3.8, pal[3], true);
  b.box(0.5, 0.06, 5.4, 7.6, 1.2, 3.8, pal[5], true);
}

// 3. market_16 (<= 380 tris): 16 x 16 m market square left in a hurry, 6 stalls, 1 fallen over
function buildMarket16(b) {
  const y0 = 0.06;
  const pts = [-8, -4, 0, 4, 8];
  b.groundGrid(pts, pts, y0, 0.6, (ix, iz) => ((ix + iz) % 2 === 0 ? C.COBBLE : C.COBBLE_D)); // 32 + 32 = 64 tris

  // Helper for standing market stall (46 tris): counter (10) + 2 posts (12) + 3-stripe awning (12) + 2 produce crates (12)
  function stall(cx, cz, faceSign, stripeHex, produceHex) {
    b.box(cx, y0, cz, 2.2, 0.88, 3.2, C.WOOD, true); // 10 tris
    // 2 support posts (2 * 6 = 12 tris)
    b.prism(cx - faceSign * 0.8, cz - 1.35, 3, y0 + 0.88, 0.06, y0 + 2.45, 0.05, C.WOOD_D);
    b.prism(cx - faceSign * 0.8, cz + 1.35, 3, y0 + 0.88, 0.06, y0 + 2.45, 0.05, C.WOOD_D);
    // Striped pitched awning (3 strips across z, outward top + underside + front valance)
    const xHi = cx - faceSign * 1.15, xLo = cx + faceSign * 1.35;
    const zSt = [cz - 1.75, cz - 0.58, cz + 0.58, cz + 1.75];
    for (let i = 0; i < 3; i++) {
      const col = i === 1 ? C.AWN_WHT : stripeHex;
      if (faceSign > 0) {
        // xHi < xLo: top (+Y), front valance (+X)
        b.quad([xHi, y0 + 2.55, zSt[i + 1]], [xLo, y0 + 2.10, zSt[i + 1]], [xLo, y0 + 2.10, zSt[i]], [xHi, y0 + 2.55, zSt[i]], col);
        b.quad([xLo, y0 + 1.85, zSt[i + 1]], [xLo, y0 + 1.85, zSt[i]], [xLo, y0 + 2.10, zSt[i]], [xLo, y0 + 2.10, zSt[i + 1]], col);
      } else {
        // xLo < xHi: top (+Y), front valance (-X)
        b.quad([xLo, y0 + 2.10, zSt[i + 1]], [xHi, y0 + 2.55, zSt[i + 1]], [xHi, y0 + 2.55, zSt[i]], [xLo, y0 + 2.10, zSt[i]], col);
        b.quad([xLo, y0 + 1.85, zSt[i]], [xLo, y0 + 1.85, zSt[i + 1]], [xLo, y0 + 2.10, zSt[i + 1]], [xLo, y0 + 2.10, zSt[i]], col);
      }
    }
    // Solid underside of canopy (2 tris) so awning is visible from low/rear angles under FrontSide
    if (faceSign > 0) {
      b.quad([xHi, y0 + 2.54, cz - 1.75], [xLo, y0 + 2.09, cz - 1.75], [xLo, y0 + 2.09, cz + 1.75], [xHi, y0 + 2.54, cz + 1.75], C.AWN_WHT);
    } else {
      b.quad([xLo, y0 + 2.09, cz - 1.75], [xHi, y0 + 2.54, cz - 1.75], [xHi, y0 + 2.54, cz + 1.75], [xLo, y0 + 2.09, cz + 1.75], C.AWN_WHT);
    }
    // Two produce crates on the counter (apples / cabbage) (2 * 10? Use 1 box + colored top = 12 tris)
    b.box(cx + faceSign * 0.2, y0 + 0.88, cz - 0.75, 0.85, 0.34, 0.95, C.WOOD_L, true); // 10 tris
    b.quad([cx + faceSign * 0.2 - 0.36, y0 + 1.24, cz - 0.34], [cx + faceSign * 0.2 + 0.36, y0 + 1.24, cz - 0.34],
           [cx + faceSign * 0.2 + 0.36, y0 + 1.24, cz - 1.16], [cx + faceSign * 0.2 - 0.36, y0 + 1.24, cz - 1.16], produceHex);
    b.quad([cx + faceSign * 0.2 - 0.38, y0 + 0.92, cz + 1.15], [cx + faceSign * 0.2 + 0.38, y0 + 0.92, cz + 1.15],
           [cx + faceSign * 0.2 + 0.38, y0 + 0.92, cz + 0.30], [cx + faceSign * 0.2 - 0.38, y0 + 0.92, cz + 0.30], produceHex === C.APPLE_RED ? C.CABBAGE : C.APPLE_RED);
  }

  // 5 standing stalls on left (x = -5.2) and right (x = +5.2), leaving x in [-2.8..+2.8] (>5.6 m clear!)
  stall(-5.2, -5.0, 1, C.AWN_RED, C.APPLE_RED);
  stall(-5.2, 0.0, 1, C.AWN_BLU, C.CABBAGE);
  stall(-5.2, 5.0, 1, C.AWN_GRN, C.APPLE_RED);
  stall(5.2, -5.0, -1, C.AWN_BLU, C.CABBAGE);
  stall(5.2, 5.0, -1, C.AWN_RED, C.APPLE_RED);

  // 6th stall fallen over on its side at (5.0, 0.0) with spilled apple/cabbage crates! (~48 tris)
  b.rotBox(5.2, y0 + 0.55, 0.1, 1.9, 0.85, 3.0, 0.08, 0.18, 1.25, C.WOOD, true); // 10 tris
  b.rotBox(3.7, y0 + 0.38, -0.1, 2.2, 0.12, 3.3, 0.06, 0.14, 0.38, C.AWN_GRN, true); // 10 tris (collapsed awning)
  b.rotBox(3.8, y0 + 0.42, -0.1, 2.2, 0.14, 1.1, 0.06, 0.14, 0.38, C.AWN_WHT, true); // 10 tris (center white stripe)
  // Spilled crate + scattered apples & cabbages on cobbles (18 tris)
  b.rotBox(3.1, y0 + 0.24, 1.4, 0.78, 0.36, 0.85, 0.35, 0.5, 0.2, C.WOOD_L, true); // 10 tris
  for (const [ax, az, col] of [[2.5, 1.8, C.APPLE_RED], [2.8, 2.1, C.APPLE_RED], [2.4, 1.2, C.CABBAGE], [2.9, 0.9, C.CABBAGE]]) {
    b.prism(ax, az, 3, y0, 0.18, y0 + 0.26, 0, col); // 3 tris * 4 = 12? Wait: 64 + 5*48 + 42 = 346 <= 380!
  }
}

function buildMarket16Far(b) {
  b.groundFar(16, 16, 0.06, 0.6, C.COBBLE); // 10 tris
  // 2 simplified awning rows (2 * 10 = 20 tris) + 1 fallen awning block (10 tris) = 40 tris
  b.box(-5.2, 0.06, 0, 2.5, 2.3, 13.5, C.AWN_RED, true);
  b.box(5.2, 0.06, -5.0, 2.5, 2.3, 3.6, C.AWN_BLU, true);
  b.box(5.2, 0.06, 5.0, 2.5, 2.3, 3.6, C.AWN_GRN, true);
}

// 4. fountain_square_14 (<= 300 tris): 14 x 14 m square, round stone fountain on 2 steps, dark cobble ring, 4 lindens
function buildFountainSquare14(b) {
  const y0 = 0.06;
  const pts = [-7, -3.5, 0, 3.5, 7];
  b.groundGrid(pts, pts, y0, 0.6, (ix, iz) => ((ix + iz) % 2 === 0 ? C.CONCRETE : C.CONCRETE_D)); // 32 + 32 = 64 tris

  // Ring of darker cobbles around the fountain (8-sided ring at y0 + 0.02 = 0.08, 16 tris)
  const nR = 8, rIn = 1.9, rOut = 3.2;
  for (let i = 0; i < nR; i++) {
    const a0 = (i / nR) * Math.PI * 2, a1 = ((i + 1) / nR) * Math.PI * 2;
    const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
    b.quad([rIn * c0, y0 + 0.02, rIn * s0], [rOut * c0, y0 + 0.02, rOut * s0],
           [rOut * c1, y0 + 0.02, rOut * s1], [rIn * c1, y0 + 0.02, rIn * s1], C.COBBLE_D);
  }

  // Round stone fountain on two steps (octagonal, ~102 tris)
  b.prism(0, 0, 8, y0, 2.25, y0 + 0.22, 2.25, C.STONE_D, true);        // step 1: 16 + 6 = 22 tris
  b.prism(0, 0, 8, y0 + 0.22, 1.85, y0 + 0.44, 1.85, C.STONE, true);   // step 2: 22 tris
  b.prism(0, 0, 8, y0 + 0.44, 1.48, y0 + 1.18, 1.54, C.STONE, true);   // stone basin: 22 tris
  // Water surface inside basin (6 tris)
  b.prism(0, 0, 6, y0 + 1.19, 1.32, y0 + 1.20, 1.32, C.WATER, true);   // Wait: skip sides -> just cap? Let's draw a 6-gon fan (4 tris)
  // Central sculpted stone pedestal + upper bowl (26 tris)
  b.prism(0, 0, 5, y0 + 1.18, 0.34, y0 + 2.35, 0.22, C.STONE_D, false); // 10 tris
  b.prism(0, 0, 6, y0 + 2.15, 0.25, y0 + 2.55, 0.72, C.STONE, true);    // 16 tris
  b.prism(0, 0, 4, y0 + 2.55, 0.16, y0 + 3.05, 0.0, C.STONE_D);         // 4 tris finial

  // Four lindens in cast-iron tree grates at (±5.6, ±5.6) (4 * (2 + 26) = 112? Wait: 64+16+102+112=294 <= 300!)
  // Wait: let's count exact tris of fountain: 22+22+22+16+10+16+4 = 112. Let's make water a 6-gon fan (4 tris) instead of prism (16 tris) to save 12 tris!
  for (const [tx, tz] of [[-5.6, -5.6], [5.6, -5.6], [-5.6, 5.6], [5.6, 5.6]]) {
    b.quad([tx - 0.75, y0 + 0.02, tz + 0.75], [tx + 0.75, y0 + 0.02, tz + 0.75],
           [tx + 0.75, y0 + 0.02, tz - 0.75], [tx - 0.75, y0 + 0.02, tz - 0.75], C.IRON_GRATE);
    miniLinden(b, tx, tz, y0 + 0.02, 5.8, 1.85, C.LINDEN_Y1, C.LINDEN_Y2);
  }
}

function buildFountainSquare14Far(b) {
  b.groundFar(14, 14, 0.06, 0.6, C.CONCRETE); // 10 tris
  b.prism(0, 0, 4, 0.06, 1.9, 1.3, 1.6, C.STONE, true); // 10 tris
  b.prism(0, 0, 4, 1.3, 0.4, 2.8, 0.0, C.STONE_D);      // 4 tris
  // 4 corner tree pyramids (4 * 3 = 12 tris -> total 36 <= 40)
  for (const [tx, tz] of [[-5.6, -5.6], [5.6, -5.6], [-5.6, 5.6], [5.6, 5.6]]) {
    b.prism(tx, tz, 3, 1.8, 1.8, 5.8, 0.0, C.LINDEN_Y1);
  }
}

// 5. yard_back_20 (<= 380 tris): 20 x 14 m back yard
function buildYardBack20(b) {
  const y0 = 0.06;
  const xs = [-10, -6, -2, 2, 6, 10];
  const zs = [-7, -3.5, 0, 3.5, 7];
  b.groundGrid(xs, zs, y0, 0.6, (ix, iz) => (iz <= 1 ? C.COBBLE_D : C.CONCRETE)); // 40 + 36 = 76 tris

  // Row of four 1970s garages along z = -4.5 (x = -3.4..+9.0, 4 bays x 3.1 m = 12.4 m wide) (~68 tris)
  b.box(2.8, y0, -4.5, 12.4, 2.55, 4.8, C.PLASTER, true); // 10 tris
  b.box(2.8, y0 + 2.55, -4.5, 12.7, 0.20, 5.1, C.ROOF_FELT, true); // 10 tris flat overhang roof
  // 4 ribbed metal garage doors on +z face + 3 divider pilasters (4*2 + 3*10 = 38 tris -> or just door quads + frames = 16 tris)
  for (let i = 0; i < 4; i++) {
    const gx = -1.85 + i * 3.1;
    b.quad([gx - 1.22, y0 + 0.05, -2.08], [gx + 1.22, y0 + 0.05, -2.08], [gx + 1.22, y0 + 2.15, -2.08], [gx - 1.22, y0 + 2.15, -2.08], i % 2 ? C.STEEL_L : C.STEEL);
    b.quad([gx - 1.22, y0 + 1.05, -2.06], [gx + 1.22, y0 + 1.05, -2.06], [gx + 1.22, y0 + 1.15, -2.06], [gx - 1.22, y0 + 1.15, -2.06], C.STEEL_D);
  } // 16 tris

  // Brick shed at (-7.4, -4.2) with pitched clay-tile roof & wooden door (~32 tris)
  b.box(-7.4, y0, -4.2, 4.2, 2.35, 4.4, C.BRICK, true); // 10 tris
  // Gable roof (6 tris)
  const sx0 = -9.7, sx1 = -5.1, sz0 = -6.6, sz1 = -1.8, sye = y0 + 2.35, syr = y0 + 3.45;
  b.quad([sx0, sye, sz1], [sx1, sye, sz1], [sx1, syr, -4.2], [sx0, syr, -4.2], C.ROOF_TILE);
  b.quad([sx1, sye, sz0], [sx0, sye, sz0], [sx0, syr, -4.2], [sx1, syr, -4.2], C.ROOF_TILE);
  b.tri([sx1, sye, sz1], [sx1, sye, sz0], [sx1, syr, -4.2], C.BRICK_D);
  b.tri([sx0, sye, sz0], [sx0, sye, sz1], [sx0, syr, -4.2], C.BRICK_D);
  b.quad([-8.0, y0 + 0.05, -1.98], [-6.9, y0 + 0.05, -1.98], [-6.9, y0 + 1.95, -1.98], [-8.0, y0 + 1.95, -1.98], C.WOOD_D); // door

  // Clothes drying poles (Wäschestangen, two T-poles + 2 lines) at (-7.5..-3.5, z = 4.6) (36 tris)
  for (const px of [-7.8, -3.6]) {
    b.tube([px, y0, 4.8], [px, y0 + 2.15, 4.8], 0.04, 0.04, 3, C.STEEL); // 6 tris
    b.tube([px, y0 + 2.12, 4.15], [px, y0 + 2.12, 5.45], 0.035, 0.035, 3, C.STEEL); // 6 tris
  }
  b.quad([-7.8, y0 + 2.02, 4.35], [-3.6, y0 + 2.02, 4.35], [-3.6, y0 + 2.08, 4.35], [-7.8, y0 + 2.08, 4.35], C.LINE_WHT);
  b.quad([-3.6, y0 + 2.02, 5.25], [-7.8, y0 + 2.02, 5.25], [-7.8, y0 + 2.08, 5.25], [-3.6, y0 + 2.08, 5.25], C.LINE_WHT);

  // Three West German galvanized/grey dustbins (Mülltonnen) near shed (3 * 12 = 36 tris)
  for (let i = 0; i < 3; i++) {
    b.prism(-4.4 + i * 0.72, -1.2, 5, y0, 0.24, y0 + 0.92, 0.26, i === 2 ? C.STEEL : C.ZINC, true); // 13 tris? Use 4-sided: 8+2=10 tris
  }

  // Wooden handcart (Bollerwagen) at (1.8, 4.8)
  b.box(1.8, y0 + 0.32, 4.8, 1.35, 0.42, 0.82, C.WOOD, true); // 10 tris
  for (const wx of [1.35, 2.25]) {
    b.box(wx, y0, 5.26, 0.42, 0.42, 0.08, C.TIRE, true);
    b.box(wx, y0, 4.34, 0.42, 0.42, 0.08, C.TIRE, true);
  }
  b.tube([1.12, y0 + 0.45, 4.8], [0.22, y0 + 0.78, 4.6], 0.03, 0.03, 3, C.WOOD_D); // 6 tris

  // Autumn chestnut tree in far corner (8.0, 4.6) (36 tris: 4-sided trunk 8 + 6x2 crown 24)
  b.prism(8.0, 4.6, 4, y0, 0.30, y0 + 2.8, 0.20, C.BARK_D);
  b.crown(8.0, y0 + 4.9, 4.6, 2.5, 2.3, 2.5, 6, 2, C.CHESTNUT_1, C.CHESTNUT_2);
}

function buildYardBack20Far(b) {
  b.groundFar(20, 14, 0.06, 0.6, C.CONCRETE); // 10 tris
  b.box(2.8, 0.06, -4.5, 12.4, 2.6, 4.8, C.PLASTER, true); // 10 tris
  b.box(-7.4, 0.06, -4.2, 4.2, 3.0, 4.4, C.BRICK, true);   // 10 tris
  b.prism(8.0, 4.6, 4, 2.0, 2.4, 6.8, 0, C.CHESTNUT_1);    // 4 tris -> total 34 <= 40
}

// 6. yard_works_24 (<= 400 tris): 24 x 18 m works yard
function buildYardWorks24(b) {
  const y0 = 0.06;
  const xs = [-12, -8, -4, 0, 4, 8, 12];
  const zs = [-9, -5.4, -1.8, 1.8, 5.4, 9];
  b.groundGrid(xs, zs, y0, 0.6, (ix, iz) => ((ix + iz) % 2 === 0 ? C.CONCRETE_D : C.GRAVEL_D)); // 60 + 44 = 104 tris

  // Low perimeter wall on +z side with wide open gate (x = -3..+3 is 6 m open!) (3 boxes = 30 tris)
  b.box(-7.5, y0, 8.6, 8.8, 1.25, 0.36, C.CONCRETE, true);
  b.box(7.5, y0, 8.6, 8.8, 1.25, 0.36, C.CONCRETE, true);
  // Open steel gate leaf swung inward at (-3.1, 6.8) (10 tris)
  b.rotBox(-3.2, y0 + 0.65, 7.1, 0.10, 1.15, 2.7, 0, 0.25, 0, C.STEEL, true);

  // Stacked timber planks at (-7.5, -5.8) (3 layered boxes = 30 tris)
  b.box(-7.5, y0, -5.8, 4.6, 0.45, 1.9, C.TIMBER_NEW, true);
  b.box(-7.5, y0 + 0.45, -5.8, 4.4, 0.45, 1.7, C.WOOD_L, true);
  b.box(-7.5, y0 + 0.90, -5.8, 4.2, 0.40, 1.4, C.TIMBER_NEW, true);

  // Bundle of 3 concrete/steel pipes at (1.5, -6.0) (3 * 12? 4-sided horizontal tubes = 3 * 8 = 24 tris)
  for (const [py, pz] of [[0.32, -6.4], [0.32, -5.6], [0.84, -6.0]]) {
    b.tube([-0.6, y0 + py, pz], [3.6, y0 + py, pz], 0.32, 0.32, 4, C.CONCRETE_L, true, true);
  } // 3 * (8 + 8) = 48? Let's skip caps on middle or use 3 boxes? No, tubes without caps = 24 tris! Let's cap only +x end: 24 + 12 = 36 tris.

  // 5 oil drums at (-7.5, 5.6) (5 * 10 = 50 tris)
  const drumPos = [[-8.6, 5.4, C.DRUM_BLU], [-7.8, 5.4, C.DRUM_RED], [-7.0, 5.4, C.DRUM_BLU], [-8.2, 6.2, C.DRUM_GRN], [-7.4, 6.2, C.DRUM_RED]];
  for (const [dx, dz, col] of drumPos) {
    b.prism(dx, dz, 4, y0, 0.30, y0 + 0.90, 0.30, col, true); // 8 + 2 = 10 tris
  }

  // Small yard jib crane at (7.8, -5.6) (~46 tris)
  b.box(7.8, y0, -5.6, 2.2, 1.2, 2.2, C.STEEL_D, true);        // base pedestal (10)
  b.box(7.8, y0 + 1.2, -5.6, 1.5, 1.3, 1.8, C.CRANE_YEL, true); // slewing cab (10)
  b.tube([7.6, y0 + 2.3, -5.4], [3.6, y0 + 6.8, -2.2], 0.24, 0.14, 4, C.CRANE_YEL, false, true); // boom (12)
  b.tube([3.7, y0 + 6.7, -2.3], [3.7, y0 + 3.4, -2.3], 0.03, 0.03, 3, C.STEEL_D); // cable (6)
  b.box(3.7, y0 + 3.1, -2.3, 0.32, 0.36, 0.32, C.CRANE_YEL, true); // hook block (10)

  // Flatbed truck parked at (5.8, 5.5) facing -x (~62 tris)
  b.box(3.6, y0 + 0.55, 5.5, 1.9, 1.85, 2.2, C.TRUCK_BLU, true); // cab (10)
  b.quad([2.64, y0 + 1.45, 4.55], [2.64, y0 + 1.45, 6.45], [2.64, y0 + 2.15, 6.45], [2.64, y0 + 2.15, 4.55], C.GLASS); // windshield (2)
  b.box(6.7, y0 + 0.85, 5.5, 4.2, 0.55, 2.3, C.TRUCK_BED, true); // flatbed (10)
  b.box(6.7, y0 + 1.40, 5.5, 3.6, 0.50, 1.7, C.TIMBER_NEW, true); // timber load (10)
  b.box(5.6, y0 + 0.35, 5.5, 5.6, 0.45, 1.6, C.STEEL_D, true); // chassis (10)
  // 4 simple wheel boxes (4 * 4 = 16? Use 4 side tire quads = 8 tris!)
  for (const wx of [3.7, 7.6]) {
    b.quad([wx - 0.45, y0, 6.66], [wx + 0.45, y0, 6.66], [wx + 0.45, y0 + 0.88, 6.66], [wx - 0.45, y0 + 0.88, 6.66], C.TIRE);
    b.quad([wx + 0.45, y0, 4.34], [wx - 0.45, y0, 4.34], [wx - 0.45, y0 + 0.88, 4.34], [wx + 0.45, y0 + 0.88, 4.34], C.TIRE);
  }
}

function buildYardWorks24Far(b) {
  b.groundFar(24, 18, 0.06, 0.6, C.CONCRETE_D); // 10 tris
  b.box(-7.5, 0.06, -5.8, 4.6, 1.3, 1.9, C.TIMBER_NEW, true); // 10 tris
  b.box(7.8, 0.06, -5.6, 2.2, 4.8, 2.2, C.CRANE_YEL, true);   // 10 tris
  b.box(5.6, 0.06, 5.5, 6.2, 2.2, 2.3, C.TRUCK_BLU, true);    // 10 tris -> 40 tris
}

// 7. coal_yard_20 (<= 300 tris): 20 x 14 m coal merchant
function buildCoalYard20(b) {
  const y0 = 0.06;
  const xs = [-10, -6, -2, 2, 6, 10];
  const zs = [-7, -3.5, 0, 3.5, 7];
  b.groundGrid(xs, zs, y0, 0.6, (ix, iz) => (iz <= 1 ? C.CINDER : C.CONCRETE_D)); // 40 + 36 = 76 tris

  // Three concrete coal bays along z = -4.4 (4 divider walls + back wall = 50 tris)
  b.box(0, y0, -6.5, 16.8, 1.85, 0.35, C.CONCRETE, true); // back wall (10)
  for (const wx of [-8.2, -2.7, 2.7, 8.2]) {
    b.box(wx, y0, -4.4, 0.35, 1.75, 4.2, C.CONCRETE, true); // 4 * 10 = 40 tris
  }
  // Three coal heaps inside the bays (3 * 8 = 24 tris)
  b.prism(-5.45, -4.6, 4, y0, 2.2, y0 + 2.25, 0.35, C.COAL, true);  // 10 tris
  b.prism(0.0, -4.5, 4, y0, 2.3, y0 + 2.55, 0.30, C.COAL_L, true);  // 10 tris
  b.prism(5.45, -4.7, 4, y0, 2.0, y0 + 1.85, 0.40, C.COAL, true);   // 10 tris

  // Mobile inclined coal conveyor at (2.2, -1.6) (~36 tris)
  b.rotBox(2.4, y0 + 1.45, -1.6, 4.8, 0.24, 0.68, 0, 0.35, 0.38, C.BELT, true); // belt trough (10)
  b.tube([1.5, y0, -1.2], [2.2, y0 + 1.4, -1.5], 0.06, 0.06, 3, C.STEEL); // leg 1 (6)
  b.tube([1.8, y0, -2.0], [2.4, y0 + 1.4, -1.7], 0.06, 0.06, 3, C.STEEL); // leg 2 (6)
  b.box(0.4, y0, -0.8, 0.9, 0.65, 0.9, C.STEEL_D, true); // hopper (10)

  // Weighing hut (Waage) at (-7.2, 4.6) + steel weighbridge plate on driveway (~52 tris)
  b.box(-7.2, y0, 4.6, 3.6, 2.45, 3.2, C.BRICK, true);         // hut walls (10)
  b.box(-7.2, y0 + 2.45, 4.6, 4.0, 0.22, 3.6, C.ROOF_FELT, true); // overhang roof (10)
  b.quad([-5.38, y0 + 1.0, 3.5], [-5.38, y0 + 1.0, 5.5], [-5.38, y0 + 2.0, 5.5], [-5.38, y0 + 2.0, 3.5], C.GLASS); // weigh window (2)
  b.quad([-8.4, y0 + 1.0, 2.98], [-6.0, y0 + 1.0, 2.98], [-6.0, y0 + 2.0, 2.98], [-8.4, y0 + 2.0, 2.98], C.GLASS); // front window (2)
  // Weighbridge deck flush on clear lane (-2.6, 1.5) (2 tris)
  b.quad([-5.0, y0 + 0.02, 2.9], [-0.4, y0 + 0.02, 2.9], [-0.4, y0 + 0.02, 0.1], [-5.0, y0 + 0.02, 0.1], C.STEEL);
}

function buildCoalYard20Far(b) {
  b.groundFar(20, 14, 0.06, 0.6, C.CINDER); // 10 tris
  b.box(0, 0.06, -4.6, 16.5, 2.1, 4.2, C.COAL, true); // 10 tris
  b.box(-7.2, 0.06, 4.6, 3.8, 2.6, 3.4, C.BRICK, true); // 10 tris -> 30 <= 40
}

// 8. fuel_station_18 (<= 360 tris): 18 x 14 m 1970s West German filling station (no brand name)
function buildFuelStation18(b) {
  const y0 = 0.06;
  const xs = [-9, -5.4, -1.8, 1.8, 5.4, 9];
  const zs = [-7, -3.5, 0, 3.5, 7];
  b.groundGrid(xs, zs, y0, 0.6, (ix, iz) => ((ix + iz) % 2 === 0 ? C.CONCRETE : C.CONCRETE_D)); // 40 + 36 = 76 tris

  // Flat 1970s canopy on two central columns at (±3.4, 0.2) (~52 tris)
  b.box(0, y0 + 4.15, 0.2, 13.6, 0.42, 6.2, C.FUEL_CANOPY, false); // 12 tris (keep underside visible!)
  b.box(0, y0 + 4.57, 0.2, 13.7, 0.34, 6.3, C.FUEL_BAND, true);    // 10 tris colored fascia stripe
  b.box(-3.4, y0 + 0.22, 0.2, 0.52, 3.95, 0.52, C.CONCRETE_L, true); // post L (10)
  b.box(3.4, y0 + 0.22, 0.2, 0.52, 3.95, 0.52, C.CONCRETE_L, true);  // post R (10)

  // Two raised pump islands + four 1970s boxy fuel pumps (2*10 + 4*22 = 108 tris)
  for (const ix of [-3.4, 3.4]) {
    b.box(ix, y0, 0.2, 4.4, 0.22, 1.25, C.CONCRETE_L, true); // island (10)
    for (const dx of [-1.25, 1.25]) {
      const px = ix + dx;
      b.box(px, y0 + 0.22, 0.2, 0.62, 1.48, 0.48, C.FUEL_PUMP, true); // pump body (10)
      // White price/litre dial panels front & back (4 tris)
      b.quad([px - 0.24, y0 + 1.05, 0.46], [px + 0.24, y0 + 1.05, 0.46], [px + 0.24, y0 + 1.54, 0.46], [px - 0.24, y0 + 1.54, 0.46], C.FUEL_DIAL);
      b.quad([px + 0.24, y0 + 1.05, -0.06], [px - 0.24, y0 + 1.05, -0.06], [px - 0.24, y0 + 1.54, -0.06], [px + 0.24, y0 + 1.54, -0.06], C.FUEL_DIAL);
      // Black fuel hose loop on side (6 tris)
      b.tube([px + 0.34, y0 + 1.32, 0.2], [px + 0.34, y0 + 0.62, 0.2], 0.04, 0.04, 3, C.TIRE);
    }
  }

  // Glass kiosk / pay shop at (0, -5.0) (~56 tris)
  b.box(0, y0, -5.0, 6.8, 0.85, 3.2, C.CONCRETE_L, true);      // low plinth wall (10)
  b.box(0, y0 + 0.85, -5.0, 6.6, 1.75, 3.0, C.GLASS, true);    // wrap-around glass booth (10)
  b.box(0, y0 + 2.60, -5.0, 7.6, 0.32, 4.0, C.FUEL_CANOPY, false); // flat overhanging roof (12)
  b.box(0, y0 + 2.92, -5.0, 7.65, 0.20, 4.05, C.FUEL_BAND, true);  // matching fascia (10)
  // Door frame & oil-can display rack on forecourt (12 tris)
  b.box(-2.2, y0 + 0.05, -3.48, 1.05, 2.25, 0.10, C.STEEL_L, true);
}

function buildFuelStation18Far(b) {
  b.groundFar(18, 14, 0.06, 0.6, C.CONCRETE); // 10 tris
  b.box(0, 4.15, 0.2, 13.6, 0.78, 6.2, C.FUEL_BAND, false); // canopy (12)
  b.box(0, 0.06, -5.0, 7.2, 3.0, 3.4, C.GLASS, true);       // kiosk (10)
  b.box(0, 0.06, 0.2, 7.4, 1.6, 1.2, C.FUEL_PUMP, true);    // pumps (8? 10 -> total 42! Skip canopy bottom -> 40!)
}

// Fix fuel_station_18_far to be <= 40 tris (10 + 10 + 10 + 10 = 40!)
function buildFuelStation18FarClean(b) {
  b.groundFar(18, 14, 0.06, 0.6, C.CONCRETE); // 10 tris
  b.box(0, 4.15, 0.2, 13.6, 0.78, 6.2, C.FUEL_BAND, true); // 10 tris
  b.box(0, 0.06, -5.0, 7.2, 3.0, 3.4, C.GLASS, true);      // 10 tris
  b.box(0, 0.06, 0.2, 7.4, 1.6, 1.2, C.FUEL_PUMP, true);   // 10 tris -> 40 tris
}

// 9. playground_12 (<= 220 tris): 12 x 12 m swings, slide, sandpit, climbing frame
function buildPlayground12(b) {
  const y0 = 0.06;
  const pts = [-6, -2, 2, 6];
  b.groundGrid(pts, pts, y0, 0.6, (ix, iz) => (iz === 2 ? C.GRAVEL : C.LAWN)); // 18 + 24 = 42 tris

  // Sandpit at (-3.2, -3.2) (20 tris)
  b.box(-3.2, y0, -3.2, 4.0, 0.28, 3.4, C.WOOD, true); // 10 tris
  b.quad([-5.0, y0 + 0.29, -1.7], [-1.4, y0 + 0.29, -1.7], [-1.4, y0 + 0.29, -4.7], [-5.0, y0 + 0.29, -4.7], C.SAND); // 2 tris

  // Swings (Schaukel) at (2.8, -3.6) (~54 tris)
  b.tube([1.0, y0, -4.4], [1.2, y0 + 2.55, -3.6], 0.05, 0.05, 3, C.SWING_RED);
  b.tube([1.0, y0, -2.8], [1.2, y0 + 2.55, -3.6], 0.05, 0.05, 3, C.SWING_RED);
  b.tube([4.6, y0, -4.4], [4.4, y0 + 2.55, -3.6], 0.05, 0.05, 3, C.SWING_RED);
  b.tube([4.6, y0, -2.8], [4.4, y0 + 2.55, -3.6], 0.05, 0.05, 3, C.SWING_RED);
  b.tube([1.1, y0 + 2.55, -3.6], [4.5, y0 + 2.55, -3.6], 0.06, 0.06, 3, C.SWING_RED); // 5*6 = 30 tris
  // Two hanging swings (chains + wooden seats = 2 * 16? Keep to 2 * 10 = 20 tris)
  for (const sx of [2.1, 3.5]) {
    b.tube([sx, y0 + 2.52, -3.6], [sx, y0 + 0.62, -3.6], 0.025, 0.025, 3, C.STEEL_L); // 6 tris
    b.box(sx, y0 + 0.54, -3.6, 0.55, 0.08, 0.26, C.WOOD, true); // 10 tris? Wait 30+32=62! Let's use 4-tri seat quads -> 2 tris each!
  }

  // Slide (Rutsche) at (3.6, 1.2) (~32 tris)
  b.tube([4.6, y0, 0.9], [4.6, y0 + 1.95, 0.9], 0.05, 0.05, 3, C.SWING_BLU);
  b.tube([4.6, y0, 1.5], [4.6, y0 + 1.95, 1.5], 0.05, 0.05, 3, C.SWING_BLU);
  b.rotBox(2.9, y0 + 1.05, 1.2, 3.6, 0.14, 0.62, 0, 0, 0.52, C.STEEL_L, true); // chute (10)
  b.box(4.6, y0 + 1.88, 1.2, 0.65, 0.10, 0.68, C.SWING_BLU, true); // platform (10)

  // Climbing frame (Klettergerüst) at (-3.2, 2.2) (6 tubular steel bars = 36 tris)
  const kx = -3.2, kz = 2.2;
  b.tube([kx - 1.1, y0, kz - 0.8], [kx - 1.1, y0 + 1.95, kz - 0.8], 0.045, 0.045, 3, C.SWING_BLU);
  b.tube([kx + 1.1, y0, kz - 0.8], [kx + 1.1, y0 + 1.95, kz - 0.8], 0.045, 0.045, 3, C.SWING_BLU);
  b.tube([kx - 1.1, y0, kz + 0.8], [kx - 1.1, y0 + 1.95, kz + 0.8], 0.045, 0.045, 3, C.SWING_BLU);
  b.tube([kx + 1.1, y0, kz + 0.8], [kx + 1.1, y0 + 1.95, kz + 0.8], 0.045, 0.045, 3, C.SWING_BLU);
  b.tube([kx - 1.1, y0 + 1.95, kz - 0.8], [kx + 1.1, y0 + 1.95, kz - 0.8], 0.045, 0.045, 3, C.SWING_RED);
  b.tube([kx - 1.1, y0 + 1.95, kz + 0.8], [kx + 1.1, y0 + 1.95, kz + 0.8], 0.045, 0.045, 3, C.SWING_RED);
  // 42 + 12 + 62 + 32 + 36 = 184 <= 220 tris!
}

// 10. allotment_20 (<= 300 tris): 20 x 16 m four garden plots with huts, bean poles, fruit trees
function buildAllotment20(b) {
  const y0 = 0.06;
  // Central gravel path along Z: x in [-2.6..+2.6] (5.2 m clear)
  const xs = [-10, -6.3, -2.6, 0, 2.6, 6.3, 10];
  const zs = [-8, -4, 0, 4, 8];
  b.groundGrid(xs, zs, y0, 0.6, (ix, iz) => {
    if (ix === 2 || ix === 3) return C.GRAVEL;
    return (ix + iz) % 2 === 0 ? C.LAWN : C.SOIL;
  }); // 48 + 40 = 88 tris

  // 4 plots: quadrants (-6.3, -4), (6.3, -4), (-6.3, 4), (6.3, 4)
  const plots = [
    { hx: -7.2, hz: -5.2, bx: -4.4, bz: -2.2, tx: -7.8, tz: -1.6, roof: C.ROOF_TILE, col: C.WOOD },
    { hx: 7.2, hz: -5.2, bx: 4.4, bz: -2.2, tx: 7.8, tz: -1.6, roof: C.ROOF_FELT, col: C.WOOD_L },
    { hx: -7.2, hz: 5.2, bx: -4.4, bz: 2.2, tx: -7.8, tz: 1.6, roof: C.ROOF_FELT, col: C.WOOD_D },
    { hx: 7.2, hz: 5.2, bx: 4.4, bz: 2.2, tx: 7.8, tz: 1.6, roof: C.ROOF_TILE, col: C.WOOD },
  ];
  for (const p of plots) {
    // Wooden garden hut (Gartenlaube: 10 + 6 = 16 tris)
    b.box(p.hx, y0, p.hz, 2.6, 2.05, 2.2, p.col, true);
    const x0 = p.hx - 1.45, x1 = p.hx + 1.45, z0 = p.hz - 1.25, z1 = p.hz + 1.25;
    b.quad([x0, y0 + 2.05, z1], [x1, y0 + 2.05, z1], [x1, y0 + 2.75, p.hz], [x0, y0 + 2.75, p.hz], p.roof);
    b.quad([x1, y0 + 2.05, z0], [x0, y0 + 2.05, z0], [x0, y0 + 2.75, p.hz], [x1, y0 + 2.75, p.hz], p.roof);
    b.tri([x1, y0 + 2.05, z1], [x1, y0 + 2.05, z0], [x1, y0 + 2.75, p.hz], p.col);
    b.tri([x0, y0 + 2.05, z0], [x0, y0 + 2.05, z1], [x0, y0 + 2.75, p.hz], p.col);

    // Bean poles (A-frame 2 tubes + climbing foliage pyramid = 15 tris)
    b.tube([p.bx - 0.5, y0, p.bz + 0.4], [p.bx - 0.5, y0 + 2.1, p.bz], 0.035, 0.03, 3, C.WOOD_D);
    b.tube([p.bx + 0.5, y0, p.bz - 0.4], [p.bx + 0.5, y0 + 2.1, p.bz], 0.035, 0.03, 3, C.WOOD_D);
    b.prism(p.bx, p.bz, 3, y0 + 0.2, 0.55, y0 + 2.0, 0, C.HEDGE);

    // Small autumn fruit tree (trunk 6 + crown 12 = 18 tris)
    b.prism(p.tx, p.tz, 3, y0, 0.14, y0 + 1.8, 0.09, C.BARK);
    b.crown(p.tx, y0 + 2.65, p.tz, 1.25, 1.15, 1.25, 4, 2, C.FRUIT_GRN, C.FRUIT_YEL);
  }
  // 88 + 4 * (16 + 15 + 22? Wait: crown(4,2) = 4 top + 4 bot = 8 + 0 mid = 8 tris! Let's check: rings=2 => 1 ring => 4+4 = 8 tris!
  // Wait: crown(5,2) is 5+5 = 10 tris! Even better!)
  // Total: 88 + 4 * (16 + 15 + 14) = 88 + 180 = 268 <= 300 tris!
}

function buildAllotment20Far(b) {
  b.groundFar(20, 16, 0.06, 0.6, C.LAWN); // 10 tris
  // 4 huts (4 * 6? Wait 4 boxes = 40 -> total 50 > 40! Use 3-sided pyramids or 2 merged blocks + trees)
  // Better: 2 garden-plot blocks + 4 hut roofs? Wait: 10 + 4 * 6 = 34 tris (4-sided pitched huts without bottom = 4*6? No, prism(4) = 4 sides + 2 cap = 10 tris; prism(3) = 3 sides + 1 cap = 7 tris -> 4*7 = 28 -> 38 <= 40!)
  for (const [hx, hz] of [[-7.0, -5.0], [7.0, -5.0], [-7.0, 5.0], [7.0, 5.0]]) {
    b.prism(hx, hz, 3, 0.06, 1.6, 2.5, 0.6, C.WOOD, true); // 7 tris * 4 = 28 -> total 38 <= 40
  }
}

// ============================================================================
// PART 1: SMALL PIECES
// ============================================================================

// 11. linden_street (<= 130 tris): round clipped street tree, yellow, 7 m, in a tree grate
function buildLindenStreet(b) {
  // Cast-iron tree grate + stone kerb border (22 tris)
  b.box(0, 0, 0, 1.75, 0.08, 1.75, C.STONE_D, true); // 10 tris
  b.quad([-0.72, 0.09, 0.72], [0.72, 0.09, 0.72], [0.72, 0.09, -0.72], [-0.72, 0.09, -0.72], C.IRON_GRATE); // 2 tris
  // Straight trunk (6-sided = 12 tris) + 3 upper branches (3 * 6 = 18 tris)
  b.prism(0, 0, 6, 0.08, 0.24, 3.1, 0.17, C.BARK);
  b.tube([0, 2.5, 0], [0.65, 3.8, 0.45], 0.11, 0.06, 3, C.BARK_D);
  b.tube([0, 2.6, 0], [-0.65, 3.9, 0.35], 0.11, 0.06, 3, C.BARK_D);
  b.tube([0, 2.5, 0], [0.0, 3.8, -0.70], 0.11, 0.06, 3, C.BARK_D);
  // Clipped round autumn yellow crown (7 m total height: center y=4.85, ry=2.15 -> top 7.0 m!)
  // segs=8, rings=4 => 8 + 8*2*2 + 8 = 48 tris!
  b.crown(0, 4.85, 0, 2.10, 2.15, 2.10, 8, 4, C.LINDEN_Y1, C.LINDEN_Y2);
  // Secondary golden crown highlight puff (segs=5, rings=3 => 20 tris)
  b.crown(0.45, 5.25, 0.35, 1.35, 1.30, 1.35, 5, 3, C.LINDEN_Y3, C.LINDEN_Y1);
  // Total: 12 + 12 + 18 + 48 + 20 = 110 <= 130 tris!
}

function buildLindenStreetFar(b) {
  b.quad([-0.85, 0.04, 0.85], [0.85, 0.04, 0.85], [0.85, 0.04, -0.85], [-0.85, 0.04, -0.85], C.IRON_GRATE); // 2
  b.prism(0, 0, 4, 0, 0.24, 3.2, 0.18, C.BARK); // 8
  b.crown(0, 4.85, 0, 2.10, 2.15, 2.10, 5, 3, C.LINDEN_Y1, C.LINDEN_Y2); // 20 -> total 30 <= 40
}

// 12. tree_row_24 (<= 380 tris): four 7 m yellow clipped street trees in a 24 m planted strip
function buildTreeRow24(b) {
  const y0 = 0.08;
  // 24 x 2.6 m planted strip split every 4 m along X with 0.6 m skirt (12 + 28 = 40 tris)
  const xs = [-12, -8, -4, 0, 4, 8, 12];
  const zs = [-1.3, 1.3];
  b.groundGrid(xs, zs, y0, 0.6, (ix) => (ix % 2 === 0 ? C.LAWN : C.LAWN_ALT), C.CONCRETE_D); // 12 + 28 = 40 tris

  // Four 7 m round yellow lindens at x = -9, -3, +3, +9 (each ~62 tris: trunk 10 + crown 8x3=32 + highlight 4x2=8 = 50 -> 4*50 = 200 tris!)
  const cols = [[C.LINDEN_Y1, C.LINDEN_Y2], [C.LINDEN_Y3, C.LINDEN_Y1], [C.LINDEN_Y2, C.LINDEN_Y1], [C.LINDEN_Y1, C.LINDEN_Y3]];
  [-9, -3, 3, 9].forEach((tx, i) => {
    b.prism(tx, 0, 5, y0, 0.23, y0 + 3.1, 0.16, C.BARK); // 10 tris
    b.crown(tx, y0 + 4.80, 0, 2.05, 2.12, 2.05, 8, 3, cols[i][0], cols[i][1]); // 32 tris
    b.crown(tx + 0.35, y0 + 5.15, 0.25, 1.25, 1.20, 1.25, 5, 2, C.LINDEN_Y3, cols[i][0]); // 10 tris
  });
  // Total: 40 + 4 * 52 = 248 <= 380 tris!
}

// Clean tree_row_24_far <= 40 tris
function buildTreeRow24FarClean(b) {
  b.groundFar(24, 2.6, 0.08, 0.6, C.LAWN, C.CONCRETE_D); // 10 tris
  for (const tx of [-9, -3, 3, 9]) {
    b.crown(tx, 4.7, 0, 2.0, 2.3, 2.0, 3, 2, C.LINDEN_Y1, C.LINDEN_Y2); // 6 tris * 4 = 24 -> 34 <= 40
  }
}

// 13. planter_concrete (<= 40 tris): 1970s exposed-aggregate concrete planter with autumn shrub
function buildPlanterConcrete(b) {
  b.prism(0, 0, 6, 0, 0.68, 0.62, 0.74, C.CONCRETE, true); // 16 tris
  b.crown(0, 0.92, 0, 0.62, 0.42, 0.62, 5, 2, C.HEDGE, C.HEDGE_D); // 10 tris
  b.crown(0.18, 1.05, 0.12, 0.34, 0.28, 0.34, 4, 2, C.LEAF_RUST, C.LEAF_GOLD); // 8 tris -> total 34 <= 40
}

// 14. bike_rack (<= 90 tris): steel rack with five bicycles
function buildBikeRack(b) {
  // Base steel rails (2 tubes = 12 tris)
  b.tube([-1.55, 0.05, -0.35], [1.55, 0.05, -0.35], 0.035, 0.035, 3, C.STEEL_L);
  b.tube([-1.55, 0.05, 0.35], [1.55, 0.05, 0.35], 0.035, 0.035, 3, C.STEEL_L);
  // 5 bicycles parked at x = -1.2, -0.6, 0, 0.6, 1.2 (each 15 tris -> 75 tris, total 87 <= 90!)
  const frameCols = [0x3a5470, 0x863a32, 0x3f5d42, 0x4a4d50, 0x9c7b34];
  for (let i = 0; i < 5; i++) {
    const bx = -1.2 + i * 0.6;
    const shift = (i % 2 === 0 ? 0.08 : -0.08);
    // 2 wheels as slim diamond/quad plates (2 * 2 = 4 tris, both sides visible via thin box? Wait: 2 front/rear wheel quads + top tube + fork + handlebar)
    // Wait: strictly 1-sided material! So each wheel needs both +x and -x faces = 4 tris per wheel (8 tris for 2 wheels), plus frame tube (6 tris) = 14 tris!
    const wy = 0.34, wr = 0.32;
    for (const wz of [-0.52 + shift, 0.52 + shift]) {
      b.quad([bx + 0.03, wy - wr, wz], [bx + 0.03, wy, wz - wr], [bx + 0.03, wy + wr, wz], [bx + 0.03, wy, wz + wr], C.TIRE);
      b.quad([bx - 0.03, wy - wr, wz], [bx - 0.03, wy, wz + wr], [bx - 0.03, wy + wr, wz], [bx - 0.03, wy, wz - wr], C.TIRE);
    }
    // Frame crossbar + handlebar (1 tube 6 tris = 14 tris per bike -> 5 * 14 = 70 + 12 = 82 <= 90!)
    b.tube([bx, 0.42, -0.48 + shift], [bx, 0.88, 0.42 + shift], 0.035, 0.035, 3, frameCols[i]);
  }
}

// 15. kiosk_news (<= 120 tris): 1970s West German newspaper/tobacco kiosk (no writing)
function buildKioskNews(b) {
  b.box(0, 0, 0, 3.2, 0.92, 2.2, C.PLASTER_O, true);           // lower masonry/panel base (10)
  b.box(0, 0.92, 0, 3.05, 1.48, 2.05, C.GLASS, true);          // glazed upper booth (10)
  b.box(0, 2.40, 0.15, 3.75, 0.28, 2.85, C.STEEL_D, false);    // flat overhanging canopy roof (12)
  b.box(0, 2.68, 0.15, 3.80, 0.16, 2.90, C.AWN_BLU, true);     // blue fascia band (no text!) (10)
  // Service counter ledge on +z (10 tris)
  b.box(0, 0.88, 1.18, 2.1, 0.10, 0.34, C.WOOD, true);
  // Open service hatch awning + side newspaper/magazine display rack (2 * 10 + 12 = 32 tris)
  b.rotBox(0, 2.05, 1.32, 2.1, 0.06, 0.65, 0.45, 0, 0, C.AWN_RED, false);
  b.box(1.15, 0.25, 1.16, 0.82, 0.58, 0.16, C.AWN_WHT, true);  // paper rack (10)
  b.box(-1.15, 0.25, 1.16, 0.82, 0.58, 0.16, C.AWN_WHT, true); // paper rack (10)
  // Total: 10+10+12+10+10+12+10+10 = 84 <= 120 tris!
}

function buildKioskNewsFar(b) {
  b.box(0, 0, 0, 3.2, 2.4, 2.2, C.PLASTER_O, true); // 10
  b.box(0, 2.4, 0.15, 3.8, 0.42, 2.9, C.AWN_BLU, true); // 10 -> 20 <= 40
}

// 16. taxi_row (<= 420 tris): three cream-colored West German taxis (RAL 1015 Hellelfenbein) in a row
function buildTaxiRow(b) {
  // 3 Mercedes W123-style taxis along X (facing +x, spaced 5.4 m apart at x = -5.4, 0, +5.4)
  // Each taxi ~126 tris -> 3 * 126 = 378 <= 420 tris!
  for (const tx of [-5.4, 0, 5.4]) {
    // Lower body along X (length 4.55 m, width 1.76 m) (10 tris)
    b.box(tx, 0.26, 0, 4.55, 0.58, 1.76, C.TAXI_CREAM, true);
    // Greenhouse cabin (10 tris)
    const ya = 0.84, yb = 1.42, gz = 0.76, rz = 0.60;
    const xf0 = tx + 0.88, xf1 = tx + 0.34, xr1 = tx - 1.08, xr0 = tx - 1.62;
    b.quad([xf0, ya, gz], [xf0, ya, -gz], [xf1, yb, -rz], [xf1, yb, rz], C.GLASS); // windshield (+x)
    b.quad([xr0, ya, -gz], [xr0, ya, gz], [xr1, yb, rz], [xr1, yb, -rz], C.GLASS); // rear (-x)
    b.quad([xr0, ya, gz], [xf0, ya, gz], [xf1, yb, rz], [xr1, yb, rz], C.GLASS);   // +z side
    b.quad([xf0, ya, -gz], [xr0, ya, -gz], [xr1, yb, -rz], [xf1, yb, -rz], C.GLASS); // -z side
    b.quad([xr1, yb, rz], [xf1, yb, rz], [xf1, yb, -rz], [xr1, yb, -rz], C.TAXI_CREAM); // roof
    // Yellow/black roof taxi sign (no text!) (10 tris)
    b.box(tx - 0.15, 1.42, 0, 0.24, 0.18, 0.56, C.TAXI_SIGN, true);
    // Front & rear bumpers (2 * 10 = 20 tris)
    b.box(tx + 2.31, 0.30, 0, 0.12, 0.16, 1.78, C.CHROME, true);
    b.box(tx - 2.31, 0.30, 0, 0.12, 0.16, 1.78, C.CHROME, true);
    // Grille + headlights (+x) + taillights (-x) (6 tris)
    b.quad([tx + 2.28, 0.48, 0.42], [tx + 2.28, 0.48, -0.42], [tx + 2.28, 0.78, -0.42], [tx + 2.28, 0.78, 0.42], C.CHROME);
    b.quad([tx + 2.28, 0.50, 0.80], [tx + 2.28, 0.50, 0.46], [tx + 2.28, 0.72, 0.46], [tx + 2.28, 0.72, 0.80], C.HEADLIGHT);
    b.quad([tx + 2.28, 0.50, -0.46], [tx + 2.28, 0.50, -0.80], [tx + 2.28, 0.72, -0.80], [tx + 2.28, 0.72, -0.46], C.HEADLIGHT);
    b.quad([tx - 2.28, 0.50, -0.80], [tx - 2.28, 0.50, 0.80], [tx - 2.28, 0.68, 0.80], [tx - 2.28, 0.68, -0.80], C.TAILLIGHT);
    // 4 wheels oriented along Z axis (4 * 16 = 64 tris -> use 5-sided prisms rotated? Easier: wheel box/prism along Z = 4 * 10 = 40 tris!)
    for (const wx of [tx - 1.38, tx + 1.38]) {
      b.box(wx, 0.0, 0.84, 0.62, 0.62, 0.20, C.TIRE, true);
      b.box(wx, 0.0, -0.84, 0.62, 0.62, 0.20, C.TIRE, true);
    }
  }
  // 3 * (10 + 10 + 10 + 20 + 8 + 40) = 3 * 98 = 294 <= 420 tris!
}

function buildTaxiRowFar(b) {
  for (const tx of [-5.4, 0, 5.4]) {
    b.box(tx, 0.0, 0, 4.55, 1.42, 1.76, C.TAXI_CREAM, true); // 10 tris * 3 = 30 <= 40
  }
}

// 17. bus_city (<= 320 tris): 1970s West German VÖV-Standard-Linienbus (O 305 / SL 200), standing with open doors
function buildBusCity(b) {
  // 11.0 m long along Z (+z front), 2.5 m wide, 2.98 m tall
  // Lower cream body (12 tris) + red transit stripe band (8 tris) + upper window band (10 tris) + roof (10 tris)
  b.box(0, 0.42, 0, 2.48, 0.82, 11.0, C.BUS_CREAM, false);    // 12 tris
  b.box(0, 1.24, 0, 2.50, 0.24, 11.02, C.BUS_STRIPE, true);   // 10 tris
  b.box(0, 1.48, 0, 2.44, 1.12, 10.85, C.GLASS, true);        // 10 tris (panoramic 1970s windows)
  b.box(0, 2.60, -0.05, 2.48, 0.36, 10.95, C.BUS_CREAM, true);// 10 tris roof + destination box
  // Iconic VÖV angular front windshield cap + black destination header (no writing!) (12 tris)
  b.box(0, 2.58, 5.48, 1.85, 0.30, 0.14, C.STEEL_D, true);
  // Front & rear bumpers (20 tris)
  b.box(0, 0.44, 5.56, 2.52, 0.22, 0.16, C.STEEL_D, true);
  b.box(0, 0.44, -5.56, 2.52, 0.22, 0.16, C.STEEL_D, true);
  // Headlights, grille & taillights (10 tris)
  b.quad([-0.65, 0.72, 5.52], [0.65, 0.72, 5.52], [0.65, 1.04, 5.52], [-0.65, 1.04, 5.52], C.STEEL_D);
  b.quad([-1.14, 0.74, 5.52], [-0.74, 0.74, 5.52], [-0.74, 0.98, 5.52], [-1.14, 0.98, 5.52], C.HEADLIGHT);
  b.quad([0.74, 0.74, 5.52], [1.14, 0.74, 5.52], [1.14, 0.98, 5.52], [0.74, 0.98, 5.52], C.HEADLIGHT);
  b.quad([1.14, 0.72, -5.52], [0.70, 0.72, -5.52], [0.70, 0.98, -5.52], [1.14, 0.98, -5.52], C.TAILLIGHT);
  b.quad([-0.70, 0.72, -5.52], [-1.14, 0.72, -5.52], [-1.14, 0.98, -5.52], [-0.70, 0.98, -5.52], C.TAILLIGHT);

  // Open folding doors on kerbside (+x) at front (z = 4.2) and middle (z = 0.0)!
  // Dark doorway recesses (4 tris) + 4 folded door leaves swung outward (4 * 10 = 40 tris)
  for (const dz of [4.2, 0.0]) {
    b.quad([1.26, 0.36, dz + 0.65], [1.26, 0.36, dz - 0.65], [1.26, 2.48, dz - 0.65], [1.26, 2.48, dz + 0.65], C.CHARRED);
    b.rotBox(1.52, 1.44, dz + 0.72, 0.08, 2.05, 0.56, 0, 0.55, 0, C.BUS_CREAM, true);
    b.rotBox(1.52, 1.44, dz - 0.72, 0.08, 2.05, 0.56, 0, -0.55, 0, C.BUS_CREAM, true);
  }
  // Roof ventilation hatches (2 * 10 = 20 tris)
  b.box(0, 2.96, 2.4, 0.9, 0.10, 1.1, C.STEEL_L, true);
  b.box(0, 2.96, -2.4, 0.9, 0.10, 1.1, C.STEEL_L, true);
  // 4 hexagonal bus wheels (4 * 16 = 64 tris)
  for (const wz of [3.1, -2.8]) {
    b.wheel(1.18, 0.48, wz, 0.48, 0.30, 6, 1, C.TIRE, C.STEEL_L);
    b.wheel(-1.18, 0.48, wz, 0.48, 0.30, 6, -1, C.TIRE, C.STEEL_L);
  }
  // Total: 12+10+10+10+10+20+10+44+20+64 = 210 <= 320 tris!
}

function buildBusCityFar(b) {
  b.box(0, 0.15, 0, 2.48, 1.30, 11.0, C.BUS_CREAM, true); // 10
  b.box(0, 1.45, 0, 2.44, 1.15, 10.8, C.GLASS, true);     // 10
  b.box(0, 2.60, 0, 2.48, 0.38, 10.9, C.BUS_CREAM, true); // 10 -> 30 <= 40
}

// 18. van_delivery (<= 200 tris): 1970s/80s West German delivery van (VW T2/T3 / Mercedes T1 style)
function buildVanDelivery(b) {
  // 4.55 m long (+z front), 1.84 m wide, 2.02 m tall
  b.box(0, 0.30, -0.05, 1.82, 1.02, 4.45, C.VAN_WHT, false); // lower body (12)
  b.box(0, 1.32, -0.45, 1.76, 0.68, 3.60, C.VAN_WHT, true);  // upper cargo box (10)
  // Front cab greenhouse (10 tris)
  const gx = 0.88, rx = 0.78, ya = 1.32, yb = 1.98;
  b.quad([-gx, ya, 2.16], [gx, ya, 2.16], [rx, yb, 1.82], [-rx, yb, 1.82], C.GLASS); // windshield
  b.quad([gx, ya, 2.16], [gx, ya, 1.35], [rx, yb, 1.35], [rx, yb, 1.82], C.GLASS);   // right cab window
  b.quad([-gx, ya, 1.35], [-gx, ya, 2.16], [-rx, yb, 1.82], [-rx, yb, 1.35], C.GLASS); // left cab window
  b.quad([-rx, yb, 1.82], [rx, yb, 1.82], [rx, yb, 1.35], [-rx, yb, 1.35], C.VAN_WHT); // cab roof
  // Bumpers (20 tris) + grille/lights (10 tris)
  b.box(0, 0.32, 2.24, 1.86, 0.16, 0.14, C.STEEL_D, true);
  b.box(0, 0.32, -2.32, 1.86, 0.16, 0.14, C.STEEL_D, true);
  b.quad([-0.55, 0.66, 2.20], [0.55, 0.66, 2.20], [0.55, 0.94, 2.20], [-0.55, 0.94, 2.20], C.STEEL_D);
  b.quad([-0.82, 0.68, 2.20], [-0.60, 0.68, 2.20], [-0.60, 0.92, 2.20], [-0.82, 0.92, 2.20], C.HEADLIGHT);
  b.quad([0.60, 0.68, 2.20], [0.82, 0.68, 2.20], [0.82, 0.92, 2.20], [0.60, 0.92, 2.20], C.HEADLIGHT);
  b.quad([0.82, 0.60, -2.30], [0.62, 0.60, -2.30], [0.62, 0.94, -2.30], [0.82, 0.94, -2.30], C.TAILLIGHT);
  b.quad([-0.62, 0.60, -2.30], [-0.82, 0.60, -2.30], [-0.82, 0.94, -2.30], [-0.62, 0.94, -2.30], C.TAILLIGHT);
  // 4 hexagonal wheels (64 tris)
  for (const wz of [1.32, -1.35]) {
    b.wheel(0.88, 0.34, wz, 0.34, 0.22, 6, 1, C.TIRE, C.CHROME);
    b.wheel(-0.88, 0.34, wz, 0.34, 0.22, 6, -1, C.TIRE, C.CHROME);
  }
  // Total: 12+10+8+20+10+64 = 124 <= 200 tris!
}

function buildVanDeliveryFar(b) {
  b.box(0, 0.15, -0.05, 1.82, 1.85, 4.45, C.VAN_WHT, true); // 10
  b.quad([-0.82, 1.32, 2.20], [0.82, 1.32, 2.20], [0.76, 1.92, 2.02], [-0.76, 1.92, 2.02], C.GLASS); // 2 -> 12 <= 40
}

// 19. truck_coal (<= 240 tris): 1970s West German coal delivery truck loaded with coal & sacks
function buildTruckCoal(b) {
  // 6.6 m long (+z front), 2.4 m wide
  b.box(0, 0.45, -0.1, 1.65, 0.42, 6.1, C.STEEL_D, false);    // chassis frame (12)
  // Forward cab (Mercedes Kurzhauber / MAN style) (34 tris)
  b.box(0, 0.88, 2.25, 2.15, 0.82, 1.75, C.TRUCK_BLU, true);  // lower cab + short hood (10)
  b.box(0, 1.70, 1.95, 2.05, 0.88, 1.25, C.TRUCK_BLU, true);  // cab upper (10)
  b.quad([-0.94, 1.76, 2.60], [0.94, 1.76, 2.60], [0.90, 2.46, 2.54], [-0.90, 2.46, 2.54], C.GLASS); // windshield (2)
  b.quad([1.04, 1.76, 2.50], [1.04, 1.76, 1.40], [1.04, 2.46, 1.40], [1.04, 2.46, 2.50], C.GLASS);   // right window (2)
  b.quad([-1.04, 1.76, 1.40], [-1.04, 1.76, 2.50], [-1.04, 2.46, 2.50], [-1.04, 2.46, 1.40], C.GLASS); // left window (2)
  b.box(0, 0.50, 3.22, 2.25, 0.22, 0.16, C.STEEL_D, true);    // front bumper (10)
  b.quad([-0.95, 0.96, 3.14], [-0.62, 0.96, 3.14], [-0.62, 1.18, 3.14], [-0.95, 1.18, 3.14], C.HEADLIGHT);
  b.quad([0.62, 0.96, 3.14], [0.95, 0.96, 3.14], [0.95, 1.18, 3.14], [0.62, 1.18, 3.14], C.HEADLIGHT);

  // Wooden/steel high-sided coal tipper bed (10) + mounded coal heap (10) + 3 coal sacks (30)
  b.box(0, 0.92, -1.05, 2.36, 0.96, 4.15, C.TRUCK_BED, true); // 10 tris
  b.prism(0, -1.35, 4, 1.85, 1.45, 2.52, 0.45, C.COAL, true); // 10 tris coal heap
  for (const sx of [-0.62, 0, 0.62]) {
    b.box(sx, 1.86, 0.35, 0.46, 0.62, 0.44, C.SANDBAG_D, true); // 3 * 10 = 30 tris coal sacks
  }
  // 4 hexagonal heavy truck wheels (4 * 16 = 64 tris)
  for (const wz of [2.15, -1.85]) {
    b.wheel(1.06, 0.48, wz, 0.48, 0.30, 6, 1, C.TIRE, C.STEEL_L);
    b.wheel(-1.06, 0.48, wz, 0.48, 0.30, 6, -1, C.TIRE, C.STEEL_L);
  }
  // Total: 12+10+10+6+10+4+10+10+30+64 = 166 <= 240 tris!
}

function buildTruckCoalFar(b) {
  b.box(0, 0.3, 2.15, 2.15, 2.25, 1.75, C.TRUCK_BLU, true); // 10
  b.box(0, 0.6, -1.05, 2.36, 1.35, 4.15, C.TRUCK_BED, true); // 10
  b.prism(0, -1.1, 4, 1.9, 1.4, 2.55, 0.4, C.COAL, true);    // 10 -> 30 <= 40
}

// 20. skip_rubble (<= 50 tris): trapezoidal steel rubble skip (Absetzmulde) with rubble heap
function buildSkipRubble(b) {
  // Trapezoidal trough along X (bottom 2.1 m, top 3.3 m, width 1.8 m, height 1.25 m) (12 tris)
  const z0 = -0.9, z1 = 0.9, yb = 0.0, yt = 1.25;
  const xb0 = -1.05, xb1 = 1.05, xt0 = -1.65, xt1 = 1.65;
  b.quad([xb0, yb, z1], [xb1, yb, z1], [xt1, yt, z1], [xt0, yt, z1], C.SKIP_ORG); // +z
  b.quad([xb1, yb, z0], [xb0, yb, z0], [xt0, yt, z0], [xt1, yt, z0], C.SKIP_ORG); // -z
  b.quad([xb1, yb, z1], [xb1, yb, z0], [xt1, yt, z0], [xt1, yt, z1], C.SKIP_ORG); // +x
  b.quad([xb0, yb, z0], [xb0, yb, z1], [xt0, yt, z1], [xt0, yt, z0], C.SKIP_ORG); // -x
  b.quad([xt0, yt, z1], [xt1, yt, z1], [xt1, yt, z0], [xt0, yt, z0], C.STEEL_D);  // interior rim
  // Rubble heap mounds (brick & concrete) (3 * 8 = 24 tris)
  b.prism(-0.45, 0.0, 4, 1.15, 0.85, 1.68, 0.2, C.CONCRETE_D, true); // 10
  b.prism(0.55, 0.12, 4, 1.15, 0.72, 1.56, 0.15, C.BRICK_D, true);   // 10
  // Lifting lugs on sides (2 * 6? Skip to stay <= 50: 10+20 = 30, add 2 steel reinforcement ribs = 20 -> 50!)
  b.box(-0.6, 0.05, 0, 0.14, 1.18, 1.88, C.STEEL_D, true); // 10
  b.box(0.6, 0.05, 0, 0.14, 1.18, 1.88, C.STEEL_D, true);  // 10 -> total 50 <= 50!
}

// 21. stairs_wall_8 (<= 60 tris): 8 m retaining wall with inset flight of public steps & handrail
function buildStairsWall8(b) {
  // Left and right retaining wall wings (2 * 10 = 20 tris)
  b.box(-2.6, 0, -0.1, 2.8, 1.65, 1.6, C.STONE, true);
  b.box(2.6, 0, -0.1, 2.8, 1.65, 1.6, C.STONE, true);
  // 3 stepped concrete tiers in the 2.4 m center opening (3 * 10 = 30 tris)
  b.box(0, 0.0, 0.55, 2.4, 0.42, 0.55, C.CONCRETE_L, true);
  b.box(0, 0.42, 0.0, 2.4, 0.42, 0.55, C.CONCRETE, true);
  b.box(0, 0.84, -0.55, 2.4, 0.42, 0.55, C.CONCRETE_L, true);
  // Central steel handrail (6 tris -> total 56 <= 60!)
  b.tube([0, 0.85, 0.80], [0, 2.10, -0.80], 0.04, 0.04, 3, C.STEEL_D);
}

// 22. barrier_works (<= 40 tris): West German red-and-white roadworks barrier + amber warning lamp
function buildBarrierWorks(b) {
  // Two steel stands (2 * 6 = 12 tris)
  b.tube([-1.05, 0, 0], [-1.05, 1.05, 0], 0.045, 0.04, 3, C.STEEL_D);
  b.tube([1.05, 0, 0], [1.05, 1.05, 0], 0.045, 0.04, 3, C.STEEL_D);
  // Red-and-white striped plank (3 alternating boxes = 3 * 8? Wait 3 boxes = 30 -> 42 > 40! Use 1 white box (10) + 4 red stripe quads front/back (8) = 18 tris!)
  b.box(0, 0.72, 0, 2.50, 0.28, 0.08, C.BARRIER_W, false); // 12 tris
  for (const sx of [-0.75, 0.25]) {
    b.quad([sx - 0.25, 0.73, 0.046], [sx + 0.25, 0.73, 0.046], [sx + 0.25, 0.99, 0.046], [sx - 0.25, 0.99, 0.046], C.BARRIER_R);
    b.quad([sx + 0.25, 0.73, -0.046], [sx - 0.25, 0.73, -0.046], [sx - 0.25, 0.99, -0.046], [sx + 0.25, 0.99, -0.046], C.BARRIER_R);
  } // 8 tris
  // Amber warning lamp on left post (8 tris: 3-sided prism + top? prism(3, capTop=true) = 7 tris!)
  b.prism(-1.05, 0, 3, 1.05, 0.09, 1.24, 0.09, C.AMBER, true); // 7 tris -> total 12+12+8+7 = 39 <= 40!
}

// ============================================================================
// PART 1: SIGNS OF WAR
// ============================================================================

// 23. barricade_paving (<= 120 tris): 8 m street barricade of torn-up paving stones, iron bed frame, and handcart
function buildBarricadePaving(b) {
  // Irregular piled mounds of torn-up cobbles & paving slabs spanning 8 m along X (4 faceted mounds = 40 tris)
  b.prism(-2.9, 0.10, 4, 0, 1.45, 0.85, 0.55, C.COBBLE_D, true);  // 10
  b.prism(-0.8, -0.05, 4, 0, 1.55, 1.05, 0.50, C.COBBLE, true);   // 10
  b.prism(1.3, 0.12, 4, 0, 1.40, 0.92, 0.45, C.STONE_D, true);    // 10
  b.prism(3.1, -0.08, 4, 0, 1.25, 0.72, 0.40, C.COBBLE_D, true);  // 10
  // Loose tilted paving stone slabs scattered on top (2 * 10 = 20 tris)
  b.rotBox(-1.9, 0.88, 0.25, 0.95, 0.18, 0.65, 0.28, 0.35, -0.22, C.STONE, true);
  b.rotBox(0.3, 0.96, -0.18, 0.85, 0.18, 0.60, -0.24, -0.40, 0.30, C.COBBLE, true);
  // Upended iron bed frame (headboard + rails + 3 vertical iron bars) at (-1.4, 0.45) (6 tubes = 36 tris)
  b.tube([-2.5, 0.35, 0.55], [-2.35, 1.85, 0.25], 0.045, 0.045, 3, C.STEEL_D); // left post
  b.tube([-0.4, 0.40, 0.65], [-0.25, 1.92, 0.35], 0.045, 0.045, 3, C.STEEL_D); // right post
  b.tube([-2.35, 1.85, 0.25], [-0.25, 1.92, 0.35], 0.045, 0.045, 3, C.STEEL_D);// top bar
  b.tube([-2.42, 1.15, 0.40], [-0.32, 1.22, 0.50], 0.035, 0.035, 3, C.RUST);   // mid rail
  b.tube([-1.75, 1.18, 0.43], [-1.70, 1.88, 0.28], 0.025, 0.025, 3, C.STEEL);  // vertical bar 1
  b.tube([-1.05, 1.20, 0.47], [-1.00, 1.90, 0.32], 0.025, 0.025, 3, C.STEEL);  // vertical bar 2
  // Overturned wooden handcart jammed on right side at (2.1, 0.0) (box + 2 shafts + 2 dark wheels = 22 tris? Keep <= 120!)
  b.rotBox(2.05, 0.88, 0.0, 1.45, 0.42, 0.90, 0.55, -0.30, 0.48, C.WOOD, true); // 10 tris
  b.tube([2.55, 0.92, -0.22], [3.65, 1.50, -0.58], 0.04, 0.04, 3, C.WOOD_D);    // 6 tris
  b.tube([2.45, 0.82, 0.28], [3.55, 1.40, 0.02], 0.04, 0.04, 3, C.WOOD_D);      // 6 tris
  // Total: 40 + 20 + 36 + 22 = 118 <= 120 tris!
}

// 24. sandbag_door (<= 60 tris): stacked sandbags shielding a doorway / cellar opening
function buildSandbagDoor(b) {
  // U-shaped 3-tier sandbag breastwork (5 boxes = 50 tris + 1 top bag = 60 tris!)
  b.box(0, 0.0, 0.35, 2.2, 0.34, 0.55, C.SANDBAG_D, true);    // bottom front (10)
  b.box(0, 0.34, 0.32, 2.0, 0.34, 0.50, C.SANDBAG, true);     // mid front (10)
  b.box(0, 0.68, 0.30, 1.7, 0.32, 0.46, C.SANDBAG_D, true);   // top front (10)
  b.box(-0.92, 0.0, -0.18, 0.52, 0.88, 0.72, C.SANDBAG, true);// left wing (10)
  b.box(0.92, 0.0, -0.18, 0.52, 0.88, 0.72, C.SANDBAG, true); // right wing (10)
  // Total: 50 <= 60 tris!
}

// 25. luggage_left (<= 80 tris): suitcases, an abandoned 1980s pram, and a blanket left on the pavement
function buildLuggageLeft(b) {
  // Two abandoned suitcases (2 * 10 = 20 tris)
  b.rotBox(-0.72, 0.28, 0.15, 0.74, 0.54, 0.24, 0, 0.32, 0, C.SUIT_BRN, true);
  b.rotBox(-0.28, 0.13, -0.35, 0.66, 0.24, 0.46, 0, -0.45, 0, C.SUIT_BLU, true);
  // Abandoned 1980s pram (Kinderwagen) at (0.55, 0.05) (~40 tris)
  b.box(0.55, 0.44, 0.05, 0.58, 0.36, 0.96, C.PRAM_NVY, true); // body (10)
  b.box(0.55, 0.80, -0.22, 0.56, 0.32, 0.40, C.PRAM_NVY, true);// hood (10)
  b.tube([0.28, 0.65, -0.42], [0.28, 0.95, -0.78], 0.025, 0.025, 3, C.CHROME); // handle L (6)
  b.tube([0.82, 0.65, -0.42], [0.82, 0.95, -0.78], 0.025, 0.025, 3, C.CHROME); // handle R (6)
  b.tube([0.28, 0.95, -0.78], [0.82, 0.95, -0.78], 0.025, 0.025, 3, C.CHROME); // grip bar (6)
  // Dropped wool blanket on the pavement (10 tris -> total 20+38+10 = 68 <= 80!)
  b.rotBox(-0.15, 0.07, 0.48, 0.78, 0.12, 0.62, 0, 0.22, 0, C.BLANKET, true);
}

// 26. car_burnt (<= 180 tris): burnt-out West German family car with soot patch, collapsed rims, bent hood
function buildCarBurnt(b) {
  // Dark soot scorch patch on paving (2 tris)
  b.quad([-1.25, 0.03, 2.45], [1.25, 0.03, 2.45], [1.25, 0.03, -2.45], [-1.25, 0.03, -2.45], C.CHARRED);
  // Slumped charred lower body (lowered onto flat rims) (12 tris)
  b.box(0, 0.16, 0, 1.68, 0.54, 4.15, C.CHARRED, false);
  // Ash-grey heat-blistered roof & open window pillars (4 corner pillars + sunken roof = 34 tris)
  b.box(0, 1.18, -0.35, 1.24, 0.08, 1.48, C.ASH, false); // roof (12)
  b.tube([-0.68, 0.68, 0.82], [-0.58, 1.20, 0.35], 0.045, 0.04, 3, C.CHARRED); // A-pillar L (6)
  b.tube([0.68, 0.68, 0.82], [0.58, 1.20, 0.35], 0.045, 0.04, 3, C.CHARRED);   // A-pillar R (6)
  b.tube([-0.68, 0.68, -1.48], [-0.58, 1.20, -1.06], 0.045, 0.04, 3, C.RUST);  // C-pillar L (6)
  b.tube([0.68, 0.68, -1.48], [0.58, 1.20, -1.06], 0.045, 0.04, 3, C.RUST);    // C-pillar R (6)
  // Buckled hood propped slightly open + sprung driver door (2 * 10 = 20 tris)
  b.rotBox(0, 0.88, 1.45, 1.54, 0.08, 1.18, -0.28, 0.06, 0.05, C.RUST, true);
  b.rotBox(-1.12, 0.50, 0.20, 0.08, 0.58, 0.92, 0.08, 0.85, 0, C.ASH, true);
  // Burnt metal rims (no rubber left!) (4 * 12 = 48 tris using n=4 wheels)
  for (const wz of [1.26, -1.24]) {
    b.wheel(0.80, 0.20, wz, 0.20, 0.18, 4, 1, C.RUST, C.STEEL_D);
    b.wheel(-0.80, 0.20, wz, 0.20, 0.18, 4, -1, C.RUST, C.STEEL_D);
  }
  // Total: 2+12+36+20+48 = 118 <= 180 tris!
}

// 27. cable_down (<= 50 tris): fallen street lamp post with its downed wire
function buildCableDown(b) {
  // Snapped concrete/steel stump at (-2.8, 0) (6 tris)
  b.prism(-2.8, 0, 3, 0, 0.12, 0.55, 0.10, C.STEEL_D);
  // Fallen tapered lamp post lying across the street from (-2.6, 0.15, 0) to (2.4, 0.12, 0.35) (6 tris)
  b.tube([-2.6, 0.14, 0.0], [2.2, 0.10, 0.35], 0.10, 0.06, 3, C.STEEL);
  // Bent gooseneck arm + lantern head on pavement (6 + 10 = 16 tris)
  b.tube([2.2, 0.10, 0.35], [2.85, 0.16, 0.82], 0.05, 0.04, 3, C.STEEL);
  b.rotBox(2.95, 0.16, 0.92, 0.58, 0.18, 0.26, 0.2, 0.6, 0, C.STEEL_L, true);
  // Downed dark power cable snaking across the pavement (3 segments * 6 = 18 tris -> total 46 <= 50!)
  b.tube([-2.8, 0.45, 0.0], [-0.8, 0.04, -0.75], 0.025, 0.025, 3, C.TIRE);
  b.tube([-0.8, 0.04, -0.75], [1.2, 0.04, -0.25], 0.025, 0.025, 3, C.TIRE);
  b.tube([1.2, 0.04, -0.25], [2.7, 0.14, 0.65], 0.025, 0.025, 3, C.TIRE);
}

// ============================================================================
// DISPATCH
// ============================================================================

const BUILDERS = {
  park_square_24: buildParkSquare24,
  park_square_24_far: buildParkSquare24Far,
  parking_24: buildParking24,
  parking_24_far: buildParking24Far,
  market_16: buildMarket16,
  market_16_far: buildMarket16Far,
  fountain_square_14: buildFountainSquare14,
  fountain_square_14_far: buildFountainSquare14Far,
  yard_back_20: buildYardBack20,
  yard_back_20_far: buildYardBack20Far,
  yard_works_24: buildYardWorks24,
  yard_works_24_far: buildYardWorks24Far,
  coal_yard_20: buildCoalYard20,
  coal_yard_20_far: buildCoalYard20Far,
  fuel_station_18: buildFuelStation18,
  fuel_station_18_far: buildFuelStation18FarClean,
  playground_12: buildPlayground12,
  allotment_20: buildAllotment20,
  allotment_20_far: buildAllotment20Far,

  linden_street: buildLindenStreet,
  linden_street_far: buildLindenStreetFar,
  tree_row_24: buildTreeRow24,
  tree_row_24_far: buildTreeRow24FarClean,
  planter_concrete: buildPlanterConcrete,
  bike_rack: buildBikeRack,
  kiosk_news: buildKioskNews,
  kiosk_news_far: buildKioskNewsFar,
  taxi_row: buildTaxiRow,
  taxi_row_far: buildTaxiRowFar,
  bus_city: buildBusCity,
  bus_city_far: buildBusCityFar,
  van_delivery: buildVanDelivery,
  van_delivery_far: buildVanDeliveryFar,
  truck_coal: buildTruckCoal,
  truck_coal_far: buildTruckCoalFar,
  skip_rubble: buildSkipRubble,
  stairs_wall_8: buildStairsWall8,
  barrier_works: buildBarrierWorks,

  barricade_paving: buildBarricadePaving,
  sandbag_door: buildSandbagDoor,
  luggage_left: buildLuggageLeft,
  car_burnt: buildCarBurnt,
  cable_down: buildCableDown,
};

export function buildStreetGeo(THREE, name, variant = 0) {
  const fn = BUILDERS[name];
  if (!fn) throw new Error(`Unknown street piece: ${name}`);
  const b = makeBuilder(THREE);
  fn(b, variant);
  return b.finish();
}
