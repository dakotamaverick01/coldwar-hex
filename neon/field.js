/* Engineers and field camps (Autumn Forge, Hof Gap 1985).
   Contract: handoff/NEON_FIELD_BRIEF.md. Preview in neon/field.html.
   buildFieldGeo(THREE, name) -> one BufferGeometry with position, normal, color (no uv), facing +z.
   Metres, y up, ground at y = 0, outward-wound faces, muted greyed 1985 palette. */

export const FIELD_LIMITS = {
  // Part 1: Bridges and crossing gear
  avlb: 900,
  avlb_folded: 260,
  avlb_span: 300,
  mtu20: 850,
  mtu20_folded: 220,
  mtu20_span: 260,
  ribbon_bay: 140,
  ribbon_ramp: 140,
  pmp_bay: 140,
  pmp_ramp: 140,
  bridge_boat: 220,
  pontoon_truck_us: 600,
  pontoon_truck_su: 650,
  // Part 2: Obstacles and engineer vehicles
  mine_patch: 120,
  mine_sign: 60,
  wire_coil: 160,
  lane_marker: 20,
  road_crater: 160,
  log_crib: 140,
  abatis: 260,
  dragon_steel: 60,
  shaft_cover: 24,
  beam_barrier: 90,
  cev: 1000,
  imr: 1000,
  minelayer_su: 900,
  line_charge: 260,
  // Part 3: Field camps
  command_tent: 180,
  gp_tent: 120,
  aid_station: 200,
  ambulance_us: 600,
  fuel_point: 220,
  ammo_point: 260,
  antenna_mast: 90,
  water_trailer: 180,
  staff_tent: 160,
  field_kitchen: 260,
  radio_van: 600,
  fuel_truck_su: 600,
  ammo_stack_su: 160,
  antenna_mast_su: 90,
  latrine: 40,
  sandbag_arc: 140,
  foxhole_cover: 70,
  net_large: 160,
  // Part 4: Civilians leaving
  loaded_car: 260,
  loaded_van: 260,
  tractor_trailer: 420,
  coach: 420,
  police_van: 300,
  fire_engine: 600,
  cart: 90,
  suitcases: 50,
};

export const FIELD_NAMES = Object.keys(FIELD_LIMITS);

// Muted, greyed 1985 military & field colors
const C = {
  US_OD: 0x4d553f,
  US_OD_DARK: 0x3b4230,
  US_ALUM: 0x6c7268,
  US_DECK: 0x4b4f48,
  SU_GRN: 0x45523b,
  SU_GRN_DARK: 0x333e2b,
  SU_DECK: 0x3e4439,
  TENT_US: 0x565d46,
  TENT_SU: 0x5c5b43,
  SANDBAG: 0x8a7e63,
  SANDBAG_D: 0x736850,
  NET_CAMO: 0x455039,
  BLADDER: 0x333732,
  STEEL: 0x4a4f52,
  STEEL_DARK: 0x303437,
  TRACK: 0x262624,
  RUBBER: 0x232423,
  HUB: 0x42473b,
  GLASS: 0x222c32,
  WOOD: 0x62503e,
  WOOD_DARK: 0x493b2d,
  RUST: 0x5d4335,
  EARTH: 0x564c3d,
  EARTH_DARK: 0x3b342a,
  ASPHALT: 0x3a3b3c,
  FOLIAGE: 0x3e4b34,
  YELLOW_M: 0x9c863e,
  ORANGE_M: 0x9a5832,
  RED_M: 0x823730,
  WHITE_M: 0xbcbab0,
  CAR_BEIGE: 0x9e957e,
  CAR_BLUE: 0x4e606e,
  POL_GRN: 0x365942,
  FIRE_RED: 0x8e2f28,
  BLUE_LIGHT: 0x345c8a,
  LUG_BRN: 0x5f4734,
  LUG_TAN: 0x8c7b60,
  LUG_BLU: 0x46525e,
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

  // Outward-wound axis-aligned box from y0 to y0 + sy
  function box(cx, y0, cz, sx, sy, sz, hex, skipBottom = false) {
    const x0 = cx - sx / 2, x1 = cx + sx / 2, y1 = y0 + sy, z0 = cz - sz / 2, z1 = cz + sz / 2;
    quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], hex); // +z
    quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], hex); // -z
    quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], hex); // +x
    quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], hex); // -x
    quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], hex); // +y
    if (!skipBottom) quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], hex); // -y
  }

  // Outward-wound rotated box centered at (cx, cy, cz)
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
    quad(p[0], p[1], p[2], p[3], hex); // +z
    quad(p[5], p[4], p[7], p[6], hex); // -z
    quad(p[1], p[5], p[6], p[2], hex); // +x
    quad(p[4], p[0], p[3], p[7], hex); // -x
    quad(p[3], p[2], p[6], p[7], hex); // +y
    quad(p[4], p[5], p[1], p[0], hex); // -y
  }

  // Outward-wound trapezoidal prism extruded along X (width sx centered at cx),
  // 4-point (z, y) profile given in counter-clockwise order in (z, y) -> outward on +x, -x, and perimeter!
  function extrudeX(cx, sx, zyPts, hex) {
    const x0 = cx - sx / 2, x1 = cx + sx / 2;
    const n = zyPts.length;
    // Ensure zyPts is CCW in (z, y): signed area > 0
    let area = 0;
    for (let i = 0; i < n; i++) {
      const a = zyPts[i], b = zyPts[(i + 1) % n];
      area += a[0] * b[1] - b[0] * a[1];
    }
    const pts = area >= 0 ? zyPts : zyPts.slice().reverse();
    // Perimeter quads: for CCW in (z, y), edge (a -> b) has outward normal in (y, z) = (dy, -dz)
    // Cross( (0, dy, dz), (+1, 0, 0) ) = (0, dz, -dy) -> inward; so Cross( (+1,0,0), (0,dy,dz) ) = (0, -dz, dy) -> wait:
    // Let's check: a=(0,0), b=(1,0), c=(1,1) in (z,y): bottom edge a->b has dz=+1, dy=0, outward is (0, -1, 0).
    // p00=(x0, y0, z0), p10=(x1, y0, z0), p11=(x1, y1, z1), p01=(x0, y1, z1).
    // (p10-p00) x (p01-p00) = (1,0,0) x (0, dy, dz) = (0, -dz, dy). For dz=+1, dy=0 -> (0, -1, 0) OUTWARD!
    for (let i = 0; i < n; i++) {
      const a = pts[i], b = pts[(i + 1) % n];
      quad([x0, a[1], a[0]], [x1, a[1], a[0]], [x1, b[1], b[0]], [x0, b[1], b[0]], hex);
    }
    // End caps (+x and -x)
    for (let i = 1; i < n - 1; i++) {
      const p0 = pts[0], p1 = pts[i], p2 = pts[i + 1];
      // +x face: normal (+1, 0, 0). In (y, z), (0, dy1, dz1) x (0, dy2, dz2) = (dy1*dz2 - dz1*dy2, 0, 0) = (-area, 0, 0)
      // So reverse order for +x: (p0, p2, p1) -> (+1, 0, 0)!
      tri([x1, p0[1], p0[0]], [x1, p2[1], p2[0]], [x1, p1[1], p1[0]], hex);
      // -x face: normal (-1, 0, 0): (p0, p1, p2)
      tri([x0, p0[1], p0[0]], [x0, p1[1], p1[0]], [x0, p2[1], p2[0]], hex);
    }
  }

  // Outward-wound cylinder along X (for wheels, rollers, drums)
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
      // +x cap & -x cap
      tri([x1, cy, cz], p10, p11, hex);
      tri([x0, cy, cz], p01, p00, hex);
    }
  }

  // Outward-wound cylinder along Y (vertical cupolas, drums, masts)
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

  // Outward-wound wheel helper (tire + recessed hub)
  function wheel(cx, cy, cz, r, w, n = 8, tireHex = C.RUBBER, hubHex = C.HUB) {
    cylX(cx, cy, cz, r, w, n, tireHex);
    cylX(cx, cy, cz, r * 0.52, w + 0.04, n, hubHex);
  }

  function finish() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    return g;
  }

  return { tri, quad, box, rotBox, extrudeX, cylX, cylY, wheel, finish };
}

// ---------------- Part 1: Bridges and crossing gear ----------------

// M60A1 AVLB (Armored Vehicle Launched Bridge) carrier without its bridge (~6.95 m x 3.63 m)
// Pivot point for avlb_folded: [0, 1.45, 3.25] (front launching outrigger trunnion)
function buildAvlb(b) {
  // Lower hull + sloped glacis (M60 cast nose profile)
  b.extrudeX(0, 2.38, [
    [-3.35, 0.55], [2.45, 0.55], [3.42, 1.18], [2.85, 1.72], [-3.25, 1.72], [-3.48, 1.15],
  ], C.US_OD);
  // Sponsons / track fenders
  for (const s of [-1, 1]) {
    b.box(s * 1.48, 1.28, -0.05, 0.66, 0.36, 6.72, C.US_OD_DARK);
    // Track run envelope (low-poly outward-wound loop)
    b.extrudeX(s * 1.48, 0.58, [
      [-2.85, 0.0], [2.72, 0.0], [3.28, 0.72], [3.12, 1.26], [-3.12, 1.26], [-3.28, 0.72],
    ], C.TRACK);
    // 6 road wheels + drive sprocket + idler (6-sided for tight tri budget)
    for (let i = 0; i < 6; i++) {
      const wz = -2.35 + i * 0.94;
      b.cylX(s * 1.52, 0.36, wz, 0.34, 0.54, 6, C.HUB);
    }
    b.cylX(s * 1.52, 0.82, -2.95, 0.32, 0.56, 6, C.STEEL_DARK);
    b.cylX(s * 1.52, 0.82, 2.95, 0.30, 0.56, 6, C.STEEL_DARK);
  }
  // Turretless deck fairing, driver & commander hatches
  b.box(0, 1.72, -0.25, 2.2, 0.34, 3.8, C.US_OD);
  b.cylY(-0.55, 2.06, 0.85, 0.36, 0.34, 0.24, 6, C.US_OD_DARK);
  b.cylY(0.55, 2.06, 0.55, 0.38, 0.36, 0.26, 6, C.US_OD_DARK);
  // Rear engine louvres & exhaust grille
  b.box(0, 1.74, -2.65, 2.1, 0.14, 1.2, C.STEEL_DARK);
  // Front hydraulic launching boom, trunnion arms & stabilizing outrigger blade (+z)
  for (const s of [-1, 1]) {
    b.box(s * 1.02, 1.05, 3.35, 0.34, 0.95, 0.88, C.US_OD_DARK);
    b.rotBox(s * 1.02, 1.75, 2.35, 0.26, 0.28, 2.1, -0.35, 0, 0, C.STEEL);
    // Rear bridge support cradle
    b.box(s * 1.15, 1.72, -2.95, 0.32, 0.62, 0.55, C.STEEL);
  }
  // Hydraulic outrigger crossbeam
  b.box(0, 0.72, 3.65, 2.48, 0.42, 0.36, C.US_OD_DARK);
}

