/* Opening scene models for Mödlareuth, October 1985 (Autumn Forge).
   Preview in neon/morning.html.
   Exports MORNING_LIMITS, MORNING_NAMES, buildMorningGeo(THREE, name).
   Metres, y up, ground at y = 0, front facing +z.
   One BufferGeometry per name with position, normal, color (no uv), outward-wound faces.
   Muted, greyed 1985 palette; no unit names, no readable number plates, no people. */

export const MORNING_LIMITS = {
  // Part 1: the western side
  m151_jeep: 700,
  m151_jeep_open: 700,
  police_car_by: 420,
  police_van_by: 420,
  observation_post_us: 380,
  scope_tripod: 80,
  map_table: 90,
  radio_set: 80,
  visitor_platform: 180,
  warning_board: 30,
};

export const MORNING_NAMES = Object.keys(MORNING_LIMITS);

// Muted, greyed 1985 palette
const C = {
  US_OD: 0x4d563e,
  US_OD_DARK: 0x38402e,
  US_OD_LIGHT: 0x5d664c,
  CANVAS_US: 0x5c6248,
  CANVAS_US_D: 0x494f3a,
  POL_GRN: 0x356244,      // 1985 Bavarian Polizei mint-green (muted)
  POL_GRN_D: 0x284d35,
  POL_WHT: 0xc8c7be,      // off-white body panels
  POL_WHT_D: 0xa8a89e,
  BLUE_LIGHT: 0x2d629c,
  BLUE_LIGHT_D: 0x1e4470,
  AMBER: 0xb07c2e,
  RED_LIGHT: 0x8e2e28,
  HEADLIGHT: 0xd4d0be,
  TIRE: 0x222423,
  TIRE_SIDE: 0x2d2f2e,
  HUB_US: 0x434a36,
  HUB_SILV: 0x858a8a,
  CHROME: 0x9aa09f,
  STEEL: 0x484e52,
  STEEL_DARK: 0x2d3235,
  GUN_METAL: 0x2a2d2f,
  GLASS: 0x233038,
  GLASS_LIGHT: 0x32434c,
  SEAT_OD: 0x454a37,
  WOOD: 0x6f5a43,
  WOOD_DARK: 0x524231,
  WOOD_LIGHT: 0x846e54,
  ROOF_FELT: 0x3d3f3e,
  SANDBAG: 0x8e8266,
  SANDBAG_D: 0x766b52,
  MAP_PAPER: 0xc2bc9e,
  MAP_INK: 0x6c755e,
  THERMOS: 0x7e4236,
  THERMOS_CAP: 0xa2a59f,
  RADIO_FACE: 0x2e332a,
  BOARD_WHT: 0xcac8be,
  BOARD_TRIM: 0x4a4d4c,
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

  function quad(a, b, c, d, hex) {
    tri(a, b, c, hex);
    tri(a, c, d, hex);
  }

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
    quad(p[0], p[1], p[2], p[3], hex); // +z
    quad(p[5], p[4], p[7], p[6], hex); // -z
    quad(p[1], p[5], p[6], p[2], hex); // +x
    quad(p[4], p[0], p[3], p[7], hex); // -x
    quad(p[3], p[2], p[6], p[7], hex); // +y
    quad(p[4], p[5], p[1], p[0], hex); // -y
  }

  // Outward-wound prism extruded along X from a 2D (z, y) polygon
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

  // Outward-wound cylinder along X (wheels, rollers)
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

  // Outward-wound cylinder along Y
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

  // Wheel with tire and inset hubcap on outer face
  function wheel(cx, cy, cz, r, w, n, tireHex, hubHex) {
    cylX(cx, cy, cz, r, w, n, tireHex, true, true);
    const side = cx >= 0 ? 1 : -1;
    // Flat outer hub polygon (n tris instead of 3*n)
    const xh = cx + side * (w * 0.5 + 0.008), rh = r * 0.54;
    const step = Math.PI * 2 / n;
    for (let i = 0; i < n; i++) {
      const a0 = i * step, a1 = (i + 1) * step;
      const p0 = [xh, cy + rh * Math.cos(a0), cz + rh * Math.sin(a0)];
      const p1 = [xh, cy + rh * Math.cos(a1), cz + rh * Math.sin(a1)];
      if (side > 0) tri([xh, cy, cz], p0, p1, hubHex);
      else tri([xh, cy, cz], p1, p0, hubHex);
    }
  }

  // Single outward-facing quad on +/-Z plane (2 tris)
  function panelZ(cx, cy, z, sx, sy, dirZ, hex) {
    const x0 = cx - sx / 2, x1 = cx + sx / 2, y0 = cy - sy / 2, y1 = cy + sy / 2;
    if (dirZ >= 0) quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], hex);
    else quad([x1, y0, z], [x0, y0, z], [x0, y1, z], [x1, y1, z], hex);
  }

  // Single outward-facing quad on +/-X plane (2 tris)
  function panelX(x, cy, cz, sy, sz, dirX, hex) {
    const y0 = cy - sy / 2, y1 = cy + sy / 2, z0 = cz - sz / 2, z1 = cz + sz / 2;
    if (dirX >= 0) quad([x, y0, z1], [x, y0, z0], [x, y1, z0], [x, y1, z1], hex);
    else quad([x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0], hex);
  }

  // Strut/pole between two 3D points (square cross-section)
  function strut(a, b, thick, hex) {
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
    const h = thick * 0.5;
    const ring = (p) => [
      [p[0] - rx * h - sx * h, p[1] - ry * h - sy * h, p[2] - rz * h - sz * h],
      [p[0] + rx * h - sx * h, p[1] + ry * h - sy * h, p[2] + rz * h - sz * h],
      [p[0] + rx * h + sx * h, p[1] + ry * h + sy * h, p[2] + rz * h + sz * h],
      [p[0] - rx * h + sx * h, p[1] - ry * h + sy * h, p[2] - rz * h + sz * h],
    ];
    const r0 = ring(a), r1 = ring(b);
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      quad(r0[j], r0[i], r1[i], r1[j], hex);
    }
    quad(r0[0], r0[1], r0[2], r0[3], hex);
    quad(r1[3], r1[2], r1[1], r1[0], hex);
  }

  function finish() {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    return geo;
  }

  return { tri, quad, box, rotBox, extrudeX, cylX, cylY, cylZ, wheel, panelX, panelZ, strut, finish };
}

