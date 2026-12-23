/* Arctic Norway scenery, villages, fjord road, airfield, boats and snow vehicles (Autumn Forge, November 1985).
   Contract: handoff/NEON_NORWAY_BRIEF.md. Preview in neon/norway.html.
   buildNorwayGeo(THREE, name) -> one BufferGeometry with position, normal, color (no uv), facing +z.
   Metres, y up, ground or waterline at y = 0, outward-wound faces, muted greyed 1985 Troms palette.
   Snow is NOT modelled here; neon/winter.js paints snow at runtime. */

export const NORWAY_LIMITS = {
  // Part 2: Villages (+ _far <= 40 for houses, barn, church)
  house_no_a: 240,
  house_no_a_far: 40,
  house_no_b: 240,
  house_no_b_far: 40,
  house_no_c: 240,
  house_no_c_far: 40,
  farm_barn_no: 280,
  farm_barn_no_far: 40,
  cabin: 160,
  rorbu: 260,
  boathouse: 160,
  fish_rack: 160,
  fish_plant: 300,
  church_no: 360,
  church_no_far: 40,
  school_no: 260,
  shop_no: 200,
  // Part 3: Fjord road and airfield
  road_tunnel: 260,
  snow_shed_12: 160,
  guard_stones_12: 60,
  road_marker: 12,
  bridge_fjord_12: 140,
  rock_wall_a: 260,
  rock_wall_b: 260,
  boulder_group: 120,
  aircraft_shelter_no: 300,
  field_tower: 260,
  runway_light: 16,
  radar_dome: 160,
  fuel_tank_buried: 90,
  power_mast: 90,
  ski_lift_no: 140,
  // Part 4: Boats and snow vehicles (hulls extend 2 m below y = 0)
  ferry_fjord: 800,
  coastal_steamer: 1100,
  trawler: 700,
  bv206: 800,
  snowmobile: 160,
  snow_blower_truck: 700,
  birch_low: 200,
  birch_low_far: 30,
};

export const NORWAY_NAMES = Object.keys(NORWAY_LIMITS);

