/* Hof Hauptbahnhof evacuation scene models, October 1985 (Autumn Forge).
   Preview in neon/station.html.
   Exports STATION_LIMITS, STATION_NAMES, buildStationGeo(THREE, name, variant = 0).
   Metres, true sizes, y up, ground at y = 0, origin in the middle of feet/base.
   People and vehicles face +z.
   One BufferGeometry per name with position, normal, color (no uv), outward-wound faces.
   Muted, greyed 1985 palette; no company names, no writing, no emblems.
   For people, variants 0..3 vary coat, trousers, hair, luggage, and blanket colors. */

export const STATION_LIMITS = {
  // Part 1: Patients and nurses
  stretcher_carried: 520,
  stretcher_ground: 240,
  stretcher_nurse: 420,
  bed_wheeled: 420,
  wheelchair_pushed: 420,
  patient_crutches: 200,
  nurse_stand: 200,
  nurse_walk: 200,
  nurse_katrin: 240,
  doctor: 200,
  // Part 2: People waiting
  man_stand: 160,
  woman_stand: 160,
  man_suitcase: 180,
  woman_suitcase: 180,
  man_old: 180,
  woman_old: 180,
  teenager: 160,
  mother_child: 260,
  father_shoulders: 260,
  mother_baby: 200,
  sit_suitcase: 180,
  couple_hug: 260,
  family_blanket: 360,
  child_stand: 120,
  man_lookout: 170,
  railwayman: 200,
  policeman_by: 200,
};

export const STATION_NAMES = Object.keys(STATION_LIMITS);

// Muted, greyed 1985 palette — coats and blankets chosen to stand out clearly from mid-grey gravel (~0x787a76)
const C = {
  // Skin tones (muted warm)
  SKIN: 0xc9a184,
  SKIN_ALT: 0xbf9578,
  SKIN_PALE: 0xd0ae94,

  // Hair variants
  HAIR_DARK: 0x2c241e,
  HAIR_BROWN: 0x523928,
  HAIR_KATRIN: 0x5a402c,  // warm medium brown from neon/portraits/katrin_work.webp
  HAIR_BLOND: 0x8c764e,
  HAIR_GREY: 0x939490,
  HAIR_WHITE: 0xb8b8b2,

  // Hospital / Nurse / Doctor
  NURSE_BLUE: 0x5a82a4,     // 1985 West German Krankenschwester light blue dress
  NURSE_BLUE_D: 0x456888,
  NURSE_APRON: 0xd8d7ce,    // crisp off-white apron & cap
  NURSE_CARDI: 0x2d3848,    // dark navy cardigan for October chill
  NURSE_CARDI_D: 0x232b38,
  KATRIN_COAT: 0x5e543b,    // open olive-brown coat from katrin_work.webp
  KATRIN_COAT_D: 0x48402c,
  DOC_COAT: 0xd2d2c8,       // open white doctor coat
  DOC_SHIRT: 0x3b4d5e,
  CLIPBOARD: 0x5a3e28,
  PAPER: 0xcfcbb8,

  // Stretchers, beds, medical gear
  CANVAS: 0x8c8772,         // muted olive-tan stretcher canvas
  CANVAS_D: 0x6e6a58,
  POLE_ALU: 0x8e9394,       // DIN 13024 aluminum stretcher poles
  WOOD_POLE: 0x6c543c,
  PILLOW: 0xdcdad0,         // white pillow under patient head
  BED_FRAME: 0xc8c7bd,      // cream-white hospital bed frame
  CHROME: 0x9ca2a4,
  STEEL: 0x4c5256,
  STEEL_DARK: 0x2d3235,
  TIRE: 0x232524,
  PLASTER: 0xdad9d0,        // white leg cast
  IV_GLASS: 0xa8c0c8,       // glass infusion bottle (1985 West Germany)
  IV_FLUID: 0xc8d8dc,

  // Bearers / Workwear
  BEARER_JKT: 0x303a44,     // dark work jacket
  BEARER_JKT_D: 0x262e36,
  BEARER_PNT: 0x383c40,

  // Shoes / Leather
  SHOE_DARK: 0x242220,
  SHOE_BROWN: 0x463224,
  SHOE_WHITE: 0xc2c1b8,     // nurse/hospital clogs

  // Dressing gown
  ROBE_BLUE: 0x3a4f66,
  ROBE_BURG: 0x68343a,
  ROBE_GRN: 0x385242,
  ROBE_BRN: 0x5c4230,

  // 1985 DB Railwayman & Bavarian Police uniforms
  DB_BLUE: 0x243348,        // Deutsche Bundesbahn dark blue uniform
  DB_BLUE_D: 0x1b2636,
  DB_CAP_RED: 0x9c2e2c,     // iconic red Aufsicht/Fahrdienstleiter cap
  DB_DISC_WHT: 0xdad8ce,    // signal disc rim
  DB_DISC_GRN: 0x2f7044,    // signal disc green center (Zp9)
  POL_GRN: 0x355c3e,        // 1985 Bavarian Polizei moss-green jacket
  POL_GRN_D: 0x284730,
  POL_BEIGE: 0xa69672,      // 1985 Bavarian Polizei beige/sand trousers
  POL_CAP_WHT: 0xd4d3c9,    // white-topped police peaked cap

  // Civilian accessories
  SCARF_RED: 0x86423c,
  SCARF_OCHRE: 0x9e7e40,
  BABY_WRAP: 0xdad4c4,      // pale cream baby blanket
  TOY_BEAR: 0x8c603a,       // warm brown stuffed toy
  JEANS: 0x3c5068,
  HAT_DARK: 0x322e2c,
  HEADSCARF: 0x764044,      // muted wine/burgundy headscarf
};

// Variant palettes (0..3) for people: coat, trousers, hair, luggage, blanket
// Carefully distinct from mid-grey gravel (0x787a76) — no mid-grey-beige coats or white blankets!
const VARIANTS = [
  {
    coat: 0x2e3f54,       // deep navy wool coat
    coat2: 0x6d3638,      // muted burgundy coat
    trouser: 0x2c3036,    // charcoal trousers
    hair: C.HAIR_DARK,
    luggage: 0x5e3c26,    // brown leather suitcase
    blanket: 0x3a5268,    // grey-blue hospital blanket
    robe: C.ROBE_BLUE,
    skin: C.SKIN,
  },
  {
    coat: 0x3e4f38,       // dark loden forest green coat
    coat2: 0x866838,      // muted ochre/mustard coat
    trouser: 0x3d3630,    // dark brown trousers
    hair: C.HAIR_BROWN,
    luggage: 0x3a4652,    // slate-blue suitcase
    blanket: 0x6c4834,    // warm muted brown blanket
    robe: C.ROBE_BURG,
    skin: C.SKIN_PALE,
  },
  {
    coat: 0x5c3c2c,       // deep chestnut brown coat
    coat2: 0x3a4e5c,      // muted teal-slate coat
    trouser: 0x28323e,    // dark navy trousers
    hair: C.HAIR_BLOND,
    luggage: 0x683a36,    // dull red-brown suitcase
    blanket: 0x743838,    // dull brick-red blanket
    robe: C.ROBE_GRN,
    skin: C.SKIN_ALT,
  },
  {
    coat: 0x4e323c,       // muted plum/wine winter coat
    coat2: 0x3d4c3e,      // dark moss coat
    trouser: 0x343436,    // dark slate trousers
    hair: C.HAIR_GREY,
    luggage: 0x4c4230,    // olive-brown bag
    blanket: 0x465442,    // dark olive-moss blanket
    robe: C.ROBE_BRN,
    skin: C.SKIN,
  },
];

function getV(variant) {
  const i = ((Math.floor(Number(variant) || 0) % 4) + 4) % 4;
  return VARIANTS[i];
}