// AVLB scissors bridge folded on top of carrier: 9.75 m long, 3.99 m wide, two 1.75 m treadways
// Pivot point: [0, 1.45, 3.25] (matches avlb front launching trunnion)
function buildAvlbFolded(b) {
  const tw = 1.75, gap = 0.49;
  const cxOff = (tw + gap) * 0.5; // 1.12 m -> outer width 3.99 m
  const L = 9.75;
  for (const s of [-1, 1]) {
    // Lower half folded deck (resting at y = 2.18)
    b.extrudeX(s * cxOff, tw, [
      [-L / 2, 2.18], [L / 2, 2.18], [L / 2, 2.68], [L / 2 - 1.3, 2.86], [-L / 2 + 0.4, 2.86], [-L / 2, 2.52],
    ], C.US_ALUM);
    // Upper folded half inverted on top (y = 2.92..3.64)
    b.extrudeX(s * cxOff, tw, [
      [-L / 2, 2.92], [L / 2, 2.92], [L / 2 - 0.35, 3.58], [-L / 2 + 1.25, 3.58], [-L / 2, 3.22],
    ], C.US_OD);
    // Center scissor hinge pin boss at front (+z)
    b.cylX(s * cxOff, 2.88, L / 2 - 0.15, 0.32, tw + 0.12, 6, C.STEEL);
  }
  // Cross bracing ties between the two treadways
  for (const z of [-3.6, -1.2, 1.2, 3.6]) {
    b.box(0, 2.36, z, gap + 0.1, 0.28, 0.28, C.STEEL_DARK);
    b.box(0, 3.12, z, gap + 0.1, 0.28, 0.28, C.STEEL_DARK);
  }
}

// AVLB scissors bridge laid down: 19.19 m long, spans 18.28 m, 3.99 m wide, two 1.75 m treadways
function buildAvlbSpan(b) {
  const tw = 1.75, gap = 0.49;
  const cxOff = (tw + gap) * 0.5;
  const hL = 19.19 * 0.5; // 9.595 m
  for (const s of [-1, 1]) {
    // Main aluminum box-girder treadway with tapered end ramps and deeper mid-span scissor truss
    b.extrudeX(s * cxOff, tw, [
      [-hL, 0.0], [-hL + 2.4, -0.55], [0, -0.82], [hL - 2.4, -0.55], [hL, 0.0],
      [hL - 1.6, 0.36], [-hL + 1.6, 0.36],
    ], C.US_ALUM);
    // Dark non-slip roadway deck strip on top
    b.box(s * cxOff, 0.36, 0, tw - 0.16, 0.06, 15.8, C.US_DECK);
    // Low side curb rails
    b.box(s * (cxOff + tw / 2 - 0.07), 0.36, 0, 0.14, 0.16, 16.0, C.US_OD);
  }
  // Cross-ties between treadways & center hinge pin
  for (const z of [-6.8, -3.4, 0, 3.4, 6.8]) {
    b.box(0, -0.18, z, gap + 0.12, 0.26, 0.32, C.STEEL_DARK);
  }
  b.cylX(0, -0.25, 0, 0.24, 3.96, 6, C.STEEL);
}

// Soviet MTU-20 bridge layer on T-55 hull (~6.04 m x 3.27 m)
// Pivot point for mtu20_folded: [0, 1.38, 2.85] (front launching boom pivot)
function buildMtu20(b) {
  // T-55 low hull profile
  b.extrudeX(0, 2.12, [
    [-2.95, 0.48], [2.15, 0.48], [3.02, 1.02], [2.18, 1.48], [-2.95, 1.48],
  ], C.SU_GRN);
  for (const s of [-1, 1]) {
    b.box(s * 1.32, 1.08, -0.05, 0.58, 0.28, 5.95, C.SU_GRN_DARK);
    b.extrudeX(s * 1.32, 0.56, [
      [-2.52, 0.0], [2.42, 0.0], [2.95, 0.65], [2.80, 1.08], [-2.82, 1.08], [-2.95, 0.65],
    ], C.TRACK);
    // T-55 5 road wheels with distinctive gap between wheel 1 and wheel 2
    for (const wz of [-2.12, -1.25, -0.38, 0.49, 1.72]) {
      b.cylX(s * 1.35, 0.38, wz, 0.37, 0.52, 6, C.HUB);
    }
    b.cylX(s * 1.35, 0.72, -2.65, 0.28, 0.54, 6, C.STEEL_DARK);
    b.cylX(s * 1.35, 0.72, 2.65, 0.28, 0.54, 6, C.STEEL_DARK);
  }
  // Low armored crew compartment + hatches
  b.box(0, 1.48, 0.35, 1.92, 0.38, 2.6, C.SU_GRN);
  b.cylY(-0.48, 1.86, 0.72, 0.34, 0.32, 0.22, 6, C.SU_GRN_DARK);
  b.cylY(0.48, 1.86, 0.35, 0.34, 0.32, 0.22, 6, C.SU_GRN_DARK);
  // Front hydraulic cantilever bridge launching frame & rear support brackets
  for (const s of [-1, 1]) {
    b.box(s * 0.96, 1.0, 2.95, 0.3, 0.78, 0.75, C.SU_GRN_DARK);
    b.rotBox(s * 0.96, 1.62, 1.9, 0.22, 0.24, 1.95, -0.32, 0, 0, C.STEEL);
    b.box(s * 1.04, 1.48, -2.65, 0.28, 0.56, 0.45, C.STEEL);
  }
  b.box(0, 0.82, 3.22, 2.18, 0.34, 0.32, C.SU_GRN_DARK);
}

// MTU-20 bridge folded on top of carrier (~11.6 m long with tucked end ramps)
// Pivot point: [0, 1.38, 2.85]
function buildMtu20Folded(b) {
  const tw = 1.24, gap = 0.82; // total width 3.30 m
  const cxOff = (tw + gap) * 0.5;
  const hL = 5.8;
  for (const s of [-1, 1]) {
    // Main central span riding on hull roof (y = 2.04..2.72)
    b.box(s * cxOff, 2.04, 0, tw, 0.68, hL * 2, C.SU_GRN);
    // Folded front & rear end ramps tucked underneath the main span ends
    b.rotBox(s * cxOff, 1.88, hL - 1.35, tw - 0.08, 0.36, 2.7, 0.16, 0, 0, C.SU_GRN_DARK);
    b.rotBox(s * cxOff, 1.88, -hL + 1.35, tw - 0.08, 0.36, 2.7, -0.16, 0, 0, C.SU_GRN_DARK);
  }
  for (const z of [-4.2, -1.4, 1.4, 4.2]) {
    b.box(0, 2.18, z, gap + 0.1, 0.24, 0.28, C.STEEL_DARK);
  }
}

// MTU-20 bridge laid down (20.0 m long, 3.30 m wide)
function buildMtu20Span(b) {
  const tw = 1.24, gap = 0.82;
  const cxOff = (tw + gap) * 0.5;
  const hL = 10.0; // exact 20.0 m
  for (const s of [-1, 1]) {
    b.extrudeX(s * cxOff, tw, [
      [-hL, 0.0], [-hL + 3.2, -0.68], [hL - 3.2, -0.68], [hL, 0.0],
      [hL - 2.0, 0.32], [-hL + 2.0, 0.32],
    ], C.SU_GRN);
    b.box(s * cxOff, 0.32, 0, tw - 0.14, 0.06, 15.8, C.SU_DECK);
    b.box(s * (cxOff + tw / 2 - 0.06), 0.32, 0, 0.12, 0.16, 16.0, C.SU_GRN_DARK);
  }
  for (const z of [-7.0, -3.5, 0, 3.5, 7.0]) {
    b.box(0, -0.22, z, gap + 0.12, 0.24, 0.3, C.STEEL_DARK);
  }
}

// US Ribbon Bridge (IFB) middle bay afloat: 6.70 m along z (flush ends at ±3.35 m), 8.10 m wide
function buildRibbonBay(b) {
  const L = 6.70;
  // 2 inner roadway pontoons + 2 outer tapered bow pontoons (flush along z = ±3.35)
  b.box(0, 0.0, 0, 4.3, 0.82, L, C.US_OD);
  b.box(0, 0.82, 0, 4.1, 0.08, L, C.US_DECK, true); // roadway deck
  for (const s of [-1, 1]) {
    // Side curb rail
    b.box(s * 2.12, 0.82, 0, 0.18, 0.22, L, C.US_OD_DARK, true);
    // Outer bow pontoon
    b.box(s * 3.05, 0.06, 0, 1.85, 0.72, L, C.US_OD);
    // Outer bow wedge cap
    b.box(s * 3.98, 0.32, 0, 0.22, 0.44, L, C.US_ALUM, true);
  }
  // Interlocking deck coupler lugs at flush ends
  for (const sz of [-1, 1]) {
    for (const sx of [-1.8, 1.8]) {
      b.box(sx, 0.65, sz * (L / 2 - 0.16), 0.32, 0.22, 0.32, C.STEEL, true);
    }
  }
}

// US Ribbon Bridge end ramp section: joins flush at z = -3.35, tapers to bank at z = +3.35
function buildRibbonRamp(b) {
  const hL = 3.35;
  // Main tapered ramp roadway (flush at -hL, slopes down to 0 at +hL)
  b.extrudeX(0, 4.3, [
    [-hL, 0.0], [hL, 0.0], [hL, 0.14], [-hL, 0.88],
  ], C.US_OD);
  // Dark roadway tread
  b.extrudeX(0, 4.0, [
    [-hL, 0.84], [hL, 0.12], [hL, 0.18], [-hL, 0.90],
  ], C.US_DECK);
  // Outer tapered bow pontoons
  for (const s of [-1, 1]) {
    b.extrudeX(s * 3.05, 1.85, [
      [-hL, 0.06], [hL - 0.6, 0.04], [hL - 0.6, 0.28], [-hL, 0.78],
    ], C.US_OD_DARK);
    // Hydraulic ramp-lift posts near -hL
    b.box(s * 2.12, 0.78, -hL + 0.55, 0.22, 0.72, 0.22, C.STEEL);
  }
}