// ============================================================================
// PART 1: THE WESTERN SIDE (Mödlareuth, Oct 1985)
// ============================================================================

// Shared M151A2 MUTT lower body, hood, grille, fenders, wheels, rear spare & jerrycan
// Real dimensions: L 3.37 m, W 1.63 m, wheelbase 2.16 m, tire R ~0.35 m
function addM151Chassis(b, wheelSegs = 10) {
  const rW = 0.35, wW = 0.20, zF = 1.08, zR = -1.08, xW = 0.70;
  for (const sx of [-1, 1]) {
    b.wheel(sx * xW, rW, zF, rW, wW, wheelSegs, C.TIRE, C.HUB_US);
    b.wheel(sx * xW, rW, zR, rW, wW, wheelSegs, C.TIRE, C.HUB_US);
  }
  // Underbody frame & axles
  b.box(0, 0.32, 0.0, 0.92, 0.14, 2.75, C.US_OD_DARK, false);
  b.box(0, 0.30, zF, 1.32, 0.09, 0.09, C.STEEL_DARK, true);
  b.box(0, 0.30, zR, 1.32, 0.09, 0.09, C.STEEL_DARK, true);

  // Front nose & hood profile extruded along X
  b.extrudeX(0, 1.14, [
    [1.62, 0.44], [1.62, 0.96], [1.46, 1.04], [0.52, 1.08], [0.52, 0.44],
  ], C.US_OD);

  // Distinctive M151A2 horizontal-slat radiator grille recess
  b.panelZ(0, 0.73, 1.628, 0.84, 0.34, 1, C.STEEL_DARK);
  b.panelZ(0, 0.63, 1.634, 0.80, 0.035, 1, C.US_OD_DARK);
  b.panelZ(0, 0.73, 1.634, 0.80, 0.035, 1, C.US_OD_DARK);
  b.panelZ(0, 0.83, 1.634, 0.80, 0.035, 1, C.US_OD_DARK);

  // Headlights, front fenders & A2 recessed turn signals
  for (const sx of [-1, 1]) {
    b.cylZ(sx * 0.44, 0.82, 1.63, 0.075, 0.075, 0.035, 6, C.HEADLIGHT, true, false);
    b.extrudeX(sx * 0.68, 0.24, [
      [1.56, 0.68], [1.56, 0.82], [1.34, 0.92], [0.74, 0.92], [0.54, 0.78], [0.54, 0.66],
    ], C.US_OD);
    b.panelZ(sx * 0.68, 0.75, 1.568, 0.11, 0.06, 1, C.AMBER);
  }

  // Front steel bumper
  b.box(0, 0.42, 1.69, 1.56, 0.12, 0.10, C.US_OD_DARK, false);

  // Mid & rear body tub (floor + side walls + rear bulkhead)
  b.box(0, 0.44, -0.52, 1.54, 0.10, 2.12, C.US_OD_DARK, false);
  for (const sx of [-1, 1]) {
    b.box(sx * 0.73, 0.54, 0.06, 0.10, 0.30, 0.86, C.US_OD, true);
    b.extrudeX(sx * 0.73, 0.10, [
      [-0.36, 0.54], [-0.36, 1.04], [-1.58, 1.04], [-1.58, 0.58],
      [-1.44, 0.58], [-1.36, 0.76], [-0.80, 0.76], [-0.72, 0.54],
    ], C.US_OD);
  }
  b.box(0, 0.54, -1.56, 1.54, 0.50, 0.08, C.US_OD, true);
  for (const sx of [-1, 1]) {
    b.box(sx * 0.64, 0.44, -1.62, 0.24, 0.12, 0.08, C.US_OD_DARK, false);
    b.panelZ(sx * 0.64, 0.90, -1.608, 0.10, 0.07, -1, C.RED_LIGHT);
  }

  // Rear-mounted spare wheel (right rear) & jerrycan (left rear)
  b.cylZ(0.32, 0.82, -1.69, 0.33, 0.33, 0.18, 8, C.TIRE, false, true);
  b.box(-0.42, 0.56, -1.69, 0.34, 0.46, 0.16, C.US_OD_DARK, false);

  // Rear-right antenna mount bracket + long whip antenna (~3.0 m tip)
  b.box(0.76, 0.88, -1.42, 0.10, 0.16, 0.10, C.STEEL_DARK, false);
  b.strut([0.78, 1.02, -1.42], [0.78, 2.05, -1.50], 0.022, C.STEEL_DARK);
  b.strut([0.78, 2.05, -1.50], [0.78, 3.05, -1.72], 0.014, C.STEEL_DARK);
}

