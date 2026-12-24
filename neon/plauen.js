/* City of Plauen, East Germany (GDR, October 1985 — Autumn Forge).
   Preview in neon/plauen.html.
   Exports: PLAUEN_LIMITS, PLAUEN_NAMES, buildPlauenGeo(THREE, name)
   One BufferGeometry per name with position, normal, color (no uv), facing +z.
   Metres, y up, all buildings and street pieces stand on y = 0, outward-wound faces.
   No real slogans or party emblems. */

export const PLAUEN_LIMITS = {
  old_town_hall: 500,
  new_town_hall_tower: 400,
  johanniskirche: 500,
  upper_station: 400,
  stone_arch_bridge: 500,
  lace_factory: 350,
  panel_block_5: 200,
  panel_block_11: 260,
  tenement_row: 240,
  konsum_shop: 160,
  tram: 400,
  tram_stop: 80,
  barricade: 260,
  banner_pole: 40,
};

export const PLAUEN_NAMES = Object.keys(PLAUEN_LIMITS);

// Muted, coal-smoke-weathered 1985 Saxony / Vogtland (GDR) urban palette
const C = {
  STONE: 0x76746c,
  STONE_D: 0x56554f,
  STONE_L: 0x8f8c82,
  SAND: 0x9c8e74,
  SAND_D: 0x7d715c,
  SAND_L: 0xb2a48a,
  PLASTER: 0x9c988e,
  PLASTER_D: 0x7b7870,
  PLASTER_GRY: 0x6c6c68,
  PLASTER_SOOT: 0x545450,
  OCHRE: 0xa68d5e,
  OCHRE_D: 0x856f49,
  BRICK: 0x7d463a,
  BRICK_D: 0x5c332a,
  BRICK_L: 0x925547,
  CONC: 0x8c8e88,
  CONC_D: 0x6b6d68,
  CONC_L: 0xa3a59e,
  ROOF_RED: 0x763e32,
  ROOF_RED_D: 0x5b3026,
  ROOF_SLATE: 0x3b4046,
  ROOF_TAR: 0x383a3c,
  COPPER: 0x4f7264,
  COPPER_D: 0x3b584d,
  GLASS: 0x22303a,
  GLASS_L: 0x384b58,
  STEEL: 0x4b5156,
  STEEL_D: 0x2f3336,
  STEEL_L: 0x6e757a,
  WOOD: 0x6b533e,
  WOOD_D: 0x4a3829,
  WOOD_L: 0x8a6d52,
  ASPHALT: 0x3d4042,
  TRAM_CREAM: 0xbdb496,
  TRAM_RED: 0x7f362e,
  TRAM_YEL: 0xa68c44,
  CAR_BLU: 0x5b7485,
  CAR_BEIGE: 0x9e947a,
  BANNER_RED: 0x7a2b28,
  CLOCK_FACE: 0xc2beb0,
  BALC_BLU: 0x4f606c,
  BALC_OCH: 0x8e7750,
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

  function box(cx, y0, cz, sx, sy, sz, hex, skipBottom = false, topHex = null) {
    const x0 = cx - sx / 2, x1 = cx + sx / 2, y1 = y0 + sy, z0 = cz - sz / 2, z1 = cz + sz / 2;
    quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], hex);
    quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], hex);
    quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], hex);
    quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], hex);
    quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], topHex ?? hex);
    if (!skipBottom) quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], hex);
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

  function tube(pA, pB, rA, rB, n, hex) {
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
      const v = (p, r, c, s) => [p[0] + r * (tx * c + bx * s), p[1] + r * (ty * c + by * s), p[2] + r * (tz * c + bz * s)];
      quad(v(pA, rA, c0, s0), v(pA, rA, c1, s1), v(pB, rB, c1, s1), v(pB, rB, c0, s0), hex);
    }
  }

  // Pitched gable roof running along Z (ridge at x = cx) or X (ridge at z = cz)
  function gableRoof(cx, y0, cz, sx, sy, sz, hex, gableHex, ridgeAxis = 'x') {
    const x0 = cx - sx / 2, x1 = cx + sx / 2, y1 = y0 + sy, z0 = cz - sz / 2, z1 = cz + sz / 2;
    if (ridgeAxis === 'x') {
      quad([x0, y0, z1], [x1, y0, z1], [x1, y1, cz], [x0, y1, cz], hex); // +z slope
      quad([x1, y0, z0], [x0, y0, z0], [x0, y1, cz], [x1, y1, cz], hex); // -z slope
      tri([x1, y0, z1], [x1, y0, z0], [x1, y1, cz], gableHex); // +x gable
      tri([x0, y0, z0], [x0, y0, z1], [x0, y1, cz], gableHex); // -x gable
    } else {
      quad([x1, y0, z1], [x1, y0, z0], [cx, y1, z0], [cx, y1, z1], hex); // +x slope
      quad([x0, y0, z0], [x0, y0, z1], [cx, y1, z1], [cx, y1, z0], hex); // -x slope
      tri([x0, y0, z1], [x1, y0, z1], [cx, y1, z1], gableHex); // +z gable
      tri([x1, y0, z0], [x0, y0, z0], [cx, y1, z0], gableHex); // -z gable
    }
  }

  function faceQuad(cx, y0, cz, w, h, face = '+z', hex = C.GLASS) {
    const hw = w / 2, y1 = y0 + h, eps = 0.045;
    if (face === '+z') quad([cx - hw, y0, cz + eps], [cx + hw, y0, cz + eps], [cx + hw, y1, cz + eps], [cx - hw, y1, cz + eps], hex);
    else if (face === '-z') quad([cx + hw, y0, cz - eps], [cx - hw, y0, cz - eps], [cx - hw, y1, cz - eps], [cx + hw, y1, cz - eps], hex);
    else if (face === '+x') quad([cx + eps, y0, cz + hw], [cx + eps, y0, cz - hw], [cx + eps, y1, cz - hw], [cx + eps, y1, cz + hw], hex);
    else quad([cx - eps, y0, cz - hw], [cx - eps, y0, cz + hw], [cx - eps, y1, cz + hw], [cx - eps, y1, cz - hw], hex);
  }

  function windowGrid(cx, y0, cz, totalW, floorH, cols, rows, face = '+z', winW = 1.25, winH = 1.65, hex = C.GLASS) {
    const stepX = totalW / cols;
    for (let r = 0; r < rows; r++) {
      const y = y0 + r * floorH;
      for (let c = 0; c < cols; c++) {
        const off = -totalW / 2 + stepX * (c + 0.5);
        if (face === '+z' || face === '-z') faceQuad(cx + off, y, cz, winW, winH, face, hex);
        else faceQuad(cx, y, cz + off, winW, winH, face, hex);
      }
    }
  }

  function finish() {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    geo.computeBoundingSphere();
    return geo;
  }

  return { tri, quad, box, rotBox, cylY, cylX, tube, gableRoof, faceQuad, windowGrid, finish };
}

