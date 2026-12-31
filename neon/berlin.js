/* Berlin (October 1985 — Autumn Forge) landmarks and street pieces.
   Preview in neon/berlin.html.
   Exports: BERLIN_LIMITS, BERLIN_NAMES, buildBerlinGeo(THREE, name)
   One BufferGeometry per name with position, normal, color (no uv), facing +z.
   Metres, y up, ground at y = 0, outward-wound faces.
   Muted, greyed Cold War 1985 palette; no writing, logos, or camo wall noise. */

export const BERLIN_LIMITS = {
  // Part 2: Berlin Landmarks
  brandenburg_gate: 900,
  brandenburg_gate_far: 40,
  reichstag: 1100,
  reichstag_far: 40,
  victory_column: 420,
  victory_column_far: 40,
  memorial_church_ruin: 420,
  memorial_church_ruin_far: 40,
  teufelsberg: 600,
  teufelsberg_far: 40,
  wall_12: 90,
  wall_broken_12: 160,
  wall_tower: 220,
  wall_tower_far: 40,
  death_strip_light: 60,
  checkpoint_hut: 160,
  // Part 3: Berlin Streets
  tenement_a: 300,
  tenement_a_far: 40,
  tenement_b: 300,
  tenement_b_far: 40,
  tenement_c: 300,
  tenement_c_far: 40,
  tenement_corner: 340,
  tenement_corner_far: 40,
  tenement_ruin: 340,
  block_1960: 280,
  block_1960_far: 40,
  factory_brick: 320,
  factory_brick_far: 40,
  ubahn_viaduct_12: 180,
  ubahn_entrance: 120,
  sbahn_car: 300,
  bus_double: 320,
  advertising_column: 60,
  street_lamp_gas: 50,
  barricade_bus: 360,
  sandbag_window: 80,
  canal_bridge_12: 200,
  canal_barge: 260,
};

export const BERLIN_NAMES = Object.keys(BERLIN_LIMITS);