// 1. m151_jeep: M151A2 with canvas top and long whip antenna (limit 700)
function buildM151Jeep(b) {
  addM151Chassis(b, 10);

  // Slightly raked windshield frame + glass
  b.rotBox(0, 1.38, 0.44, 1.48, 0.62, 0.06, -0.22, 0, 0, C.US_OD_DARK);
  b.rotBox(0, 1.38, 0.45, 1.34, 0.48, 0.065, -0.22, 0, 0, C.GLASS);

  // Canvas soft top roof & side curtains (real H = 1.80 m)
  b.extrudeX(0, 1.50, [
    [0.38, 1.66], [0.32, 1.76], [-0.42, 1.82], [-1.36, 1.78], [-1.52, 1.68], [-1.52, 1.04], [0.38, 1.04],
  ], C.CANVAS_US);
  // Canvas side windows, rear window & lower canvas door flaps
  for (const sx of [-1, 1]) {
    b.panelX(sx * 0.758, 1.39, 0.04, 0.40, 0.54, sx, C.GLASS);
    b.panelX(sx * 0.758, 1.41, -0.82, 0.34, 0.70, sx, C.GLASS);
    b.panelX(sx * 0.758, 0.90, 0.06, 0.42, 0.76, sx, C.CANVAS_US_D);
    b.box(sx * 0.84, 1.24, 0.48, 0.09, 0.14, 0.03, C.STEEL_DARK, true);
  }
  b.panelZ(0, 1.43, -1.528, 0.78, 0.34, -1, C.GLASS);
  // Roof bow ribs along canvas top
  for (const z of [-0.35, -1.15]) {
    b.box(0, 1.79, z, 1.46, 0.03, 0.05, C.CANVAS_US_D, true);
  }
}