// Soviet PMP pontoon middle bay afloat: 6.75 m along z (flush at ±3.375), 8.1 m wide (6.5 m roadway)
function buildPmpBay(b) {
  const L = 6.75;
  // Wide 6.5 m steel roadway deck across inner & outer folded pontoons
  b.box(0, 0.0, 0, 6.5, 0.86, L, C.SU_GRN);
  b.box(0, 0.86, 0, 6.2, 0.07, L, C.SU_DECK);
  for (const s of [-1, 1]) {
    // Wheel guide curbs
    b.box(s * 3.16, 0.86, 0, 0.18, 0.22, L, C.SU_GRN_DARK);
    // Outer sloped pontoon bow cheek
    b.box(s * 3.65, 0.14, 0, 0.82, 0.64, L, C.SU_GRN_DARK);
  }
  for (const sz of [-1, 1]) {
    for (const sx of [-2.4, 2.4]) {
      b.box(sx, 0.68, sz * (L / 2 - 0.16), 0.3, 0.22, 0.32, C.STEEL);
    }
  }
}

// Soviet PMP bank/end ramp section: flush at z = -3.375, tapers to bank at z = +3.375
function buildPmpRamp(b) {
  const hL = 3.375;
  b.extrudeX(0, 6.5, [
    [-hL, 0.0], [hL, 0.0], [hL, 0.14], [-hL, 0.90],
  ], C.SU_GRN);
  b.extrudeX(0, 6.1, [
    [-hL, 0.86], [hL, 0.12], [hL, 0.18], [-hL, 0.92],
  ], C.SU_DECK);
  for (const s of [-1, 1]) {
    b.extrudeX(s * 3.62, 0.78, [
      [-hL, 0.12], [hL - 0.8, 0.06], [hL - 0.8, 0.32], [-hL, 0.78],
    ], C.SU_GRN_DARK);
  }
}

// Bridge erection / pusher boat (~8.2 m long, 2.5 m wide, twin push knees at +z)
function buildBridgeBoat(b) {
  // Flat-bottomed boat hull with angled bow (+z)
  b.extrudeX(0, 2.45, [
    [-4.05, 0.0], [2.85, 0.0], [4.05, 0.55], [4.05, 1.02], [-4.05, 0.95],
  ], C.US_OD);
  // Deck coaming & gunwale trim
  b.box(0, 0.95, -0.35, 2.38, 0.16, 7.1, C.US_OD_DARK);
  // Two vertical rubber-faced push knees at bow (+z)
  for (const s of [-1, 1]) {
    b.box(s * 0.78, 0.45, 4.18, 0.32, 1.35, 0.38, C.STEEL_DARK);
    b.box(s * 0.78, 0.52, 4.38, 0.24, 1.22, 0.12, C.RUBBER);
  }
  // Low open-back helm console & windscreen + radar/light mast
  b.box(0, 1.05, -0.65, 1.55, 0.95, 1.65, C.US_OD_DARK);
  b.box(0, 1.65, 0.18, 1.48, 0.58, 0.12, C.GLASS);
  b.box(0, 2.0, -0.65, 1.58, 0.08, 1.7, C.US_OD); // canopy roof
  // Aft engine box & twin waterjet cowls
  b.box(0, 1.02, -2.55, 1.4, 0.55, 1.65, C.STEEL);
  for (const s of [-1, 1]) {
    b.box(s * 0.55, 0.18, -4.18, 0.42, 0.44, 0.36, C.STEEL_DARK);
  }
}

// US M812A1 5-ton 6x6 bridge transporter truck carrying a folded Ribbon Bridge bay
function buildPontoonTruckUs(b) {
  // Chassis frame rails (9.4 m long)
  b.box(0, 0.78, -0.1, 1.15, 0.34, 9.2, C.US_OD_DARK);
  b.box(0, 0.74, 4.58, 2.38, 0.36, 0.26, C.STEEL_DARK); // front bumper
  // 6x6 wheels (1 front axle + 2 tandem rear axles)
  for (const s of [-1, 1]) {
    b.wheel(s * 1.06, 0.55, 3.15, 0.55, 0.36, 8);
    b.wheel(s * 1.06, 0.55, -1.75, 0.55, 0.44, 8);
    b.wheel(s * 1.06, 0.55, -3.15, 0.55, 0.44, 8);
  }
  // M809/M812 long hood, fenders & cab (+z)
  b.box(0, 1.12, 3.25, 1.55, 0.96, 2.25, C.US_OD);
  for (const s of [-1, 1]) b.box(s * 1.02, 1.24, 3.25, 0.52, 0.22, 1.85, C.US_OD_DARK);
  b.box(0, 1.12, 1.48, 2.22, 1.62, 1.55, C.US_OD);
  b.box(0, 1.98, 2.27, 1.92, 0.58, 0.08, C.GLASS); // windshield
  b.box(0, 2.74, 1.48, 2.26, 0.12, 1.62, C.US_OD_DARK); // cab canvas roof
  // Hydraulic boom cradle & folded Ribbon Bridge bay on rear bed
  b.box(0, 1.12, -1.45, 2.36, 0.24, 6.2, C.STEEL_DARK);
  // Folded 4-pontoon block (compact folded profile ~6.7 m long x 2.85 m wide x 1.85 m tall)
  b.box(0, 1.38, -1.45, 2.82, 1.72, 6.45, C.US_OD);
  b.box(0, 3.10, -1.45, 2.55, 0.18, 6.2, C.US_ALUM);
  for (const s of [-1, 1]) {
    b.box(s * 1.44, 1.52, -1.45, 0.12, 1.38, 6.1, C.US_OD_DARK);
  }
}

// Soviet KrAZ-255B 6x6 bridge transporter carrying a folded PMP pontoon bay
function buildPontoonTruckSu(b) {
  // Heavy KrAZ chassis frame
  b.box(0, 0.84, -0.05, 1.2, 0.36, 8.5, C.SU_GRN_DARK);
  b.box(0, 0.82, 4.25, 2.55, 0.38, 0.28, C.STEEL_DARK);
  // Iconic KrAZ-255B wide balloon tires (6x6)
  for (const s of [-1, 1]) {
    b.wheel(s * 1.14, 0.62, 2.85, 0.62, 0.48, 8);
    b.wheel(s * 1.14, 0.62, -1.55, 0.62, 0.50, 8);
    b.wheel(s * 1.14, 0.62, -3.02, 0.62, 0.50, 8);
  }
  // KrAZ boxy long hood + wide square fenders + wooden/steel cab
  b.box(0, 1.2, 2.95, 1.56, 1.05, 2.18, C.SU_GRN);
  for (const s of [-1, 1]) b.box(s * 1.08, 1.38, 2.95, 0.62, 0.22, 1.9, C.SU_GRN_DARK);
  b.box(0, 1.2, 1.15, 2.38, 1.65, 1.55, C.SU_GRN);
  b.box(0, 2.05, 1.94, 2.05, 0.58, 0.08, C.GLASS);
  // Folded PMP steel pontoon block riding on rear launch rails
  b.box(0, 1.22, -1.55, 2.52, 0.24, 5.75, C.STEEL_DARK);
  b.box(0, 1.48, -1.55, 2.76, 1.78, 6.25, C.SU_GRN);
  b.box(0, 3.26, -1.55, 2.48, 0.16, 6.0, C.SU_DECK);
  for (const s of [-1, 1]) {
    b.box(s * 1.42, 1.62, -1.55, 0.12, 1.42, 5.9, C.SU_GRN_DARK);
  }
}

// ---------------- Part 2: Obstacles and engineer vehicles ----------------

// 12 x 12 m patch of surface-laid anti-tank mines, half-hidden in disturbed dirt mounds
function buildMinePatch(b) {
  const pts = [
    [-4.6, -4.2], [-1.5, -4.8], [2.2, -3.9], [4.8, -4.5],
    [-3.8, -0.8], [0.4, -1.2], [3.9, -0.5],
    [-4.5, 2.4], [-0.9, 1.8], [2.6, 2.9], [-2.4, 4.7], [4.2, 4.4],
  ];
  for (let i = 0; i < pts.length; i++) {
    const [x, z] = pts[i];
    // Half-buried flat round mine disc (5-sided = 10 tris? Let's use 4-sided low frustum = 10 tris -> 12*10 = 120!)
    // Use 4-sided frustum with no bottom = 8+2=10 tris? Wait: cylY with n=4, capTop=true, capBot=false -> 4*2 + 4 = 12 tris.
    // Let's place 10 mines (10 * 10 = 100 tris) using 4-sided mine + tiny fuse cap, or 10 * 12 = 120!
    if (i >= 10) break;
    b.cylY(x, 0.0, z, 0.24, 0.19, 0.11, 4, i % 3 === 0 ? C.EARTH : C.US_OD_DARK, true, false);
  }
}

// Marked minefield fence, 12 m along x: 4 steel pickets, single wire strand, 3 NATO red/white warning triangles
function buildMineSign(b) {
  for (const px of [-5.8, -1.9, 1.9, 5.8]) {
    b.box(px, 0, 0, 0.08, 1.15, 0.08, C.STEEL_DARK, true);
  }
  // Warning wire along x at y = 0.85
  b.box(0, 0.85, 0, 11.7, 0.04, 0.04, C.STEEL, true);
  // 3 triangular mine warning signs hanging on wire (front & back = 6 tris)
  for (const sx of [-3.85, 0, 3.85]) {
    b.tri([sx - 0.18, 0.85, 0.03], [sx + 0.18, 0.85, 0.03], [sx, 0.56, 0.03], C.RED_M);
    b.tri([sx + 0.18, 0.85, -0.03], [sx - 0.18, 0.85, -0.03], [sx, 0.56, -0.03], C.WHITE_M);
  }
}

// 12 m of triple concertina wire (2 lower rolls + 1 top roll, 4 pickets)
function buildWireCoil(b) {
  // 3 longitudinal hexagonal wire-coil bundles (12 m along x, 6-sided hollow-looking steel wire cages)
  const coils = [
    { y: 0.42, z: 0.44, r: 0.42 },
    { y: 0.42, z: -0.44, r: 0.42 },
    { y: 1.02, z: 0.0, r: 0.40 },
  ];
  // Break each 12 m roll into 2 segments with slight twist/barbed ridges (3 * 24 = 72 tris + 4 pickets = 112 tris <= 160)
  for (const c of coils) {
    b.cylX(0, c.y, c.z, c.r, 11.8, 6, C.STEEL);
  }
  // 4 steel U-pickets anchoring the triple concertina
  for (const px of [-5.5, -1.8, 1.8, 5.5]) {
    b.box(px, 0, 0.88, 0.08, 1.35, 0.08, C.RUST, true);
    b.box(px, 0, -0.88, 0.08, 1.35, 0.08, C.RUST, true);
  }
}

// Cleared-lane marker post with pennant/paddle (<= 20 tris)
function buildLaneMarker(b) {
  b.box(0, 0, 0, 0.09, 1.65, 0.09, C.STEEL_DARK, true); // 10 tris
  b.box(0.22, 1.25, 0, 0.44, 0.28, 0.05, C.WHITE_M, true); // 10 tris -> 20 tris total!
}