// ---------------------------------------------------------------------------
// 1. OLD TOWN HALL — Altes Rathaus Plauen (500 tris)
//    16th-century Saxon Renaissance building with ornate stepped gable, Kunstuhr clock, and bell turret
// ---------------------------------------------------------------------------
function buildOldTownHall(b) {
  // Stone plinth + main 3-storey body (19 m wide x 13 m deep x 11.2 m to eaves)
  b.box(0, 0, 0, 19.4, 3.2, 13.4, C.STONE_D, true);
  b.box(0, 3.2, 0, 19.0, 4.2, 13.0, C.OCHRE, true);
  b.box(0, 7.4, 0, 19.1, 3.8, 13.1, C.SAND_L, true);
  // Horizontal Renaissance stone stringcourses
  b.box(0, 3.15, 0, 19.6, 0.28, 13.6, C.STONE_L, true);
  b.box(0, 7.3, 0, 19.5, 0.26, 13.5, C.STONE_L, true);
  b.box(0, 11.0, 0, 19.7, 0.34, 13.7, C.STONE_L, true);

  // Steep red-brown tiled roof running along Z (ridge along Z so iconic Renaissance gable faces +Z!)
  b.gableRoof(0, 11.3, 0, 19.6, 7.4, 13.4, C.ROOF_RED, C.SAND, 'z');

  // ICONIC PLAUEN RENAISSANCE STEPPED GABLE (Treppengiebel) on +Z facade!
  const tiers = [
    { y: 11.3, w: 18.4, h: 2.2 },
    { y: 13.5, w: 13.4, h: 2.1 },
    { y: 15.6, w: 8.6,  h: 2.0 },
    { y: 17.6, w: 4.4,  h: 1.8 },
  ];
  for (const t of tiers) {
    b.box(0, t.y, 6.72, t.w, t.h, 0.55, C.SAND_L, true, C.STONE_L);
    b.box(0, t.y + t.h - 0.16, 6.82, t.w + 0.5, 0.24, 0.72, C.STONE_L, true);
    b.cylY(-t.w / 2 + 0.2, t.y + t.h, 6.82, 0.22, 0.06, 0.85, 4, C.STONE_L);
    b.cylY(t.w / 2 - 0.2, t.y + t.h, 6.82, 0.22, 0.06, 0.85, 4, C.STONE_L);
  }
  b.cylY(0, 19.4, 6.82, 0.26, 0.06, 1.1, 4, C.STONE_L);

  // Famous astronomical clock (Kunstuhr) & sundial on the front gable
  b.box(0, 13.7, 7.02, 2.2, 2.2, 0.22, C.STONE_D, true);
  b.faceQuad(0, 13.9, 7.14, 1.75, 1.75, '+z', C.CLOCK_FACE);
  b.faceQuad(0, 14.6, 7.18, 0.14, 0.75, '+z', C.STEEL_D);
  b.faceQuad(0, 16.0, 7.04, 1.2, 1.2, '+z', C.OCHRE_D);

  // Central slate-covered bell turret (Dachreiter) on roof ridge (top 26.2 m)
  // UNSURE: exact height of Altes Rathaus Plauen Dachreiter turret not confirmed in public sources; kept at ~26.2 m proportional to the 64 m Rathausturm.
  b.box(0, 18.2, 0.5, 2.4, 3.0, 2.4, C.ROOF_SLATE, true);
  b.cylY(0, 21.2, 0.5, 1.15, 1.05, 1.8, 6, C.COPPER);
  b.cylY(0, 23.0, 0.5, 1.1, 0.1, 3.2, 6, C.COPPER_D);

  // Arched ground-floor entrance portal & double stone stair on +Z
  b.box(0, 0, 7.0, 4.2, 3.3, 0.85, C.STONE_L, true);
  b.faceQuad(0, 0.2, 7.44, 2.2, 2.6, '+z', C.WOOD_D);
  b.box(0, 0, 7.75, 5.2, 0.55, 1.1, C.STONE, true);

  // Roof dormers on +/-X slopes
  for (const s of [-1, 1]) {
    for (const dz of [-3.2, 2.2]) {
      b.box(s * 6.4, 12.6, dz, 1.8, 1.7, 1.6, C.SAND, true, C.ROOF_RED_D);
      b.faceQuad(s * 7.3, 12.9, dz, 0.95, 1.05, s > 0 ? '+x' : '-x', C.GLASS);
    }
  }

  // Mullioned window rows on front, back, and sides
  b.windowGrid(0, 4.1, 6.55, 16.0, 3.6, 6, 2, '+z', 1.25, 1.85);
  b.windowGrid(0, 4.1, -6.55, 16.0, 3.6, 6, 2, '-z', 1.25, 1.85);
  b.windowGrid(9.55, 4.1, 0, 10.5, 3.6, 4, 2, '+x', 1.2, 1.85);
  b.windowGrid(-9.55, 4.1, 0, 10.5, 3.6, 4, 2, '-x', 1.2, 1.85);
  b.windowGrid(0, 11.7, 7.0, 11.0, 2.2, 4, 1, '+z', 1.0, 1.45);
  for (const wx of [-6.8, -4.2, 4.2, 6.8]) b.faceQuad(wx, 1.0, 6.72, 1.25, 1.6, '+z', C.GLASS);
  return b.finish();
}