// Muted, greyed 1985 Berlin urban palette (coal smoke, weathered sandstone, concrete)
const C = {
  SAND: 0x9b907d,
  SAND_D: 0x7a7060,
  SAND_L: 0xaea492,
  STONE: 0x76746e,
  STONE_D: 0x575550,
  STONE_L: 0x8d8b84,
  TUFF: 0x69645b,
  TUFF_D: 0x4b4740,
  TUFF_L: 0x7f796f,
  GRANITE: 0x6f4a44,
  GRANITE_D: 0x543632,
  CONC: 0x8e908a,
  CONC_D: 0x6c6e69,
  CONC_L: 0xa4a6a0,
  CONC_W: 0x7d7f79,
  RADOME: 0xbcbab2,
  RADOME_D: 0x9c9a92,
  COPPER: 0x4c6e60,
  COPPER_D: 0x395449,
  GOLD: 0xa68c4a,
  GOLD_D: 0x856f39,
  GLASS: 0x22303a,
  GLASS_L: 0x344754,
  STEEL: 0x4c5155,
  STEEL_D: 0x2f3336,
  STEEL_L: 0x6b7176,
  ROOF_SLATE: 0x3e4348,
  ROOF_TAR: 0x3a3c3e,
  ROOF_RED: 0x744034,
  ROOF_RED_D: 0x593027,
  HUT_W: 0xb6b4aa,
  HUT_D: 0x8e8c83,
  RED_M: 0x8a3832,
  SANDBAG: 0x877d66,
  LAMP_G: 0xc2b68a,
  BRICK: 0x78453a,
  BRICK_D: 0x5a322a,
  BRICK_L: 0x8c5346,
  PLASTER_O: 0x9c8b6e,
  PLASTER_G: 0x848980,
  PLASTER_C: 0x9e9a8e,
  PLASTER_D: 0x6e6c64,
  UBAHN_GRN: 0x475e52,
  UBAHN_GRN_D: 0x34463d,
  UBAHN_BLU: 0x2a4460,
  SBAHN_RED: 0x7d322c,
  SBAHN_OCH: 0xa89158,
  BUS_YEL: 0xb09646,
  BUS_YEL_D: 0x8c7736,
  ASPHALT: 0x3d4042,
  WOOD: 0x66503c,
  WOOD_D: 0x463628,
  CHAR: 0x2a2927,
  TIRE: 0x222324,
  HULL_D: 0x313538,
  CARGO: 0x564c40,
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

  function dome(cx, cy, cz, r, segs, rings, hex, altHex = null, minLat = -0.35) {
    const maxLat = Math.PI / 2;
    for (let j = 0; j < rings; j++) {
      const l0 = minLat + (maxLat - minLat) * (j / rings);
      const l1 = minLat + (maxLat - minLat) * ((j + 1) / rings);
      const y0 = cy + r * Math.sin(l0), r0 = r * Math.cos(l0);
      const y1 = cy + r * Math.sin(l1), r1 = r * Math.cos(l1);
      const hCol = (altHex && (j % 2 === 1)) ? altHex : hex;
      for (let i = 0; i < segs; i++) {
        const a0 = (i / segs) * Math.PI * 2;
        const a1 = ((i + 1) / segs) * Math.PI * 2;
        const p00 = [cx + r0 * Math.cos(a0), y0, cz + r0 * Math.sin(a0)];
        const p10 = [cx + r0 * Math.cos(a1), y0, cz + r0 * Math.sin(a1)];
        const p11 = [cx + r1 * Math.cos(a1), y1, cz + r1 * Math.sin(a1)];
        const p01 = [cx + r1 * Math.cos(a0), y1, cz + r1 * Math.sin(a0)];
        if (j === rings - 1) {
          tri(p10, p00, [cx, cy + r, cz], hCol);
        } else {
          quad(p10, p00, p01, p11, hCol);
        }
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

  function pedimentZ(cx, y0, z, w, h, d, hex, tympHex) {
    const x0 = cx - w / 2, x1 = cx + w / 2, y1 = y0 + h, z0 = z - d / 2, z1 = z + d / 2;
    tri([x0, y0, z1], [x1, y0, z1], [cx, y1, z1], tympHex);
    tri([x1, y0, z0], [x0, y0, z0], [cx, y1, z0], tympHex);
    quad([x0, y0, z0], [x0, y0, z1], [cx, y1, z1], [cx, y1, z0], hex);
    quad([x1, y0, z1], [x1, y0, z0], [cx, y1, z0], [cx, y1, z1], hex);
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

  function build() {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    return geo;
  }

  return { tri, quad, box, rotBox, cylY, cylX, dome, faceQuad, pedimentZ, gableRoof, build };
}

/* ============================================================================
   PART 2: BERLIN LANDMARKS
   ============================================================================ */

// 1. Brandenburg Gate (Brandenburger Tor) — 65.5 m wide x 11 m deep x 26 m high (with Quadriga)
function buildBrandenburgGate(b) {
  const colXs = [-12.2, -7.8, -3.4, 3.4, 7.8, 12.2];
  for (const x of colXs) {
    // Stepped square plinths
    b.box(x, 0, 3.9, 2.2, 0.7, 2.2, C.SAND_D, true);
    b.box(x, 0, -3.9, 2.2, 0.7, 2.2, C.SAND_D, true);
    // Two rows of 6 Doric columns (13.3 m tall, tapered, 6-sided)
    b.cylY(x, 0.7, 3.9, 0.85, 0.68, 13.3, 6, C.SAND, false, false);
    b.cylY(x, 0.7, -3.9, 0.85, 0.68, 13.3, 6, C.SAND, false, false);
    // Doric abacus capitals
    b.box(x, 14.0, 3.9, 1.9, 0.55, 1.9, C.SAND_L, false);
    b.box(x, 14.0, -3.9, 1.9, 0.55, 1.9, C.SAND_L, false);
    // Transverse passage divider wall pier
    b.box(x, 0, 0, 1.2, 14.55, 5.8, C.SAND_D, true);
  }

  // Main entablature (architrave + frieze + cornice)
  b.box(0, 14.55, 0, 30.8, 1.6, 10.6, C.SAND, false);
  b.box(0, 16.15, 0, 31.8, 1.3, 11.4, C.SAND_L, false);
  b.box(0, 17.45, 0, 30.2, 1.1, 10.2, C.SAND_D, false);

  // Central stepped attic supporting the Quadriga
  b.box(0, 18.55, 0, 13.0, 1.8, 7.6, C.SAND, false);
  b.box(0, 20.35, 0, 9.6, 1.1, 6.2, C.SAND_L, false, C.STONE_D);

  // Flanking wing pavilions (Torhäuser) — total width ~65.5 m
  for (const s of [-1, 1]) {
    const wx = s * 24.0;
    b.box(wx, 0, 0, 17.2, 0.8, 10.8, C.SAND_D, true);
    b.box(wx, 0.8, -0.6, 16.8, 10.4, 7.8, C.SAND, true, C.STONE_D);
    for (const dx of [-5.4, -1.8, 1.8, 5.4]) {
      b.cylY(wx + dx, 0.8, 4.3, 0.45, 0.36, 9.0, 5, C.SAND_L, false, false);
    }
    b.box(wx, 9.8, 0.5, 17.4, 1.5, 10.4, C.SAND_L, false, C.STONE_D);
    b.faceQuad(wx - 3.6, 3.2, 3.35, 2.2, 4.2, '+z', C.GLASS);
    b.faceQuad(wx + 3.6, 3.2, 3.35, 2.2, 4.2, '+z', C.GLASS);
    b.faceQuad(wx - 3.6, 3.2, -4.55, 2.2, 4.2, '-z', C.GLASS);
    b.faceQuad(wx + 3.6, 3.2, -4.55, 2.2, 4.2, '-z', C.GLASS);
  }

  // Bronze Quadriga (patinated copper-bronze, y = 21.45 to 26.0)
  for (const hx of [-2.4, -0.8, 0.8, 2.4]) {
    b.box(hx, 22.25, 1.4, 0.65, 1.1, 2.1, C.COPPER, true); // body
    b.rotBox(hx, 23.55, 2.35, 0.45, 1.15, 0.65, -0.45, 0, 0, C.COPPER); // neck/head
    b.box(hx, 21.45, 1.4, 0.45, 0.85, 1.55, C.COPPER_D, true); // paired legs
  }
  b.box(0, 21.55, -1.2, 2.8, 1.45, 1.8, C.COPPER_D, true); // chariot
  b.box(0, 23.0, -1.2, 0.78, 2.35, 0.68, C.COPPER, true); // Victoria
  b.rotBox(-0.88, 24.4, -1.5, 1.25, 0.85, 0.2, 0, 0.35, 0.45, C.COPPER);
  b.rotBox(0.88, 24.4, -1.5, 1.25, 0.85, 0.2, 0, -0.35, -0.45, C.COPPER);
  b.box(0.55, 24.2, -0.7, 0.16, 1.85, 0.16, C.COPPER_D, true); // staff
}

function buildBrandenburgGateFar(b) {
  b.box(0, 0, 0, 31.0, 18.0, 10.6, C.SAND, true, C.STONE_D);
  b.box(-24.0, 0, 0, 17.2, 11.2, 10.2, C.SAND_D, true, C.STONE_D);
  b.box(24.0, 0, 0, 17.2, 11.2, 10.2, C.SAND_D, true, C.STONE_D);
  b.box(0, 18.0, 0, 11.8, 7.6, 6.8, C.COPPER, true);
}

// 2. Reichstag as it stood in 1985 (restored 1960s by Baumgarten, NO dome, shortened corner towers)
// Real footprint: 137.4 m (X) x 97 m (Z), main cornice ~24 m, 1985 corner towers ~39 m (UNSURE: exact post-1960s shortened tower height)
function buildReichstag(b) {
  b.box(0, 0, 0, 137.0, 4.0, 96.0, C.STONE_D, true);
  b.box(0, 4.0, 0, 134.0, 19.5, 92.0, C.SAND, true, C.ROOF_TAR);
  b.box(0, 23.2, 0, 136.0, 1.6, 94.0, C.SAND_L, false, C.STONE_D);
  // Slightly raised central plenary hall roof (NO dome in 1985)
  b.box(0, 24.8, 0, 44.0, 3.2, 38.0, C.STONE, true, C.ROOF_TAR);
  b.box(0, 28.0, 0, 34.0, 1.4, 28.0, C.STONE_D, true, C.ROOF_SLATE);
  // Central hall clerestory bands
  b.faceQuad(0, 25.4, 19.1, 32.0, 1.8, '+z', C.GLASS);
  b.faceQuad(0, 25.4, -19.1, 32.0, 1.8, '-z', C.GLASS);
  b.faceQuad(22.1, 25.4, 0, 26.0, 1.8, '+x', C.GLASS);
  b.faceQuad(-22.1, 25.4, 0, 26.0, 1.8, '-x', C.GLASS);

  // Four massive square corner towers (shortened flat/stepped tops in 1960s-1985 state)
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const tx = sx * 57.5, tz = sz * 36.5;
      b.box(tx, 4.0, tz, 20.0, 32.0, 20.0, C.SAND_D, true, C.STONE_D);
      b.box(tx, 23.2, tz, 21.0, 1.4, 21.0, C.SAND_L, false, C.STONE_D);
      b.box(tx, 36.0, tz, 21.2, 1.6, 21.2, C.SAND_L, false, C.STONE_D);
      b.box(tx, 37.6, tz, 16.0, 1.8, 16.0, C.STONE, true, C.ROOF_SLATE);
      for (const ox of [-4.4, 0, 4.4]) {
        b.faceQuad(tx + ox, 9.5, tz + sz * 10.1, 2.2, 11.0, sz > 0 ? '+z' : '-z', C.GLASS);
        b.faceQuad(tx + ox, 25.5, tz + sz * 10.1, 2.2, 8.2, sz > 0 ? '+z' : '-z', C.GLASS);
      }
      for (const oz of [-4.4, 0, 4.4]) {
        b.faceQuad(tx + sx * 10.1, 9.5, tz + oz, 2.2, 11.0, sx > 0 ? '+x' : '-x', C.GLASS);
        b.faceQuad(tx + sx * 10.1, 25.5, tz + oz, 2.2, 8.2, sx > 0 ? '+x' : '-x', C.GLASS);
      }
    }
  }

  // Monumental West Portico (facing +z): grand steps, 6 giant Corinthian columns, triangular pediment (blank)
  b.box(0, 0, 52.0, 38.0, 1.4, 12.0, C.STONE, true);
  b.box(0, 1.4, 50.6, 36.0, 1.4, 9.2, C.STONE_L, true);
  b.box(0, 2.8, 49.4, 34.0, 1.2, 6.8, C.STONE, true);
  b.box(0, 4.0, 46.5, 34.0, 20.8, 5.0, C.SAND_D, true);
  for (let i = 0; i < 6; i++) {
    const cx = -13.5 + i * 5.4;
    b.cylY(cx, 4.0, 51.4, 0.95, 0.82, 17.6, 8, C.SAND_L, false, false);
    b.box(cx, 21.6, 51.4, 2.2, 1.1, 2.2, C.SAND_L, false);
  }
  b.box(0, 22.7, 50.2, 35.0, 2.1, 6.4, C.SAND, false);
  b.pedimentZ(0, 24.8, 50.2, 35.6, 7.2, 6.0, C.SAND_L, C.SAND_D);
  // Three grand entry portals behind west portico columns
  for (const px of [-8.0, 0, 8.0]) {
    b.faceQuad(px, 4.2, 49.08, 3.6, 8.5, '+z', C.GLASS);
  }

  // Rear (East) risalit portico (facing -z) with engaged columns
  b.box(0, 4.0, -47.2, 34.0, 22.0, 4.5, C.SAND_D, true, C.STONE_D);
  b.box(0, 26.0, -47.2, 30.0, 2.2, 4.0, C.SAND_L, true, C.STONE_D);
  for (let i = 0; i < 6; i++) {
    const cx = -12.5 + i * 5.0;
    b.cylY(cx, 4.0, -49.5, 0.78, 0.70, 19.0, 6, C.SAND_L, false, false);
  }

  // North and South center risalits (+/-x) with engaged pilasters and tall windows
  for (const sx of [-1, 1]) {
    b.box(sx * 68.0, 4.0, 0, 3.6, 22.0, 30.0, C.SAND_D, true, C.STONE_D);
    b.box(sx * 68.2, 26.0, 0, 3.2, 2.0, 26.0, C.SAND_L, true, C.STONE_D);
    for (let i = -3; i <= 3; i++) {
      b.faceQuad(sx * 69.9, 8.0, i * 3.8, 1.9, 12.5, sx > 0 ? '+x' : '-x', C.GLASS);
    }
  }

  // Facade pilasters and tall windows between portico and corner towers (+z and -z)
  for (const sx of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const wx = sx * (21.5 + i * 4.4);
      // Vertical classical pilaster between bays
      if (i > 0) {
        b.box(wx - sx * 2.2, 4.0, 46.2, 0.9, 19.2, 0.6, C.SAND_L, true);
        b.box(wx - sx * 2.2, 4.0, -46.2, 0.9, 19.2, 0.6, C.SAND_L, true);
      }
      b.faceQuad(wx, 7.2, 46.15, 2.2, 6.2, '+z', C.GLASS);
      b.faceQuad(wx, 15.0, 46.15, 2.2, 6.4, '+z', C.GLASS);
      b.faceQuad(wx, 7.2, -46.15, 2.2, 6.2, '-z', C.GLASS);
      b.faceQuad(wx, 15.0, -46.15, 2.2, 6.4, '-z', C.GLASS);
    }
    for (let i = 0; i < 3; i++) {
      const wz = 18.0 + i * 3.6;
      b.faceQuad(sx * 67.15, 7.5, wz, 1.8, 13.0, sx > 0 ? '+x' : '-x', C.GLASS);
      b.faceQuad(sx * 67.15, 7.5, -wz, 1.8, 13.0, sx > 0 ? '+x' : '-x', C.GLASS);
    }
  }
}

function buildReichstagFar(b) {
  b.box(0, 0, 0, 136.0, 24.0, 94.0, C.SAND, true, C.ROOF_TAR);
  b.box(0, 0, 49.5, 35.0, 25.5, 6.0, C.SAND_L, true);
  // Four corner towers (4-sided tapered prisms, 4 tris each = 16 tris -> 36 tris total)
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const tx = sx * 57.5, tz = sz * 36.5, h = 15.0, r = 10.0;
      const top = [tx, 24.0 + h, tz];
      const p0 = [tx - r, 24.0, tz + r], p1 = [tx + r, 24.0, tz + r];
      const p2 = [tx + r, 24.0, tz - r], p3 = [tx - r, 24.0, tz - r];
      b.tri(p0, p1, top, C.SAND_D);
      b.tri(p1, p2, top, C.SAND_D);
      b.tri(p2, p3, top, C.SAND_D);
      b.tri(p3, p0, top, C.SAND_D);
    }
  }
}

// 3. Victory Column (Siegessäule) — 67 m total height (including 8.3 m bronze Victoria)
function buildVictoryColumn(b) {
  // Stepped circular granite terrace base
  b.cylY(0, 0, 0, 14.2, 13.8, 1.4, 6, C.GRANITE_D, true, false);
  b.cylY(0, 1.4, 0, 12.0, 11.6, 1.2, 6, C.GRANITE, true, false);

  // Red granite square pedestal (y = 2.6 to 11.4)
  b.box(0, 2.6, 0, 14.6, 1.8, 14.6, C.GRANITE_D, true);
  b.box(0, 4.4, 0, 13.0, 5.8, 13.0, C.GRANITE, true);
  b.box(0, 10.2, 0, 14.2, 1.2, 14.2, C.GRANITE_D, false, C.STONE_D);

  // Circular Hall of Pillars (colonnade, y = 11.4 to 20.0)
  b.cylY(0, 11.4, 0, 4.2, 4.2, 7.2, 6, C.STONE_D, false, false);
  const nCols = 8;
  for (let i = 0; i < nCols; i++) {
    const a = (i / nCols) * Math.PI * 2;
    b.cylY(Math.cos(a) * 5.6, 11.4, Math.sin(a) * 5.6, 0.48, 0.42, 7.2, 4, C.SAND_L, false, false);
  }
  b.cylY(0, 18.6, 0, 6.4, 6.2, 1.4, 8, C.SAND, true, false);

  // 4 sandstone column drums (y = 20.0 to 53.5) with gilded ring bands
  const drums = [
    [20.0, 3.6, 3.4, 8.2],
    [28.5, 3.35, 3.15, 8.2],
    [37.0, 3.1, 2.9, 8.2],
    [45.5, 2.85, 2.65, 8.0],
  ];
  for (const [y0, r0, r1, h] of drums) {
    b.cylY(0, y0, 0, r0, r1, h, 8, C.SAND, false, false);
    b.cylY(0, y0 + h - 0.3, 0, r1 + 0.18, r1 + 0.18, 0.6, 8, C.GOLD_D, false, false);
  }

  // Ornate capital and viewing gallery platform (y = 53.5 to 58.7)
  b.cylY(0, 53.5, 0, 2.65, 4.2, 2.4, 8, C.SAND_L, true, false);
  b.cylY(0, 55.9, 0, 4.4, 4.4, 1.1, 8, C.STONE_D, true, false);
  b.cylY(0, 57.0, 0, 2.4, 2.0, 1.7, 5, C.SAND, true, false);

  // Gilded bronze Victoria ("Goldelse"), 8.3 m tall (y = 58.7 to 67.0)
  b.cylY(0, 58.7, 0, 1.1, 0.65, 4.2, 5, C.GOLD, true, false);
  b.box(0, 62.9, 0, 1.1, 2.4, 0.8, C.GOLD, true);
  b.rotBox(-1.4, 63.9, -0.45, 2.2, 1.5, 0.25, 0, 0.3, 0.42, C.GOLD);
  b.rotBox(1.4, 63.9, -0.45, 2.2, 1.5, 0.25, 0, -0.3, -0.42, C.GOLD);
  b.box(-0.95, 62.2, 0.35, 0.22, 4.8, 0.22, C.GOLD_D, true);
}

