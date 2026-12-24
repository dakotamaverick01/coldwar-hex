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
  // Part 2: Parked aircraft (wheels/skids down, no unit names/numbers) & wrecks
  c130_parked: 1400,
  uh1_parked: 900,
  f16_parked: 1200,
  an12_parked: 1400,
  c130_parked_wreck: 700,
  an12_parked_wreck: 700,
  // Part 3: Army camp and valley (+ _far <= 40 for barracks and garage)
  barracks_no: 300,
  barracks_no_far: 40,
  garage_army: 260,
  garage_army_far: 40,
  gate_guard: 160,
  ammo_bunker: 160,
  fuel_truck: 700,
  fire_truck_field: 800,
  timber_stack: 90,
  hay_drying_rack: 90,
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
  BARRACKS_W: 0x8d8974,
  BARRACKS_D: 0x6e6b59,
  ROOF_TAR: 0x383c3f,
  ROOF_TIN: 0x525a60,
  ROOF_TIN_D: 0x3f464b,
  ROOF_SLATE: 0x3a4046,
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
  WOOD_END: 0x9b825d,
  WOOD_GREY: 0x756f63,
  // Aircraft muted 1985 finishes (no markings/numbers)
  AIR_GRY_D: 0x5c6469,
  AIR_GRY_M: 0x7a8286,
  AIR_GRY_L: 0x9aa2a6,
  AIR_SU_TOP: 0x899499,
  AIR_SU_BOT: 0x748088,
  AIR_NOSE: 0x393d40,
  CANOPY: 0x273540,
  PROP_BLK: 0x2a2d30,
  CHAR_BLK: 0x222120,
  CHAR_ASH: 0x43413d,
  CHAR_RUST: 0x573b2c,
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

  // Loft elliptical cross-sections along +Z (sections MUST be ordered with increasing z).
  // Each section: { z, cx?, cy, rx, ry, hex? }
  function loftZ(sections, segs, defaultHex, capStart = true, capEnd = true) {
    const ring = (s) => {
      const pts = [];
      const cx = s.cx ?? 0;
      for (let i = 0; i < segs; i++) {
        const a = (i / segs) * Math.PI * 2;
        pts.push([cx + Math.cos(a) * s.rx, s.cy + Math.sin(a) * s.ry, s.z]);
      }
      return pts;
    };
    const rings = sections.map(ring);
    for (let k = 0; k < sections.length - 1; k++) {
      const r0 = rings[k], r1 = rings[k + 1];
      const hex = sections[k].hex ?? defaultHex;
      for (let i = 0; i < segs; i++) {
        const j = (i + 1) % segs;
        quad(r0[i], r0[j], r1[j], r1[i], hex);
      }
    }
    if (capStart && sections[0].rx > 1e-4 && sections[0].ry > 1e-4) {
      const s = sections[0], r = rings[0], c = [s.cx ?? 0, s.cy, s.z];
      for (let i = 0; i < segs; i++) tri(c, r[(i + 1) % segs], r[i], s.hex ?? defaultHex);
    }
    const last = sections[sections.length - 1];
    if (capEnd && last.rx > 1e-4 && last.ry > 1e-4) {
      const r = rings[rings.length - 1], c = [last.cx ?? 0, last.cy, last.z];
      for (let i = 0; i < segs; i++) tri(c, r[i], r[(i + 1) % segs], last.hex ?? defaultHex);
    }
  }

  // Horizontal/dihedral wing or tailplane slab (works for both +X and -X wings, strictly outward-wound)
  // rLE/rTE = [x, y, z] at root (LE has larger z than TE); tLE/tTE = [x, y, z] at tip
  function slabWing(rLE, rTE, tLE, tTE, hRoot, hTip, hexTop, hexBot = null) {
    const hb = hexBot ?? hexTop;
    const hr = hRoot * 0.5, ht = hTip * 0.5;
    const rt0 = [rLE[0], rLE[1] + hr, rLE[2]], rt1 = [rTE[0], rTE[1] + hr, rTE[2]];
    const tt0 = [tLE[0], tLE[1] + ht, tLE[2]], tt1 = [tTE[0], tTE[1] + ht, tTE[2]];
    const rb0 = [rLE[0], rLE[1] - hr, rLE[2]], rb1 = [rTE[0], rTE[1] - hr, rTE[2]];
    const tb0 = [tLE[0], tLE[1] - ht, tLE[2]], tb1 = [tTE[0], tTE[1] - ht, tTE[2]];
    if (tLE[0] >= rLE[0]) {
      // +X wing (right)
      quad(rt0, tt0, tt1, rt1, hexTop); // top (+Y)
      quad(rb1, tb1, tb0, rb0, hb);     // bottom (-Y)
      quad(rb0, tb0, tt0, rt0, hexTop); // leading edge (+Z)
      quad(tb1, rb1, rt1, tt1, hb);     // trailing edge (-Z)
      quad(tb0, tb1, tt1, tt0, hexTop); // tip (+X)
    } else {
      // -X wing (left)
      quad(tt0, rt0, rt1, tt1, hexTop); // top (+Y)
      quad(tb1, rb1, rb0, tb0, hb);     // bottom (-Y)
      quad(tb0, rb0, rt0, tt0, hexTop); // leading edge (+Z)
      quad(rb1, tb1, tt1, rt1, hb);     // trailing edge (-Z)
      quad(tb1, tb0, tt0, tt1, hexTop); // tip (-X)
    }
  }

  // Vertical tail fin / rudder / ventral fin panel (bLE/bTE at base, tLE/tTE at tip; strictly outward-wound)
  function finPanel(bLE, bTE, tLE, tTE, wBase, wTop, hex, cx = 0) {
    const wb = wBase * 0.5, wt = wTop * 0.5;
    const bL0 = [cx - wb, bLE[0], bLE[1]], bR0 = [cx + wb, bLE[0], bLE[1]];
    const bL1 = [cx - wb, bTE[0], bTE[1]], bR1 = [cx + wb, bTE[0], bTE[1]];
    const tL0 = [cx - wt, tLE[0], tLE[1]], tR0 = [cx + wt, tLE[0], tLE[1]];
    const tL1 = [cx - wt, tTE[0], tTE[1]], tR1 = [cx + wt, tTE[0], tTE[1]];
    quad(bR1, bR0, tR0, tR1, hex); // +X side
    quad(bL0, bL1, tL1, tL0, hex); // -X side
    quad(bL0, tL0, tR0, bR0, hex); // leading edge (+Z)
    quad(bR1, tR1, tL1, bL1, hex); // trailing edge (-Z)
    quad(tL0, tL1, tR1, tR0, hex); // top cap (+Y)
  }

  function gableRoof(cx, y0, cz, sx, sy, sz, roofHex, gableHex, ridgeAxis = 'x', overhang = 0.35) {
    const hx = sx / 2, hz = sz / 2, y1 = y0 + sy;
    if (ridgeAxis === 'x') {
      const rx = hx + overhang, rz = hz + overhang;
      quad([cx - rx, y0, cz + rz], [cx + rx, y0, cz + rz], [cx + rx, y1, cz], [cx - rx, y1, cz], roofHex);
      quad([cx + rx, y0, cz - rz], [cx - rx, y0, cz - rz], [cx - rx, y1, cz], [cx + rx, y1, cz], roofHex);
      tri([cx + hx, y0, cz + hz], [cx + hx, y0, cz - hz], [cx + hx, y1, cz], gableHex);
      tri([cx - hx, y0, cz - hz], [cx - hx, y0, cz + hz], [cx - hx, y1, cz], gableHex);
    } else {
      const rx = hx + overhang, rz = hz + overhang;
      quad([cx + rx, y0, cz + rz], [cx + rx, y0, cz - rz], [cx, y1, cz - rz], [cx, y1, cz + rz], roofHex);
      quad([cx - rx, y0, cz - rz], [cx - rx, y0, cz + rz], [cx, y1, cz + rz], [cx, y1, cz - rz], roofHex);
      tri([cx - hx, y0, cz + hz], [cx + hx, y0, cz + hz], [cx, y1, cz + hz], gableHex);
      tri([cx + hx, y0, cz - hz], [cx - hx, y0, cz - hz], [cx, y1, cz - hz], gableHex);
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

  return { tri, quad, box, rotBox, frustumBox, cylY, cylX, cylZ, tube, faceQuad, windowGrid, loftZ, slabWing, finPanel, gableRoof, finish };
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

// ---------------------------------------------------------------------------
// PART 2: PARKED AIRCRAFT (WHEELS/SKIDS DOWN, NO UNIT NAMES OR NUMBERS) & WRECKS
// ---------------------------------------------------------------------------

// Helper: 4-bladed stationary turboprop propeller at (cx, cy, cz) facing +Z
function addProp4(b, cx, cy, cz, rBlade, tiltAng = 0.35) {
  b.cylZ(cx, cy, cz + 0.16, 0.24, 0.06, 0.56, 6, C.PROP_BLK, true, true);
  for (let i = 0; i < 4; i++) {
    const ang = tiltAng + (i * Math.PI) / 2;
    const dx = Math.cos(ang), dy = Math.sin(ang);
    b.rotBox(cx + dx * (rBlade * 0.52), cy + dy * (rBlade * 0.52), cz + 0.12, rBlade, 0.20, 0.05, 0, 0, ang, C.PROP_BLK);
  }
}

// 9. C130_PARKED — Lockheed C-130H Hercules (RNoAF/NATO 1985, wheels down, <= 1400 tris)
//    Real dims: length 29.79 m, wingspan 40.41 m, height 11.66 m.
function buildC130Parked(b) {
  // Fuselage lofted along +Z (-15.2 .. +14.6 = 29.8 m), circular/flattened belly, upswept rear ramp
  b.loftZ([
    { z: -15.2, cy: 3.95, rx: 0.32, ry: 0.38, hex: C.AIR_GRY_D },
    { z: -12.8, cy: 3.60, rx: 0.85, ry: 1.05, hex: C.AIR_GRY_M },
    { z: -8.6,  cy: 3.15, rx: 1.55, ry: 1.75, hex: C.AIR_GRY_M },
    { z: -4.2,  cy: 2.95, rx: 2.10, ry: 2.08, hex: C.AIR_GRY_M },
    { z:  7.8,  cy: 2.95, rx: 2.12, ry: 2.08, hex: C.AIR_GRY_M },
    { z: 10.6,  cy: 2.72, rx: 1.92, ry: 1.82, hex: C.AIR_GRY_M },
    { z: 12.6,  cy: 2.28, rx: 1.32, ry: 1.24, hex: C.AIR_GRY_D },
    { z: 13.8,  cy: 2.08, rx: 0.78, ry: 0.72, hex: C.AIR_NOSE },
    { z: 14.6,  cy: 2.02, rx: 0.24, ry: 0.22, hex: C.AIR_NOSE },
  ], 10, C.AIR_GRY_M, true, true);

  // Stepped cockpit flight-deck glazing wrap (+Z nose eyebrow)
  b.rotBox(0, 3.62, 11.65, 2.2, 0.72, 1.35, 0.42, 0, 0, C.CANOPY);
  b.rotBox(-1.12, 3.45, 11.15, 0.42, 0.66, 1.35, 0.16, -0.35, 0, C.CANOPY);
  b.rotBox( 1.12, 3.45, 11.15, 0.42, 0.66, 1.35, 0.16,  0.35, 0, C.CANOPY);
  // Lower chin observation windows + fuselage portholes
  b.faceQuad(-0.95, 2.55, 12.2, 0.65, 0.42, '+z', C.CANOPY);
  b.faceQuad( 0.95, 2.55, 12.2, 0.65, 0.42, '+z', C.CANOPY);
  for (const s of [-1, 1]) {
    for (const pz of [-2.0, 1.5, 5.0]) {
      b.faceQuad(s * 2.12, 3.15, pz, 0.55, 0.48, s > 0 ? '+x' : '-x', C.CANOPY);
    }
  }

  // Wingbox fairing on top of fuselage
  b.box(0, 4.45, 2.2, 4.4, 0.72, 5.2, C.AIR_GRY_D, true);

  // High straight-center / tapered-outer wings (40.4 m span: x = -20.2 .. +20.2)
  for (const s of [-1, 1]) {
    // Inner constant-chord center wing (x: 1.8 .. 8.8)
    b.slabWing([s * 1.8, 4.65, 4.65], [s * 1.8, 4.65, 0.15], [s * 8.8, 4.82, 4.60], [s * 8.8, 4.82, 0.35], 0.72, 0.54, C.AIR_GRY_M, C.AIR_GRY_L);
    // Outer tapered wing panel (x: 8.8 .. 20.2)
    b.slabWing([s * 8.8, 4.82, 4.60], [s * 8.8, 4.82, 0.35], [s * 20.2, 5.25, 3.35], [s * 20.2, 5.25, 1.40], 0.54, 0.22, C.AIR_GRY_M, C.AIR_GRY_L);
    // Underwing external fuel tank between inboard & outboard engines
    b.loftZ([
      { z: 0.4, cx: s * 7.6, cy: 3.72, rx: 0.14, ry: 0.14 },
      { z: 1.4, cx: s * 7.6, cy: 3.72, rx: 0.42, ry: 0.42 },
      { z: 4.4, cx: s * 7.6, cy: 3.72, rx: 0.42, ry: 0.42 },
      { z: 5.5, cx: s * 7.6, cy: 3.72, rx: 0.12, ry: 0.12 },
    ], 6, C.AIR_GRY_D, true, true);
    // Pylon for external tank
    b.box(s * 7.6, 4.10, 2.9, 0.22, 0.65, 2.1, C.AIR_GRY_D, true);
  }

  // 4 underslung Allison T56 turboprop nacelles + 4-bladed stationary propellers
  for (const ex of [-10.4, -5.1, 5.1, 10.4]) {
    const ey = Math.abs(ex) > 7 ? 4.45 : 4.35;
    b.loftZ([
      { z: 0.35, cx: ex, cy: ey + 0.08, rx: 0.46, ry: 0.42 },
      { z: 2.6,  cx: ex, cy: ey,        rx: 0.62, ry: 0.66 },
      { z: 5.6,  cx: ex, cy: ey,        rx: 0.58, ry: 0.62 },
      { z: 6.45, cx: ex, cy: ey + 0.04, rx: 0.38, ry: 0.38 },
    ], 8, C.AIR_GRY_D, true, true);
    // Chin oil-cooler scoop under each nacelle
    b.box(ex, ey - 0.72, 5.4, 0.46, 0.28, 1.35, C.STEEL_D, true);
    addProp4(b, ex, ey + 0.04, 6.52, 2.05, ex > 0 ? 0.32 : 0.78);
  }

  // Tall swept vertical tail fin (y = 4.2 .. 11.66 m) + dorsal fillet + horizontal stabilizers
  b.finPanel([4.45, -8.0], [4.1, -14.8], [11.66, -12.6], [11.66, -15.0], 0.58, 0.24, C.AIR_GRY_M);
  b.finPanel([4.75, -5.6], [4.45, -8.2], [5.85, -8.8], [4.45, -8.8], 0.44, 0.24, C.AIR_GRY_D);
  for (const s of [-1, 1]) {
    b.slabWing([s * 0.45, 4.15, -11.4], [s * 0.45, 4.15, -14.8], [s * 8.0, 4.25, -13.0], [s * 8.0, 4.25, -14.9], 0.42, 0.18, C.AIR_GRY_M, C.AIR_GRY_L);
  }

  // Iconic bulbous side main landing gear sponsons + tandem main wheels touching y = 0
  for (const s of [-1, 1]) {
    b.loftZ([
      { z: -2.4, cx: s * 2.15, cy: 1.85, rx: 0.28, ry: 0.38 },
      { z: -0.6, cx: s * 2.15, cy: 1.85, rx: 0.68, ry: 0.82 },
      { z:  5.0, cx: s * 2.15, cy: 1.85, rx: 0.68, ry: 0.82 },
      { z:  6.8, cx: s * 2.15, cy: 1.85, rx: 0.26, ry: 0.36 },
    ], 6, C.AIR_GRY_D, true, true);
    // Tandem main gear struts + 2 big rubber tires per side (r = 0.68, bottom at y = 0)
    for (const wz of [1.1, 2.95]) {
      b.box(s * 2.18, 0.68, wz, 0.22, 0.95, 0.22, C.STEEL_L, true);
      b.cylX(s * 2.18, 0.68, wz, 0.68, 0.68, 0.48, 8, C.RUBBER, true, true);
    }
  }
  // Twin nose landing gear strut + wheels touching y = 0
  b.box(0, 0.46, 11.2, 0.22, 1.15, 0.24, C.STEEL_L, true);
  b.cylX(-0.30, 0.46, 11.2, 0.46, 0.46, 0.24, 8, C.RUBBER, true, true);
  b.cylX( 0.30, 0.46, 11.2, 0.46, 0.46, 0.24, 8, C.RUBBER, true, true);
  return b.finish();
}

// 10. UH1_PARKED — Norwegian Bell UH-1B Iroquois (RNoAF 1985, skids down, <= 900 tris)
//     Real dims: fuselage length 12.08 m, main rotor diameter 13.41 m, height ~3.9 m.
function buildUh1Parked(b) {
  // Short-cabin UH-1B (Model 204) fuselage lofted along +Z (-1.35 .. +4.60, 12-sided for smooth Huey nose)
  b.loftZ([
    { z: -1.35, cy: 1.48, rx: 0.72, ry: 0.66, hex: C.ARMY_OD_D },
    { z: -0.60, cy: 1.45, rx: 1.16, ry: 0.86, hex: C.ARMY_OD },
    { z:  0.85, cy: 1.44, rx: 1.18, ry: 0.86, hex: C.ARMY_OD },
    { z:  2.25, cy: 1.42, rx: 1.18, ry: 0.86, hex: C.ARMY_OD },
    { z:  3.35, cy: 1.24, rx: 1.02, ry: 0.72, hex: C.ARMY_OD },
    { z:  4.25, cy: 1.02, rx: 0.62, ry: 0.42, hex: C.ARMY_OD_D },
    { z:  4.60, cy: 0.98, rx: 0.24, ry: 0.20, hex: C.ARMY_OD_D },
  ], 12, C.ARMY_OD, true, true);

  // Angled dual cockpit windscreen + center pillar + chin glazing + roof eyebrow windows + side door windows
  b.rotBox(-0.46, 1.66, 3.25, 0.78, 0.84, 0.14, -0.68, -0.14, 0, C.CANOPY);
  b.rotBox( 0.46, 1.66, 3.25, 0.78, 0.84, 0.14, -0.68,  0.14, 0, C.CANOPY);
  b.rotBox( 0.00, 1.68, 3.32, 0.10, 0.86, 0.14, -0.68,  0.00, 0, C.ARMY_OD_D);
  b.faceQuad(-0.42, 0.78, 3.92, 0.48, 0.34, '+z', C.CANOPY);
  b.faceQuad( 0.42, 0.78, 3.92, 0.48, 0.34, '+z', C.CANOPY);
  for (const s of [-1, 1]) {
    // Cockpit door window + sliding troop door frame & window + rear quarter window
    b.faceQuad(s * 1.18, 1.22, 2.35, 0.78, 0.72, s > 0 ? '+x' : '-x', C.CANOPY);
    b.faceQuad(s * 1.18, 1.26, 0.95, 1.12, 0.68, s > 0 ? '+x' : '-x', C.CANOPY);
    b.faceQuad(s * 1.17, 1.28, -0.18, 0.44, 0.56, s > 0 ? '+x' : '-x', C.CANOPY);
    // Sliding door external track rail & step bar
    b.box(s * 1.22, 1.02, 0.75, 0.06, 0.06, 2.1, C.STEEL_D, true);
    b.box(s * 1.18, 0.52, 1.15, 0.24, 0.05, 1.65, C.STEEL, true);
  }

  // Overhead transmission pylon cowling, Lycoming T53 engine housing, side cooling grilles & exhaust tailpipe
  b.box(0, 2.12, 0.55, 1.12, 0.76, 2.75, C.ARMY_OD_D, true, C.ARMY_OD);
  b.box(0, 2.24, 1.98, 0.88, 0.48, 0.55, C.STEEL_D, true);
  for (const s of [-1, 1]) {
    b.faceQuad(s * 0.57, 2.26, 0.35, 1.35, 0.42, s > 0 ? '+x' : '-x', C.STEEL_D);
  }
  b.cylZ(0, 2.42, -1.25, 0.30, 0.24, 0.95, 8, C.STEEL_D, true, false);

  // Main rotor mast + swashplate + pitch links + 2-blade teetering main rotor (13.4 m dia) + stabilizer bar
  b.cylY(0, 2.86, 0.95, 0.14, 0.12, 0.96, 8, C.STEEL_D, true, true);
  b.cylY(0, 3.28, 0.95, 0.26, 0.26, 0.10, 8, C.STEEL_L, true, true);
  b.cylY(0, 3.68, 0.95, 0.28, 0.28, 0.18, 8, C.STEEL_L, true, true);
  const rYaw = 0.22;
  const cd = Math.cos(rYaw), sd = Math.sin(rYaw);
  b.rotBox( sd * 3.35, 3.74, 0.95 + cd * 3.35, 0.44, 0.06, 6.70, 0.02, rYaw, 0, C.PROP_BLK);
  b.rotBox(-sd * 3.35, 3.74, 0.95 - cd * 3.35, 0.44, 0.06, 6.70, -0.02, rYaw, 0, C.PROP_BLK);
  // Stabilizer bar + tip weights
  b.rotBox(0, 3.60, 0.95, 2.85, 0.06, 0.08, 0, rYaw, 0, C.STEEL_L);
  b.rotBox( cd * 1.42, 3.60, 0.95 - sd * 1.42, 0.22, 0.12, 0.14, 0, rYaw, 0, C.STEEL_D);
  b.rotBox(-cd * 1.42, 3.60, 0.95 + sd * 1.42, 0.22, 0.12, 0.14, 0, rYaw, 0, C.STEEL_D);

  // Tapered tail boom (-7.45 .. -1.25 -> total fuselage ~12.05 m) + dorsal driveshaft cover
  b.loftZ([
    { z: -7.45, cy: 1.72, rx: 0.22, ry: 0.28, hex: C.ARMY_OD_D },
    { z: -5.20, cy: 1.66, rx: 0.34, ry: 0.42, hex: C.ARMY_OD },
    { z: -2.90, cy: 1.58, rx: 0.50, ry: 0.56, hex: C.ARMY_OD },
    { z: -1.20, cy: 1.48, rx: 0.72, ry: 0.66, hex: C.ARMY_OD_D },
  ], 10, C.ARMY_OD, true, false);
  b.box(0, 2.02, -4.3, 0.16, 0.14, 5.6, C.ARMY_OD_D, true);

  // Synchronized horizontal tail elevators (at z = -5.4)
  for (const s of [-1, 1]) {
    b.slabWing([s * 0.30, 1.64, -5.05], [s * 0.30, 1.64, -5.75], [s * 1.48, 1.64, -5.18], [s * 1.48, 1.64, -5.72], 0.14, 0.09, C.ARMY_OD_L, C.ARMY_OD_D);
  }
  // Swept vertical tail fin + tail rotor hub & 2-blade tail rotor on -X side (dia 2.4 m) + tail skid
  b.finPanel([1.68, -6.55], [1.62, -7.45], [3.28, -7.40], [3.28, -7.98], 0.26, 0.14, C.ARMY_OD);
  b.cylX(-0.24, 2.98, -7.64, 0.14, 0.12, 0.30, 8, C.STEEL_D, true, true);
  b.rotBox(-0.36, 2.98, -7.64, 0.05, 2.36, 0.20, 0.45, 0, 0, C.PROP_BLK);
  b.tube([0, 1.48, -6.85], [0, 0.88, -7.25], 0.035, 0.035, 6, C.STEEL_D);

  // Tubular landing skids resting cleanly at y = 0 + 2 curved cross-tubes + skid shoes
  for (const sx of [-1, 1]) {
    b.cylZ(sx * 1.24, 0.075, 1.25, 0.075, 0.075, 4.45, 8, C.STEEL_D, true, true);
    b.tube([sx * 1.24, 0.075, 3.45], [sx * 1.24, 0.28, 3.92], 0.07, 0.06, 6, C.STEEL_D, false, true);
    b.tube([sx * 1.24, 0.075, 2.15], [sx * 0.72, 0.72, 2.15], 0.065, 0.065, 8, C.STEEL);
    b.tube([sx * 1.24, 0.075, 0.15], [sx * 0.72, 0.72, 0.15], 0.065, 0.065, 8, C.STEEL);
  }
  // Roof VHF whip + nose pitot + belly UHF blade antenna
  b.box(0, 2.86, 1.45, 0.06, 0.45, 0.06, C.STEEL_L, true);
  b.box(0, 2.28, 2.85, 0.04, 0.14, 0.42, C.STEEL_L, true);
  b.box(0, 0.42, -0.35, 0.04, 0.26, 0.18, C.STEEL_D, true);
  return b.finish();
}

// 11. F16_PARKED — General Dynamics F-16A Fighting Falcon (RNoAF 1985, wheels down, <= 1200 tris)
//     Real dims: length 15.05 m, wingspan 9.96 m (over rails), height 5.05 m.
function buildF16Parked(b) {
  // Sleek blended fuselage lofted along +Z (-6.45 .. +7.60, 12-sided for smooth fighter profile)
  b.loftZ([
    { z: -6.45, cy: 1.72, rx: 0.62, ry: 0.60, hex: C.AIR_GRY_D },
    { z: -4.80, cy: 1.76, rx: 0.88, ry: 0.72, hex: C.AIR_GRY_D },
    { z: -2.20, cy: 1.78, rx: 1.08, ry: 0.76, hex: C.AIR_GRY_M },
    { z:  1.40, cy: 1.76, rx: 1.04, ry: 0.74, hex: C.AIR_GRY_M },
    { z:  3.85, cy: 1.72, rx: 0.80, ry: 0.66, hex: C.AIR_GRY_M },
    { z:  5.65, cy: 1.66, rx: 0.56, ry: 0.48, hex: C.AIR_NOSE },
    { z:  7.05, cy: 1.60, rx: 0.24, ry: 0.22, hex: C.AIR_NOSE },
    { z:  7.60, cy: 1.58, rx: 0.04, ry: 0.04, hex: C.AIR_NOSE },
  ], 12, C.AIR_GRY_M, true, true);
  // Nose pitot probe
  b.cylZ(0, 1.58, 7.85, 0.025, 0.012, 0.55, 6, C.STEEL_L, false, true);

  // F100-PW-200 afterburner turkey-feather exhaust nozzle (-7.40 .. -6.45)
  b.loftZ([
    { z: -7.40, cy: 1.72, rx: 0.48, ry: 0.48, hex: C.STEEL_D },
    { z: -6.95, cy: 1.72, rx: 0.58, ry: 0.58, hex: C.STEEL },
    { z: -6.45, cy: 1.72, rx: 0.63, ry: 0.61, hex: C.STEEL_D },
  ], 12, C.STEEL_D, true, false);

  // Iconic frameless teardrop bubble canopy (10-sided) + ACES II seat headrest + dorsal spine
  b.loftZ([
    { z: 0.55, cy: 2.30, rx: 0.36, ry: 0.32, hex: C.AIR_GRY_D },
    { z: 1.65, cy: 2.40, rx: 0.48, ry: 0.46, hex: C.CANOPY },
    { z: 3.15, cy: 2.46, rx: 0.52, ry: 0.52, hex: C.CANOPY },
    { z: 4.35, cy: 2.34, rx: 0.42, ry: 0.38, hex: C.CANOPY },
    { z: 5.10, cy: 2.08, rx: 0.22, ry: 0.16, hex: C.CANOPY },
  ], 10, C.CANOPY, true, true);
  b.box(0, 2.25, -2.0, 0.62, 0.42, 5.2, C.AIR_GRY_D, true);
  // Dorsal UHF blade antenna + aft fuselage fairing pods
  b.box(0, 2.66, -1.6, 0.05, 0.32, 0.34, C.STEEL_D, true);
  b.box(-0.78, 1.56, -6.15, 0.24, 0.22, 1.35, C.AIR_GRY_D, true);
  b.box( 0.78, 1.56, -6.15, 0.24, 0.22, 1.35, C.AIR_GRY_D, true);

  // Iconic chin-mounted ventral air intake scoop beneath forward fuselage (10-sided)
  b.loftZ([
    { z: -1.80, cy: 1.15, rx: 0.62, ry: 0.40, hex: C.AIR_GRY_L },
    { z:  1.45, cy: 1.10, rx: 0.68, ry: 0.42, hex: C.AIR_GRY_L },
    { z:  3.05, cy: 1.10, rx: 0.64, ry: 0.38, hex: C.AIR_GRY_L },
    { z:  3.25, cy: 1.12, rx: 0.58, ry: 0.34, hex: C.SCORCH },
  ], 10, C.AIR_GRY_L, true, true);

  // Blended wing-body LERX strakes + cropped delta wings + wingtip Sidewinder rails & AIM-9L missiles
  for (const s of [-1, 1]) {
    b.slabWing([s * 0.68, 1.78, 4.35], [s * 0.68, 1.78, 1.05], [s * 1.48, 1.76, 1.85], [s * 1.48, 1.76, 0.65], 0.32, 0.24, C.AIR_GRY_D, C.AIR_GRY_L);
    b.slabWing([s * 1.35, 1.76, 1.85], [s * 1.35, 1.76, -2.65], [s * 4.78, 1.72, -1.15], [s * 4.78, 1.72, -2.65], 0.26, 0.10, C.AIR_GRY_M, C.AIR_GRY_L);
    // Wingtip missile launch rail + AIM-9L Sidewinder body & rear fins
    b.box(s * 4.88, 1.66, -1.80, 0.16, 0.14, 2.35, C.STEEL_L, true);
    b.cylZ(s * 5.02, 1.72, -1.65, 0.065, 0.065, 2.65, 6, C.WHITE_MUTE, true, true);
    b.box(s * 5.02, 1.56, -2.75, 0.32, 0.32, 0.22, C.STEEL_D, true);
    // Underwing 370-gal external fuel tank + pylon (standard Norwegian CAP loadout)
    b.box(s * 2.35, 1.28, -0.65, 0.12, 0.42, 1.45, C.AIR_GRY_L, true);
    b.loftZ([
      { z: -2.65, cx: s * 2.35, cy: 1.04, rx: 0.06, ry: 0.06 },
      { z: -1.65, cx: s * 2.35, cy: 1.04, rx: 0.26, ry: 0.26 },
      { z:  0.85, cx: s * 2.35, cy: 1.04, rx: 0.26, ry: 0.26 },
      { z:  1.75, cx: s * 2.35, cy: 1.04, rx: 0.05, ry: 0.05 },
    ], 8, C.AIR_GRY_L, true, true);
    // Outboard stores pylon
    b.box(s * 3.45, 1.38, -1.35, 0.10, 0.32, 1.15, C.AIR_GRY_L, true);
    // All-moving swept horizontal stabilators (-3.75 .. -6.45)
    b.slabWing([s * 0.78, 1.72, -3.75], [s * 0.78, 1.72, -6.15], [s * 2.85, 1.66, -5.25], [s * 2.85, 1.66, -6.45], 0.18, 0.08, C.AIR_GRY_M, C.AIR_GRY_L);
    // Twin angled ventral fins under aft fuselage
    b.rotBox(s * 0.56, 0.96, -4.95, 0.08, 0.52, 1.85, 0, 0, s * 0.24, C.AIR_GRY_D);
  }

  // Tall swept vertical tail fin (y = 2.2 .. 5.05 m) + Norwegian F-16A extended drag-chute housing!
  b.finPanel([2.25, -2.75], [2.20, -6.15], [5.05, -5.25], [5.05, -6.45], 0.34, 0.12, C.AIR_GRY_D);
  b.box(0, 2.25, -6.25, 0.34, 0.42, 1.65, C.AIR_GRY_M, true);

  // Tricycle landing gear DOWN, touching y = 0:
  b.cylY(0, 0.28, 2.35, 0.07, 0.08, 0.76, 8, C.WHITE_MUTE, true, true);
  b.cylX(0, 0.28, 2.35, 0.28, 0.28, 0.18, 10, C.RUBBER, true, true);
  b.cylX(0, 0.28, 2.35, 0.12, 0.12, 0.21, 6, C.WHITE_MUTE, true, true);
  b.box(0.22, 0.52, 2.35, 0.05, 0.52, 0.72, C.WHITE_MUTE, true);
  for (const s of [-1, 1]) {
    b.tube([s * 0.62, 1.32, -0.85], [s * 1.18, 0.36, -0.95], 0.075, 0.065, 8, C.WHITE_MUTE);
    b.tube([s * 0.68, 1.25, -1.65], [s * 1.08, 0.48, -0.95], 0.045, 0.045, 6, C.STEEL_L);
    b.cylX(s * 1.24, 0.36, -0.95, 0.36, 0.36, 0.24, 10, C.RUBBER, true, true);
    b.cylX(s * 1.24, 0.36, -0.95, 0.16, 0.16, 0.27, 6, C.WHITE_MUTE, true, true);
    b.box(s * 0.72, 0.68, -0.95, 0.06, 0.55, 0.95, C.WHITE_MUTE, true);
  }
  return b.finish();
}

// 12. AN12_PARKED — Soviet Antonov An-12 Cub transport (VTA 1985, wheels down, <= 1400 tris)
//     Real dims: length 33.10 m, wingspan 38.00 m, height 10.53 m.
//     Distinct silhouette vs C-130: sleeker longer fuselage, glazed navigator nose, drooping outer wings,
//     in-line/overwing engine nacelles, tall angular fin, manned twin-23mm tail gunner turret.
function buildAn12Parked(b) {
  // Circular-section sleek fuselage lofted along +Z (-16.8 .. +16.3 = 33.1 m)
  b.loftZ([
    { z: -16.8, cy: 3.72, rx: 0.42, ry: 0.46, hex: C.CANOPY },     // glazed tail gunner turret
    { z: -15.4, cy: 3.65, rx: 0.78, ry: 0.92, hex: C.AIR_SU_TOP },
    { z: -10.5, cy: 3.25, rx: 1.48, ry: 1.62, hex: C.AIR_SU_TOP },
    { z: -5.5,  cy: 2.95, rx: 2.02, ry: 2.05, hex: C.AIR_SU_TOP },
    { z:  8.5,  cy: 2.95, rx: 2.04, ry: 2.05, hex: C.AIR_SU_TOP },
    { z: 11.8,  cy: 2.80, rx: 1.82, ry: 1.78, hex: C.AIR_SU_TOP },
    { z: 14.2,  cy: 2.52, rx: 1.24, ry: 1.20, hex: C.AIR_SU_TOP },
    { z: 15.5,  cy: 2.38, rx: 0.74, ry: 0.70, hex: C.CANOPY },     // glazed navigator nose
    { z: 16.3,  cy: 2.34, rx: 0.24, ry: 0.22, hex: C.CANOPY },
  ], 10, C.AIR_SU_TOP, true, true);

  // Under-nose weather radar bulge (classic An-12 chin radome) + stepped cockpit glazing
  b.loftZ([
    { z: 12.2, cy: 1.68, rx: 0.55, ry: 0.34, hex: C.AIR_SU_BOT },
    { z: 14.3, cy: 1.72, rx: 0.62, ry: 0.38, hex: C.AIR_NOSE },
    { z: 15.2, cy: 1.82, rx: 0.24, ry: 0.20, hex: C.AIR_NOSE },
  ], 6, C.AIR_NOSE, true, true);
  b.rotBox(0, 3.82, 13.0, 2.0, 0.68, 1.30, 0.38, 0, 0, C.CANOPY);
  b.rotBox(-1.02, 3.68, 12.4, 0.38, 0.60, 1.30, 0.14, -0.32, 0, C.CANOPY);
  b.rotBox( 1.02, 3.68, 12.4, 0.38, 0.60, 1.30, 0.14,  0.32, 0, C.CANOPY);

  // Tail gunner twin 23 mm NR-23 cannon barrels projecting aft from tail turret (-Z)
  b.cylZ(-0.18, 3.66, -17.35, 0.04, 0.03, 1.15, 4, C.STEEL_D, true, false);
  b.cylZ( 0.18, 3.66, -17.35, 0.04, 0.03, 1.15, 4, C.STEEL_D, true, false);

  // Center wingbox fairing atop fuselage + high wings (38.0 m span: x = -19.0 .. +19.0) with outer-wing anhedral droop
  b.box(0, 4.45, 2.4, 4.0, 0.68, 4.8, C.AIR_SU_BOT, true);
  for (const s of [-1, 1]) {
    // Inner straight wing anchored cleanly into fuselage centerline (x: 0.0 .. 8.4)
    b.slabWing([0, 4.78, 4.55], [0, 4.78, 0.25], [s * 8.4, 4.78, 4.25], [s * 8.4, 4.78, 0.55], 0.68, 0.52, C.AIR_SU_TOP, C.AIR_SU_BOT);
    // Outer tapered wing with noticeable downward anhedral droop (y: 4.78 -> 4.18)
    b.slabWing([s * 8.4, 4.78, 4.25], [s * 8.4, 4.78, 0.55], [s * 19.0, 4.18, 2.95], [s * 19.0, 4.18, 1.25], 0.52, 0.20, C.AIR_SU_TOP, C.AIR_SU_BOT);
  }

  // 4 long slender Ivchenko AI-20 turboprop nacelles mounted IN-LINE/ABOVE the wing + 4-bladed props
  for (const ex of [-9.8, -4.8, 4.8, 9.8]) {
    const ey = Math.abs(ex) > 7 ? 4.76 : 4.88;
    b.loftZ([
      { z: -0.1, cx: ex, cy: ey,        rx: 0.40, ry: 0.42 },
      { z:  2.4, cx: ex, cy: ey + 0.05, rx: 0.56, ry: 0.62 },
      { z:  5.8, cx: ex, cy: ey + 0.05, rx: 0.52, ry: 0.56 },
      { z:  6.8, cx: ex, cy: ey + 0.02, rx: 0.34, ry: 0.34 },
    ], 8, C.AIR_SU_BOT, true, true);
    addProp4(b, ex, ey + 0.02, 6.86, 2.15, ex > 0 ? 0.20 : 0.65);
  }

  // Tall broad angular vertical tail fin (y = 4.2 .. 10.53 m) + long dorsal fillet + dihedral tailplanes
  b.finPanel([4.35, -9.8], [4.05, -16.1], [10.53, -13.6], [10.53, -16.4], 0.54, 0.22, C.AIR_SU_TOP);
  b.finPanel([4.65, -5.8], [4.35, -10.0], [5.95, -10.4], [4.35, -10.4], 0.42, 0.22, C.AIR_SU_BOT);
  for (const s of [-1, 1]) {
    b.slabWing([s * 0.55, 4.12, -12.6], [s * 0.55, 4.12, -16.0], [s * 7.2, 4.68, -14.1], [s * 7.2, 4.68, -16.1], 0.38, 0.16, C.AIR_SU_TOP, C.AIR_SU_BOT);
  }

  // Side main landing gear fairings + 4-wheel main bogies touching y = 0
  for (const s of [-1, 1]) {
    b.loftZ([
      { z: -1.8, cx: s * 2.08, cy: 1.82, rx: 0.26, ry: 0.34 },
      { z:  0.0, cx: s * 2.08, cy: 1.82, rx: 0.64, ry: 0.74 },
      { z:  4.6, cx: s * 2.08, cy: 1.82, rx: 0.64, ry: 0.74 },
      { z:  6.4, cx: s * 2.08, cy: 1.82, rx: 0.24, ry: 0.32 },
    ], 6, C.AIR_SU_BOT, true, true);
    for (const wz of [1.25, 2.85]) {
      b.box(s * 2.12, 0.62, wz, 0.20, 0.92, 0.22, C.STEEL_L, true);
      b.cylX(s * 2.12, 0.62, wz, 0.62, 0.62, 0.46, 8, C.RUBBER, true, true);
    }
  }
  // Twin nose landing gear touching y = 0
  b.box(0, 0.46, 12.6, 0.22, 1.18, 0.24, C.STEEL_L, true);
  b.cylX(-0.28, 0.46, 12.6, 0.46, 0.46, 0.22, 8, C.RUBBER, true, true);
  b.cylX( 0.28, 0.46, 12.6, 0.46, 0.46, 0.22, 8, C.RUBBER, true, true);
  return b.finish();
}

// 13. C130_PARKED_WRECK — Burned, broken C-130 fuselage lying on the ground (<= 700 tris)
function buildC130Wreck(b) {
  // Scorched ash & debris ground mound (strictly y >= 0)
  b.cylY(0, 0, 0.5, 11.8, 9.4, 0.22, 12, C.SCORCH, true, false, C.CHAR_BLK);
  b.cylY(-2.0, 0, 2.5, 6.2, 3.8, 0.42, 8, C.CHAR_ASH, true, false, C.CHAR_BLK);

  // Forward broken charred fuselage resting on its belly (z: -1.6 .. +12.8, strictly >= 0)
  b.loftZ([
    { z: -1.6, cy: 1.62, rx: 1.95, ry: 1.52, hex: C.CHAR_BLK },
    { z:  2.2, cy: 1.72, rx: 2.08, ry: 1.68, hex: C.CHAR_ASH },
    { z:  6.2, cy: 1.74, rx: 2.08, ry: 1.70, hex: C.CHAR_ASH },
    { z:  9.2, cy: 1.64, rx: 1.85, ry: 1.55, hex: C.AIR_GRY_D },
    { z: 11.4, cy: 1.32, rx: 1.20, ry: 1.05, hex: C.CHAR_BLK },
    { z: 12.8, cy: 1.18, rx: 0.45, ry: 0.40, hex: C.CHAR_BLK },
  ], 10, C.CHAR_ASH, true, true);
  // Melted/charred cockpit glazing frame + broken nose wheel tire on ground
  b.rotBox(0, 2.40, 10.1, 2.0, 0.60, 1.2, 0.42, 0, 0, C.SCORCH);
  b.cylX(-0.9, 0.44, 11.8, 0.44, 0.44, 0.26, 8, C.RUBBER, true, true);

  // Rear snapped tapered round tail fuselage skewed off to +X and resting solidly on ground
  b.loftZ([
    { z: -13.2, cx: 3.1, cy: 1.55, rx: 0.36, ry: 0.42, hex: C.CHAR_BLK },
    { z: -10.4, cx: 2.5, cy: 1.48, rx: 1.02, ry: 1.12, hex: C.AIR_GRY_D },
    { z:  -6.4, cx: 1.7, cy: 1.52, rx: 1.58, ry: 1.48, hex: C.CHAR_ASH },
    { z:  -2.6, cx: 0.9, cy: 1.52, rx: 1.82, ry: 1.50, hex: C.CHAR_BLK },
  ], 8, C.CHAR_ASH, true, true);
  // Tapered broken vertical tail fin (swept, sheared off near mid-height) + bent horizontal stabilizer
  b.finPanel([2.4, -7.8], [2.1, -12.6], [6.4, -10.8], [6.4, -12.8], 0.48, 0.22, C.AIR_GRY_D, 2.7);
  b.slabWing([2.2, 2.15, -10.2], [2.2, 2.15, -12.8], [-3.8, 1.15, -11.4], [-3.8, 1.15, -13.0], 0.34, 0.16, C.CHAR_ASH, C.CHAR_BLK);

  // Collapsed/drooping left (-X) wing lying across the ground with 2 charred engine nacelles & bent prop blades
  b.slabWing([-1.2, 2.85, 4.0], [-1.2, 2.85, -0.2], [-15.2, 0.65, 2.6], [-15.2, 0.65, 0.4], 0.62, 0.24, C.CHAR_BLK, C.CHAR_ASH);
  b.cylZ(-5.2, 1.95, 3.6, 0.56, 0.44, 4.6, 8, C.CHAR_RUST, true, true);
  b.rotBox(-5.2, 2.55, 5.95, 1.85, 0.20, 0.06, 0.15, 0.25, 0.65, C.PROP_BLK);
  b.rotBox(-5.9, 1.45, 5.95, 1.45, 0.20, 0.06, -0.10, -0.20, -0.80, C.PROP_BLK);
  b.cylZ(-10.0, 1.22, 3.2, 0.52, 0.40, 4.2, 8, C.CHAR_BLK, true, true);
  b.rotBox(-10.0, 1.85, 5.35, 1.65, 0.18, 0.06, 0.12, 0.18, 0.42, C.PROP_BLK);
  // Torn-off short right (+X) wing stub + detached burnt nacelle & charred tire lying beside fuselage
  b.slabWing([1.2, 2.85, 4.0], [1.2, 2.85, -0.2], [7.2, 1.75, 3.4], [7.2, 1.75, 0.6], 0.62, 0.34, C.AIR_GRY_D, C.CHAR_BLK);
  b.rotBox(6.8, 0.55, 6.2, 1.15, 0.95, 3.8, 0.02, 0.48, 0.10, C.CHAR_RUST, C.CHAR_BLK);
  b.cylY(4.4, 0.04, 3.2, 0.64, 0.64, 0.42, 8, C.RUBBER, true, false);

  // Scattered burned aluminum skin panels, charred frames & debris chunks (all y >= 0.02)
  const chunks = [
    [-4.2, 0.22,  7.6, 2.4, 0.18, 1.6,  0.35],
    [ 4.6, 0.25,  1.2, 2.8, 0.22, 1.4, -0.52],
    [-6.5, 0.20, -4.5, 2.2, 0.16, 1.5,  0.80],
    [ 5.8, 0.24, -5.2, 2.6, 0.20, 1.8, -0.20],
    [-2.4, 0.26, -3.4, 1.8, 0.36, 2.2,  0.40],
    [ 1.2, 0.20,  8.8, 1.6, 0.16, 1.2, -0.65],
    [-8.8, 0.22,  0.4, 2.6, 0.18, 1.3,  0.18],
    [ 8.2, 0.24, -1.6, 2.2, 0.20, 1.5, -0.70],
    [-1.2, 0.26, -7.8, 2.1, 0.22, 1.4,  0.48],
    [ 3.8, 0.22,  8.4, 1.9, 0.18, 1.3, -0.30],
  ];
  for (let i = 0; i < chunks.length; i++) {
    const [x, y, z, w, h, d, ry] = chunks[i];
    b.rotBox(x, y, z, w, h, d, 0.05, ry, 0.04 * (i % 2 ? 1 : -1), i % 2 === 0 ? C.CHAR_BLK : C.CHAR_RUST);
  }
  return b.finish();
}

// 14. AN12_PARKED_WRECK — Burned, broken An-12 fuselage lying on the ground (<= 700 tris)
function buildAn12Wreck(b) {
  // Scorched ash & debris ground mound (strictly y >= 0)
  b.cylY(0, 0, -0.5, 12.0, 9.6, 0.22, 12, C.SCORCH, true, false, C.CHAR_BLK);
  b.cylY(2.0, 0, 1.8, 6.0, 3.6, 0.40, 8, C.CHAR_ASH, true, false, C.CHAR_BLK);

  // Main rear/mid charred fuselage lying tilted on belly (z: -14.8 .. +3.8, strictly >= 0)
  b.loftZ([
    { z: -14.8, cy: 1.95, rx: 0.42, ry: 0.44, hex: C.CHAR_BLK },
    { z: -11.5, cy: 1.72, rx: 1.05, ry: 1.15, hex: C.AIR_SU_BOT },
    { z: -6.5,  cy: 1.68, rx: 1.82, ry: 1.60, hex: C.CHAR_ASH },
    { z: -1.5,  cy: 1.70, rx: 1.95, ry: 1.65, hex: C.CHAR_ASH },
    { z:  3.8,  cy: 1.68, rx: 1.95, ry: 1.62, hex: C.CHAR_BLK },
  ], 10, C.CHAR_ASH, true, true);

  // Snapped forward cockpit/navigator nose section lofted as a broken cylinder skewed to -X, resting on y = 0
  b.loftZ([
    { z:  4.6, cx: -0.9, cy: 1.54, rx: 1.86, ry: 1.50, hex: C.CHAR_BLK },
    { z:  8.2, cx: -1.8, cy: 1.48, rx: 1.72, ry: 1.44, hex: C.AIR_SU_TOP },
    { z: 11.4, cx: -2.6, cy: 1.24, rx: 1.26, ry: 1.18, hex: C.AIR_SU_TOP },
    { z: 13.4, cx: -3.1, cy: 0.92, rx: 0.72, ry: 0.72, hex: C.SCORCH },
    { z: 14.3, cx: -3.3, cy: 0.78, rx: 0.24, ry: 0.24, hex: C.SCORCH },
  ], 8, C.AIR_SU_TOP, true, true);
  b.rotBox(-2.1, 2.38, 9.8, 1.8, 0.56, 1.15, 0.36, 0.24, 0, C.SCORCH);

  // Tapered angular An-12 vertical tail fin (sheared) + bent right horizontal stabilizer
  b.finPanel([2.4, -9.2], [2.1, -14.4], [6.8, -12.4], [6.8, -14.6], 0.46, 0.20, C.AIR_SU_BOT, 0.0);
  b.slabWing([0.4, 2.20, -11.6], [0.4, 2.20, -14.4], [6.2, 1.15, -12.8], [6.2, 1.15, -14.5], 0.32, 0.14, C.CHAR_ASH, C.CHAR_BLK);

  // Collapsed drooping right (+X) An-12 wing touching ground + 2 charred in-line engine nacelles & bent props
  b.slabWing([1.2, 2.90, 3.2], [1.2, 2.90, -0.6], [15.4, 0.55, 1.8], [15.4, 0.55, -0.2], 0.58, 0.22, C.CHAR_BLK, C.AIR_SU_BOT);
  b.cylZ(5.2, 2.35, 3.1, 0.52, 0.40, 4.8, 8, C.CHAR_RUST, true, true);
  b.rotBox(5.2, 2.95, 5.55, 1.85, 0.20, 0.06, 0.12, -0.20, -0.62, C.PROP_BLK);
  b.rotBox(5.9, 1.85, 5.55, 1.45, 0.20, 0.06, -0.10, 0.18, 0.78, C.PROP_BLK);
  b.cylZ(9.8, 1.58, 2.8, 0.48, 0.38, 4.4, 8, C.CHAR_BLK, true, true);
  b.rotBox(9.8, 2.15, 5.05, 1.60, 0.18, 0.06, 0.10, -0.15, -0.45, C.PROP_BLK);
  // Broken short left (-X) wing stub + torn engine & charred tire lying forward
  b.slabWing([-1.2, 2.90, 3.2], [-1.2, 2.90, -0.6], [-6.8, 1.85, 2.6], [-6.8, 1.85, 0.0], 0.58, 0.32, C.AIR_SU_TOP, C.CHAR_BLK);
  b.rotBox(-6.5, 0.54, 5.4, 1.1, 0.92, 4.0, 0.02, -0.45, -0.10, C.CHAR_RUST, C.CHAR_BLK);
  b.cylY(-4.6, 0.04, 2.8, 0.60, 0.60, 0.40, 8, C.RUBBER, true, false);

  // Scattered burnt wreckage & wing skin chunks (all y >= 0.02)
  const chunks = [
    [ 4.4, 0.22,  7.4, 2.5, 0.18, 1.6, -0.40],
    [-4.8, 0.24,  1.6, 2.6, 0.20, 1.5,  0.55],
    [ 6.2, 0.20, -4.8, 2.4, 0.16, 1.5, -0.75],
    [-5.4, 0.24, -6.2, 2.5, 0.20, 1.7,  0.25],
    [ 2.2, 0.26,  4.8, 1.9, 0.36, 2.0, -0.35],
    [-1.4, 0.20, -9.2, 1.8, 0.18, 1.3,  0.60],
    [ 8.6, 0.22, -0.8, 2.4, 0.18, 1.4, -0.22],
    [-8.0, 0.24, -2.2, 2.3, 0.20, 1.5,  0.68],
    [ 1.6, 0.26, -8.4, 2.0, 0.22, 1.4, -0.45],
    [-3.6, 0.22,  7.8, 1.8, 0.18, 1.3,  0.32],
    [ 5.6, 0.22,  2.8, 2.0, 0.18, 1.4,  0.15],
  ];
  for (let i = 0; i < chunks.length; i++) {
    const [x, y, z, w, h, d, ry] = chunks[i];
    b.rotBox(x, y, z, w, h, d, 0.05, ry, 0.04 * (i % 2 ? 1 : -1), i % 2 === 0 ? C.CHAR_BLK : C.CHAR_RUST);
  }
  return b.finish();
}

// ---------------------------------------------------------------------------
// PART 3: ARMY CAMP AND VALLEY
// ---------------------------------------------------------------------------

// 15. BARRACKS_NO — Long two-storey Norwegian army camp barracks (Setermoen/Skjold 1960s–80s, <= 300 tris)
//     UNSURE: standard Norwegian battalion barracks vary ~28–40 m long; modelled at 32 m x 11.4 m x 9.3 m ridge.
function buildBarracksNo(b) {
  // High concrete basement plinth (typical northern Norway frost foundation, y = 0..1.05)
  b.box(0, 0, 0, 32.4, 1.05, 11.8, C.CONC_D, true);
  // Two-storey timber-clad main body (y = 1.05..6.55)
  b.box(0, 1.05, 0, 32.0, 5.5, 11.4, C.BARRACKS_W, true);
  // Subtle horizontal belt trim between ground & upper floors
  b.box(0, 3.72, 0, 32.2, 0.18, 11.6, C.BARRACKS_D, true);
  // Pitched dark slate/sheet-metal gable roof (ridge along X, y = 6.55..9.35)
  b.gableRoof(0, 6.55, 0, 32.0, 2.8, 11.4, C.ROOF_SLATE, C.BARRACKS_W, 'x', 0.55);

  // Two twin entrance porches with concrete steps, support posts, pitched hoods & recessed wooden doors on +Z
  for (const px of [-8.2, 8.2]) {
    b.box(px, 0, 6.55, 3.4, 0.95, 1.7, C.CONC, true, C.CONC_L);
    b.box(px, 0, 7.6, 3.0, 0.45, 0.65, C.CONC_L, true);
    b.box(px, 0.95, 6.1, 2.8, 2.65, 0.85, C.BARRACKS_D, true);
    b.box(px - 1.45, 0.95, 7.15, 0.18, 2.65, 0.18, C.WOOD_D, true);
    b.box(px + 1.45, 0.95, 7.15, 0.18, 2.65, 0.18, C.WOOD_D, true);
    b.gableRoof(px, 3.6, 6.45, 3.4, 0.72, 1.65, C.ROOF_SLATE, C.BARRACKS_D, 'z', 0.18);
    b.faceQuad(px, 1.05, 6.53, 1.45, 2.2, '+z', C.WOOD_D);
  }

  // Two brick/concrete heating chimneys rising above roof ridge + basement vents
  b.box(-7.5, 8.2, -1.6, 1.05, 2.15, 1.05, C.CONC_D, true, C.STEEL_D);
  b.box( 7.5, 8.2, -1.6, 1.05, 2.15, 1.05, C.CONC_D, true, C.STEEL_D);
  b.windowGrid(0, 0.35, 5.9, 26.0, 1.0, 6, 1, '+z', 0.85, 0.42, C.STEEL_D);

  // Regular barracks window grids: +Z front, -Z back, and +/-X gable ends
  b.windowGrid(0, 4.35, 5.7, 27.6, 2.4, 10, 1, '+z', 1.35, 1.45, C.GLASS);
  for (const wx of [-13.8, -11.4, -4.6, -1.8, 1.8, 4.6, 11.4, 13.8]) {
    b.faceQuad(wx, 1.65, 5.7, 1.35, 1.45, '+z', C.GLASS);
  }
  b.windowGrid(0, 1.65, -5.7, 27.6, 2.7, 10, 2, '-z', 1.35, 1.45, C.GLASS);
  b.windowGrid( 16.0, 1.65, 0, 6.8, 2.7, 3, 2, '+x', 1.30, 1.45, C.GLASS);
  b.windowGrid(-16.0, 1.65, 0, 6.8, 2.7, 3, 2, '-x', 1.30, 1.45, C.GLASS);
  // Gable attic vents
  b.faceQuad( 16.0, 7.1, 0, 1.1, 0.9, '+x', C.GLASS);
  b.faceQuad(-16.0, 7.1, 0, 1.1, 0.9, '-x', C.GLASS);
  return b.finish();
}

// 15b. BARRACKS_NO_FAR — Distant LOD for Norwegian barracks (<= 40 tris)
function buildBarracksNoFar(b) {
  b.box(0, 0, 0, 32.2, 1.05, 11.6, C.CONC_D, true);              // 10 tris
  b.box(0, 1.05, 0, 32.0, 5.5, 11.4, C.BARRACKS_W, true);       // 10 tris
  b.gableRoof(0, 6.55, 0, 32.0, 2.8, 11.4, C.ROOF_SLATE, C.BARRACKS_W, 'x', 0.45); // 6 tris
  b.box(-8.2, 0, 6.2, 3.0, 3.5, 1.1, C.BARRACKS_D, true);       // 10 tris -> 36 tris!
  return b.finish();
}

// 16. GARAGE_ARMY — Row of 5 military vehicle garages (motor pool, <= 260 tris)
function buildGarageArmy(b) {
  // Concrete plinth + 5-bay concrete/corrugated-steel motor pool building (28 m x 12 m x 4.9 m)
  b.box(0, 0, 0, 28.4, 0.35, 12.4, C.CONC_D, true);
  b.box(0, 0.35, 0, 28.0, 4.45, 12.0, C.CLAD_GRY, true);
  // Low-pitched industrial gable roof (ridge along X, y = 4.8..6.15)
  b.gableRoof(0, 4.8, 0, 28.0, 1.35, 12.0, C.ROOF_TIN_D, C.CLAD_D, 'x', 0.45);

  // Concrete apron strip in front of bays (+Z)
  b.box(0, 0, 7.2, 27.6, 0.10, 2.4, C.CONC_L, true);

  // 5 tall vehicle bay doors facing +Z (muted olive-grey folding steel doors + concrete jambs)
  for (let i = 0; i < 5; i++) {
    const bx = -10.8 + i * 5.4;
    b.box(bx, 0.1, 6.02, 4.3, 3.95, 0.24, C.CONC_L, true);
    b.faceQuad(bx, 0.14, 6.14, 3.8, 3.7, '+z', C.ARMY_OD);
    b.faceQuad(bx, 2.75, 6.17, 3.3, 0.65, '+z', C.GLASS);
  }
  // Concrete pilasters between bays on front (+Z) and rear (-Z)
  for (let i = 0; i <= 5; i++) {
    const px = -13.5 + i * 5.4;
    b.box(px, 0.35, 6.08, 0.42, 4.35, 0.32, C.CONC, true);
  }

  // Rear (-Z) high workshop clerestory windows + side windows + personnel door on +X
  b.windowGrid(0, 2.65, -6.0, 22.0, 1.5, 6, 1, '-z', 2.4, 1.25, C.GLASS);
  b.windowGrid( 14.0, 2.65, 0, 7.2, 1.5, 3, 1, '+x', 1.8, 1.25, C.GLASS);
  b.windowGrid(-14.0, 2.65, 0, 7.2, 1.5, 3, 1, '-x', 1.8, 1.25, C.GLASS);
  b.faceQuad(14.0, 0.35, 3.4, 1.15, 2.15, '+x', C.STEEL_D);

  // 3 roof exhaust extractor vents along ridge
  for (const vx of [-8.0, 0, 8.0]) {
    b.box(vx, 5.95, 0, 1.1, 0.65, 1.1, C.STEEL_D, true, C.STEEL_L);
  }
  return b.finish();
}

// 16b. GARAGE_ARMY_FAR — Distant LOD for army vehicle garage row (<= 40 tris)
function buildGarageArmyFar(b) {
  b.box(0, 0, 0, 28.0, 4.8, 12.0, C.CLAD_GRY, true);            // 10 tris
  b.gableRoof(0, 4.8, 0, 28.0, 1.35, 12.0, C.ROOF_TIN_D, C.CLAD_D, 'x', 0.35); // 6 tris
  for (let i = 0; i < 5; i++) {
    b.faceQuad(-10.8 + i * 5.4, 0.15, 6.02, 3.8, 3.7, '+z', C.ARMY_OD); // 10 tris -> 26 tris!
  }
  b.box(0, 0, 7.1, 27.6, 0.10, 2.2, C.CONC_L, true);            // 10 tris -> 36 tris!
  return b.finish();
}

// 17. GATE_GUARD — Military camp/airfield entrance guard hut and boom barrier (<= 160 tris)
function buildGateGuard(b) {
  // Guard hut on -X side (x = -3.4, 3.4 m x 3.0 m x 3.0 m high)
  b.box(-3.4, 0, 0, 3.6, 0.28, 3.2, C.CONC_D, true);
  b.box(-3.4, 0.28, 0, 3.2, 2.55, 2.8, C.ARMY_OD, true);
  // Overhanging flat shelter roof with metal fascia
  b.box(-3.4, 2.82, 0.15, 4.1, 0.32, 3.7, C.STEEL_D, true, C.ROOF_TAR);
  // Wrap-around lookout windows (+Z, +X toward lane, -Z) + rear/left door
  b.faceQuad(-3.4, 1.25,  1.4, 2.5, 1.15, '+z', C.GLASS_L);
  b.faceQuad(-1.8, 1.25,  0.0, 2.1, 1.15, '+x', C.GLASS_L);
  b.faceQuad(-3.4, 1.25, -1.4, 2.1, 1.15, '-z', C.GLASS);
  b.faceQuad(-5.0, 0.28,  0.0, 0.95, 2.1, '-x', C.WOOD_D);
  // Roof warning light (4-sided) + comms whip
  b.cylY(-3.4, 3.14, 0.2, 0.14, 0.12, 0.24, 4, C.ORANGE_MUTE, true, false);
  b.cylY(-4.6, 3.14, -0.8, 0.04, 0.025, 2.2, 4, C.STEEL_L, true, true);

  // Boom barrier pivot stanchion on -X edge of road lane (x = -1.1) + rest post on +X (x = 4.6)
  b.box(-1.1, 0, 0.8, 0.65, 1.25, 0.55, C.CONC_L, true, C.STEEL_D);
  b.box( 4.6, 0, 0.8, 0.26, 1.10, 0.26, C.STEEL_D, true, C.STEEL_L);
  // Counterweight block on -X side of pivot
  b.box(-2.05, 0.88, 0.8, 0.85, 0.42, 0.36, C.STEEL_D, true);
  // Lowered horizontal boom barrier arm across roadway (6 alternating red/white striped segments)
  for (let i = 0; i < 6; i++) {
    const sx = -1.1 + 0.52 + i * 0.96;
    b.box(sx, 0.98, 0.8, 0.96, 0.14, 0.10, i % 2 === 0 ? C.DOOR_RED : C.WHITE_MUTE, true);
  }
  // Concrete security kerb under hut & pivot
  b.box(-3.0, 0, 0.2, 4.8, 0.14, 4.0, C.CONC, true);
  return b.finish();
}

// 18. AMMO_BUNKER — Earth-covered concrete ammunition igloo with heavy steel blast doors (<= 160 tris)
function buildAmmoBunker(b) {
  // Concrete loading apron slab in front (+Z)
  b.box(0, 0, 7.6, 11.4, 0.10, 3.4, C.CONC_L, true);
  // Thick reinforced concrete front headwall (11.6 m wide x 4.4 m tall) + coping + side wing walls
  b.box(0, 0, 5.7, 11.6, 4.35, 0.75, C.CONC, true, C.CONC_L);
  b.box(0, 4.35, 5.7, 12.0, 0.28, 0.95, C.CONC_L, true);
  b.box(-6.4, 0, 6.2, 1.4, 2.6, 1.8, C.CONC_D, true, C.CONC_L);
  b.box( 6.4, 0, 6.2, 1.4, 2.6, 1.8, C.CONC_D, true, C.CONC_L);

  // Recessed heavy double steel blast doors on +Z headwall + concrete lintel hood + bollards
  b.box(0, 3.25, 6.3, 4.8, 0.45, 0.75, C.CONC_D, true, C.CONC_L);
  b.faceQuad(-1.05, 0.12, 6.08, 1.95, 3.05, '+z', C.BLAST_DOOR);
  b.faceQuad( 1.05, 0.12, 6.08, 1.95, 3.05, '+z', C.BLAST_DOOR);
  b.faceQuad( 0.0,  0.12, 6.11, 0.10, 3.05, '+z', C.STEEL_D);
  b.box(-3.2, 0.1, 6.65, 0.24, 0.95, 0.24, C.YELLOW_MUTE, true);
  b.box( 3.2, 0.1, 6.65, 0.24, 0.95, 0.24, C.YELLOW_MUTE, true);

  // Earth-covered arched igloo mound behind the headwall (6-segment arched turf/earth profile along Z, NO snow)
  const nArc = 6;
  const rx = 7.6, ry = 4.65;
  const zF = 5.45, zMid = -4.2, zRear = -8.6;
  for (let i = 0; i < nArc; i++) {
    const a0 = (i / nArc) * Math.PI, a1 = ((i + 1) / nArc) * Math.PI;
    const x0 = Math.cos(a0) * rx, y0 = Math.sin(a0) * ry;
    const x1 = Math.cos(a1) * rx, y1 = Math.sin(a1) * ry;
    const hex = (i >= 1 && i <= 4) ? C.GRASS_AUT : C.EARTH;
    b.quad([x0, y0, zF], [x0, y0, zMid], [x1, y1, zMid], [x1, y1, zF], hex);
    // Tapered rear earth embankment sloping all the way down to y = 0 along ground curve
    const xb0 = Math.cos(a0) * rx, zb0 = zMid - Math.sin(a0) * (zMid - zRear);
    const xb1 = Math.cos(a1) * rx, zb1 = zMid - Math.sin(a1) * (zMid - zRear);
    b.quad([x0, y0, zMid], [xb0, 0, zb0], [xb1, 0, zb1], [x1, y1, zMid], C.EARTH);
    b.tri([0, 0.5, zF], [x0, y0, zF], [x1, y1, zF], C.EARTH_D);
  }

  // Concrete & steel blast-protected breather vent stack protruding from mound top + lightning rod
  b.box(0, 4.15, -3.4, 1.05, 1.35, 1.05, C.CONC_D, true, C.STEEL_D);
  b.box(0, 5.45, -3.4, 1.35, 0.25, 1.35, C.STEEL, true, C.STEEL_L);
  b.cylY(0, 4.60, 5.7, 0.05, 0.025, 2.2, 4, C.STEEL_L, true, true);
  return b.finish();
}

// 19. FUEL_TRUCK — 1985 NATO/Norwegian 6x4 airfield aviation fuel tanker (Scania/Volvo style, <= 700 tris)
function buildFuelTruck(b) {
  // Chassis frame rails (z: -4.4 .. +4.5, ~9.0 m long, deck at y = 1.05)
  b.box(0, 0.85, -0.05, 2.15, 0.28, 8.8, C.STEEL_D, true);
  // Heavy front steel bumper + tow hooks + headlights (+Z)
  b.box(0, 0.58, 4.48, 2.48, 0.38, 0.34, C.STEEL_D, true, C.STEEL);
  b.faceQuad(-0.88, 0.66, 4.65, 0.36, 0.22, '+z', C.WHITE_MUTE);
  b.faceQuad( 0.88, 0.66, 4.65, 0.36, 0.22, '+z', C.WHITE_MUTE);

  // 3 axles (6 rubber wheels touching y = 0, r = 0.54, 8-sided)
  const axles = [-3.15, -1.75, 2.85];
  for (const wz of axles) {
    b.cylX(0, 0.54, wz, 0.11, 0.11, 2.2, 4, C.STEEL_D, false, false);
    const wThick = wz < 0 ? 0.52 : 0.36;
    for (const sx of [-1, 1]) {
      b.cylX(sx * 1.12, 0.54, wz, 0.54, 0.54, wThick, 8, C.RUBBER, true, true);
    }
  }
  // Wheel arch mudguards over tandem rear wheels & front wheels
  for (const sx of [-1, 1]) {
    b.box(sx * 1.15, 1.14, -2.45, 0.58, 0.08, 2.85, C.STEEL_D, true);
    b.box(sx * 1.18, 1.16,  2.85, 0.42, 0.08, 1.25, C.ARMY_OD_D, true);
  }

  // Forward-control 1980s European cab (Scania/Volvo style, z: +2.05 .. +4.42, y: 1.05..2.92)
  b.box(0, 1.05, 3.22, 2.42, 1.82, 2.35, C.ARMY_OD, true, C.ARMY_OD_L);
  // Sloped front cab visor & windscreen + side windows + radiator grille
  b.faceQuad(0, 1.98, 4.40, 2.12, 0.72, '+z', C.GLASS_L);
  b.faceQuad(0, 1.12, 4.40, 1.85, 0.68, '+z', C.STEEL_D);
  b.box(0, 2.78, 4.48, 2.34, 0.14, 0.24, C.ARMY_OD_D, true);
  for (const sx of [-1, 1]) {
    b.faceQuad(sx * 1.21, 1.98, 3.55, 1.15, 0.68, sx > 0 ? '+x' : '-x', C.GLASS_L);
    // Wing mirror bracket
    b.box(sx * 1.38, 2.25, 4.18, 0.28, 0.05, 0.05, C.STEEL_D, true);
    b.box(sx * 1.48, 2.02, 4.18, 0.06, 0.36, 0.16, C.STEEL_D, true);
  }
  // Cab roof amber beacon & vertical exhaust stack behind cab
  b.cylY(0, 2.88, 3.45, 0.12, 0.10, 0.22, 6, C.YELLOW_MUTE, true, false);
  b.cylY(-1.05, 1.2, 1.88, 0.08, 0.08, 1.85, 6, C.STEEL_D, true, false);

  // Large elliptical horizontal aviation fuel tank barrel (z: -3.75 .. +1.65, 12-sided loft)
  b.loftZ([
    { z: -3.78, cy: 2.08, rx: 1.02, ry: 0.72, hex: C.ARMY_OD_D },
    { z: -3.55, cy: 2.08, rx: 1.22, ry: 0.88, hex: C.ARMY_OD },
    { z:  1.45, cy: 2.08, rx: 1.22, ry: 0.88, hex: C.ARMY_OD },
    { z:  1.68, cy: 2.08, rx: 1.02, ry: 0.72, hex: C.ARMY_OD_D },
  ], 12, C.ARMY_OD, true, true);
  // Subtle muted yellow fuel-hazard band around rear of tank + 3 top manhole domes & catwalk
  b.box(0, 2.94, -1.05, 1.15, 0.08, 4.8, C.STEEL, true, C.STEEL_L);
  for (const mz of [-2.6, -1.05, 0.5]) {
    b.cylY(0, 2.96, mz, 0.28, 0.26, 0.24, 6, C.STEEL_L, true, false);
  }
  // Side hose-storage tubes & saddle cradles under tank
  for (const sx of [-1, 1]) {
    b.cylZ(sx * 1.18, 1.38, -1.05, 0.14, 0.14, 4.6, 6, C.STEEL, true, true);
    b.box(sx * 0.92, 1.08, 0.55, 0.34, 0.42, 0.95, C.STEEL_D, true); // side fuel/battery box
  }
  // Rear pump & hose-reel cabinet (z: -4.45 .. -3.75) + rear safety bumper + ladder
  b.box(0, 1.08, -4.12, 2.18, 1.52, 0.72, C.ARMY_OD_D, true, C.STEEL);
  b.faceQuad(0, 1.25, -4.48, 1.65, 1.15, '-z', C.STEEL_D);
  b.box(0, 0.58, -4.52, 2.38, 0.28, 0.22, C.YELLOW_MUTE, true);
  return b.finish();
}

// 20. FIRE_TRUCK_FIELD — 1985 6x6 airfield crash tender / foam fire truck (<= 800 tris)
function buildFireTruckField(b) {
  // Wide heavy 6x6 crash tender chassis (z: -4.8 .. +4.8, ~9.6 m long, 2.8 m wide)
  b.box(0, 0.78, 0, 2.48, 0.34, 9.4, C.STEEL_D, true);
  // Heavy front bumper + front bumper foam monitor turret (+Z)
  b.box(0, 0.58, 4.78, 2.80, 0.46, 0.42, C.STEEL_D, true, C.WHITE_MUTE);
  b.cylY(0, 1.04, 4.82, 0.14, 0.12, 0.26, 6, C.STEEL_L, true, false);
  b.cylZ(0, 1.24, 5.08, 0.07, 0.05, 0.52, 6, C.STEEL_L, true, true);
  b.faceQuad(-1.05, 0.68, 4.99, 0.38, 0.24, '+z', C.WHITE_MUTE);
  b.faceQuad( 1.05, 0.68, 4.99, 0.38, 0.24, '+z', C.WHITE_MUTE);

  // 6 large off-road flotation tires (r = 0.62, touching y = 0) + hubs
  for (const wz of [-3.35, -1.75, 2.95]) {
    b.cylX(0, 0.62, wz, 0.12, 0.12, 2.45, 6, C.STEEL_D, false, false);
    for (const sx of [-1, 1]) {
      b.cylX(sx * 1.24, 0.62, wz, 0.62, 0.62, 0.46, 10, C.RUBBER, true, true);
      b.cylX(sx * 1.48, 0.62, wz, 0.28, 0.28, 0.08, 6, C.STEEL_L, true, true);
    }
  }

  // Forward panoramic crash-tender cab (sloped armored-look nose, muted airfield red-oxide)
  b.box(0, 1.12, 3.25, 2.74, 1.18, 2.85, C.DOOR_RED, true);
  b.frustumBox(0, 2.30, 3.12, 2.74, 2.75, 2.52, 2.15, 0.92, C.DOOR_RED, true, C.DOOR_RED_D);
  // Huge panoramic front windscreen + angled side cab windows
  b.rotBox(0, 2.70, 4.38, 2.38, 0.80, 0.10, -0.34, 0, 0, C.GLASS_L);
  for (const sx of [-1, 1]) {
    b.faceQuad(sx * 1.37, 2.34, 3.25, 1.95, 0.72, sx > 0 ? '+x' : '-x', C.GLASS_L);
    b.faceQuad(sx * 1.38, 1.32, 3.25, 1.25, 0.24, sx > 0 ? '+x' : '-x', C.WHITE_MUTE);
  }
  b.faceQuad(0, 1.26, 4.68, 2.48, 0.24, '+z', C.WHITE_MUTE); // front white safety stripe

  // High-capacity water/foam tank & equipment superstructure (z: -4.65 .. +1.85, y: 1.12..3.25)
  b.box(0, 1.12, -1.42, 2.76, 2.14, 6.45, C.DOOR_RED, true, C.STEEL_L);
  // Side roller-shutter equipment lockers (3 per side) + white safety stripe
  for (const sx of [-1, 1]) {
    for (const lz of [-3.55, -1.42, 0.72]) {
      b.faceQuad(sx * 1.39, 1.32, lz, 1.65, 1.48, sx > 0 ? '+x' : '-x', C.STEEL_L);
    }
    b.box(sx * 1.40, 2.92, -1.42, 0.06, 0.22, 6.45, C.WHITE_MUTE, true);
  }
  // Rear engine radiator grille, rear bumper, and access ladder (-Z)
  b.faceQuad(0, 1.35, -4.65, 2.15, 1.55, '-z', C.STEEL_D);
  b.box(0, 0.58, -4.78, 2.74, 0.34, 0.26, C.STEEL_D, true, C.WHITE_MUTE);
  b.box(0.88, 1.12, -4.72, 0.06, 2.25, 0.08, C.STEEL_L, true);
  b.box(1.22, 1.12, -4.72, 0.06, 2.25, 0.08, C.STEEL_L, true);

  // Rooftop high-output foam/water monitor turret cannon atop cab roof (signature crash-tender feature!)
  b.cylY(0, 3.22, 3.15, 0.34, 0.28, 0.38, 8, C.STEEL_D, true, false);
  b.box(0, 3.56, 3.15, 0.42, 0.36, 0.55, C.STEEL, true, C.STEEL_L);
  b.tube([0, 3.74, 3.20], [0, 4.02, 4.45], 0.11, 0.08, 8, C.STEEL_L, true, true);
  // Roof lightbar + twin rescue ladders stowed on tank roof
  b.box(0, 3.24, 3.95, 1.85, 0.20, 0.24, C.ORANGE_MUTE, true);
  b.box(-0.92, 3.28, -1.55, 0.46, 0.16, 5.4, C.STEEL_L, true);
  b.box( 0.92, 3.28, -1.55, 0.46, 0.16, 5.4, C.STEEL_L, true);
  // Roof tank filler hatch domes
  b.cylY(0, 3.26, -0.6, 0.32, 0.30, 0.22, 6, C.DOOR_RED_D, true, false);
  b.cylY(0, 3.26, -2.5, 0.32, 0.30, 0.22, 6, C.DOOR_RED_D, true, false);
  return b.finish();
}

// 21. TIMBER_STACK — Stacked felled Norwegian spruce/pine logs on cross-skids (<= 90 tris)
function buildTimberStack(b) {
  // 2 ground cross-skid bearer logs along Z (touching y = 0)
  b.box(-1.65, 0, 0, 0.22, 0.16, 2.4, C.WOOD_D, true); // 10 tris
  b.box( 1.65, 0, 0, 0.22, 0.16, 2.4, C.WOOD_D, true); // 10 tris -> 20 tris
  // 3 stacked rows of 4-sided timber logs along X (total 6 logs: 3 bottom + 2 mid + 1 top = 6 * 12? Wait: cylX 4-sided w/ caps = 8 + 4 + 4 = 16 -> 6 * 16 = 96 > 90!)
  // Use 3-sided or 4-sided boxes! A box with skipBottom=false is 12 tris, skipBottom=true is 10 tris!
  // Let's use 4-sided cylX with cap0=true, cap1=true? Wait: box gives clean crisp flat-shaded logs (10 tris each with skipBottom=true, or let's use 5 logs * 12 = 60 tris? Let's count!):
  // 2 skids (20 tris) + 6 logs (4-sided box, skipBottom=true -> 6 * 10 = 60 tris? Wait: bottom of elevated logs might be seen from low angle, better use full 12 tris or 5 logs * 12 = 60 + 20 = 80 tris + 2 end-color quads? Even better: 4-sided cylX with 16 tris? No, 5 logs * 12 = 60 + 2 skids (16) = 76 tris + 2 end stakes? Let's make 6 logs as 5-sided? No, 6 full boxes = 72 tris, plus 2 skids (skipBottom = 20) -> 92 (over by 2!).
  // So 2 skids (skipBottom = 20 tris) + 5 full logs (5 * 12 = 60 tris: 3 bottom, 2 top) + 2 vertical end stakes (2 * 5? No, 3-sided cylY = 6 tris -> 2 * 6? Actually 4-sided cylY skipBottom+skipTop = 8 tris -> 1 side stake? Or 2 skids = 20, 6 logs with skipBottom=true on bottom row (3 * 10 = 30) and full on upper 3 logs (3 * 12 = 36) -> 20 + 30 + 36 = 86 tris <= 90!).
  const bottomLogs = [
    { z: -0.72, len: 4.8, r: 0.34, hex: C.WOOD },
    { z:  0.00, len: 5.0, r: 0.36, hex: C.WOOD_D },
    { z:  0.72, len: 4.7, r: 0.34, hex: C.WOOD },
  ];
  for (const l of bottomLogs) {
    b.box(0, 0.16, l.z, l.len, l.r * 1.7, l.r * 1.8, l.hex, true, C.WOOD); // 3 * 10 = 30 tris
  }
  const midLogs = [
    { z: -0.36, y: 0.74, len: 4.9, r: 0.34, hex: C.WOOD_D },
    { z:  0.38, y: 0.74, len: 4.6, r: 0.33, hex: C.WOOD },
  ];
  for (const l of midLogs) {
    b.box(0, l.y, l.z, l.len, l.r * 1.7, l.r * 1.8, l.hex, false, C.WOOD); // 2 * 12 = 24 tris
  }
  // Top ridge log
  b.box(0.08, 1.30, 0.0, 4.7, 0.56, 0.60, C.WOOD, false, C.WOOD_END); // 12 tris -> total 86 tris <= 90!
  return b.finish();
}

// 22. HAY_DRYING_RACK — Traditional Norwegian valley hesje (weathered poles, end braces, taut wires, <= 90 tris)
function buildHayDryingRack(b) {
  // 5 weathered vertical wooden poles along X (-4.0, -2.0, 0, +2.0, +4.0), h = 1.95 m (5 * 6 = 30 tris, 3-sided)
  for (const px of [-4.0, -2.0, 0, 2.0, 4.0]) {
    b.cylY(px, 0, 0, 0.055, 0.04, 1.95, 3, C.WOOD_GREY, true, true);
  }
  // Angled wooden end-braces (skråstøtter) at both ends anchoring the wire tension (2 * 6 = 12 tris)
  b.tube([-4.0, 1.62, 0], [-4.95, 0, 0], 0.045, 0.055, 3, C.WOOD_D);
  b.tube([ 4.0, 1.62, 0], [ 4.95, 0, 0], 0.045, 0.055, 3, C.WOOD_D);
  // 2 mid lateral stabilizer props leaning out in +/-Z (2 * 6 = 12 tris)
  b.tube([-2.0, 1.45, 0], [-2.0, 0,  0.72], 0.04, 0.05, 3, C.WOOD_GREY);
  b.tube([ 2.0, 1.45, 0], [ 2.0, 0, -0.72], 0.04, 0.05, 3, C.WOOD_GREY);
  // 4 horizontal galvanized wire strands strung between the 5 poles (y = 0.50, 0.90, 1.30, 1.70)
  // 4 * 6 = 24 tris (3-sided tubes) -> total = 30 + 12 + 12 + 24 = 78 tris!
  for (const wy of [0.50, 0.90, 1.30, 1.70]) {
    b.tube([-4.05, wy, 0.04], [4.05, wy, 0.04], 0.014, 0.014, 3, C.STEEL_L);
  }
  // Sparse autumn hay wisps / top ridge pole resting across top wire (10 tris -> 88 tris <= 90!)
  b.box(0, 1.74, 0, 8.2, 0.06, 0.07, C.WOOD, true);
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
  c130_parked: buildC130Parked,
  uh1_parked: buildUh1Parked,
  f16_parked: buildF16Parked,
  an12_parked: buildAn12Parked,
  c130_parked_wreck: buildC130Wreck,
  an12_parked_wreck: buildAn12Wreck,
  barracks_no: buildBarracksNo,
  barracks_no_far: buildBarracksNoFar,
  garage_army: buildGarageArmy,
  garage_army_far: buildGarageArmyFar,
  gate_guard: buildGateGuard,
  ammo_bunker: buildAmmoBunker,
  fuel_truck: buildFuelTruck,
  fire_truck_field: buildFireTruckField,
  timber_stack: buildTimberStack,
  hay_drying_rack: buildHayDryingRack,
};

export function buildAirfieldGeo(THREE, name) {
  const fn = BUILDERS[name];
  if (!fn) throw new Error(`Unknown airfield piece: ${name}`);
  return fn(makeBuilder(THREE));
}