// Muted, greyed November 1985 Troms / northern Norway palette (no bright saturation, no wall camo noise)
const C = {
  STONE: 0x676b6c,
  STONE_D: 0x4d5153,
  STONE_L: 0x7e8280,
  CONCRETE: 0x868985,
  CONCRETE_D: 0x656865,
  ROCK_A: 0x565b5e,
  ROCK_B: 0x454a4d,
  ROCK_C: 0x666a6b,
  TUNNEL_DARK: 0x16191c,
  WHITE_WALL: 0xc2c0b6,
  WHITE_TRIM: 0xc9c7be,
  WHITE_D: 0xa2a096,
  OCHRE_WALL: 0xb19557,
  OCHRE_D: 0x8e7642,
  RED_WALL: 0x75382e,
  RED_WALL_D: 0x592921,
  SHOP_WALL: 0x8d9596,
  SCHOOL_WALL: 0xb5ae9b,
  WOOD: 0x6b5845,
  WOOD_D: 0x4b3e31,
  WOOD_WET: 0x38322a,
  WOOD_GREY: 0x756f65,
  CABIN_LOG: 0x5c4635,
  ROOF_SLATE: 0x393e44,
  ROOF_SLATE_L: 0x4a5057,
  ROOF_TIN: 0x565e63,
  ROOF_TIN_D: 0x42494e,
  ROOF_RUST: 0x5d453b,
  BRICK: 0x744338,
  STEEL: 0x4b5156,
  STEEL_D: 0x2f3438,
  STEEL_L: 0x7a8084,
  GLASS: 0x233039,
  DOOR_D: 0x3b352f,
  DOOR_BLU: 0x3c4d57,
  DOOR_GRN: 0x3c4d41,
  BLAST_DOOR: 0x495148,
  RADOME: 0xbdbcb3,
  RADOME_D: 0xa2a29a,
  EARTH_D: 0x5b5548,
  ORANGE_MUTE: 0xa85532,
  AMBER_L: 0xb58a42,
  HULL_BLK: 0x24282c,
  HULL_BLU: 0x2e3f4d,
  HULL_RED: 0x6d352c,
  DECK_GRN: 0x4b5c50,
  LIFEBOAT: 0x9c5333,
  ARMY_OD: 0x4b543f,
  ARMY_OD_D: 0x373f2f,
  BIRCH_BARK: 0xb4b0a5,
  BIRCH_DARK: 0x69645a,
  BIRCH_TWIG: 0x4b423a,
  RUBBER: 0x252728,
  ASPHALT: 0x424548,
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

  function box(cx, y0, cz, sx, sy, sz, hex, skipBottom = false) {
    const x0 = cx - sx / 2, x1 = cx + sx / 2, y1 = y0 + sy, z0 = cz - sz / 2, z1 = cz + sz / 2;
    quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], hex); // +z
    quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], hex); // -z
    quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], hex); // +x
    quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], hex); // -x
    quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], hex); // +y
    if (!skipBottom) quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], hex); // -y
  }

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
    quad(p[0], p[1], p[2], p[3], hex);
    quad(p[5], p[4], p[7], p[6], hex);
    quad(p[1], p[5], p[6], p[2], hex);
    quad(p[4], p[0], p[3], p[7], hex);
    quad(p[3], p[2], p[6], p[7], hex);
    quad(p[4], p[5], p[1], p[0], hex);
  }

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

  function extrudeZ(cz, sz, xyPts, hex) {
    const z0 = cz - sz / 2, z1 = cz + sz / 2;
    const n = xyPts.length;
    let area = 0;
    for (let i = 0; i < n; i++) {
      const a = xyPts[i], b = xyPts[(i + 1) % n];
      area += a[0] * b[1] - b[0] * a[1];
    }
    const pts = area >= 0 ? xyPts : xyPts.slice().reverse();
    for (let i = 0; i < n; i++) {
      const a = pts[i], b = pts[(i + 1) % n];
      quad([a[0], a[1], z0], [b[0], b[1], z0], [b[0], b[1], z1], [a[0], a[1], z1], hex);
    }
    for (let i = 1; i < n - 1; i++) {
      const p0 = pts[0], p1 = pts[i], p2 = pts[i + 1];
      tri([p0[0], p0[1], z1], [p1[0], p1[1], z1], [p2[0], p2[1], z1], hex);
      tri([p0[0], p0[1], z0], [p2[0], p2[1], z0], [p1[0], p1[1], z0], hex);
    }
  }

  function tube(pA, pB, rA, rB, n, hex, capA = false, capB = false) {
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
      const nx0 = tx * c0 + bx * s0, ny0 = ty * c0 + by * s0, nz0 = tz * c0 + bz * s0;
      const nx1 = tx * c1 + bx * s1, ny1 = ty * c1 + by * s1, nz1 = tz * c1 + bz * s1;
      const q00 = [pA[0] + nx0 * rA, pA[1] + ny0 * rA, pA[2] + nz0 * rA];
      const q10 = [pA[0] + nx1 * rA, pA[1] + ny1 * rA, pA[2] + nz1 * rA];
      const q11 = [pB[0] + nx1 * rB, pB[1] + ny1 * rB, pB[2] + nz1 * rB];
      const q01 = [pB[0] + nx0 * rB, pB[1] + ny0 * rB, pB[2] + nz0 * rB];
      quad(q00, q10, q11, q01, hex);
      if (capA && rA > 1e-4) tri(pA, q10, q00, hex);
      if (capB && rB > 1e-4) tri(pB, q01, q11, hex);
    }
  }

  // Flat window pane + frame flush on a wall (very cheap: 2-4 tris)
  function winZ(x, y, z, w, h, dir, frameHex = C.WHITE_TRIM, glassHex = C.GLASS) {
    const zf = z + dir * 0.03;
    const zg = z + dir * 0.05;
    const fw = w + 0.16, fh = h + 0.16;
    if (dir > 0) {
      quad([x - fw / 2, y - fh / 2, zf], [x + fw / 2, y - fh / 2, zf], [x + fw / 2, y + fh / 2, zf], [x - fw / 2, y + fh / 2, zf], frameHex);
      quad([x - w / 2, y - h / 2, zg], [x + w / 2, y - h / 2, zg], [x + w / 2, y + h / 2, zg], [x - w / 2, y + h / 2, zg], glassHex);
    } else {
      quad([x + fw / 2, y - fh / 2, zf], [x - fw / 2, y - fh / 2, zf], [x - fw / 2, y + fh / 2, zf], [x + fw / 2, y + fh / 2, zf], frameHex);
      quad([x + w / 2, y - h / 2, zg], [x - w / 2, y - h / 2, zg], [x - w / 2, y + h / 2, zg], [x + w / 2, y + h / 2, zg], glassHex);
    }
  }

  function winX(x, y, z, w, h, dir, frameHex = C.WHITE_TRIM, glassHex = C.GLASS) {
    const xf = x + dir * 0.03;
    const xg = x + dir * 0.05;
    const fw = w + 0.16, fh = h + 0.16;
    if (dir > 0) {
      quad([xf, y - fh / 2, z + fw / 2], [xf, y - fh / 2, z - fw / 2], [xf, y + fh / 2, z - fw / 2], [xf, y + fh / 2, z + fw / 2], frameHex);
      quad([xg, y - h / 2, z + w / 2], [xg, y - h / 2, z - w / 2], [xg, y + h / 2, z - w / 2], [xg, y + h / 2, z + w / 2], glassHex);
    } else {
      quad([xf, y - fh / 2, z - fw / 2], [xf, y - fh / 2, z + fw / 2], [xf, y + fh / 2, z + fw / 2], [xf, y + fh / 2, z - fw / 2], frameHex);
      quad([xg, y - h / 2, z - w / 2], [xg, y - h / 2, z + w / 2], [xg, y + h / 2, z + w / 2], [xg, y + h / 2, z - w / 2], glassHex);
    }
  }

  // Pitched gable roof along X (ridge parallel to X, eaves along +/-z)
  function gableRoofX(cx, yEave, cz, lenX, spanZ, peakH, thick, overX, overZ, hex) {
    const hz = spanZ / 2 + overZ;
    const slope = peakH / (spanZ / 2);
    const dyDrop = slope * overZ;
    const y0 = yEave - dyDrop;
    const yTop = yEave + peakH;
    const zyPts = [
      [cz - hz, y0],
      [cz, yTop],
      [cz + hz, y0],
      [cz + hz, y0 + thick],
      [cz, yTop + thick],
      [cz - hz, y0 + thick],
    ];
    extrudeX(cx, lenX + 2 * overX, zyPts, hex);
  }

  // Pitched gable roof along Z (ridge parallel to Z, eaves along +/-x)
  function gableRoofZ(cx, yEave, cz, spanX, lenZ, peakH, thick, overX, overZ, hex) {
    const hx = spanX / 2 + overX;
    const slope = peakH / (spanX / 2);
    const dyDrop = slope * overX;
    const y0 = yEave - dyDrop;
    const yTop = yEave + peakH;
    const xyPts = [
      [cx - hx, y0],
      [cx, yTop],
      [cx + hx, y0],
      [cx + hx, y0 + thick],
      [cx, yTop + thick],
      [cx - hx, y0 + thick],
    ];
    extrudeZ(cz, lenZ + 2 * overZ, xyPts, hex);
  }

  // Lightweight exterior L-corner vertical trim (4 tris per corner instead of 10-tri box)
  function cornerTrims(W, D, y0, h, w, hex) {
    const hx = W / 2 + 0.02, hz = D / 2 + 0.02, y1 = y0 + h;
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const cx = sx * hx, cz = sz * hz;
        // Face facing sz*z
        if (sz > 0) {
          quad([cx - (sx > 0 ? w : 0), y0, cz], [cx + (sx < 0 ? w : 0), y0, cz], [cx + (sx < 0 ? w : 0), y1, cz], [cx - (sx > 0 ? w : 0), y1, cz], hex);
        } else {
          quad([cx + (sx < 0 ? w : 0), y0, cz], [cx - (sx > 0 ? w : 0), y0, cz], [cx - (sx > 0 ? w : 0), y1, cz], [cx + (sx < 0 ? w : 0), y1, cz], hex);
        }
        // Face facing sx*x
        if (sx > 0) {
          quad([cx, y0, cz + (sz < 0 ? w : 0)], [cx, y0, cz - (sz > 0 ? w : 0)], [cx, y1, cz - (sz > 0 ? w : 0)], [cx, y1, cz + (sz < 0 ? w : 0)], hex);
        } else {
          quad([cx, y0, cz - (sz > 0 ? w : 0)], [cx, y0, cz + (sz < 0 ? w : 0)], [cx, y1, cz + (sz < 0 ? w : 0)], [cx, y1, cz - (sz > 0 ? w : 0)], hex);
        }
      }
    }
  }

  // Thin 4-tri pitched roof shell for _far LODs (outward-facing top slopes)
  function roofThinX(cx, yEave, cz, lenX, spanZ, peakH, overX, overZ, hex) {
    const x0 = cx - lenX / 2 - overX, x1 = cx + lenX / 2 + overX;
    const hz = spanZ / 2 + overZ;
    const y0 = yEave - (peakH / (spanZ / 2)) * overZ;
    const y1 = yEave + peakH;
    quad([x0, y0, cz + hz], [x1, y0, cz + hz], [x1, y1, cz], [x0, y1, cz], hex);
    quad([x1, y0, cz - hz], [x0, y0, cz - hz], [x0, y1, cz], [x1, y1, cz], hex);
  }

  function roofThinZ(cx, yEave, cz, spanX, lenZ, peakH, overX, overZ, hex) {
    const z0 = cz - lenZ / 2 - overZ, z1 = cz + lenZ / 2 + overZ;
    const hx = spanX / 2 + overX;
    const y0 = yEave - (peakH / (spanX / 2)) * overX;
    const y1 = yEave + peakH;
    quad([cx + hx, y0, z1], [cx + hx, y0, z0], [cx, y1, z0], [cx, y1, z1], hex);
    quad([cx - hx, y0, z0], [cx - hx, y0, z1], [cx, y1, z1], [cx, y1, z0], hex);
  }

  // Faceted irregular tapered rock prism (outward-wound, closed top, skipBottom)
  function rockBlock(cx, y0, cz, rx, h, rz, n, seed, hex, topScale = 0.62) {
    const bot = [], top = [];
    const step = Math.PI * 2 / n;
    for (let i = 0; i < n; i++) {
      const a = i * step + 0.18 * Math.sin(seed * 3.1 + i * 2.3);
      const jB = 0.82 + 0.34 * Math.sin(seed * 1.7 + i * 4.1);
      const jT = 0.78 + 0.36 * Math.cos(seed * 2.9 + i * 3.7);
      const c = Math.cos(a), s = Math.sin(a);
      bot.push([cx + c * rx * jB, y0, cz + s * rz * jB]);
      top.push([cx + c * rx * topScale * jT, y0 + h * (0.88 + 0.18 * Math.sin(seed + i * 2.7)), cz + s * rz * topScale * jT]);
    }
    const peak = [cx + rx * 0.12 * Math.sin(seed), y0 + h * 1.08, cz + rz * 0.12 * Math.cos(seed)];
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      quad(bot[j], bot[i], top[i], top[j], hex);
      tri(peak, top[j], top[i], hex);
    }
  }

  // Faceted angular boulder sitting on y0 (2*n + n = 3*n tris, or 2-ring = 2*n + 2*n = 4*n tris)
  function boulder(cx, y0, cz, rx, ry, rz, n, seed, hex) {
    const mid = [], top = [];
    const step = Math.PI * 2 / n;
    for (let i = 0; i < n; i++) {
      const a = i * step + 0.2 * Math.sin(seed + i * 1.9);
      const j1 = 0.82 + 0.32 * Math.sin(seed * 2.3 + i * 3.1);
      const j2 = 0.50 + 0.22 * Math.cos(seed * 1.3 + i * 2.7);
      const c = Math.cos(a), s = Math.sin(a);
      mid.push([cx + c * rx * j1, y0 + ry * (0.38 + 0.14 * Math.sin(seed + i * 2.1)), cz + s * rz * j1]);
      top.push([cx + c * rx * j2, y0 + ry * (0.86 + 0.14 * Math.cos(seed + i * 3.3)), cz + s * rz * j2]);
    }
    const base = [cx, y0, cz];
    const peak = [cx + rx * 0.08 * Math.sin(seed), y0 + ry * 1.02, cz + rz * 0.08 * Math.cos(seed)];
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      tri(base, mid[i], mid[j], hex);
      quad(mid[j], mid[i], top[i], top[j], hex);
      tri(peak, top[j], top[i], hex);
    }
  }

  // Spherical dome/radome (outward-wound latitude/longitude bands)
  function dome(cx, cy, cz, r, segs, rings, startLat, hexA, hexB = hexA) {
    const latStep = (Math.PI / 2 - startLat) / rings;
    const lonStep = Math.PI * 2 / segs;
    const ringPts = (lat) => {
      const y = cy + Math.sin(lat) * r;
      const rr = Math.cos(lat) * r;
      const pts = [];
      for (let i = 0; i < segs; i++) {
        const a = i * lonStep;
        pts.push([cx + Math.cos(a) * rr, y, cz + Math.sin(a) * rr]);
      }
      return pts;
    };
    let prev = ringPts(startLat);
    for (let k = 1; k < rings; k++) {
      const cur = ringPts(startLat + k * latStep);
      const h = (k % 2 === 0) ? hexA : hexB;
      for (let i = 0; i < segs; i++) {
        const j = (i + 1) % segs;
        quad(prev[j], prev[i], cur[i], cur[j], h);
      }
      prev = cur;
    }
    const apex = [cx, cy + r, cz];
    for (let i = 0; i < segs; i++) {
      const j = (i + 1) % segs;
      tri(apex, prev[j], prev[i], hexA);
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

  function loftZ(rings, hex, capBack = true, capFront = true) {
    const m = rings[0].pts.length;
    let area = 0;
    for (let i = 0; i < m; i++) {
      const a = rings[0].pts[i], b = rings[0].pts[(i + 1) % m];
      area += a[0] * b[1] - b[0] * a[1];
    }
    const norm = rings.map((r) => ({ z: r.z, pts: area >= 0 ? r.pts : r.pts.slice().reverse() }));
    for (let s = 0; s < norm.length - 1; s++) {
      const r0 = norm[s], r1 = norm[s + 1];
      for (let i = 0; i < m; i++) {
        const j = (i + 1) % m;
        quad(
          [r0.pts[i][0], r0.pts[i][1], r0.z],
          [r0.pts[j][0], r0.pts[j][1], r0.z],
          [r1.pts[j][0], r1.pts[j][1], r1.z],
          [r1.pts[i][0], r1.pts[i][1], r1.z],
          hex
        );
      }
    }
    if (capBack) {
      const r0 = norm[0];
      for (let i = 1; i < m - 1; i++) {
        tri([r0.pts[0][0], r0.pts[0][1], r0.z], [r0.pts[i + 1][0], r0.pts[i + 1][1], r0.z], [r0.pts[i][0], r0.pts[i][1], r0.z], hex);
      }
    }
    if (capFront) {
      const rN = norm[norm.length - 1];
      for (let i = 1; i < m - 1; i++) {
        tri([rN.pts[0][0], rN.pts[0][1], rN.z], [rN.pts[i][0], rN.pts[i][1], rN.z], [rN.pts[i + 1][0], rN.pts[i + 1][1], rN.z], hex);
      }
    }
  }

  function finish() {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    return geo;
  }

  return { tri, quad, box, rotBox, cylX, cylY, extrudeX, extrudeZ, loftZ, tube, winZ, winX, gableRoofX, gableRoofZ, cornerTrims, roofThinX, roofThinZ, rockBlock, boulder, dome, finish };
}

// ---------------- Part 2: Villages ----------------

// Traditional white Troms 1.5-storey wooden house (Nordlandshus), high stone grunnmur, slate roof (<= 240 tris)
function buildHouseNoA(b) {
  const W = 10.2, D = 7.2, hBase = 1.15, hWall = 3.5, hPeak = 3.0;
  b.box(0, 0, 0, W + 0.16, hBase, D + 0.16, C.STONE, true);
  b.box(0, hBase, 0, W + 0.24, 0.12, D + 0.24, C.WHITE_D, true);
  b.extrudeX(0, W, [
    [-D / 2, hBase + 0.12],
    [D / 2, hBase + 0.12],
    [D / 2, hBase + hWall],
    [0, hBase + hWall + hPeak],
    [-D / 2, hBase + hWall],
  ], C.WHITE_WALL);
  b.cornerTrims(W, D, hBase + 0.12, hWall - 0.12, 0.20, C.WHITE_TRIM);
  b.gableRoofX(0, hBase + hWall, 0, W, D, hPeak, 0.22, 0.42, 0.45, C.ROOF_SLATE);
  b.box(0, hBase + hWall + hPeak + 0.18, 0, W + 0.9, 0.14, 0.24, C.ROOF_SLATE_L, true);
  // Front covered entrance porch (bislag) on +z
  const px = -1.6, pw = 2.4, pd = 1.75;
  b.box(px, 0, D / 2 + pd / 2, pw, hBase, pd, C.STONE_D, true);
  b.box(px, hBase, D / 2 + pd / 2, pw - 0.08, 2.45, pd - 0.08, C.WHITE_WALL, true);
  b.gableRoofZ(px, hBase + 2.45, D / 2 + pd / 2, pw, pd, 0.85, 0.16, 0.22, 0.25, C.ROOF_SLATE);
  b.box(px, hBase + 0.04, D / 2 + pd - 0.01, 0.98, 2.08, 0.10, C.DOOR_BLU, true);
  b.box(px, 0, D / 2 + pd + 0.42, 1.4, 0.38, 0.84, C.STONE_L, true);
  b.box(px, 0.38, D / 2 + pd + 0.22, 1.4, 0.42, 0.44, C.STONE_L, true);
  // Brick chimney
  b.box(1.4, hBase + hWall + 1.2, -0.5, 0.85, 3.1, 0.85, C.BRICK, true);
  b.box(1.4, hBase + hWall + 4.3, -0.5, 0.98, 0.14, 0.98, C.STONE_D, true);
  // Front (+z) windows + cellar windows
  b.winZ(-3.9, hBase + 1.75, D / 2, 1.05, 1.35, 1, C.WHITE_TRIM, C.GLASS);
  b.winZ(1.0, hBase + 1.75, D / 2, 1.05, 1.35, 1, C.WHITE_TRIM, C.GLASS);
  b.winZ(3.4, hBase + 1.75, D / 2, 1.05, 1.35, 1, C.WHITE_TRIM, C.GLASS);
  b.winZ(1.0, 0.62, D / 2 + 0.08, 0.78, 0.44, 1, C.STONE_D, C.GLASS);
  b.winZ(3.4, 0.62, D / 2 + 0.08, 0.78, 0.44, 1, C.STONE_D, C.GLASS);
  // Back (-z) windows
  for (const wx of [-3.4, 0.0, 3.4]) {
    b.winZ(wx, hBase + 1.75, -D / 2, 1.05, 1.35, -1, C.WHITE_TRIM, C.GLASS);
  }
  // Gable end (+/-x) windows (ground + attic)
  for (const sx of [-1, 1]) {
    b.winX(sx * W / 2, hBase + 1.75, -1.4, 0.95, 1.3, sx, C.WHITE_TRIM, C.GLASS);
    b.winX(sx * W / 2, hBase + 1.75, 1.4, 0.95, 1.3, sx, C.WHITE_TRIM, C.GLASS);
    b.winX(sx * W / 2, hBase + hWall + 1.1, 0, 0.95, 1.15, sx, C.WHITE_TRIM, C.GLASS);
  }
}

function buildHouseNoAFar(b) {
  const W = 10.2, D = 7.2, hBase = 1.15, hWall = 3.5, hPeak = 3.0;
  b.box(0, 0, 0, W, hBase, D, C.STONE, true);
  b.extrudeX(0, W, [
    [-D / 2, hBase], [D / 2, hBase], [D / 2, hBase + hWall], [0, hBase + hWall + hPeak], [-D / 2, hBase + hWall],
  ], C.WHITE_WALL);
  b.roofThinX(0, hBase + hWall + 0.04, 0, W, D, hPeak, 0.35, 0.38, C.ROOF_SLATE);
}

// Ochre 2-storey Troms wooden house, high stone base, corrugated sheet-metal roof, front dormer & veranda (<= 240 tris)
function buildHouseNoB(b) {
  const W = 9.0, D = 7.8, hBase = 1.25, hWall = 4.6, hPeak = 2.6;
  b.box(0, 0, 0, W + 0.16, hBase, D + 0.16, C.STONE, true);
  b.extrudeX(0, W, [
    [-D / 2, hBase],
    [D / 2, hBase],
    [D / 2, hBase + hWall],
    [0, hBase + hWall + hPeak],
    [-D / 2, hBase + hWall],
  ], C.OCHRE_WALL);
  b.cornerTrims(W, D, hBase, hWall, 0.20, C.WHITE_TRIM);
  b.gableRoofX(0, hBase + hWall, 0, W, D, hPeak, 0.18, 0.38, 0.42, C.ROOF_TIN);
  b.box(0, hBase + hWall + hPeak + 0.14, 0, W + 0.82, 0.12, 0.22, C.ROOF_TIN_D, true);
  // Small front gable dormer on +z slope
  b.box(0, hBase + hWall + 0.1, D / 4 + 0.4, 2.2, 1.5, 1.8, C.OCHRE_WALL, true);
  b.roofThinZ(0, hBase + hWall + 1.6, D / 4 + 0.45, 2.2, 1.9, 0.65, 0.2, 0.2, C.ROOF_TIN_D);
  b.winZ(0, hBase + hWall + 0.85, D / 4 + 1.3, 1.1, 0.95, 1, C.WHITE_TRIM, C.GLASS);
  // Front covered wooden veranda + steps (+z)
  const vd = 1.6, vw = 3.6;
  b.box(0, 0, D / 2 + vd / 2, vw, hBase, vd, C.STONE_D, true);
  b.box(0, hBase + 2.35, D / 2 + vd / 2 + 0.05, vw + 0.3, 0.18, vd + 0.25, C.ROOF_TIN_D, true);
  for (const sx of [-1, 1]) {
    b.box(sx * (vw / 2 - 0.14), hBase, D / 2 + vd - 0.14, 0.16, 2.35, 0.16, C.WHITE_TRIM, true);
  }
  b.quad([-0.50, hBase + 0.05, D / 2 + 0.04], [0.50, hBase + 0.05, D / 2 + 0.04], [0.50, hBase + 2.15, D / 2 + 0.04], [-0.50, hBase + 2.15, D / 2 + 0.04], C.DOOR_D);
  b.box(0, 0, D / 2 + vd + 0.42, 1.5, 0.42, 0.84, C.WOOD_D, true);
  b.box(0, 0.42, D / 2 + vd + 0.22, 1.5, 0.42, 0.44, C.WOOD_D, true);
  // Chimney
  b.box(-1.6, hBase + hWall + 1.0, -0.6, 0.78, 2.9, 0.78, C.CONCRETE_D, true);
  // Windows (2 floors, front/back/sides)
  for (const wx of [-2.9, 2.9]) {
    b.winZ(wx, hBase + 1.35, D / 2, 1.05, 1.25, 1, C.WHITE_TRIM, C.GLASS);
    b.winZ(wx, hBase + 3.45, D / 2, 1.05, 1.15, 1, C.WHITE_TRIM, C.GLASS);
  }
  for (const wx of [-2.8, 0, 2.8]) {
    b.winZ(wx, hBase + 1.35, -D / 2, 1.05, 1.25, -1, C.WHITE_TRIM, C.GLASS);
    b.winZ(wx, hBase + 3.45, -D / 2, 1.05, 1.15, -1, C.WHITE_TRIM, C.GLASS);
  }
  for (const sx of [-1, 1]) {
    b.winX(sx * W / 2, hBase + 1.35, -1.6, 1.0, 1.25, sx, C.WHITE_TRIM, C.GLASS);
    b.winX(sx * W / 2, hBase + 1.35, 1.6, 1.0, 1.25, sx, C.WHITE_TRIM, C.GLASS);
    b.winX(sx * W / 2, hBase + 3.45, 0, 1.05, 1.15, sx, C.WHITE_TRIM, C.GLASS);
  }
}

function buildHouseNoBFar(b) {
  const W = 9.0, D = 7.8, hBase = 1.25, hWall = 4.6, hPeak = 2.6;
  b.box(0, 0, 0, W, hBase, D, C.STONE, true);
  b.extrudeX(0, W, [
    [-D / 2, hBase], [D / 2, hBase], [D / 2, hBase + hWall], [0, hBase + hWall + hPeak], [-D / 2, hBase + hWall],
  ], C.OCHRE_WALL);
  b.roofThinX(0, hBase + hWall + 0.04, 0, W, D, hPeak, 0.32, 0.36, C.ROOF_TIN);
}

// Dark red Troms wooden farmhouse, high stone base, slate roof, projecting gable wing on +z (<= 240 tris)
function buildHouseNoC(b) {
  const W = 11.0, D = 6.8, hBase = 1.05, hWall = 3.4, hPeak = 2.95;
  b.box(0, 0, 0, W + 0.16, hBase, D + 0.16, C.STONE, true);
  b.box(0, hBase, 0, W + 0.22, 0.12, D + 0.22, C.RED_WALL_D, true);
  b.extrudeX(0, W, [
    [-D / 2, hBase + 0.12],
    [D / 2, hBase + 0.12],
    [D / 2, hBase + hWall],
    [0, hBase + hWall + hPeak],
    [-D / 2, hBase + hWall],
  ], C.RED_WALL);
  b.cornerTrims(W, D, hBase + 0.12, hWall - 0.12, 0.20, C.WHITE_TRIM);
  b.gableRoofX(0, hBase + hWall, 0, W, D, hPeak, 0.22, 0.42, 0.42, C.ROOF_SLATE);
  b.box(0, hBase + hWall + hPeak + 0.18, 0, W + 0.88, 0.14, 0.24, C.ROOF_SLATE_L, true);
  // Projecting front entrance wing on right-of-centre (+z)
  const wx = 1.8, ww = 3.2, wd = 2.2;
  b.box(wx, 0, D / 2 + wd / 2, ww + 0.1, hBase, wd + 0.1, C.STONE_D, true);
  b.extrudeZ(D / 2 + wd / 2, wd, [
    [wx - ww / 2, hBase], [wx + ww / 2, hBase], [wx + ww / 2, hBase + hWall], [wx, hBase + hWall + 1.5], [wx - ww / 2, hBase + hWall],
  ], C.RED_WALL);
  b.gableRoofZ(wx, hBase + hWall, D / 2 + wd / 2 - 0.2, ww, wd + 0.6, 1.5, 0.18, 0.28, 0.3, C.ROOF_SLATE);
  b.box(wx, hBase + 0.04, D / 2 + wd + 0.01, 1.0, 2.05, 0.08, C.WHITE_D, true);
  b.box(wx, 0, D / 2 + wd + 0.45, 1.5, 0.35, 0.9, C.STONE_L, true);
  b.box(wx, 0.35, D / 2 + wd + 0.22, 1.5, 0.35, 0.45, C.STONE_L, true);
  // Chimney
  b.box(-1.8, hBase + hWall + 1.2, 0, 0.82, 3.0, 0.82, C.BRICK, true);
  // Windows
  b.winZ(-3.7, hBase + 1.7, D / 2, 1.05, 1.3, 1, C.WHITE_TRIM, C.GLASS);
  b.winZ(-1.2, hBase + 1.7, D / 2, 1.05, 1.3, 1, C.WHITE_TRIM, C.GLASS);
  b.winZ(4.3, hBase + 1.7, D / 2, 0.95, 1.3, 1, C.WHITE_TRIM, C.GLASS);
  b.winZ(wx, hBase + hWall + 0.55, D / 2 + wd, 0.85, 0.85, 1, C.WHITE_TRIM, C.GLASS);
  for (const bx of [-3.6, 0, 3.6]) {
    b.winZ(bx, hBase + 1.7, -D / 2, 1.05, 1.3, -1, C.WHITE_TRIM, C.GLASS);
  }
  for (const sx of [-1, 1]) {
    b.winX(sx * W / 2, hBase + 1.7, -1.3, 0.95, 1.25, sx, C.WHITE_TRIM, C.GLASS);
    b.winX(sx * W / 2, hBase + 1.7, 1.3, 0.95, 1.25, sx, C.WHITE_TRIM, C.GLASS);
    b.winX(sx * W / 2, hBase + hWall + 1.0, 0, 0.95, 1.1, sx, C.WHITE_TRIM, C.GLASS);
  }
}

function buildHouseNoCFar(b) {
  const W = 11.0, D = 6.8, hBase = 1.05, hWall = 3.4, hPeak = 2.95;
  b.box(0, 0, 0, W, hBase, D, C.STONE, true);
  b.extrudeX(0, W, [
    [-D / 2, hBase], [D / 2, hBase], [D / 2, hBase + hWall], [0, hBase + hWall + hPeak], [-D / 2, hBase + hWall],
  ], C.RED_WALL);
  b.roofThinX(0, hBase + hWall + 0.04, 0, W, D, hPeak, 0.35, 0.35, C.ROOF_SLATE);
}

// Big Norwegian red farm barn (låve) with stone livestock lower floor and drive-up ramp (låvebru) to upper floor (<= 280 tris)
function buildFarmBarnNo(b) {
  const W = 18.0, D = 9.8, hStone = 2.5, hLoft = 3.5, hPeak = 4.2;
  b.box(0, 0, 0, W + 0.16, hStone, D + 0.16, C.STONE, true);
  b.extrudeX(0, W, [
    [-D / 2, hStone],
    [D / 2, hStone],
    [D / 2, hStone + hLoft],
    [0, hStone + hLoft + hPeak],
    [-D / 2, hStone + hLoft],
  ], C.RED_WALL);
  b.cornerTrims(W, D, hStone, hLoft, 0.24, C.WHITE_TRIM);
  b.gableRoofX(0, hStone + hLoft, 0, W, D, hPeak, 0.24, 0.55, 0.55, C.ROOF_TIN);
  b.box(0, hStone + hLoft + hPeak + 0.20, 0, W + 1.15, 0.16, 0.28, C.ROOF_TIN_D, true);
  // Roof ventilator cupola
  b.box(0, hStone + hLoft + hPeak + 0.1, 0, 1.4, 1.05, 1.4, C.RED_WALL_D, true);
  b.roofThinX(0, hStone + hLoft + hPeak + 1.15, 0, 1.5, 1.5, 0.65, 0.15, 0.15, C.ROOF_TIN_D);

  // Drive-up barn ramp (låvebru) on front (+z) rising from y = 0 at z = D/2 + 7.2 up to y = hStone + 0.15 at z = D/2
  const rw = 4.0, rLen = 7.2, rTop = hStone + 0.15;
  b.extrudeX(0, rw, [
    [D / 2, 0],
    [D / 2 + rLen, 0],
    [D / 2 + rLen, 0.20],
    [D / 2 + 1.4, rTop],
    [D / 2, rTop],
  ], C.STONE_D);
  // Timber deck top surface on ramp (2 quads = 4 tris)
  b.quad([-rw / 2 - 0.08, rTop + 0.03, D / 2 + 1.4], [rw / 2 + 0.08, rTop + 0.03, D / 2 + 1.4], [rw / 2 + 0.08, rTop + 0.03, D / 2], [-rw / 2 - 0.08, rTop + 0.03, D / 2], C.WOOD);
  b.quad([-rw / 2 - 0.08, 0.23, D / 2 + rLen], [rw / 2 + 0.08, 0.23, D / 2 + rLen], [rw / 2 + 0.08, rTop + 0.03, D / 2 + 1.4], [-rw / 2 - 0.08, rTop + 0.03, D / 2 + 1.4], C.WOOD);
  // Ramp guard timber rails on left and right edges
  for (const sx of [-1, 1]) {
    b.tube([sx * (rw / 2 - 0.1), 0.92, D / 2 + rLen - 0.2], [sx * (rw / 2 - 0.1), rTop + 0.92, D / 2 + 1.4], 0.08, 0.08, 4, C.WOOD_D, false, false);
    b.box(sx * (rw / 2 - 0.1), 0.18, D / 2 + rLen - 0.2, 0.14, 0.78, 0.14, C.WOOD_D, true);
    b.box(sx * (rw / 2 - 0.1), rTop, D / 2 + 1.4, 0.14, 0.95, 0.14, C.WOOD_D, true);
  }
  // Covered porch hood over the upper barn double doors
  b.box(0, rTop + 0.08, D / 2 + 0.05, 3.2, 2.95, 0.10, C.WHITE_TRIM, true);
  b.quad([-1.52, rTop + 0.12, D / 2 + 0.12], [-0.04, rTop + 0.12, D / 2 + 0.12], [-0.04, rTop + 2.92, D / 2 + 0.12], [-1.52, rTop + 2.92, D / 2 + 0.12], C.RED_WALL_D);
  b.quad([0.04, rTop + 0.12, D / 2 + 0.12], [1.52, rTop + 0.12, D / 2 + 0.12], [1.52, rTop + 2.92, D / 2 + 0.12], [0.04, rTop + 2.92, D / 2 + 0.12], C.RED_WALL_D);
  b.gableRoofZ(0, hStone + hLoft - 0.1, D / 2 + 0.85, 4.4, 2.0, 1.35, 0.18, 0.25, 0.25, C.ROOF_TIN_D);

  // Small livestock windows in the stone fjøs base (front & back)
  for (const wx of [-6.8, -4.4, 4.4, 6.8]) {
    b.winZ(wx, 1.55, D / 2 + 0.08, 0.9, 0.65, 1, C.WHITE_TRIM, C.GLASS);
  }
  for (const wx of [-6.6, -3.3, 0, 3.3, 6.6]) {
    b.winZ(wx, 1.55, -D / 2 - 0.08, 0.9, 0.65, -1, C.WHITE_TRIM, C.GLASS);
  }
  // Lower stable door on -x gable + hayloft hatches on both gables
  b.box(-W / 2 - 0.04, 0.04, 0, 0.10, 2.15, 1.4, C.WOOD_D, true);
  for (const sx of [-1, 1]) {
    b.winX(sx * W / 2, hStone + hLoft + 1.5, 0, 1.2, 1.4, sx, C.WHITE_TRIM, C.DOOR_D);
  }
}

function buildFarmBarnNoFar(b) {
  const W = 18.0, D = 9.8, hStone = 2.5, hLoft = 3.5, hPeak = 4.2;
  b.box(0, 0, 0, W, hStone, D, C.STONE, true);
  b.extrudeX(0, W, [
    [-D / 2, hStone], [D / 2, hStone], [D / 2, hStone + hLoft], [0, hStone + hLoft + hPeak], [-D / 2, hStone + hLoft],
  ], C.RED_WALL);
  b.roofThinX(0, hStone + hLoft + 0.04, 0, W, D, hPeak, 0.45, 0.45, C.ROOF_TIN);
  // Ramp silhouette (simple wedge: 8 tris)
  const rw = 4.0, z0 = D / 2, z1 = D / 2 + 7.0, yT = hStone + 0.15;
  b.quad([-rw / 2, 0, z1], [rw / 2, 0, z1], [rw / 2, yT, z0], [-rw / 2, yT, z0], C.STONE_D);
  b.tri([rw / 2, 0, z0], [rw / 2, yT, z0], [rw / 2, 0, z1], C.STONE_D);
  b.tri([-rw / 2, 0, z1], [-rw / 2, yT, z0], [-rw / 2, 0, z0], C.STONE_D);
}

// Norwegian wooden mountain/fjord cabin (hytte) with overhanging front porch (<= 160 tris)
function buildCabin(b) {
  const W = 6.2, D = 4.8, hBase = 0.45, hWall = 2.45, hPeak = 1.85, porch = 1.45;
  // Stone corner foundation piers (4 corners spanning cabin + porch)
  for (const sx of [-1, 1]) {
    b.box(sx * (W / 2 - 0.35), 0, -D / 2 + 0.35, 0.55, hBase, 0.55, C.STONE_D, true);
    b.box(sx * (W / 2 - 0.35), 0, D / 2 + porch - 0.35, 0.50, hBase, 0.50, C.STONE_D, true);
  }
  // Wooden porch deck + floor sill
  b.box(0, hBase - 0.08, porch / 2, W + 0.1, 0.16, D + porch, C.WOOD_D, true);
  // Cabin dark-brown timber walls + gable
  b.extrudeZ(0, D, [
    [-W / 2, hBase], [W / 2, hBase], [W / 2, hBase + hWall], [0, hBase + hWall + hPeak], [-W / 2, hBase + hWall],
  ], C.CABIN_LOG);
  // Overhanging pitched roof covering main cabin + front porch
  b.gableRoofZ(0, hBase + hWall, porch / 2, W, D + porch, hPeak, 0.18, 0.42, 0.35, C.ROOF_SLATE);
  // Front porch posts + railing + step
  for (const sx of [-1, 1]) {
    b.box(sx * (W / 2 - 0.22), hBase + 0.08, D / 2 + porch - 0.22, 0.16, hWall - 0.08, 0.16, C.WOOD, true);
  }
  b.box(0, 0, D / 2 + porch + 0.16, 1.3, 0.28, 0.56, C.WOOD_D, true);
  // Door, windows, metal stovepipe chimney
  b.quad([-0.46, hBase + 0.08, D / 2 + 0.04], [0.46, hBase + 0.08, D / 2 + 0.04], [0.46, hBase + 2.0, D / 2 + 0.04], [-0.46, hBase + 2.0, D / 2 + 0.04], C.WOOD_D);
  b.winZ(-1.85, hBase + 1.3, D / 2, 0.9, 0.95, 1, C.WHITE_D, C.GLASS);
  b.winZ(1.85, hBase + 1.3, D / 2, 0.9, 0.95, 1, C.WHITE_D, C.GLASS);
  b.winX(-W / 2, hBase + 1.3, 0, 1.0, 0.95, -1, C.WHITE_D, C.GLASS);
  b.winX(W / 2, hBase + 1.3, 0, 1.0, 0.95, 1, C.WHITE_D, C.GLASS);
  b.winZ(0, hBase + 1.3, -D / 2, 1.0, 0.95, -1, C.WHITE_D, C.GLASS);
  b.cylY(1.2, hBase + hWall + 0.8, -0.7, 0.14, 0.14, 2.0, 6, C.STEEL_D, true, false);
}

// Red fishing cabin on wooden posts over the water (rorbu), pilings down to y = -2.0 (<= 260 tris)
function buildRorbu(b) {
  const W = 7.4, D = 6.2, deckY = 1.65, wharf = 2.6, hWall = 3.1, hPeak = 2.6;
  // Timber pilings extending 2 m below waterline (3x3 = 9 pilings)
  for (const px of [-3.3, 0, 3.3]) {
    for (const pz of [-2.7, 1.3, 5.2]) {
      b.box(px, -2.0, pz, 0.26, 2.0 + deckY, 0.26, C.WOOD_WET, true);
    }
  }
  // Longitudinal wharf deck platform extending toward +z (water)
  b.box(0, deckY - 0.14, wharf / 2, W + 0.6, 0.28, D + wharf + 0.2, C.WOOD_GREY, true);
  // Diagonal cross-braces on front pilings
  b.tube([-3.3, -0.2, 5.2], [0, deckY - 0.18, 5.2], 0.07, 0.07, 4, C.WOOD_WET);
  b.tube([3.3, -0.2, 5.2], [0, deckY - 0.18, 5.2], 0.07, 0.07, 4, C.WOOD_WET);
  // Red vertical-boarded cabin body sitting on the rear of the deck
  b.extrudeZ(0, D, [
    [-W / 2, deckY + 0.12], [W / 2, deckY + 0.12], [W / 2, deckY + 0.12 + hWall],
    [0, deckY + 0.12 + hWall + hPeak], [-W / 2, deckY + 0.12 + hWall],
  ], C.RED_WALL);
  b.cornerTrims(W, D, deckY + 0.12, hWall, 0.18, C.WHITE_TRIM);
  // Steep dark slate roof + gable hoist beam at front (+z)
  b.gableRoofZ(0, deckY + 0.12 + hWall, 0, W, D, hPeak, 0.20, 0.38, 0.45, C.ROOF_SLATE);
  b.box(0, deckY + 0.12 + hWall + hPeak + 0.16, 0, 0.22, 0.12, D + 0.92, C.ROOF_SLATE_L, true);
  b.box(0, deckY + hWall + hPeak - 0.45, D / 2 + 0.65, 0.18, 0.18, 1.35, C.WOOD_D, true);
  // Front door, loft hatch, windows, chimney
  b.quad([-1.92, deckY + 0.16, D / 2 + 0.04], [-0.88, deckY + 0.16, D / 2 + 0.04], [-0.88, deckY + 2.2, D / 2 + 0.04], [-1.92, deckY + 2.2, D / 2 + 0.04], C.WHITE_D);
  b.winZ(1.4, deckY + 1.55, D / 2, 1.05, 1.2, 1, C.WHITE_TRIM, C.GLASS);
  b.winZ(0, deckY + hWall + 1.15, D / 2, 0.95, 1.15, 1, C.WHITE_TRIM, C.DOOR_D);
  b.winZ(0, deckY + 1.55, -D / 2, 1.05, 1.2, -1, C.WHITE_TRIM, C.GLASS);
  for (const sx of [-1, 1]) {
    b.winX(sx * W / 2, deckY + 1.55, -1.2, 0.95, 1.15, sx, C.WHITE_TRIM, C.GLASS);
    b.winX(sx * W / 2, deckY + 1.55, 1.2, 0.95, 1.15, sx, C.WHITE_TRIM, C.GLASS);
  }
  b.box(1.5, deckY + hWall + 1.1, -0.8, 0.68, 2.5, 0.68, C.BRICK, true);
  // Mooring bollards on front wharf edge
  for (const bx of [-3.1, 3.1]) {
    b.box(bx, deckY + 0.14, D / 2 + wharf - 0.32, 0.24, 0.46, 0.24, C.STEEL_D, true);
  }
}

// Traditional Norwegian wooden boathouse (naust) with slipway rails into water (+z) (<= 160 tris)
function buildBoathouse(b) {
  const W = 5.0, D = 9.2, hBase = 0.55, hWall = 2.6, hPeak = 2.2;
  b.box(0, -1.2, 0, W + 0.2, 1.2 + hBase, D + 0.2, C.STONE_D, true);
  b.extrudeZ(0, D, [
    [-W / 2, hBase], [W / 2, hBase], [W / 2, hBase + hWall], [0, hBase + hWall + hPeak], [-W / 2, hBase + hWall],
  ], C.WOOD_GREY);
  b.gableRoofZ(0, hBase + hWall, 0, W, D, hPeak, 0.18, 0.38, 0.42, C.ROOF_SLATE);
  b.box(0, hBase + hWall + hPeak + 0.14, 0, 0.20, 0.12, D + 0.88, C.ROOF_SLATE_L, true);
  // Wide double plank boat doors facing +z (water)
  b.quad([-1.78, hBase + 0.04, D / 2 + 0.04], [-0.04, hBase + 0.04, D / 2 + 0.04], [-0.04, hBase + 2.38, D / 2 + 0.04], [-1.78, hBase + 2.38, D / 2 + 0.04], C.WOOD_D);
  b.quad([0.04, hBase + 0.04, D / 2 + 0.04], [1.78, hBase + 0.04, D / 2 + 0.04], [1.78, hBase + 2.38, D / 2 + 0.04], [0.04, hBase + 2.38, D / 2 + 0.04], C.WOOD_D);
  b.box(0, hBase + 2.40, D / 2 + 0.05, 3.65, 0.16, 0.10, C.WOOD, true);
  // Small gable loft window + side windows
  b.winZ(0, hBase + hWall + 0.9, D / 2, 0.78, 0.85, 1, C.WHITE_D, C.GLASS);
  b.winZ(0, hBase + hWall + 0.9, -D / 2, 0.78, 0.85, -1, C.WHITE_D, C.GLASS);
  b.winX(-W / 2, hBase + 1.45, 0, 0.9, 0.85, -1, C.WHITE_D, C.GLASS);
  b.winX(W / 2, hBase + 1.45, 0, 0.9, 0.85, 1, C.WHITE_D, C.GLASS);
  // Timber boat slipway rails running forward into the water (+z)
  for (const rx of [-0.95, 0.95]) {
    b.tube([rx, hBase - 0.05, D / 2], [rx, -0.55, D / 2 + 4.4], 0.11, 0.11, 4, C.WOOD_WET, false, false);
  }
  for (let i = 0; i < 3; i++) {
    const t = (i + 0.7) / 3.4;
    const y = (hBase - 0.12) * (1 - t) + (-0.58) * t;
    const z = D / 2 + t * 4.4;
    b.box(0, y, z, 2.4, 0.12, 0.18, C.WOOD_WET, true);
  }
}

// Wooden A-frame cod drying rack (hjell), empty in autumn (<= 160 tris)
function buildFishRack(b) {
  const L = 12.0, W = 4.2, H = 3.1;
  // 4 weathered timber A-frame bents along X (3-sided prism legs = 6 tris/leg)
  const xs = [-5.2, -1.75, 1.75, 5.2];
  for (const x of xs) {
    b.tube([x, 0, -W / 2], [x, H, -W / 2 + 0.6], 0.095, 0.075, 3, C.WOOD_GREY, false, false);
    b.tube([x, 0, W / 2], [x, H, W / 2 - 0.6], 0.095, 0.075, 3, C.WOOD_GREY, false, false);
    b.box(x, H - 0.16, 0, 0.14, 0.16, W - 0.75, C.WOOD_D, true);
  }
  // Diagonal end wind-braces
  b.tube([-5.2, 0.3, -W / 2 + 0.06], [-1.75, H - 0.2, -W / 2 + 0.55], 0.06, 0.06, 3, C.WOOD_D);
  b.tube([5.2, 0.3, W / 2 - 0.06], [1.75, H - 0.2, W / 2 - 0.55], 0.06, 0.06, 3, C.WOOD_D);
  // 6 longitudinal bare drying poles (råved) spanning the full 12 m length
  for (let i = 0; i < 6; i++) {
    const z = -1.35 + i * 0.54;
    b.box(0, H, z, L, 0.09, 0.09, i % 2 === 0 ? C.WOOD : C.WOOD_GREY, true);
  }
}

// 1960s northern Norwegian fish-processing plant (fiskebruk) on a quay (<= 300 tris)
function buildFishPlant(b) {
  const qW = 20.0, qD = 14.0, deckY = 1.8;
  b.box(0, -2.0, 0, qW, 2.0 + deckY, qD, C.CONCRETE_D, true);
  b.box(0, deckY - 0.12, 0, qW + 0.16, 0.16, qD + 0.16, C.CONCRETE, true);
  // Vertical timber rubbing fenders + bollards along +z water edge
  for (const fx of [-8.0, -2.7, 2.7, 8.0]) {
    b.box(fx, -1.6, qD / 2 + 0.14, 0.24, 1.6 + deckY, 0.24, C.WOOD_WET, true);
  }
  for (const bx of [-6.8, 0, 6.8]) {
    b.box(bx, deckY + 0.04, qD / 2 - 0.45, 0.28, 0.50, 0.28, C.STEEL_D, true);
  }
  // Main 1960s 2-storey processing hall
  const hW = 14.5, hD = 8.4, hH = 6.2, hPeak = 2.0, hx = -1.8, hz = -1.8;
  b.extrudeX(hx, hW, [
    [hz - hD / 2, deckY], [hz + hD / 2, deckY], [hz + hD / 2, deckY + hH],
    [hz, deckY + hH + hPeak], [hz - hD / 2, deckY + hH],
  ], C.WHITE_D);
  b.gableRoofX(hx, deckY + hH, hz, hW, hD, hPeak, 0.22, 0.4, 0.45, C.ROOF_TIN);
  // Refrigerated-storage / ice-house side wing (+x)
  const wW = 4.6, wD = 7.4, wH = 4.6, wx = 7.4, wz = -2.0;
  b.box(wx, deckY, wz, wW, wH, wD, C.CONCRETE, true);
  b.box(wx, deckY + wH, wz, wW + 0.35, 0.22, wD + 0.35, C.ROOF_TIN_D, true);
  // Cantilevered loading canopy over quay apron (+z)
  b.box(hx, deckY + 3.4, hz + hD / 2 + 1.1, 10.5, 0.20, 2.3, C.ROOF_TIN_D, true);
  // Loading bay doors under canopy
  b.quad([hx - 4.5, deckY + 0.04, hz + hD / 2 + 0.04], [hx - 1.9, deckY + 0.04, hz + hD / 2 + 0.04], [hx - 1.9, deckY + 2.84, hz + hD / 2 + 0.04], [hx - 4.5, deckY + 2.84, hz + hD / 2 + 0.04], C.DOOR_BLU);
  b.quad([hx + 1.1, deckY + 0.04, hz + hD / 2 + 0.04], [hx + 3.7, deckY + 0.04, hz + hD / 2 + 0.04], [hx + 3.7, deckY + 2.84, hz + hD / 2 + 0.04], [hx + 1.1, deckY + 2.84, hz + hD / 2 + 0.04], C.DOOR_BLU);
  // Industrial upper strip windows (front + back)
  for (const ix of [-6.4, -3.2, 0.0, 3.2]) {
    b.winZ(ix, deckY + 4.85, hz + hD / 2, 2.2, 1.15, 1, C.STEEL, C.GLASS);
    b.winZ(ix, deckY + 4.85, hz - hD / 2, 2.2, 1.15, -1, C.STEEL, C.GLASS);
    b.winZ(ix, deckY + 1.9, hz - hD / 2, 2.0, 1.1, -1, C.STEEL, C.GLASS);
  }
  // Small quay-edge fish-unloading jib crane
  const cx = 6.8, cz = qD / 2 - 1.4;
  b.cylY(cx, deckY + 0.04, cz, 0.22, 0.18, 4.4, 6, C.STEEL, true, false);
  b.tube([cx, deckY + 3.0, cz], [cx, deckY + 5.2, cz + 2.8], 0.11, 0.08, 4, C.STEEL, false, true);
  b.tube([cx, deckY + 4.3, cz], [cx, deckY + 5.15, cz + 2.65], 0.04, 0.04, 3, C.STEEL_D);
  // Boiler/smokehouse stack at rear
  b.cylY(wx - 0.6, deckY + wH, wz - 2.2, 0.42, 0.34, 4.2, 6, C.BRICK, true, false);
}

// Small white wooden Norwegian church (langkirke), one central front tower with spire (<= 360 tris)
function buildChurchNo(b) {
  const nW = 8.4, nL = 13.5, hBase = 0.95, hWall = 4.6, hPeak = 4.2;
  b.box(0, 0, -0.5, nW + 0.24, hBase, nL + 0.24, C.STONE, true);
  b.extrudeZ(-0.5, nL, [
    [-nW / 2, hBase], [nW / 2, hBase], [nW / 2, hBase + hWall],
    [0, hBase + hWall + hPeak], [-nW / 2, hBase + hWall],
  ], C.WHITE_WALL);
  b.cornerTrims(nW, nL, hBase, hWall, 0.20, C.WHITE_TRIM);
  b.gableRoofZ(0, hBase + hWall, -0.5, nW, nL, hPeak, 0.22, 0.45, 0.42, C.ROOF_SLATE);
  b.box(0, hBase + hWall + hPeak + 0.18, -0.5, 0.24, 0.14, nL + 0.9, C.ROOF_SLATE_L, true);

  // Narrower chancel (kor) at the back (-z)
  const cW = 5.4, cL = 4.0, cH = 3.8, cPeak = 2.8, cz = -0.5 - nL / 2 - cL / 2 + 0.1;
  b.box(0, 0, cz, cW + 0.2, hBase, cL + 0.2, C.STONE, true);
  b.extrudeZ(cz, cL, [
    [-cW / 2, hBase], [cW / 2, hBase], [cW / 2, hBase + cH],
    [0, hBase + cH + cPeak], [-cW / 2, hBase + cH],
  ], C.WHITE_WALL);
  b.gableRoofZ(0, hBase + cH, cz, cW, cL, cPeak, 0.20, 0.35, 0.35, C.ROOF_SLATE);

  // One central western bell tower at front (+z)
  const tW = 3.4, tz = -0.5 + nL / 2 + 0.5, tTop = hBase + hWall + hPeak + 3.2;
  b.box(0, 0, tz, tW + 0.24, hBase, tW + 0.24, C.STONE, true);
  b.box(0, hBase, tz, tW, tTop - hBase, tW, C.WHITE_WALL, true);
  b.box(0, tTop - 0.15, tz, tW + 0.36, 0.24, tW + 0.36, C.WHITE_TRIM, true);
  b.cylY(0, tTop + 0.08, tz, tW * 0.56, 0.08, 6.2, 8, C.ROOF_SLATE, true, false);
  b.box(0, tTop + 6.2, tz, 0.10, 1.35, 0.10, C.STEEL_D, true);
  b.box(0, tTop + 7.1, tz, 0.72, 0.10, 0.10, C.STEEL_D, true);
  // Louvered belfry openings on all 4 sides of tower
  b.winZ(0, tTop - 1.35, tz + tW / 2, 1.05, 1.5, 1, C.WHITE_TRIM, C.DOOR_D);
  b.winZ(0, tTop - 1.35, tz - tW / 2, 1.05, 1.5, -1, C.WHITE_TRIM, C.DOOR_D);
  b.winX(tW / 2, tTop - 1.35, tz, 1.05, 1.5, 1, C.WHITE_TRIM, C.DOOR_D);
  b.winX(-tW / 2, tTop - 1.35, tz, 1.05, 1.5, -1, C.WHITE_TRIM, C.DOOR_D);

  // Recessed front church entrance porch + stone steps (+z)
  b.box(0, hBase + 0.04, tz + tW / 2 + 0.05, 1.65, 2.55, 0.12, C.DOOR_D, true);
  b.gableRoofZ(0, hBase + 2.8, tz + tW / 2 + 0.45, 2.3, 1.1, 0.85, 0.14, 0.18, 0.18, C.ROOF_SLATE);
  b.box(0, 0, tz + tW / 2 + 0.6, 2.4, 0.34, 1.2, C.STONE_L, true);
  b.box(0, 0.34, tz + tW / 2 + 0.38, 2.4, 0.34, 0.75, C.STONE_L, true);
  b.box(0, 0.68, tz + tW / 2 + 0.18, 2.4, 0.28, 0.36, C.STONE_L, true);

  // Tall nave side windows (4 per side) + chancel side windows + tower front window
  for (const sx of [-1, 1]) {
    for (const wz of [-5.0, -2.0, 1.0, 4.0]) {
      b.winX(sx * nW / 2, hBase + 2.45, wz, 1.05, 2.25, sx, C.WHITE_TRIM, C.GLASS);
    }
    b.winX(sx * cW / 2, hBase + 2.1, cz, 0.85, 1.65, sx, C.WHITE_TRIM, C.GLASS);
  }
  b.winZ(0, hBase + 2.2, cz - cL / 2, 0.95, 1.75, -1, C.WHITE_TRIM, C.GLASS);
  b.winZ(0, hBase + 5.6, tz + tW / 2, 0.9, 1.2, 1, C.WHITE_TRIM, C.GLASS);
}

function buildChurchNoFar(b) {
  const nW = 8.4, nL = 13.5, hBase = 0.95, hWall = 4.6, hPeak = 4.2;
  b.extrudeZ(-0.5, nL, [
    [-nW / 2, 0], [nW / 2, 0], [nW / 2, hBase + hWall], [0, hBase + hWall + hPeak], [-nW / 2, hBase + hWall],
  ], C.WHITE_WALL);
  b.roofThinZ(0, hBase + hWall + 0.04, -0.5, nW, nL, hPeak, 0.35, 0.0, C.ROOF_SLATE);
  const tW = 3.4, tz = -0.5 + nL / 2 + 0.4, tTop = hBase + hWall + hPeak + 3.2;
  b.box(0, 0, tz, tW, tTop, tW, C.WHITE_WALL, true);
  // 4-sided pyramid spire (4 tris)
  const hr = tW * 0.56, y0 = tTop, y1 = tTop + 6.0;
  b.tri([0, y1, tz], [-hr, y0, tz + hr], [hr, y0, tz + hr], C.ROOF_SLATE);
  b.tri([0, y1, tz], [hr, y0, tz + hr], [hr, y0, tz - hr], C.ROOF_SLATE);
  b.tri([0, y1, tz], [hr, y0, tz - hr], [-hr, y0, tz - hr], C.ROOF_SLATE);
  b.tri([0, y1, tz], [-hr, y0, tz - hr], [-hr, y0, tz + hr], C.ROOF_SLATE);
}

// 1950s-1960s Troms village school (grendeskole), 2 storeys, big classroom windows, entrance canopy (<= 260 tris)
function buildSchoolNo(b) {
  const W = 20.0, D = 9.2, hBase = 0.95, hWall = 6.2, hPeak = 2.6;
  b.box(0, 0, 0, W + 0.2, hBase, D + 0.2, C.CONCRETE_D, true);
  b.extrudeX(0, W, [
    [-D / 2, hBase], [D / 2, hBase], [D / 2, hBase + hWall],
    [0, hBase + hWall + hPeak], [-D / 2, hBase + hWall],
  ], C.SCHOOL_WALL);
  b.cornerTrims(W, D, hBase, hWall, 0.22, C.WHITE_TRIM);
  b.gableRoofX(0, hBase + hWall, 0, W, D, hPeak, 0.22, 0.45, 0.48, C.ROOF_SLATE);
  b.box(0, hBase + hWall + hPeak + 0.18, 0, W + 0.95, 0.14, 0.26, C.ROOF_SLATE_L, true);
  b.box(4.8, hBase + hWall + 0.8, -1.2, 0.95, 3.0, 0.95, C.CONCRETE_D, true);
  // Main entrance projection with flat canopy + concrete steps on +z
  const ex = -3.8;
  b.box(ex, hBase, D / 2 + 0.5, 3.2, 3.1, 1.0, C.WHITE_D, true);
  b.box(ex, hBase + 3.05, D / 2 + 1.0, 3.8, 0.22, 2.2, C.ROOF_TIN_D, true);
  b.quad([ex - 0.85, hBase + 0.04, D / 2 + 1.04], [ex + 0.85, hBase + 0.04, D / 2 + 1.04], [ex + 0.85, hBase + 2.24, D / 2 + 1.04], [ex - 0.85, hBase + 2.24, D / 2 + 1.04], C.DOOR_GRN);
  b.box(ex, 0, D / 2 + 1.42, 2.8, 0.46, 0.9, C.CONCRETE, true);
  b.box(ex, 0.46, D / 2 + 1.18, 2.8, 0.48, 0.46, C.CONCRETE, true);
  // Large rhythmic classroom windows (2 floors, front + back)
  for (const wx of [-7.8, -0.4, 2.8, 6.0, 8.2]) {
    b.winZ(wx, hBase + 1.75, D / 2, 1.9, 1.55, 1, C.WHITE_TRIM, C.GLASS);
    b.winZ(wx, hBase + 4.55, D / 2, 1.9, 1.55, 1, C.WHITE_TRIM, C.GLASS);
  }
  b.winZ(ex, hBase + 4.55, D / 2, 1.9, 1.55, 1, C.WHITE_TRIM, C.GLASS);
  for (const wx of [-7.5, -3.8, 0.0, 3.8, 7.5]) {
    b.winZ(wx, hBase + 1.75, -D / 2, 1.9, 1.55, -1, C.WHITE_TRIM, C.GLASS);
    b.winZ(wx, hBase + 4.55, -D / 2, 1.9, 1.55, -1, C.WHITE_TRIM, C.GLASS);
  }
  for (const sx of [-1, 1]) {
    b.winX(sx * W / 2, hBase + 1.75, 0, 1.4, 1.5, sx, C.WHITE_TRIM, C.GLASS);
    b.winX(sx * W / 2, hBase + 4.55, 0, 1.4, 1.5, sx, C.WHITE_TRIM, C.GLASS);
  }
}

// Small 1960s-70s Norwegian village shop (landhandel / Samvirkelag) with wide shopfront & awning (<= 200 tris)
function buildShopNo(b) {
  const W = 13.0, D = 8.4, hBase = 0.72, hWall = 4.2, hPeak = 2.4;
  b.box(0, 0, 0, W + 0.16, hBase, D + 0.16, C.CONCRETE_D, true);
  b.extrudeX(0, W, [
    [-D / 2, hBase], [D / 2, hBase], [D / 2, hBase + hWall],
    [0, hBase + hWall + hPeak], [-D / 2, hBase + hWall],
  ], C.SHOP_WALL);
  b.cornerTrims(W, D, hBase, hWall, 0.20, C.WHITE_TRIM);
  b.gableRoofX(0, hBase + hWall, 0, W, D, hPeak, 0.20, 0.42, 0.45, C.ROOF_TIN);
  b.box(0, hBase + hWall + hPeak + 0.16, 0, W + 0.88, 0.12, 0.24, C.ROOF_TIN_D, true);
  // Projecting shopfront awning/canopy + blank signboard fascia across +z
  b.box(0, hBase + 2.95, D / 2 + 0.72, W - 0.8, 0.36, 1.5, C.ROOF_TIN_D, true);
  b.box(0, hBase + 3.22, D / 2 + 1.42, W - 1.2, 0.42, 0.10, C.WHITE_D, true);
  // Wide ground-floor shop display windows + central double entrance door + steps
  b.winZ(-3.8, hBase + 1.55, D / 2, 3.6, 1.9, 1, C.WHITE_TRIM, C.GLASS);
  b.winZ(3.8, hBase + 1.55, D / 2, 3.6, 1.9, 1, C.WHITE_TRIM, C.GLASS);
  b.quad([-0.82, hBase + 0.04, D / 2 + 0.04], [0.82, hBase + 0.04, D / 2 + 0.04], [0.82, hBase + 2.3, D / 2 + 0.04], [-0.82, hBase + 2.3, D / 2 + 0.04], C.DOOR_BLU);
  b.box(0, 0, D / 2 + 0.52, 2.5, 0.36, 1.04, C.CONCRETE, true);
  b.box(0, 0.36, D / 2 + 0.28, 2.5, 0.36, 0.56, C.CONCRETE, true);
  // Side delivery ramp/door (+x) + back windows + gable windows
  b.box(W / 2 + 0.55, 0, -1.2, 1.1, hBase, 2.2, C.CONCRETE, true);
  b.quad([W / 2 + 0.04, hBase + 0.04, -0.52], [W / 2 + 0.04, hBase + 0.04, -1.88], [W / 2 + 0.04, hBase + 2.14, -1.88], [W / 2 + 0.04, hBase + 2.14, -0.52], C.WOOD_D);
  for (const wx of [-4.0, 0, 4.0]) {
    b.winZ(wx, hBase + 1.7, -D / 2, 1.2, 1.2, -1, C.WHITE_TRIM, C.GLASS);
  }
  for (const sx of [-1, 1]) {
    b.winX(sx * W / 2, hBase + hWall + 0.65, -1.2, 1.0, 1.1, sx, C.WHITE_TRIM, C.GLASS);
    b.winX(sx * W / 2, hBase + hWall + 0.65, 1.2, 1.0, 1.1, sx, C.WHITE_TRIM, C.GLASS);
  }
  b.box(-2.4, hBase + hWall + 0.9, -0.8, 0.78, 2.4, 0.78, C.BRICK, true);
}

// ---------------- Part 3: Fjord road and airfield ----------------

// Rough rock tunnel portal with concrete frame and dark interior barrel (<= 260 tris)
function buildRoadTunnel(b) {
  const openW = 8.4, openH = 5.4, depth = 7.5;
  // Dark interior tunnel barrel (outward-wound inward-facing walls + dark back wall + dark road floor)
  const hx = openW / 2, zF = 3.2, zB = zF - depth;
  const archPts = [
    [-hx, 0], [-hx, 3.6], [-hx * 0.72, 4.9], [0, openH], [hx * 0.72, 4.9], [hx, 3.6], [hx, 0],
  ];
  // Interior tunnel lining facing inward toward the road so it's dark from front +z
  for (let i = 0; i < archPts.length - 1; i++) {
    const p0 = archPts[i], p1 = archPts[i + 1];
    b.quad([p0[0], p0[1], zF], [p0[0], p0[1], zB], [p1[0], p1[1], zB], [p1[0], p1[1], zF], C.TUNNEL_DARK);
  }
  // Dark back wall closing the tunnel interior (facing +z)
  for (let i = 1; i < archPts.length - 1; i++) {
    b.tri([0, 0, zB], [archPts[i + 1][0], archPts[i + 1][1], zB], [archPts[i][0], archPts[i][1], zB], C.TUNNEL_DARK);
  }
  // Dark asphalt roadbed through portal
  b.quad([-hx, 0.03, zF + 1.4], [hx, 0.03, zF + 1.4], [hx, 0.03, zB], [-hx, 0.03, zB], C.ASPHALT);

  // Concrete horseshoe portal collar around the opening (front face + outer rim)
  const thick = 0.85, zColF = zF + 0.55, zColB = zF - 0.15;
  const outPts = [
    [-hx - thick, 0], [-hx - thick, 3.8], [-hx * 0.78 - thick * 0.6, 5.5], [0, openH + thick * 1.1],
    [hx * 0.78 + thick * 0.6, 5.5], [hx + thick, 3.8], [hx + thick, 0],
  ];
  for (let i = 0; i < archPts.length - 1; i++) {
    const a0 = archPts[i], a1 = archPts[i + 1];
    const o0 = outPts[i], o1 = outPts[i + 1];
    // Front concrete ring face (+z)
    b.quad([o0[0], o0[1], zColF], [a0[0], a0[1], zColF], [a1[0], a1[1], zColF], [o1[0], o1[1], zColF], C.CONCRETE);
    // Outer concrete collar depth
    b.quad([o0[0], o0[1], zColB], [o0[0], o0[1], zColF], [o1[0], o1[1], zColF], [o1[0], o1[1], zColB], C.CONCRETE_D);
    // Inner reveal from zColF to zF
    b.quad([a0[0], a0[1], zColF], [a0[0], a0[1], zF], [a1[0], a1[1], zF], [a1[0], a1[1], zColF], C.CONCRETE_D);
  }
  // Flared concrete retaining wing walls at base of portal
  for (const sx of [-1, 1]) {
    b.box(sx * (hx + thick + 1.1), 0, zColF + 0.55, 2.2, 2.6, 0.8, C.CONCRETE_D, true);
  }
  // Rough faceted granite rock mountain mass wrapping left, right, top and back of portal
  b.rockBlock(-hx - 3.6, 0, -0.4, 3.6, 9.2, 4.8, 6, 1.2, C.ROCK_A, 0.72);
  b.rockBlock(hx + 3.6, 0, -0.4, 3.6, 9.6, 4.8, 6, 2.7, C.ROCK_B, 0.70);
  b.rockBlock(0, 5.9, -0.8, 7.6, 4.8, 5.2, 6, 4.1, C.ROCK_C, 0.65);
  b.rockBlock(-2.8, 5.6, -1.6, 4.8, 5.6, 4.4, 5, 5.5, C.ROCK_A, 0.60);
  b.rockBlock(3.2, 5.8, -1.8, 4.8, 5.2, 4.2, 5, 6.9, C.ROCK_B, 0.62);
  b.rockBlock(-hx - 6.0, 0, -2.0, 3.2, 6.6, 4.0, 5, 8.1, C.ROCK_C, 0.58);
  b.rockBlock(hx + 6.0, 0, -2.0, 3.2, 6.2, 4.0, 5, 9.3, C.ROCK_A, 0.58);
  b.boulder(-hx - 4.2, 0, 4.4, 1.4, 1.0, 1.2, 4, 2.1, C.STONE_D);
  b.boulder(hx + 4.4, 0, 4.2, 1.3, 0.9, 1.1, 4, 3.7, C.STONE);
  // Solid rock backing behind tunnel barrel so back view (-z) is a solid mountain cliff
  b.box(0, 0, zB - 1.2, 15.2, 8.8, 2.8, C.ROCK_B, true);
}

// 12 m concrete avalanche gallery (skredoverbygg) along X (-6..+6, joins without gap) (<= 160 tris)
function buildSnowShed12(b) {
  const L = 12.0, roadW = 8.4, hBack = 6.9, hFront = 5.1;
  // Roadway asphalt surface + curbs (exact -6..+6 so adjacent sections join flush)
  b.box(0, 0, 0, L, 0.14, roadW, C.ASPHALT, true);
  // Uphill (-z) heavy solid concrete retaining wall
  b.box(0, 0, -roadW / 2 - 0.35, L, hBack, 0.75, C.CONCRETE_D, true);
  // Downhill (+z) low concrete crash parapet curb
  b.box(0, 0, roadW / 2 + 0.25, L, 0.95, 0.55, C.CONCRETE, true);
  // 4 heavy concrete columns along downhill (+z) edge (spaced every 3 m so repeats seamlessly across 12 m joints)
  for (const cx of [-4.5, -1.5, 1.5, 4.5]) {
    b.box(cx, 0.95, roadW / 2 + 0.22, 0.68, hFront - 0.95, 0.68, C.CONCRETE, true);
  }
  // Longitudinal concrete edge beam tying column tops
  b.box(0, hFront - 0.65, roadW / 2 + 0.22, L, 0.65, 0.76, C.CONCRETE_D, true);
  // Thick sloped concrete avalanche roof slab overhanging downhill side (+z)
  b.extrudeX(0, L, [
    [-roadW / 2 - 0.85, hBack - 0.2],
    [roadW / 2 + 1.35, hFront - 0.25],
    [roadW / 2 + 1.35, hFront + 0.45],
    [-roadW / 2 - 0.85, hBack + 0.65],
  ], C.CONCRETE);
  // Roof concrete ribs/counterforts on top to catch/guide rockfall
  for (const rx of [-4.5, -1.5, 1.5, 4.5]) {
    b.extrudeX(rx, 0.45, [
      [-roadW / 2 - 0.75, hBack + 0.6],
      [roadW / 2 + 1.1, hFront + 0.4],
      [roadW / 2 + 1.1, hFront + 0.78],
      [-roadW / 2 - 0.75, hBack + 0.98],
    ], C.CONCRETE_D);
  }
}

// 12 m row of traditional Norwegian granite guard stones (stabbesteiner) along X (-6..+6) (<= 60 tris)
function buildGuardStones12(b) {
  // 6 rough-hewn granite posts every 2 m (x = -5, -3, -1, +1, +3, +5), 10 tris each = 60 tris
  const xs = [-5, -3, -1, 1, 3, 5];
  xs.forEach((x, i) => {
    const h = 0.88 + 0.08 * Math.sin(i * 2.1);
    const w = 0.40 + 0.04 * Math.cos(i * 1.7);
    const d = 0.34;
    const hex = i % 2 === 0 ? C.STONE : C.STONE_L;
    b.box(x, 0, 0, w, h, d, hex, true);
  });
}

// Tall Norwegian winter snow pole (brøytestikke) (<= 12 tris)
function buildRoadMarker(b) {
  // 3-sided slender pole (y = 0..2.4, 6 tris) + 3-sided muted orange-red reflective collar band (y = 2.4..2.85, 6 tris) = 12 tris
  b.cylY(0, 0, 0, 0.045, 0.038, 2.4, 3, C.WOOD_GREY, false, false);
  b.cylY(0, 2.4, 0, 0.044, 0.040, 0.45, 3, C.ORANGE_MUTE, false, false);
}

// 12 m concrete fjord road bridge section along X (-6..+6, joins without gap; piers go 20 m below y = 0) (<= 140 tris)
function buildBridgeFjord12(b) {
  const L = 12.0, deckW = 9.2;
  // Asphalt road surface slightly proud of y = 0 (+0.04 m) to avoid z-fighting against y = 0 planes
  b.box(0, -0.55, 0, L, 0.59, deckW, C.ASPHALT, true);
  // Concrete box-girder spine underneath (y = -1.75 to -0.55, tapered sides via extrudeX)
  b.extrudeX(0, L, [
    [-deckW / 2, -0.55], [deckW / 2, -0.55], [deckW / 2 - 0.8, -1.75], [-deckW / 2 + 0.8, -1.75],
  ], C.CONCRETE);
  // Raised concrete sidewalks + steel guardrails along +/-z edges (exact -6..+6 for seamless joins)
  for (const sz of [-1, 1]) {
    b.box(0, 0.04, sz * (deckW / 2 - 0.42), L, 0.26, 0.84, C.CONCRETE, true);
    b.box(0, 0.90, sz * (deckW / 2 - 0.14), L, 0.14, 0.14, C.STEEL_L, true);
    for (const px of [-3.0, 3.0]) {
      b.cylY(px, 0.30, sz * (deckW / 2 - 0.14), 0.08, 0.08, 0.62, 3, C.STEEL_D, false, false);
    }
  }
  // Twin tall concrete pier columns centered at x = 0 extending down to y = -20.0 + crosshead cap beam
  b.box(0, -2.55, 0, 1.75, 0.95, deckW - 1.4, C.CONCRETE_D, true);
  for (const sz of [-1, 1]) {
    b.box(0, -20.0, sz * 2.6, 1.35, 17.5, 1.35, C.CONCRETE_D, true);
  }
  // Mid-height pier strut tie beam at y = -11.0
  b.box(0, -11.0, 0, 0.95, 0.95, 5.2, C.CONCRETE_D, true);
}

// Steep broken Norwegian fjord rock face A (~25 m wide, ~15 m high) (<= 260 tris)
function buildRockWallA(b) {
  b.rockBlock(0, 0, -0.5, 6.4, 14.5, 4.8, 7, 1.1, C.ROCK_A, 0.56);
  b.rockBlock(-7.4, 0, 0.4, 5.6, 12.2, 4.4, 6, 2.4, C.ROCK_B, 0.58);
  b.rockBlock(7.6, 0, 0.2, 5.5, 11.4, 4.3, 6, 3.8, C.ROCK_C, 0.60);
  b.rockBlock(-11.0, 0, 1.2, 3.0, 7.6, 3.2, 5, 4.9, C.ROCK_A, 0.55);
  b.rockBlock(11.2, 0, 1.0, 2.9, 6.8, 3.0, 5, 6.2, C.ROCK_B, 0.55);
  // Secondary upper & flank crag outcrops
  b.rockBlock(-4.2, 0, -2.4, 4.6, 13.4, 3.8, 6, 10.2, C.ROCK_C, 0.54);
  b.rockBlock(4.5, 0, -2.2, 4.4, 12.8, 3.6, 6, 11.7, C.ROCK_A, 0.52);
  // Broken forward ledges & scree blocks along base (+z)
  b.rockBlock(-3.5, 0, 3.2, 3.4, 5.8, 2.6, 5, 7.3, C.ROCK_C, 0.62);
  b.rockBlock(3.8, 0, 3.4, 3.2, 4.6, 2.5, 5, 8.5, C.ROCK_A, 0.58);
  b.boulder(-8.5, 0, 4.0, 1.9, 1.5, 1.6, 5, 1.4, C.STONE_D);
  b.boulder(1.2, 0, 4.6, 2.1, 1.4, 1.7, 5, 2.9, C.ROCK_B);
  b.boulder(8.8, 0, 3.8, 1.7, 1.3, 1.5, 5, 4.3, C.STONE);
}

// Steep broken Norwegian fjord rock face B (~25 m wide, ~15 m high, asymmetric right buttress) (<= 260 tris)
function buildRockWallB(b) {
  b.rockBlock(5.2, 0, -0.4, 6.6, 14.8, 4.8, 7, 2.2, C.ROCK_B, 0.58);
  b.rockBlock(-2.6, 0, -0.8, 5.8, 13.0, 4.6, 6, 3.5, C.ROCK_A, 0.55);
  b.rockBlock(-9.2, 0, 0.3, 4.8, 9.8, 3.9, 6, 4.7, C.ROCK_C, 0.56);
  b.rockBlock(10.8, 0, 0.8, 3.4, 8.6, 3.4, 5, 5.9, C.ROCK_A, 0.60);
  b.rockBlock(-11.4, 0, 1.4, 2.6, 5.8, 2.8, 5, 7.1, C.ROCK_B, 0.54);
  // Secondary upper & flank crags
  b.rockBlock(1.2, 0, -2.4, 4.8, 13.8, 3.8, 6, 12.1, C.ROCK_A, 0.54);
  b.rockBlock(-6.4, 0, -2.0, 4.2, 11.0, 3.5, 6, 13.4, C.ROCK_B, 0.56);
  // Forward stepped cliff shoulder + scree
  b.rockBlock(1.4, 0, 3.2, 3.6, 6.2, 2.7, 5, 8.2, C.ROCK_C, 0.64);
  b.rockBlock(-6.2, 0, 3.0, 3.1, 4.4, 2.4, 5, 9.4, C.ROCK_B, 0.58);
  b.boulder(-4.2, 0, 4.5, 2.0, 1.4, 1.6, 5, 3.1, C.STONE);
  b.boulder(6.4, 0, 4.2, 2.2, 1.6, 1.8, 5, 5.6, C.ROCK_A);
  b.boulder(10.5, 0, 3.6, 1.5, 1.1, 1.4, 5, 6.8, C.STONE_D);
}

// Cluster of angular Norwegian granite boulders (<= 120 tris)
function buildBoulderGroup(b) {
  // 5 varied faceted boulders (5 * 20 tris = 100 tris) + 1 small rock (16 tris) = 116 tris
  b.boulder(-1.2, 0, -0.4, 2.1, 1.65, 1.8, 5, 1.3, C.ROCK_A);
  b.boulder(1.6, 0, 0.5, 1.65, 1.25, 1.45, 5, 2.7, C.ROCK_B);
  b.boulder(0.3, 0, -1.6, 1.4, 1.05, 1.3, 5, 4.1, C.ROCK_C);
  b.boulder(-2.3, 0, 1.4, 1.15, 0.85, 1.0, 5, 5.4, C.STONE_D);
  b.boulder(0.6, 0, 1.9, 0.95, 0.72, 0.88, 5, 6.8, C.STONE);
  b.boulder(-0.6, 0, 1.2, 0.68, 0.52, 0.62, 4, 8.1, C.ROCK_B);
}

// Norwegian Cold War mountain cavern aircraft hangar (fjellhangar, e.g. Bardufoss/Bodø 1985) (<= 300 tris)
// UNSURE: exact Bardufoss 1985 blast-door opening width/height; built to ~16.5 m clear width x 6.4 m height for F-16/F-5 fighters.
function buildAircraftShelterNo(b) {
  const doorW = 16.5, doorH = 6.4, zFront = 4.2;
  // Concrete taxiway apron slab at y = 0..0.14
  b.box(0, 0, zFront + 2.8, 22.0, 0.14, 6.4, C.CONCRETE, true);
  // Heavy concrete blast portal surround (left pier, right pier, massive top lintel)
  b.box(-doorW / 2 - 1.4, 0, zFront - 0.6, 2.8, doorH + 2.6, 3.6, C.CONCRETE, true);
  b.box(doorW / 2 + 1.4, 0, zFront - 0.6, 2.8, doorH + 2.6, 3.6, C.CONCRETE, true);
  b.box(0, doorH, zFront - 0.5, doorW + 5.6, 2.6, 3.8, C.CONCRETE, true);
  // Angled concrete blast-deflector wing walls on +/-x
  for (const sx of [-1, 1]) {
    b.rotBox(sx * (doorW / 2 + 3.4), 3.0, zFront + 1.4, 3.2, 6.0, 1.1, 0, sx * -0.45, 0, C.CONCRETE_D);
  }
  // Recessed massive sliding steel/concrete corrugated blast doors (2 halves with vertical ribs)
  b.box(-doorW / 4 - 0.05, 0.14, zFront - 1.35, doorW / 2 - 0.12, doorH - 0.14, 0.55, C.BLAST_DOOR, true);
  b.box(doorW / 4 + 0.05, 0.14, zFront - 1.35, doorW / 2 - 0.12, doorH - 0.14, 0.55, C.BLAST_DOOR, true);
  for (const rx of [-6.4, -3.2, 3.2, 6.4]) {
    b.box(rx, 0.14, zFront - 1.02, 0.32, doorH - 0.14, 0.20, C.STEEL_D, true);
  }
  // Overhead steel door guide track beam + exhaust/vent concrete hood above lintel
  b.box(0, doorH - 0.25, zFront - 0.9, doorW + 2.4, 0.38, 0.45, C.STEEL_D, true);
  b.box(0, doorH + 2.6, zFront - 1.2, 6.2, 1.5, 2.6, C.CONCRETE_D, true);
  b.winZ(0, doorH + 3.35, zFront + 0.1, 4.6, 0.85, 1, C.STEEL, C.TUNNEL_DARK);
  // Jagged mountain granite rock face wrapping the sides, top and back of the cavern hangar
  b.rockBlock(-doorW / 2 - 4.4, 0, -1.6, 4.6, 13.8, 6.2, 6, 1.4, C.ROCK_A, 0.62);
  b.rockBlock(doorW / 2 + 4.4, 0, -1.6, 4.6, 14.2, 6.2, 6, 2.8, C.ROCK_B, 0.60);
  b.rockBlock(0, doorH + 2.4, -2.4, 11.2, 6.8, 6.4, 6, 4.2, C.ROCK_C, 0.58);
  b.rockBlock(-6.2, doorH + 2.0, -3.2, 6.8, 7.2, 5.2, 5, 5.6, C.ROCK_A, 0.56);
  b.rockBlock(6.4, doorH + 2.2, -3.0, 6.6, 6.6, 5.2, 5, 6.9, C.ROCK_B, 0.56);
  // Solid rock mountain backing behind blast doors
  b.box(0, 0, -5.0, 26.0, 12.2, 6.6, C.ROCK_B, true);
}

// 1960s-1985 northern Norwegian airfield control tower (<= 260 tris)
function buildFieldTower(b) {
  // Base operations building (y = 0..3.6)
  b.box(0, 0, -0.6, 8.2, 3.6, 6.8, C.CONCRETE, true);
  b.box(0, 3.6, -0.6, 8.5, 0.24, 7.1, C.ROOF_TIN_D, true);
  // Entry door + base windows
  b.quad([-0.65, 0.05, 2.84], [0.65, 0.05, 2.84], [0.65, 2.25, 2.84], [-0.65, 2.25, 2.84], C.DOOR_BLU);
  b.winZ(-2.5, 1.9, 2.8, 1.5, 1.15, 1, C.STEEL, C.GLASS);
  b.winZ(2.5, 1.9, 2.8, 1.5, 1.15, 1, C.STEEL, C.GLASS);
  b.winZ(-2.2, 1.9, -4.0, 1.8, 1.15, -1, C.STEEL, C.GLASS);
  b.winZ(2.2, 1.9, -4.0, 1.8, 1.15, -1, C.STEEL, C.GLASS);
  // Concrete tower shaft rising from y = 3.6 to y = 10.2
  b.box(0, 3.6, 0.4, 4.2, 6.6, 4.2, C.WHITE_D, true);
  // Stairwell strip windows on tower shaft
  for (const wy of [5.4, 7.2, 9.0]) {
    b.winZ(0, wy, 2.5, 1.4, 0.9, 1, C.STEEL, C.GLASS);
    b.winZ(0, wy, -1.7, 1.4, 0.9, -1, C.STEEL, C.GLASS);
  }
  // Cantilevered catwalk deck + safety railing frame at y = 10.2
  b.box(0, 10.1, 0.4, 6.2, 0.32, 6.2, C.CONCRETE_D, true);
  for (const sx of [-1, 1]) {
    b.box(sx * 3.0, 11.15, 0.4, 0.08, 0.08, 6.0, C.STEEL, true);
    b.box(0, 11.15, 0.4 + sx * 3.0, 6.0, 0.08, 0.08, C.STEEL, true);
  }
  // Flared 8-sided glass control cab (outward-angled anti-glare glass, y = 10.42..13.2)
  b.cylY(0, 10.42, 0.4, 2.35, 2.65, 0.65, 8, C.WHITE_D, false, false);
  b.cylY(0, 11.07, 0.4, 2.65, 3.05, 1.85, 8, C.GLASS, false, false);
  // Overhanging flat cab roof
  b.cylY(0, 12.92, 0.4, 3.35, 3.30, 0.36, 8, C.ROOF_TIN_D, true, true);
  // Roof comms masts + rotating airfield radar bar
  b.cylY(0, 13.28, 0.4, 0.22, 0.16, 1.35, 6, C.STEEL, true, false);
  b.box(0, 14.62, 0.4, 2.3, 0.26, 0.34, C.ORANGE_MUTE, true);
  b.cylY(-1.8, 13.28, -0.8, 0.06, 0.04, 2.8, 4, C.STEEL_L, true, false);
  b.cylY(1.8, 13.28, -0.8, 0.06, 0.04, 2.2, 4, C.STEEL_L, true, false);
}

// Low-profile airfield runway edge light (<= 16 tris)
function buildRunwayLight(b) {
  // 3-sided concrete base (6 tris) + 3-sided stem (6 tris) + 3-sided tapered amber lens cone (3 tris) = 15 tris
  b.cylY(0, 0, 0, 0.26, 0.18, 0.14, 3, C.CONCRETE_D, false, false);
  b.cylY(0, 0.14, 0, 0.06, 0.06, 0.22, 3, C.STEEL_D, false, false);
  b.cylY(0, 0.36, 0, 0.12, 0.0, 0.22, 3, C.AMBER_L, false, false);
}

// Norwegian Arctic NATO radar dome (e.g. Sørreisa / Senja 1985) (<= 160 tris)
function buildRadarDome(b) {
  // Octagonal concrete bunker pedestal (y = 0..3.4, 16 side + 8 top = 24 tris)
  b.cylY(0, 0, 0, 4.4, 4.2, 3.4, 8, C.CONCRETE, true, false);
  // Access entrance porch on +z
  b.box(0, 0, 4.35, 1.9, 2.4, 1.1, C.CONCRETE_D, true);
  b.quad([-0.55, 0.05, 4.92], [0.55, 0.05, 4.92], [0.55, 2.15, 4.92], [-0.55, 2.15, 4.92], C.DOOR_D);
  // Steel equipment ring collar
  b.cylY(0, 3.4, 0, 4.55, 4.55, 0.28, 8, C.STEEL, true, false);
  // Geodesic spherical radome (10 segs x 4 rings = 30 quads + 10 top tris = 70 tris)
  b.dome(0, 6.2, 0, 4.55, 10, 4, -0.58, C.RADOME, C.RADOME_D);
  // Lightning rod mast at apex (8 tris)
  b.cylY(0, 10.7, 0, 0.07, 0.03, 1.5, 4, C.STEEL_D, false, false);
}

// Half-buried hardened airfield POL fuel storage bunker (<= 90 tris)
function buildFuelTankBuried(b) {
  const W = 12.6, D = 8.4, H = 3.1;
  // Earth-bermed trapezoidal mound (extrudeZ: 6 sides + 4 caps = 20 tris)
  b.extrudeZ(-0.4, D, [
    [-W / 2, 0], [W / 2, 0], [W / 2 - 2.2, H], [-W / 2 + 2.2, H],
  ], C.EARTH_D);
  // Concrete headwall facing +z
  b.box(0, 0, D / 2 - 0.35, 6.4, H - 0.15, 0.55, C.CONCRETE, true);
  // Heavy steel access door + fuel manifold box
  b.quad([-1.8, 0.05, D / 2 - 0.05], [-0.4, 0.05, D / 2 - 0.05], [-0.4, 2.25, D / 2 - 0.05], [-1.8, 2.25, D / 2 - 0.05], C.STEEL_D);
  b.box(1.5, 0.35, D / 2 + 0.18, 1.6, 1.2, 0.55, C.STEEL, true);
  // Two steel breather/vent pipes sticking out of the top of the mound
  for (const vx of [-2.4, 2.4]) {
    b.cylY(vx, H - 0.05, -0.4, 0.16, 0.16, 1.35, 5, C.STEEL, true, false);
    b.box(vx, H + 1.25, -0.22, 0.32, 0.24, 0.45, C.STEEL_D, true);
  }
}

// Norwegian high-voltage steel lattice transmission pylon (~18 m tall) (<= 90 tris)
function buildPowerMast(b) {
  // 4 concrete corner footing pads
  const bw = 2.2, tw = 0.65, h = 17.8;
  // 4 inclined corner legs (3-sided tubes = 6 tris each -> 24 tris)
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      b.tube([sx * bw, 0, sz * bw], [sx * tw, h, sz * tw], 0.13, 0.07, 3, C.STEEL, false, false);
    }
  }
  // Horizontal brace rings at 3 heights (each a slim square collar box = 10 tris -> 30 tris)
  b.box(0, 5.2, 0, 3.6, 0.22, 3.6, C.STEEL_D, true);
  b.box(0, 10.2, 0, 2.7, 0.22, 2.7, C.STEEL_D, true);
  // Two horizontal cross-arms (lower wide arm at y = 13.6, upper arm at y = 16.4)
  b.box(0, 13.6, 0, 11.2, 0.34, 0.48, C.STEEL, true);
  b.box(0, 16.4, 0, 8.2, 0.30, 0.44, C.STEEL, true);
  // Hanging insulator strings at arm tips (4 slender 3-sided pendants = 24 tris -> wait: 24+20+20+24 = 88 tris!)
  for (const ix of [-5.2, 5.2]) {
    b.cylY(ix, 12.1, 0, 0.11, 0.11, 1.5, 3, C.WHITE_D, false, false);
  }
  for (const ix of [-3.8, 3.8]) {
    b.cylY(ix, 15.1, 0, 0.11, 0.11, 1.3, 3, C.WHITE_D, false, false);
  }
}