// Road crater (10 m across, raised earth rim and broken asphalt slabs, nothing below y = 0)
function buildRoadCrater(b) {
  const n = 12;
  const rIn = 3.1, rRim = 4.2, rOut = 5.0;
  const hRim = 0.72;
  const step = Math.PI * 2 / n;
  for (let i = 0; i < n; i++) {
    const a0 = i * step, a1 = (i + 1) * step;
    const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
    const h0 = hRim * (0.82 + 0.32 * ((i * 7) % 5) / 4);
    const h1 = hRim * (0.82 + 0.32 * (((i + 1) * 7) % 5) / 4);
    const pIn0 = [c0 * rIn, 0.02, s0 * rIn], pIn1 = [c1 * rIn, 0.02, s1 * rIn];
    const pRm0 = [c0 * rRim, h0, s0 * rRim], pRm1 = [c1 * rRim, h1, s1 * rRim];
    const pOu0 = [c0 * rOut, 0.0, s0 * rOut], pOu1 = [c1 * rOut, 0.0, s1 * rOut];
    // Dark scorched center floor fan (1 tri)
    b.tri([0, 0.02, 0], pIn1, pIn0, C.EARTH_DARK);
    // Inner crater slope (2 tris)
    b.quad(pIn0, pIn1, pRm1, pRm0, C.EARTH_DARK);
    // Outer raised rim slope (2 tris)
    b.quad(pRm0, pRm1, pOu1, pOu0, C.EARTH);
  }
  // 6 upturned broken asphalt slabs around rim (6 * 12 = 72 -> total 60 + 72 = 132 <= 160)
  for (let i = 0; i < 6; i++) {
    const a = i * (Math.PI / 3) + 0.25;
    b.rotBox(Math.cos(a) * 3.85, 0.58, Math.sin(a) * 3.85, 1.35, 0.16, 0.95, 0.28, -a, 0.12, C.ASPHALT);
  }
}

// Timber log crib roadblock (filled with earth/stone, ~4.2 m x 1.8 m x 1.6 m)
function buildLogCrib(b) {
  // Earth & rubble fill core
  b.box(0, 0, 0, 3.8, 1.48, 1.55, C.EARTH, true);
  // 4 horizontal log courses front & back (8 logs) + 4 vertical corner stakes
  for (let i = 0; i < 4; i++) {
    const y = 0.2 + i * 0.36;
    b.box(0, y - 0.15, 0.85, 4.2, 0.30, 0.30, i % 2 ? C.WOOD : C.WOOD_DARK, true);
    b.box(0, y - 0.15, -0.85, 4.2, 0.30, 0.30, i % 2 ? C.WOOD_DARK : C.WOOD, true);
  }
  for (const sx of [-1.85, 1.85]) {
    for (const sz of [-0.95, 0.95]) {
      b.box(sx, 0, sz, 0.24, 1.75, 0.24, C.WOOD_DARK, true);
    }
  }
}

// Abatis: felled trees crisscrossed across a 10 m road (trunks + tangled branches/foliage)
function buildAbatis(b) {
  const trunks = [
    { x: -1.4, z: -0.6, ry: 0.22, len: 8.6, r: 0.28 },
    { x: 1.2, z: 0.7, ry: -0.28, len: 8.4, r: 0.26 },
    { x: 0.0, z: -1.6, ry: 0.08, len: 9.2, r: 0.25 },
    { x: -0.4, z: 1.5, ry: -0.14, len: 8.8, r: 0.27 },
  ];
  for (const t of trunks) {
    // Main felled log
    b.rotBox(t.x, t.r + 0.08, t.z, t.len, t.r * 2, t.r * 2, 0.04, t.ry, 0.05, C.WOOD_DARK);
    // Two angled side limbs
    b.rotBox(t.x + 1.8, 0.75, t.z + 0.65, 2.8, 0.22, 0.22, 0.3, t.ry + 0.5, 0.35, C.WOOD);
    b.rotBox(t.x - 1.6, 0.68, t.z - 0.55, 2.6, 0.22, 0.22, -0.25, t.ry - 0.45, -0.32, C.WOOD);
    // Low-poly crushed foliage crown clumps
    b.rotBox(t.x + 2.6, 0.85, t.z, 2.2, 1.35, 1.85, 0.15, t.ry, 0.2, C.FOLIAGE);
    b.rotBox(t.x - 2.4, 0.78, t.z + 0.3, 2.0, 1.25, 1.7, -0.1, t.ry, -0.18, C.FOLIAGE);
  }
}

// Crossed steel anti-tank hedgehog (Czech hedgehog, 3 orthogonal steel I-beams)
function buildDragonSteel(b) {
  const L = 1.95, w = 0.18;
  b.rotBox(0, 0.72, 0, L, w, w, 0, 0.78, 0.62, C.RUST);
  b.rotBox(0, 0.72, 0, L, w, w, 0, -0.78, 0.62, C.STEEL_DARK);
  b.rotBox(0, 0.72, 0, w, w, L, 0.62, 0, 0, C.RUST);
  // Central gusset plate
  b.box(0, 0.58, 0, 0.34, 0.28, 0.34, C.STEEL_DARK);
}

// West German prepared demolition shaft (Sprengschacht): round steel manhole cover flush in the road
function buildShaftCover(b) {
  // 8-sided low flush cover disc (8*2 + 8 = 24 tris!)
  b.cylY(0, 0.0, 0, 0.48, 0.46, 0.05, 8, C.STEEL_DARK, true, false);
}

// West German plug-in road/bridge barrier (Stecksperre): 3 heavy steel I-beams plugged into sockets
function buildBeamBarrier(b) {
  for (const x of [-1.8, 0, 1.8]) {
    // Flush steel socket collar in deck (10 tris)
    b.box(x, 0.0, 0, 0.48, 0.08, 0.48, C.STEEL_DARK, true);
    // Heavy tilted steel I-beam plugged into socket (12 tris)
    b.rotBox(x, 0.82, 0, 0.26, 1.65, 0.28, 0.18, 0, 0, C.STEEL);
  }
  // Warning yellow/black locking crossbar across the 3 beams (12 tris -> total 78 <= 90)
  b.rotBox(0, 1.18, 0.08, 4.2, 0.18, 0.14, 0.18, 0, 0, C.YELLOW_M);
}

// US M728 Combat Engineer Vehicle (M60A1 hull + turret, 165 mm short demolition gun, dozer blade, A-frame boom)
function buildCev(b) {
  // M60 hull + tracks + 6 road wheels per side
  b.extrudeX(0, 2.38, [
    [-3.35, 0.55], [2.45, 0.55], [3.42, 1.18], [2.85, 1.72], [-3.25, 1.72], [-3.48, 1.15],
  ], C.US_OD);
  for (const s of [-1, 1]) {
    b.box(s * 1.48, 1.28, -0.05, 0.66, 0.36, 6.72, C.US_OD_DARK);
    b.extrudeX(s * 1.48, 0.58, [
      [-2.85, 0.0], [2.72, 0.0], [3.28, 0.72], [3.12, 1.26], [-3.12, 1.26], [-3.28, 0.72],
    ], C.TRACK);
    for (let i = 0; i < 6; i++) {
      b.cylX(s * 1.52, 0.36, -2.35 + i * 0.94, 0.34, 0.54, 6, C.HUB);
    }
    b.cylX(s * 1.52, 0.82, -2.95, 0.32, 0.56, 6, C.STEEL_DARK);
    b.cylX(s * 1.52, 0.82, 2.95, 0.30, 0.56, 6, C.STEEL_DARK);
  }
  // M9 front hydraulic dozer blade (+z)
  b.extrudeX(0, 3.72, [
    [3.88, 0.04], [4.18, 0.08], [4.02, 0.62], [4.14, 1.26], [3.86, 1.26], [3.72, 0.62],
  ], C.US_OD_DARK);
  for (const s of [-1, 1]) {
    b.box(s * 1.22, 0.42, 3.45, 0.24, 0.26, 0.92, C.STEEL_DARK);
  }
  // M60 cast turret + commander cupola + short stubby M135 165 mm demolition gun
  b.extrudeX(0, 2.36, [
    [-1.65, 1.74], [1.45, 1.74], [1.72, 2.15], [1.05, 2.66], [-1.45, 2.66], [-1.85, 2.25],
  ], C.US_OD);
  b.cylY(0.45, 2.66, -0.35, 0.44, 0.42, 0.48, 6, C.US_OD_DARK);
  // Short thick 165 mm barrel (characteristic stubby CEV silhouette)
  b.box(0, 2.02, 1.65, 0.72, 0.56, 0.48, C.US_OD_DARK); // mantlet
  b.rotBox(0, 2.28, 2.55, 0.28, 0.28, 1.55, 0, 0, 0, C.STEEL_DARK);
  // Stowed A-frame crane boom folding back over turret sides
  for (const s of [-1, 1]) {
    b.rotBox(s * 1.26, 2.38, -0.55, 0.16, 0.18, 3.6, 0.18, 0, 0, C.US_OD_DARK);
  }
  b.box(0, 2.86, -2.25, 2.6, 0.22, 0.26, C.STEEL);
}

// Soviet IMR (IMR-1 on T-55 hull, in standard Soviet service 1985) engineer vehicle with V-blade & telescopic crane
function buildImr(b) {
  // T-55 hull & 5 road wheels per side
  b.extrudeX(0, 2.12, [
    [-2.95, 0.48], [2.15, 0.48], [3.02, 1.02], [2.18, 1.48], [-2.95, 1.48],
  ], C.SU_GRN);
  for (const s of [-1, 1]) {
    b.box(s * 1.32, 1.08, -0.05, 0.58, 0.28, 5.95, C.SU_GRN_DARK);
    b.extrudeX(s * 1.32, 0.56, [
      [-2.52, 0.0], [2.42, 0.0], [2.95, 0.65], [2.80, 1.08], [-2.82, 1.08], [-2.95, 0.65],
    ], C.TRACK);
    for (const wz of [-2.12, -1.25, -0.38, 0.49, 1.72]) {
      b.cylX(s * 1.35, 0.38, wz, 0.37, 0.52, 6, C.HUB);
    }
    b.cylX(s * 1.35, 0.72, -2.65, 0.28, 0.54, 6, C.STEEL_DARK);
    b.cylX(s * 1.35, 0.72, 2.65, 0.28, 0.54, 6, C.STEEL_DARK);
  }
  // Front V-shaped universal dozer blade (+z)
  for (const s of [-1, 1]) {
    b.rotBox(s * 0.92, 0.62, 3.68, 1.95, 1.15, 0.22, 0, -s * 0.24, 0, C.SU_GRN_DARK);
    b.box(s * 1.05, 0.45, 3.12, 0.22, 0.24, 0.85, C.STEEL_DARK);
  }
  // Armored operator turret/cab (offset) + heavy telescopic crane boom folded forward/up
  b.box(0, 1.48, -0.15, 1.85, 0.68, 2.35, C.SU_GRN);
  b.cylY(-0.55, 2.16, 0.25, 0.46, 0.44, 0.52, 6, C.SU_GRN_DARK); // operator cupola
  // Crane turret base + telescopic boom + grapple head
  b.cylY(0.35, 2.16, -0.45, 0.52, 0.48, 0.42, 6, C.STEEL_DARK);
  b.rotBox(0.35, 2.75, 0.85, 0.38, 0.42, 4.4, -0.18, 0, 0, C.SU_GRN_DARK);
  b.box(0.35, 2.95, 3.15, 0.52, 0.45, 0.55, C.STEEL); // grapple jaws
}