// ============================================================================
// GEOMETRY BUILDER (Outward-wound, flat-shaded vertex colors, no UV)
// ============================================================================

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
    quad(p[0], p[1], p[2], p[3], hex);
    quad(p[5], p[4], p[7], p[6], hex);
    quad(p[1], p[5], p[6], p[2], hex);
    quad(p[4], p[0], p[3], p[7], hex);
    quad(p[3], p[2], p[6], p[7], hex);
    quad(p[4], p[5], p[1], p[0], hex);
  }

  // Outward-wound tapered elliptical frustum along Y (great for coats, skirts, torsos, sloping shoulders)
  function ellipY(cx, y0, cz, rx0, rz0, rx1, rz1, h, n, hex, capTop = true, capBot = false, tiltZ = 0, shiftZ = 0) {
    const y1 = y0 + h;
    const step = Math.PI * 2 / n;
    const cz1 = cz + shiftZ + Math.sin(tiltZ) * h;
    for (let i = 0; i < n; i++) {
      const a0 = i * step, a1 = (i + 1) * step;
      const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
      const p00 = [cx + rx0 * c0, y0, cz + rz0 * s0];
      const p10 = [cx + rx0 * c1, y0, cz + rz0 * s1];
      const p11 = [cx + rx1 * c1, y1, cz1 + rz1 * s1];
      const p01 = [cx + rx1 * c0, y1, cz1 + rz1 * s0];
      quad(p10, p00, p01, p11, hex);
      if (capTop && (rx1 > 1e-4 || rz1 > 1e-4)) tri([cx, y1, cz1], p11, p01, hex);
      if (capBot && (rx0 > 1e-4 || rz0 > 1e-4)) tri([cx, y0, cz], p00, p10, hex);
    }
  }

  // Outward-wound tapered limb / tube connecting 3D points a -> b with n sides
  function limb(a, b, rA, rB, n, hex, capA = false, capB = true) {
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
    const step = Math.PI * 2 / n;
    const ringA = [], ringB = [];
    for (let i = 0; i < n; i++) {
      const ang = i * step, ca = Math.cos(ang), sa = Math.sin(ang);
      ringA.push([a[0] + (rx * ca + sx * sa) * rA, a[1] + (ry * ca + sy * sa) * rA, a[2] + (rz * ca + sz * sa) * rA]);
      ringB.push([b[0] + (rx * ca + sx * sa) * rB, b[1] + (ry * ca + sy * sa) * rB, b[2] + (rz * ca + sz * sa) * rB]);
    }
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      quad(ringA[j], ringA[i], ringB[i], ringB[j], hex);
      if (capA && rA > 1e-4) tri(a, ringA[i], ringA[j], hex);
      if (capB && rB > 1e-4) tri(b, ringB[j], ringB[i], hex);
    }
  }

  // Outward-wound low-poly ellipsoid (round heads, pillows, buns, caps)
  function oval(cx, cy, cz, rx, ry, rz, segs, rings, hex) {
    const stepA = Math.PI * 2 / segs;
    const ringPts = [];
    for (let r = 1; r < rings; r++) {
      const phi = -Math.PI / 2 + (r / rings) * Math.PI;
      const cp = Math.cos(phi), sp = Math.sin(phi);
      const pts = [];
      for (let i = 0; i < segs; i++) {
        const a = i * stepA;
        pts.push([cx + rx * cp * Math.cos(a), cy + ry * sp, cz + rz * cp * Math.sin(a)]);
      }
      ringPts.push(pts);
    }
    const bot = [cx, cy - ry, cz];
    const top = [cx, cy + ry, cz];
    // Bottom cap
    for (let i = 0; i < segs; i++) {
      const j = (i + 1) % segs;
      tri(bot, ringPts[0][i], ringPts[0][j], hex);
    }
    // Middle bands
    for (let r = 0; r < ringPts.length - 1; r++) {
      for (let i = 0; i < segs; i++) {
        const j = (i + 1) % segs;
        quad(ringPts[r][j], ringPts[r][i], ringPts[r + 1][i], ringPts[r + 1][j], hex);
      }
    }
    // Top cap
    const last = ringPts[ringPts.length - 1];
    for (let i = 0; i < segs; i++) {
      const j = (i + 1) % segs;
      tri(top, last[j], last[i], hex);
    }
  }

  // Outward-wound cylinder along X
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

  // Lofted blanket/body along Z from an array of cross-sections: { z, cx, yBot, yTop, halfW }
  // 5-point arch over the top (bottom rests on canvas/mattress, saving unseen underside tris)
  function loftArchZ(sections, hex, capStart = true, capEnd = true) {
    const rings = sections.map((s) => {
      const h = s.yTop - s.yBot;
      const w = s.halfW;
      const x = s.cx || 0;
      return [
        [x + w, s.yBot, s.z],
        [x + w * 0.92, s.yBot + h * 0.58, s.z],
        [x, s.yTop, s.z],
        [x - w * 0.92, s.yBot + h * 0.58, s.z],
        [x - w, s.yBot, s.z],
      ];
    });
    const m = rings[0].length;
    for (let k = 0; k < rings.length - 1; k++) {
      const r0 = rings[k], r1 = rings[k + 1];
      for (let i = 0; i < m - 1; i++) {
        quad(r0[i], r0[i + 1], r1[i + 1], r1[i], hex);
      }
    }
    if (capStart) {
      const r0 = rings[0];
      const c0 = [sections[0].cx || 0, sections[0].yBot, sections[0].z];
      for (let i = 0; i < m - 1; i++) tri(c0, r0[i + 1], r0[i], hex);
    }
    if (capEnd) {
      const rN = rings[rings.length - 1];
      const sN = sections[sections.length - 1];
      const cN = [sN.cx || 0, sN.yBot, sN.z];
      for (let i = 0; i < m - 1; i++) tri(cN, rN[i], rN[i + 1], hex);
    }
  }

  // Transform wrapper: apply rotation around Y and translation (ox, oy, oz) to any sub-builder
  function transformed(ox, oy, oz, ry, fn) {
    const startIdx = pos.length;
    fn();
    if (ry === 0 && ox === 0 && oy === 0 && oz === 0) return;
    const cy = Math.cos(ry), sy = Math.sin(ry);
    for (let i = startIdx; i < pos.length; i += 3) {
      const x = pos[i], y = pos[i + 1], z = pos[i + 2];
      pos[i] = ox + x * cy + z * sy;
      pos[i + 1] = oy + y;
      pos[i + 2] = oz - x * sy + z * cy;
      const nx = nor[i], nz = nor[i + 2];
      nor[i] = nx * cy + nz * sy;
      nor[i + 2] = -nx * sy + nz * cy;
    }
  }

  function finish() {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    return geo;
  }

  return { tri, quad, box, rotBox, ellipY, limb, oval, cylX, cylZ, loftArchZ, transformed, finish };
}

// ============================================================================
// SHARED HUMAN & MEDICAL HELPERS
// ============================================================================

// Sculpted round head with distinct hair crown (leaves face skin clearly visible on +z)
function addHead(b, cx, cy, cz, skinHex, hairHex, opts = {}) {
  const rx = opts.rx || 0.095;
  const ry = opts.ry || 0.115;
  const rz = opts.rz || 0.105;
  const segs = opts.segs || 5;
  const rings = opts.rings || 3;
  b.oval(cx, cy, cz, rx, ry, rz, segs, rings, skinHex);
  if (hairHex != null) {
    // Upper/rear hair dome using tapered frustum + crown cap (only 15 tris for segs=5!)
    b.ellipY(cx, cy + ry * 0.10, cz - rz * 0.18, rx * 1.07, rz * 0.96, rx * 0.55, rz * 0.50, ry * 0.95, segs, hairHex, true, false);
  }
  if (opts.bun) {
    b.ellipY(cx, cy - ry * 0.25, cz - rz * 1.05, rx * 0.48, rz * 0.44, rx * 0.28, rz * 0.26, ry * 0.55, 4, hairHex, true, true);
  }
  if (opts.nurseCap) {
    // Crisp white nurse cap perched on crown
    b.rotBox(cx, cy + ry * 1.06, cz - rz * 0.12, rx * 1.85, 0.075, 0.11, -0.25, 0, 0, C.NURSE_APRON);
  }
}

// DIN 13024 German folding canvas stretcher (real size: 2.30 m x 0.56 m, height on feet 0.14 m)
// Poles run along Z. bedY is the height of the canvas surface.
function addStretcherFrame(b, bedY, withFeet = true) {
  const halfW = 0.28;
  // Two aluminum poles running along Z (total length 2.26 m including handles)
  for (const sx of [-1, 1]) {
    b.box(sx * halfW, bedY - 0.018, 0, 0.036, 0.036, 2.26, C.POLE_ALU, false);
  }
  // Taut canvas bed between poles (1.84 m long)
  b.box(0, bedY - 0.02, 0, 0.52, 0.035, 1.84, C.CANVAS, withFeet);
  // Short skid feet when resting on the ground
  if (withFeet) {
    for (const sz of [-0.62, 0.62]) {
      b.box(-halfW + 0.02, Math.max(0, bedY - 0.14), sz, 0.04, 0.14, 0.09, C.STEEL_DARK, true);
      b.box(halfW - 0.02, Math.max(0, bedY - 0.14), sz, 0.04, 0.14, 0.09, C.STEEL_DARK, true);
    }
  }
}

// Lying patient on a stretcher (head at -z, feet at +z, facing upward +y)
// White pillow -> skin head with dark/grey hair -> shoulders -> chest -> raised knees -> raised feet under dark blanket -> arm on top
function addLyingPatient(b, bedY, v, opts = {}) {
  const hairHex = opts.hair || v.hair;
  const blanketHex = opts.blanket || v.blanket;
  const skinHex = opts.skin || v.skin;
  const armSide = opts.armSide || 1;
  const armReachOut = opts.armReachOut || false;

  // White pillow under head at -z
  b.ellipY(0, bedY + 0.015, -0.74, 0.23, 0.18, 0.19, 0.14, 0.11, 6, C.PILLOW, true, false);

  // Skin-colored head resting on pillow (clearly visible from above)
  b.oval(0, bedY + 0.18, -0.70, 0.095, 0.105, 0.112, 5, 3, skinHex);
  // Dark or grey hair crowning the top/back of head (-z side)
  b.ellipY(0, bedY + 0.13, -0.77, 0.102, 0.082, 0.072, 0.055, 0.14, 5, hairHex, true, false);

  // Upper shoulders/nightshirt peeking between head and blanket
  b.box(0, bedY + 0.03, -0.52, 0.34, 0.14, 0.14, C.PILLOW, true);

  // Lofted dark blanket with clear human contours: chest -> hips -> raised knees -> calf dip -> raised feet
  b.loftArchZ([
    { z: -0.46, yBot: bedY + 0.015, yTop: bedY + 0.24, halfW: 0.23 }, // shoulders / chest
    { z: 0.05, yBot: bedY + 0.015, yTop: bedY + 0.21, halfW: 0.21 },  // hips
    { z: 0.38, yBot: bedY + 0.015, yTop: bedY + 0.30, halfW: 0.19 },  // raised knees!
    { z: 0.64, yBot: bedY + 0.015, yTop: bedY + 0.17, halfW: 0.155 }, // calves dip
    { z: 0.80, yBot: bedY + 0.015, yTop: bedY + 0.26, halfW: 0.14 },  // raised feet!
    { z: 0.87, yBot: bedY + 0.015, yTop: bedY + 0.07, halfW: 0.12 },  // tucked end
  ], blanketHex, true, true);

  // One arm resting on top of the blanket (or reaching out toward kneeling nurse)
  if (armReachOut) {
    b.limb([0.19, bedY + 0.17, -0.40], [0.29, bedY + 0.18, -0.18], 0.045, 0.038, 4, C.PILLOW, false, true);
    b.limb([0.29, bedY + 0.18, -0.18], [0.36, bedY + 0.21, -0.05], 0.034, 0.028, 4, skinHex, false, true);
  } else {
    const sx = armSide;
    b.limb([sx * 0.20, bedY + 0.18, -0.40], [sx * 0.21, bedY + 0.24, -0.18], 0.044, 0.036, 4, C.PILLOW, false, true);
    b.limb([sx * 0.21, bedY + 0.24, -0.18], [sx * 0.03, bedY + 0.26, -0.06], 0.035, 0.028, 4, skinHex, false, true);
  }
}