// 2. m151_jeep_open: M151A2 open, no top, pedestal machine gun (limit 700)
function buildM151JeepOpen(b) {
  addM151Chassis(b, 8);

  // Upright windshield frame + glass
  b.rotBox(0, 1.36, 0.44, 1.48, 0.58, 0.06, -0.22, 0, 0, C.US_OD_DARK);
  b.rotBox(0, 1.36, 0.45, 1.34, 0.44, 0.065, -0.22, 0, 0, C.GLASS);

  // Interior: dashboard, steering column & wheel
  b.box(0, 0.86, 0.42, 1.44, 0.20, 0.18, C.US_OD_DARK, true);
  b.strut([0.38, 0.88, 0.40], [0.38, 1.12, 0.14], 0.035, C.STEEL_DARK);
  b.rotBox(0.38, 1.14, 0.12, 0.30, 0.30, 0.035, 0.65, 0, 0, C.TIRE);

  // Two front seats + rear bench seat
  for (const sx of [-1, 1]) {
    b.box(sx * 0.38, 0.56, -0.14, 0.44, 0.14, 0.44, C.SEAT_OD, true);
    b.rotBox(sx * 0.38, 0.86, -0.34, 0.44, 0.46, 0.10, -0.14, 0, 0, C.SEAT_OD);
  }
  b.box(0, 0.62, -1.16, 1.18, 0.14, 0.40, C.SEAT_OD, true);

  // Center pedestal mount (M4/M142) + M60 7.62mm machine gun facing +z (clears windshield top)
  b.box(0, 0.54, -0.64, 0.09, 1.18, 0.09, C.STEEL_DARK, true);
  b.strut([0, 1.22, -0.64], [0, 0.54, -0.98], 0.035, C.STEEL_DARK);
  // M60 receiver, buttstock, barrel & side ammo box
  b.box(0, 1.72, -0.60, 0.10, 0.13, 0.54, C.GUN_METAL, true);
  b.box(0, 1.69, -0.98, 0.07, 0.11, 0.28, C.STEEL_DARK, true);
  b.cylZ(0, 1.80, -0.04, 0.022, 0.018, 0.64, 5, C.GUN_METAL, true, false);
  b.box(-0.14, 1.64, -0.58, 0.12, 0.18, 0.24, C.US_OD_DARK, true);
}