function buildVictoryColumnFar(b) {
  b.box(0, 0, 0, 14.0, 11.4, 14.0, C.GRANITE, true);
  b.cylY(0, 11.4, 0, 5.2, 2.7, 45.6, 5, C.SAND, true, false);
  b.cylY(0, 57.0, 0, 1.4, 0.6, 10.0, 4, C.GOLD, true, false);
}

// 4. Kaiser Wilhelm Memorial Church Ruin (Gedächtniskirche — ONLY the broken old tower, "Hohler Zahn")
// Preserved height ~68-71 m (was 113 m), Neo-Romanesque weathered tuff stone with jagged broken spire
function buildMemorialChurchRuin(b) {
  b.box(0, 0, 0, 18.6, 2.2, 18.6, C.TUFF_D, true);
  b.box(0, 2.2, 0, 15.8, 23.8, 15.8, C.TUFF, true);

  // Four corner buttress / stair turrets + mid-wall buttresses
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      b.box(sx * 7.8, 2.2, sz * 7.8, 3.4, 34.0, 3.4, C.TUFF_D, true);
      if (sx * sz > 0) {
        b.cylY(sx * 7.8, 36.2, sz * 7.8, 1.9, 0.25, 5.5, 6, C.COPPER_D, false, false);
      } else {
        b.box(sx * 7.8, 36.2, sz * 7.8, 2.6, 2.4, 2.6, C.TUFF_D, true);
      }
    }
    // Side/front/back mid-buttresses
    b.box(sx * 8.2, 2.2, 0, 1.2, 22.0, 2.0, C.TUFF_D, true);
    b.box(0, 2.2, sx * 8.2, 2.0, 22.0, 1.2, C.TUFF_D, true);
  }

  // Grand arched front portal (+z)
  b.box(0, 2.2, 8.6, 8.4, 11.0, 2.4, C.TUFF_L, true);
  b.faceQuad(0, 2.2, 9.85, 4.4, 7.2, '+z', C.GLASS);
  b.pedimentZ(0, 13.2, 8.6, 8.8, 4.2, 2.4, C.TUFF_D, C.TUFF_L);

  // Middle belfry / clock stage (y = 26.0 to 46.0)
  b.box(0, 26.0, 0, 14.2, 20.0, 14.2, C.TUFF, true);
  b.box(0, 25.6, 0, 16.4, 1.1, 16.4, C.TUFF_L, false);
  b.box(0, 36.0, 0, 15.2, 0.9, 15.2, C.TUFF_L, false);
  b.box(0, 45.4, 0, 15.0, 1.1, 15.0, C.TUFF_L, false);

  // Dark arched belfry openings & blank clock recesses on all 4 faces
  const faces = [
    ['+z', 0, 7.2],
    ['-z', 0, -7.2],
    ['+x', 7.2, 0],
    ['-x', -7.2, 0],
  ];
  for (const [f, fx, fz] of faces) {
    for (const off of [-3.4, 0, 3.4]) {
      if (f === '+z' || f === '-z') {
        b.faceQuad(off, 18.0, fz * 1.11, 1.8, 5.2, f, C.GLASS);
        b.faceQuad(off, 28.0, fz, 2.0, 7.5, f, C.GLASS);
      } else {
        b.faceQuad(fx * 1.11, 18.0, off, 1.8, 5.2, f, C.GLASS);
        b.faceQuad(fx, 28.0, off, 2.0, 7.5, f, C.GLASS);
      }
    }
    b.faceQuad(fx, 38.5, fz, 4.2, 4.2, f, C.STONE_L);
  }

  // Upper octagonal transition stage (y = 46.5 to 58.0) with 4 broken gablets
  b.cylY(0, 46.5, 0, 7.2, 6.2, 11.5, 8, C.TUFF, false, false);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    b.box(Math.cos(a) * 6.4, 46.5, Math.sin(a) * 6.4, 2.2, 8.5, 2.2, C.TUFF_D, true);
  }

  // Jagged broken spire crown ("Hohler Zahn", y = 58.0 to 70.5) — 8 uneven broken stone teeth
  const toothH = [12.5, 8.2, 5.0, 9.8, 11.4, 6.2, 4.2, 10.6];
  const n = 8, rBot = 6.2, rTop = 4.4;
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * Math.PI * 2;
    const a1 = ((i + 1) / n) * Math.PI * 2;
    const am = (a0 + a1) * 0.5;
    const p0 = [Math.cos(a0) * rBot, 58.0, Math.sin(a0) * rBot];
    const p1 = [Math.cos(a1) * rBot, 58.0, Math.sin(a1) * rBot];
    const pt = [Math.cos(am) * rTop, 58.0 + toothH[i], Math.sin(am) * rTop];
    const p0i = [Math.cos(a0) * (rBot - 1.1), 58.0, Math.sin(a0) * (rBot - 1.1)];
    const p1i = [Math.cos(a1) * (rBot - 1.1), 58.0, Math.sin(a1) * (rBot - 1.1)];
    const pti = [Math.cos(am) * (rTop - 0.9), 58.0 + toothH[i] - 0.3, Math.sin(am) * (rTop - 0.9)];
    b.tri(p1, p0, pt, i % 2 ? C.TUFF_D : C.TUFF);
    b.tri(p0i, p1i, pti, C.STONE_D);
    b.quad(p0, p0i, pti, pt, C.BRICK_D);
    b.quad(p1i, p1, pt, pti, C.BRICK_D);
  }
  b.cylY(0, 57.5, 0, 5.1, 5.1, 0.5, 8, C.STONE_D, true, false);
}

function buildMemorialChurchRuinFar(b) {
  b.box(0, 0, 0, 16.0, 26.0, 16.0, C.TUFF_D, true);
  b.box(0, 26.0, 0, 14.0, 32.0, 14.0, C.TUFF, true);
  b.box(-2.4, 58.0, 1.5, 4.6, 12.5, 4.6, C.TUFF, true);
  b.box(2.6, 58.0, -2.0, 4.0, 8.5, 4.0, C.TUFF_D, true);
}

// 5. Teufelsberg Listening Station (Field Station Berlin, 1985)
// UNSURE: exact building footprint & tower heights (approximated from 1980s aerial photos: ~44 m wide, main tower + dome ~40 m)
function buildTeufelsberg(b) {
  b.box(0, 0, 0, 46.0, 1.6, 26.0, C.CONC_D, true);
  b.box(-4.0, 1.6, 0, 32.0, 14.4, 18.0, C.CONC, true, C.ROOF_TAR);
  for (const wy of [4.2, 7.6, 11.0]) {
    b.faceQuad(-4.0, wy, 9.08, 28.0, 1.7, '+z', C.GLASS);
    b.faceQuad(-4.0, wy, -9.08, 28.0, 1.7, '-z', C.GLASS);
  }
  b.faceQuad(-20.08, 7.6, 0, 14.0, 1.7, '-x', C.GLASS);

  b.box(16.0, 1.6, 2.0, 11.0, 10.4, 14.0, C.CONC_W, true, C.ROOF_TAR);
  b.faceQuad(16.0, 5.2, 9.08, 8.0, 1.8, '+z', C.GLASS);

  b.box(-2.0, 16.0, -2.0, 10.4, 13.0, 10.4, C.CONC_L, true, C.CONC_D);
  b.box(-2.0, 27.2, -2.0, 11.6, 1.8, 11.6, C.CONC_D, false, C.ROOF_TAR);
  b.faceQuad(-2.0, 24.4, 3.28, 7.6, 1.6, '+z', C.GLASS);
  b.faceQuad(-2.0, 24.4, -7.28, 7.6, 1.6, '-z', C.GLASS);

  // 5 iconic off-white geodesic radomes
  b.cylY(-2.0, 29.0, -2.0, 4.6, 5.0, 1.6, 10, C.STEEL, false, false);
  b.dome(-2.0, 34.0, -2.0, 6.2, 12, 5, C.RADOME, C.RADOME_D, -0.55);

  b.cylY(-14.2, 16.0, 1.5, 3.4, 3.8, 2.6, 8, C.CONC_D, false, false);
  b.dome(-14.2, 21.2, 1.5, 4.6, 10, 4, C.RADOME, C.RADOME_D, -0.55);

  b.cylY(6.2, 16.0, 3.2, 2.8, 3.1, 2.2, 8, C.CONC_D, false, false);
  b.dome(6.2, 20.4, 3.2, 3.8, 10, 4, C.RADOME, C.RADOME_D, -0.55);

  b.cylY(16.0, 12.0, 2.0, 3.4, 3.7, 2.4, 8, C.CONC_D, false, false);
  b.dome(16.0, 17.0, 2.0, 4.4, 10, 4, C.RADOME, C.RADOME_D, -0.55);

  b.cylY(-13.5, 16.0, -5.5, 2.1, 2.3, 1.6, 8, C.STEEL, false, false);
  b.dome(-13.5, 19.2, -5.5, 2.8, 8, 3, C.RADOME, C.RADOME_D, -0.55);

  b.box(6.0, 16.0, -5.0, 4.5, 2.0, 3.2, C.STEEL, true);
  b.cylY(19.5, 12.0, -3.5, 0.28, 0.12, 14.0, 5, C.STEEL_L, true, false);
}