// ---------------------------------------------------------------------------
// 2. NEW TOWN HALL TOWER — Neues Rathaus Plauen (Rathausturm, 64 m tall, 400 tris)
// ---------------------------------------------------------------------------
function buildNewTownHallTower(b) {
  b.box(0, 0, 0, 11.2, 9.0, 11.2, C.STONE_D, true, C.STONE_L);
  b.box(0, 9.0, 0, 11.6, 0.50, 11.6, C.STONE_L, true);
  b.box(0, 0, 5.7, 4.6, 5.4, 0.70, C.STONE, true, C.STONE_L);
  b.faceQuad(0, 0.2, 6.06, 2.6, 4.0, '+z', C.WOOD_D);

  b.box(0, 9.5, 0, 9.4, 32.0, 9.4, C.SAND, true, C.STONE_L);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      b.box(sx * 4.65, 9.5, sz * 4.65, 1.25, 32.0, 1.25, C.SAND_D, true);
      // Corner stone pinnacles on observation gallery parapet
      b.box(sx * 4.7, 43.5, sz * 4.7, 0.95, 2.9, 0.95, C.STONE_L, true);
      b.cylY(sx * 4.7, 46.4, sz * 4.7, 0.52, 0.08, 1.3, 3, C.COPPER);
    }
  }
  b.box(0, 29.5, 0, 10.0, 0.65, 10.0, C.STONE_L, true);
  b.box(0, 41.2, 0, 10.4, 0.75, 10.4, C.STONE_L, true);

  for (const f of ['+z', '-z', '+x', '-x']) {
    const cx = f === '+x' ? 4.75 : (f === '-x' ? -4.75 : 0);
    const cz = f === '+z' ? 4.75 : (f === '-z' ? -4.75 : 0);
    b.faceQuad(cx, 32.2, cz, 4.0, 4.0, f, C.CLOCK_FACE);
    b.faceQuad(cx, 34.1, cz + (f === '+z' ? 0.03 : f === '-z' ? -0.03 : 0), 0.24, 1.55, f, C.STEEL_D);
  }

  for (const f of ['+z', '-z', '+x', '-x']) {
    const cx = f === '+x' ? 4.72 : (f === '-x' ? -4.72 : 0);
    const cz = f === '+z' ? 4.72 : (f === '-z' ? -4.72 : 0);
    b.windowGrid(cx, 12.0, cz, 5.6, 5.4, 3, 3, f, 0.95, 3.0);
  }

  b.box(0, 41.95, 0, 10.2, 1.55, 10.2, C.STONE, true, C.STONE_L);
  b.cylY(0, 43.5, 0, 3.95, 3.75, 5.9, 8, C.SAND_L, true, false, C.STONE_L);
  for (const f of ['+z', '-z', '+x', '-x']) {
    const cx = f === '+x' ? 3.70 : (f === '-x' ? -3.70 : 0);
    const cz = f === '+z' ? 3.70 : (f === '-z' ? -3.70 : 0);
    b.faceQuad(cx, 44.5, cz, 1.75, 3.7, f, C.STEEL_D);
  }

  // Copper dome, upper lantern, spire & finial reaching real height of 64.0 m
  b.cylY(0, 49.4, 0, 4.10, 2.65, 3.8, 8, C.COPPER, true, false);
  b.cylY(0, 53.2, 0, 1.95, 1.85, 3.2, 8, C.COPPER_D, true, false);
  b.cylY(0, 56.4, 0, 2.05, 0.14, 5.2, 8, C.COPPER, true, false);
  b.cylY(0, 61.6, 0, 0.12, 0.04, 2.4, 4, C.STEEL_D);
  return b.finish();
}

// ---------------------------------------------------------------------------
// 3. JOHANNISKIRCHE PLAUEN — Twin-Tower City Church (52 m twin towers, 500 tris)
// ---------------------------------------------------------------------------
function buildJohanniskirche(b) {
  b.box(0, 0, -2.0, 17.6, 2.6, 26.0, C.STONE_D, true);
  b.box(0, 2.6, -2.0, 17.2, 11.8, 25.6, C.SAND, true);
  b.gableRoof(0, 14.4, -2.0, 17.8, 8.2, 26.2, C.ROOF_RED, C.SAND_D, 'z');

  b.cylY(0, 0, -16.5, 6.2, 6.1, 13.6, 6, C.SAND_D, true, false, C.ROOF_RED_D);
  b.cylY(0, 13.6, -16.5, 6.4, 0.3, 6.2, 6, C.ROOF_RED, true, false);

  for (const s of [-1, 1]) {
    for (const bz of [-11.5, -5.5, 0.5, 6.5]) {
      b.box(s * 9.0, 0, bz, 0.95, 13.2, 1.05, C.STONE, true, C.STONE_L);
    }
    b.windowGrid(s * 8.62, 4.6, -2.5, 20.0, 4.0, 4, 1, s > 0 ? '+x' : '-x', 1.45, 7.6, C.GLASS_L);
  }

  // Twin west towers reaching real height of 52.0 m (base ~7.2 x 7.2 m; real base 8.3 x 8.8 m)
  for (const s of [-1, 1]) {
    const tx = s * 6.4, tz = 12.6;
    b.box(tx, 0, tz, 7.2, 3.2, 7.2, C.STONE_D, true);
    b.box(tx, 3.2, tz, 6.8, 27.0, 6.8, C.SAND_L, true, C.STONE_L);
    b.box(tx, 30.0, tz, 7.2, 0.55, 7.2, C.STONE_L, true);
    b.cylY(tx, 30.5, tz, 3.25, 3.05, 7.3, 8, C.SAND, true, false, C.STONE_L);
    b.cylY(tx, 37.8, tz, 3.30, 1.75, 3.8, 8, C.COPPER, true, false);
    b.cylY(tx, 41.6, tz, 1.50, 1.45, 2.8, 8, C.COPPER_D, true, false);
    b.cylY(tx, 44.4, tz, 1.60, 0.10, 7.6, 8, C.COPPER, true, false);
    b.faceQuad(tx, 14.5, tz + 3.42, 1.45, 5.4, '+z', C.GLASS);
    b.faceQuad(tx, 23.2, tz + 3.42, 2.4, 2.4, '+z', C.CLOCK_FACE);
    b.faceQuad(tx, 32.0, tz + 3.12, 1.35, 3.8, '+z', C.STEEL_D);
  }

  b.box(0, 0, 12.2, 6.8, 16.5, 5.2, C.SAND, true, C.ROOF_RED);
  b.box(0, 0, 14.9, 4.4, 5.6, 0.65, C.STONE_L, true);
  b.faceQuad(0, 0.2, 15.24, 2.4, 4.2, '+z', C.WOOD_D);
  b.faceQuad(0, 8.2, 14.82, 2.6, 3.8, '+z', C.GLASS_L);
  return b.finish();
}