// 3. police_car_by: 1985 Bavarian police car (BMW E28 5-series, green & white, limit 420)
// Real specs: L 4.62 m, W 1.70 m, H 1.41 m (+ roof bar ~1.63 m), wheelbase 2.63 m
function buildPoliceCarBy(b) {
  const rW = 0.31, wW = 0.19, zF = 1.32, zR = -1.30, xW = 0.74;
  // 4 wheels (8-sided tires + 8-tri flat hub = 40 tris each -> 160 tris)
  for (const sx of [-1, 1]) {
    b.wheel(sx * xW, rW, zF, rW, wW, 8, C.TIRE, C.HUB_SILV);
    b.wheel(sx * xW, rW, zR, rW, wW, 8, C.TIRE, C.HUB_SILV);
  }
  // Underbody pan
  b.box(0, 0.22, 0.0, 1.44, 0.10, 4.10, C.STEEL_DARK, false);

  // 1985 Bavarian Polizei livery: green front fenders/hood & rear quarters/trunk,
  // off-white doors and roof
  b.extrudeX(0, 1.68, [
    [2.26, 0.34], [2.28, 0.74], [2.14, 0.84], [0.88, 0.90], [0.88, 0.30],
  ], C.POL_GRN);
  b.box(0, 0.30, -0.14, 1.68, 0.60, 2.04, C.POL_WHT, true);
  for (const sx of [-1, 1]) {
    b.panelX(sx * 0.848, 0.37, -0.14, 0.14, 2.04, sx, C.POL_GRN_D);
  }
  b.extrudeX(0, 1.68, [
    [-1.16, 0.30], [-1.16, 0.90], [-2.22, 0.86], [-2.28, 0.78], [-2.26, 0.34],
  ], C.POL_GRN);

  // Greenhouse / cabin (white pillars & roof, dark glass inset)
  b.extrudeX(0, 1.46, [
    [0.86, 0.90], [0.46, 1.40], [-0.94, 1.40], [-1.42, 0.88],
  ], C.POL_WHT);
  b.rotBox(0, 1.15, 0.67, 1.34, 0.56, 0.03, -0.68, 0, 0, C.GLASS);
  b.rotBox(0, 1.14, -1.18, 1.34, 0.58, 0.03, 0.76, 0, 0, C.GLASS);
  for (const sx of [-1, 1]) {
    b.panelX(sx * 0.738, 1.14, -0.22, 0.36, 1.52, sx, C.GLASS);
    b.panelX(sx * 0.744, 1.14, -0.16, 0.38, 0.08, sx, C.POL_WHT_D);
  }

  // Front grille (dark BMW fascia), twin headlights, taillights & bumpers
  b.panelZ(0, 0.65, 2.286, 1.54, 0.18, 1, C.STEEL_DARK);
  b.panelZ(0, 0.65, 2.292, 0.16, 0.18, 1, C.CHROME);
  for (const sx of [-1, 1]) {
    b.panelZ(sx * 0.56, 0.65, 2.292, 0.30, 0.11, 1, C.HEADLIGHT);
    b.panelZ(sx * 0.56, 0.69, -2.286, 0.34, 0.14, -1, C.RED_LIGHT);
  }
  b.box(0, 0.36, 2.31, 1.72, 0.10, 0.10, C.STEEL_DARK, false);
  b.box(0, 0.36, -2.31, 1.72, 0.10, 0.10, C.STEEL_DARK, false);

  // Roof lightbar (Hella RTK-3 style: white center speaker box + twin blue beacons)
  b.box(0, 1.40, -0.18, 1.24, 0.05, 0.22, C.STEEL_DARK, false);
  b.box(0, 1.45, -0.18, 0.52, 0.14, 0.20, C.POL_WHT, true);
  for (const sx of [-1, 1]) {
    b.cylY(sx * 0.46, 1.45, -0.18, 0.09, 0.075, 0.16, 6, C.BLUE_LIGHT, true, false);
  }
}