function buildTeufelsbergFar(b) {
  b.box(-2.0, 0, 0, 44.0, 15.5, 18.0, C.CONC, true, C.ROOF_TAR);
  b.box(-2.0, 15.5, -2.0, 10.4, 13.5, 10.4, C.CONC_L, true);
  // 3 simplified 4-sided radome silhouettes (6 tris each = 18 -> 38 tris total)
  const farDome = (cx, y0, cz, r, h) => {
    const ym = y0 + h * 0.45, yt = y0 + h;
    const pts = [[cx + r, ym, cz], [cx, ym, cz + r], [cx - r, ym, cz], [cx, ym, cz - r]];
    for (let i = 0; i < 4; i++) {
      const a = pts[i], c = pts[(i + 1) % 4];
      b.tri(c, a, [cx, yt, cz], C.RADOME);
    }
    // skirt
    b.quad([cx - r, y0, cz], [cx, y0, cz + r], pts[1], pts[2], C.RADOME_D);
  };
  farDome(-2.0, 29.0, -2.0, 6.2, 11.0);
  farDome(-14.2, 15.5, 1.5, 4.6, 8.8);
  farDome(16.0, 15.5, 2.0, 4.4, 8.0);
}

// 6. Berlin Wall 12 m (Grenzmauer 75, L-shaped precast concrete panels + round pipe on top)
// Joins seamlessly along X from x = -6 to +6 with skipXEnds = true and capEnds = false
function buildWall12(b) {
  b.box(0, 0, -0.65, 12.0, 0.26, 1.85, C.CONC_D, true, C.CONC_W, true);
  b.box(0, 0.26, 0.12, 12.0, 3.16, 0.22, C.CONC, true, C.CONC_L, true);
  // Precast panel joint seams every 1.2 m (front & back)
  for (let i = -4; i <= 4; i++) {
    const x = i * 1.2;
    b.faceQuad(x, 0.26, 0.238, 0.05, 3.14, '+z', C.CONC_D);
    b.faceQuad(x, 0.26, 0.002, 0.05, 3.14, '-z', C.CONC_D);
  }
  // Round concrete/asbestos-cement pipe on top (0.42 m diameter) — open ends for seamless join
  b.cylX(0, 3.60, 0.12, 0.21, 12.0, 12, C.CONC_L, false);
  // Rear L-foot gusset ribs (4 along the 12 m run)
  for (const gx of [-4.5, -1.5, 1.5, 4.5]) {
    b.tri([gx, 0.26, 0.01], [gx, 0.26, -1.4], [gx, 0.72, 0.01], C.CONC_D);
    b.tri([gx, 0.26, -1.4], [gx, 0.26, 0.01], [gx, 0.72, 0.01], C.CONC_D);
  }
}

// 7. Berlin Wall Broken 12 m (6 m wide tank-passable breach in center, knocked-over panel & rubble)
function buildWallBroken12(b) {
  // Left intact stub: x = -6.0 to -3.0
  b.box(-4.5, 0, -0.65, 3.0, 0.26, 1.85, C.CONC_D, true, C.CONC_W, false);
  b.box(-4.5, 0.26, 0.12, 3.0, 3.16, 0.22, C.CONC, true, C.CONC_L, false);
  b.cylX(-4.55, 3.60, 0.12, 0.21, 2.9, 6, C.CONC_L, true);

  // Right intact stub: x = +3.0 to +6.0
  b.box(4.5, 0, -0.65, 3.0, 0.26, 1.85, C.CONC_D, true, C.CONC_W, false);
  b.box(4.5, 0.26, 0.12, 3.0, 3.16, 0.22, C.CONC, true, C.CONC_L, false);
  b.cylX(4.55, 3.60, 0.12, 0.21, 2.9, 6, C.CONC_L, true);

  // Jagged leaning half-panel at left breach edge
  b.rotBox(-2.75, 1.15, 0.12, 0.85, 2.0, 0.24, 0, 0.08, -0.22, C.CONC_W);
  // Toppled L-wall panel lying pushed forward (+z), resting cleanly on y >= 0
  b.rotBox(-1.6, 0.24, 2.2, 1.3, 0.22, 3.1, 0.04, 0.32, 0.03, C.CONC_W);
  // Fallen broken top pipe segment
  b.rotBox(2.1, 0.20, 1.6, 2.5, 0.34, 0.34, 0, -0.42, 0, C.CONC_L);

  // Low cracked foot-slab & rubble chunks (tank-passable)
  b.box(0, 0, -0.65, 6.0, 0.12, 1.5, C.CONC_D, true);
  b.box(-1.8, 0, 0.4, 0.85, 0.28, 0.65, C.STONE, true);
  b.box(1.9, 0, -0.2, 0.95, 0.26, 0.72, C.CONC_W, true);
}

// 8. Berlin Wall Watchtower (East German BT-9 square concrete watchtower, ~10.4 m tall)
function buildWallTower(b) {
  b.box(0, 0, 0, 3.8, 0.4, 3.8, C.CONC_D, true);
  b.box(0, 0.4, 0, 2.4, 6.6, 2.4, C.CONC, true);
  for (const sy of [2.1, 3.8, 5.5]) {
    b.box(0, sy, 0, 2.48, 0.12, 2.48, C.CONC_D, true);
  }
  b.faceQuad(0, 0.4, -1.24, 0.9, 1.9, '-z', C.STEEL_D);
  b.faceQuad(0, 4.4, 1.24, 0.7, 0.25, '+z', C.GLASS);

  // Cantilevered square observation cab (3.4 m x 3.4 m)
  b.box(0, 7.0, 0, 3.4, 0.95, 3.4, C.CONC_W, false);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      b.box(sx * 1.48, 7.95, sz * 1.48, 0.34, 1.25, 0.34, C.CONC_L, true);
    }
  }
  b.box(0, 7.95, 0, 3.05, 1.25, 3.05, C.GLASS, true);
  b.box(0, 9.2, 0, 3.5, 0.45, 3.5, C.CONC_L, true);
  b.box(0, 9.65, 0, 3.9, 0.28, 3.9, C.CONC_D, false, C.ROOF_TAR);

  // Roof parapet rails + searchlight + antenna
  b.box(0, 9.93, 1.65, 3.4, 0.14, 0.12, C.STEEL, true);
  b.box(0, 9.93, -1.65, 3.4, 0.14, 0.12, C.STEEL, true);
  b.box(1.65, 9.93, 0, 0.12, 0.14, 3.4, C.STEEL, true);
  b.box(-1.65, 9.93, 0, 0.12, 0.14, 3.4, C.STEEL, true);
  b.box(0, 9.93, 0.4, 0.46, 0.85, 0.46, C.STEEL_D, true);
  b.faceQuad(0, 10.35, 0.65, 0.38, 0.34, '+z', C.LAMP_G);
  b.cylY(-1.1, 9.93, -1.1, 0.05, 0.03, 2.6, 4, C.STEEL_L, true, false);
}

function buildWallTowerFar(b) {
  b.box(0, 0, 0, 2.5, 7.0, 2.5, C.CONC, true);
  b.box(0, 7.0, 0, 3.6, 2.9, 3.6, C.CONC_L, false, C.ROOF_TAR);
  b.box(0, 7.95, 0, 3.7, 1.15, 3.7, C.GLASS, true);
}

// 9. Death Strip Light (GDR concrete/steel border floodlight pole, ~9.6 m tall)
function buildDeathStripLight(b) {
  b.box(0, 0, 0, 0.65, 0.55, 0.65, C.CONC_D, true);
  b.cylY(0, 0.55, 0, 0.18, 0.10, 8.65, 6, C.CONC, true, false);
  b.rotBox(0, 9.35, 0.95, 0.10, 0.10, 2.1, -0.22, 0, 0, C.STEEL);
  b.rotBox(0, 9.52, 2.15, 0.46, 0.24, 0.95, -0.14, 0, 0, C.STEEL_L, C.STEEL_D);
  b.quad([-0.18, 9.35, 1.75], [0.18, 9.35, 1.75], [0.18, 9.44, 2.55], [-0.18, 9.44, 2.55], C.LAMP_G);
}

// 10. Checkpoint Hut (small Allied guard hut in the road, plain — no writing or signs)
function buildCheckpointHut(b) {
  b.box(0, 0, 0, 5.4, 0.22, 3.6, C.CONC_D, true);
  b.box(0, 0.22, 0, 4.6, 2.55, 2.8, C.HUT_W, true);
  b.box(0, 0.22, 0, 4.68, 0.24, 2.88, C.STEEL_D, true);
  b.gableRoof(0, 2.75, 0, 5.2, 0.72, 3.4, C.ROOF_TAR, C.HUT_D, 'x');
  b.cylY(-1.4, 3.05, -0.6, 0.11, 0.11, 0.85, 5, C.STEEL_D, true, false);

  // Observation windows (front +z, sides +/-x, rear door -z)
  b.faceQuad(-1.1, 1.25, 1.43, 1.5, 1.05, '+z', C.GLASS);
  b.faceQuad(1.1, 1.25, 1.43, 1.5, 1.05, '+z', C.GLASS);
  b.faceQuad(2.33, 1.25, 0, 1.5, 1.05, '+x', C.GLASS);
  b.faceQuad(-2.33, 1.25, 0, 1.5, 1.05, '-x', C.GLASS);
  b.faceQuad(-1.0, 0.35, -1.43, 0.95, 2.05, '-z', C.HUT_D);
  b.faceQuad(1.1, 1.25, -1.43, 1.4, 1.05, '-z', C.GLASS);

  // Two-tier sandbag skirt along front curb (+z)
  b.box(0, 0.22, 1.62, 4.6, 0.34, 0.42, C.SANDBAG, true);
  b.box(0, 0.56, 1.60, 4.4, 0.30, 0.36, C.SAND_D, true);

  // Plain red-and-white striped traffic barrier post & boom arm on +x side
  b.box(3.35, 0, 1.1, 0.42, 1.15, 0.42, C.STEEL_D, true);
  b.box(4.2, 0.92, 1.1, 1.3, 0.14, 0.10, C.HUT_W, true);
  b.box(5.5, 0.92, 1.1, 1.3, 0.14, 0.10, C.RED_M, true);
  b.box(6.8, 0.92, 1.1, 1.3, 0.14, 0.10, C.HUT_W, true);
  b.box(7.35, 0, 1.1, 0.18, 0.95, 0.18, C.STEEL, true);
}