// Stretcher bearer in dark work jacket & trousers, hands gripping poles at hip height
function addBearer(b, zCenter, gripDirZ, v) {
  const stride = gripDirZ > 0 ? 0.12 : -0.12;
  // Legs in walking stride + dark shoes
  b.limb([-0.11, 0.04, zCenter + stride], [-0.10, 0.86, zCenter], 0.062, 0.084, 4, C.BEARER_PNT, true, false);
  b.limb([0.11, 0.04, zCenter - stride], [0.10, 0.86, zCenter], 0.062, 0.084, 4, C.BEARER_PNT, true, false);
  b.box(-0.11, 0, zCenter + stride + 0.04, 0.10, 0.06, 0.20, C.SHOE_DARK, true);
  b.box(0.11, 0, zCenter - stride + 0.04, 0.10, 0.06, 0.20, C.SHOE_DARK, true);

  // Tapered dark work jacket + sloping shoulders
  b.ellipY(0, 0.78, zCenter, 0.21, 0.13, 0.22, 0.13, 0.56, 5, C.BEARER_JKT, false, true, 0.04);
  b.ellipY(0, 1.34, zCenter + 0.02, 0.22, 0.125, 0.09, 0.08, 0.11, 5, C.BEARER_JKT_D, true, false);

  // Arms reaching down to grip stretcher poles at x = +/- 0.28, y = 0.78
  const handZ = zCenter + gripDirZ * 0.10;
  for (const sx of [-1, 1]) {
    b.limb([sx * 0.21, 1.36, zCenter + 0.02], [sx * 0.27, 1.06, zCenter + gripDirZ * 0.05], 0.052, 0.044, 4, C.BEARER_JKT, false, false);
    b.limb([sx * 0.27, 1.06, zCenter + gripDirZ * 0.05], [sx * 0.28, 0.78, handZ], 0.042, 0.036, 4, v.skin, false, true);
  }

  // Round head with hair
  addHead(b, 0, 1.57, zCenter + 0.04, v.skin, v.hair, { segs: 5, rings: 3 });
}

// ============================================================================
// PART 1: PATIENTS AND NURSES
// ============================================================================

// 1. stretcher_carried (limit 520): Two bearers carrying a patient on a canvas stretcher
function buildStretcherCarried(b, v) {
  const bedY = 0.78;
  addStretcherFrame(b, bedY, false);
  addLyingPatient(b, bedY, v, { armSide: 1 });
  // Front bearer at +z (z = +1.14), gripping behind him (-z)
  addBearer(b, 1.14, -1, v);
  // Rear bearer at -z (z = -1.14), gripping ahead of him (+z)
  addBearer(b, -1.14, 1, { ...v, hair: C.HAIR_BROWN });
}

// 2. stretcher_ground (limit 240): Stretcher on short feet, patient under blanket, small bag beside it
function buildStretcherGround(b, v) {
  const bedY = 0.14;
  addStretcherFrame(b, bedY, true);
  addLyingPatient(b, bedY, v, { armSide: -1 });
  // Small personal travel bag resting on the ground beside the stretcher
  b.box(0.47, 0, -0.18, 0.20, 0.24, 0.34, v.luggage, true);
  b.box(0.47, 0.24, -0.18, 0.06, 0.05, 0.14, C.SHOE_DARK, true);
}

// 3. stretcher_nurse (limit 420): Stretcher on ground + nurse kneeling beside it holding patient's hand
function buildStretcherNurse(b, v) {
  const bedY = 0.14;
  addStretcherFrame(b, bedY, true);
  addLyingPatient(b, bedY, v, { armReachOut: true });

  // Nurse kneeling on right side (+x = 0.58, z = -0.08), facing -x (toward patient)
  b.transformed(0.58, 0, -0.08, -Math.PI / 2, () => {
    // Kneeling legs / flared blue skirt pooling near ground
    b.ellipY(0, 0.02, -0.06, 0.23, 0.26, 0.16, 0.14, 0.52, 6, C.NURSE_BLUE, false, true);
    // White apron front over kneeling lap
    b.ellipY(0, 0.08, 0.04, 0.15, 0.13, 0.12, 0.10, 0.46, 5, C.NURSE_APRON, false, false);
    // Shoes tucked behind
    b.box(-0.09, 0, -0.28, 0.09, 0.07, 0.16, C.SHOE_WHITE, true);
    b.box(0.09, 0, -0.28, 0.09, 0.07, 0.16, C.SHOE_WHITE, true);

    // Torso leaning gently forward toward patient
    b.ellipY(0, 0.52, 0.02, 0.16, 0.11, 0.19, 0.12, 0.44, 5, C.NURSE_CARDI, false, false, 0.22);
    // White apron bib visible on chest
    b.rotBox(0, 0.78, 0.16, 0.18, 0.26, 0.05, 0.22, 0, 0, C.NURSE_APRON);
    // Sloping shoulders
    b.ellipY(0, 0.94, 0.11, 0.19, 0.11, 0.08, 0.075, 0.09, 5, C.NURSE_CARDI_D, true, false);

    // Head looking gently down at patient
    addHead(b, 0, 1.12, 0.18, C.SKIN_PALE, v.hair, { segs: 5, rings: 3, bun: true, nurseCap: true });

    // Both arms reaching forward to hold patient's hand
    b.limb([-0.18, 0.93, 0.10], [-0.14, 0.62, 0.20], 0.045, 0.036, 4, C.NURSE_CARDI, false, false);
    b.limb([-0.14, 0.62, 0.20], [-0.03, 0.38, 0.24], 0.035, 0.028, 4, C.SKIN_PALE, false, true);
    b.limb([0.18, 0.93, 0.10], [0.15, 0.64, 0.22], 0.045, 0.036, 4, C.NURSE_CARDI, false, false);
    b.limb([0.15, 0.64, 0.22], [0.05, 0.40, 0.26], 0.035, 0.028, 4, C.SKIN_PALE, false, true);
  });
}

// 4. bed_wheeled (limit 420): Hospital bed on wheels, raised head end, side rails, half-sitting patient, drip stand
// Real 1985 German Krankenhausbett: ~2.10 m long, 0.94 m wide, mattress at 0.68 m
function buildBedWheeled(b, v) {
  const halfW = 0.44, halfL = 1.02, deckY = 0.56;
  // 4 caster wheels (6-sided so flat bottom touches y=0) + corner legs
  for (const sx of [-1, 1]) {
    for (const sz of [-0.90, 0.90]) {
      b.cylX(sx * halfW, 0.07, sz, 0.07, 0.04, 6, C.TIRE, sx > 0, sx < 0);
      b.box(sx * halfW, 0.14, sz, 0.045, deckY - 0.14, 0.045, C.BED_FRAME, true);
    }
  }
  // Under-frame & mattress (flat front half + raised backrest section at -z)
  b.box(0, deckY - 0.05, 0, halfW * 2, 0.06, halfL * 2, C.BED_FRAME, true);
  b.box(0, deckY + 0.01, 0.26, 0.84, 0.14, 1.32, C.PILLOW, true);
  b.rotBox(0, deckY + 0.28, -0.66, 0.82, 0.13, 0.72, 0.62, 0, 0, C.PILLOW);

  // Tubular head board (-z) and foot board (+z)
  for (const sz of [-halfL, halfL]) {
    const hTop = sz < 0 ? 1.18 : 0.96;
    b.box(-halfW, deckY, sz, 0.04, hTop - deckY, 0.04, C.BED_FRAME, true);
    b.box(halfW, deckY, sz, 0.04, hTop - deckY, 0.04, C.BED_FRAME, true);
    b.box(0, hTop - 0.04, sz, halfW * 2 + 0.04, 0.04, 0.04, C.BED_FRAME, true);
  }
  // Chrome side rails (left and right)
  for (const sx of [-1, 1]) {
    b.box(sx * (halfW + 0.02), deckY + 0.34, 0.05, 0.025, 0.03, 1.24, C.CHROME, true);
    for (const sz of [-0.52, 0.62]) {
      b.box(sx * (halfW + 0.02), deckY, sz, 0.025, 0.36, 0.025, C.CHROME, true);
    }
  }

  // Half-sitting patient
  b.rotBox(0, deckY + 0.44, -0.72, 0.52, 0.12, 0.32, 0.62, 0, 0, C.PILLOW);
  addHead(b, 0, deckY + 0.65, -0.58, v.skin, v.hair, { segs: 5, rings: 3 });
  b.ellipY(0, deckY + 0.20, -0.34, 0.22, 0.14, 0.21, 0.13, 0.36, 5, C.PILLOW, true, false, -0.52);

  // Dark blanket draped over lap, raised knees, and feet
  b.loftArchZ([
    { z: -0.32, yBot: deckY + 0.14, yTop: deckY + 0.40, halfW: 0.25 },
    { z: 0.34, yBot: deckY + 0.14, yTop: deckY + 0.47, halfW: 0.23 }, // raised knees
    { z: 0.64, yBot: deckY + 0.14, yTop: deckY + 0.30, halfW: 0.19 }, // calves dip
    { z: 0.80, yBot: deckY + 0.14, yTop: deckY + 0.40, halfW: 0.17 }, // raised feet
    { z: 0.88, yBot: deckY + 0.14, yTop: deckY + 0.20, halfW: 0.15 },
  ], v.blanket, true, true);

  // One arm resting on top of the blanket
  b.limb([0.21, deckY + 0.44, -0.42], [0.24, deckY + 0.38, -0.18], 0.044, 0.036, 4, C.PILLOW, false, false);
  b.limb([0.24, deckY + 0.38, -0.18], [0.06, deckY + 0.41, -0.04], 0.034, 0.028, 4, v.skin, false, true);

  // IV drip stand clamped at head-left corner (-x, -z) with hanging glass drip bottle
  const ivX = -halfW - 0.06, ivZ = -0.78;
  b.box(ivX, deckY, ivZ, 0.024, 1.32, 0.024, C.CHROME, true);
  b.box(ivX + 0.08, 1.86, ivZ, 0.18, 0.022, 0.022, C.CHROME, true);
  b.box(ivX + 0.14, 1.62, ivZ, 0.08, 0.18, 0.08, C.IV_GLASS, false);
}