// 4. police_van_by: VW T3 Transporter van, Bavarian police green & white (limit 420)
// Real specs: L 4.57 m, W 1.85 m, H 1.95 m (+ beacons ~2.18 m), wheelbase 2.46 m
function buildPoliceVanBy(b) {
  const rW = 0.33, wW = 0.20, zF = 1.23, zR = -1.23, xW = 0.80;
  // 4 wheels (8-sided tires + flat hub -> 160 tris)
  for (const sx of [-1, 1]) {
    b.wheel(sx * xW, rW, zF, rW, wW, 8, C.TIRE, C.HUB_SILV);
    b.wheel(sx * xW, rW, zR, rW, wW, 8, C.TIRE, C.HUB_SILV);
  }
  b.box(0, 0.26, 0.0, 1.56, 0.10, 4.10, C.STEEL_DARK, false);

  // Lower body shell (green, crisp T3 slab sides with slightly angled front nose)
  b.extrudeX(0, 1.84, [
    [2.24, 0.34], [2.28, 0.92], [2.16, 1.18], [-2.26, 1.18], [-2.26, 0.34],
  ], C.POL_GRN);

  // Upper body / window band & roof (white, classic Polizei T3 two-tone)
  b.extrudeX(0, 1.80, [
    [2.16, 1.18], [1.86, 1.88], [1.62, 1.95], [-2.06, 1.95], [-2.24, 1.84], [-2.26, 1.18],
  ], C.POL_WHT);

  // Front windshield (raked) & rear tailgate window
  b.rotBox(0, 1.53, 2.02, 1.62, 0.64, 0.03, -0.38, 0, 0, C.GLASS);
  b.panelZ(0, 1.55, -2.268, 1.42, 0.46, -1, C.GLASS);
  // Side windows (3 panes per side) & side mirrors
  for (const sx of [-1, 1]) {
    b.panelX(sx * 0.908, 1.52, 1.38, 0.50, 0.90, sx, C.GLASS);
    b.panelX(sx * 0.908, 1.52, 0.08, 0.50, 1.24, sx, C.GLASS);
    b.panelX(sx * 0.908, 1.52, -1.36, 0.50, 1.18, sx, C.GLASS);
    b.box(sx * 0.98, 1.34, 1.72, 0.08, 0.16, 0.04, C.STEEL_DARK, true);
  }

  // Distinctive VW T3 dual front grilles, headlights, indicators & taillights
  b.panelZ(0, 0.95, 2.278, 1.62, 0.22, 1, C.STEEL_DARK);
  b.panelZ(0, 0.62, 2.270, 1.10, 0.16, 1, C.STEEL_DARK);
  for (const sx of [-1, 1]) {
    b.panelZ(sx * 0.64, 0.95, 2.286, 0.24, 0.16, 1, C.HEADLIGHT);
    b.panelZ(sx * 0.78, 0.76, 2.278, 0.12, 0.07, 1, C.AMBER);
    b.panelZ(sx * 0.76, 0.78, -2.268, 0.16, 0.28, -1, C.RED_LIGHT);
  }
  b.box(0, 0.34, 2.31, 1.88, 0.12, 0.10, C.STEEL_DARK, false);
  b.box(0, 0.34, -2.31, 1.88, 0.12, 0.10, C.STEEL_DARK, false);

  // Roof lightbar & rear blue beacon
  b.box(0, 1.95, 1.26, 1.30, 0.05, 0.22, C.STEEL_DARK, false);
  b.box(0, 2.00, 1.26, 0.48, 0.14, 0.20, C.POL_WHT, true);
  for (const sx of [-1, 1]) {
    b.cylY(sx * 0.48, 2.00, 1.26, 0.095, 0.08, 0.17, 6, C.BLUE_LIGHT, true, false);
  }
  b.cylY(0, 1.95, -1.72, 0.085, 0.07, 0.16, 6, C.BLUE_LIGHT, true, false);
}