// ---------------------------------------------------------------------------
// 4. UPPER STATION — Plauen Oberer Bahnhof (1973 DDR Functionalist building, 400 tris)
// ---------------------------------------------------------------------------
function buildUpperStation(b) {
  b.box(0, 0, 0, 36.0, 1.0, 14.0, C.CONC_D, true);
  b.box(0, 1.0, 0, 35.6, 8.6, 13.6, C.CONC, true, C.ROOF_TAR);
  b.box(0, 9.5, 0, 36.4, 0.9, 14.4, C.CONC_L, true, C.ROOF_TAR);
  b.box(-9.0, 10.4, -1.5, 7.5, 1.8, 5.2, C.CONC_D, true, C.STEEL);
  b.box(10.5, 10.4, -1.5, 5.5, 1.4, 4.4, C.CONC_D, true, C.STEEL);

  // Side 2-storey administrative wing on east (+X) side
  b.box(22.5, 0, -1.5, 10.0, 7.4, 11.0, C.CONC_D, true, C.ROOF_TAR);
  b.box(22.5, 7.2, -1.5, 10.4, 0.5, 11.4, C.CONC_L, true, C.ROOF_TAR);
  b.windowGrid(22.5, 1.4, 4.02, 8.6, 3.2, 4, 2, '+z', 1.6, 1.8, C.GLASS_L);
  b.windowGrid(22.5, 1.4, -7.02, 8.6, 3.2, 4, 2, '-z', 1.6, 1.8, C.GLASS_L);

  // Wide cantilevered flat entrance canopy on +Z supported by slender steel columns
  b.box(0, 4.2, 9.2, 34.0, 0.55, 5.4, C.CONC_L, true, C.ROOF_TAR);
  for (let cx = -15.0; cx <= 15.0; cx += 6.0) {
    b.cylY(cx, 0, 11.2, 0.16, 0.16, 4.2, 4, C.STEEL_D);
  }
  b.box(0, 0, 8.4, 22.0, 0.35, 3.2, C.STONE, true);

  // Rhythmic 1973 curtain-wall glazing & vertical concrete mullions on +Z and -Z
  b.faceQuad(0, 1.2, 6.82, 32.0, 7.8, '+z', C.GLASS);
  b.faceQuad(0, 1.2, -6.82, 32.0, 7.8, '-z', C.GLASS);
  for (let mx = -16.0; mx <= 16.0; mx += 3.2) {
    b.faceQuad(mx, 1.0, 6.88, 0.42, 8.5, '+z', C.CONC_L);
    b.faceQuad(mx, 1.0, -6.88, 0.42, 8.5, '-z', C.CONC_L);
  }
  b.box(0, 4.5, 6.92, 33.2, 0.9, 0.24, C.BALC_BLU, true);
  b.box(0, 4.5, -6.92, 33.2, 0.9, 0.24, C.BALC_BLU, true);

  // Rear platform canopy (-Z trackside)
  b.box(0, 4.2, -9.0, 36.0, 0.45, 4.8, C.STEEL_L, true, C.ROOF_TAR);
  for (let cx = -15.0; cx <= 15.0; cx += 7.5) b.cylY(cx, 0, -10.8, 0.16, 0.16, 4.2, 4, C.STEEL_D);

  // Plain blank station name board & round station clock on front canopy (no text/emblems)
  b.box(-4.0, 4.8, 11.8, 11.5, 1.15, 0.3, C.STEEL_D, true, C.STEEL);
  b.faceQuad(-4.0, 4.95, 11.96, 10.8, 0.85, '+z', C.CLOCK_FACE);
  b.box(10.0, 4.8, 11.75, 1.6, 1.6, 0.35, C.STEEL_D, true);
  b.faceQuad(10.0, 4.95, 11.94, 1.25, 1.25, '+z', C.CLOCK_FACE);
  b.windowGrid(-17.82, 1.6, 0, 10.0, 3.6, 3, 2, '-x', 2.4, 2.2, C.GLASS_L);
  return b.finish();
}