// 5. wheelchair_pushed (limit 420): Old patient in wheelchair with blanket over knees, pushed by nurse
function buildWheelchairPushed(b, v) {
  const cz = 0.24;
  // Two big rear wheels (r = 0.30 m) + small front casters
  for (const sx of [-1, 1]) {
    b.cylX(sx * 0.34, 0.30, cz - 0.08, 0.30, 0.035, 8, C.TIRE, sx > 0, sx < 0);
    b.cylX(sx * 0.27, 0.09, cz + 0.32, 0.09, 0.03, 6, C.TIRE, sx > 0, sx < 0);
    // Push-handle uprights + armrests
    b.box(sx * 0.28, 0.48, cz - 0.18, 0.028, 0.48, 0.028, C.CHROME, true);
    b.box(sx * 0.28, 0.93, cz - 0.29, 0.032, 0.032, 0.22, C.STEEL_DARK, true);
    b.box(sx * 0.28, 0.66, cz + 0.06, 0.04, 0.035, 0.42, C.STEEL_DARK, true);
  }
  // Seat, backrest, footrests
  b.box(0, 0.46, cz + 0.04, 0.50, 0.05, 0.42, C.STEEL_DARK, true);
  b.rotBox(0, 0.72, cz - 0.17, 0.48, 0.46, 0.045, -0.14, 0, 0, C.STEEL_DARK);
  b.box(0, 0.14, cz + 0.40, 0.40, 0.03, 0.14, C.STEEL, true);

  // Elderly patient seated in wheelchair
  b.ellipY(0, 0.52, cz - 0.02, 0.19, 0.14, 0.18, 0.12, 0.44, 5, v.coat, true, false, 0.06);
  addHead(b, 0, 1.07, cz + 0.04, C.SKIN_PALE, C.HAIR_GREY, { segs: 5, rings: 3 });
  // Dark blanket draped over patient's lap and knees down to footrest
  b.loftArchZ([
    { z: cz - 0.04, yBot: 0.48, yTop: 0.68, halfW: 0.21 },
    { z: cz + 0.28, yBot: 0.42, yTop: 0.66, halfW: 0.20 },
    { z: cz + 0.44, yBot: 0.16, yTop: 0.30, halfW: 0.16 },
  ], v.blanket, true, true);

  // Nurse standing behind (-z = -0.46), pushing the wheelchair
  const nz = -0.46;
  b.limb([-0.09, 0.01, nz + 0.10], [-0.08, 0.54, nz + 0.02], 0.050, 0.052, 4, C.SKIN_PALE, true, false);
  b.limb([0.09, 0.01, nz - 0.10], [0.08, 0.54, nz - 0.02], 0.050, 0.052, 4, C.SKIN_PALE, true, false);
  b.box(-0.09, 0, nz + 0.14, 0.09, 0.055, 0.18, C.SHOE_WHITE, true);
  b.box(0.09, 0, nz - 0.06, 0.09, 0.055, 0.18, C.SHOE_WHITE, true);
  // Flared light-blue nurse dress skirt + white apron front
  b.ellipY(0, 0.46, nz, 0.24, 0.18, 0.14, 0.11, 0.50, 5, C.NURSE_BLUE, false, true);
  b.ellipY(0, 0.50, nz + 0.04, 0.16, 0.15, 0.12, 0.10, 0.46, 4, C.NURSE_APRON, false, false);
  // Upper torso in dark cardigan leaning slightly forward
  b.ellipY(0, 0.94, nz, 0.15, 0.10, 0.19, 0.11, 0.42, 5, C.NURSE_CARDI, true, false, 0.14);
  b.rotBox(0, 1.18, nz + 0.14, 0.15, 0.22, 0.04, 0.14, 0, 0, C.NURSE_APRON);
  // Head + white nurse cap
  addHead(b, 0, 1.50, nz + 0.08, C.SKIN, v.hair, { segs: 5, rings: 3, nurseCap: true });
  // Arms reaching forward to wheelchair handles (single angled limb per arm)
  for (const sx of [-1, 1]) {
    b.limb([sx * 0.18, 1.32, nz + 0.06], [sx * 0.28, 0.94, cz - 0.35], 0.044, 0.030, 4, C.NURSE_CARDI, false, true);
  }
}

// 6. patient_crutches (limit 200): Man in dressing gown on crutches, one leg in white plaster
function buildPatientCrutches(b, v) {
  // Right leg (standing, bearing weight, dark trouser + slipper)
  b.limb([0.11, 0.04, 0.0], [0.10, 0.62, 0.0], 0.060, 0.072, 4, v.trouser, true, false);
  b.box(0.11, 0, 0.04, 0.10, 0.06, 0.20, C.SHOE_BROWN, true);

  // Left leg in bulky WHITE PLASTER CAST, slightly bent forward & off ground
  b.limb([-0.12, 0.64, 0.02], [-0.14, 0.14, 0.12], 0.084, 0.074, 4, C.PLASTER, false, true);
  b.box(-0.14, 0.10, 0.17, 0.12, 0.08, 0.19, C.PLASTER, true);

  // Belted dressing gown widening downward to below knee + upper torso + sloping shoulders
  b.ellipY(0, 0.56, 0, 0.24, 0.17, 0.18, 0.13, 0.44, 5, v.robe, false, true);
  b.ellipY(0, 1.00, 0, 0.18, 0.13, 0.22, 0.13, 0.38, 5, v.robe, false, false);
  b.ellipY(0, 1.38, 0, 0.22, 0.125, 0.09, 0.08, 0.10, 5, v.robe, true, false);
  b.box(0, 1.24, 0.12, 0.10, 0.18, 0.04, C.PILLOW, true);

  // Head
  addHead(b, 0, 1.59, 0.02, v.skin, v.hair, { segs: 5, rings: 3 });

  // Arms gripping crutches + two splayed underarm crutches
  for (const sx of [-1, 1]) {
    b.limb([sx * 0.22, 1.36, 0.0], [sx * 0.33, 0.88, 0.07], 0.050, 0.034, 4, v.robe, false, true);
    b.box(sx * 0.26, 1.29, 0.02, 0.05, 0.04, 0.18, C.SHOE_BROWN, true);
    b.limb([sx * 0.26, 1.30, 0.02], [sx * 0.38, 0.0, 0.06], 0.020, 0.016, 4, C.WOOD_POLE, false, false);
  }
}

// Shared nurse body builder (used by nurse_stand and nurse_walk)
// Light blue dress to below knee, crisp white apron (bib + skirt), dark cardigan, white cap!
function addNurseFigure(b, v, walking = false) {
  const s = walking ? 0.15 : 0.03;
  // Legs apart + white nursing shoes
  b.limb([-0.09, 0.03, s], [-0.08, 0.54, s * 0.3], 0.044, 0.052, 4, C.SKIN_PALE, true, false);
  b.limb([0.09, 0.03, -s], [0.08, 0.54, -s * 0.3], 0.044, 0.052, 4, C.SKIN_PALE, true, false);
  b.box(-0.09, 0, s + 0.04, 0.085, 0.055, 0.18, C.SHOE_WHITE, true);
  b.box(0.09, 0, -s + 0.04, 0.085, 0.055, 0.18, C.SHOE_WHITE, true);

  // Flared light-blue dress skirt widening downward (y = 0.44 .. 0.96)
  b.ellipY(0, 0.44, 0, 0.25, 0.18, 0.145, 0.115, 0.52, 5, C.NURSE_BLUE, false, true);

  // Crisp white apron skirt on the front (+z) of the blue dress
  b.ellipY(0, 0.48, 0.045, 0.175, 0.15, 0.125, 0.10, 0.48, 4, C.NURSE_APRON, false, false);

  // Open dark cardigan over shoulders & sides of torso
  const lean = walking ? 0.07 : 0.0;
  b.ellipY(0, 0.95, 0, 0.155, 0.11, 0.195, 0.12, 0.38, 5, C.NURSE_CARDI, false, false, lean);
  b.ellipY(0, 1.33, lean * 0.38, 0.195, 0.115, 0.08, 0.075, 0.09, 5, C.NURSE_CARDI_D, true, false);

  // White apron bib visible in front of the open cardigan
  b.rotBox(0, 1.15, 0.115 + lean * 0.2, 0.16, 0.28, 0.045, lean, 0, 0, C.NURSE_APRON);

  // Round head with hair + crisp white nurse cap
  addHead(b, 0, 1.53, 0.02 + lean * 0.5, v.skin, v.hair, { segs: 5, rings: 3, nurseCap: true });

  // Arms in dark cardigan sleeves
  if (walking) {
    b.limb([-0.19, 1.32, 0.02], [-0.22, 1.04, -0.10], 0.046, 0.038, 4, C.NURSE_CARDI, false, false);
    b.limb([-0.22, 1.04, -0.10], [-0.20, 0.80, -0.16], 0.036, 0.028, 4, v.skin, false, true);
    b.limb([0.19, 1.32, 0.02], [0.22, 1.06, 0.12], 0.046, 0.038, 4, C.NURSE_CARDI, false, false);
    b.limb([0.22, 1.06, 0.12], [0.19, 0.86, 0.22], 0.036, 0.028, 4, v.skin, false, true);
  } else {
    b.limb([-0.19, 1.32, 0.0], [-0.22, 1.04, 0.06], 0.046, 0.038, 4, C.NURSE_CARDI, false, false);
    b.limb([-0.22, 1.04, 0.06], [-0.07, 0.90, 0.16], 0.036, 0.028, 4, v.skin, false, true);
    b.limb([0.19, 1.32, 0.0], [0.22, 1.04, 0.06], 0.046, 0.038, 4, C.NURSE_CARDI, false, false);
    b.limb([0.22, 1.04, 0.06], [0.07, 0.90, 0.16], 0.036, 0.028, 4, v.skin, false, true);
  }
}

// 7. nurse_stand (limit 200)
function buildNurseStand(b, v) {
  addNurseFigure(b, v, false);
}

// 8. nurse_walk (limit 200)
function buildNurseWalk(b, v) {
  addNurseFigure(b, v, true);
}

// 9. nurse_katrin (limit 240): Main nurse from neon/portraits/katrin_work.webp
// Brown hair tied back in low bun, open olive-brown coat over white collar & light blue dress,
// raising one arm high as if calling the stretcher bearers over.
function buildNurseKatrin(b) {
  // Legs planted slightly apart, dark autumn shoes
  b.limb([-0.10, 0.03, 0.04], [-0.09, 0.54, 0.02], 0.046, 0.054, 4, C.SKIN_PALE, true, false);
  b.limb([0.10, 0.03, -0.04], [0.09, 0.54, -0.02], 0.046, 0.054, 4, C.SKIN_PALE, true, false);
  b.box(-0.10, 0, 0.08, 0.09, 0.055, 0.19, C.SHOE_DARK, true);
  b.box(0.10, 0, 0.00, 0.09, 0.055, 0.19, C.SHOE_DARK, true);

  // Light blue dress skirt visible below & in front of the open coat
  b.ellipY(0, 0.44, 0.02, 0.21, 0.15, 0.14, 0.11, 0.54, 6, C.NURSE_BLUE, false, true);

  // Open olive-brown tailored autumn coat widening downward
  b.ellipY(0, 0.48, -0.035, 0.27, 0.175, 0.175, 0.125, 0.50, 6, C.KATRIN_COAT, false, true);
  b.ellipY(0, 0.96, -0.02, 0.175, 0.125, 0.21, 0.13, 0.40, 6, C.KATRIN_COAT, false, false);
  b.ellipY(0, 1.35, -0.02, 0.21, 0.125, 0.085, 0.08, 0.10, 5, C.KATRIN_COAT_D, true, false);

  // Crisp white shirt collar at V-neck + light-blue dress strip below it
  b.box(0, 1.24, 0.105, 0.14, 0.16, 0.04, C.NURSE_APRON, true);
  b.box(0, 0.96, 0.105, 0.13, 0.28, 0.04, C.NURSE_BLUE, true);

  // Katrin's head: warm medium brown hair tied back in a low bun (matches katrin_work.webp)
  addHead(b, 0, 1.56, 0.01, C.SKIN_PALE, C.HAIR_KATRIN, { segs: 5, rings: 3, bun: true });

  // Right arm (+x) raised high, waving / calling stretcher bearers over!
  b.limb([0.20, 1.35, 0.0], [0.34, 1.56, 0.08], 0.050, 0.042, 4, C.KATRIN_COAT, false, false);
  b.limb([0.34, 1.56, 0.08], [0.36, 1.84, 0.14], 0.040, 0.032, 4, C.KATRIN_COAT, false, true);
  b.oval(0.36, 1.89, 0.15, 0.038, 0.052, 0.028, 4, 3, C.SKIN_PALE);

  // Left arm (-x) resting naturally at side
  b.limb([-0.20, 1.35, 0.0], [-0.25, 1.06, 0.04], 0.050, 0.042, 4, C.KATRIN_COAT, false, false);
  b.limb([-0.25, 1.06, 0.04], [-0.22, 0.80, 0.10], 0.038, 0.030, 4, C.SKIN_PALE, false, true);
}