// Norwegian T-bar ski-lift pylon (skitrekk) (~9.6 m tall) (<= 140 tris)
function buildSkiLiftNo(b) {
  // Concrete footing pad
  b.box(0, 0, 0, 1.8, 0.65, 1.8, C.CONCRETE_D, true);
  // Tapered tubular steel mast (6-sided, y = 0.65..9.2)
  b.cylY(0, 0.65, 0, 0.34, 0.22, 8.55, 6, C.STEEL, true, false);
  // Maintenance ladder rail along -z side of mast
  b.box(0, 0.8, -0.36, 0.44, 8.1, 0.12, C.STEEL_D, true);
  // Horizontal T-head cross-beam at y = 9.0 + diagonal knee braces
  b.box(0, 8.95, 0, 5.4, 0.36, 0.36, C.STEEL, true);
  b.tube([-0.22, 7.6, 0], [-1.8, 8.95, 0], 0.09, 0.08, 4, C.STEEL_D);
  b.tube([0.22, 7.6, 0], [1.8, 8.95, 0], 0.09, 0.08, 4, C.STEEL_D);
  // Two sheave-wheel battery beams (uphill/downhill cable rollers along Z at x = -2.4 and +2.4)
  for (const sx of [-1, 1]) {
    const wx = sx * 2.45;
    b.box(wx, 8.45, 0, 0.22, 0.28, 2.2, C.ORANGE_MUTE, true);
    // Two sheave wheels per side (6-sided discs oriented along X? Use slim boxes/cyls for crisp silhouette)
    for (const wz of [-0.8, 0.8]) {
      b.box(wx, 8.15, wz, 0.16, 0.62, 0.62, C.STEEL_D, true);
    }
  }
  // Small maintenance platform under T-head
  b.box(0, 8.15, -0.55, 1.35, 0.14, 0.85, C.STEEL_L, true);
}

