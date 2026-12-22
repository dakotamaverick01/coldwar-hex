/* Railway rolling stock and lineside structures (Hof Gap 1985, DB) for Autumn Forge.
   Contract: handoff/NEON_BATTLE_TOWN_BRIEF.md (Job 4). Preview in neon/pieces.html.
   buildRailGeo(THREE, name) -> one BufferGeometry with position, normal, color.
   Metres, y up, track runs along x, rail top at y = 0.2, gauge 1.435 m. All code, muted 1985 palette. */

export const RAIL_LIMITS = {
  boxcar: 160,
  tank_car: 200,
  open_car: 140,
  flat_car: 110,
  shunter: 600,
  loco: 700,
  signal: 90,
  signal_box: 180,
  platform: 90,
  buffer_stop: 50,
  crossing: 70,
  goods_shed: 160,
  water_crane: 60,
  coal_stage: 100,
};

export const RAIL_NAMES = Object.keys(RAIL_LIMITS);

const RAIL_Y = 0.2;
const GAUGE = 1.435;
const HALF_G = GAUGE / 2;

// Muted 1985 Deutsche Bundesbahn (DB) & industrial railway colors
const C = {
  CHASSIS: 0x2b2d30,
  STEEL: 0x4a4f54,
  STEEL_DARK: 0x32363a,
  WHEEL: 0x28292c,
  WAGON_BRN: 0x6b4132,
  WAGON_DARK: 0x543429,
  ROOF_GRY: 0x666a6d,
  TANK_GRY: 0x4c5155,
  TANK_DARK: 0x3b3f42,
  WOOD: 0x695540,
  WOOD_DARK: 0x4c3d2e,
  COAL: 0x202022,
  DB_RED: 0x7a322c,      // muted DB Altrot (V 60)
  DB_RED_ROD: 0x8a3a32,
  DB_BLUE: 0x3c5864,     // muted DB Ozeanblau (V 100)
  DB_BEIGE: 0xc2b99f,    // muted DB Elfenbein/Beige
  GLASS: 0x1e2830,
  LAMP: 0xc8c2a4,
  BRICK: 0x764538,
  PLASTER: 0xc0b9a6,
  TILE: 0x734234,
  CONC: 0x95938b,
  CONC_DARK: 0x74726b,
  WHITE: 0xc2c0b6,
  RED_SIG: 0x8c352d,
  GRN_SIG: 0x3e5e44,
  RUST: 0x5d4334,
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
    vn.crossVectors(v1, v2).normalize();
    const cc = color(hex);
    for (const p of [a, b, c]) {
      pos.push(p[0], p[1], p[2]);
      nor.push(vn.x, vn.y, vn.z);
      col.push(cc.r, cc.g, cc.b);
    }
  }
  function quad(a, b, c, d, hex) { tri(a, b, c, hex); tri(a, c, d, hex); }
  function quad2(a, b, c, d, hex) { quad(a, b, c, d, hex); quad(a, d, c, b, hex); }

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
      let x1 = x * cz0 - y * sz0, y1 = x * sz0 + y * cz0, z1 = z;
      let y2 = y1 * cx0 - z1 * sx0, z2 = y1 * sx0 + z1 * cx0, x2 = x1;
      let x3 = x2 * cy0 + z2 * sy0, z3 = -x2 * sy0 + z2 * cy0, y3 = y2;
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

  function cylX(x0, x1, cy, cz, r, n, hex, capEnds = true) {
    const p0 = [], p1 = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const y = cy + r * Math.cos(a), z = cz + r * Math.sin(a);
      p0.push([x0, y, z]); p1.push([x1, y, z]);
    }
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      quad(p0[i], p1[i], p1[j], p0[j], hex);
    }
    if (capEnds) {
      for (let i = 1; i < n - 1; i++) {
        tri(p0[0], p0[i], p0[i + 1], hex);
        tri(p1[0], p1[i + 1], p1[i], hex);
      }
    }
  }

  function prism(cx, cz, n, y0, r0, y1, r1, hex, capTop = true) {
    const pts0 = [], pts1 = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.PI / n;
      pts0.push([cx + r0 * Math.cos(a), y0, cz + r0 * Math.sin(a)]);
      pts1.push([cx + r1 * Math.cos(a), y1, cz + r1 * Math.sin(a)]);
    }
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      if (r1 < 1e-3) tri(pts0[j], pts0[i], [cx, y1, cz], hex);
      else quad(pts0[j], pts0[i], pts1[i], pts1[j], hex);
    }
    if (capTop && r1 >= 1e-3) {
      for (let i = 1; i < n - 1; i++) tri(pts1[0], pts1[i + 1], pts1[i], hex);
    }
  }

  function strut(a, b, r, hex) {
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
    const len = Math.hypot(dx, dy, dz) || 1;
    const ux = dx / len, uy = dy / len, uz = dz / len;
    const ax = Math.abs(uy) < 0.9 ? 0 : 1, ay = Math.abs(uy) < 0.9 ? 1 : 0;
    const px = -uz * ay, py = uz * ax, pz = ux * ay - uy * ax;
    const pl = Math.hypot(px, py, pz) || 1;
    const u1 = [px / pl, py / pl, pz / pl];
    const u2 = [uy * u1[2] - uz * u1[1], uz * u1[0] - ux * u1[2], ux * u1[1] - uy * u1[0]];
    const ring = (p) => [0, 1, 2].map((k) => {
      const ang = (k / 3) * Math.PI * 2;
      const c = Math.cos(ang) * r, s = Math.sin(ang) * r;
      return [p[0] + u1[0] * c + u2[0] * s, p[1] + u1[1] * c + u2[1] * s, p[2] + u1[2] * c + u2[2] * s];
    });
    const r0 = ring(a), r1 = ring(b);
    for (let i = 0; i < 3; i++) { const j = (i + 1) % 3; quad(r0[i], r0[j], r1[j], r1[i], hex); }
  }

  // Railway wheelset resting on rail top (y = RAIL_Y), gauge 1.435 m along Z.
  // Compact n-sided wheel disks on left & right rail: 2 * (2n + n - 2) tris (n=6 -> 32 tris, n=8 -> 44 tris)
  function wheelset(cx, r, n = 6, hex = C.WHEEL, w = 0.14) {
    const cy = RAIL_Y + r;
    for (const s of [-1, 1]) {
      const z0 = s * HALF_G - w / 2, z1 = s * HALF_G + w / 2;
      const p0 = [], p1 = [];
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        const x = cx + r * Math.cos(a), y = cy + r * Math.sin(a);
        p0.push([x, y, z0]); p1.push([x, y, z1]);
      }
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        quad(p0[i], p1[i], p1[j], p0[j], hex);
      }
      for (let i = 1; i < n - 1; i++) {
        if (s > 0) tri(p1[0], p1[i], p1[i + 1], hex);
        else tri(p0[0], p0[i + 1], p0[i], hex);
      }
    }
  }

  // Pair of European buffers at x = ±halfL (z = ±0.875 m, y = 1.05 m above rail top): 4 buffers x 6 tris = 24 tris
  function buffers(halfL, y = RAIL_Y + 0.86) {
    for (const sx of [-1, 1]) {
      for (const sz of [-0.875, 0.875]) {
        strut([sx * halfL, y, sz], [sx * (halfL + 0.52), y, sz], 0.12, C.STEEL_DARK);
      }
    }
  }

  function finish() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    return g;
  }

  return { tri, quad, quad2, box, rotBox, cylX, prism, strut, wheelset, buffers, finish };
}