// 10. doctor (limit 200): Open white coat over dark trousers, holding clipboard
function buildDoctor(b, v) {
  // Legs apart in dark trousers + dark shoes
  b.limb([-0.11, 0.04, 0.02], [-0.10, 0.72, 0.0], 0.062, 0.075, 4, v.trouser, true, false);
  b.limb([0.11, 0.04, -0.02], [0.10, 0.72, 0.0], 0.062, 0.075, 4, v.trouser, true, false);
  b.box(-0.11, 0, 0.06, 0.10, 0.06, 0.21, C.SHOE_DARK, true);
  b.box(0.11, 0, 0.02, 0.10, 0.06, 0.21, C.SHOE_DARK, true);

  // Dark inner sweater/trousers strip visible down front of open coat
  b.box(0, 0.68, 0.07, 0.15, 0.68, 0.12, C.DOC_SHIRT, true);

  // Open white doctor coat widening slightly downward + sloping shoulders
  b.ellipY(0, 0.66, -0.02, 0.24, 0.16, 0.20, 0.13, 0.42, 6, C.DOC_COAT, false, true);
  b.ellipY(0, 1.06, -0.01, 0.20, 0.13, 0.23, 0.135, 0.34, 6, C.DOC_COAT, false, false);
  b.ellipY(0, 1.40, -0.01, 0.23, 0.13, 0.095, 0.085, 0.10, 5, C.DOC_COAT, true, false);

  // Round head with hair
  addHead(b, 0, 1.62, 0.01, v.skin, v.hair, { segs: 5, rings: 3 });

  // Left arm (-x) bent holding a dark clipboard with pale paper sheet in front
  b.limb([-0.22, 1.38, 0.0], [-0.26, 1.10, 0.08], 0.052, 0.044, 4, C.DOC_COAT, false, false);
  b.limb([-0.26, 1.10, 0.08], [-0.12, 1.06, 0.24], 0.042, 0.034, 4, C.DOC_COAT, false, true);
  b.rotBox(-0.08, 1.10, 0.28, 0.22, 0.29, 0.022, -0.45, 0.15, 0, C.CLIPBOARD);
  b.rotBox(-0.08, 1.11, 0.292, 0.18, 0.24, 0.012, -0.45, 0.15, 0, C.PAPER);

  // Right arm (+x) bent across chest / holding pen near clipboard
  b.limb([0.22, 1.38, 0.0], [0.25, 1.12, 0.08], 0.052, 0.044, 4, C.DOC_COAT, false, false);
  b.limb([0.25, 1.12, 0.08], [0.04, 1.12, 0.26], 0.038, 0.030, 4, v.skin, false, true);
}

// ============================================================================
// PART 2: PEOPLE WAITING
// ============================================================================

// 11. man_stand (limit 160): Adult man in autumn winter coat, legs apart, one hand tucked / arms natural
function buildManStand(b, v) {
  b.limb([-0.11, 0.04, 0.03], [-0.10, 0.72, 0.0], 0.062, 0.078, 4, v.trouser, false, false);
  b.limb([0.11, 0.04, -0.03], [0.10, 0.72, 0.0], 0.062, 0.078, 4, v.trouser, false, false);
  b.box(-0.11, 0, 0.07, 0.10, 0.06, 0.21, C.SHOE_DARK, true);
  b.box(0.11, 0, 0.01, 0.10, 0.06, 0.21, C.SHOE_DARK, true);
  // Winter coat widening downward + upper torso + sloping shoulders
  b.ellipY(0, 0.64, 0, 0.25, 0.165, 0.205, 0.135, 0.42, 5, v.coat, false, true);
  b.ellipY(0, 1.05, 0, 0.205, 0.135, 0.235, 0.135, 0.34, 5, v.coat, false, false);
  b.ellipY(0, 1.39, 0, 0.235, 0.13, 0.095, 0.085, 0.10, 5, v.coat, true, false);
  // Warm scarf around collar
  b.ellipY(0, 1.41, 0.02, 0.12, 0.10, 0.11, 0.09, 0.08, 4, C.SCARF_OCHRE, false, false);
  addHead(b, 0, 1.61, 0.01, v.skin, v.hair, { segs: 5, rings: 3 });
  // Left arm hanging with slight bend; right arm tucked into coat pocket
  b.limb([-0.23, 1.37, 0.0], [-0.27, 1.06, 0.02], 0.052, 0.044, 4, v.coat, false, false);
  b.limb([-0.27, 1.06, 0.02], [-0.23, 0.80, 0.06], 0.042, 0.032, 4, v.skin, false, true);
  b.limb([0.23, 1.37, 0.0], [0.22, 0.88, 0.05], 0.052, 0.038, 4, v.coat, false, true);
}

// 12. woman_stand (limit 160): Adult woman in flared A-line winter coat, boots, handbag over arm
function buildWomanStand(b, v) {
  b.limb([-0.09, 0.04, 0.03], [-0.08, 0.56, 0.0], 0.048, 0.056, 4, C.SHOE_DARK, false, false);
  b.limb([0.09, 0.04, -0.03], [0.08, 0.56, 0.0], 0.048, 0.056, 4, C.SHOE_DARK, false, false);
  b.box(-0.09, 0, 0.06, 0.09, 0.055, 0.19, C.SHOE_DARK, true);
  b.box(0.09, 0, 0.00, 0.09, 0.055, 0.19, C.SHOE_DARK, true);
  // Flared winter coat widening downward to below knee
  b.ellipY(0, 0.48, 0, 0.27, 0.19, 0.165, 0.125, 0.52, 5, v.coat2, false, false);
  b.ellipY(0, 0.99, 0, 0.165, 0.125, 0.205, 0.125, 0.36, 5, v.coat2, false, false);
  b.ellipY(0, 1.35, 0, 0.205, 0.12, 0.085, 0.08, 0.09, 5, v.coat2, true, false);
  // Scarf
  b.ellipY(0, 1.38, 0.02, 0.11, 0.095, 0.10, 0.085, 0.07, 4, C.SCARF_RED, false, false);
  addHead(b, 0, 1.56, 0.01, v.skin, v.hair, { segs: 5, rings: 3 });
  // Left arm bent in front; right arm holding handbag
  b.limb([-0.20, 1.33, 0.0], [-0.23, 1.05, 0.05], 0.046, 0.038, 4, v.coat2, false, false);
  b.limb([-0.23, 1.05, 0.05], [-0.08, 0.94, 0.15], 0.036, 0.028, 4, v.skin, false, true);
  b.limb([0.20, 1.33, 0.0], [0.23, 0.84, 0.07], 0.046, 0.032, 4, v.coat2, false, true);
  b.box(0.26, 0.62, 0.08, 0.09, 0.22, 0.24, v.luggage, true);
}

// 13. man_suitcase (limit 180): Man in winter coat carrying a 1980s hard-shell suitcase
function buildManSuitcase(b, v) {
  b.limb([-0.12, 0.04, 0.04], [-0.10, 0.72, 0.0], 0.062, 0.078, 4, v.trouser, true, false);
  b.limb([0.11, 0.04, -0.04], [0.10, 0.72, 0.0], 0.062, 0.078, 4, v.trouser, true, false);
  b.box(-0.12, 0, 0.08, 0.10, 0.06, 0.21, C.SHOE_DARK, true);
  b.box(0.11, 0, 0.00, 0.10, 0.06, 0.21, C.SHOE_DARK, true);
  b.ellipY(-0.01, 0.64, 0, 0.25, 0.165, 0.205, 0.135, 0.42, 6, v.coat, false, true);
  b.ellipY(-0.02, 1.05, 0, 0.205, 0.135, 0.235, 0.135, 0.34, 6, v.coat, false, false);
  b.ellipY(-0.02, 1.39, 0, 0.235, 0.13, 0.095, 0.085, 0.10, 5, v.coat, true, false);
  addHead(b, -0.02, 1.61, 0.01, v.skin, v.hair, { segs: 5, rings: 3 });
  b.limb([-0.24, 1.37, 0.0], [-0.30, 1.06, 0.03], 0.052, 0.042, 4, v.coat, false, false);
  b.limb([-0.30, 1.06, 0.03], [-0.27, 0.80, 0.07], 0.040, 0.030, 4, v.skin, false, true);
  b.limb([0.22, 1.36, 0.0], [0.29, 0.72, 0.02], 0.052, 0.036, 4, v.coat, false, true);
  b.box(0.35, 0.16, 0.02, 0.18, 0.48, 0.62, v.luggage, false);
  b.box(0.34, 0.64, 0.02, 0.05, 0.07, 0.16, C.SHOE_DARK, true);
}