// ---------------- Part 4: Boats and snow vehicles ----------------

// Small ~1970 Norwegian fjord car ferry with bow visor (~50 m long, 10.6 m beam, hull to y = -2.0) (<= 800 tris)
function buildFerryFjord(b) {
  const hullRing = (z, hw, yTop) => ({
    z,
    pts: [
      [-hw * 0.72, -2.0], [hw * 0.72, -2.0], [hw * 0.96, 0.25], [hw, yTop], [-hw, yTop], [-hw * 0.96, 0.25],
    ],
  });
  // Main dark steel hull lofted from stern (-24) to bow visor seam (+19)
  b.loftZ([
    hullRing(-24.0, 4.4, 2.3),
    hullRing(-19.0, 5.1, 2.35),
    hullRing(-6.0, 5.3, 2.4),
    hullRing(10.0, 5.3, 2.4),
    hullRing(19.0, 4.7, 2.55),
  ], C.HULL_BLU, true, true);
  // Anti-fouling red boot-top band at waterline (y = -0.35..0.35)
  b.box(0, -0.35, -2.5, 10.72, 0.65, 36.0, C.HULL_RED, true);
  // Hinged rounded bow visor at +z (+19.0..+25.4) with hydraulic seam accent
  b.loftZ([
    { z: 19.05, pts: [[-4.72, 0.3], [4.72, 0.3], [4.78, 4.5], [-4.78, 4.5]] },
    { z: 22.8, pts: [[-3.3, 0.45], [3.3, 0.45], [3.6, 4.65], [-3.6, 4.65]] },
    { z: 25.4, pts: [[-1.1, 0.7], [1.1, 0.7], [1.5, 4.75], [-1.5, 4.75]] },
  ], C.WHITE_WALL, true, true);
  // Lower bow stem below visor down to y = -2.0
  b.loftZ([
    { z: 19.0, pts: [[-3.4, -2.0], [3.4, -2.0], [4.6, 0.35], [-4.6, 0.35]] },
    { z: 23.0, pts: [[-1.8, -2.0], [1.8, -2.0], [3.1, 0.45], [-3.1, 0.45]] },
    { z: 25.2, pts: [[-0.35, -2.0], [0.35, -2.0], [1.0, 0.7], [-1.0, 0.7]] },
  ], C.HULL_BLU, true, true);
  // Dark seam band separating bow visor from hull + stern vehicle ramp gate
  b.box(0, 2.45, 19.05, 9.64, 0.16, 0.24, C.STEEL_D, true);
  b.box(0, 2.4, -23.9, 6.2, 1.8, 0.35, C.STEEL, true);
  // Open/semi-enclosed asphalt car deck (y = 2.42) + side vehicle-deck bulwarks
  b.box(0, 2.38, -2.0, 9.2, 0.14, 41.5, C.ASPHALT, true);
  for (const sx of [-1, 1]) {
    b.box(sx * 5.05, 2.4, -2.0, 0.42, 2.4, 39.5, C.WHITE_WALL, true);
    // Side car-deck ventilation openings
    for (const wz of [-15, -9, -3, 3, 9, 15]) {
      b.winX(sx * 5.26, 3.65, wz, 3.2, 0.9, sx, C.WHITE_D, C.TUNNEL_DARK);
    }
  }
  // Upper passenger saloon deck spanning midships (z = -15..+11, y = 4.8..7.3)
  b.box(0, 4.8, -2.0, 9.8, 2.4, 26.0, C.WHITE_WALL, true);
  b.box(0, 7.2, -2.0, 10.1, 0.22, 26.6, C.DECK_GRN, true);
  // Passenger saloon windows along both sides
  for (const sx of [-1, 1]) {
    for (const wz of [-12, -8, -4, 0, 4, 8]) {
      b.winX(sx * 4.9, 6.05, wz, 2.5, 1.05, sx, C.STEEL_D, C.GLASS);
    }
  }
  b.winZ(-2.5, 6.05, 11.0, 2.6, 1.0, 1, C.STEEL_D, C.GLASS);
  b.winZ(2.5, 6.05, 11.0, 2.6, 1.0, 1, C.STEEL_D, C.GLASS);
  // Elevated central wheelhouse / bridge (y = 7.4..10.0) with projecting bridge wings
  b.box(0, 7.4, 1.0, 7.2, 2.5, 8.6, C.WHITE_WALL, true);
  b.box(0, 7.4, 1.8, 10.6, 1.15, 2.8, C.WHITE_WALL, true);
  b.box(0, 9.9, 1.0, 7.7, 0.24, 9.2, C.ROOF_TIN_D, true);
  // Wrap-around bridge windows (front, back, sides)
  b.winZ(0, 8.85, 5.3, 6.2, 1.05, 1, C.STEEL_D, C.GLASS);
  b.winZ(0, 8.85, -3.3, 5.6, 1.05, -1, C.STEEL_D, C.GLASS);
  for (const sx of [-1, 1]) {
    b.winX(sx * 3.6, 8.85, 1.0, 6.6, 1.05, sx, C.STEEL_D, C.GLASS);
  }
  // Funnel / exhaust casing behind bridge + radar mast
  b.extrudeX(0, 1.6, [
    [-7.8, 7.4], [-4.4, 7.4], [-5.2, 11.4], [-7.4, 11.4],
  ], C.HULL_RED);
  b.box(0, 11.35, -6.3, 1.65, 0.55, 2.25, C.HULL_BLK, true);
  b.cylY(0, 10.1, 2.2, 0.20, 0.12, 4.8, 5, C.WHITE_D, true, false);
  b.box(0, 13.6, 2.2, 2.4, 0.16, 0.22, C.STEEL_D, true);
  // Two lifeboats on boat deck + davits + life-raft canisters + railings + bow visor rams
  for (const sx of [-1, 1]) {
    b.loftZ([
      { z: -10.8, pts: [[sx * 4.2 - 0.15, 7.85], [sx * 4.2 + 0.15, 7.85], [sx * 4.2 + 0.25, 8.55], [sx * 4.2 - 0.25, 8.55]] },
      { z: -9.5, pts: [[sx * 4.2 - 0.52, 7.60], [sx * 4.2 + 0.52, 7.60], [sx * 4.2 + 0.68, 8.55], [sx * 4.2 - 0.68, 8.55]] },
      { z: -7.5, pts: [[sx * 4.2 - 0.52, 7.60], [sx * 4.2 + 0.52, 7.60], [sx * 4.2 + 0.68, 8.55], [sx * 4.2 - 0.68, 8.55]] },
      { z: -6.2, pts: [[sx * 4.2 - 0.15, 7.85], [sx * 4.2 + 0.15, 7.85], [sx * 4.2 + 0.25, 8.55], [sx * 4.2 - 0.25, 8.55]] },
    ], C.LIFEBOAT, true, true);
    b.box(sx * 4.2, 7.42, -10.5, 0.22, 1.35, 0.22, C.WHITE_D, true);
    b.box(sx * 4.2, 7.42, -6.5, 0.22, 1.35, 0.22, C.WHITE_D, true);
    // Boat-deck guard rails & life-raft canisters
    b.box(sx * 4.95, 8.15, -2.0, 0.08, 0.10, 25.8, C.WHITE_TRIM, true);
    b.cylX(sx * 4.65, 7.65, -2.5, 0.32, 1.15, 6, C.WHITE_TRIM);
    // Bow visor hydraulic hinge brackets & mooring bollards
    b.box(sx * 4.78, 3.65, 19.1, 0.34, 0.85, 0.95, C.STEEL, true);
    b.cylY(sx * 4.4, 2.48, -22.2, 0.22, 0.20, 0.65, 5, C.STEEL_D, true, false);
    b.cylY(sx * 4.2, 2.52, 17.5, 0.22, 0.20, 0.65, 5, C.STEEL_D, true, false);
  }
  // Funnel exhaust pipes & radar scanner
  for (const ez of [-6.8, -5.8]) {
    b.cylY(0, 11.88, ez, 0.22, 0.22, 0.72, 5, C.STEEL_D, true, false);
  }
  b.box(0, 14.9, 2.2, 1.8, 0.18, 0.26, C.WHITE_TRIM, true);
}