// ---------------------------------------------------------------------------
// 5. STONE ARCH BRIDGE — Friedensbrücke Plauen (Syratalbrücke: 90 m arch, 133 m long, 18 m high, 500 tris)
// ---------------------------------------------------------------------------
function buildStoneArchBridge(b) {
  const halfW = 8.8;       // real bridge width ~17.6 m (17–18 m)
  const deckY = 18.0;      // real height 18 m above Syratal
  const archSpan = 90.0;   // real main stone arch clear span: 90 m
  const archR = archSpan / 2;
  const archRise = 15.6;
  const totalLen = 133.0;  // real total length: 133 m
  const nSeg = 12;

  const archY = (z) => {
    const t = Math.max(-1, Math.min(1, z / archR));
    return 0.6 + archRise * Math.sqrt(Math.max(0, 1 - t * t * 0.92));
  };

  for (let i = 0; i < nSeg; i++) {
    const z0 = -archR + (archSpan * i) / nSeg;
    const z1 = -archR + (archSpan * (i + 1)) / nSeg;
    const y0 = archY(z0), y1 = archY(z1);
    const thick = 1.75;
    // Arch intrados (underside facing -y)
    b.quad([-halfW, y0, z0], [halfW, y0, z0], [halfW, y1, z1], [-halfW, y1, z1], C.STONE_D);
    // Voussoir arch ring facing strictly outward (+X and -X)
    b.quad([halfW + 0.08, y1, z1], [halfW + 0.08, y0, z0], [halfW + 0.08, y0 + thick, z0], [halfW + 0.08, y1 + thick, z1], (i % 2 === 0) ? C.STONE_L : C.STONE);
    b.quad([-halfW - 0.08, y0, z0], [-halfW - 0.08, y1, z1], [-halfW - 0.08, y1 + thick, z1], [-halfW - 0.08, y0 + thick, z0], (i % 2 === 0) ? C.STONE_L : C.STONE);
    // Spandrel wall above arch ring up to deckY, facing strictly outward (+X and -X)
    const ys0 = Math.min(deckY, y0 + thick), ys1 = Math.min(deckY, y1 + thick);
    if (deckY - ys0 > 0.1 || deckY - ys1 > 0.1) {
      b.quad([halfW, ys1, z1], [halfW, ys0, z0], [halfW, deckY, z0], [halfW, deckY, z1], C.SAND_D);
      b.quad([-halfW, ys0, z0], [-halfW, ys1, z1], [-halfW, deckY, z1], [-halfW, deckY, z0], C.SAND_D);
    }
  }

  for (const s of [-1, 1]) {
    // End stone abutments (21.5 m each: z = ±45.0 .. ±66.5 -> 133 m total length)
    b.box(0, 0, s * 55.75, 18.2, deckY, 21.5, C.STONE, true, C.ASPHALT);
    // Main springing pier buttresses at z = ±45.5
    b.box(halfW + 0.40, 0, s * 45.5, 1.35, deckY + 1.15, 4.2, C.STONE_L, true);
    b.box(-halfW - 0.40, 0, s * 45.5, 1.35, deckY + 1.15, 4.2, C.STONE_L, true);
    // Spandrel relieving arch recesses kept cleanly inside the spandrel above archY(z)
    for (const [rz, ry0, rh] of [[34.5, 13.4, 3.6], [40.5, 11.4, 5.6]]) {
      b.faceQuad(halfW + 0.05, ry0, s * rz, 3.2, rh, '+x', C.STONE_D);
      b.faceQuad(-halfW - 0.05, ry0, s * rz, 3.2, rh, '-x', C.STONE_D);
    }
  }

  b.box(0, deckY - 0.5, 0, 17.8, 0.55, archSpan, C.STONE_L, true, C.ASPHALT);
  for (const s of [-1, 1]) {
    b.box(s * 7.85, deckY, 0, 2.0, 0.25, totalLen, C.STONE_L, true);
    b.box(s * 8.75, deckY + 0.25, 0, 0.55, 1.05, totalLen, C.STONE, true, C.STONE_L);
    b.box(s * 1.4, deckY + 0.06, 0, 0.14, 0.06, totalLen, C.STEEL_L, true);
    b.box(s * 2.4, deckY + 0.06, 0, 0.14, 0.06, totalLen, C.STEEL_L, true);
    for (const lz of [-54, -18, 18, 54]) {
      b.cylY(s * 8.75, deckY + 1.3, lz, 0.12, 0.08, 4.6, 4, C.STEEL_D);
      b.box(s * 8.2, deckY + 5.75, lz, 1.1, 0.22, 0.32, C.CLOCK_FACE, true);
    }
  }
  return b.finish();
}

// ---------------------------------------------------------------------------
// 6. LACE FACTORY — Plauener Spitze Brick Textile Mill (350 tris)
// ---------------------------------------------------------------------------
function buildLaceFactory(b) {
  b.box(0, 0, 0, 26.4, 2.4, 13.4, C.STONE_D, true);
  b.box(0, 2.4, 0, 26.0, 12.8, 13.0, C.BRICK, true, C.ROOF_SLATE);
  b.box(0, 15.0, 0, 26.5, 0.45, 13.5, C.BRICK_D, true);
  b.gableRoof(0, 15.45, 0, 26.2, 3.6, 13.2, C.ROOF_SLATE, C.BRICK_D, 'x');
  b.box(0, 18.2, 0, 18.0, 1.4, 3.2, C.STEEL_D, true, C.ROOF_SLATE);
  b.faceQuad(0, 18.4, 1.62, 16.5, 0.95, '+z', C.GLASS_L);
  b.faceQuad(0, 18.4, -1.62, 16.5, 0.95, '-z', C.GLASS_L);

  for (const px of [-12.6, -4.2, 4.2, 12.6]) {
    b.box(px, 2.4, 6.55, 0.65, 12.6, 0.28, C.BRICK_D, true);
    b.box(px, 2.4, -6.55, 0.65, 12.6, 0.28, C.BRICK_D, true);
  }
  b.windowGrid(0, 3.1, 6.52, 24.0, 3.1, 6, 4, '+z', 2.45, 2.1, C.GLASS_L);
  b.windowGrid(0, 3.1, -6.52, 24.0, 3.1, 6, 4, '-z', 2.45, 2.1, C.GLASS_L);
  b.windowGrid(13.02, 3.1, 0, 10.5, 3.1, 3, 4, '+x', 2.2, 2.1, C.GLASS_L);
  b.windowGrid(-13.02, 3.1, 0, 10.5, 3.1, 3, 4, '-x', 2.2, 2.1, C.GLASS_L);

  b.box(-8.5, 0, 7.6, 6.5, 1.1, 2.0, C.CONC_D, true);
  b.box(-8.5, 3.5, 7.8, 7.2, 0.25, 2.4, C.STEEL, true);
  b.faceQuad(-8.5, 1.1, 6.72, 3.4, 2.3, '+z', C.STEEL_D);

  b.box(14.8, 0, -5.0, 3.2, 6.5, 3.2, C.BRICK_D, true);
  b.cylY(14.8, 6.5, -5.0, 1.35, 0.72, 21.5, 6, C.BRICK_L, true, false, C.STEEL_D);
  b.cylY(14.8, 27.6, -5.0, 0.85, 0.85, 0.65, 6, C.STEEL_D, true, false);
  return b.finish();
}