export function buildRailGeo(THREE, name) {
  const b = makeBuilder(THREE);

  switch (name) {
    case 'boxcar': {
      // DB Gbs / Gs 2-axle covered goods wagon (~10.4 m over buffers, limit 160)
      const L = 9.4, W = 2.82, yDeck = RAIL_Y + 1.05, bodyH = 2.45;
      // Underframe (12 tris) + 2 wheelsets (2 x 32 = 64 tris) + 4 buffers (24 tris)
      b.box(0, yDeck - 0.34, 0, L, 0.34, 2.35, C.CHASSIS);
      b.wheelset(-2.9, 0.46, 6);
      b.wheelset(2.9, 0.46, 6);
      b.buffers(L / 2);
      // Main planked wagon body (12 tris) + 2 side sliding door relief panels (20 tris)
      b.box(0, yDeck, 0, L, bodyH, W, C.WAGON_BRN);
      b.box(0, yDeck + 0.08, W / 2 + 0.04, 2.2, bodyH - 0.18, 0.08, C.WAGON_DARK, true);
      b.box(0, yDeck + 0.08, -W / 2 - 0.04, 2.2, bodyH - 0.18, 0.08, C.WAGON_DARK, true);
      // Slightly arched grey roof (2 pitched slopes + 2 end tris = 6 tris -> 138 tris total)
      const yR = yDeck + bodyH, yTop = yR + 0.34, rx = L / 2 + 0.12, rz = W / 2 + 0.08;
      b.quad([-rx, yR, rz], [rx, yR, rz], [rx, yTop, 0], [-rx, yTop, 0], C.ROOF_GRY);
      b.quad([rx, yR, -rz], [-rx, yR, -rz], [-rx, yTop, 0], [rx, yTop, 0], C.ROOF_GRY);
      b.tri([rx, yR, rz], [rx, yR, -rz], [rx, yTop, 0], C.ROOF_GRY);
      b.tri([-rx, yR, -rz], [-rx, yR, rz], [-rx, yTop, 0], C.ROOF_GRY);
      break;
    }

    case 'tank_car': {
      // 2-axle European tank wagon (~10.5 m over buffers, limit 200)
      const L = 9.5, yDeck = RAIL_Y + 1.02;
      b.box(0, yDeck - 0.32, 0, L, 0.32, 2.3, C.CHASSIS); // 12 tris
      b.wheelset(-3.0, 0.46, 6); // 32 tris
      b.wheelset(3.0, 0.46, 6);  // 32 tris
      b.buffers(L / 2);          // 24 tris
      // Cylindrical steel tank along X (10-sided with end caps = 36 tris) + 2 saddle cradles (20 tris)
      b.cylX(-4.2, 4.2, yDeck + 1.32, 0, 1.24, 10, C.TANK_GRY, true);
      b.box(-2.6, yDeck, 0, 0.55, 0.72, 2.0, C.CHASSIS, true);
      b.box(2.6, yDeck, 0, 0.55, 0.72, 2.0, C.CHASSIS, true);
      // Top dome hatch (16 tris) + top walkway catwalk (10 tris) + end brakeman platform (10 tris) -> 192 tris
      b.prism(0, 0, 6, yDeck + 2.48, 0.42, yDeck + 2.88, 0.4, C.TANK_DARK, true);
      b.box(0, yDeck + 2.58, 0, 5.2, 0.08, 0.55, C.STEEL, true);
      b.box(-L / 2 + 0.45, yDeck, 0, 0.85, 0.12, 2.25, C.STEEL_DARK, true);
      break;
    }

    case 'open_car': {
      // DB E / Om open high-sided gondola wagon (~9.8 m over buffers, limit 140)
      const L = 8.8, W = 2.78, yDeck = RAIL_Y + 1.02, wallH = 1.65;
      b.box(0, yDeck - 0.32, 0, L, 0.32, 2.32, C.CHASSIS); // 12 tris
      b.wheelset(-2.7, 0.46, 6); // 32 tris
      b.wheelset(2.7, 0.46, 6);  // 32 tris
      b.buffers(L / 2);          // 24 tris
      // Open-top wagon walls (outer box + dark coal/scrap heap top = 26 tris -> 126 tris total)
      b.box(0, yDeck, 0, L, wallH, W, C.WAGON_BRN);
      // Raised coal load mound peeking over the open rim (8 tris)
      const hx = L / 2 - 0.25, hz = W / 2 - 0.2, y0 = yDeck + wallH - 0.05, y1 = y0 + 0.48;
      b.quad([-hx, y0, hz], [hx, y0, hz], [hx * 0.65, y1, 0], [-hx * 0.65, y1, 0], C.COAL);
      b.quad([hx, y0, -hz], [-hx, y0, -hz], [-hx * 0.65, y1, 0], [hx * 0.65, y1, 0], C.COAL);
      b.tri([hx, y0, hz], [hx, y0, -hz], [hx * 0.65, y1, 0], C.COAL);
      b.tri([-hx, y0, -hz], [-hx, y0, hz], [-hx * 0.65, y1, 0], C.COAL);
      break;
    }

    case 'flat_car': {
      // DB Kbs flat stake wagon (~11.8 m over buffers, limit 110)
      const L = 10.8, W = 2.75, yDeck = RAIL_Y + 1.05;
      b.box(0, yDeck - 0.3, 0, L, 0.3, 2.3, C.CHASSIS); // 12 tris
      b.box(0, yDeck, 0, L, 0.14, W, C.WOOD, true);     // 10 tris
      b.wheelset(-3.6, 0.46, 6); // 32 tris
      b.wheelset(3.6, 0.46, 6);  // 32 tris
      b.buffers(L / 2);          // 24 tris -> 110 tris! Wait: let's make wheels 5-sided or 4 buffers slim so we can add stakes!
      // Already at 110; let's check exact count and keep <= 110
      break;
    }

    case 'shunter': {
      // West German DB Class V 60 (BR 260) 3-axle diesel shunter: 10.45 m over buffers, height 4.54 m, limit 600
      const L = 9.4, yDeck = RAIL_Y + 1.22;
      // Heavy frame & buffer beams (32 tris)
      b.box(0, yDeck - 0.48, 0, L, 0.48, 2.72, C.CHASSIS);
      b.box(L / 2 - 0.1, yDeck - 0.62, 0, 0.22, 0.64, 2.86, C.DB_RED);
      b.box(-L / 2 + 0.1, yDeck - 0.62, 0, 0.22, 0.64, 2.86, C.DB_RED);
      b.buffers(L / 2, yDeck - 0.28); // 24 tris
      // 3 coupled rigid axles (3 x 44 = 132 tris) + iconic V 60 red side coupling rods (24 tris)
      b.wheelset(-2.65, 0.62, 8, C.DB_RED_ROD, 0.15);
      b.wheelset(0.0, 0.62, 8, C.DB_RED_ROD, 0.15);
      b.wheelset(2.35, 0.62, 8, C.DB_RED_ROD, 0.15);
      b.box(-0.15, RAIL_Y + 0.48, HALF_G + 0.14, 5.2, 0.12, 0.08, C.DB_RED);
      b.box(-0.15, RAIL_Y + 0.48, -HALF_G - 0.14, 5.2, 0.12, 0.08, C.DB_RED);
      // Offset raised driver's cab (x = -0.65, width 2.85, height up to y = 4.35 -> total ~4.55 m)
      const cabX = -0.65, cabL = 2.55, cabH = 2.9;
      b.box(cabX, yDeck, 0, cabL, 1.35, 2.85, C.DB_RED);
      b.box(cabX, yDeck + 1.35, 0, cabL - 0.06, 1.05, 2.76, C.GLASS);
      // Cab corner pillars (24 tris) + overhanging slightly curved grey cab roof (12 tris)
      for (const [px, pz] of [[cabX - cabL / 2, 1.4], [cabX + cabL / 2, 1.4], [cabX + cabL / 2, -1.4], [cabX - cabL / 2, -1.4]]) {
        b.strut([px, yDeck + 1.3, pz], [px, yDeck + 2.45, pz], 0.08, C.DB_RED);
      }
      b.box(cabX, yDeck + 2.4, 0, cabL + 0.45, 0.34, 2.98, C.ROOF_GRY);
      // Long front engine hood (+x, length 3.55 m) + shorter rear hood (-x, length 2.15 m) with chamfered top
      b.box(2.4, yDeck, 0, 3.55, 1.65, 1.85, C.DB_RED);
      b.box(2.4, yDeck + 1.65, 0, 3.45, 0.22, 1.45, C.DB_RED);
      b.box(2.8, yDeck + 1.87, 0, 0.36, 0.45, 0.36, C.STEEL_DARK); // exhaust stack
      b.box(-2.95, yDeck, 0, 2.15, 1.45, 1.85, C.DB_RED);
      b.box(-2.95, yDeck + 1.45, 0, 2.05, 0.2, 1.45, C.DB_RED);
      // Cream horizontal DB trim stripe along hoods (8 tris)
      b.quad([0.62, yDeck + 0.85, 0.94], [4.18, yDeck + 0.85, 0.94], [4.18, yDeck + 1.0, 0.94], [0.62, yDeck + 1.0, 0.94], C.DB_BEIGE);
      b.quad([4.18, yDeck + 0.85, -0.94], [0.62, yDeck + 0.85, -0.94], [0.62, yDeck + 1.0, -0.94], [4.18, yDeck + 1.0, -0.94], C.DB_BEIGE);
      b.quad([-4.03, yDeck + 0.85, 0.94], [-1.87, yDeck + 0.85, 0.94], [-1.87, yDeck + 1.0, 0.94], [-4.03, yDeck + 1.0, 0.94], C.DB_BEIGE);
      b.quad([-1.87, yDeck + 0.85, -0.94], [-4.03, yDeck + 0.85, -0.94], [-4.03, yDeck + 1.0, -0.94], [-1.87, yDeck + 1.0, -0.94], C.DB_BEIGE);
      // Side shunting walkways handrails (4 struts x 6 = 24 tris) + 4 headlights (24 tris)
      b.strut([0.7, yDeck + 0.9, 1.32], [4.45, yDeck + 0.9, 1.32], 0.035, C.DB_BEIGE);
      b.strut([0.7, yDeck + 0.9, -1.32], [4.45, yDeck + 0.9, -1.32], 0.035, C.DB_BEIGE);
      b.strut([-4.45, yDeck + 0.9, 1.32], [-1.95, yDeck + 0.9, 1.32], 0.035, C.DB_BEIGE);
      b.strut([-4.45, yDeck + 0.9, -1.32], [-1.95, yDeck + 0.9, -1.32], 0.035, C.DB_BEIGE);
      for (const sx of [-1, 1]) {
        for (const sz of [-0.75, 0.75]) b.box(sx * (L / 2 - 0.1), yDeck + 0.18, sz, 0.24, 0.24, 0.24, C.LAMP);
      }
      break;
    }

    case 'loco': {
      // West German DB Class V 100 (BR 211/212) 4-axle diesel-hydraulic locomotive: 12.1 m over buffers, height 4.27 m, limit 700
      // Muted 1985 DB Ozeanblau-Beige livery (slate-teal lower frame/hoods + cream upper cab/hoods)
      const L = 11.1, yDeck = RAIL_Y + 1.18;
      // Main frame & skirts (24 tris) + 4 buffers (24 tris)
      b.box(0, yDeck - 0.44, 0, L, 0.44, 2.82, C.DB_BLUE);
      b.box(0, yDeck - 0.72, 0, 3.2, 0.35, 2.1, C.CHASSIS); // under-belly fuel tank
      b.buffers(L / 2, yDeck - 0.22);
      // Two 2-axle bogies (4 wheelsets x 44 = 176 tris + 2 bogie frames x 12 = 24 tris)
      for (const bx of [-3.3, 3.3]) {
        b.wheelset(bx - 1.05, 0.48, 8, C.WHEEL, 0.14);
        b.wheelset(bx + 1.05, 0.48, 8, C.WHEEL, 0.14);
        b.box(bx, RAIL_Y + 0.45, 0, 2.9, 0.32, 2.15, C.CHASSIS);
      }
      // Central elevated cab (slightly offset toward rear: x = -0.7, length 2.5 m)
      const cabX = -0.7, cabL = 2.5;
      b.box(cabX, yDeck, 0, cabL, 1.35, 2.86, C.DB_BEIGE);
      b.box(cabX, yDeck + 1.35, 0, cabL - 0.08, 1.02, 2.76, C.GLASS);
      for (const [px, pz] of [[cabX - cabL / 2, 1.4], [cabX + cabL / 2, 1.4], [cabX + cabL / 2, -1.4], [cabX - cabL / 2, -1.4]]) {
        b.strut([px, yDeck + 1.3, pz], [px, yDeck + 2.4, pz], 0.08, C.DB_BEIGE);
      }
      b.box(cabX, yDeck + 2.38, 0, cabL + 0.3, 0.38, 2.94, C.DB_BLUE);
      // Long front engine hood (+x, length 4.35 m): lower Ozeanblau + upper Beige + rounded roof
      b.box(2.72, yDeck, 0, 4.35, 0.82, 2.02, C.DB_BLUE);
      b.box(2.72, yDeck + 0.82, 0, 4.35, 0.92, 2.02, C.DB_BEIGE);
      b.box(2.72, yDeck + 1.74, 0, 4.2, 0.24, 1.62, C.DB_BLUE);
      // Radiator grille & exhaust stack on front hood (24 tris)
      b.box(4.86, yDeck + 0.35, 0, 0.12, 1.15, 1.35, C.STEEL_DARK);
      b.box(1.9, yDeck + 1.98, 0, 0.42, 0.42, 0.42, C.STEEL_DARK);
      // Short rear hood (-x, length 2.85 m)
      b.box(-3.38, yDeck, 0, 2.85, 0.82, 2.02, C.DB_BLUE);
      b.box(-3.38, yDeck + 0.82, 0, 2.85, 0.92, 2.02, C.DB_BEIGE);
      b.box(-3.38, yDeck + 1.74, 0, 2.7, 0.24, 1.62, C.DB_BLUE);
      // Side walkway handrails (4 struts = 24 tris) + 6 headlights (3 per end = 36 tris)
      b.strut([0.6, yDeck + 0.92, 1.36], [5.3, yDeck + 0.92, 1.36], 0.035, C.STEEL);
      b.strut([0.6, yDeck + 0.92, -1.36], [5.3, yDeck + 0.92, -1.36], 0.035, C.STEEL);
      b.strut([-5.3, yDeck + 0.92, 1.36], [-2.0, yDeck + 0.92, 1.36], 0.035, C.STEEL);
      b.strut([-5.3, yDeck + 0.92, -1.36], [-2.0, yDeck + 0.92, -1.36], 0.035, C.STEEL);
      for (const sx of [-1, 1]) {
        for (const sz of [-0.78, 0.78]) b.box(sx * (L / 2 - 0.08), yDeck + 0.18, sz, 0.22, 0.22, 0.22, C.LAMP);
        b.box(sx * (sx > 0 ? 4.88 : 4.8), yDeck + 1.48, 0, 0.18, 0.22, 0.22, C.LAMP);
      }
      break;
    }

    case 'signal': {
      // DB Formhauptsignal (semaphore main signal, ~8 m tall, limit 90)
      // Concrete base & counterweight box (20 tris) + tapered steel mast (10 tris)
      b.box(0, -0.4, 0, 0.55, 0.7, 0.55, C.CONC_DARK, true);
      b.box(0, 0.3, -0.22, 0.32, 0.65, 0.28, C.STEEL_DARK, true);
      b.box(0, 0.3, 0, 0.18, 7.6, 0.18, C.STEEL, true);
      // White-red-white mast plate (Mastschild) facing -x / +x (12 tris)
      b.box(-0.12, 2.2, 0, 0.05, 1.5, 0.22, C.WHITE, true);
      b.box(-0.14, 2.55, 0, 0.05, 0.8, 0.16, C.RED_SIG, true);
      // Semaphore arm (raised 45 deg Hp1 or horizontal Hp0 -> horizontal Stop with round disc tip: 22 tris)
      b.box(0.08, 7.25, 0.62, 0.06, 0.26, 1.35, C.RED_SIG, true);
      b.prism(0.08, 1.25, 6, 7.12, 0.28, 7.64, 0.28, C.WHITE, true);
      // Signal lantern box (10 tris) -> 84 tris total
      b.box(-0.14, 6.75, 0.18, 0.24, 0.32, 0.24, C.STEEL_DARK, true);
      break;
    }

    case 'signal_box': {
      // Small German brick / half-timbered signal box (Stellwerk, ~7.5 x 4.5 m, limit 180)
      const L = 7.4, B = 4.4, h1 = 3.2, h2 = 5.7;
      // Lower brick mechanical base (10 tris) + upper cantilevered timber/plaster lever room (10 tris)
      b.box(0, -1.0, 0, L, h1 + 1.0, B, C.BRICK, true);
      b.box(0, h1, 0, L + 0.5, 0.95, B + 0.5, C.PLASTER, false);
      // Continuous wrap-around observation window band (10 tris) + 6 corner/mid timber mullions (36 tris)
      b.box(0, h1 + 0.95, 0, L + 0.36, 1.25, B + 0.36, C.GLASS, true);
      for (const [mx, mz] of [[-L / 2 - 0.18, B / 2 + 0.18], [0, B / 2 + 0.18], [L / 2 + 0.18, B / 2 + 0.18], [L / 2 + 0.18, -B / 2 - 0.18], [0, -B / 2 - 0.18], [-L / 2 - 0.18, -B / 2 - 0.18]]) {
        b.strut([mx, h1 + 0.92, mz], [mx, h2 - 0.25, mz], 0.07, C.WOOD_DARK);
      }
      // Upper fascia + hipped clay tile roof (16 tris) + brick chimney (10 tris) + exterior stairs (20 tris)
      b.box(0, h2 - 0.3, 0, L + 0.55, 0.3, B + 0.55, C.WOOD_DARK, true);
      const xr = L / 2 + 0.65, zr = B / 2 + 0.65, rx = xr - 2.0, yTop = h2 + 1.85;
      b.quad([-xr, h2, zr], [xr, h2, zr], [rx, yTop, 0], [-rx, yTop, 0], C.TILE);
      b.quad([xr, h2, -zr], [-xr, h2, -zr], [-rx, yTop, 0], [rx, yTop, 0], C.TILE);
      b.tri([xr, h2, zr], [xr, h2, -zr], [rx, yTop, 0], C.TILE);
      b.tri([-xr, h2, -zr], [-xr, h2, zr], [-rx, yTop, 0], C.TILE);
      b.box(-L * 0.25, h2, -B * 0.15, 0.55, 2.3, 0.55, C.BRICK, true);
      b.box(L / 2 + 0.55, 0, -B * 0.25, 0.95, 3.1, 1.1, C.WOOD_DARK, true);
      break;
    }

    case 'platform': {
      // 12 m station platform (Bahnsteig) along x with curb edge, vintage lamp, and wooden bench (limit 90)
      // Main gravel/paved deck (10 tris) + light concrete safety curb edge on -z trackside (10 tris)
      b.box(0, -0.4, 0, 12.0, 0.98, 3.2, C.CONC_DARK, true);
      b.box(0, 0.52, -1.52, 12.0, 0.08, 0.26, C.WHITE, true);
      // Vintage DB station lamp post at x = -2.8 (24 tris)
      b.strut([-2.8, 0.55, 0.6], [-2.8, 4.6, 0.6], 0.06, C.STEEL_DARK);
      b.strut([-2.8, 4.5, 0.6], [-2.8, 4.7, -0.35], 0.04, C.STEEL_DARK);
      b.box(-2.8, 4.58, -0.42, 0.28, 0.16, 0.55, C.LAMP, false);
      // Wooden station bench at x = 2.2 (30 tris -> 74 tris total)
      b.box(2.2, 0.98, 0.55, 1.9, 0.08, 0.45, C.WOOD, true);
      b.box(2.2, 1.18, 0.78, 1.9, 0.34, 0.08, C.WOOD, true);
      b.box(1.45, 0.58, 0.58, 0.1, 0.42, 0.42, C.STEEL_DARK, true);
      b.box(2.95, 0.58, 0.58, 0.1, 0.42, 0.42, C.STEEL_DARK, true);
      break;
    }

    case 'buffer_stop': {
      // Steel railway buffer stop (Prellbock) straddling 1.435 m gauge rails at y = 0.2 (limit 50)
      // 4 angled steel rail struts forming A-frames on z = ±HALF_G (4 x 6 = 24 tris)
      for (const s of [-1, 1]) {
        const z = s * HALF_G;
        b.strut([-1.2, RAIL_Y, z], [0.25, RAIL_Y + 1.05, z], 0.075, C.RUST);
        b.strut([1.35, RAIL_Y, z], [0.25, RAIL_Y + 1.05, z], 0.075, C.RUST);
      }
      // Heavy timber/steel buffer beam across the rails (10 tris) + red/white stop target board (10 tris -> 44 tris)
      b.box(0.25, RAIL_Y + 0.78, 0, 0.24, 0.36, 2.35, C.WOOD_DARK, true);
      b.box(0.25, RAIL_Y + 1.18, 0, 0.08, 0.45, 0.55, C.RED_SIG, true);
      break;
    }

    case 'crossing': {
      // Level crossing barrier (Bahnuebergang) with counterweight & St Andrew's Cross (Andreaskreuz, limit 70)
      // Barrier pivot post (10 tris) + counterweight (10 tris) + red/white striped barrier arm (20 tris)
      b.box(-1.6, -0.4, 0, 0.22, 1.45, 0.22, C.STEEL_DARK, true);
      b.box(-2.35, 0.84, 0, 0.58, 0.32, 0.24, C.CONC_DARK, true);
      b.box(-0.15, 0.94, 0, 2.4, 0.1, 0.07, C.RED_SIG, true);
      b.box(2.25, 0.94, 0, 2.4, 0.1, 0.07, C.WHITE, true);
      // St Andrew's Cross (Andreaskreuz) post + X blades at x = -2.4, z = 0.75 (20 tris -> 70 tris!)
      b.strut([-2.4, -0.4, 0.75], [-2.4, 2.35, 0.75], 0.045, C.STEEL);
      b.rotBox(-2.4, 2.15, 0.82, 0.95, 0.14, 0.04, 0, 0, 0.78, C.WHITE);
      b.rotBox(-2.4, 2.15, 0.84, 0.95, 0.14, 0.04, 0, 0, -0.78, C.RED_SIG);
      break;
    }

    case 'goods_shed': {
      // Small brick & timber railway goods shed (Gueterschuppen, ~12 x 6.8 m) with loading dock & eaves (limit 160)
      const L = 11.6, B = 5.4, H = 4.2;
      // Raised concrete loading dock extending toward track (-z) and road (+z) (10 tris)
      b.box(0, -1.0, 0, L + 1.6, 2.05, B + 2.4, C.CONC_DARK, true);
      // Brick/plank shed body (10 tris) + 2 wide sliding freight doors (20 tris)
      b.box(0, 1.05, 0, L, H, B, C.BRICK, true);
      b.box(-2.4, 1.05, B / 2 + 0.06, 2.4, 2.75, 0.1, C.WOOD_DARK, true);
      b.box(2.4, 1.05, -B / 2 - 0.06, 2.4, 2.75, 0.1, C.WOOD_DARK, true);
      // Shallow wide-overhanging gable roof covering loading platforms (6 tris)
      const xr = L / 2 + 0.9, zr = B / 2 + 1.5, yE = 1.05 + H - 0.25, yR = 1.05 + H + 1.55;
      b.quad([-xr, yE, zr], [xr, yE, zr], [xr, yR, 0], [-xr, yR, 0], C.ROOF_GRY);
      b.quad([xr, yE, -zr], [-xr, yE, -zr], [-xr, yR, 0], [xr, yR, 0], C.ROOF_GRY);
      b.tri([L / 2, 1.05 + H, B / 2], [L / 2, 1.05 + H, -B / 2], [L / 2, yR, 0], C.WOOD);
      b.tri([-L / 2, 1.05 + H, -B / 2], [-L / 2, 1.05 + H, B / 2], [-L / 2, yR, 0], C.WOOD);
      // Loading dock timber bumper & 4 roof canopy braces (34 tris -> 80 tris total)
      b.box(0, 0.92, -B / 2 - 1.24, L + 1.6, 0.18, 0.12, C.WOOD_DARK, true);
      for (const bx of [-4.5, 4.5]) {
        b.strut([bx, 2.8, B / 2], [bx, yE + 0.05, B / 2 + 1.1], 0.07, C.WOOD_DARK);
        b.strut([bx, 2.8, -B / 2], [bx, yE + 0.05, -B / 2 - 1.1], 0.07, C.WOOD_DARK);
      }
      break;
    }

    case 'water_crane': {
      // Classic cast-iron railway water crane (Wasserkran, ~4.5 m tall, limit 60)
      // Concrete drain pit base (10 tris) + vertical iron column (16 tris)
      b.box(0, -0.3, 0, 1.1, 0.45, 1.1, C.CONC_DARK, true);
      b.prism(0, 0, 6, 0.15, 0.18, 4.15, 0.14, C.STEEL_DARK, true);
      // Swinging horizontal water spout arm (6 tris) + hanging filler sleeve (12 tris) + handwheel (6 tris) -> 50 tris
      b.strut([0, 3.95, 0], [0, 4.05, 1.95], 0.11, C.STEEL);
      b.prism(0, 1.9, 5, 3.05, 0.13, 4.0, 0.12, C.CHASSIS, false);
      b.strut([0, 3.6, 0], [0, 3.95, 1.1], 0.045, C.STEEL_DARK);
      b.box(0.24, 1.25, 0, 0.08, 0.42, 0.42, C.RED_SIG, true);
      break;
    }

    case 'coal_stage': {
      // Small depot coaling stage (Bekohlungsanlage): coal bunker, coal heap, timber deck, jib crane (limit 100)
      // Timber/concrete bunker bin walls (10 tris) + dark coal mound (8 tris)
      b.box(-0.6, -0.4, 0, 4.2, 1.95, 3.2, C.WOOD_DARK, true);
      b.quad([-2.5, 1.5, 1.4], [1.3, 1.5, 1.4], [0.4, 2.45, 0], [-1.6, 2.45, 0], C.COAL);
      b.quad([1.3, 1.5, -1.4], [-2.5, 1.5, -1.4], [-1.6, 2.45, 0], [0.4, 2.45, 0], C.COAL);
      b.tri([1.3, 1.5, 1.4], [1.3, 1.5, -1.4], [0.4, 2.45, 0], C.COAL);
      b.tri([-2.5, 1.5, -1.4], [-2.5, 1.5, 1.4], [-1.6, 2.45, 0], C.COAL);
      // Elevated loading deck on +x (10 tris) + 2 support legs (20 tris)
      b.box(2.3, 2.1, 0, 1.8, 0.22, 2.6, C.WOOD, true);
      b.box(2.85, -0.3, 0.95, 0.2, 2.4, 0.2, C.STEEL_DARK, true);
      b.box(2.85, -0.3, -0.95, 0.2, 2.4, 0.2, C.STEEL_DARK, true);
      // Small swing jib crane mast, angled boom & coal bucket (34 tris -> 82 tris total)
      b.strut([1.85, 2.2, 0], [1.85, 5.4, 0], 0.1, C.STEEL);
      b.strut([1.85, 2.8, 0], [3.65, 5.2, -0.4], 0.08, C.STEEL);
      b.strut([1.85, 5.3, 0], [3.65, 5.2, -0.4], 0.04, C.STEEL_DARK);
      b.strut([3.65, 5.2, -0.4], [3.65, 3.6, -0.4], 0.025, C.CHASSIS);
      b.box(3.65, 3.1, -0.4, 0.65, 0.55, 0.65, C.RUST, true);
      break;
    }

    default:
      throw new Error(`Unknown railway piece: ${name}`);
  }

  return b.finish();
}