// 5. observation_post_us: US wooden lookout platform with roof, ladder & sandbags (~5 m high, limit 380)
// UNSURE: exact Mödlareuth US Army wooden OP footprint & roof pitch; built to ~2.4x2.4 m deck at 3.0 m, roof peak 5.2 m.
function buildObservationPostUs(b) {
  const half = 1.15, deckY = 3.00, eaveY = 4.75, peakY = 5.20;

  // Sandbag base revetment around the four corner legs (4 stacked banks)
  for (const sz of [-1, 1]) {
    b.box(0, 0, sz * 1.46, 2.56, 0.56, 0.40, C.SANDBAG, true);
  }
  for (const sx of [-1, 1]) {
    b.box(sx * 1.46, 0, 0, 0.40, 0.56, 2.48, C.SANDBAG_D, true);
  }

  // 4 heavy timber corner posts from ground to eave
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      b.box(sx * half, 0, sz * half, 0.16, eaveY, 0.16, C.WOOD_DARK, true);
    }
  }

  // Diagonal X-bracing on left, right, and front faces
  b.strut([-half, 0.55, half], [half, deckY - 0.1, half], 0.09, C.WOOD);
  b.strut([half, 0.55, half], [-half, deckY - 0.1, half], 0.09, C.WOOD);
  for (const sx of [-1, 1]) {
    b.strut([sx * half, 0.55, -half], [sx * half, deckY - 0.1, half], 0.09, C.WOOD);
    b.strut([sx * half, 0.55, half], [sx * half, deckY - 0.1, -half], 0.09, C.WOOD);
  }

  // Platform deck
  b.box(0, deckY - 0.14, 0, 2.66, 0.18, 2.66, C.WOOD_LIGHT, false);

  // Timber parapet walls on 4 sides (gap at back right for ladder)
  b.box(0, deckY + 0.04, half + 0.06, 2.52, 0.96, 0.10, C.WOOD, true);
  b.box(-half - 0.06, deckY + 0.04, 0, 0.10, 0.96, 2.52, C.WOOD, true);
  b.box(half + 0.06, deckY + 0.04, 0, 0.10, 0.96, 2.52, C.WOOD, true);
  b.box(-0.62, deckY + 0.04, -half - 0.06, 1.24, 0.96, 0.10, C.WOOD, true);

  // Sandbags stacked along front and side parapets for cover
  b.box(0, deckY + 0.04, half - 0.14, 2.16, 0.84, 0.28, C.SANDBAG, true);
  for (const sx of [-1, 1]) {
    b.box(sx * (half - 0.14), deckY + 0.04, 0.08, 0.28, 0.72, 1.88, C.SANDBAG_D, true);
  }

  // Sloped gabled timber roof with overhang
  b.extrudeX(0, 3.04, [
    [1.56, eaveY - 0.08], [1.56, eaveY], [0, peakY], [-1.56, eaveY], [-1.56, eaveY - 0.08], [0, peakY - 0.10],
  ], C.ROOF_FELT);
  b.box(0, eaveY - 0.14, half, 2.46, 0.12, 0.12, C.WOOD_DARK, false);
  b.box(0, eaveY - 0.14, -half, 2.46, 0.12, 0.12, C.WOOD_DARK, false);

  // Wooden access ladder leaning against back right (-z, x = +0.52)
  const lx = 0.52, zBot = -2.20, zTop = -1.24;
  b.strut([lx - 0.24, 0.02, zBot], [lx - 0.24, deckY + 0.35, zTop], 0.06, C.WOOD_LIGHT);
  b.strut([lx + 0.24, 0.02, zBot], [lx + 0.24, deckY + 0.35, zTop], 0.06, C.WOOD_LIGHT);
  for (let i = 1; i <= 6; i++) {
    const t = i / 7;
    const ry = t * (deckY + 0.08);
    const rz = zBot + t * (zTop - zBot);
    b.box(lx, ry, rz, 0.48, 0.04, 0.05, C.WOOD, true);
  }
}

// 6. scope_tripod: Large border observation binoculars on a tripod (limit 80)
function buildScopeTripod(b) {
  const headY = 1.36;
  const legAngles = [0.2, 2.3, 4.4];
  for (const a of legAngles) {
    b.strut([Math.cos(a) * 0.48, 0.02, Math.sin(a) * 0.48], [Math.cos(a) * 0.06, headY - 0.04, Math.sin(a) * 0.06], 0.036, C.WOOD_DARK);
  }
  b.box(0, headY - 0.06, 0, 0.16, 0.08, 0.16, C.US_OD_DARK, false);
  b.box(0, headY + 0.02, 0, 0.12, 0.12, 0.08, C.STEEL_DARK, true);
  for (const sx of [-1, 1]) {
    b.box(sx * 0.085, headY + 0.12, 0.04, 0.10, 0.10, 0.42, C.US_OD, true);
  }
}

// 7. map_table: Folding field table with map and thermos (limit 90)
function buildMapTable(b) {
  b.box(0, 0.72, 0, 1.26, 0.05, 0.74, C.US_OD, false);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      b.strut([sx * 0.56, 0.02, sz * 0.30], [sx * 0.48, 0.72, sz * 0.24], 0.032, C.STEEL_DARK);
    }
  }
  b.box(-0.08, 0.77, 0.0, 0.72, 0.012, 0.52, C.MAP_PAPER, true);
  b.quad([-0.34, 0.784, 0.16], [0.14, 0.784, 0.16], [0.14, 0.784, -0.14], [-0.34, 0.784, -0.14], C.MAP_INK);
  b.cylY(0.42, 0.77, -0.12, 0.048, 0.044, 0.28, 5, C.THERMOS, true, false);
}