// ---------------------------------------------------------------------------
// 7. PANEL BLOCK 5 — DDR WBS-70 Five-Storey Plattenbau (200 tris)
// ---------------------------------------------------------------------------
function buildPanelBlock5(b) {
  b.box(0, 0, 0, 26.0, 1.2, 11.0, C.CONC_D, true);
  b.box(0, 1.2, 0, 25.8, 13.6, 10.8, C.CONC, true, C.ROOF_TAR);
  b.box(0, 14.8, 0, 26.1, 0.55, 11.1, C.CONC_L, true, C.ROOF_TAR);
  b.box(-6.0, 15.35, -1.2, 2.6, 0.9, 1.8, C.CONC_D, true);
  b.box(6.0, 15.35, -1.2, 2.6, 0.9, 1.8, C.CONC_D, true);

  // Horizontal prefab panel seam lines on +Z and -Z
  for (const sy of [4.0, 6.8, 9.6, 12.4]) {
    b.faceQuad(0, sy, 5.42, 25.8, 0.14, '+z', C.CONC_D);
    b.faceQuad(0, sy, -5.42, 25.8, 0.14, '-z', C.CONC_D);
  }

  // 4 wide double-bay window pairs per floor x 5 storeys (front & back)
  b.windowGrid(0, 1.8, 5.44, 23.0, 2.75, 4, 5, '+z', 3.4, 1.45, C.GLASS);
  b.windowGrid(0, 1.8, -5.44, 23.0, 2.75, 4, 5, '-z', 3.4, 1.45, C.GLASS);

  // Stacked prefabricated balcony columns on +Z facade with colored DDR panels
  for (const bx of [-7.8, 7.8]) {
    b.box(bx, 3.8, 6.0, 4.4, 11.0, 1.25, C.CONC_L, true, C.CONC_D);
    for (let fl = 0; fl < 4; fl++) {
      b.faceQuad(bx, 4.0 + fl * 2.75, 6.64, 4.1, 1.05, '+z', (fl % 2 === 0) ? C.BALC_BLU : C.BALC_OCH);
    }
  }
  b.faceQuad(0, 2.8, 5.46, 2.0, 11.6, '+z', C.GLASS_L);
  b.box(0, 2.4, 6.1, 3.2, 0.28, 1.6, C.CONC_L, true);
  b.faceQuad(0, 0.1, 5.52, 1.8, 2.2, '+z', C.STEEL_D);
  return b.finish();
}

// ---------------------------------------------------------------------------
// 8. PANEL BLOCK 11 — DDR Eleven-Storey Plattenbau High-Rise (260 tris)
// ---------------------------------------------------------------------------
function buildPanelBlock11(b) {
  b.box(0, 0, 0, 28.0, 2.2, 12.6, C.CONC_D, true);
  b.box(0, 2.2, 0, 27.8, 29.8, 12.4, C.CONC, true, C.ROOF_TAR);
  b.box(0, 32.0, 0, 28.2, 0.65, 12.8, C.CONC_L, true, C.ROOF_TAR);
  b.box(0, 32.65, -1.0, 8.2, 2.8, 5.4, C.CONC_D, true, C.ROOF_TAR);
  b.tube([-9.0, 32.6, 0], [-9.0, 37.5, 0], 0.08, 0.04, 3, C.STEEL);

  // Vertical facade panel pilasters (quads)
  for (const px of [-13.6, -4.6, 4.6, 13.6]) b.faceQuad(px, 2.2, 6.24, 0.55, 29.8, '+z', C.CONC_L);

  // 4 wide front window bays & 3 wide rear bays x 10 upper storeys
  b.windowGrid(0, 3.2, 6.22, 24.8, 2.85, 4, 10, '+z', 3.6, 1.4, C.GLASS);
  b.windowGrid(0, 3.2, -6.22, 24.8, 2.85, 3, 10, '-z', 5.4, 1.4, C.GLASS);

  // 3 stacked balcony columns with muted DDR loggia panels
  for (const bx of [-9.2, 0, 9.2]) {
    b.box(bx, 2.8, 6.85, 4.4, 28.6, 1.35, C.CONC_L, true, C.CONC_D);
    for (let fl = 0; fl < 3; fl++) {
      b.faceQuad(bx, 4.2 + fl * 9.2, 7.54, 4.1, 1.45, '+z', (bx === 0) ? C.BALC_OCH : C.BALC_BLU);
    }
  }
  b.box(0, 2.8, 7.4, 6.4, 0.35, 2.4, C.CONC_L, true);
  b.faceQuad(0, 0.1, 6.32, 4.8, 2.6, '+z', C.GLASS_L);
  return b.finish();
}

// ---------------------------------------------------------------------------
// 9. TENEMENT ROW — Around 1900, grey & worn, joins without a gap at x = ±8.0 (240 tris)
// ---------------------------------------------------------------------------
function buildTenementRow(b) {
  b.box(0, 0, 0, 16.0, 3.4, 11.4, C.PLASTER_SOOT, true);
  b.box(0, 3.4, 0, 16.0, 9.8, 11.4, C.PLASTER_GRY, true);
  // Worn stone plinth, stringcourses, and cornice strictly within x = ±8.0
  b.box(0, 0, 5.72, 16.0, 0.85, 0.18, C.STONE_D, true);
  b.box(0, 3.35, 5.72, 16.0, 0.24, 0.2, C.STONE_D, true);
  b.box(0, 9.5, 5.72, 16.0, 0.18, 0.16, C.STONE_D, true);
  b.box(0, 13.0, 5.72, 16.0, 0.32, 0.32, C.STONE_D, true);
  b.box(0, 13.0, -5.72, 16.0, 0.3, 0.28, C.STONE_D, true);
  b.faceQuad(-4.2, 4.2, 5.68, 3.4, 2.6, '+z', C.PLASTER_D);
  b.faceQuad(3.6, 8.6, 5.68, 3.8, 2.8, '+z', C.PLASTER_SOOT);

  b.gableRoof(0, 13.2, 0, 16.0, 4.6, 11.8, C.ROOF_RED_D, C.PLASTER_SOOT, 'x');
  b.box(-4.8, 16.2, -0.8, 1.1, 2.6, 1.1, C.BRICK_D, true);
  b.box(4.8, 16.2, 0.8, 1.1, 2.6, 1.1, C.BRICK_D, true);
  for (const dx of [-4.5, 0, 4.5]) {
    b.box(dx, 13.6, 4.0, 1.8, 1.8, 1.8, C.PLASTER_GRY, true, C.ROOF_SLATE);
    b.faceQuad(dx, 13.9, 4.92, 1.0, 1.15, '+z', C.GLASS);
  }

  b.windowGrid(0, 4.2, 5.74, 14.2, 3.1, 5, 3, '+z', 1.25, 1.95, C.GLASS);
  b.windowGrid(0, 4.2, -5.74, 14.2, 3.1, 5, 3, '-z', 1.25, 1.95, C.GLASS);
  b.faceQuad(0, 0, 5.74, 2.5, 2.9, '+z', C.WOOD_D);
  b.faceQuad(0, 0, -5.74, 2.2, 2.6, '-z', C.WOOD_D);
  for (const wx of [-5.8, -3.2, 3.2, 5.8]) {
    b.faceQuad(wx, 0.9, 5.74, 1.3, 1.8, '+z', C.GLASS);
    b.faceQuad(wx, 0.9, -5.74, 1.3, 1.8, '-z', C.GLASS);
  }
  return b.finish();
}