// 1960s Norwegian coastal steamer (Hurtigruten MS Lofoten 1964 type, 87 m long, 13.2 m beam, no names/company marks, hull to y = -2.0) (<= 1100 tris)
function buildCoastalSteamer(b) {
  const hullRing = (z, hw, yDeck, keelW = hw * 0.65) => ({
    z,
    pts: [
      [-keelW, -2.0], [keelW, -2.0], [hw * 0.92, 0.4], [hw, yDeck], [-hw, yDeck], [-hw * 0.92, 0.4],
    ],
  });
  // Sleek classic 1960s black hull (z = -43.5..+43.5 = 87 m, beam 13.2 m)
  b.loftZ([
    hullRing(-43.5, 2.6, 4.8, 0.9),
    hullRing(-37.0, 5.5, 4.5, 2.8),
    hullRing(-24.0, 6.55, 4.2, 4.6),
    hullRing(0.0, 6.6, 4.2, 4.8),
    hullRing(18.0, 6.2, 4.6, 4.0),
    hullRing(31.0, 4.3, 5.4, 2.0),
    hullRing(39.0, 2.1, 6.1, 0.7),
    hullRing(43.5, 0.25, 6.6, 0.15),
  ], C.HULL_BLK, true, true);
  // Subtle red waterline boot-top band
  b.box(0, -0.45, -2.0, 13.3, 0.75, 58.0, C.HULL_RED, true);
  // Hull porthole row along both sides
  for (const sx of [-1, 1]) {
    for (let i = 0; i < 8; i++) {
      const pz = -26 + i * 6.4;
      b.winX(sx * 6.52, 2.85, pz, 0.65, 0.55, sx, C.WHITE_D, C.GLASS);
    }
  }
  // Main weather deck surface (foredeck + aft poop deck) + foredeck anchor windlass & bollards
  b.box(0, 4.25, 25.0, 9.4, 0.16, 20.0, C.WOOD, true);
  b.box(0, 4.25, -35.5, 9.6, 0.16, 12.0, C.WOOD, true);
  b.cylX(0, 5.4, 34.5, 0.52, 2.6, 6, C.STEEL_D);
  // Forward cargo hold hatch coaming + 1960s cargo crane/derrick mast + twin booms on foredeck (+z)
  b.box(0, 4.4, 26.5, 4.6, 0.95, 5.2, C.STEEL, true);
  b.cylY(0, 4.4, 20.2, 0.36, 0.22, 12.5, 6, C.WHITE_D, true, false);
  b.tube([-0.3, 7.2, 20.4], [-1.2, 11.2, 28.5], 0.14, 0.10, 4, C.WHITE_D, false, true);
  b.tube([0.3, 7.2, 20.4], [1.2, 11.2, 28.5], 0.14, 0.10, 4, C.WHITE_D, false, true);
  b.tube([0, 15.2, 20.2], [-1.2, 11.2, 28.4], 0.04, 0.04, 3, C.STEEL_D);
  b.tube([0, 15.2, 20.2], [1.2, 11.2, 28.4], 0.04, 0.04, 3, C.STEEL_D);
  // Lower white promenade / saloon deckhouse (z = -31..+16, y = 4.2..7.2)
  b.box(0, 4.2, -7.5, 11.6, 3.0, 47.0, C.WHITE_WALL, true);
  b.box(0, 7.2, -7.5, 12.0, 0.24, 47.8, C.WOOD, true);
  for (const sx of [-1, 1]) {
    for (let i = 0; i < 8; i++) {
      const wz = -27 + i * 5.6;
      b.winX(sx * 5.8, 5.85, wz, 3.2, 1.15, sx, C.WHITE_TRIM, C.GLASS);
    }
    b.box(sx * 5.9, 8.2, -7.5, 0.09, 0.10, 47.0, C.WHITE_TRIM, true);
  }
  b.winZ(-3.2, 5.85, 16.0, 3.0, 1.1, 1, C.WHITE_TRIM, C.GLASS);
  b.winZ(3.2, 5.85, 16.0, 3.0, 1.1, 1, C.WHITE_TRIM, C.GLASS);
  // Boat deck superstructure (z = -24..+13, y = 7.4..10.2)
  b.box(0, 7.4, -5.5, 9.6, 2.8, 37.0, C.WHITE_WALL, true);
  b.box(0, 10.2, -5.5, 10.2, 0.24, 38.0, C.DECK_GRN, true);
  for (const sx of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const wz = -20 + i * 6.0;
      b.winX(sx * 4.8, 8.95, wz, 3.0, 1.05, sx, C.WHITE_TRIM, C.GLASS);
    }
    b.box(sx * 5.0, 11.1, -5.5, 0.09, 0.10, 37.2, C.WHITE_TRIM, true);
  }
  // Bridge / wheelhouse deck forward (z = +2..+12.5, y = 10.4..13.2) + bridge wings
  b.box(0, 10.4, 7.2, 8.6, 2.7, 10.5, C.WHITE_WALL, true);
  b.box(0, 10.4, 9.8, 12.8, 1.25, 2.6, C.WHITE_WALL, true);
  b.box(0, 13.1, 7.2, 9.1, 0.24, 11.0, C.ROOF_TIN_D, true);
  b.winZ(0, 11.95, 12.45, 7.2, 1.1, 1, C.STEEL_D, C.GLASS);
  for (const sx of [-1, 1]) {
    b.winX(sx * 4.3, 11.95, 7.4, 7.6, 1.05, sx, C.STEEL_D, C.GLASS);
  }
  // Classic raked 1960s coastal steamer funnel (no names or company emblems) + exhaust cowl
  b.extrudeX(0, 2.6, [
    [-7.5, 10.4], [-1.5, 10.4], [-3.2, 17.6], [-8.0, 17.6],
  ], C.HULL_BLK);
  b.extrudeX(0, 2.66, [
    [-7.65, 12.6], [-2.1, 12.6], [-2.75, 15.2], [-7.85, 15.2],
  ], C.HULL_RED);
  b.cylY(0, 17.6, -5.6, 0.55, 0.52, 0.85, 6, C.STEEL_D, true, false);
  // Radar & signal mast atop wheelhouse + aft radio mast
  b.cylY(0, 13.3, 8.8, 0.24, 0.14, 7.2, 5, C.WHITE_D, true, false);
  b.box(0, 18.2, 8.8, 3.6, 0.18, 0.22, C.STEEL_D, true);
  b.box(0, 16.4, 9.3, 1.6, 0.22, 0.9, C.WHITE_D, true);
  b.cylY(0, 12.6, -21.0, 0.18, 0.10, 6.4, 5, C.WHITE_D, true, false);
  // 4 shaped lifeboats in davits (2 per side on boat deck)
  for (const sx of [-1, 1]) {
    for (const lz of [-15.5, -6.0]) {
      const lx = sx * 5.25;
      b.loftZ([
        { z: lz - 3.1, pts: [[lx - 0.18, 8.45], [lx + 0.18, 8.45], [lx + 0.28, 9.3], [lx - 0.28, 9.3]] },
        { z: lz - 1.6, pts: [[lx - 0.62, 8.15], [lx + 0.62, 8.15], [lx + 0.78, 9.3], [lx - 0.78, 9.3]] },
        { z: lz + 1.6, pts: [[lx - 0.62, 8.15], [lx + 0.62, 8.15], [lx + 0.78, 9.3], [lx - 0.78, 9.3]] },
        { z: lz + 3.1, pts: [[lx - 0.18, 8.45], [lx + 0.18, 8.45], [lx + 0.28, 9.3], [lx - 0.28, 9.3]] },
      ], C.WHITE_TRIM, true, true);
      b.box(lx, 9.3, lz, 1.25, 0.22, 5.2, C.LIFEBOAT, true);
      b.box(lx, 7.45, lz - 2.6, 0.20, 2.0, 0.20, C.WHITE_D, true);
      b.box(lx, 7.45, lz + 2.6, 0.20, 2.0, 0.20, C.WHITE_D, true);
    }
  }
  // Aft panoramic lounge deckhouse (z = -24..-13, y = 10.4..12.4)
  b.box(0, 10.4, -18.5, 7.8, 2.0, 10.5, C.WHITE_WALL, true);
  b.box(0, 12.4, -18.5, 8.2, 0.20, 10.9, C.ROOF_TIN_D, true);
  b.winZ(0, 11.45, -23.75, 6.4, 0.95, -1, C.STEEL_D, C.GLASS);
}