// Soviet GMZ-2 tracked armored minelayer (entered service 1970, standard in Soviet divisions in 1985;
// GMZ-3 began fielding 1984-85, same hull family with rear plow/chute)
function buildMinelayerSu(b) {
  // GMZ-2 tracked chassis (~8.5 m long, 3.25 m wide, 6 road wheels per side, rear mine-laying plow)
  b.extrudeX(0, 2.28, [
    [-3.75, 0.48], [3.15, 0.48], [3.85, 1.05], [3.35, 1.82], [-3.75, 1.82],
  ], C.SU_GRN);
  for (const s of [-1, 1]) {
    b.box(s * 1.38, 1.12, -0.05, 0.54, 0.28, 7.2, C.SU_GRN_DARK);
    b.extrudeX(s * 1.38, 0.52, [
      [-3.25, 0.0], [3.05, 0.0], [3.62, 0.62], [3.48, 1.12], [-3.48, 1.12], [-3.62, 0.62],
    ], C.TRACK);
    for (let i = 0; i < 6; i++) {
      b.cylX(s * 1.40, 0.34, -2.65 + i * 1.04, 0.32, 0.48, 6, C.HUB);
    }
  }
  // Boxy front crew cab & armored mine magazine deck + commander cupola
  b.box(0, 1.82, 1.85, 2.22, 0.72, 2.45, C.SU_GRN);
  b.box(0, 2.02, 3.08, 1.65, 0.36, 0.08, C.GLASS); // armored vision shutters/windscreen
  b.cylY(0.55, 2.54, 1.65, 0.38, 0.36, 0.32, 6, C.SU_GRN_DARK);
  // Long rear mine cassette bay with angled conveyor hatch
  b.box(0, 1.82, -1.45, 2.15, 0.56, 4.1, C.SU_GRN_DARK);
  // Rear minelaying plow & chute assembly (-z)
  b.rotBox(0, 1.25, -4.15, 1.15, 0.42, 1.35, 0.42, 0, 0, C.STEEL_DARK);
  b.box(0, 0.32, -4.45, 0.85, 0.62, 0.48, C.STEEL);
}

// US M58 MICLIC (Mine Clearing Line Charge) trailer on M353 2-wheel chassis
function buildLineCharge(b) {
  // Trailer frame & tow lunette tongue (+z)
  b.box(0, 0.68, -0.15, 1.48, 0.18, 2.85, C.US_OD_DARK);
  b.box(0, 0.62, 1.95, 0.16, 0.16, 1.45, C.STEEL_DARK); // tow tongue
  // 2 heavy trailer wheels
  for (const s of [-1, 1]) {
    b.wheel(s * 0.96, 0.48, -0.25, 0.48, 0.34, 8);
    b.box(s * 0.96, 0.98, -0.25, 0.42, 0.12, 1.15, C.US_OD_DARK); // fenders
  }
  // Armored box housing the C4 line charge container
  b.box(0, 0.86, -0.35, 1.42, 0.92, 2.35, C.US_OD);
  // Elevated rocket launcher rail & 5-inch Mk22 rocket motor angled upward (+z)
  b.rotBox(0, 1.92, 0.15, 0.46, 0.38, 2.25, -0.68, 0, 0, C.US_OD_DARK);
  b.rotBox(0, 2.18, 0.35, 0.24, 0.24, 1.45, -0.68, 0, 0, C.STEEL);
}

// ---------------- Part 3: Field camps ----------------

// Helper: pitched canvas tent (walls + sloped roof, ridge along z)
function pitchedTent(b, w, L, eaveH, ridgeH, colBody, colRoof) {
  b.box(0, 0, 0, w, eaveH, L, colBody, true);
  // Roof prism extruded along z? Let's build outward-wound gable roof along z directly (6 tris)
  const hw = w / 2, hL = L / 2;
  const ov = 0.14;
  // +x slope
  b.quad([hw + ov, eaveH - 0.08, hL + ov], [hw + ov, eaveH - 0.08, -hL - ov], [0, ridgeH, -hL - ov], [0, ridgeH, hL + ov], colRoof);
  // -x slope
  b.quad([-hw - ov, eaveH - 0.08, -hL - ov], [-hw - ov, eaveH - 0.08, hL + ov], [0, ridgeH, hL + ov], [0, ridgeH, -hL - ov], colRoof);
  // +z & -z gable triangles
  b.tri([-hw, eaveH, hL], [hw, eaveH, hL], [0, ridgeH, hL], colBody);
  b.tri([hw, eaveH, -hL], [-hw, eaveH, -hL], [0, ridgeH, -hL], colBody);
}

// US M577 command post tent extension (mates to rear of M577 at z = +2.1, ~3.8 x 4.2 m)
function buildCommandTent(b) {
  // Main square-framed canvas extension (2.5 m tall to match M577 high roof)
  pitchedTent(b, 3.6, 4.0, 2.15, 2.75, C.TENT_US, C.US_OD);
  // Front canvas boot collar (+z) that straps onto M577 rear hull
  b.box(0, 0.35, 2.22, 2.45, 2.05, 0.45, C.US_OD_DARK, true);
  // 4 corner tent frame poles + guy pegs + rear rolled entrance flap
  for (const sx of [-1.85, 1.85]) {
    for (const sz of [-2.05, 1.95]) {
      b.box(sx, 0, sz, 0.09, 2.2, 0.09, C.STEEL_DARK, true);
    }
  }
  b.box(0, 0.0, -2.04, 1.15, 1.85, 0.08, C.US_OD_DARK, true);
  // Folding map table & field radio box visible at side? Keep exterior clean: stovepipe & blackout vent
  b.cylY(1.1, 2.35, -0.8, 0.09, 0.09, 0.95, 6, C.STEEL_DARK, true, false);
}

// US GP Medium tent (~9.6 x 4.9 m, olive drab canvas, pitched roof, side poles, stovepipe)
function buildGpTent(b) {
  pitchedTent(b, 4.9, 9.6, 1.75, 3.25, C.TENT_US, C.US_OD);
  // Door vestibule flaps on +z and -z ends
  b.box(0, 0, 4.86, 1.35, 1.85, 0.14, C.US_OD_DARK, true);
  b.box(0, 0, -4.86, 1.35, 1.85, 0.14, C.US_OD_DARK, true);
  // Stovepipe chimney & 4 guy-line stakes
  b.cylY(1.2, 2.45, 1.4, 0.09, 0.09, 1.15, 6, C.STEEL_DARK, true, false);
  for (const sx of [-3.1, 3.1]) {
    for (const sz of [-3.2, 3.2]) {
      b.box(sx, 0, sz, 0.12, 0.35, 0.12, C.WOOD_DARK, true);
    }
  }
}

// US field aid station tent with muted red cross on white square on both roof slopes & front
function buildAidStation(b) {
  pitchedTent(b, 5.2, 8.8, 1.85, 3.35, C.TENT_US, C.US_OD);
  // White square + red cross on +x and -x side walls
  for (const s of [-1, 1]) {
    const x = s * 2.63;
    b.box(x, 0.45, 0, 0.06, 1.15, 1.15, C.WHITE_M, true);
    b.box(x + s * 0.02, 0.58, 0, 0.04, 0.88, 0.28, C.RED_M, true);
    b.box(x + s * 0.02, 0.88, 0, 0.04, 0.28, 0.88, C.RED_M, true);
  }
  // White square + red cross on +z roof slope & front gable
  b.box(0, 2.05, 4.44, 1.1, 0.95, 0.06, C.WHITE_M, true);
  b.box(0, 2.15, 4.48, 0.24, 0.72, 0.04, C.RED_M, true);
  b.box(0, 2.39, 4.48, 0.72, 0.24, 0.04, C.RED_M, true);
  // Front entrance awning
  b.box(0, 1.95, 5.0, 2.2, 0.1, 1.2, C.US_OD_DARK, true);
  b.box(-1.05, 0, 5.5, 0.08, 2.0, 0.08, C.STEEL_DARK, true);
  b.box(1.05, 0, 5.5, 0.08, 2.0, 0.08, C.STEEL_DARK, true);
}

// US 1985 M886 / M1010 CUCV 4x4 box-body field ambulance with red cross on white square
function buildAmbulanceUs(b) {
  // Chassis + bumpers
  b.box(0, 0.55, 0, 1.75, 0.28, 5.1, C.US_OD_DARK);
  b.box(0, 0.52, 2.62, 2.02, 0.26, 0.18, C.STEEL_DARK);
  // 4x4 wheels
  for (const s of [-1, 1]) {
    b.wheel(s * 0.88, 0.42, 1.55, 0.42, 0.28, 8);
    b.wheel(s * 0.88, 0.42, -1.45, 0.42, 0.30, 8);
  }
  // Pickup front hood + cab (+z)
  b.box(0, 0.82, 1.72, 1.92, 0.76, 1.65, C.US_OD);
  b.box(0, 0.82, 0.45, 1.92, 1.38, 1.12, C.US_OD);
  b.box(0, 1.55, 1.03, 1.68, 0.52, 0.08, C.GLASS);
  // Tall boxy insulated ambulance shelter (-z)
  b.box(0, 0.84, -1.32, 2.16, 1.72, 2.62, C.US_OD);
  // White squares + red crosses on both sides and roof
  for (const s of [-1, 1]) {
    const x = s * 1.09;
    b.box(x, 1.18, -1.32, 0.05, 1.05, 1.05, C.WHITE_M, true);
    b.box(x + s * 0.02, 1.30, -1.32, 0.04, 0.80, 0.24, C.RED_M, true);
    b.box(x + s * 0.02, 1.58, -1.32, 0.04, 0.24, 0.80, C.RED_M, true);
  }
  b.box(0, 2.57, -1.32, 1.15, 0.05, 1.15, C.WHITE_M, true);
  b.box(0, 2.61, -1.32, 0.26, 0.04, 0.86, C.RED_M, true);
  b.box(0, 2.61, -1.32, 0.86, 0.04, 0.26, C.RED_M, true);
}