/* ============================================================================
   PART 3: BERLIN STREETS
   ============================================================================ */

// Shared helper for 5-storey 1900 Berlin Mietskaserne (16 m wide along X, joins side by side cleanly)
function buildTenementBase(b, wallHex, trimHex, roofHex, variant) {
  // Ground-floor rusticated base (y = 0 to 3.8)
  b.box(0, 0, 0, 16.0, 3.8, 12.6, trimHex, true);
  // 4 upper storeys (y = 3.8 to 18.6; Berlin Traufhöhe ~22 m with roof)
  b.box(0, 3.8, 0, 16.0, 14.8, 12.6, wallHex, true, roofHex);
  // Horizontal cornice bands (1st floor belt & eaves cornice)
  b.box(0, 3.65, 6.42, 16.0, 0.35, 0.30, trimHex, true, trimHex, true);
  b.box(0, 18.35, 6.46, 16.0, 0.45, 0.42, trimHex, false, trimHex, true);
  b.box(0, 18.35, -6.46, 16.0, 0.45, 0.42, trimHex, false, trimHex, true);

  // Steep pitched / mansard roof (y = 18.6 to 22.4)
  b.gableRoof(0, 18.6, 0, 16.0, 3.8, 12.6, roofHex, trimHex, 'x');
  // Two brick chimneys
  b.box(-4.8, 20.6, -1.6, 1.1, 2.8, 1.1, C.BRICK_D, true);
  b.box(4.8, 20.6, 1.4, 1.1, 2.8, 1.1, C.BRICK_D, true);

  // Front (+z) and Back (-z) windows: 5 bays x 4 upper storeys
  const winXs = [-6.0, -3.0, 0, 3.0, 6.0];
  const floorYs = [5.0, 8.6, 12.2, 15.6];
  for (const wy of floorYs) {
    for (const wx of winXs) {
      b.faceQuad(wx, wy, 6.35, 1.35, 2.15, '+z', C.GLASS);
      b.faceQuad(wx, wy, -6.35, 1.35, 2.05, '-z', C.GLASS);
    }
  }

  // Ground-floor openings + variant architectural details
  if (variant === 'a') {
    // Arched carriage passage (Durchfahrt) in center + shop windows
    b.faceQuad(0, 0.05, 6.35, 2.8, 3.2, '+z', C.CHAR);
    b.faceQuad(0, 0.05, -6.35, 2.8, 3.2, '-z', C.CHAR);
    for (const sx of [-5.2, 5.2]) {
      b.faceQuad(sx, 0.6, 6.35, 3.6, 2.4, '+z', C.GLASS);
      b.faceQuad(sx, 0.6, -6.35, 3.6, 2.4, '-z', C.GLASS);
    }
    // 4 projecting stucco balconies on 2nd & 3rd floors (left & right outer bays)
    for (const bx of [-4.5, 4.5]) {
      for (const by of [8.2, 11.8]) {
        b.box(bx, by, 6.75, 3.2, 0.95, 0.90, trimHex, false);
      }
    }
    // 3 roof dormers on front slope
    for (const dx of [-4.8, 0, 4.8]) {
      b.box(dx, 19.2, 4.6, 1.6, 1.6, 1.5, trimHex, true, roofHex);
      b.faceQuad(dx, 19.45, 5.4, 1.0, 1.1, '+z', C.GLASS);
    }
  } else if (variant === 'b') {
    // Central projecting bay window (Erker) rising 3 storeys (y = 3.8 to 15.2)
    b.box(0, 3.8, 6.75, 3.8, 11.4, 0.95, wallHex, false, trimHex);
    for (const wy of [5.0, 8.6, 12.2]) {
      b.faceQuad(0, wy, 7.26, 2.2, 2.1, '+z', C.GLASS);
    }
    // Ground-floor wide shopfronts
    for (const sx of [-4.8, 0, 4.8]) {
      b.faceQuad(sx, 0.5, 6.35, 3.6, 2.6, '+z', C.GLASS);
      b.faceQuad(sx, 0.5, -6.35, 3.4, 2.4, '-z', C.GLASS);
    }
    // Central gablet dormer on roof
    b.box(0, 18.6, 5.4, 4.2, 2.6, 2.2, wallHex, true, roofHex);
    b.pedimentZ(0, 21.2, 5.4, 4.4, 1.6, 2.2, roofHex, trimHex);
    b.faceQuad(0, 19.1, 6.55, 2.2, 1.5, '+z', C.GLASS);
    // Two flanking dormers
    for (const dx of [-5.2, 5.2]) {
      b.box(dx, 19.2, 4.6, 1.5, 1.5, 1.4, trimHex, true, roofHex);
    }
  } else {
    // Variant C: brick-and-plaster facade with recessed central loggias & side entrance
    b.faceQuad(-5.6, 0.05, 6.35, 2.0, 3.0, '+z', C.WOOD_D);
    b.faceQuad(0.8, 0.6, 6.35, 4.6, 2.4, '+z', C.GLASS);
    b.faceQuad(5.6, 0.6, 6.35, 2.6, 2.4, '+z', C.GLASS);
    b.faceQuad(0, 0.5, -6.35, 6.0, 2.4, '-z', C.GLASS);
    // Brick pilaster strips framing the center
    b.box(-2.1, 3.8, 6.40, 0.6, 14.6, 0.25, C.BRICK_D, true);
    b.box(2.1, 3.8, 6.40, 0.6, 14.6, 0.25, C.BRICK_D, true);
    // 3 center balconies stacked
    for (const by of [8.2, 11.8, 15.2]) {
      b.box(0, by, 6.72, 3.4, 0.90, 0.85, C.PLASTER_D, false);
    }
    for (const dx of [-4.5, 4.5]) {
      b.box(dx, 19.2, 4.6, 1.8, 1.6, 1.5, C.BRICK_D, true, roofHex);
    }
  }
}

function buildTenementA(b) { buildTenementBase(b, C.PLASTER_O, C.SAND_D, C.ROOF_SLATE, 'a'); }
function buildTenementB(b) { buildTenementBase(b, C.PLASTER_G, C.PLASTER_D, C.ROOF_SLATE, 'b'); }
function buildTenementC(b) { buildTenementBase(b, C.PLASTER_C, C.BRICK, C.ROOF_RED, 'c'); }

function buildTenementFar(b, wallHex, roofHex) {
  b.box(0, 0, 0, 16.0, 18.6, 12.6, wallHex, true, roofHex);
  b.gableRoof(0, 18.6, 0, 16.0, 3.8, 12.6, roofHex, wallHex, 'x');
}

// 4. Tenement Corner (Berliner Ecke — 5-storey L-shaped corner block with chamfered corner & cupola)
function buildTenementCorner(b) {
  b.box(0, 0, 2.0, 16.0, 3.8, 10.0, C.SAND_D, true);
  b.box(2.0, 0, -2.0, 10.0, 3.8, 12.0, C.SAND_D, true);
  b.box(0, 3.8, 2.0, 16.0, 14.8, 10.0, C.PLASTER_O, true, C.ROOF_SLATE);
  b.box(2.0, 3.8, -2.0, 10.0, 14.8, 12.0, C.PLASTER_O, true, C.ROOF_SLATE);
  // Cornice belt & eaves trim on both street wings
  b.box(0, 3.65, 7.12, 16.0, 0.35, 0.28, C.SAND_L, true);
  b.box(7.12, 3.65, -2.0, 0.28, 0.35, 12.0, C.SAND_L, true);
  b.box(0, 18.35, 7.16, 16.0, 0.45, 0.36, C.SAND_L, false);
  b.box(7.16, 18.35, -2.0, 0.36, 0.45, 12.0, C.SAND_L, false);

  b.gableRoof(0, 18.6, 2.0, 16.0, 3.6, 10.0, C.ROOF_SLATE, C.SAND_D, 'x');
  b.gableRoof(2.0, 18.6, -2.0, 10.0, 3.6, 12.0, C.ROOF_SLATE, C.SAND_D, 'z');
  // Roof dormers on both wings
  b.box(-4.0, 19.2, 5.4, 1.8, 1.6, 1.5, C.SAND_D, true, C.ROOF_SLATE);
  b.box(0.2, 19.2, 5.4, 1.8, 1.6, 1.5, C.SAND_D, true, C.ROOF_SLATE);
  b.box(5.4, 19.2, -4.0, 1.5, 1.6, 1.8, C.SAND_D, true, C.ROOF_SLATE);

  // Iconic Berlin chamfered corner turret / Erker at (+6.2, +5.2) rising to cupola (26.2 m)
  b.cylY(6.2, 0, 5.2, 3.1, 3.1, 3.8, 6, C.SAND_D, false, false);
  b.cylY(6.2, 3.8, 5.2, 3.3, 3.3, 15.2, 6, C.PLASTER_C, false, false);
  b.cylY(6.2, 19.0, 5.2, 3.5, 2.4, 3.2, 6, C.COPPER, true, false);
  b.cylY(6.2, 22.2, 5.2, 2.2, 0.25, 4.0, 6, C.COPPER_D, false, false);

  for (const wx of [-5.5, -2.5, 0.5, 3.2]) {
    b.faceQuad(wx, 0.6, 7.06, 2.2, 2.5, '+z', C.GLASS);
    for (const wy of [5.0, 8.6, 12.2, 15.6]) {
      b.faceQuad(wx, wy, 7.06, 1.3, 2.1, '+z', C.GLASS);
    }
  }
  for (const wz of [-6.0, -3.0, 0.0, 2.6]) {
    b.faceQuad(7.06, 0.6, wz, 2.2, 2.5, '+x', C.GLASS);
    for (const wy of [5.0, 8.6, 12.2, 15.6]) {
      b.faceQuad(7.06, wy, wz, 1.3, 2.1, '+x', C.GLASS);
    }
  }
  for (const wy of [5.0, 10.0, 15.0]) {
    b.faceQuad(-4.0, wy, -3.06, 2.2, 2.2, '-z', C.GLASS);
    b.faceQuad(-3.06, wy, -4.0, 2.2, 2.2, '-x', C.GLASS);
  }
}

