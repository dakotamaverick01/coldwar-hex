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
};

export const NORWAY_NAMES = Object.keys(NORWAY_LIMITS);

// Muted, greyed November 1985 Troms / northern Norway palette (no bright saturation, no wall camo noise)
const C = {
  STONE: 0x676b6c,
  STONE_D: 0x4d5153,
  STONE_L: 0x7e8280,
  CONCRETE: 0x868985,
  CONCRETE_D: 0x656865,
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
  GLASS: 0x233039,
  DOOR_D: 0x3b352f,
  DOOR_BLU: 0x3c4d57,
  DOOR_GRN: 0x3c4d41,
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

  function finish() {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    return geo;
  }

  return { tri, quad, box, rotBox, cylY, extrudeX, extrudeZ, tube, winZ, winX, gableRoofX, gableRoofZ, cornerTrims, roofThinX, roofThinZ, finish };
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
};

export function buildNorwayGeo(THREE, name) {
  const fn = BUILDERS[name];
  if (!fn) throw new Error(`Unknown Norway piece: ${name}`);
  const b = makeBuilder(THREE);
  fn(b);
  return b.finish();
}