// ---------------------------------------------------------------------------
// 10. KONSUM SHOP — DDR Single-Storey Neighborhood Grocery Pavilion (160 tris)
// ---------------------------------------------------------------------------
function buildKonsumShop(b) {
  b.box(0, 0, 0, 16.0, 0.45, 10.2, C.CONC_D, true);
  b.box(0, 0.45, 0, 15.6, 3.55, 9.6, C.PLASTER, true, C.ROOF_TAR);
  b.box(0, 3.9, 0.7, 16.6, 0.85, 11.4, C.CONC_L, true, C.ROOF_TAR);
  b.box(0, 4.02, 6.42, 16.4, 0.58, 0.14, C.TRAM_RED, true);
  b.box(-3.2, 4.75, -1.5, 2.2, 0.8, 1.8, C.STEEL, true);

  b.faceQuad(-4.6, 0.9, 4.82, 5.2, 2.5, '+z', C.GLASS_L);
  b.faceQuad(4.6, 0.9, 4.82, 5.2, 2.5, '+z', C.GLASS_L);
  b.faceQuad(0, 0.45, 4.82, 2.6, 2.9, '+z', C.GLASS);
  for (const mx of [-7.4, -1.6, 1.6, 7.4]) b.box(mx, 0.45, 4.88, 0.24, 3.5, 0.24, C.STEEL_D, true);
  b.cylY(-7.6, 0, 6.0, 0.12, 0.12, 3.9, 5, C.STEEL_D);
  b.cylY(7.6, 0, 6.0, 0.12, 0.12, 3.9, 5, C.STEEL_D);
  b.faceQuad(7.82, 0.45, -1.5, 2.0, 2.5, '+x', C.STEEL_D);
  b.faceQuad(-7.82, 1.5, 0, 4.2, 1.6, '-x', C.GLASS);
  b.box(-5.2, 0, 5.6, 0.28, 0.7, 0.28, C.CONC_D, true);
  b.box(5.2, 0, 5.6, 0.28, 0.7, 0.28, C.CONC_D, true);
  return b.finish();
}

// ---------------------------------------------------------------------------
// 11. TRAM — 1960s Gotha T2-62 / Tatra East German Streetcar (400 tris)
// ---------------------------------------------------------------------------
function buildTram(b) {
  b.box(0, 0.36, 0, 1.85, 0.42, 8.6, C.STEEL_D, true);
  for (const wz of [-3.2, -1.6, 1.6, 3.2]) {
    b.cylX(-0.92, 0.34, wz, 0.34, 0.14, 6, C.STEEL);
    b.cylX(0.92, 0.34, wz, 0.34, 0.14, 6, C.STEEL);
  }
  b.box(0, 0.65, 0, 2.24, 0.55, 11.2, C.STEEL, true);
  b.box(0, 1.2, 0, 2.26, 0.32, 11.3, C.TRAM_RED, true);
  b.box(0, 1.52, 0, 2.26, 1.48, 11.3, C.TRAM_CREAM, true, C.CONC_L);
  b.box(0, 0.68, 5.78, 2.02, 2.28, 0.32, C.TRAM_CREAM, true, C.CONC_L);
  b.box(0, 0.68, -5.78, 2.02, 2.28, 0.32, C.TRAM_CREAM, true, C.CONC_L);
  b.box(0, 3.0, 0, 1.98, 0.28, 10.9, C.CONC, true, C.CONC_D);
  b.box(0, 3.28, -2.2, 1.15, 0.26, 2.8, C.STEEL, true);
  b.box(0, 3.28, 2.4, 1.15, 0.22, 1.8, C.STEEL, true);

  for (const s of [-1, 1]) {
    const f = s > 0 ? '+z' : '-z';
    b.faceQuad(0, 1.72, s * 5.95, 1.72, 0.92, f, C.GLASS_L);
    b.faceQuad(0, 2.7, s * 5.95, 1.05, 0.26, f, C.CLOCK_FACE);
    b.faceQuad(0, 1.15, s * 5.95, 0.34, 0.34, f, C.CLOCK_FACE);
    b.box(0, 0.68, s * 6.02, 1.9, 0.22, 0.22, C.STEEL_D, true);
  }

  for (const s of [-1, 1]) {
    const f = s > 0 ? '+x' : '-x';
    b.windowGrid(s * 1.14, 1.75, 0, 8.8, 1.2, 6, 1, f, 1.18, 0.92, C.GLASS);
    if (s > 0) {
      b.faceQuad(1.15, 0.85, 4.35, 1.15, 1.9, '+x', C.GLASS_L);
      b.faceQuad(1.15, 0.85, -4.35, 1.15, 1.9, '+x', C.GLASS_L);
    }
  }

  b.box(0, 3.28, 0.3, 1.2, 0.16, 1.2, C.STEEL_D, true);
  b.tube([-0.45, 3.4, 0.3], [-0.45, 4.3, -0.55], 0.04, 0.04, 3, C.STEEL_L);
  b.tube([0.45, 3.4, 0.3], [0.45, 4.3, -0.55], 0.04, 0.04, 3, C.STEEL_L);
  b.tube([-0.45, 4.3, -0.55], [-0.45, 5.05, 0.3], 0.04, 0.04, 3, C.STEEL_L);
  b.tube([0.45, 4.3, -0.55], [0.45, 5.05, 0.3], 0.04, 0.04, 3, C.STEEL_L);
  b.tube([-0.9, 5.05, 0.3], [0.9, 5.05, 0.3], 0.05, 0.05, 3, C.STEEL_D);
  return b.finish();
}

