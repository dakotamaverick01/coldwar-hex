/* Arctic Norway Airfield, Parked Aircraft, and Army Camp (Autumn Forge, November 1985).
   Preview in neon/airfield.html.
   Exports: AIRFIELD_LIMITS, AIRFIELD_NAMES, buildAirfieldGeo(THREE, name)
   One BufferGeometry per name with position, normal, color (no uv), facing +z.
   Metres, y up, ground at y = 0, outward-wound faces, muted greyed 1985 Troms palette.
   Snow is NOT modelled here; neon/winter.js paints snow at runtime.
   No unit names, numbers, or emblems on aircraft or buildings. */

export const AIRFIELD_LIMITS = {
  // Part 1: Airfield buildings and structures
  hangar_large: 400,
  terminal_small: 400,
  fire_station_field: 260,
  ops_bunker: 200,
  revetment: 160,
  radar_mobile: 350,
  windsock: 40,
  runway_crater: 160,
};

export const AIRFIELD_NAMES = Object.keys(AIRFIELD_LIMITS);

// Muted, greyed November 1985 northern Norway airfield & military palette
const C = {
  CONC: 0x848782,
  CONC_L: 0x9b9e98,
  CONC_D: 0x626561,
  CONC_WET: 0x4d504c,
  ASPHALT: 0x3b3e40,
  SCORCH: 0x262523,
  RUBBLE: 0x57554e,
  EARTH: 0x5c5546,
  EARTH_D: 0x454035,
  EARTH_L: 0x6f6857,
  GRASS_AUT: 0x5a5e48,
  STEEL: 0x4e5459,
  STEEL_L: 0x767d82,
  STEEL_D: 0x31363a,
  CLAD_GRY: 0x6d7478,
  CLAD_L: 0x878e91,
  CLAD_D: 0x535a5e,
  WALL_CRM: 0xb0ada2,
  WALL_GRY: 0x949792,
  WALL_BLU: 0x66747d,
  ROOF_TAR: 0x383c3f,
  ROOF_TIN: 0x525a60,
  ROOF_TIN_D: 0x3f464b,
  GLASS: 0x23313b,
  GLASS_L: 0x374b58,
  DOOR_GRY: 0x4a5054,
  DOOR_RED: 0x7b3b32,
  DOOR_RED_D: 0x5e2c25,
  BLAST_DOOR: 0x474f46,
  ARMY_OD: 0x4b543f,
  ARMY_OD_D: 0x373f2e,
  ARMY_OD_L: 0x5f6850,
  RUBBER: 0x242627,
  ORANGE_MUTE: 0xa64e2e,
  WHITE_MUTE: 0xc2c0b6,
  YELLOW_MUTE: 0xa89042,
  WOOD: 0x6b5642,
  WOOD_D: 0x4c3d2e,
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
      xf(-hx, -hy,  hz), xf( hx, -hy,  hz), xf( hx,  hy,  hz), xf(-hx,  hy,  hz),
      xf(-hx, -hy, -hz), xf( hx, -hy, -hz), xf( hx,  hy, -hz), xf(-hx,  hy, -hz),
    ];
    quad(p[0], p[1], p[2], p[3], hex);
    quad(p[5], p[4], p[7], p[6], hex);
    quad(p[1], p[5], p[6], p[2], hex);
    quad(p[4], p[0], p[3], p[7], hex);
    quad(p[3], p[2], p[6], p[7], topHex ?? hex);
    quad(p[4], p[5], p[1], p[0], hex);
  }

  // Tapered prism / frustum standing on y0..y0+h with bottom (bx, bz) and top (tx, tz)
  function frustumBox(cx, y0, cz, bx, bz, tx, tz, h, hex, skipBottom = true, topHex = null) {
    const y1 = y0 + h;
    const b0 = [cx - bx / 2, y0, cz + bz / 2], b1 = [cx + bx / 2, y0, cz + bz / 2];
    const b2 = [cx + bx / 2, y0, cz - bz / 2], b3 = [cx - bx / 2, y0, cz - bz / 2];
    const t0 = [cx - tx / 2, y1, cz + tz / 2], t1 = [cx + tx / 2, y1, cz + tz / 2];
    const t2 = [cx + tx / 2, y1, cz - tz / 2], t3 = [cx - tx / 2, y1, cz - tz / 2];
    quad(b0, b1, t1, t0, hex);
    quad(b2, b3, t3, t2, hex);
    quad(b1, b2, t2, t1, hex);
    quad(b3, b0, t0, t3, hex);
    quad(t0, t1, t2, t3, topHex ?? hex);
    if (!skipBottom) quad(b3, b2, b1, b0, hex);
  }

  function cylY(cx, y0, cz, rBot, rTop, h, segs, hex, skipBottom = true, skipTop = false, topHex = null) {
    const y1 = y0 + h;
    for (let i = 0; i < segs; i++) {
      const a0 = (i / segs) * Math.PI * 2, a1 = ((i + 1) / segs) * Math.PI * 2;
      const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
      const b0 = [cx + c0 * rBot, y0, cz - s0 * rBot];
      const b1 = [cx + c1 * rBot, y0, cz - s1 * rBot];
      const t1 = [cx + c1 * rTop, y1, cz - s1 * rTop];
      const t0 = [cx + c0 * rTop, y1, cz - s0 * rTop];
      if (rTop > 1e-4 && rBot > 1e-4) quad(b0, b1, t1, t0, hex);
      else if (rBot > 1e-4) tri(b0, b1, [cx, y1, cz], hex);
      else tri([cx, y0, cz], t1, t0, hex);
      if (!skipTop && rTop > 1e-4) tri([cx, y1, cz], t0, t1, topHex ?? hex);
      if (!skipBottom && rBot > 1e-4) tri([cx, y0, cz], b1, b0, hex);
    }
  }

  function cylX(cx, cy, cz, r0, r1, len, segs, hex, cap0 = true, cap1 = true) {
    const x0 = cx - len / 2, x1 = cx + len / 2;
    for (let i = 0; i < segs; i++) {
      const a0 = (i / segs) * Math.PI * 2, a1 = ((i + 1) / segs) * Math.PI * 2;
      const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
      const p00 = [x0, cy + c0 * r0, cz + s0 * r0];
      const p01 = [x0, cy + c1 * r0, cz + s1 * r0];
      const p11 = [x1, cy + c1 * r1, cz + s1 * r1];
      const p10 = [x1, cy + c0 * r1, cz + s0 * r1];
      quad(p00, p10, p11, p01, hex);
      if (cap0 && r0 > 1e-4) tri([x0, cy, cz], p00, p01, hex);
      if (cap1 && r1 > 1e-4) tri([x1, cy, cz], p11, p10, hex);
    }
  }

  function cylZ(cx, cy, cz, r0, r1, len, segs, hex, cap0 = true, cap1 = true) {
    const z0 = cz - len / 2, z1 = cz + len / 2;
    for (let i = 0; i < segs; i++) {
      const a0 = (i / segs) * Math.PI * 2, a1 = ((i + 1) / segs) * Math.PI * 2;
      const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
      const p00 = [cx + c0 * r0, cy + s0 * r0, z0];
      const p01 = [cx + c1 * r0, cy + s1 * r0, z0];
      const p11 = [cx + c1 * r1, cy + s1 * r1, z1];
      const p10 = [cx + c0 * r1, cy + s0 * r1, z1];
      quad(p00, p01, p11, p10, hex);
      if (cap0 && r0 > 1e-4) tri([cx, cy, z0], p01, p00, hex);
      if (cap1 && r1 > 1e-4) tri([cx, cy, z1], p10, p11, hex);
    }
  }

  // Tube between two 3D points (outward-wound)
  function tube(a, b, rA, rB, segs, hex, capA = false, capB = false) {
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
    const len = Math.hypot(dx, dy, dz);
    if (len < 1e-6) return;
    const ax = dx / len, ay = dy / len, az = dz / len;
    const ux = Math.abs(ay) < 0.9 ? 0 : 1, uy = Math.abs(ay) < 0.9 ? 1 : 0, uz = 0;
    let rx = ay * uz - az * uy, ry = az * ux - ax * uz, rz = ax * uy - ay * ux;
    const rl = Math.hypot(rx, ry, rz); rx /= rl; ry /= rl; rz /= rl;
    const tx = ay * rz - az * ry, ty = az * rx - ax * rz, tz = ax * ry - ay * rx;
    for (let i = 0; i < segs; i++) {
      const th0 = (i / segs) * Math.PI * 2, th1 = ((i + 1) / segs) * Math.PI * 2;
      const c0 = Math.cos(th0), s0 = Math.sin(th0), c1 = Math.cos(th1), s1 = Math.sin(th1);
      const pA0 = [a[0] + (rx * c0 + tx * s0) * rA, a[1] + (ry * c0 + ty * s0) * rA, a[2] + (rz * c0 + tz * s0) * rA];
      const pA1 = [a[0] + (rx * c1 + tx * s1) * rA, a[1] + (ry * c1 + ty * s1) * rA, a[2] + (rz * c1 + tz * s1) * rA];
      const pB1 = [b[0] + (rx * c1 + tx * s1) * rB, b[1] + (ry * c1 + ty * s1) * rB, b[2] + (rz * c1 + tz * s1) * rB];
      const pB0 = [b[0] + (rx * c0 + tx * s0) * rB, b[1] + (ry * c0 + ty * s0) * rB, b[2] + (rz * c0 + tz * s0) * rB];
      quad(pA0, pA1, pB1, pB0, hex);
      if (capA && rA > 1e-4) tri(a, pA1, pA0, hex);
      if (capB && rB > 1e-4) tri(b, pB0, pB1, hex);
    }
  }

  function faceQuad(cx, y0, cz, w, h, face, hex, eps = 0.025) {
    const hw = w / 2, y1 = y0 + h;
    if (face === '+z') quad([cx - hw, y0, cz + eps], [cx + hw, y0, cz + eps], [cx + hw, y1, cz + eps], [cx - hw, y1, cz + eps], hex);
    else if (face === '-z') quad([cx + hw, y0, cz - eps], [cx - hw, y0, cz - eps], [cx - hw, y1, cz - eps], [cx + hw, y1, cz - eps], hex);
    else if (face === '+x') quad([cx + eps, y0, cz + hw], [cx + eps, y0, cz - hw], [cx + eps, y1, cz - hw], [cx + eps, y1, cz + hw], hex);
    else if (face === '-x') quad([cx - eps, y0, cz - hw], [cx - eps, y0, cz + hw], [cx - eps, y1, cz + hw], [cx - eps, y1, cz - hw], hex);
  }

  function windowGrid(cx, y0, cz, span, rowH, cols, rows, face, winW, winH, hex = C.GLASS) {
    for (let r = 0; r < rows; r++) {
      const y = y0 + r * rowH;
      for (let c = 0; c < cols; c++) {
        const off = cols === 1 ? 0 : -span / 2 + (span * c) / (cols - 1);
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

  return { tri, quad, box, rotBox, frustumBox, cylY, cylX, cylZ, tube, faceQuad, windowGrid, finish };
}

// ---------------------------------------------------------------------------
// PART 1: AIRFIELD BUILDINGS AND STRUCTURES
// ---------------------------------------------------------------------------

// 1. HANGAR_LARGE — Cold War Norwegian military aircraft hangar (e.g. Bardufoss/Bodø 1985, <= 400 tris)
//    UNSURE: exact span varies by hangar (30–45 m); modelled at 38 m x 28 m x 13.4 m high.
function buildHangarLarge(b) {
  const hw = 19.0, hd = 14.0, wallH = 9.4;
  // Concrete foundation plinth + main corrugated-steel hangar walls
  b.box(0, 0, 0, hw * 2 + 0.6, 0.9, hd * 2 + 0.6, C.CONC_D, true);
  b.box(0, 0.9, 0, hw * 2, wallH - 0.9, hd * 2, C.CLAD_GRY, true);

  // Shallow arched barrel roof (6 segments across X) with overhanging fascia
  const nSeg = 6, roofRise = 3.8, overhangX = 0.6, overhangZ = 0.7;
  const rx = hw + overhangX;
  const archY = (x) => wallH + roofRise * Math.cos((x / rx) * (Math.PI * 0.46));
  const zF = hd + overhangZ, zB = -hd - overhangZ;
  for (let i = 0; i < nSeg; i++) {
    const x0 = -rx + (2 * rx * i) / nSeg;
    const x1 = -rx + (2 * rx * (i + 1)) / nSeg;
    const y0 = archY(x0), y1 = archY(x1);
    // Roof top surface
    b.quad([x0, y0, zF], [x1, y1, zF], [x1, y1, zB], [x0, y0, zB], i % 2 === 0 ? C.ROOF_TIN : C.ROOF_TIN_D);
    // Front (+Z) and back (-Z) arched gable infill
    b.quad([x0, wallH, hd], [x1, wallH, hd], [x1, y1, hd], [x0, y0, hd], C.CLAD_L);
    b.quad([x1, wallH, -hd], [x0, wallH, -hd], [x0, y0, -hd], [x1, y1, -hd], C.CLAD_L);
    // Front & back roof fascia rim
    b.quad([x0, y0 - 0.35, zF], [x1, y1 - 0.35, zF], [x1, y1, zF], [x0, y0, zF], C.STEEL_D);
    b.quad([x1, y1 - 0.35, zB], [x0, y0 - 0.35, zB], [x0, y0, zB], [x1, y1, zB], C.STEEL_D);
  }

  // Massive multi-leaf sliding hangar doors on +Z front (recessed with heavy overhead track beam)
  b.box(0, 8.2, hd + 0.45, 31.6, 0.95, 0.9, C.STEEL_D, true);
  // Pocket boxes left and right of door track
  b.box(-17.4, 0, hd + 0.35, 3.4, 8.9, 0.85, C.CONC, true);
  b.box( 17.4, 0, hd + 0.35, 3.4, 8.9, 0.85, C.CONC, true);
  // 6 sliding door leaves with subtle staggered depth & vertical ribs
  for (let i = 0; i < 6; i++) {
    const lx = -12.5 + i * 5.0;
    const dz = (i === 0 || i === 5) ? 0.14 : (i === 1 || i === 4 ? 0.24 : 0.34);
    b.faceQuad(lx, 0.1, hd + dz, 4.75, 8.05, '+z', i % 2 === 0 ? C.DOOR_GRY : C.CLAD_D, 0.01);
    // Upper glazing strip in each door leaf
    b.faceQuad(lx, 5.4, hd + dz + 0.03, 3.8, 1.35, '+z', C.GLASS, 0.01);
  }

  // Side workshop & crew annex along -X wall (1-storey flat-roofed concrete/clad wing)
  b.box(-hw - 2.6, 0, -1.0, 5.2, 4.4, 22.0, C.CONC, true, C.ROOF_TAR);
  b.box(-hw - 2.6, 4.35, -1.0, 5.5, 0.28, 22.4, C.STEEL_D, true, C.ROOF_TAR);
  b.windowGrid(-hw - 5.2, 1.7, -1.0, 17.0, 2.0, 6, 1, '-x', 2.0, 1.45, C.GLASS);
  b.faceQuad(-hw - 2.6, 0.15, 10.0, 1.4, 2.3, '+z', C.STEEL_D);

  // Structural steel wall pilasters along +X wall & back (-Z)
  for (let bz = -10.5; bz <= 10.5; bz += 7.0) {
    b.box(hw + 0.22, 0.9, bz, 0.45, wallH - 0.9, 0.65, C.STEEL, true);
  }
  for (let bx = -14.0; bx <= 14.0; bx += 7.0) {
    b.box(bx, 0.9, -hd - 0.22, 0.65, wallH - 0.9, 0.45, C.STEEL, true);
  }

  // High clerestory window bands on +X, -X (above annex) and -Z back
  b.windowGrid(hw, 6.2, 0, 21.0, 1.8, 6, 1, '+x', 2.6, 1.65, C.GLASS_L);
  b.windowGrid(-hw, 6.2, 0, 21.0, 1.8, 6, 1, '-x', 2.6, 1.65, C.GLASS_L);
  b.windowGrid(0, 6.2, -hd, 26.0, 1.8, 6, 1, '-z', 3.0, 1.65, C.GLASS_L);
  // Rear service vehicle door on -Z
  b.box(0, 0, -hd - 0.18, 4.2, 4.0, 0.36, C.STEEL_D, true);
  b.faceQuad(0, 0.1, -hd - 0.36, 3.6, 3.6, '-z', C.DOOR_GRY);

  // Roof ridge exhaust vents (3 boxy cowls along Z) + front apron floodlight hoods
  for (const vz of [-8.0, 0.0, 8.0]) {
    b.box(0, wallH + roofRise - 0.1, vz, 1.6, 0.85, 1.6, C.STEEL_D, true, C.STEEL_L);
  }
  for (const fx of [-10.0, 0.0, 10.0]) {
    b.box(fx, 9.2, hd + 0.72, 1.1, 0.42, 0.55, C.STEEL_D, true, C.STEEL_L);
  }
  // Apron door floor rail + workshop annex side door & roof vent
  b.box(0, 0, hd + 0.42, 33.0, 0.08, 0.35, C.STEEL_D, true);
  b.box(-hw - 2.6, 4.6, -4.5, 1.4, 0.65, 1.4, C.STEEL, true, C.STEEL_L);
  b.box(-hw - 2.6, 4.6,  3.5, 1.4, 0.65, 1.4, C.STEEL, true, C.STEEL_L);
  return b.finish();
}

// 2. TERMINAL_SMALL — Plain 1970s regional Norwegian airport terminal (e.g. Bardufoss/Alta 1975, <= 400 tris)
//    UNSURE: typical regional 1970s terminal dimensions ~28 m x 13 m x 7.4 m high.
function buildTerminalSmall(b) {
  // Ground plinth + main 2-storey functionalist concrete/clad block
  b.box(0, 0, 0, 28.4, 0.55, 13.4, C.CONC_D, true);
  b.box(0, 0.55, 0, 28.0, 3.45, 13.0, C.CONC, true);
  b.box(0, 4.0, 0, 28.2, 3.2, 13.2, C.WALL_CRM, true, C.ROOF_TAR);
  // Roof parapet fascia band
  b.box(0, 7.05, 0, 28.6, 0.55, 13.6, C.STEEL_D, true, C.ROOF_TAR);

  // Airside (+Z) cantilevered concrete apron canopy + slender steel columns
  b.box(0, 3.75, 8.4, 24.0, 0.42, 4.0, C.CONC_L, true, C.ROOF_TAR);
  for (let cx = -10.5; cx <= 10.5; cx += 5.25) {
    b.box(cx, 0, 9.8, 0.24, 3.75, 0.24, C.STEEL_D, true);
  }
  // Airside departure steps & low concrete apron kerb
  b.box(0, 0, 7.6, 10.0, 0.26, 2.2, C.CONC_L, true);
  b.box(0, 0.26, 7.1, 10.0, 0.28, 1.2, C.CONC, true);

  // Landside (-Z) passenger drop-off canopy + entrance vestibule
  b.box(-1.5, 3.65, -8.1, 14.0, 0.38, 3.2, C.CONC_L, true, C.ROOF_TAR);
  for (const cx of [-7.5, -1.5, 4.5]) {
    b.box(cx, 0, -9.2, 0.24, 3.65, 0.24, C.STEEL_D, true);
  }
  b.box(-1.5, 0, -7.1, 6.2, 3.4, 1.4, C.CONC_D, true);
  b.faceQuad(-1.5, 0.2, -7.8, 4.2, 2.6, '-z', C.GLASS_L);
  b.box(-1.5, 0, -8.5, 6.8, 0.24, 1.6, C.CONC_L, true);

  // Single-storey baggage / cargo wing on +X side + loading dock awning
  b.box(17.5, 0, -0.5, 7.0, 3.8, 10.2, C.WALL_GRY, true, C.ROOF_TAR);
  b.box(17.5, 3.7, -0.5, 7.3, 0.35, 10.5, C.STEEL_D, true, C.ROOF_TAR);
  b.box(17.5, 3.1, 5.4, 5.2, 0.22, 1.8, C.STEEL, true, C.ROOF_TAR);
  b.faceQuad(17.5, 0.2, 4.6, 3.4, 2.8, '+z', C.DOOR_GRY);
  b.faceQuad(17.5, 0.2, -5.6, 3.4, 2.8, '-z', C.DOOR_GRY);
  b.faceQuad(21.0, 1.4, -0.5, 5.0, 1.4, '+x', C.GLASS);

  // Rooftop 1970s HVAC penthouse + ventilation louver boxes + glazed dispatch/operations cab
  b.box(-6.5, 7.6, -1.2, 7.8, 1.7, 5.2, C.CONC_D, true, C.ROOF_TAR);
  b.box(-9.2, 9.3, -1.2, 1.6, 0.65, 1.6, C.STEEL, true, C.STEEL_L);
  b.box(-4.2, 9.3, -1.2, 1.6, 0.65, 1.6, C.STEEL, true, C.STEEL_L);
  b.box(4.8, 7.6, 2.2, 5.4, 2.5, 4.6, C.STEEL_D, true, C.ROOF_TAR);
  b.box(4.8, 10.0, 2.2, 6.0, 0.32, 5.2, C.CONC_L, true, C.ROOF_TAR);
  b.faceQuad(4.8, 8.2, 4.5, 4.6, 1.45, '+z', C.GLASS_L);
  b.faceQuad(4.8, 8.2, -0.1, 4.6, 1.45, '-z', C.GLASS_L);
  b.faceQuad(7.5, 8.2, 2.2, 3.8, 1.45, '+x', C.GLASS_L);
  b.faceQuad(2.1, 8.2, 2.2, 3.8, 1.45, '-x', C.GLASS_L);
  // Roof VHF antenna mast + crossbar
  b.cylY(6.4, 10.3, 1.4, 0.08, 0.05, 3.4, 4, C.STEEL_L);
  b.box(6.4, 12.8, 1.4, 1.5, 0.08, 0.08, C.STEEL_L, true);

  // Airside (+Z) continuous departure lounge windows + upper strip windows + vertical mullions
  b.faceQuad(0, 0.9, 6.5, 24.4, 2.6, '+z', C.GLASS);
  b.faceQuad(0, 4.6, 6.6, 25.2, 1.85, '+z', C.GLASS_L);
  for (let mx = -12.0; mx <= 12.0; mx += 4.0) {
    b.faceQuad(mx, 0.8, 6.54, 0.32, 6.0, '+z', C.CONC_L);
  }
  // Landside (-Z) upper strip windows + ground floor windows
  b.windowGrid(0, 4.65, -6.6, 22.0, 1.8, 7, 1, '-z', 2.4, 1.65, C.GLASS);
  b.windowGrid(-9.2, 1.1, -6.5, 7.0, 2.0, 3, 1, '-z', 1.8, 1.9, C.GLASS);
  b.windowGrid(8.2, 1.1, -6.5, 8.0, 2.0, 3, 1, '-z', 2.0, 1.9, C.GLASS);
  // West (-X) end windows + external concrete stair box
  b.windowGrid(-14.0, 1.2, 0, 8.0, 3.4, 3, 2, '-x', 2.0, 1.6, C.GLASS);
  b.box(-14.9, 0, -4.2, 1.8, 4.2, 3.2, C.CONC_D, true, C.ROOF_TAR);

  // Plain blank terminal fascia board on airside canopy (no text/logos) + apron bollards
  b.box(0, 4.2, 10.3, 9.6, 0.85, 0.22, C.WALL_BLU, true);
  for (const bx of [-10.5, 10.5]) {
    b.box(bx, 0, 10.8, 0.22, 0.85, 0.22, C.YELLOW_MUTE, true);
  }
  return b.finish();
}

// 3. FIRE_STATION_FIELD — 3-bay airfield crash & fire station with hose tower (<= 260 tris)
function buildFireStationField(b) {
  // Main 3-bay vehicle hall (19.2 m wide x 12.6 m deep x 5.8 m high)
  b.box(0, 0, 0, 19.6, 0.45, 13.0, C.CONC_D, true);
  b.box(0, 0.45, 0, 19.2, 5.2, 12.6, C.WALL_GRY, true, C.ROOF_TAR);
  b.box(0, 5.55, 0, 19.8, 0.55, 13.2, C.STEEL_D, true, C.ROOF_TAR);

  // Concrete apron ramp & front overhead rain canopy over bay doors (+Z)
  b.box(0, 0, 7.5, 18.8, 0.12, 2.6, C.CONC_L, true);
  b.box(0, 4.78, 7.1, 18.4, 0.24, 1.6, C.CONC_L, true, C.ROOF_TAR);

  // 3 tall vehicle bay doors facing +Z (muted red-oxide doors with upper glass panels & concrete frames)
  for (const bx of [-5.8, 0, 5.8]) {
    b.box(bx, 0.1, 6.32, 4.7, 4.55, 0.28, C.CONC_L, true);
    b.faceQuad(bx, 0.15, 6.46, 4.1, 4.25, '+z', C.DOOR_RED);
    b.faceQuad(bx, 2.95, 6.49, 3.6, 0.85, '+z', C.GLASS_L);
    b.faceQuad(bx, 1.5, 6.49, 3.9, 0.12, '+z', C.DOOR_RED_D);
  }
  // Warning bollards between bays
  for (const bx of [-8.7, -2.9, 2.9, 8.7]) {
    b.box(bx, 0.12, 6.9, 0.24, 0.95, 0.24, C.YELLOW_MUTE, true);
  }

  // Watch room / crew quarters wing on -X side (low flat-roofed annex)
  b.box(-12.6, 0, -0.8, 6.0, 3.8, 10.8, C.WALL_CRM, true, C.ROOF_TAR);
  b.box(-12.6, 3.7, -0.8, 6.3, 0.32, 11.1, C.STEEL_D, true, C.ROOF_TAR);
  b.box(-12.6, 4.02, -0.8, 1.4, 0.55, 1.4, C.STEEL, true, C.STEEL_L);
  // Wrap-around watch room window facing runway (+Z and -X)
  b.faceQuad(-12.6, 1.45, 4.6, 4.6, 1.55, '+z', C.GLASS_L);
  b.windowGrid(-15.6, 1.45, -0.8, 6.8, 1.6, 3, 1, '-x', 1.8, 1.5, C.GLASS);
  b.faceQuad(-12.6, 1.45, -6.2, 4.0, 1.5, '-z', C.GLASS);

  // Square hose-drying & lookout tower on +X/-Z rear corner (10.6 m tall)
  b.box(7.8, 5.8, -4.4, 3.4, 4.6, 3.4, C.CONC, true, C.ROOF_TAR);
  b.box(7.8, 10.3, -4.4, 3.8, 0.36, 3.8, C.STEEL_D, true, C.ROOF_TAR);
  for (const f of ['+z', '-z', '+x', '-x']) {
    const cx = f === '+x' ? 9.5 : (f === '-x' ? 6.1 : 7.8);
    const cz = f === '+z' ? -2.7 : (f === '-z' ? -6.1 : -4.4);
    b.faceQuad(cx, 8.1, cz, 2.1, 1.35, f, C.GLASS);
  }
  // Roof exhaust vents + tower siren/comms pole
  b.box(-3.2, 6.1, -1.5, 1.5, 0.6, 1.5, C.STEEL, true, C.STEEL_L);
  b.box( 2.2, 6.1, -1.5, 1.5, 0.6, 1.5, C.STEEL, true, C.STEEL_L);
  b.cylY(7.8, 10.65, -4.4, 0.08, 0.05, 2.4, 4, C.STEEL_L);

  // Rear (-Z) and +X side service windows & door
  b.windowGrid(0, 2.2, -6.3, 13.0, 1.6, 4, 1, '-z', 2.2, 1.5, C.GLASS);
  b.windowGrid(9.6, 2.2, 1.2, 6.2, 1.6, 3, 1, '+x', 1.6, 1.5, C.GLASS);
  b.faceQuad(9.6, 0.45, -4.0, 1.2, 2.2, '+x', C.STEEL_D);
  return b.finish();
}

// 4. OPS_BUNKER — Low concrete airfield command bunker with earth berms on sides & rear (<= 200 tris)
function buildOpsBunker(b) {
  // Core thick reinforced concrete bunker box (15 m x 12 m x 3.6 m high)
  b.box(0, 0, 0, 15.0, 3.55, 12.0, C.CONC, true, C.CONC_L);
  // Heavy overhanging concrete roof blast slab
  b.box(0, 3.35, 0.4, 15.6, 0.55, 12.8, C.CONC_D, true, C.CONC);

  // Sloped earth/turf blast berms banked tightly against -X, +X, and -Z concrete walls (no gaps)
  const bermH = 3.25;
  b.frustumBox(0, 0, -7.2, 22.8, 5.0, 15.2, 2.2, bermH, C.EARTH, true, C.GRASS_AUT);
  b.frustumBox(-8.5, 0, -1.2, 4.6, 15.6, 2.0, 12.6, bermH, C.EARTH, true, C.GRASS_AUT);
  b.frustumBox( 8.5, 0, -1.2, 4.6, 15.6, 2.0, 12.6, bermH, C.EARTH, true, C.GRASS_AUT);
  // Low turf/earth overburden mound across roof center
  b.frustumBox(0, 3.9, -0.6, 14.2, 10.6, 11.6, 8.2, 0.65, C.GRASS_AUT, true, C.EARTH_L);

  // Front (+Z) concrete blast-lock entrance with baffle wall & heavy steel blast door
  b.box(-3.6, 0, 6.7, 4.8, 3.3, 1.5, C.CONC_D, true, C.CONC_L);
  b.faceQuad(-3.6, 0.15, 7.45, 2.1, 2.45, '+z', C.BLAST_DOOR);
  b.box(-4.4, 0, 9.1, 4.6, 2.75, 0.75, C.CONC, true, C.CONC_L);
  b.box(-6.6, 0, 7.9, 0.75, 2.75, 2.4, C.CONC_D, true, C.CONC_L);

  // Recessed armored intake louvers on +Z right side
  b.box(3.4, 0.9, 6.18, 4.8, 1.55, 0.36, C.CONC_D, true);
  b.faceQuad(3.4, 1.1, 6.36, 4.1, 1.1, '+z', C.STEEL_D);

  // Roof NBC filtration mushroom vents (3 hooded pipes, 4-sided) + comms antenna mast
  for (const vx of [-4.2, 0.0, 4.2]) {
    b.cylY(vx, 4.4, -2.6, 0.28, 0.28, 0.9, 4, C.STEEL_D, true, true);
    b.cylY(vx, 5.2, -2.6, 0.52, 0.14, 0.38, 4, C.STEEL, true, true);
  }
  b.cylY(4.8, 4.4, 2.6, 0.1, 0.05, 5.6, 4, C.STEEL_L, true, true);
  b.box(4.8, 8.8, 2.6, 1.6, 0.08, 0.08, C.STEEL_L, true);
  return b.finish();
}

// 5. REVETMENT — Three-sided earth & concrete aircraft dispersal wall, open to +Z (<= 160 tris)
//    Sized for a parked F-16A or UH-1B (~16 m clear width x 16 m depth, walls 3.6 m high).
function buildRevetment(b) {
  const wallH = 3.6;
  // Concrete parking pad inside the revetment (y = 0..0.08)
  b.box(0, 0, 0.5, 16.4, 0.08, 17.4, C.CONC_L, true);

  // Inner vertical reinforced concrete retaining walls (3 sides: back -Z, left -X, right +X)
  b.box(0, 0, -8.5, 17.6, wallH, 0.7, C.CONC, true, C.CONC_L);
  b.box(-8.5, 0, 0.0, 0.7, wallH, 16.4, C.CONC, true, C.CONC_L);
  b.box( 8.5, 0, 0.0, 0.7, wallH, 16.4, C.CONC, true, C.CONC_L);

  // Concrete wing end-caps at +Z open front
  b.box(-9.4, 0, 8.3, 2.5, 2.6, 0.85, C.CONC_D, true, C.CONC_L);
  b.box( 9.4, 0, 8.3, 2.5, 2.6, 0.85, C.CONC_D, true, C.CONC_L);

  // Sloped earth & gravel blast berms overlapping cleanly into the 3 concrete walls & corners
  b.frustumBox(0, 0, -10.2, 26.2, 4.6, 20.4, 2.0, wallH - 0.12, C.EARTH, true, C.GRASS_AUT);
  b.frustumBox(-10.2, 0, -1.0, 4.6, 20.6, 2.0, 18.2, wallH - 0.12, C.EARTH, true, C.GRASS_AUT);
  b.frustumBox( 10.2, 0, -1.0, 4.6, 20.6, 2.0, 18.2, wallH - 0.12, C.EARTH, true, C.GRASS_AUT);

  // Inner concrete buttress ribs along the 3 walls (5 ribs = 50 tris)
  for (const bx of [-5.2, 0, 5.2]) {
    b.box(bx, 0.08, -7.95, 0.55, wallH - 0.25, 0.45, C.CONC_D, true);
  }
  b.box(-7.95, 0.08, 0.0, 0.45, wallH - 0.25, 0.55, C.CONC_D, true);
  b.box( 7.95, 0.08, 0.0, 0.45, wallH - 0.25, 0.55, C.CONC_D, true);

  // Yellow safety centerline stripe on apron pad
  b.box(0, 0.08, 1.0, 0.28, 0.02, 13.5, C.YELLOW_MUTE, true);
  return b.finish();
}

// 6. RADAR_MOBILE — Cold War NATO mobile military radar on a 2-axle trailer (e.g. AN/TPS-43 style, <= 350 tris)
function buildRadarMobile(b) {
  // Flatbed trailer chassis frame (2.4 m wide x 5.2 m long, deck at y = 0.92)
  b.box(0, 0.72, -0.2, 2.35, 0.24, 5.2, C.ARMY_OD_D, true, C.ARMY_OD);
  // Front A-frame tow drawbar pointing +Z with hitch ring
  b.tube([-0.75, 0.76, 2.35], [0, 0.62, 3.85], 0.055, 0.055, 4, C.STEEL_D);
  b.tube([ 0.75, 0.76, 2.35], [0, 0.62, 3.85], 0.055, 0.055, 4, C.STEEL_D);

  // 4 dual-axle rubber wheels (r = 0.46, ground at y = 0, 6-sided = 24 tris each -> 96 tris) + 2 axles (16 tris)
  for (const wz of [-1.65, 1.05]) {
    b.cylX(0, 0.46, wz, 0.09, 0.09, 2.15, 4, C.STEEL_D, false, false);
    for (const sx of [-1, 1]) {
      b.cylX(sx * 1.12, 0.46, wz, 0.46, 0.46, 0.34, 6, C.RUBBER, true, true);
    }
  }

  // 4 corner stabilizer jack legs bolted directly to the trailer side rails (touching y = 0)
  for (const sx of [-1, 1]) {
    for (const sz of [-2.45, 2.05]) {
      b.box(sx * 1.24, 0, sz, 0.28, 0.92, 0.28, C.STEEL_D, true, C.STEEL);
    }
  }

  // Olive-drab electronics & generator cabinet on front half of trailer
  b.box(0, 0.96, 1.15, 2.15, 1.45, 2.1, C.ARMY_OD, true, C.ARMY_OD_L);
  b.faceQuad(0, 1.25, 2.2, 1.4, 0.85, '+z', C.STEEL_D);
  b.box(-0.75, 2.41, 1.5, 0.45, 0.32, 0.65, C.STEEL_D, true);

  // Rotating azimuth turntable pedestal on rear half of trailer
  b.cylY(0, 0.96, -1.15, 0.76, 0.66, 0.95, 6, C.ARMY_OD_D, true, true);
  b.box(0, 1.91, -1.15, 1.1, 0.85, 0.95, C.ARMY_OD, true);
  // Elevation yoke arms
  b.box(-0.62, 2.55, -1.15, 0.22, 1.15, 0.38, C.STEEL, true);
  b.box( 0.62, 2.55, -1.15, 0.22, 1.15, 0.38, C.STEEL, true);

  // Wide curved parabolic surveillance radar dish (4.6 m wide x 2.15 m tall, tilted slightly back, facing +Z)
  const dishW = 4.6, dishH = 2.15, nW = 6, dishY = 3.85, dishZ = -1.15;
  const zTopOff = -0.35;
  for (let i = 0; i < nW; i++) {
    const u0 = -1 + (2 * i) / nW, u1 = -1 + (2 * (i + 1)) / nW;
    const x0 = u0 * (dishW / 2), x1 = u1 * (dishW / 2);
    const z0 = dishZ + 0.52 * u0 * u0, z1 = dishZ + 0.52 * u1 * u1;
    const yBot = dishY - dishH / 2, yTop = dishY + dishH / 2;
    b.quad([x0, yBot, z0 + 0.06], [x1, yBot, z1 + 0.06], [x1, yTop, z1 + zTopOff + 0.06], [x0, yTop, z0 + zTopOff + 0.06], i % 2 === 0 ? C.ARMY_OD_L : C.STEEL_L);
    b.quad([x1, yBot, z1 - 0.08], [x0, yBot, z0 - 0.08], [x0, yTop, z0 + zTopOff - 0.08], [x1, yTop, z1 + zTopOff - 0.08], C.ARMY_OD);
  }
  // IFF bar antenna mounted directly onto the top rim of the curved dish (zero air gap)
  const iffZ = dishZ + zTopOff + 0.08;
  b.box(0, dishY + dishH / 2 + 0.18, iffZ, 3.2, 0.22, 0.16, C.STEEL_L, true);
  b.box(-0.9, dishY + dishH / 2 - 0.14, iffZ, 0.14, 0.38, 0.16, C.STEEL_D, true);
  b.box( 0.9, dishY + dishH / 2 - 0.14, iffZ, 0.14, 0.38, 0.16, C.STEEL_D, true);

  // Feed horn boom & horn box projecting forward (+Z) from dish center
  b.tube([0, dishY - 0.45, dishZ + 0.06], [0, dishY + 0.05, dishZ + 1.55], 0.065, 0.05, 4, C.STEEL_D);
  b.box(0, dishY - 0.06, dishZ + 1.55, 0.34, 0.32, 0.36, C.STEEL_L, true);

  // Rear cable reel drum mounted cleanly on rear deck
  b.cylX(0, 1.32, -2.32, 0.34, 0.34, 0.72, 6, C.STEEL_D, true, true);
  return b.finish();
}

// 7. WINDSOCK — Airfield windsock mast with 3-band muted orange/white fabric cone (<= 40 tris)
function buildWindsockExact(b) {
  // Tapered concrete footing (8 tris)
  b.cylY(0, 0, 0, 0.42, 0.22, 0.28, 4, C.CONC, true, true);
  // Steel mast painted white/red (4-sided, 8 tris)
  b.cylY(0, 0.25, 0, 0.065, 0.045, 6.15, 4, C.WHITE_MUTE, true, true);
  // 3-band tapered windsock cone (muted orange / white / orange, 4-sided = 24 tris -> total 40 tris!)
  b.tube([0, 6.22, 0.16], [0, 6.12, 0.96], 0.34, 0.27, 4, C.ORANGE_MUTE);
  b.tube([0, 6.12, 0.96], [0, 6.00, 1.76], 0.27, 0.20, 4, C.WHITE_MUTE);
  b.tube([0, 6.00, 1.76], [0, 5.88, 2.52], 0.20, 0.13, 4, C.ORANGE_MUTE);
  return b.finish();
}

// 8. RUNWAY_CRATER — Broken concrete runway slabs & raised rim, NO hole below y = 0 (<= 160 tris)
function buildRunwayCrater(b) {
  const nRim = 12;
  const rInner = 2.6, rPeak = 4.1, rOuter = 5.6;
  const jitter = (i, amp) => Math.sin(i * 2.3 + 0.7) * amp + Math.cos(i * 3.7) * amp * 0.5;

  // Center scorched rubble floor (at y = 0.04..0.14, strictly >= 0!)
  const center = [0, 0.06, 0];
  const innerPts = [], peakPts = [], outerPts = [];
  for (let i = 0; i < nRim; i++) {
    const a = (i / nRim) * Math.PI * 2;
    const ca = Math.cos(a), sa = Math.sin(a);
    const ri = rInner + jitter(i, 0.28);
    const rp = rPeak + jitter(i + 3, 0.35);
    const ro = rOuter + jitter(i + 7, 0.45);
    const hPeak = 0.62 + jitter(i + 5, 0.18);
    innerPts.push([ca * ri, 0.12 + Math.abs(jitter(i, 0.05)), -sa * ri]);
    peakPts.push([ca * rp, hPeak, -sa * rp]);
    outerPts.push([ca * ro, 0.02, -sa * ro]);
  }

  for (let i = 0; i < nRim; i++) {
    const j = (i + 1) % nRim;
    // Center scorched blast dish (12 tris)
    b.tri(center, innerPts[i], innerPts[j], i % 2 === 0 ? C.SCORCH : C.ASPHALT);
    // Inner crater rubble slope (24 tris)
    b.quad(innerPts[i], peakPts[i], peakPts[j], innerPts[j], i % 2 === 0 ? C.RUBBLE : C.EARTH_D);
    // Outer ejecta apron down to y = 0.02 (24 tris)
    b.quad(peakPts[i], outerPts[i], outerPts[j], peakPts[j], i % 2 === 0 ? C.CONC_WET : C.EARTH);
  }
  // 8 heaved broken concrete runway slabs firmly embedded into the raised rim (96 tris -> 156 total)
  const slabs = [
    { a: 0.25, r: 3.72, w: 2.3, t: 0.28, d: 1.7, tilt: -0.26 },
    { a: 1.05, r: 3.82, w: 2.0, t: 0.26, d: 1.5, tilt: -0.22 },
    { a: 1.85, r: 3.65, w: 2.5, t: 0.28, d: 1.8, tilt: -0.28 },
    { a: 2.65, r: 3.90, w: 1.9, t: 0.26, d: 1.6, tilt: -0.22 },
    { a: 3.45, r: 3.68, w: 2.4, t: 0.28, d: 1.7, tilt: -0.27 },
    { a: 4.25, r: 3.80, w: 2.1, t: 0.26, d: 1.5, tilt: -0.24 },
    { a: 5.05, r: 3.65, w: 2.3, t: 0.28, d: 1.6, tilt: -0.28 },
    { a: 5.75, r: 3.92, w: 1.8, t: 0.26, d: 1.4, tilt: -0.20 },
  ];
  for (let i = 0; i < slabs.length; i++) {
    const s = slabs[i];
    const sx = Math.cos(s.a) * s.r;
    const sz = -Math.sin(s.a) * s.r;
    const ry = s.a + Math.PI / 2;
    b.rotBox(sx, 0.36, sz, s.w, s.t, s.d, s.tilt, ry, 0.05 * (i % 2 ? 1 : -1), C.CONC_D, C.CONC_L);
  }
  return b.finish();
}

const BUILDERS = {
  hangar_large: buildHangarLarge,
  terminal_small: buildTerminalSmall,
  fire_station_field: buildFireStationField,
  ops_bunker: buildOpsBunker,
  revetment: buildRevetment,
  radar_mobile: buildRadarMobile,
  windsock: buildWindsockExact,
  runway_crater: buildRunwayCrater,
};

export function buildAirfieldGeo(THREE, name) {
  const fn = BUILDERS[name];
  if (!fn) throw new Error(`Unknown airfield piece: ${name}`);
  return fn(makeBuilder(THREE));
}