function buildTenementCornerFar(b) {
  b.box(0, 0, 2.0, 16.0, 19.0, 10.0, C.PLASTER_O, true, C.ROOF_SLATE);
  b.box(2.0, 0, -2.0, 10.0, 19.0, 12.0, C.PLASTER_O, true, C.ROOF_SLATE);
  // Corner turret: beige walls (y = 0..19) with only the cupola roof green (y = 19..25.8), matching near version
  b.cylY(6.2, 0, 5.2, 3.3, 3.3, 19.0, 4, C.PLASTER_C, false, false);
  b.cylY(6.2, 19.0, 5.2, 3.5, 0.3, 6.8, 4, C.COPPER, true, false);
}

// 5. Tenement Ruin (shelled/bombed 5-storey Berlin tenement shell with collapsed corner & rubble)
function buildTenementRuin(b) {
  b.box(-3.8, 0, 0, 8.4, 15.2, 12.4, C.PLASTER_D, true, C.CHAR);
  b.box(-5.5, 15.2, 5.9, 5.0, 3.4, 0.6, C.PLASTER_D, true);
  b.box(-1.5, 15.2, 5.9, 3.0, 1.8, 0.6, C.BRICK_D, true);
  // Collapsed roof slab resting directly on the 15.2 m deck and leaning against the front parapet
  b.rotBox(-4.6, 15.95, 0.6, 6.8, 0.4, 8.8, 0.16, 0, -0.08, C.ROOF_SLATE);

  b.box(4.2, 0, 0, 7.6, 3.6, 12.4, C.BRICK_D, true, C.CHAR);
  b.box(7.7, 3.6, -1.2, 0.6, 7.6, 9.8, C.BRICK, true);
  b.box(3.8, 3.6, -5.9, 8.2, 10.2, 0.6, C.PLASTER_D, true);
  b.box(3.4, 7.2, -1.8, 6.2, 0.35, 8.0, C.CHAR, false);
  b.box(2.2, 11.0, -3.4, 4.4, 0.35, 5.2, C.CHAR, false);
  for (const jz of [-3.5, -1.0, 1.5]) {
    b.rotBox(2.2, 11.4, jz, 4.2, 0.24, 0.24, 0, 0.08, -0.18, C.WOOD_D);
  }
  b.rotBox(4.8, 7.6, 2.2, 3.6, 0.24, 0.24, 0, -0.12, 0.24, C.WOOD_D);

  for (const wy of [1.0, 5.0, 8.6, 12.2]) {
    for (const wx of [-6.0, -3.2, -0.6]) {
      b.faceQuad(wx, wy, 6.26, 1.35, 2.15, '+z', C.CHAR);
      b.faceQuad(wx, wy, -6.26, 1.35, 2.15, '-z', C.CHAR);
    }
  }
  // Rubble heap spilling forward onto street (+z, right side)
  b.box(4.2, 0, 4.8, 7.2, 1.8, 4.8, C.STONE_D, true, C.BRICK_D);
  b.box(3.6, 1.8, 3.6, 5.0, 1.4, 3.4, C.BRICK_D, true, C.STONE);
  b.rotBox(5.2, 1.4, 6.6, 2.4, 1.1, 2.0, 0.2, 0.4, -0.15, C.STONE);
  b.rotBox(1.8, 0.9, 6.8, 2.0, 0.9, 1.8, -0.1, -0.3, 0.12, C.BRICK);
}

// 6. Block 1960 (10-storey Berlin slab, ~32 m wide x 12 m deep x 31 m high)
function buildBlock1960(b) {
  b.box(0, 0, 0, 31.6, 3.0, 11.4, C.CONC_D, true);
  b.box(0, 3.0, 0, 32.0, 27.6, 12.0, C.CONC_L, true, C.ROOF_TAR);
  b.box(-8.0, 30.6, -1.0, 5.2, 2.8, 4.6, C.CONC_W, true, C.ROOF_TAR);
  b.box(8.0, 30.6, -1.0, 5.2, 2.8, 4.6, C.CONC_W, true, C.ROOF_TAR);
  for (let fl = 0; fl < 9; fl++) {
    const wy = 4.0 + fl * 2.95;
    b.faceQuad(0, wy, 6.06, 29.6, 1.55, '+z', C.GLASS);
    b.faceQuad(0, wy, -6.06, 29.6, 1.55, '-z', C.GLASS);
  }
  for (const bx of [-11.0, -3.6, 3.6, 11.0]) {
    b.box(bx, 3.2, 6.65, 4.4, 26.8, 1.3, C.CONC_W, false, C.CONC_D);
    for (let fl = 0; fl < 9; fl++) {
      b.faceQuad(bx, 4.2 + fl * 2.95, 7.34, 3.8, 1.25, '+z', C.GLASS_L);
    }
  }
  b.faceQuad(16.06, 3.0, 0, 0.35, 27.6, '+x', C.CONC_D);
  b.faceQuad(-16.06, 3.0, 0, 0.35, 27.6, '-x', C.CONC_D);
}

function buildBlock1960Far(b) {
  b.box(0, 0, 0, 32.0, 30.6, 12.0, C.CONC_L, true, C.ROOF_TAR);
  b.box(-8.0, 30.6, -1.0, 5.2, 2.8, 4.6, C.CONC_W, true);
  b.box(8.0, 30.6, -1.0, 5.2, 2.8, 4.6, C.CONC_W, true);
}

// 7. Factory Brick (1900 Berlin industrial red-brick factory + tall brick smokestack ~29 m)
function buildFactoryBrick(b) {
  b.box(-2.0, 0, 0, 26.0, 14.5, 15.0, C.BRICK, true, C.ROOF_TAR);
  b.box(-2.0, 0, 0, 26.4, 1.6, 15.4, C.BRICK_D, true);
  b.box(-2.0, 14.2, 0, 26.6, 0.6, 15.6, C.BRICK_D, false, C.ROOF_TAR);
  b.gableRoof(-2.0, 14.8, 0, 25.0, 2.8, 13.0, C.ROOF_SLATE, C.BRICK_D, 'x');
  b.box(-2.0, 17.0, 0, 18.0, 1.8, 3.2, C.STEEL, true, C.ROOF_TAR);
  b.faceQuad(-2.0, 17.3, 1.65, 16.4, 1.1, '+z', C.GLASS_L);
  b.faceQuad(-2.0, 17.3, -1.65, 16.4, 1.1, '-z', C.GLASS_L);

  b.box(-8.0, 0, 8.2, 8.0, 1.1, 1.8, C.CONC_D, true);
  b.box(-8.0, 4.4, 8.4, 8.4, 0.25, 2.2, C.STEEL, false);
  b.faceQuad(-8.0, 1.1, 7.56, 5.6, 3.2, '+z', C.STEEL_D);

  // Brick pilasters between bays on front (+z)
  for (const px of [-10.0, -6.0, -2.0, 2.0, 6.0]) {
    b.box(px, 1.6, 7.62, 0.55, 12.6, 0.26, C.BRICK_D, true);
  }
  for (let i = 0; i < 6; i++) {
    const wx = -12.0 + i * 4.0;
    for (const wy of [5.4, 9.6]) {
      b.faceQuad(wx, wy, 7.56, 2.3, 3.0, '+z', C.GLASS);
      b.faceQuad(wx, wy, -7.56, 2.3, 3.0, '-z', C.GLASS);
    }
    if (i >= 3) b.faceQuad(wx, 1.8, 7.56, 2.3, 2.6, '+z', C.GLASS);
    b.faceQuad(wx, 1.8, -7.56, 2.3, 2.6, '-z', C.GLASS);
  }
  for (const wz of [-4.0, 0, 4.0]) {
    b.faceQuad(-15.06, 5.4, wz, 2.4, 7.2, '-x', C.GLASS);
  }

  b.box(13.5, 0, -2.0, 5.4, 7.2, 9.0, C.BRICK_D, true, C.ROOF_TAR);
  b.box(13.5, 0, -3.5, 3.6, 4.2, 3.6, C.BRICK_D, true);
  b.cylY(13.5, 4.2, -3.5, 1.55, 0.78, 24.0, 8, C.BRICK, true, false);
  b.cylY(13.5, 28.2, -3.5, 0.92, 0.85, 0.8, 8, C.CHAR, true, false);
}

function buildFactoryBrickFar(b) {
  b.box(-2.0, 0, 0, 26.0, 15.0, 15.0, C.BRICK, true, C.ROOF_SLATE);
  b.box(13.5, 0, -2.0, 5.4, 7.2, 9.0, C.BRICK_D, true);
  b.cylY(13.5, 4.0, -3.5, 1.5, 0.8, 25.0, 5, C.BRICK_D, true, false);
}

// 8. U-Bahn Viaduct 12 m (Berlin Hochbahn green steel elevated railway, joins seamlessly along X = -6..+6)
function buildUbahnViaduct12(b) {
  for (const px of [-3.0, 3.0]) {
    for (const pz of [-2.4, 2.4]) {
      b.box(px, 0, pz, 0.75, 0.6, 0.75, C.CONC_D, true);
      b.box(px, 0.6, pz, 0.45, 4.4, 0.45, C.UBAHN_GRN, true);
    }
    b.box(px, 4.55, 0, 0.42, 0.55, 5.6, C.UBAHN_GRN_D, false);
  }
  // Longitudinal steel plate girders (12 m long, open X ends for zero-gap tiling)
  b.box(0, 5.1, 2.55, 12.0, 1.25, 0.32, C.UBAHN_GRN, false, C.UBAHN_GRN_D, true);
  b.box(0, 5.1, -2.55, 12.0, 1.25, 0.32, C.UBAHN_GRN, false, C.UBAHN_GRN_D, true);
  b.box(0, 5.1, 0, 12.0, 0.35, 4.8, C.STEEL_D, false, C.STONE_D, true);
  // Double-track rails (4 continuous steel rails, open X ends)
  for (const rz of [-1.75, -0.35, 0.35, 1.75]) {
    b.box(0, 5.45, rz, 12.0, 0.14, 0.12, C.STEEL_L, true, C.STEEL_L, true);
  }
  // Continuous top safety handrails (open X ends)
  b.box(0, 6.45, 2.72, 12.0, 0.10, 0.10, C.UBAHN_GRN_D, true, C.UBAHN_GRN_D, true);
  b.box(0, 6.45, -2.72, 12.0, 0.10, 0.10, C.UBAHN_GRN_D, true, C.UBAHN_GRN_D, true);
}