// US forward fuel point: 2 collapsed rubber fuel bladders (pillow tanks), pump skid, hoses
function buildFuelPoint(b) {
  // Low earth berm ring? Keep clean: 2 pillow-shaped rubber fuel bladders side by side
  for (const sx of [-2.4, 2.4]) {
    b.extrudeX(sx, 3.8, [
      [-2.8, 0.0], [2.8, 0.0], [2.4, 0.88], [-2.4, 0.88],
    ], C.BLADDER);
    // Top fill hatch flange
    b.cylY(sx, 0.88, 0, 0.28, 0.26, 0.14, 6, C.STEEL, true, false);
  }
  // Transfer pump & filter skid between/in front of bladders (+z)
  b.box(0, 0.0, 3.65, 1.65, 0.85, 1.1, C.US_OD_DARK, true);
  b.cylX(0, 0.92, 3.65, 0.24, 1.1, 6, C.STEEL);
  // Rubber fuel hoses connecting bladders to pump
  b.rotBox(-1.25, 0.14, 3.1, 0.14, 0.14, 2.1, 0, -0.58, 0, C.RUBBER);
  b.rotBox(1.25, 0.14, 3.1, 0.14, 0.14, 2.1, 0, 0.58, 0, C.RUBBER);
  b.box(0, 0.08, 4.8, 0.14, 0.14, 1.8, C.RUBBER, true);
}

// US field ammo point: stacked wooden pallets & green ammo crates under a camouflage net on poles
function buildAmmoPoint(b) {
  // 4 pallet stacks of ammo boxes
  const stacks = [
    [-1.4, -1.1, 1.45, 1.15, 1.25],
    [1.3, -1.0, 1.55, 1.35, 1.35],
    [-1.2, 1.1, 1.35, 0.95, 1.2],
    [1.4, 1.0, 1.4, 1.1, 1.15],
  ];
  for (const [x, z, sx, sy, sz] of stacks) {
    b.box(x, 0, z, sx + 0.12, 0.16, sz + 0.12, C.WOOD, true); // wooden pallet
    b.box(x, 0.16, z, sx, sy, sz, C.US_OD, true); // stacked ammo boxes
  }
  // 4 corner spreader poles + sloped overhead camo net canopy
  for (const sx of [-2.8, 2.8]) {
    for (const sz of [-2.4, 2.4]) {
      b.box(sx, 0, sz, 0.09, 2.45, 0.09, C.STEEL_DARK, true);
    }
  }
  b.box(0, 2.42, 0, 5.9, 0.12, 5.1, C.NET_CAMO);
  // Draped camo net side skirts
  b.rotBox(0, 1.65, 2.75, 5.8, 1.65, 0.08, -0.32, 0, 0, C.NET_CAMO);
  b.rotBox(0, 1.65, -2.75, 5.8, 1.65, 0.08, 0.32, 0, 0, C.NET_CAMO);
}

// US OE-254 / RC-292 guyed 15 m radio antenna mast
function buildAntennaMast(b) {
  // 15 m slender aluminum mast (4-sided = 12 tris) + 3 top radials + 3 guy wires (6*12 = 72 -> 84 <= 90)
  b.cylY(0, 0.0, 0, 0.09, 0.04, 15.0, 4, C.US_ALUM, true, false);
  for (let i = 0; i < 3; i++) {
    const a = i * (Math.PI * 2 / 3);
    b.rotBox(Math.cos(a) * 0.75, 14.3, Math.sin(a) * 0.75, 1.5, 0.04, 0.04, 0, -a, -0.35, C.US_ALUM);
    b.rotBox(Math.cos(a) * 2.1, 5.5, Math.sin(a) * 2.1, 0.03, 11.7, 0.03, 0, -a, 0.36, C.STEEL_DARK);
  }
}

// US M149 400-gallon "Water Buffalo" 2-wheel water tank trailer
function buildWaterTrailer(b) {
  // Frame & tow tongue (+z)
  b.box(0, 0.62, 0.15, 1.32, 0.18, 2.85, C.US_OD_DARK, true);
  b.box(0, 0.58, 2.1, 0.14, 0.14, 1.25, C.STEEL_DARK, true);
  // 2 trailer wheels (6-sided for tight 180-tri budget)
  for (const s of [-1, 1]) {
    b.wheel(s * 0.88, 0.45, -0.15, 0.45, 0.30, 6);
  }
  // Rounded horizontal 400-gallon stainless/OD tank
  b.extrudeX(0, 1.38, [
    [-1.45, 0.85], [1.25, 0.85], [1.42, 1.28], [1.25, 1.72], [-1.45, 1.72], [-1.62, 1.28],
  ], C.US_OD);
  // Top manhole fill hatch & rear faucet manifold box (-z)
  b.cylY(0, 1.72, -0.1, 0.26, 0.24, 0.16, 6, C.STEEL, true, false);
  b.box(0, 0.82, -1.68, 0.95, 0.38, 0.28, C.STEEL_DARK, true);
}

// Soviet USB-56 / UST-56 canvas staff tent (~7.6 x 4.8 m, khaki-olive, low pitched roof, stovepipe)
function buildStaffTent(b) {
  pitchedTent(b, 4.8, 7.6, 1.65, 2.95, C.TENT_SU, C.SU_GRN);
  // Side canvas window patches (2 per side)
  for (const s of [-1, 1]) {
    for (const sz of [-1.6, 1.6]) {
      b.box(s * 2.42, 0.95, sz, 0.06, 0.52, 0.68, C.GLASS, true);
    }
  }
  // Entrance vestibule on +z + stovepipe chimney
  b.box(0, 0, 4.05, 1.55, 1.75, 0.55, C.SU_GRN_DARK, true);
  b.cylY(-1.0, 2.35, -1.4, 0.09, 0.09, 1.15, 6, C.STEEL_DARK, true, false);
}

// Soviet KP-125 / KP-130 2-wheel field kitchen trailer with boiler kettles & tall chimney
function buildFieldKitchen(b) {
  // Trailer chassis & tow bar (+z)
  b.box(0, 0.58, 0, 1.48, 0.18, 2.45, C.SU_GRN_DARK);
  b.box(0, 0.54, 1.85, 0.14, 0.14, 1.35, C.STEEL_DARK);
  for (const s of [-1, 1]) {
    b.wheel(s * 0.92, 0.42, -0.15, 0.42, 0.28, 8);
  }
  // Insulated firebox & stove body
  b.box(0, 0.76, -0.15, 1.44, 0.88, 2.15, C.SU_GRN);
  // 3 cylindrical boiler kettles protruding from stove top
  b.cylY(-0.36, 1.64, -0.45, 0.28, 0.28, 0.24, 6, C.STEEL, true, false);
  b.cylY(0.36, 1.64, -0.45, 0.28, 0.28, 0.24, 6, C.STEEL, true, false);
  b.cylY(0.0, 1.64, 0.35, 0.32, 0.32, 0.26, 6, C.STEEL, true, false);
  // Iconic tall vertical field-kitchen smoke chimney at rear (-z)
  b.cylY(0, 1.52, -1.12, 0.11, 0.09, 2.15, 6, C.STEEL_DARK, true, false);
  // Side wooden prep shelf
  b.box(0.95, 1.25, -0.15, 0.45, 0.08, 1.55, C.WOOD, true);
}

// Soviet ZIL-131 / GAZ-66 KUNG box-body radio van (6x6 ZIL-131 with rounded-top KUNG shelter + roof whip/loop)
function buildRadioVan(b) {
  // ZIL-131 chassis & front bumper
  b.box(0, 0.76, 0, 1.12, 0.32, 6.75, C.SU_GRN_DARK);
  b.box(0, 0.72, 3.45, 2.32, 0.32, 0.22, C.STEEL_DARK);
  // 6x6 wheels
  for (const s of [-1, 1]) {
    b.wheel(s * 1.02, 0.52, 2.18, 0.52, 0.36, 8);
    b.wheel(s * 1.02, 0.52, -1.15, 0.52, 0.38, 8);
    b.wheel(s * 1.02, 0.52, -2.42, 0.52, 0.38, 8);
  }
  // ZIL-131 rounded nose hood + cab (+z)
  b.box(0, 1.08, 2.38, 1.48, 0.88, 1.65, C.SU_GRN);
  for (const s of [-1, 1]) b.box(s * 0.96, 1.18, 2.32, 0.46, 0.22, 1.35, C.SU_GRN_DARK, true);
  b.box(0, 1.08, 0.92, 2.18, 1.45, 1.38, C.SU_GRN);
  b.box(0, 1.85, 1.63, 1.88, 0.52, 0.08, C.GLASS, true);
  // Insulated KUNG box-body shelter with chamfered roof corners (-z)
  b.box(0, 1.12, -1.65, 2.36, 1.72, 3.72, C.SU_GRN);
  b.box(0, 2.84, -1.65, 2.02, 0.24, 3.64, C.SU_GRN_DARK, true);
  // Side KUNG windows + rear roof-mounted radio loop/mast base
  for (const s of [-1, 1]) {
    b.box(s * 1.19, 2.02, -1.1, 0.05, 0.44, 0.65, C.GLASS, true);
    b.box(s * 1.19, 2.02, -2.25, 0.05, 0.44, 0.65, C.GLASS, true);
  }
  b.cylY(0, 3.08, -2.95, 0.06, 0.04, 1.65, 4, C.STEEL_DARK, true, false);
}

// Soviet Ural-375D / ATZ-5-375 6x6 fuel tanker truck
function buildFuelTruckSu(b) {
  b.box(0, 0.78, 0, 1.14, 0.34, 7.15, C.SU_GRN_DARK);
  b.box(0, 0.74, 3.65, 2.36, 0.34, 0.24, C.STEEL_DARK);
  for (const s of [-1, 1]) {
    b.wheel(s * 1.04, 0.54, 2.35, 0.54, 0.38, 8);
    b.wheel(s * 1.04, 0.54, -1.25, 0.54, 0.40, 8);
    b.wheel(s * 1.04, 0.54, -2.55, 0.54, 0.40, 8);
  }
  // Ural-375D long flat hood + cab (+z)
  b.box(0, 1.12, 2.52, 1.46, 0.92, 1.85, C.SU_GRN);
  for (const s of [-1, 1]) b.box(s * 0.98, 1.24, 2.48, 0.48, 0.22, 1.45, C.SU_GRN_DARK, true);
  b.box(0, 1.12, 0.98, 2.22, 1.48, 1.42, C.SU_GRN);
  b.box(0, 1.90, 1.71, 1.92, 0.52, 0.08, C.GLASS, true);
  // Oval steel fuel tank body (-z, extruded along X? No, along Z using stacked chamfered profile!)
  b.box(0, 1.26, -1.68, 2.24, 1.12, 4.05, C.SU_GRN);
  b.box(0, 2.38, -1.68, 1.75, 0.28, 3.92, C.SU_GRN_DARK, true);
  // Top fill hatch + rear pump compartment box
  b.cylY(0, 2.66, -1.65, 0.28, 0.26, 0.18, 6, C.STEEL, true, false);
  b.box(0, 1.12, -3.82, 1.85, 0.95, 0.55, C.SU_GRN_DARK, true);
}