// 14. woman_suitcase (limit 180): Woman in winter coat carrying a suitcase in hand
function buildWomanSuitcase(b, v) {
  b.limb([-0.10, 0.04, 0.04], [-0.09, 0.56, 0.0], 0.048, 0.056, 4, C.SHOE_DARK, true, false);
  b.limb([0.10, 0.04, -0.04], [0.09, 0.56, 0.0], 0.048, 0.056, 4, C.SHOE_DARK, true, false);
  b.box(-0.10, 0, 0.08, 0.09, 0.055, 0.19, C.SHOE_DARK, true);
  b.box(0.10, 0, 0.00, 0.09, 0.055, 0.19, C.SHOE_DARK, true);
  b.ellipY(0, 0.48, 0, 0.27, 0.19, 0.165, 0.125, 0.52, 6, v.coat2, false, true);
  b.ellipY(0, 0.99, 0, 0.165, 0.125, 0.205, 0.125, 0.36, 6, v.coat2, false, false);
  b.ellipY(0, 1.35, 0, 0.205, 0.12, 0.085, 0.08, 0.09, 5, v.coat2, true, false);
  addHead(b, 0, 1.56, 0.01, v.skin, v.hair, { segs: 5, rings: 3 });
  b.limb([-0.20, 1.33, 0.0], [-0.23, 1.08, 0.08], 0.046, 0.038, 4, v.coat2, false, false);
  b.limb([-0.23, 1.08, 0.08], [-0.06, 1.14, 0.16], 0.035, 0.028, 4, v.skin, false, true);
  b.limb([0.20, 1.33, 0.0], [0.29, 0.70, 0.02], 0.046, 0.032, 4, v.coat2, false, true);
  b.box(0.35, 0.18, 0.02, 0.17, 0.44, 0.56, v.luggage, false);
  b.box(0.34, 0.62, 0.02, 0.05, 0.07, 0.15, C.SHOE_DARK, true);
}

// 15. man_old (limit 180): Older man in long coat, brimmed felt hat, and wooden walking stick
function buildManOld(b, v) {
  b.limb([-0.10, 0.04, 0.02], [-0.09, 0.60, 0.0], 0.058, 0.070, 4, v.trouser, false, false);
  b.limb([0.10, 0.04, -0.02], [0.09, 0.60, 0.0], 0.058, 0.070, 4, v.trouser, false, false);
  b.box(-0.10, 0, 0.06, 0.10, 0.06, 0.20, C.SHOE_DARK, true);
  b.box(0.10, 0, 0.02, 0.10, 0.06, 0.20, C.SHOE_DARK, true);
  // Long overcoat widening downward, slight elderly stoop (+z tilt)
  b.ellipY(0, 0.52, 0, 0.26, 0.175, 0.20, 0.135, 0.48, 5, v.coat, false, true);
  b.ellipY(0, 0.99, 0.01, 0.20, 0.135, 0.22, 0.13, 0.34, 5, v.coat, false, false, 0.14);
  b.ellipY(0, 1.32, 0.06, 0.22, 0.125, 0.09, 0.08, 0.09, 5, v.coat, true, false);
  // Head + classic 1980s German felt brimmed hat (Hut)
  addHead(b, 0, 1.51, 0.09, C.SKIN_PALE, null, { segs: 5, rings: 3 });
  b.ellipY(0, 1.58, 0.09, 0.165, 0.185, 0.155, 0.175, 0.022, 5, C.HAT_DARK, true, true);
  b.ellipY(0, 1.60, 0.09, 0.105, 0.115, 0.088, 0.095, 0.09, 5, C.HAT_DARK, true, false);
  // Left arm resting at side; right arm leaning forward on wooden walking stick
  b.limb([-0.21, 1.30, 0.05], [-0.24, 0.84, 0.08], 0.048, 0.034, 4, v.coat, false, true);
  b.limb([0.21, 1.30, 0.05], [0.27, 0.88, 0.20], 0.048, 0.034, 4, v.coat, false, true);
  b.limb([0.28, 0.88, 0.22], [0.30, 0.0, 0.26], 0.016, 0.014, 4, C.WOOD_POLE, false, false);
  b.box(0.28, 0.87, 0.19, 0.03, 0.03, 0.10, C.SHOE_BROWN, true);
}

// 16. woman_old (limit 180): Older woman in long dark coat, draped headscarf (Kopftuch), and handbag
function buildWomanOld(b, v) {
  b.limb([-0.08, 0.04, 0.02], [-0.08, 0.48, 0.0], 0.048, 0.055, 4, C.SHOE_DARK, true, false);
  b.limb([0.08, 0.04, -0.02], [0.08, 0.48, 0.0], 0.048, 0.055, 4, C.SHOE_DARK, true, false);
  b.box(-0.08, 0, 0.05, 0.09, 0.055, 0.18, C.SHOE_DARK, true);
  b.box(0.08, 0, 0.01, 0.09, 0.055, 0.18, C.SHOE_DARK, true);
  b.ellipY(0, 0.42, 0, 0.28, 0.20, 0.19, 0.14, 0.54, 6, v.coat, false, true);
  b.ellipY(0, 0.95, 0.01, 0.19, 0.14, 0.20, 0.13, 0.34, 5, v.coat, false, false, 0.15);
  b.ellipY(0, 1.28, 0.06, 0.20, 0.12, 0.09, 0.08, 0.08, 5, v.coat, true, false);
  b.oval(0, 1.46, 0.09, 0.09, 0.105, 0.098, 5, 3, C.SKIN_PALE);
  b.ellipY(0, 1.35, 0.07, 0.135, 0.125, 0.105, 0.105, 0.22, 6, C.HEADSCARF, true, false);
  b.limb([-0.19, 1.27, 0.05], [-0.22, 0.98, 0.14], 0.044, 0.036, 4, v.coat, false, false);
  b.limb([-0.22, 0.98, 0.14], [-0.10, 0.92, 0.22], 0.034, 0.028, 4, C.SKIN_PALE, false, true);
  b.limb([0.19, 1.27, 0.05], [0.22, 0.98, 0.14], 0.044, 0.036, 4, v.coat, false, false);
  b.limb([0.22, 0.98, 0.14], [0.10, 0.92, 0.22], 0.034, 0.028, 4, C.SKIN_PALE, false, true);
  b.box(0, 0.68, 0.24, 0.26, 0.22, 0.10, v.luggage, false);
}

// 17. teenager (limit 160): 1985 teenager in padded parka, jeans, trainers, sports bag on shoulder
function buildTeenager(b, v) {
  b.limb([-0.11, 0.04, 0.05], [-0.09, 0.78, 0.0], 0.056, 0.068, 4, C.JEANS, false, false);
  b.limb([0.11, 0.04, -0.05], [0.09, 0.78, 0.0], 0.056, 0.068, 4, C.JEANS, false, false);
  b.box(-0.11, 0, 0.09, 0.095, 0.055, 0.21, C.SHOE_WHITE, true);
  b.box(0.11, 0, -0.01, 0.095, 0.055, 0.21, C.SHOE_WHITE, true);
  // Padded 1980s parka + hood resting on upper back
  b.ellipY(0, 0.74, 0, 0.23, 0.165, 0.215, 0.145, 0.56, 5, v.coat, false, true);
  b.ellipY(0, 1.30, 0, 0.215, 0.135, 0.085, 0.08, 0.09, 5, v.coat, true, false);
  b.box(0, 1.29, -0.15, 0.18, 0.12, 0.11, v.coat, true);
  addHead(b, 0, 1.50, 0.01, v.skin, v.hair, { segs: 5, rings: 3 });
  b.limb([-0.22, 1.28, 0.0], [-0.25, 0.90, 0.04], 0.050, 0.036, 4, v.coat, false, true);
  b.limb([0.22, 1.28, 0.0], [0.26, 1.04, 0.06], 0.050, 0.038, 4, v.coat, false, true);
  // Cylindrical 1980s sports duffel bag slung over right shoulder
  b.cylZ(0.28, 0.86, -0.06, 0.11, 0.11, 0.44, 5, v.luggage, true, true);
}

// 18. mother_child (limit 260): Mother holding hand of small child who holds a stuffed teddy bear
function buildMotherChild(b, v) {
  b.transformed(-0.22, 0, 0, 0.06, () => {
    b.limb([-0.08, 0.03, 0.02], [-0.08, 0.54, 0.0], 0.046, 0.054, 4, C.SHOE_DARK, false, false);
    b.limb([0.08, 0.03, -0.02], [0.08, 0.54, 0.0], 0.046, 0.054, 4, C.SHOE_DARK, false, false);
    b.box(-0.08, 0, 0.05, 0.085, 0.05, 0.18, C.SHOE_DARK, true);
    b.box(0.08, 0, 0.01, 0.085, 0.05, 0.18, C.SHOE_DARK, true);
    b.ellipY(0, 0.48, 0, 0.25, 0.18, 0.16, 0.12, 0.52, 5, v.coat2, false, true);
    b.ellipY(0, 0.99, 0, 0.16, 0.12, 0.20, 0.12, 0.36, 5, v.coat2, false, false);
    b.ellipY(0, 1.35, 0, 0.20, 0.115, 0.08, 0.075, 0.09, 5, v.coat2, true, false);
    addHead(b, 0, 1.55, 0.01, v.skin, v.hair, { segs: 5, rings: 3 });
    b.limb([-0.19, 1.33, 0.0], [-0.22, 0.84, 0.05], 0.044, 0.030, 4, v.coat2, false, true);
    b.limb([0.19, 1.33, 0.0], [0.29, 0.78, 0.06], 0.044, 0.030, 4, v.coat2, false, true);
  });

  // Small child at x = +0.26 (~1.04 m tall)
  b.transformed(0.26, 0, 0.04, -0.08, () => {
    b.limb([-0.06, 0.0, 0.02], [-0.05, 0.42, 0.0], 0.038, 0.046, 4, v.trouser, false, false);
    b.limb([0.06, 0.0, -0.02], [0.05, 0.42, 0.0], 0.038, 0.046, 4, v.trouser, false, false);
    b.ellipY(0, 0.38, 0, 0.16, 0.12, 0.135, 0.10, 0.42, 5, v.coat, true, true);
    addHead(b, 0, 0.93, 0.01, v.skin, v.hair, { rx: 0.082, ry: 0.095, rz: 0.088, segs: 5, rings: 3 });
    b.limb([-0.13, 0.76, 0.0], [-0.20, 0.78, 0.02], 0.032, 0.026, 4, v.coat, false, true);
    b.limb([0.13, 0.76, 0.0], [0.16, 0.56, 0.09], 0.032, 0.026, 4, v.coat, false, true);
    // Stuffed teddy bear
    b.ellipY(0.18, 0.44, 0.12, 0.06, 0.05, 0.05, 0.045, 0.15, 4, C.TOY_BEAR, true, true);
    b.box(0.18, 0.59, 0.12, 0.08, 0.08, 0.08, C.TOY_BEAR, true);
  });
}