// 9. U-Bahn Entrance (street-level Berlin stairwell with iron railings & blank blue portal board)
function buildUbahnEntrance(b) {
  b.box(-1.65, 0, 0, 0.35, 1.12, 7.2, C.STONE, true, C.UBAHN_GRN_D);
  b.box(1.65, 0, 0, 0.35, 1.12, 7.2, C.STONE, true, C.UBAHN_GRN_D);
  b.box(0, 0, -3.45, 3.65, 1.12, 0.35, C.STONE, true, C.UBAHN_GRN_D);

  // Dark descending stairwell + 3 stepped concrete treads
  b.box(0, 0.02, -0.3, 2.95, 0.08, 6.2, C.CHAR, true);
  for (let i = 0; i < 3; i++) {
    b.box(0, 0.02, 2.1 - i * 1.4, 2.9, 0.14, 0.65, C.CONC_D, true);
  }

  // Green iron overhead entrance portal arch (+z = +3.3) with blank dark-blue station sign board
  b.box(-1.65, 1.12, 3.3, 0.18, 2.38, 0.18, C.UBAHN_GRN, true);
  b.box(1.65, 1.12, 3.3, 0.18, 2.38, 0.18, C.UBAHN_GRN, true);
  b.box(0, 3.35, 3.3, 3.65, 0.24, 0.24, C.UBAHN_GRN, false);
  b.box(0, 2.75, 3.3, 2.4, 0.62, 0.14, C.UBAHN_BLU, false);
}

// 10. S-Bahn Car (1985 Berlin BR 275 / ET 165 "Stadtbahner", ~17.5 m long along Z, crimson/ochre livery)
function buildSbahnCar(b) {
  b.box(0, 0.65, 0, 2.55, 0.42, 16.8, C.STEEL_D, false);
  for (const bz of [-5.4, 5.4]) {
    b.box(0, 0.28, bz, 2.35, 0.42, 2.8, C.CHAR, true);
    for (const wz of [-0.95, 0.95]) {
      b.box(-1.05, 0.0, bz + wz, 0.24, 0.78, 0.78, C.STEEL, true);
      b.box(1.05, 0.0, bz + wz, 0.24, 0.78, 0.78, C.STEEL, true);
    }
  }
  for (const sz of [-1, 1]) {
    b.box(0, 0.78, sz * 8.65, 0.55, 0.30, 0.55, C.STEEL, true);
    b.box(-0.85, 0.85, sz * 8.55, 0.24, 0.24, 0.35, C.STEEL, true);
    b.box(0.85, 0.85, sz * 8.55, 0.24, 0.24, 0.35, C.STEEL, true);
  }

  // Lower body (muted crimson-red) & upper window band (warm ochre-yellow)
  b.box(0, 1.05, 0, 2.96, 1.0, 17.0, C.SBAHN_RED, true);
  b.box(0, 2.05, 0, 2.96, 1.1, 17.0, C.SBAHN_OCH, true);
  b.box(0, 3.15, 0, 2.74, 0.24, 16.8, C.ROOF_SLATE, true);
  b.box(0, 3.39, 0, 2.15, 0.18, 16.4, C.ROOF_TAR, true);
  for (const vz of [-5.5, -1.8, 1.8, 5.5]) {
    b.box(0, 3.57, vz, 0.55, 0.14, 0.75, C.STEEL, true);
  }

  for (const sx of [-1, 1]) {
    const fx = sx * 1.50, face = sx > 0 ? '+x' : '-x';
    for (let i = -3; i <= 3; i++) {
      b.faceQuad(fx, 2.18, i * 2.25, 1.45, 0.78, face, C.GLASS);
    }
  }
  for (const sz of [-1, 1]) {
    const fz = sz * 8.53, face = sz > 0 ? '+z' : '-z';
    b.faceQuad(-0.78, 2.18, fz, 0.85, 0.80, face, C.GLASS);
    b.faceQuad(0.78, 2.18, fz, 0.85, 0.80, face, C.GLASS);
    b.faceQuad(-0.92, 1.25, fz, 0.30, 0.24, face, C.LAMP_G);
    b.faceQuad(0.92, 1.25, fz, 0.30, 0.24, face, C.LAMP_G);
  }
}

// 11. Bus Double (1985 West Berlin BVG MAN SD 200 double-decker bus, ~11.0 m long x 2.5 m wide x 4.06 m tall)
function buildBusDouble(b) {
  for (const wz of [-3.1, 3.3]) {
    b.cylX(-1.12, 0.50, wz, 0.50, 0.34, 8, C.TIRE, true);
    b.cylX(1.12, 0.50, wz, 0.50, 0.34, 8, C.TIRE, true);
  }
  b.box(0, 0.42, 0, 2.48, 0.45, 10.9, C.STEEL_D, false);
  b.box(0, 0.42, 5.50, 2.50, 0.28, 0.18, C.CHAR, true);
  b.box(0, 0.42, -5.50, 2.50, 0.28, 0.18, C.CHAR, true);

  b.box(0, 0.87, 0, 2.50, 1.43, 10.9, C.BUS_YEL, true);
  b.box(0, 2.30, 0, 2.52, 0.18, 10.92, C.BUS_YEL_D, true);
  b.box(0, 2.48, 0, 2.48, 1.44, 10.8, C.BUS_YEL, true);
  b.box(0, 3.92, 0, 2.26, 0.14, 10.5, C.CONC_L, true);

  for (const sx of [-1, 1]) {
    const fx = sx * 1.27, face = sx > 0 ? '+x' : '-x';
    for (let i = -2; i <= 2; i++) {
      b.faceQuad(fx, 1.32, i * 2.0, 1.65, 0.86, face, C.GLASS);
      b.faceQuad(fx, 2.86, i * 2.0, 1.65, 0.88, face, C.GLASS);
    }
  }
  b.faceQuad(0, 1.28, 5.48, 2.22, 0.92, '+z', C.GLASS_L);
  b.faceQuad(0, 2.86, 5.43, 2.22, 0.90, '+z', C.GLASS_L);
  b.faceQuad(0, 2.52, 5.43, 1.35, 0.28, '+z', C.CHAR);
  b.faceQuad(-0.88, 0.95, 5.48, 0.34, 0.22, '+z', C.LAMP_G);
  b.faceQuad(0.88, 0.95, 5.48, 0.34, 0.22, '+z', C.LAMP_G);

  b.faceQuad(0, 2.86, -5.43, 2.10, 0.86, '-z', C.GLASS);
  b.faceQuad(0, 1.00, -5.48, 1.80, 0.72, '-z', C.STEEL_D);
  b.faceQuad(-0.92, 1.05, -5.48, 0.28, 0.20, '-z', C.RED_M);
  b.faceQuad(0.92, 1.05, -5.48, 0.28, 0.20, '-z', C.RED_M);
}

// 12. Advertising Column (Berlin Litfaßsäule — blank, no posters or writing)
function buildAdvertisingColumn(b) {
  b.cylY(0, 0, 0, 0.64, 0.62, 0.38, 6, C.STONE_D, true, false);
  b.cylY(0, 0.38, 0, 0.54, 0.54, 2.45, 6, C.PLASTER_C, false, false);
  b.cylY(0, 2.83, 0, 0.66, 0.62, 0.22, 6, C.UBAHN_GRN_D, true, false);
  b.cylY(0, 3.05, 0, 0.58, 0.08, 0.42, 6, C.UBAHN_GRN, false, false);
}

// 13. Street Lamp Gas (classic West Berlin Gaslaterne, ~4.2 m tall)
function buildStreetLampGas(b) {
  b.cylY(0, 0, 0, 0.22, 0.14, 0.75, 5, C.STEEL_D, true, false);
  b.cylY(0, 0.75, 0, 0.09, 0.06, 2.75, 5, C.STEEL, false, false);
  b.cylY(0, 3.50, 0, 0.16, 0.24, 0.48, 4, C.LAMP_G, false, false);
  b.cylY(0, 3.98, 0, 0.28, 0.04, 0.28, 4, C.STEEL_D, false, false);
}

// 14. Barricade Bus (yellow Berlin double-decker turned across road along X, windows out, rubble & sandbags)
function buildBarricadeBus(b) {
  for (const wx of [-3.2, 3.2]) {
    b.cylY(wx, 0, 1.1, 0.42, 0.42, 0.32, 6, C.TIRE, true, false);
    b.cylY(wx, 0, -1.1, 0.42, 0.42, 0.32, 6, C.TIRE, true, false);
  }
  // Lower deck solid yellow shell (windows knocked out — genuinely open/see-through!)
  b.box(0, 0.28, 0, 10.8, 0.92, 2.48, C.BUS_YEL_D, true, C.CHAR);
  // Window mullions / pillars along front (+z) and back (-z) sides (see-through open bays)
  for (const mx of [-5.25, -2.6, 0, 2.6, 5.25]) {
    b.box(mx, 1.20, 1.16, 0.30, 2.52, 0.16, C.BUS_YEL, true);
    b.box(mx, 1.20, -1.16, 0.30, 2.52, 0.16, C.BUS_YEL, true);
  }
  // Mid-deck floor slab & side belt beams + upper roof
  b.box(0, 2.18, 0, 10.6, 0.22, 2.36, C.CHAR, false, C.STEEL_D);
  b.box(0, 2.12, 1.18, 10.8, 0.56, 0.16, C.BUS_YEL, false);
  b.box(0, 2.12, -1.18, 10.8, 0.56, 0.16, C.BUS_YEL, false);
  b.box(0, 3.72, 0, 10.8, 0.26, 2.48, C.CONC_D, false);
  // End caps (cab & rear engine)
  b.box(5.32, 0.28, 0, 0.24, 3.45, 2.48, C.BUS_YEL_D, true);
  b.box(-5.32, 0.28, 0, 0.24, 3.45, 2.48, C.BUS_YEL, true);

  b.box(-2.4, 0, 1.65, 4.2, 0.65, 0.85, C.SANDBAG, true);
  b.box(-2.2, 0.65, 1.55, 3.4, 0.50, 0.65, C.SAND_D, true);
  b.box(2.8, 0, 1.70, 3.8, 0.72, 0.90, C.CONC_D, true);
  b.rotBox(6.2, 0.58, 0.6, 1.6, 0.85, 1.4, 0.08, 0.3, -0.08, C.STONE_D);
  b.rotBox(-6.3, 0.55, -0.4, 1.5, 0.80, 1.3, -0.06, -0.35, 0.08, C.BRICK_D);
}

