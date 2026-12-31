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
  HUT_W: 0xb6b4aa,
  HUT_D: 0x8e8c83,
  RED_M: 0x8a3832,
  SANDBAG: 0x877d66,
  LAMP_G: 0xc2b68a,
  BRICK: 0x78453a,
  BRICK_D: 0x5a322a,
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
};

export function buildBerlinGeo(THREE, name) {
  const fn = BUILDERS[name];
  if (!fn) throw new Error(`Unknown Berlin piece: ${name}`);
  const b = makeBuilder(THREE);
  fn(b);
  return b.build();
}