// 8. radio_set: Field radio (AN/PRC-77 / VRC-12) with handset on a wooden crate (limit 80)
function buildRadioSet(b) {
  b.box(0, 0, 0, 0.68, 0.42, 0.44, C.WOOD, true);
  b.box(0, 0.40, 0, 0.72, 0.04, 0.48, C.WOOD_DARK, true);
  b.box(-0.06, 0.44, 0.0, 0.36, 0.28, 0.24, C.US_OD_DARK, true);
  b.box(-0.06, 0.47, 0.12, 0.30, 0.22, 0.03, C.RADIO_FACE, true);
  // Handset + earpiece cup resting beside radio
  b.box(0.22, 0.44, 0.04, 0.07, 0.06, 0.22, C.STEEL_DARK, true);
  b.box(0.22, 0.48, 0.11, 0.08, 0.06, 0.07, C.STEEL_DARK, true);
  // Whip antenna rising from top-left of radio
  b.strut([-0.18, 0.72, -0.02], [-0.22, 1.56, -0.08], 0.016, C.STEEL_DARK);
}

// 9. visitor_platform: Wooden steps and platform to look over the Mödlareuth wall (limit 180)
// UNSURE: exact Mödlareuth viewing platform width/height; built with 2.10 m deck height so a 1.8 m person sees over a ~3.3 m wall.
function buildVisitorPlatform(b) {
  const w = 2.40, d = 1.90, deckY = 2.10, railY = 3.10, px = w * 0.5 - 0.08;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      b.box(sx * px, 0, sz * (d * 0.5 - 0.08), 0.14, railY, 0.14, C.WOOD_DARK, true);
    }
  }
  b.box(0, deckY - 0.12, 0, w, 0.12, d, C.WOOD_LIGHT, false);
  // Top safety rails on front (+z), left (-x), right (+x) + front mid rail
  b.box(0, railY - 0.08, d * 0.5 - 0.08, w, 0.08, 0.08, C.WOOD, true);
  b.box(0, deckY + 0.48, d * 0.5 - 0.08, w, 0.07, 0.07, C.WOOD, true);
  for (const sx of [-1, 1]) {
    b.box(sx * px, railY - 0.08, 0, 0.08, 0.08, d, C.WOOD, true);
  }
  // Grounded bottom newel posts + angled handrails anchored straight into rear deck corner posts
  for (const sx of [-1, 1]) {
    b.box(sx * px, 0, -3.05, 0.10, 1.05, 0.10, C.WOOD_DARK, true);
    b.strut([sx * px, 1.00, -3.05], [sx * px, railY - 0.06, -d * 0.5 + 0.08], 0.07, C.WOOD);
  }
  // 5-step wide wooden stair flight descending back (-z)
  b.extrudeX(0, w - 0.24, [
    [-3.10, 0.0], [-0.95, 0.0], [-0.95, 1.75], [-1.38, 1.75], [-1.38, 1.40],
    [-1.81, 1.40], [-1.81, 1.05], [-2.24, 1.05], [-2.24, 0.70], [-2.67, 0.70],
    [-2.67, 0.35], [-3.10, 0.35],
  ], C.WOOD_LIGHT);
}

// 10. warning_board: Blank white border warning board on two posts (limit 30)
function buildWarningBoard(b) {
  b.box(-0.42, 0, 0, 0.08, 2.05, 0.08, C.WOOD_DARK, true);
  b.box(0.42, 0, 0, 0.08, 2.05, 0.08, C.WOOD_DARK, true);
  b.box(0, 1.18, 0.07, 1.16, 0.78, 0.05, C.BOARD_WHT, true);
}

// ============================================================================
// DISPATCH
// ============================================================================

const BUILDERS = {
  m151_jeep: buildM151Jeep,
  m151_jeep_open: buildM151JeepOpen,
  police_car_by: buildPoliceCarBy,
  police_van_by: buildPoliceVanBy,
  observation_post_us: buildObservationPostUs,
  scope_tripod: buildScopeTripod,
  map_table: buildMapTable,
  radio_set: buildRadioSet,
  visitor_platform: buildVisitorPlatform,
  warning_board: buildWarningBoard,
};

export function buildMorningGeo(THREE, name) {
  const fn = BUILDERS[name];
  if (!fn) throw new Error(`Unknown morning piece: ${name}`);
  const b = makeBuilder(THREE);
  fn(b);
  return b.finish();
}