// 15. Sandbag Window (defensive sandbagged window embrasure with firing slit, ~2.0 m wide x 1.5 m tall)
function buildSandbagWindow(b) {
  b.box(0, 0, 0, 2.1, 0.28, 0.72, C.SANDBAG, true);
  b.box(0, 0.28, 0.02, 2.04, 0.28, 0.68, C.SAND_D, true);
  b.box(0, 0.56, 0, 2.0, 0.28, 0.66, C.SANDBAG, true);
  b.box(-0.68, 0.84, 0, 0.68, 0.40, 0.64, C.SAND_D, true);
  b.box(0.68, 0.84, 0, 0.68, 0.40, 0.64, C.SAND_D, true);
  b.box(0, 1.24, 0, 2.08, 0.14, 0.54, C.WOOD_D, false);
  b.box(0, 1.38, 0, 1.92, 0.26, 0.60, C.SANDBAG, true);
}

// 16. Canal Bridge 12 m (Berlin Landwehrkanal bridge spanning 12 m along Z, roadway 9.6 m wide along X)
function buildCanalBridge12(b) {
  b.box(0, 0, -5.2, 10.6, 2.75, 1.6, C.STONE_D, true, C.STONE);
  b.box(0, 0, 5.2, 10.6, 2.75, 1.6, C.STONE_D, true, C.STONE);

  // Riveted dark-iron shallow arch girders spanning z = -4.4 to +4.4 (3 segments per side)
  const nSeg = 3;
  for (let i = 0; i < nSeg; i++) {
    const z0 = -4.4 + (8.8 * i) / nSeg, z1 = -4.4 + (8.8 * (i + 1)) / nSeg;
    const zm = (z0 + z1) * 0.5;
    const t0 = z0 / 4.4, t1 = z1 / 4.4;
    const y0 = 1.65 + 0.95 * (1 - t0 * t0);
    const y1 = 1.65 + 0.95 * (1 - t1 * t1);
    const ym = (y0 + y1) * 0.5;
    const dy = y1 - y0, dz = z1 - z0;
    const len = Math.hypot(dy, dz), ang = Math.atan2(dy, dz);
    b.rotBox(-4.95, ym, zm, 0.36, 0.55, len + 0.08, -ang, 0, 0, C.UBAHN_GRN_D);
    b.rotBox(4.95, ym, zm, 0.36, 0.55, len + 0.08, -ang, 0, 0, C.UBAHN_GRN_D);
  }

  // Asphalt roadway deck & raised stone sidewalks (full 12 m along Z)
  b.box(0, 2.55, 0, 10.2, 0.35, 12.0, C.CONC_D, false, C.ASPHALT);
  b.box(-4.2, 2.90, 0, 1.6, 0.16, 12.0, C.STONE_L, true);
  b.box(4.2, 2.90, 0, 1.6, 0.16, 12.0, C.STONE_L, true);

  // Wrought-iron bridge parapet rails & 4 corner stone bollards
  for (const sx of [-1, 1]) {
    b.box(sx * 4.92, 3.65, 0, 0.14, 0.24, 11.4, C.STEEL_D, true);
    for (const pz of [-5.7, 5.7]) {
      b.box(sx * 4.92, 2.90, pz, 0.65, 1.25, 0.65, C.STONE, true, C.STONE_L);
    }
  }
}

// 17. Canal Barge (Berlin Landwehrkanal / Spree inland motor barge, ~24 m long x 5.2 m beam, waterline at y = 0)
function buildCanalBarge(b) {
  b.box(0, 0, 0, 5.0, 1.45, 18.0, C.HULL_D, true, C.STEEL_D);
  // Tapered bow (+z = +9.0 to +12.2) — outward-wound faces
  b.quad([1.4, 0, 12.0], [2.5, 0, 9.0], [2.5, 1.45, 9.0], [1.5, 1.65, 12.2], C.HULL_D); // +x/+z bow cheek
  b.quad([-2.5, 0, 9.0], [-1.4, 0, 12.0], [-1.5, 1.65, 12.2], [-2.5, 1.45, 9.0], C.HULL_D); // -x/+z bow cheek
  b.quad([-1.4, 0, 12.0], [1.4, 0, 12.0], [1.5, 1.65, 12.2], [-1.5, 1.65, 12.2], C.HULL_D); // +z bow stem
  b.quad([-1.5, 1.65, 12.2], [1.5, 1.65, 12.2], [2.5, 1.45, 9.0], [-2.5, 1.45, 9.0], C.STEEL); // +y foredeck
  // Tapered stern (-z = -9.0 to -11.6) — outward-wound faces
  b.quad([-1.7, 0, -11.6], [-2.5, 0, -9.0], [-2.5, 1.45, -9.0], [-1.7, 1.55, -11.6], C.HULL_D); // -x/-z stern cheek
  b.quad([2.5, 0, -9.0], [1.7, 0, -11.6], [1.7, 1.55, -11.6], [2.5, 1.45, -9.0], C.HULL_D); // +x/-z stern cheek
  b.quad([1.7, 0, -11.6], [-1.7, 0, -11.6], [-1.7, 1.55, -11.6], [1.7, 1.55, -11.6], C.HULL_D); // -z transom
  b.quad([-2.5, 1.45, -9.0], [2.5, 1.45, -9.0], [1.7, 1.55, -11.6], [-1.7, 1.55, -11.6], C.STEEL); // +y aft deck

  // Side gunwale coaming rails
  b.box(-2.40, 1.45, 0.5, 0.18, 0.28, 17.0, C.STEEL, true);
  b.box(2.40, 1.45, 0.5, 0.18, 0.28, 17.0, C.STEEL, true);

  // Cargo hold coaming & tarped/bulk cargo mound
  b.box(0, 1.45, 1.2, 4.1, 0.95, 13.4, C.STEEL, true, C.CARGO);
  b.gableRoof(0, 2.40, 1.2, 3.8, 0.65, 13.0, C.CARGO, C.STEEL_D, 'z');
  for (const hz of [-3.5, -0.5, 2.5, 5.5]) {
    b.box(0, 2.42, hz, 3.9, 0.14, 0.20, C.STEEL_D, true);
  }

  // Aft deckhouse, wheelhouse & roof lifeboat/dinghy
  b.box(0, 1.45, -8.2, 3.6, 1.15, 3.6, C.HUT_W, true, C.STEEL);
  b.box(0, 2.60, -7.8, 2.5, 1.35, 2.2, C.WOOD, true, C.HUT_W);
  b.box(-0.9, 2.60, -9.3, 1.4, 0.52, 0.85, C.HUT_D, true); // stowed dinghy
  b.faceQuad(0, 3.10, -6.66, 2.1, 0.68, '+z', C.GLASS);
  b.faceQuad(0, 3.10, -8.94, 2.1, 0.68, '-z', C.GLASS);
  b.faceQuad(1.28, 3.10, -7.8, 1.8, 0.68, '+x', C.GLASS);
  b.faceQuad(-1.28, 3.10, -7.8, 1.8, 0.68, '-x', C.GLASS);
  b.cylY(0.85, 2.60, -9.4, 0.16, 0.14, 1.5, 5, C.STEEL_D, true, false);
  b.cylY(0, 3.95, -7.6, 0.06, 0.04, 2.4, 4, C.HUT_W, true, false);
  // Bow mooring winch & twin bollards
  b.box(0, 1.55, 10.4, 0.9, 0.45, 0.7, C.STEEL_D, true);
  b.box(-1.6, 1.45, 9.6, 0.24, 0.42, 0.24, C.STEEL_D, true);
  b.box(1.6, 1.45, 9.6, 0.24, 0.42, 0.24, C.STEEL_D, true);
}

const BUILDERS = {
  brandenburg_gate: buildBrandenburgGate,
  brandenburg_gate_far: buildBrandenburgGateFar,
  reichstag: buildReichstag,
  reichstag_far: buildReichstagFar,
  victory_column: buildVictoryColumn,
  victory_column_far: buildVictoryColumnFar,
  memorial_church_ruin: buildMemorialChurchRuin,
  memorial_church_ruin_far: buildMemorialChurchRuinFar,
  teufelsberg: buildTeufelsberg,
  teufelsberg_far: buildTeufelsbergFar,
  wall_12: buildWall12,
  wall_broken_12: buildWallBroken12,
  wall_tower: buildWallTower,
  wall_tower_far: buildWallTowerFar,
  death_strip_light: buildDeathStripLight,
  checkpoint_hut: buildCheckpointHut,
  // Part 3: Berlin Streets
  tenement_a: buildTenementA,
  tenement_a_far: (b) => buildTenementFar(b, C.PLASTER_O, C.ROOF_SLATE),
  tenement_b: buildTenementB,
  tenement_b_far: (b) => buildTenementFar(b, C.PLASTER_G, C.ROOF_SLATE),
  tenement_c: buildTenementC,
  tenement_c_far: (b) => buildTenementFar(b, C.PLASTER_C, C.ROOF_RED),
  tenement_corner: buildTenementCorner,
  tenement_corner_far: buildTenementCornerFar,
  tenement_ruin: buildTenementRuin,
  block_1960: buildBlock1960,
  block_1960_far: buildBlock1960Far,
  factory_brick: buildFactoryBrick,
  factory_brick_far: buildFactoryBrickFar,
  ubahn_viaduct_12: buildUbahnViaduct12,
  ubahn_entrance: buildUbahnEntrance,
  sbahn_car: buildSbahnCar,
  bus_double: buildBusDouble,
  advertising_column: buildAdvertisingColumn,
  street_lamp_gas: buildStreetLampGas,
  barricade_bus: buildBarricadeBus,
  sandbag_window: buildSandbagWindow,
  canal_bridge_12: buildCanalBridge12,
  canal_barge: buildCanalBarge,
};

export function buildBerlinGeo(THREE, name) {
  const fn = BUILDERS[name];
  if (!fn) throw new Error(`Unknown Berlin piece: ${name}`);
  const b = makeBuilder(THREE);
  fn(b);
  return b.build();
}