// Soviet stacked wooden ammo crates & artillery boxes on dunnage planks
function buildAmmoStackSu(b) {
  // Timber dunnage skids on ground
  b.box(0, 0, -0.75, 3.4, 0.14, 0.22, C.WOOD_DARK, true);
  b.box(0, 0, 0.75, 3.4, 0.14, 0.22, C.WOOD_DARK, true);
  // Layered green wooden Soviet ammo crates (varied sizes, slightly staggered)
  b.box(-0.95, 0.14, -0.35, 1.35, 0.62, 0.85, C.SU_GRN, true);
  b.box(0.75, 0.14, -0.32, 1.45, 0.62, 0.88, C.SU_GRN_DARK, true);
  b.box(-0.88, 0.14, 0.58, 1.42, 0.56, 0.78, C.WOOD, true);
  b.box(0.82, 0.14, 0.55, 1.32, 0.56, 0.82, C.SU_GRN, true);
  // Upper tier crates
  b.box(-0.55, 0.76, -0.15, 1.25, 0.52, 0.76, C.SU_GRN_DARK, true);
  b.box(0.78, 0.76, 0.05, 1.18, 0.48, 0.74, C.WOOD, true);
  b.box(0.05, 1.28, -0.1, 1.05, 0.42, 0.68, C.SU_GRN, true);
}

// Soviet 15 m telescopic guyed radio antenna mast (e.g. R-140 / R-142 telescopic mast)
function buildAntennaMastSu(b) {
  b.box(0, 0, 0, 0.55, 0.14, 0.55, C.SU_GRN_DARK, true);
  b.cylY(0, 0.14, 0, 0.10, 0.04, 14.86, 4, C.SU_GRN, true, false);
  // Top horizontal dipole / crossbars + 3 guy wires
  b.box(0, 14.55, 0, 2.2, 0.05, 0.05, C.STEEL, true);
  b.box(0, 14.15, 0, 0.05, 0.05, 1.8, C.STEEL, true);
  for (let i = 0; i < 3; i++) {
    const a = i * (Math.PI * 2 / 3) + 0.5;
    b.rotBox(Math.cos(a) * 2.0, 5.5, Math.sin(a) * 2.0, 0.03, 11.7, 0.03, 0, -a, 0.35, C.STEEL_DARK);
  }
}

// Wooden field latrine enclosure (<= 40 tris)
function buildLatrine(b) {
  // 3-sided wooden privacy screen + sloped shed roof (4 boxes * 10 = 40 tris!)
  b.box(0, 0, -0.65, 1.4, 1.95, 0.09, C.WOOD, true);
  b.box(-0.68, 0, 0, 0.09, 1.95, 1.35, C.WOOD_DARK, true);
  b.box(0.68, 0, 0, 0.09, 1.95, 1.35, C.WOOD_DARK, true);
  b.box(0, 1.95, 0, 1.56, 0.10, 1.52, C.WOOD, true);
}

// Curved crescent sandbag firing parapet (~4.2 m wide, 1.1 m high)
function buildSandbagArc(b) {
  // 5-segment arc in (x, z), 2 courses high (10 boxes * 10 = 100 tris <= 140)
  const segs = 5, R = 1.95;
  for (let i = 0; i < segs; i++) {
    const a = -0.95 + (i / (segs - 1)) * 1.90; // arc facing +z
    const cx = Math.sin(a) * R;
    const cz = Math.cos(a) * R - R * 0.55;
    b.rotBox(cx, 0.28, cz, 0.92, 0.56, 0.62, 0, a, 0, C.SANDBAG);
    b.rotBox(cx, 0.80, cz, 0.86, 0.48, 0.54, 0, a, 0, i % 2 ? C.SANDBAG_D : C.SANDBAG);
  }
}

// Overhead timber-and-earth log cover over a fighting foxhole (~2.8 x 2.0 m)
function buildFoxholeCover(b) {
  // Side earth parapet banks + 4 timber roof logs + overhead dirt mound
  b.box(-1.15, 0, 0, 0.55, 0.72, 2.05, C.EARTH, true);
  b.box(1.15, 0, 0, 0.55, 0.72, 2.05, C.EARTH, true);
  b.box(0, 0, 0.85, 2.2, 0.72, 0.45, C.EARTH_DARK, true);
  // Roof logs spanning across x
  b.box(0, 0.72, 0, 2.85, 0.24, 1.95, C.WOOD_DARK, true);
  // Camouflaged earth/turf cap on top of logs
  b.extrudeX(0, 2.75, [
    [-1.05, 0.96], [1.05, 0.96], [0.68, 1.38], [-0.68, 1.38],
  ], C.EARTH);
}

// 12 x 9 m draped camouflage net on 6 spreader poles, open underneath for hiding vehicles
function buildNetLarge(b) {
  // 6 vertical support poles (6 * 10 = 60 tris)
  for (const sx of [-5.2, 0, 5.2]) {
    for (const sz of [-3.6, 3.6]) {
      b.box(sx, 0, sz, 0.12, 3.4, 0.12, C.STEEL_DARK, true);
    }
  }
  // Gently crowned overhead camouflage net canopy (12 x 9 m, pitched slightly to center ridge)
  const hX = 6.0, hZ = 4.5, yE = 3.35, yR = 3.85;
  // Top & underside of net canopy (8 tris) + 4 sloped draped side skirts (8 boxes? Use 4 tilted thin boxes = 48 tris -> total 60 + 56 = 116 <= 160!)
  b.box(0, yE, 0, 12.0, 0.12, 9.0, C.NET_CAMO);
  b.rotBox(0, 2.05, 4.95, 11.8, 2.75, 0.08, -0.34, 0, 0, C.NET_CAMO);
  b.rotBox(0, 2.05, -4.95, 11.8, 2.75, 0.08, 0.34, 0, 0, C.NET_CAMO);
  b.rotBox(6.4, 2.05, 0, 0.08, 2.75, 8.8, 0, 0, 0.34, C.NET_CAMO);
  b.rotBox(-6.4, 2.05, 0, 0.08, 2.75, 8.8, 0, 0, -0.34, C.NET_CAMO);
  // Central peak cap
  b.box(0, yE + 0.12, 0, 5.2, 0.32, 3.2, C.US_OD_DARK, true);
}

// ---------------- Part 4: Civilians leaving (no people, no brand badges, no readable plates) ----------------

// West German 1970s/80s family car (estate/sedan) with roof rack piled with bags & suitcases
function buildLoadedCar(b) {
  // Lower body (~4.35 m x 1.68 m)
  b.box(0, 0.28, 0, 1.66, 0.62, 4.35, C.CAR_BEIGE);
  // Sloped greenhouse cabin
  b.extrudeX(0, 1.50, [
    [-1.45, 0.90], [0.98, 0.90], [0.52, 1.44], [-1.18, 1.44],
  ], C.CAR_BEIGE);
  // Dark window band around cabin
  b.box(0, 0.96, -0.22, 1.54, 0.38, 1.85, C.GLASS, true);
  // Bumpers
  b.box(0, 0.32, 2.22, 1.64, 0.14, 0.12, C.STEEL_DARK, true);
  b.box(0, 0.32, -2.22, 1.64, 0.14, 0.12, C.STEEL_DARK, true);
  // 4 wheels (6-sided for 260-tri budget)
  for (const s of [-1, 1]) {
    b.cylX(s * 0.80, 0.31, 1.32, 0.31, 0.20, 6, C.RUBBER);
    b.cylX(s * 0.80, 0.31, -1.28, 0.31, 0.20, 6, C.RUBBER);
  }
  // Roof rack piled with suitcases & tied bundles
  b.box(0, 1.46, -0.32, 1.24, 0.08, 1.48, C.STEEL_DARK, true);
  b.box(-0.28, 1.54, -0.45, 0.56, 0.36, 0.82, C.LUG_BRN, true);
  b.box(0.30, 1.54, -0.28, 0.52, 0.32, 0.76, C.LUG_TAN, true);
  b.box(0.0, 1.86, -0.36, 0.82, 0.24, 0.58, C.LUG_BLU, true);
}

// 1980s West German family/delivery van with roof rack piled with bags
function buildLoadedVan(b) {
  // Boxy van body (~4.65 m x 1.82 m, cab-over style)
  b.box(0, 0.34, 0, 1.82, 1.62, 4.65, C.CAR_BLUE);
  // Windshield & front side windows
  b.box(0, 1.18, 2.34, 1.62, 0.58, 0.06, C.GLASS, true);
  b.box(0, 1.18, 1.25, 1.86, 0.54, 1.55, C.GLASS, true);
  b.box(0, 0.36, 2.38, 1.80, 0.16, 0.12, C.STEEL_DARK, true);
  b.box(0, 0.36, -2.38, 1.80, 0.16, 0.12, C.STEEL_DARK, true);
  // 4 wheels (6-sided)
  for (const s of [-1, 1]) {
    b.cylX(s * 0.88, 0.35, 1.42, 0.35, 0.22, 6, C.RUBBER);
    b.cylX(s * 0.88, 0.35, -1.35, 0.35, 0.22, 6, C.RUBBER);
  }
  // Roof luggage pile (mattress/bundles + suitcases)
  b.box(0, 1.96, -0.35, 1.48, 0.24, 2.35, C.LUG_TAN, true);
  b.box(-0.32, 2.20, -0.55, 0.64, 0.38, 0.85, C.LUG_BRN, true);
  b.box(0.32, 2.20, -0.15, 0.58, 0.34, 0.78, C.LUG_BLU, true);
}