// 1970s-80s Northern Norwegian Arctic stern trawler (~36 m long, 8.2 m beam, hull to y = -2.0) (<= 700 tris)
function buildTrawler(b) {
  const hullRing = (z, hw, yTop, keelW = hw * 0.62) => ({
    z,
    pts: [
      [-keelW, -2.0], [keelW, -2.0], [hw * 0.92, 0.2], [hw, yTop], [-hw, yTop], [-hw * 0.92, 0.2],
    ],
  });
  // Flared trawler steel hull with raised bow forecastle and transom stern ramp (-18..+18 m)
  b.loftZ([
    hullRing(-18.0, 3.5, 2.2, 2.2),
    hullRing(-10.0, 4.05, 2.3, 2.7),
    hullRing(2.0, 4.1, 2.6, 2.7),
    hullRing(10.0, 3.5, 3.4, 1.9),
    hullRing(15.5, 1.9, 4.1, 0.8),
    hullRing(18.2, 0.25, 4.5, 0.15),
  ], C.HULL_BLU, true, true);
  // Red anti-fouling boot-top band
  b.box(0, -0.45, -1.5, 8.3, 0.65, 24.0, C.HULL_RED, true);
  // Working aft trawl deck + side bulwarks (-17.8..+2.0) + foredeck anchor windlass
  b.box(0, 2.25, -8.0, 7.2, 0.14, 19.2, C.DECK_GRN, true);
  b.cylX(0, 4.0, 13.5, 0.42, 1.8, 6, C.STEEL_D);
  for (const sx of [-1, 1]) {
    b.box(sx * 3.75, 2.3, -8.0, 0.26, 1.05, 19.2, C.WHITE_D, true);
    // Stowed steel trawl otter boards (tråldører) against aft bulwarks
    b.box(sx * 3.42, 2.4, -15.8, 0.22, 1.55, 2.4, C.ROOF_RUST, true);
  }
  // Inclined stern trawl ramp cutout visual at -z
  b.rotBox(0, 1.35, -16.8, 3.2, 0.22, 3.6, 0.48, 0, 0, C.STEEL_D);
  // Forward two-tier deckhouse & wheelhouse (z = +0.5..+11.0)
  b.box(0, 2.6, 5.8, 6.8, 2.6, 9.6, C.WHITE_WALL, true);
  b.box(0, 5.2, 5.8, 7.1, 0.22, 10.0, C.ROOF_TIN_D, true);
  // Wheelhouse cab atop forward superstructure + bridge wings
  b.box(0, 5.4, 6.2, 5.4, 2.35, 5.8, C.WHITE_WALL, true);
  b.box(0, 5.4, 7.4, 7.4, 1.05, 1.8, C.WHITE_WALL, true);
  b.box(0, 7.75, 6.2, 5.9, 0.22, 6.3, C.ROOF_TIN_D, true);
  // Wrap-around wheelhouse windows + lower cabin porthole strips
  b.winZ(0, 6.75, 9.1, 4.6, 0.95, 1, C.STEEL_D, C.GLASS);
  b.winZ(0, 6.75, 3.3, 4.4, 0.95, -1, C.STEEL_D, C.GLASS);
  for (const sx of [-1, 1]) {
    b.winX(sx * 2.7, 6.75, 6.2, 4.4, 0.95, sx, C.STEEL_D, C.GLASS);
    b.winX(sx * 3.4, 4.0, 5.8, 5.8, 0.85, sx, C.STEEL_D, C.GLASS);
    b.cylX(sx * 3.05, 5.75, 4.2, 0.28, 1.0, 6, C.WHITE_TRIM); // life-raft canister
  }
  // Twin side exhaust funnels behind wheelhouse
  for (const sx of [-1, 1]) {
    b.box(sx * 2.35, 5.4, 1.8, 0.95, 3.6, 1.3, C.ORANGE_MUTE, true);
    b.box(sx * 2.35, 8.95, 1.8, 1.0, 0.45, 1.35, C.HULL_BLK, true);
  }
  // Heavy A-frame stern trawl gantry (-14.5) + mid-deck net gantry
  for (const sx of [-1, 1]) {
    b.tube([sx * 3.5, 2.4, -15.4], [sx * 2.8, 8.6, -13.8], 0.22, 0.18, 5, C.WHITE_D, false, true);
    b.tube([sx * 3.5, 2.4, -12.0], [sx * 2.8, 8.6, -13.8], 0.18, 0.16, 4, C.WHITE_D, false, false);
    b.tube([sx * 3.4, 2.4, -7.8], [sx * 2.9, 6.8, -7.8], 0.15, 0.13, 4, C.WHITE_D, false, true);
  }
  b.box(0, 8.35, -13.8, 6.4, 0.48, 0.52, C.WHITE_D, true);
  b.box(0, 6.65, -7.8, 6.1, 0.34, 0.36, C.WHITE_D, true);
  // Midships trawl winch & net drum on aft deck + aft net reel
  b.cylX(0, 3.1, -3.2, 0.72, 3.4, 8, C.STEEL_D);
  b.cylX(0, 3.0, -10.8, 0.62, 3.0, 8, C.WOOD_D);
  for (const sx of [-1, 1]) {
    b.box(sx * 1.9, 2.35, -3.2, 0.32, 1.45, 1.4, C.STEEL, true);
    b.box(sx * 1.7, 2.35, -10.8, 0.28, 1.30, 1.1, C.STEEL, true);
  }
  // Forward tripod radar mast atop wheelhouse + scanner bar
  b.cylY(0, 7.95, 6.8, 0.20, 0.11, 5.4, 5, C.WHITE_D, true, false);
  b.box(0, 12.2, 6.8, 2.2, 0.16, 0.20, C.STEEL_D, true);
  b.box(0, 13.35, 6.8, 1.5, 0.18, 0.22, C.WHITE_TRIM, true);
  b.tube([-1.1, 7.95, 5.4], [0, 11.4, 6.8], 0.08, 0.06, 4, C.WHITE_D);
  b.tube([1.1, 7.95, 5.4], [0, 11.4, 6.8], 0.08, 0.06, 4, C.WHITE_D);
}