// 19. father_shoulders (limit 260): Father in winter coat with small child sitting on his shoulders
function buildFatherShoulders(b, v) {
  b.limb([-0.14, 0.04, 0.02], [-0.11, 0.72, 0.0], 0.064, 0.080, 4, v.trouser, true, false);
  b.limb([0.14, 0.04, -0.02], [0.11, 0.72, 0.0], 0.064, 0.080, 4, v.trouser, true, false);
  b.box(-0.14, 0, 0.06, 0.10, 0.06, 0.21, C.SHOE_DARK, true);
  b.box(0.14, 0, 0.02, 0.10, 0.06, 0.21, C.SHOE_DARK, true);
  b.ellipY(0, 0.64, 0, 0.26, 0.17, 0.21, 0.135, 0.42, 5, v.coat, false, true);
  b.ellipY(0, 1.05, 0, 0.21, 0.135, 0.24, 0.14, 0.36, 5, v.coat, true, false);
  addHead(b, 0, 1.56, 0.04, v.skin, v.hair, { segs: 5, rings: 3 });
  for (const sx of [-1, 1]) {
    b.limb([sx * 0.23, 1.38, 0.0], [sx * 0.28, 1.18, 0.10], 0.050, 0.042, 4, v.coat, false, false);
    b.limb([sx * 0.28, 1.18, 0.10], [sx * 0.17, 1.24, 0.18], 0.038, 0.030, 4, v.skin, false, true);
  }
  for (const sx of [-1, 1]) {
    b.limb([sx * 0.15, 1.46, 0.02], [sx * 0.16, 1.18, 0.16], 0.042, 0.034, 4, C.JEANS, false, true);
  }
  b.ellipY(0, 1.44, -0.04, 0.14, 0.10, 0.13, 0.095, 0.38, 5, v.coat2, true, true);
  addHead(b, 0, 1.94, -0.02, v.skin, C.SCARF_RED, { rx: 0.082, ry: 0.092, rz: 0.086, segs: 5, rings: 3 });
  b.limb([-0.13, 1.76, -0.03], [-0.09, 1.66, 0.08], 0.032, 0.026, 4, v.coat2, false, true);
  b.limb([0.13, 1.76, -0.03], [0.09, 1.66, 0.08], 0.032, 0.026, 4, v.coat2, false, true);
}

// 20. mother_baby (limit 200): Mother cradling a baby wrapped in a pale blanket
function buildMotherBaby(b, v) {
  b.limb([-0.09, 0.04, 0.02], [-0.08, 0.54, 0.0], 0.048, 0.056, 4, C.SHOE_DARK, true, false);
  b.limb([0.09, 0.04, -0.02], [0.08, 0.54, 0.0], 0.048, 0.056, 4, C.SHOE_DARK, true, false);
  b.box(-0.09, 0, 0.05, 0.09, 0.055, 0.18, C.SHOE_DARK, true);
  b.box(0.09, 0, 0.01, 0.09, 0.055, 0.18, C.SHOE_DARK, true);
  b.ellipY(0, 0.48, 0, 0.27, 0.19, 0.165, 0.125, 0.52, 6, v.coat2, false, true);
  b.ellipY(0, 0.99, 0, 0.165, 0.125, 0.205, 0.125, 0.36, 6, v.coat2, false, false);
  b.ellipY(0, 1.35, 0, 0.205, 0.12, 0.085, 0.08, 0.09, 5, v.coat2, true, false);
  addHead(b, 0, 1.54, 0.04, v.skin, v.hair, { segs: 5, rings: 3 });
  b.limb([-0.20, 1.33, 0.0], [-0.23, 1.08, 0.12], 0.046, 0.038, 4, v.coat2, false, false);
  b.limb([-0.23, 1.08, 0.12], [-0.04, 1.06, 0.24], 0.038, 0.030, 4, v.coat2, false, true);
  b.limb([0.20, 1.33, 0.0], [0.23, 1.08, 0.12], 0.046, 0.038, 4, v.coat2, false, false);
  b.limb([0.23, 1.08, 0.12], [0.06, 1.12, 0.22], 0.038, 0.030, 4, v.coat2, false, true);
  b.rotBox(0.0, 1.13, 0.20, 0.42, 0.16, 0.15, 0.12, 0.0, 0.28, C.BABY_WRAP);
  b.oval(0.16, 1.21, 0.21, 0.062, 0.064, 0.060, 5, 3, C.SKIN_PALE);
}

// 21. sit_suitcase (limit 180): Woman sitting on her suitcase, bent forward
function buildSitSuitcase(b, v) {
  b.box(0, 0, -0.06, 0.62, 0.34, 0.44, v.luggage, true);
  b.box(0, 0.16, 0.17, 0.16, 0.05, 0.04, C.SHOE_DARK, true);
  b.limb([-0.11, 0.36, 0.04], [-0.12, 0.38, 0.30], 0.068, 0.058, 4, v.coat2, false, false);
  b.limb([0.11, 0.36, 0.04], [0.12, 0.38, 0.30], 0.068, 0.058, 4, v.coat2, false, false);
  b.limb([-0.12, 0.38, 0.30], [-0.11, 0.04, 0.32], 0.052, 0.044, 4, C.SHOE_DARK, false, false);
  b.limb([0.12, 0.38, 0.30], [0.11, 0.04, 0.32], 0.052, 0.044, 4, C.SHOE_DARK, false, false);
  b.box(-0.11, 0, 0.37, 0.09, 0.055, 0.18, C.SHOE_DARK, true);
  b.box(0.11, 0, 0.37, 0.09, 0.055, 0.18, C.SHOE_DARK, true);
  b.ellipY(0, 0.34, -0.04, 0.22, 0.18, 0.19, 0.14, 0.22, 5, v.coat2, false, true);
  b.ellipY(0, 0.54, -0.02, 0.18, 0.13, 0.20, 0.125, 0.44, 5, v.coat2, true, false, 0.45);
  addHead(b, 0, 1.04, 0.24, v.skin, v.hair, { segs: 5, rings: 3 });
  b.limb([-0.19, 0.90, 0.14], [-0.15, 0.54, 0.28], 0.044, 0.036, 4, v.coat2, false, false);
  b.limb([-0.15, 0.54, 0.28], [-0.04, 0.64, 0.32], 0.034, 0.028, 4, v.skin, false, true);
  b.limb([0.19, 0.90, 0.14], [0.15, 0.54, 0.28], 0.044, 0.036, 4, v.coat2, false, false);
  b.limb([0.15, 0.54, 0.28], [0.04, 0.64, 0.32], 0.034, 0.028, 4, v.skin, false, true);
}

// 22. couple_hug (limit 260): Man and woman standing face-to-face in a calm, sad embrace
function buildCoupleHug(b, v) {
  b.transformed(0, 0, -0.15, 0, () => {
    b.limb([-0.10, 0.0, 0.0], [-0.09, 0.70, 0.0], 0.060, 0.074, 4, v.trouser, true, false);
    b.limb([0.10, 0.0, 0.0], [0.09, 0.70, 0.0], 0.060, 0.074, 4, v.trouser, true, false);
    b.ellipY(0, 0.64, 0, 0.24, 0.155, 0.20, 0.13, 0.40, 5, v.coat, false, true);
    b.ellipY(0, 1.04, 0, 0.20, 0.13, 0.23, 0.13, 0.36, 5, v.coat, true, false, 0.08);
    addHead(b, -0.04, 1.54, 0.06, v.skin, v.hair, { segs: 5, rings: 3 });
    b.limb([-0.22, 1.34, 0.03], [-0.20, 1.12, 0.26], 0.048, 0.036, 4, v.coat, false, true);
    b.limb([0.22, 1.34, 0.03], [0.20, 1.14, 0.26], 0.048, 0.036, 4, v.coat, false, true);
  });
  b.transformed(0, 0, 0.16, Math.PI, () => {
    b.limb([-0.08, 0.0, 0.0], [-0.08, 0.52, 0.0], 0.046, 0.054, 4, C.SHOE_DARK, true, false);
    b.limb([0.08, 0.0, 0.0], [0.08, 0.52, 0.0], 0.046, 0.054, 4, C.SHOE_DARK, true, false);
    b.ellipY(0, 0.46, 0, 0.25, 0.175, 0.16, 0.12, 0.50, 5, v.coat2, false, true);
    b.ellipY(0, 0.96, 0, 0.16, 0.12, 0.195, 0.12, 0.36, 5, v.coat2, true, false, 0.10);
    addHead(b, -0.05, 1.46, 0.07, C.SKIN_PALE, C.HAIR_BROWN, { segs: 5, rings: 3 });
    b.limb([-0.19, 1.28, 0.04], [-0.18, 1.22, 0.28], 0.042, 0.032, 4, v.coat2, false, true);
    b.limb([0.19, 1.28, 0.04], [0.18, 1.20, 0.28], 0.042, 0.032, 4, v.coat2, false, true);
  });
}

// 23. family_blanket (limit 360): Two adults and a child sitting on the ground around a blanket and bags
function buildFamilyBlanket(b, v) {
  b.box(0, 0, 0, 1.75, 0.025, 1.35, v.blanket, true);
  b.box(-0.76, 0, -0.42, 0.24, 0.42, 0.56, v.luggage, true);
  b.box(0.74, 0, -0.38, 0.36, 0.26, 0.28, C.SHOE_BROWN, true);

  b.transformed(-0.36, 0.02, -0.22, 0.35, () => {
    b.limb([-0.12, 0.10, 0.04], [-0.14, 0.32, 0.30], 0.068, 0.058, 4, v.trouser, false, true);
    b.limb([0.12, 0.10, 0.04], [0.14, 0.32, 0.30], 0.068, 0.058, 4, v.trouser, false, true);
    b.ellipY(0, 0.04, 0, 0.22, 0.16, 0.21, 0.13, 0.62, 5, v.coat, true, false, 0.12);
    addHead(b, 0, 0.78, 0.09, v.skin, v.hair, { segs: 5, rings: 3 });
    b.limb([-0.20, 0.60, 0.06], [-0.15, 0.36, 0.28], 0.044, 0.032, 4, v.coat, false, true);
    b.limb([0.20, 0.60, 0.06], [0.15, 0.36, 0.28], 0.044, 0.032, 4, v.coat, false, true);
  });

  b.transformed(0.34, 0.02, -0.18, -0.45, () => {
    b.ellipY(0, 0.02, 0.10, 0.26, 0.24, 0.18, 0.14, 0.24, 5, v.coat2, false, false);
    b.ellipY(0, 0.22, 0, 0.18, 0.13, 0.19, 0.12, 0.44, 5, v.coat2, true, false, 0.16);
    addHead(b, 0, 0.76, 0.08, C.SKIN_PALE, C.HAIR_BROWN, { segs: 5, rings: 3 });
    b.limb([-0.18, 0.60, 0.06], [-0.22, 0.34, 0.24], 0.040, 0.030, 4, v.coat2, false, true);
    b.limb([0.18, 0.60, 0.06], [0.12, 0.32, 0.26], 0.040, 0.030, 4, v.coat2, false, true);
  });

  b.transformed(0.02, 0.02, 0.28, 0.10, () => {
    b.ellipY(0, 0.02, 0.06, 0.16, 0.18, 0.12, 0.10, 0.16, 4, C.JEANS, false, false);
    b.ellipY(0, 0.15, 0, 0.13, 0.10, 0.13, 0.09, 0.32, 5, C.SCARF_OCHRE, true, false, 0.10);
    addHead(b, 0, 0.57, 0.04, v.skin, v.hair, { rx: 0.078, ry: 0.088, rz: 0.082, segs: 5, rings: 3 });
    b.limb([-0.12, 0.44, 0.02], [-0.10, 0.22, 0.18], 0.032, 0.024, 4, C.SCARF_OCHRE, false, true);
    b.limb([0.12, 0.44, 0.02], [0.10, 0.22, 0.18], 0.032, 0.024, 4, C.SCARF_OCHRE, false, true);
  });
}