// ---------------------------------------------------------------------------
// 12. TRAM STOP — DDR Shelter, Bench & Blank Stop Sign (80 tris)
// ---------------------------------------------------------------------------
function buildTramStop(b) {
  b.box(0, 0, 0, 5.2, 0.18, 2.1, C.CONC, true);
  b.box(-0.4, 2.45, -0.05, 4.0, 0.16, 1.85, C.STEEL, true, C.CONC_D);
  // Glass back panel (double-sided quad -> 4 tris) + 2 steel corner posts
  b.quad([-2.25, 0.18, -0.82], [1.45, 0.18, -0.82], [1.45, 2.45, -0.82], [-2.25, 2.45, -0.82], C.GLASS_L);
  b.quad([1.45, 0.18, -0.82], [-2.25, 0.18, -0.82], [-2.25, 2.45, -0.82], [1.45, 2.45, -0.82], C.GLASS_L);
  b.box(-2.25, 0.18, -0.82, 0.12, 2.28, 0.14, C.STEEL_D, true);
  b.box(1.45, 0.18, -0.82, 0.12, 2.28, 0.14, C.STEEL_D, true);
  // Wooden bench inside shelter with steel support gussets
  b.box(-0.4, 0.45, -0.38, 2.6, 0.16, 0.48, C.WOOD, true);
  b.quad([-1.4, 0.18, -0.4], [-1.3, 0.18, -0.4], [-1.3, 0.45, -0.4], [-1.4, 0.45, -0.4], C.STEEL_D);
  b.quad([0.5, 0.18, -0.4], [0.6, 0.18, -0.4], [0.6, 0.45, -0.4], [0.5, 0.45, -0.4], C.STEEL_D);
  // Stop pole with blank yellow tram-stop sign (no lettering)
  b.cylY(2.25, 0.18, 0.45, 0.06, 0.06, 2.9, 4, C.STEEL_D);
  b.box(2.25, 2.75, 0.45, 0.56, 0.56, 0.1, C.TRAM_YEL, true);
  return b.finish();
}

// ---------------------------------------------------------------------------
// 13. BARRICADE — Overturned Cars, Paving Stones & Furniture (260 tris)
// ---------------------------------------------------------------------------
function buildBarricade(b) {
  // Overturned boxy East German car #1 (sky-blue, flipped on its side, kept above y = 0)
  b.rotBox(-2.2, 1.15, 0.2, 1.55, 1.05, 3.55, 0.08, 0.32, 1.38, C.CAR_BLU, C.STEEL_D);
  b.rotBox(-2.65, 1.3, 0.1, 1.35, 0.62, 1.9, 0.08, 0.32, 1.38, C.GLASS, C.CAR_BLU);
  b.cylX(-1.55, 0.85, 1.25, 0.3, 0.2, 5, C.STEEL_D);
  b.cylX(-1.55, 0.9, -0.95, 0.3, 0.2, 5, C.STEEL_D);

  // Overturned car #2 (beige-grey, tilted upside-down, kept above y = 0)
  b.rotBox(2.3, 1.05, -0.15, 1.65, 0.95, 3.9, -0.08, -0.42, 2.78, C.CAR_BEIGE, C.STEEL_D);
  b.rotBox(2.2, 0.65, -0.1, 1.4, 0.55, 2.0, -0.08, -0.42, 2.78, C.GLASS, C.CAR_BEIGE);
  b.cylX(1.85, 1.62, 0.85, 0.3, 0.2, 5, C.STEEL_D);
  b.cylX(2.95, 1.65, -0.95, 0.3, 0.2, 5, C.STEEL_D);

  const stones = [
    [-4.3, 0, 0.5, 1.5, 0.65, 1.4, C.STONE],
    [-3.6, 0, -0.8, 1.4, 0.55, 1.3, C.STONE_D],
    [0.0,  0, 0.7, 2.4, 0.85, 1.7, C.STONE],
    [0.2,  0.65, 0.2, 1.7, 0.6, 1.2, C.STONE_L],
    [4.4,  0, 0.3, 1.6, 0.7, 1.4, C.STONE_D],
    [-0.9, 0, -1.1, 1.8, 0.6, 1.3, C.STONE_L],
  ];
  for (const [x, y, z, sx, sy, sz, hex] of stones) b.box(x, y, z, sx, sy, sz, hex, true);

  b.rotBox(0.1, 1.45, -0.3, 1.85, 0.72, 1.1, 0.22, 0.4, -0.35, C.WOOD, C.WOOD_D);
  b.rotBox(-0.8, 1.65, 0.65, 1.5, 0.14, 1.0, -0.35, 0.55, 0.45, C.WOOD_L);
  b.rotBox(3.8, 0.9, 0.6, 1.1, 0.95, 0.95, 0.15, -0.3, 0.25, C.WOOD_D);
  b.rotBox(-3.9, 0.9, 0.3, 0.95, 0.85, 0.95, -0.1, 0.4, -0.2, C.WOOD);
  b.tube([-3.2, 0.15, 1.5], [1.6, 2.1, -0.4], 0.08, 0.08, 4, C.STEEL_L);
  b.tube([3.5, 0.15, 1.4], [-0.8, 2.2, -0.5], 0.08, 0.08, 4, C.STEEL);
  return b.finish();
}

// ---------------------------------------------------------------------------
// 14. BANNER POLE — Plain Red Cloth Banner on Steel Pole (no slogans/emblems, 40 tris)
// ---------------------------------------------------------------------------
function buildBannerPole(b) {
  b.box(0, 0, 0, 0.65, 0.45, 0.65, C.CONC_D, true, C.CONC_L);
  b.cylY(0, 0.45, 0, 0.075, 0.045, 8.2, 4, C.STEEL_L, true, false);
  b.box(0, 7.9, 0.65, 0.08, 0.08, 1.35, C.STEEL_D, true);
  // Plain muted red hanging cloth banner (paired outward quads -> 4 tris)
  b.quad([0, 4.2, 0.15], [0, 4.2, 1.28], [0, 7.88, 1.28], [0, 7.88, 0.15], C.BANNER_RED);
  b.quad([0, 4.2, 1.28], [0, 4.2, 0.15], [0, 7.88, 0.15], [0, 7.88, 1.28], C.BANNER_RED);
  return b.finish();
}

const BUILDERS = {
  old_town_hall: buildOldTownHall,
  new_town_hall_tower: buildNewTownHallTower,
  johanniskirche: buildJohanniskirche,
  upper_station: buildUpperStation,
  stone_arch_bridge: buildStoneArchBridge,
  lace_factory: buildLaceFactory,
  panel_block_5: buildPanelBlock5,
  panel_block_11: buildPanelBlock11,
  tenement_row: buildTenementRow,
  konsum_shop: buildKonsumShop,
  tram: buildTram,
  tram_stop: buildTramStop,
  barricade: buildBarricade,
  banner_pole: buildBannerPole,
};

export function buildPlauenGeo(THREE, name) {
  const fn = BUILDERS[name];
  if (!fn) throw new Error(`Unknown plauen piece: ${name}`);
  return fn(makeBuilder(THREE));
}