// Hägglunds Bandvagn 206 (Bv 206) tracked articulated all-terrain carrier (in Norwegian Army service from 1981; 6.9 m x 1.87 m x 2.4 m) (<= 800 tris)
function buildBv206(b) {
  // Helper for one rubber track pod (0.62 m wide, ~2.35 m long, 5 roadwheels)
  const trackPod = (cx, cz, len) => {
    const h = 0.56, r = 0.26;
    // Outer rubber track belt profile extruded along X (6-point rounded track loop)
    const hl = len / 2;
    b.extrudeX(cx, 0.62, [
      [cz - hl + 0.22, 0.0],
      [cz + hl - 0.22, 0.0],
      [cz + hl, 0.28],
      [cz + hl - 0.18, h],
      [cz - hl + 0.18, h],
      [cz - hl, 0.28],
    ], C.RUBBER);
    // Drive sprocket + roadwheels visible along outer side
    for (const wz of [-hl + 0.30, -hl * 0.34, hl * 0.34, hl - 0.30]) {
      b.cylX(cx, 0.26, cz + wz, r * 0.78, 0.66, 6, C.ARMY_OD_D);
    }
  };

  // Front car tracked chassis (z = +0.55..+3.35) & Rear car tracked chassis (z = -3.35..-0.55)
  for (const sx of [-1, 1]) {
    trackPod(sx * 0.62, 1.95, 2.75);
    trackPod(sx * 0.62, -1.95, 2.75);
  }
  // Underbody steel beams & central articulated hydraulic steering hitch linking front and rear units
  b.box(0, 0.36, 1.95, 0.72, 0.34, 2.45, C.STEEL_D, true);
  b.box(0, 0.36, -1.95, 0.72, 0.34, 2.45, C.STEEL_D, true);
  b.box(0, 0.52, 0.0, 0.56, 0.36, 1.45, C.STEEL_D, true);
  for (const sx of [-1, 1]) {
    b.tube([sx * 0.42, 0.72, 0.62], [sx * 0.42, 0.72, -0.62], 0.07, 0.07, 4, C.STEEL, false, false);
  }

  // Front cab (fiberglass olive-drab body, sloped nose & windshield, z = +0.55..+3.45, y = 0.68..2.32)
  b.extrudeX(0, 1.84, [
    [0.55, 0.68],
    [3.42, 0.68],
    [3.45, 1.38],
    [3.12, 1.56],
    [2.78, 2.30],
    [0.55, 2.30],
  ], C.ARMY_OD);
  // Front cab roof hatch + roof rack rail + headlights + bumper
  b.box(0, 2.30, 1.65, 1.15, 0.10, 1.35, C.ARMY_OD_D, true);
  b.box(0, 0.72, 3.46, 1.82, 0.18, 0.12, C.STEEL_D, true);
  for (const sx of [-1, 1]) {
    b.box(sx * 0.68, 1.12, 3.45, 0.22, 0.16, 0.08, C.AMBER_L, true);
  }
  // Front windshield (angled quad matching cab slope) + side cab windows + rear cab window
  b.quad([-0.76, 1.60, 3.12], [0.76, 1.60, 3.12], [0.74, 2.22, 2.83], [-0.74, 2.22, 2.83], C.GLASS);
  for (const sx of [-1, 1]) {
    b.winX(sx * 0.92, 1.88, 2.15, 0.92, 0.56, sx, C.ARMY_OD_D, C.GLASS);
    b.winX(sx * 0.92, 1.88, 1.12, 0.72, 0.56, sx, C.ARMY_OD_D, C.GLASS);
  }

  // Rear troop/cargo cab (slightly taller box, z = -3.45..-0.55, y = 0.68..2.42)
  b.box(0, 0.68, -2.0, 1.86, 1.74, 2.90, C.ARMY_OD, true);
  // Slight canvas/fiberglass roof bevel cap + stowage rack
  b.box(0, 2.42, -2.0, 1.72, 0.09, 2.75, C.ARMY_OD_D, true);
  // Rear cab side windows + rear double door + jerrycan/spare stowage
  for (const sx of [-1, 1]) {
    b.winX(sx * 0.93, 1.90, -1.25, 0.78, 0.52, sx, C.ARMY_OD_D, C.GLASS);
    b.winX(sx * 0.93, 1.90, -2.55, 0.78, 0.52, sx, C.ARMY_OD_D, C.GLASS);
  }
  b.winZ(0, 1.90, -3.45, 0.72, 0.52, -1, C.ARMY_OD_D, C.GLASS);
  b.box(0, 0.76, -3.48, 0.92, 1.56, 0.06, C.ARMY_OD_D, true);
  // Whip radio antenna on rear left corner
  b.cylY(-0.78, 2.42, -3.25, 0.025, 0.015, 1.65, 3, C.STEEL_D, false, false);
}