// 24. child_stand (limit 120): Small child (~1.08 m) in warm jacket and knit cap
function buildChildStand(b, v) {
  b.limb([-0.07, 0.03, 0.02], [-0.06, 0.44, 0.0], 0.040, 0.048, 4, C.JEANS, false, false);
  b.limb([0.07, 0.03, -0.02], [0.06, 0.44, 0.0], 0.040, 0.048, 4, C.JEANS, false, false);
  b.box(-0.07, 0, 0.05, 0.075, 0.045, 0.14, C.SHOE_DARK, true);
  b.box(0.07, 0, 0.01, 0.075, 0.045, 0.14, C.SHOE_DARK, true);
  b.ellipY(0, 0.38, 0, 0.175, 0.13, 0.15, 0.11, 0.44, 5, v.coat2, true, true);
  addHead(b, 0, 0.94, 0.01, v.skin, C.SCARF_RED, { rx: 0.084, ry: 0.095, rz: 0.090, segs: 5, rings: 3 });
  b.limb([-0.15, 0.78, 0.0], [-0.20, 0.48, 0.04], 0.036, 0.028, 4, v.coat2, false, true);
  b.limb([0.15, 0.78, 0.0], [0.20, 0.48, 0.04], 0.036, 0.028, 4, v.coat2, false, true);
}

// 25. man_lookout (limit 170): Leans forward and shades his eyes, looking down the track for the train
function buildManLookout(b, v) {
  b.limb([-0.10, 0.04, 0.16], [-0.09, 0.72, 0.04], 0.060, 0.076, 4, v.trouser, true, false);
  b.limb([0.10, 0.04, -0.14], [0.09, 0.72, -0.02], 0.060, 0.076, 4, v.trouser, true, false);
  b.box(-0.10, 0, 0.20, 0.10, 0.06, 0.21, C.SHOE_DARK, true);
  b.box(0.10, 0, -0.10, 0.10, 0.06, 0.21, C.SHOE_DARK, true);
  b.ellipY(0, 0.64, 0.01, 0.24, 0.165, 0.20, 0.135, 0.40, 5, v.coat, false, true, 0.14);
  b.ellipY(0, 1.03, 0.06, 0.20, 0.135, 0.23, 0.135, 0.34, 5, v.coat, false, false, 0.24);
  b.ellipY(0, 1.36, 0.14, 0.23, 0.13, 0.095, 0.085, 0.10, 5, v.coat, true, false);
  addHead(b, 0, 1.56, 0.19, v.skin, v.hair, { segs: 5, rings: 3 });
  b.limb([-0.22, 1.35, 0.12], [-0.26, 0.90, 0.02], 0.050, 0.036, 4, v.coat, false, true);
  b.limb([0.22, 1.35, 0.12], [0.30, 1.48, 0.24], 0.050, 0.042, 4, v.coat, false, false);
  b.limb([0.30, 1.48, 0.24], [0.06, 1.63, 0.29], 0.038, 0.028, 4, v.skin, false, true);
}

// 26. railwayman (limit 200): 1985 DB Aufsicht — dark blue uniform, red peaked cap, signal disc in hand
function buildRailwayman(b, v) {
  b.limb([-0.11, 0.04, 0.02], [-0.10, 0.74, 0.0], 0.062, 0.076, 4, C.DB_BLUE_D, false, false);
  b.limb([0.11, 0.04, -0.02], [0.10, 0.74, 0.0], 0.062, 0.076, 4, C.DB_BLUE_D, false, false);
  b.box(-0.11, 0, 0.06, 0.10, 0.06, 0.21, C.SHOE_DARK, true);
  b.box(0.11, 0, 0.02, 0.10, 0.06, 0.21, C.SHOE_DARK, true);
  b.ellipY(0, 0.66, 0, 0.24, 0.16, 0.20, 0.13, 0.40, 5, C.DB_BLUE, false, true);
  b.ellipY(0, 1.05, 0, 0.20, 0.13, 0.23, 0.135, 0.35, 5, C.DB_BLUE, false, false);
  b.ellipY(0, 1.40, 0, 0.23, 0.13, 0.095, 0.085, 0.10, 5, C.DB_BLUE_D, true, false);
  // Head + bright RED peaked DB dispatcher cap (rote Mütze) + black visor
  addHead(b, 0, 1.61, 0.01, v.skin, null, { segs: 5, rings: 3 });
  b.ellipY(0, 1.68, 0.01, 0.102, 0.112, 0.125, 0.135, 0.095, 5, C.DB_CAP_RED, true, false);
  b.box(0, 1.67, 0.11, 0.15, 0.022, 0.09, C.SHOE_DARK, true);
  // Left arm at side; right arm holding DB departure signal disc (Befehlsstab / Zp9 Kelle)
  b.limb([-0.22, 1.38, 0.0], [-0.25, 0.86, 0.04], 0.050, 0.036, 4, C.DB_BLUE, false, true);
  b.limb([0.22, 1.38, 0.0], [0.28, 1.24, 0.26], 0.050, 0.034, 4, C.DB_BLUE, false, true);
  // Signal disc handle + white outer rim + green center disc
  b.limb([0.28, 1.18, 0.26], [0.28, 1.46, 0.28], 0.014, 0.014, 4, C.STEEL_DARK, false, false);
  b.cylZ(0.28, 1.54, 0.28, 0.12, 0.12, 0.022, 6, C.DB_DISC_WHT, true, true);
  b.cylZ(0.28, 1.54, 0.28, 0.082, 0.082, 0.028, 5, C.DB_DISC_GRN, true, true);
}

// 27. policeman_by (limit 200): 1985 Bavarian police — moss-green jacket, beige trousers, peaked cap
function buildPolicemanBy(b, v) {
  b.limb([-0.11, 0.04, 0.02], [-0.10, 0.78, 0.0], 0.062, 0.078, 4, C.POL_BEIGE, false, false);
  b.limb([0.11, 0.04, -0.02], [0.10, 0.78, 0.0], 0.062, 0.078, 4, C.POL_BEIGE, false, false);
  b.box(-0.11, 0, 0.06, 0.10, 0.06, 0.21, C.SHOE_DARK, true);
  b.box(0.11, 0, 0.02, 0.10, 0.06, 0.21, C.SHOE_DARK, true);
  b.ellipY(0, 0.74, 0, 0.23, 0.155, 0.205, 0.135, 0.28, 5, C.POL_GRN, false, true);
  b.ellipY(0, 0.94, 0, 0.215, 0.145, 0.215, 0.145, 0.055, 5, C.SHOE_DARK, false, false);
  b.ellipY(0, 1.00, 0, 0.205, 0.135, 0.235, 0.135, 0.39, 5, C.POL_GRN, false, false);
  b.ellipY(0, 1.39, 0, 0.235, 0.13, 0.095, 0.085, 0.10, 5, C.POL_GRN_D, true, false);
  // Head + white-topped Polizei peaked cap with moss-green band & black visor
  addHead(b, 0, 1.60, 0.01, v.skin, null, { segs: 5, rings: 3 });
  b.ellipY(0, 1.67, 0.01, 0.102, 0.110, 0.108, 0.116, 0.035, 5, C.POL_GRN_D, false, false);
  b.ellipY(0, 1.70, 0.01, 0.110, 0.118, 0.128, 0.138, 0.068, 5, C.POL_CAP_WHT, true, false);
  b.box(0, 1.67, 0.11, 0.15, 0.022, 0.09, C.SHOE_DARK, true);
  b.limb([-0.23, 1.37, 0.0], [-0.28, 1.12, -0.02], 0.050, 0.042, 4, C.POL_GRN, false, false);
  b.limb([-0.28, 1.12, -0.02], [-0.20, 0.96, 0.06], 0.038, 0.030, 4, v.skin, false, true);
  b.limb([0.23, 1.37, 0.0], [0.27, 1.12, 0.10], 0.050, 0.042, 4, C.POL_GRN, false, false);
  b.limb([0.27, 1.12, 0.10], [0.24, 1.06, 0.28], 0.038, 0.030, 4, v.skin, false, true);
}

// ============================================================================
// DISPATCH
// ============================================================================

const BUILDERS = {
  // Part 1: Patients and nurses
  stretcher_carried: buildStretcherCarried,
  stretcher_ground: buildStretcherGround,
  stretcher_nurse: buildStretcherNurse,
  bed_wheeled: buildBedWheeled,
  wheelchair_pushed: buildWheelchairPushed,
  patient_crutches: buildPatientCrutches,
  nurse_stand: buildNurseStand,
  nurse_walk: buildNurseWalk,
  nurse_katrin: buildNurseKatrin,
  doctor: buildDoctor,
  // Part 2: People waiting
  man_stand: buildManStand,
  woman_stand: buildWomanStand,
  man_suitcase: buildManSuitcase,
  woman_suitcase: buildWomanSuitcase,
  man_old: buildManOld,
  woman_old: buildWomanOld,
  teenager: buildTeenager,
  mother_child: buildMotherChild,
  father_shoulders: buildFatherShoulders,
  mother_baby: buildMotherBaby,
  sit_suitcase: buildSitSuitcase,
  couple_hug: buildCoupleHug,
  family_blanket: buildFamilyBlanket,
  child_stand: buildChildStand,
  man_lookout: buildManLookout,
  railwayman: buildRailwayman,
  policeman_by: buildPolicemanBy,
};

export function buildStationGeo(THREE, name, variant = 0) {
  const fn = BUILDERS[name];
  if (!fn) throw new Error(`Unknown station piece: ${name}`);
  const b = makeBuilder(THREE);
  fn(b, getV(variant));
  return b.finish();
}