// Franconian farm tractor towing a loaded wooden farm trailer
function buildTractorTrailer(b) {
  // Tractor engine hood & chassis (centered around z = +2.3)
  b.box(0, 0.68, 2.45, 0.78, 0.76, 1.95, C.FIRE_RED);
  b.box(0, 0.58, 1.55, 1.12, 0.55, 0.95, C.STEEL_DARK); // gearbox/seat base
  // Tractor open ROPS cab / roof frame
  b.box(0, 1.12, 1.45, 1.15, 1.05, 0.95, C.GLASS, true);
  b.box(0, 2.17, 1.45, 1.24, 0.10, 1.08, C.WHITE_M, true);
  // Big rear tractor tires + small front steering tires
  for (const s of [-1, 1]) {
    b.cylX(s * 0.84, 0.66, 1.48, 0.66, 0.36, 8, C.RUBBER);
    b.cylX(s * 0.74, 0.38, 3.22, 0.38, 0.22, 6, C.RUBBER);
  }
  // Tow bar connecting tractor to 4-wheel wooden farm wagon
  b.box(0, 0.55, 0.35, 0.14, 0.14, 1.35, C.STEEL_DARK, true);
  // Farm wagon flatbed & wooden sideboards (z = -0.3..-4.1)
  b.box(0, 0.76, -2.2, 1.95, 0.92, 3.75, C.WOOD);
  for (const s of [-1, 1]) {
    b.cylX(s * 0.88, 0.40, -0.95, 0.40, 0.24, 6, C.RUBBER);
    b.cylX(s * 0.88, 0.40, -3.45, 0.40, 0.24, 6, C.RUBBER);
  }
  // Heaped household goods & tarp bundle in wagon
  b.box(0, 1.68, -2.2, 1.78, 0.62, 3.35, C.LUG_TAN, true);
  b.box(-0.35, 2.30, -1.75, 0.72, 0.42, 0.95, C.LUG_BRN, true);
  b.box(0.35, 2.30, -2.65, 0.68, 0.38, 0.88, C.LUG_BLU, true);
}

// 1970s West German touring/regional coach bus (~11.4 m x 2.5 m x 3.15 m)
function buildCoach(b) {
  // Lower luggage skirt & body
  b.box(0, 0.48, 0, 2.48, 1.12, 11.4, C.CAR_BEIGE);
  // Upper window cabin + muted accent stripe
  b.box(0, 1.60, 0, 2.46, 1.25, 11.2, C.WHITE_M, true);
  b.box(0, 1.68, 0.15, 2.50, 0.92, 10.6, C.GLASS, true); // continuous side window ribbon
  b.box(0, 1.56, 5.63, 2.26, 1.05, 0.08, C.GLASS, true); // panoramic front windshield
  b.box(0, 1.44, 0, 2.52, 0.18, 11.42, C.CAR_BLUE, true); // belt stripe
  // Roof crown & 2 roof vent hatches
  b.box(0, 2.85, 0, 2.28, 0.18, 10.9, C.WHITE_M, true);
  b.box(0, 3.03, 1.8, 0.95, 0.12, 1.1, C.STEEL, true);
  b.box(0, 3.03, -2.2, 0.95, 0.12, 1.1, C.STEEL, true);
  // 4 bus wheels (front + rear axle, 8-sided)
  for (const s of [-1, 1]) {
    b.wheel(s * 1.12, 0.48, 3.35, 0.48, 0.30, 8);
    b.wheel(s * 1.12, 0.48, -3.05, 0.48, 0.38, 8);
  }
}

// West German Polizei van (1980s green-and-white livery, blue roof beacon, no readable text)
function buildPoliceVan(b) {
  // White lower/mid van body + green doors/hood/roof accent (classic 1980s West German Polizei VW/MB scheme)
  b.box(0, 0.36, 0, 1.88, 0.85, 4.75, C.POL_GRN);
  b.box(0, 1.21, 0, 1.86, 0.82, 4.65, C.WHITE_M, true);
  // Windshield & side windows
  b.box(0, 1.28, 2.34, 1.64, 0.56, 0.06, C.GLASS, true);
  b.box(0, 1.28, 0.35, 1.90, 0.54, 3.25, C.GLASS, true);
  // Green roof cap + 2 blue rotating beacons (Blaulicht)
  b.box(0, 2.03, 0, 1.78, 0.12, 4.45, C.POL_GRN, true);
  b.cylY(-0.52, 2.15, 1.45, 0.12, 0.11, 0.20, 6, C.BLUE_LIGHT, true, false);
  b.cylY(0.52, 2.15, 1.45, 0.12, 0.11, 0.20, 6, C.BLUE_LIGHT, true, false);
  // 4 wheels (6-sided)
  for (const s of [-1, 1]) {
    b.cylX(s * 0.90, 0.36, 1.45, 0.36, 0.24, 6, C.RUBBER);
    b.cylX(s * 0.90, 0.36, -1.42, 0.36, 0.24, 6, C.RUBBER);
  }
}

// West German Feuerwehr fire engine (~1980 LF 16 / TLF 16, red body, white bumper/fenders, roof ladder, blue beacons)
function buildFireEngine(b) {
  // Chassis + white front bumper & wheel fenders (classic West German Feuerwehr trim)
  b.box(0, 0.62, 0, 1.35, 0.28, 7.1, C.STEEL_DARK);
  b.box(0, 0.58, 3.68, 2.42, 0.30, 0.22, C.WHITE_M);
  // 4 heavy truck wheels (8-sided)
  for (const s of [-1, 1]) {
    b.wheel(s * 1.06, 0.52, 2.15, 0.52, 0.34, 8);
    b.wheel(s * 1.06, 0.52, -2.05, 0.52, 0.42, 8);
  }
  // Forward crew cab (Gruppenkabine) + short rounded hood (+z)
  b.box(0, 0.90, 2.85, 2.18, 0.85, 1.35, C.FIRE_RED);
  b.box(0, 0.90, 1.32, 2.38, 1.82, 2.05, C.FIRE_RED);
  b.box(0, 1.82, 2.36, 2.08, 0.62, 0.08, C.GLASS, true);
  b.box(0, 1.82, 1.32, 2.42, 0.58, 1.65, C.GLASS, true);
  // Rear red equipment locker body with silver-grey roller shutters
  b.box(0, 0.90, -1.65, 2.42, 1.92, 3.85, C.FIRE_RED);
  for (const s of [-1, 1]) {
    b.box(s * 1.23, 1.08, -1.65, 0.06, 1.38, 3.35, C.US_ALUM, true);
  }
  // Roof extension ladder + twin blue Blaulicht beacons on cab roof
  b.box(-0.55, 2.82, -1.35, 0.55, 0.22, 4.4, C.US_ALUM, true);
  b.box(0.45, 2.82, -1.65, 0.62, 0.28, 2.8, C.STEEL, true);
  b.cylY(-0.78, 2.72, 1.95, 0.13, 0.12, 0.22, 6, C.BLUE_LIGHT, true, false);
  b.cylY(0.78, 2.72, 1.95, 0.13, 0.12, 0.22, 6, C.BLUE_LIGHT, true, false);
}

// Two-wheel wooden handcart loaded with boxes & bundles (<= 90 tris)
function buildCart(b) {
  // Wooden cart bed & side rails + twin pulling handles (+z)
  b.box(0, 0.42, -0.1, 0.92, 0.42, 1.35, C.WOOD);
  b.box(-0.36, 0.48, 0.92, 0.07, 0.07, 0.95, C.WOOD_DARK, true);
  b.box(0.36, 0.48, 0.92, 0.07, 0.07, 0.95, C.WOOD_DARK, true);
  // 2 wooden/rubber wheels (6-sided: 2 * 24 = 48 tris -> total with bed & 2 bundles = 48 + 30 + 20? Let's keep <= 90!)
  // Wait: cylX(n=6) = 6*2 + 6 + 6 = 24 tris each -> 2 wheels = 48 tris. Bed (12) + 2 handles (20) + 1 load box (10) = 90 tris!
  for (const s of [-1, 1]) {
    b.cylX(s * 0.52, 0.36, -0.1, 0.36, 0.10, 6, C.WOOD_DARK);
  }
  b.box(0, 0.84, -0.12, 0.78, 0.42, 0.95, C.LUG_TAN, true);
}

// Cluster of 4 abandoned suitcases & bundles on the roadside (<= 50 tris)
function buildSuitcases(b) {
  // 4 boxes with skipBottom=true -> 4 * 10 = 40 tris <= 50!
  b.box(-0.32, 0, 0.05, 0.68, 0.44, 0.22, C.LUG_BRN, true);
  b.box(0.28, 0, -0.12, 0.58, 0.24, 0.44, C.LUG_TAN, true);
  b.box(0.26, 0.24, -0.10, 0.48, 0.20, 0.36, C.LUG_BLU, true);
  b.box(-0.12, 0, 0.38, 0.46, 0.34, 0.28, C.CAR_BEIGE, true);
}

// ---------------- Dispatch ----------------

const BUILDERS = {
  avlb: buildAvlb,
  avlb_folded: buildAvlbFolded,
  avlb_span: buildAvlbSpan,
  mtu20: buildMtu20,
  mtu20_folded: buildMtu20Folded,
  mtu20_span: buildMtu20Span,
  ribbon_bay: buildRibbonBay,
  ribbon_ramp: buildRibbonRamp,
  pmp_bay: buildPmpBay,
  pmp_ramp: buildPmpRamp,
  bridge_boat: buildBridgeBoat,
  pontoon_truck_us: buildPontoonTruckUs,
  pontoon_truck_su: buildPontoonTruckSu,
  mine_patch: buildMinePatch,
  mine_sign: buildMineSign,
  wire_coil: buildWireCoil,
  lane_marker: buildLaneMarker,
  road_crater: buildRoadCrater,
  log_crib: buildLogCrib,
  abatis: buildAbatis,
  dragon_steel: buildDragonSteel,
  shaft_cover: buildShaftCover,
  beam_barrier: buildBeamBarrier,
  cev: buildCev,
  imr: buildImr,
  minelayer_su: buildMinelayerSu,
  line_charge: buildLineCharge,
  command_tent: buildCommandTent,
  gp_tent: buildGpTent,
  aid_station: buildAidStation,
  ambulance_us: buildAmbulanceUs,
  fuel_point: buildFuelPoint,
  ammo_point: buildAmmoPoint,
  antenna_mast: buildAntennaMast,
  water_trailer: buildWaterTrailer,
  staff_tent: buildStaffTent,
  field_kitchen: buildFieldKitchen,
  radio_van: buildRadioVan,
  fuel_truck_su: buildFuelTruckSu,
  ammo_stack_su: buildAmmoStackSu,
  antenna_mast_su: buildAntennaMastSu,
  latrine: buildLatrine,
  sandbag_arc: buildSandbagArc,
  foxhole_cover: buildFoxholeCover,
  net_large: buildNetLarge,
  loaded_car: buildLoadedCar,
  loaded_van: buildLoadedVan,
  tractor_trailer: buildTractorTrailer,
  coach: buildCoach,
  police_van: buildPoliceVan,
  fire_engine: buildFireEngine,
  cart: buildCart,
  suitcases: buildSuitcases,
};

export function buildFieldGeo(THREE, name) {
  const fn = BUILDERS[name];
  if (!fn) throw new Error(`Unknown field piece: ${name}`);
  const b = makeBuilder(THREE);
  fn(b);
  return b.finish();
}