// 1980s Nordic utility snowmobile (e.g., Lynx / Aktiv / Ski-Doo utility sled, ~2.8 m long) (<= 160 tris)
function buildSnowmobile(b) {
  // Rear rubber track & track tunnel (z = -1.25..+0.25)
  b.box(0, 0.0, -0.52, 0.50, 0.34, 1.55, C.RUBBER, true);
  b.box(0, 0.34, -0.45, 0.58, 0.14, 1.72, C.STEEL_D, true);
  // Long padded black seat + rear utility cargo rack
  b.box(0, 0.48, -0.48, 0.48, 0.32, 1.15, C.HULL_BLK, true);
  b.box(0, 0.48, -1.22, 0.54, 0.18, 0.32, C.STEEL, true);
  // Tapered nose cowl / engine hood (+z: 0.1..1.25, muted dark red)
  b.extrudeX(0, 0.68, [
    [0.10, 0.34], [1.25, 0.36], [1.32, 0.62], [0.85, 0.88], [0.10, 0.90],
  ], C.RED_WALL);
  // Smoked windscreen angled back + handlebars
  b.rotBox(0, 1.06, 0.35, 0.62, 0.44, 0.05, -0.42, 0, 0, C.GLASS);
  b.box(0, 0.96, 0.18, 0.78, 0.06, 0.06, C.STEEL_D, true);
  // Twin curved front skis + vertical telescopic suspension struts
  for (const sx of [-1, 1]) {
    b.box(sx * 0.44, 0.0, 0.92, 0.15, 0.06, 1.15, C.STEEL_D, true);
    b.rotBox(sx * 0.44, 0.10, 1.56, 0.15, 0.06, 0.28, -0.52, 0, 0, C.STEEL_D);
    b.cylY(sx * 0.44, 0.06, 0.86, 0.045, 0.045, 0.36, 4, C.STEEL, false, false);
  }
}

// 1970s-80s Norwegian rotary snow-blower truck (Scania/Mercedes 4x4 + Øveraasen front rotary blower head, ~8.2 m long) (<= 700 tris)
function buildSnowBlowerTruck(b) {
  // 4 large deep-tread 4x4 tires (x = +/-1.08, z = -2.1 and +1.55, r = 0.58)
  for (const sx of [-1, 1]) {
    for (const wz of [-2.1, 1.55]) {
      b.cylX(sx * 1.08, 0.58, wz, 0.58, 0.42, 8, C.RUBBER);
      b.cylX(sx * 1.12, 0.58, wz, 0.28, 0.38, 6, C.STEEL_L);
    }
  }
  // Heavy steel ladder chassis frame & axles
  b.box(0, 0.64, -0.3, 1.45, 0.32, 6.2, C.STEEL_D, true);
  b.box(0, 0.50, 1.55, 2.0, 0.20, 0.22, C.STEEL_D, true);
  b.box(0, 0.50, -2.1, 2.0, 0.20, 0.22, C.STEEL_D, true);
  // Forward cab-over-engine truck cab (z = +0.4..+2.65, y = 0.96..2.98, muted highway orange-ochre)
  b.extrudeX(0, 2.38, [
    [0.40, 0.96], [2.62, 0.96], [2.68, 1.98], [2.46, 2.98], [0.40, 2.98],
  ], C.ORANGE_MUTE);
  // Cab front windshield + side windows + headlights + side mirrors + roof sunvisor + amber beacon
  b.quad([-1.02, 2.06, 2.68], [1.02, 2.06, 2.68], [1.00, 2.86, 2.50], [-1.00, 2.86, 2.50], C.GLASS);
  b.box(0, 2.92, 2.62, 2.34, 0.14, 0.36, C.STEEL_D, true);
  for (const sx of [-1, 1]) {
    b.winX(sx * 1.19, 2.42, 1.55, 1.45, 0.72, sx, C.STEEL_D, C.GLASS);
    b.box(sx * 0.95, 1.38, 2.68, 0.28, 0.20, 0.08, C.AMBER_L, true);
    b.box(sx * 1.34, 2.32, 2.35, 0.12, 0.38, 0.16, C.STEEL_D, true);
    b.box(sx * 1.12, 1.24, -2.1, 0.48, 0.10, 1.45, C.STEEL_D, true); // rear wheel mudguard
  }
  b.box(0, 1.25, 2.66, 1.45, 0.52, 0.08, C.STEEL_D, true); // radiator grille
  b.cylY(0, 2.98, 1.85, 0.14, 0.12, 0.26, 6, C.AMBER_L, true, false);
  // Rear auxiliary diesel engine housing (powers rotary blower, z = -3.5..+0.15)
  b.box(0, 0.96, -1.7, 2.32, 1.58, 3.65, C.ORANGE_MUTE, true);
  b.box(0, 2.54, -1.7, 2.15, 0.16, 3.45, C.STEEL, true);
  for (const sx of [-1, 1]) {
    b.winX(sx * 1.16, 1.82, -1.7, 2.4, 0.78, sx, C.STEEL, C.STEEL_D);
  }
  b.cylY(-0.88, 2.54, -0.35, 0.10, 0.10, 1.35, 6, C.STEEL_D, true, false);
  b.box(0, 0.92, -3.56, 2.25, 0.24, 0.16, C.STEEL_D, true);

  // Front rotary snow-blower cutter head (snøfreser, z = +3.0..+4.35, 2.65 m wide)
  for (const sx of [-1, 1]) {
    b.box(sx * 0.65, 0.65, 2.88, 0.22, 0.36, 0.85, C.STEEL_D, true);
  }
  b.box(0, 0.12, 3.25, 2.68, 1.38, 0.38, C.ORANGE_MUTE, true);
  b.box(0, 1.38, 3.72, 2.68, 0.14, 1.02, C.ORANGE_MUTE, true);
  for (const sx of [-1, 1]) {
    b.box(sx * 1.30, 0.12, 3.72, 0.12, 1.36, 1.02, C.STEEL_D, true);
  }
  // Twin horizontal rotary cutting augers + radial cutter paddles inside blower head
  b.cylX(0, 0.52, 3.84, 0.30, 2.48, 8, C.STEEL_L);
  b.cylX(0, 1.04, 3.78, 0.24, 2.48, 6, C.STEEL);
  for (const ax of [-0.95, -0.32, 0.32, 0.95]) {
    b.rotBox(ax, 0.52, 3.84, 0.14, 0.76, 0.08, 0.55, 0, 0, C.STEEL_D);
  }
  // Tall curved snow-discharge chute rising from blower head (+z, y = 1.45..3.75)
  b.box(0.25, 1.48, 3.42, 0.62, 1.55, 0.58, C.ORANGE_MUTE, true);
  b.rotBox(0.45, 3.28, 3.42, 0.58, 0.85, 0.54, 0, 0, -0.62, C.ORANGE_MUTE);
  b.rotBox(0.88, 3.55, 3.42, 0.54, 0.52, 0.50, 0, 0, -1.18, C.STEEL_D);
}

// Short crooked bare mountain birch (fjellbjørk, ~4.0 m tall, November bare limbs) (<= 200 tris)
function buildBirchLow(b) {
  // Helper for crooked multi-segment branch
  const seg = (pts, r0, r1, n, hex) => {
    for (let i = 0; i < pts.length - 1; i++) {
      const t0 = i / (pts.length - 1), t1 = (i + 1) / (pts.length - 1);
      const ra = r0 * (1 - t0) + r1 * t0;
      const rb = r0 * (1 - t1) + r1 * t1;
      b.tube(pts[i], pts[i + 1], ra, rb, n, hex, false, i === pts.length - 2);
    }
  };
  // Root flare base
  b.cylY(0, 0, 0, 0.30, 0.18, 0.38, 5, C.BIRCH_DARK, false, false);
  // Main crooked leaning pale-bark trunk (splits low like subarctic fjellbjørk)
  seg([[0, 0.30, 0], [0.22, 1.15, 0.18], [-0.14, 2.15, 0.36], [0.28, 3.10, 0.12], [0.12, 3.85, 0.26]], 0.13, 0.032, 4, C.BIRCH_BARK);
  // Secondary leaning sister trunk from low fork
  seg([[0.05, 0.35, -0.04], [-0.36, 1.05, -0.24], [-0.62, 1.95, -0.10], [-0.42, 2.85, -0.34], [-0.75, 3.45, -0.18]], 0.10, 0.028, 4, C.BIRCH_BARK);
  // Low wind-bent third stem
  seg([[-0.06, 0.32, 0.06], [0.46, 0.88, -0.28], [0.92, 1.65, -0.45], [1.18, 2.38, -0.22]], 0.08, 0.025, 3, C.BIRCH_BARK);
  // Bare crooked upper branches & twigs (dark reddish-brown birch twigs)
  seg([[0.22, 1.15, 0.18], [0.78, 1.72, 0.56], [1.24, 2.28, 0.78]], 0.055, 0.018, 3, C.BIRCH_TWIG);
  seg([[-0.14, 2.15, 0.36], [-0.68, 2.68, 0.72], [-1.05, 3.22, 0.92]], 0.048, 0.016, 3, C.BIRCH_TWIG);
  seg([[0.28, 3.10, 0.12], [0.82, 3.55, -0.24], [1.12, 4.02, -0.42]], 0.042, 0.015, 3, C.BIRCH_TWIG);
  seg([[-0.62, 1.95, -0.10], [-1.18, 2.45, 0.18], [-1.48, 2.92, 0.05]], 0.045, 0.016, 3, C.BIRCH_TWIG);
  seg([[-0.42, 2.85, -0.34], [-0.12, 3.42, -0.78]], 0.038, 0.015, 3, C.BIRCH_TWIG);
  seg([[0.92, 1.65, -0.45], [1.42, 2.02, -0.82]], 0.038, 0.015, 3, C.BIRCH_TWIG);
}

// Simplified far LOD for low crooked bare mountain birch (<= 30 tris)
function buildBirchLowFar(b) {
  // 4 three-sided crooked trunk/limb tubes (4 * 6 = 24 tris)
  b.tube([0, 0, 0], [0.18, 1.75, 0.22], 0.16, 0.07, 3, C.BIRCH_BARK, false, false);
  b.tube([0.18, 1.75, 0.22], [0.24, 3.75, 0.14], 0.07, 0.025, 3, C.BIRCH_BARK, false, false);
  b.tube([0, 0.25, 0], [-0.65, 2.45, -0.22], 0.11, 0.03, 3, C.BIRCH_BARK, false, false);
  b.tube([0.12, 1.35, 0.16], [1.15, 2.45, -0.38], 0.06, 0.02, 3, C.BIRCH_TWIG, false, false);
}

const BUILDERS = {
  // Part 2: Villages
  house_no_a: buildHouseNoA,
  house_no_a_far: buildHouseNoAFar,
  house_no_b: buildHouseNoB,
  house_no_b_far: buildHouseNoBFar,
  house_no_c: buildHouseNoC,
  house_no_c_far: buildHouseNoCFar,
  farm_barn_no: buildFarmBarnNo,
  farm_barn_no_far: buildFarmBarnNoFar,
  cabin: buildCabin,
  rorbu: buildRorbu,
  boathouse: buildBoathouse,
  fish_rack: buildFishRack,
  fish_plant: buildFishPlant,
  church_no: buildChurchNo,
  church_no_far: buildChurchNoFar,
  school_no: buildSchoolNo,
  shop_no: buildShopNo,
  // Part 3: Fjord road and airfield
  road_tunnel: buildRoadTunnel,
  snow_shed_12: buildSnowShed12,
  guard_stones_12: buildGuardStones12,
  road_marker: buildRoadMarker,
  bridge_fjord_12: buildBridgeFjord12,
  rock_wall_a: buildRockWallA,
  rock_wall_b: buildRockWallB,
  boulder_group: buildBoulderGroup,
  aircraft_shelter_no: buildAircraftShelterNo,
  field_tower: buildFieldTower,
  runway_light: buildRunwayLight,
  radar_dome: buildRadarDome,
  fuel_tank_buried: buildFuelTankBuried,
  power_mast: buildPowerMast,
  ski_lift_no: buildSkiLiftNo,
  // Part 4: Boats and snow vehicles
  ferry_fjord: buildFerryFjord,
  coastal_steamer: buildCoastalSteamer,
  trawler: buildTrawler,
  bv206: buildBv206,
  snowmobile: buildSnowmobile,
  snow_blower_truck: buildSnowBlowerTruck,
  birch_low: buildBirchLow,
  birch_low_far: buildBirchLowFar,
};

export function buildNorwayGeo(THREE, name) {
  const fn = BUILDERS[name];
  if (!fn) throw new Error(`Unknown Norway piece: ${name}`);
  const b = makeBuilder(THREE);
  fn(b);
  return b.finish();
}
