/* Norwegian concrete road bridge system (1960s–1970s Statens vegvesen style, November 1985, Autumn Forge).
   Matches bridge_fjord_12 in neon/norway.js: plain Norwegian concrete road bridge, deck 9.2 m wide,
   road runs along +x/-x, road surface at y = 0.
   Preview in neon/bridge.html.
   Exports:
     BRIDGE_LIMITS = { name: triangles }
     BRIDGE_NAMES  = Object.keys(BRIDGE_LIMITS)
     buildBridgeGeo(THREE, name, { h = 3 } = {}) -> single non-indexed BufferGeometry (position, normal, color; no uv)
   Metres, true sizes, y up, outward-wound faces, no writing/emblems/textures.
   UNSURE: exact 1960s–70s Norwegian river pier cutwater nose angle and girder depth (built to ~60 deg icebreaker nose
   and 1.0 m twin concrete T-beams under a 0.45 m deck slab, typical for 12 m multi-span county/national highway concrete bridges). */

export const BRIDGE_LIMITS = {
  br_deck_12: 130,
  br_deck_12_far: 30,
  br_pier: 90,
  br_pier_far: 30,
  br_abutment: 140,
  br_abutment_far: 30,
  br_ramp: 220,
  br_ramp_far: 60,
  br_deck_broken: 160,
  br_deck_broken_far: 30,
};

export const BRIDGE_NAMES = Object.keys(BRIDGE_LIMITS);

// Muted November 1985 Troms / northern Norway palette (consistent with neon/norway.js)
const C = {
  ASPHALT: 0x3f4346,
  ASPHALT_D: 0x34383b,
  CONCRETE: 0x888b87,
  CONCRETE_D: 0x676a67,
  CONCRETE_L: 0x9b9e9a,
  CONCRETE_BRK: 0x5c5e5a,
  STEEL_L: 0x8a9196,       // galvanized 1960s/70s Norwegian bridge rail & W-beam guardrail
  STEEL_D: 0x4b5156,
  REBAR: 0x5b3b2c,         // rusted/bent reinforcement steel bars
  GRAVEL: 0x76746c,        // crushed rock road shoulder
  GRASS: 0x576246,         // muted sub-arctic autumn/winter grass embankment (winter.js paints snow at runtime)
  GRASS_D: 0x525d42,
  ICE_STEEL: 0x3c4145,     // steel ice-cutting nose armor on river pier
};

// ============================================================================
// GEOMETRY BUILDER (Non-indexed, position/normal/color, no UV, outward-wound)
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

  // Axis-aligned box with optional face masks (great for seamless X-joins without doubled end faces)
  function box(cx, y0, cz, sx, sy, sz, hex, { bot = false, px = true, nx = true, pz = true, nz = true, top = true } = {}) {
    const x0 = cx - sx / 2, x1 = cx + sx / 2, y1 = y0 + sy, z0 = cz - sz / 2, z1 = cz + sz / 2;
    if (pz) quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], hex); // +z
    if (nz) quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], hex); // -z
    if (px) quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], hex); // +x
    if (nx) quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], hex); // -x
    if (top) quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], hex); // +y
    if (bot) quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], hex); // -y
  }

  // Slim n-sided tube between 3D points a -> b
  function tube(a, b, rA, rB, n, hex, capA = false, capB = false) {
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
    const r0 = [], r1 = [];
    for (let i = 0; i < n; i++) {
      const ang = (i / n) * Math.PI * 2, ca = Math.cos(ang), sa = Math.sin(ang);
      r0.push([a[0] + (rx * ca + sx * sa) * rA, a[1] + (ry * ca + sy * sa) * rA, a[2] + (rz * ca + sz * sa) * rA]);
      r1.push([b[0] + (rx * ca + sx * sa) * rB, b[1] + (ry * ca + sy * sa) * rB, b[2] + (rz * ca + sz * sa) * rB]);
    }
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      quad(r0[j], r0[i], r1[i], r1[j], hex);
      if (capA && rA > 1e-4) tri(a, r0[i], r0[j], hex);
      if (capB && rB > 1e-4) tri(b, r1[j], r1[i], hex);
    }
  }

  function finish() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    return g;
  }

  return { tri, quad, box, tube, finish };
}

// ============================================================================
// 1. br_deck_12 (<= 130 tris) & br_deck_12_far (<= 30 tris)
//    12 m concrete beam deck (-6..+6), 9.2 m wide (-4.6..+4.6), road surface at y = 0.
//    NO end caps at x = -6 or x = +6 so adjacent pieces join with zero gap and zero doubled faces.
// ============================================================================

function buildDeck12(b) {
  const L = 12.0, hw = 4.6, roadHw = 3.65;

  // Asphalt road surface at y = 0 (2 tris)
  b.quad([-6, 0, roadHw], [6, 0, roadHw], [6, 0, -roadHw], [-6, 0, -roadHw], C.ASPHALT);

  // Concrete deck slab underside (y = -0.45) and outer fascia edges (z = ±4.6, y = -0.45..0) (6 tris)
  b.quad([-6, -0.45, -hw], [6, -0.45, -hw], [6, -0.45, hw], [-6, -0.45, hw], C.CONCRETE_D);
  b.quad([-6, -0.45, hw], [6, -0.45, hw], [6, 0, hw], [-6, 0, hw], C.CONCRETE);
  b.quad([6, -0.45, -hw], [-6, -0.45, -hw], [-6, 0, -hw], [6, 0, -hw], C.CONCRETE);

  // Two longitudinal concrete T-beams / girders underneath (z = ±2.2, width 0.85 m, y = -1.45..-0.45)
  // Open at x = ±6 and top (joined to slab) -> 3 faces each = 6 * 2 = 12 tris
  for (const gz of [-2.2, 2.2]) {
    b.box(0, -1.45, gz, L, 1.0, 0.85, C.CONCRETE_D, { bot: true, top: false, px: false, nx: false });
  }

  // Low concrete kerbs / narrow sidewalks on both sides (z = ±3.65..±4.60, y = 0..0.24, open ends) (12 tris)
  for (const sz of [-1, 1]) {
    const cz = sz * (roadHw + (hw - roadHw) / 2);
    b.box(0, 0, cz, L, 0.24, hw - roadHw, C.CONCRETE_L, { bot: false, px: false, nx: false });
  }

  // Steel bridge railings (top rail y=0.92..1.04 + mid rail y=0.56..0.64, open ends) + 4 posts per side
  for (const sz of [-1, 1]) {
    const rz = sz * (hw - 0.14);
    b.box(0, 0.92, rz, L, 0.12, 0.12, C.STEEL_L, { bot: true, px: false, nx: false }); // 8 tris
    b.box(0, 0.56, rz, L, 0.08, 0.08, C.STEEL_D, { bot: true, px: false, nx: false }); // 8 tris
    for (const px of [-4.5, -1.5, 1.5, 4.5]) {
      b.tube([px, 0.24, rz], [px, 0.96, rz], 0.055, 0.055, 3, C.STEEL_D); // 6 tris * 4 = 24 tris
    }
  }
  // Total: 2 + 6 + 12 + 12 + 2*(8+8+24) = 112 <= 130 tris!
}

function buildDeck12Far(b) {
  const L = 12.0, hw = 4.6;
  // Open-ended deck box (asphalt top + concrete sides + bottom = 8 tris) + 2 simplified rail strips (8 tris) = 16 <= 30 tris
  b.quad([-6, 0, hw], [6, 0, hw], [6, 0, -hw], [-6, 0, -hw], C.ASPHALT);
  b.quad([-6, -1.45, hw], [6, -1.45, hw], [6, 0, hw], [-6, 0, hw], C.CONCRETE);
  b.quad([6, -1.45, -hw], [-6, -1.45, -hw], [-6, 0, -hw], [6, 0, -hw], C.CONCRETE);
  b.quad([-6, -1.45, -hw], [6, -1.45, -hw], [6, -1.45, hw], [-6, -1.45, hw], C.CONCRETE_D);
  for (const sz of [-1, 1]) {
    const rz = sz * (hw - 0.14);
    b.quad([-6, 0.85, rz], [6, 0.85, rz], [6, 1.04, rz], [-6, 1.04, rz], C.STEEL_L);
    b.quad([6, 0.85, rz], [-6, 0.85, rz], [-6, 1.04, rz], [6, 1.04, rz], C.STEEL_L);
  }
}

// ============================================================================
// 2. br_pier (<= 90 tris) & br_pier_far (<= 30 tris)
//    Stands under a joint at x = 0, 20 m deep (y = -20.. -1.45), pointed against river ice on both +/-z sides.
// ============================================================================

function buildPier(b) {
  // 6-sided pointed icebreaker shaft from y = -20.0 up to y = -2.20 (slightly tapered wider at base)
  // Cross-section vertices CCW in XZ when viewed from +Y:
  //   0: (0, +zTip), 1: (+xSide, +zSh), 2: (+xSide, -zSh), 3: (0, -zTip), 4: (-xSide, -zSh), 5: (-xSide, +zSh)
  const ring = (y, xs, zsh, ztip) => [
    [0, y, ztip], [xs, y, zsh], [xs, y, -zsh],
    [0, y, -ztip], [-xs, y, -zsh], [-xs, y, zsh],
  ];
  const bot = ring(-20.0, 1.15, 3.25, 4.75);
  const top = ring(-2.20, 0.90, 3.05, 4.35);

  for (let i = 0; i < 6; i++) {
    const j = (i + 1) % 6;
    const isNose = (i === 0 || i === 2 || i === 3 || i === 5);
    b.quad(bot[i], bot[j], top[j], top[i], isNose ? C.CONCRETE : C.CONCRETE_D);
  } // 12 tris
  // Top cap of pointed shaft (4 tris)
  b.tri(top[0], top[1], top[5], C.CONCRETE_L);
  b.tri(top[1], top[2], top[5], C.CONCRETE_L);
  b.tri(top[2], top[4], top[5], C.CONCRETE_L);
  b.tri(top[2], top[3], top[4], C.CONCRETE_L);

  // Steel ice-cutting nose armor strips on upstream (+z) and downstream (-z) cutwater edges (slightly proud, no z-fighting)
  b.tube([0, -14.0, 4.68], [0, -2.25, 4.44], 0.10, 0.09, 3, C.ICE_STEEL, false, true);
  b.tube([0, -14.0, -4.68], [0, -2.25, -4.44], 0.10, 0.09, 3, C.ICE_STEEL, false, true);

  // Concrete crosshead cap beam at y = -2.20..-1.45 supporting both deck girders under the joint (12 tris)
  b.box(0, -2.20, 0, 2.05, 0.75, 7.6, C.CONCRETE, { bot: true });

  // Two concrete bearing pads at z = ±2.2 rising to y = -1.42 (tucking cleanly into girder underside) (2 * 10 = 20 tris)
  b.box(0, -1.50, -2.2, 1.35, 0.10, 1.15, C.CONCRETE_D, { bot: false });
  b.box(0, -1.50, 2.2, 1.35, 0.10, 1.15, C.CONCRETE_D, { bot: false });
  // Total: 12 + 4 + 18 + 12 + 20 = 66 <= 90 tris!
}

function buildPierFar(b) {
  // Simplified 6-sided pointed pier from y = -20 to -1.45 (12 side + 4 top = 16 <= 30 tris)
  const ring = (y, xs, zsh, ztip) => [
    [0, y, ztip], [xs, y, zsh], [xs, y, -zsh],
    [0, y, -ztip], [-xs, y, -zsh], [-xs, y, zsh],
  ];
  const bot = ring(-20.0, 1.15, 3.25, 4.75);
  const top = ring(-1.45, 0.95, 3.10, 4.35);
  for (let i = 0; i < 6; i++) {
    const j = (i + 1) % 6;
    b.quad(bot[i], bot[j], top[j], top[i], C.CONCRETE_D);
  }
  b.tri(top[0], top[1], top[5], C.CONCRETE);
  b.tri(top[1], top[2], top[5], C.CONCRETE);
  b.tri(top[2], top[4], top[5], C.CONCRETE);
  b.tri(top[2], top[3], top[4], C.CONCRETE);
}

// ============================================================================
// 3. br_abutment (<= 140 tris) & br_abutment_far (<= 30 tris)
//    Concrete end block with wing walls. Deck rests on it at x = 0 (deck on -x side),
//    land is on the +x side, extends 8 m down (y = -8.0).
// ============================================================================

function buildAbutment(b) {
  // Main concrete breast wall & bearing seat: x = -0.95..+1.15, z = -4.65..+4.65, y = -8.0..-1.45
  // Deck girders (x <= 0, y = -1.45) rest directly on the x = -0.95..0.0 bearing shelf!
  b.box(0.10, -8.0, 0, 2.10, 6.55, 9.30, C.CONCRETE, { bot: false }); // 10 tris

  // Upper backwall (ballast wall) on land side x = 0.0..+1.15, rising from y = -1.45 to y = -0.02
  // (sits flush beneath br_ramp's road surface at y = 0 so there is zero step and zero z-fighting)
  b.box(0.575, -1.45, 0, 1.15, 1.43, 9.30, C.CONCRETE_D, { bot: false }); // 10 tris

  // Concrete kerb pilasters on both sides at x = 0.0..+0.90, z = ±4.30 (where bridge rail meets ramp guard rail)
  for (const sz of [-1, 1]) {
    b.box(0.45, -0.04, sz * 4.35, 0.90, 1.06, 0.62, C.CONCRETE_L, { bot: false }); // 10 tris * 2 = 20 tris
  }

  // Two flared concrete wing walls extending onto the +x land side (x = 0.90..5.20),
  // sloping down from y = +0.22 at x = 0.90 to y = -1.35 at x = 5.20, reaching y = -8.0 below!
  for (const sz of [-1, 1]) {
    const x0 = 0.90, x1 = 5.20, yBot = -8.0, yT0 = 0.22, yT1 = -1.35;
    const zIn0 = sz * 4.30, zOut0 = sz * 4.78;
    const zIn1 = sz * 5.05, zOut1 = sz * 5.53;
    if (sz > 0) {
      // +z wing wall (outer face +z, inner face -z, top +y, end +x)
      b.quad([x0, yBot, zOut0], [x1, yBot, zOut1], [x1, yT1, zOut1], [x0, yT0, zOut0], C.CONCRETE);   // outer
      b.quad([x1, yBot, zIn1], [x0, yBot, zIn0], [x0, yT0, zIn0], [x1, yT1, zIn1], C.CONCRETE_D);     // inner
      b.quad([x0, yT0, zOut0], [x1, yT1, zOut1], [x1, yT1, zIn1], [x0, yT0, zIn0], C.CONCRETE_L);     // top coping
      b.quad([x1, yBot, zOut1], [x1, yBot, zIn1], [x1, yT1, zIn1], [x1, yT1, zOut1], C.CONCRETE_D);   // end
    } else {
      // -z wing wall (outer face -z, inner face +z, top +y, end +x)
      b.quad([x1, yBot, zOut1], [x0, yBot, zOut0], [x0, yT0, zOut0], [x1, yT1, zOut1], C.CONCRETE);   // outer
      b.quad([x0, yBot, zIn0], [x1, yBot, zIn1], [x1, yT1, zIn1], [x0, yT0, zIn0], C.CONCRETE_D);     // inner
      b.quad([x0, yT0, zIn0], [x1, yT1, zIn1], [x1, yT1, zOut1], [x0, yT0, zOut0], C.CONCRETE_L);     // top coping
      b.quad([x1, yBot, zIn1], [x1, yBot, zOut1], [x1, yT1, zOut1], [x1, yT1, zIn1], C.CONCRETE_D);   // end
    }
  } // 2 * 8 = 16 tris

  // Sloped stone/concrete riprap collar apron in front of the stem wall (x = -2.2..-0.95, y = -8.0..-3.2) (10 tris)
  b.box(-1.55, -8.0, 0, 1.30, 4.6, 9.60, C.CONCRETE_D, { bot: false });

  // Bearing pads on the x = -0.95..0.0 shelf under the two girders (2 * 10 = 20 tris)
  b.box(-0.45, -1.50, -2.2, 0.85, 0.08, 1.10, C.CONCRETE_L, { bot: false });
  b.box(-0.45, -1.50, 2.2, 0.85, 0.08, 1.10, C.CONCRETE_L, { bot: false });
  // Total: 10 + 10 + 20 + 16 + 10 + 20 = 86 <= 140 tris!
}

function buildAbutmentFar(b) {
  b.box(0.10, -8.0, 0, 2.1, 7.98, 9.3, C.CONCRETE, { bot: false }); // 10
  b.box(3.0, -8.0, 4.8, 4.2, 7.2, 0.6, C.CONCRETE_D, { bot: false }); // 10
  b.box(3.0, -8.0, -4.8, 4.2, 7.2, 0.6, C.CONCRETE_D, { bot: false }); // 10 -> 30 <= 30
}

// ============================================================================
// 4. br_ramp (<= 220 tris) & br_ramp_far (<= 60 tris)
//    Earth ramp on +x land side. Starts at x = 0 with road at y = 0, falls at 8% to y = -h (L = h / 0.08).
//    Asphalt 7 m wide + 1.1 m gravel shoulders (total 9.2 m), 1:1.5 grass banks reaching y = -h - 2.0.
//    Steel guard rail on posts on the first 16 m. Split along x every <= 4 m. Works for h = 1..6.
// ============================================================================

function buildRamp(b, hRaw) {
  const h = Math.max(1, Math.min(6, Number(hRaw) || 3));
  const L = h / 0.08; // 12.5 m (h=1) .. 37.5 m (h=3) .. 75.0 m (h=6)
  const nSeg = Math.max(1, Math.ceil(L / 4.0));
  const dx = L / nSeg; // guaranteed <= 4.0 m
  const yFoot = -h - 2.0; // grass banks reach 2 m below lower end
  const roadHw = 3.5;     // 7.0 m asphalt
  const shHw = 4.6;       // + 1.1 m gravel shoulder each side = 9.2 m matching bridge deck

  const yAt = (x) => -0.08 * x;
  const zToeAt = (x) => shHw + 1.5 * (yAt(x) - yFoot); // 1 vertical : 1.5 horizontal slope

  // Subdivided road, shoulders, and 1:1.5 grass banks (10 tris per segment -> 40..190 tris for h=1..6)
  for (let i = 0; i < nSeg; i++) {
    const x0 = i * dx, x1 = (i + 1) * dx;
    const y0 = yAt(x0), y1 = yAt(x1);
    const zt0 = zToeAt(x0), zt1 = zToeAt(x1);

    // Asphalt 7 m wide (+Y normal)
    b.quad([x0, y0, roadHw], [x1, y1, roadHw], [x1, y1, -roadHw], [x0, y0, -roadHw], C.ASPHALT);
    // Gravel shoulders (+z and -z, +Y normal)
    b.quad([x0, y0, shHw], [x1, y1, shHw], [x1, y1, roadHw], [x0, y0, roadHw], C.GRAVEL);
    b.quad([x0, y0, -roadHw], [x1, y1, -roadHw], [x1, y1, -shHw], [x0, y0, -shHw], C.GRAVEL);
    // Grass embankment slopes 1:1.5 (+z bank faces +z/+y, -z bank faces -z/+y)
    const gc = i % 2 === 0 ? C.GRASS : C.GRASS_D;
    b.quad([x0, yFoot, zt0], [x1, yFoot, zt1], [x1, y1, shHw], [x0, y0, shHw], gc);
    b.quad([x1, yFoot, -zt1], [x0, yFoot, -zt0], [x0, y0, -shHw], [x1, y1, -shHw], gc);
  }

  // Steel guard rail on posts on the first 16 m (clamped to L when h < 1.28)
  const railLen = Math.min(16.0, L);
  const railSegs = Math.max(1, Math.ceil(railLen / 4.0));
  const rdx = railLen / railSegs;
  const remBudget = 220 - nSeg * 10; // >= 30 even at h = 6 (nSeg = 19)
  const rz = 4.25;
  const rLo = 0.48, rHi = 0.78;

  // Guard rail W-beam along both sides, split <= 4 m along X
  const doubleFaceRail = remBudget >= 56; // true for h <= 5.2 (uses inner+outer faces = 32 tris)
  for (const sz of [-1, 1]) {
    const zPos = sz * rz;
    for (let i = 0; i < railSegs; i++) {
      const x0 = i * rdx, x1 = (i + 1) * rdx;
      const y0 = yAt(x0), y1 = yAt(x1);
      if (sz > 0) {
        b.quad([x0, y0 + rLo, zPos], [x1, y1 + rLo, zPos], [x1, y1 + rHi, zPos], [x0, y0 + rHi, zPos], C.STEEL_L);
        if (doubleFaceRail) {
          b.quad([x1, y1 + rLo, zPos - 0.04], [x0, y0 + rLo, zPos - 0.04], [x0, y0 + rHi, zPos - 0.04], [x1, y1 + rHi, zPos - 0.04], C.STEEL_D);
        }
      } else {
        b.quad([x1, y1 + rLo, zPos], [x0, y0 + rLo, zPos], [x0, y0 + rHi, zPos], [x1, y1 + rHi, zPos], C.STEEL_L);
        if (doubleFaceRail) {
          b.quad([x0, y0 + rLo, zPos + 0.04], [x1, y1 + rLo, zPos + 0.04], [x1, y1 + rHi, zPos + 0.04], [x0, y0 + rHi, zPos + 0.04], C.STEEL_D);
        }
      }
    }
  }

  // Steel guard rail posts along the first 16 m (budget-aware so h = 1..6 all stay <= 220 tris)
  const postStep = railLen <= 13 ? 4.0 : 4.0;
  const postXs = [];
  for (let px = 1.5; px <= railLen - 0.4; px += postStep) postXs.push(px);

  if (remBudget >= 80) {
    // Full 3-sided tubular posts (6 tris each -> 4 * 2 * 6 = 48 tris; h=1..4)
    for (const sz of [-1, 1]) {
      for (const px of postXs) {
        const py = yAt(px);
        b.tube([px, py - 0.05, sz * (rz - 0.05)], [px, py + 0.80, sz * (rz - 0.05)], 0.055, 0.055, 3, C.STEEL_D);
      }
    }
  } else if (remBudget >= 56) {
    // Slim 2-face steel post blades (4 tris each -> 3 * 2 * 4 = 24 tris; h ~ 5)
    for (const sz of [-1, 1]) {
      for (let i = 0; i < Math.min(3, postXs.length); i++) {
        const px = postXs[i], py = yAt(px), zp = sz * (rz - 0.05);
        b.quad([px - 0.06, py - 0.05, zp], [px + 0.06, py - 0.05, zp], [px + 0.06, py + 0.78, zp], [px - 0.06, py + 0.78, zp], C.STEEL_D);
        b.quad([px + 0.06, py - 0.05, zp], [px - 0.06, py - 0.05, zp], [px - 0.06, py + 0.78, zp], [px + 0.06, py + 0.78, zp], C.STEEL_D);
      }
    }
  } else {
    // Compact posts at h = 6 (190 base + 16 rail + 12 posts = 218 <= 220 tris!)
    for (const sz of [-1, 1]) {
      for (const px of [2.5, 8.0, 13.5]) {
        const py = yAt(px), zp = sz * (rz - 0.05);
        if (sz > 0) b.quad([px - 0.07, py - 0.05, zp], [px + 0.07, py - 0.05, zp], [px + 0.07, py + 0.78, zp], [px - 0.07, py + 0.78, zp], C.STEEL_D);
        else b.quad([px + 0.07, py - 0.05, zp], [px - 0.07, py - 0.05, zp], [px - 0.07, py + 0.78, zp], [px + 0.07, py + 0.78, zp], C.STEEL_D);
      }
    }
  }
}

function buildRampFar(b, hRaw) {
  const h = Math.max(1, Math.min(6, Number(hRaw) || 3));
  const L = h / 0.08;
  const yFoot = -h - 2.0;
  const roadHw = 3.5, shHw = 4.6;
  const zt0 = shHw + 1.5 * (0 - yFoot);
  const zt1 = shHw + 1.5 * (-h - yFoot);
  // Single-span road + shoulders + grass banks (10 tris) + 2 guard rail strips (4 tris) = 14 <= 60 tris
  b.quad([0, 0, roadHw], [L, -h, roadHw], [L, -h, -roadHw], [0, 0, -roadHw], C.ASPHALT);
  b.quad([0, 0, shHw], [L, -h, shHw], [L, -h, roadHw], [0, 0, roadHw], C.GRAVEL);
  b.quad([0, 0, -roadHw], [L, -h, -roadHw], [L, -h, -shHw], [0, 0, -shHw], C.GRAVEL);
  b.quad([0, yFoot, zt0], [L, yFoot, zt1], [L, -h, shHw], [0, 0, shHw], C.GRASS);
  b.quad([L, yFoot, -zt1], [0, yFoot, -zt0], [0, 0, -shHw], [L, -h, -shHw], C.GRASS);
  const rl = Math.min(16, L), yr = -0.08 * rl;
  b.quad([0, 0.48, 4.25], [rl, yr + 0.48, 4.25], [rl, yr + 0.78, 4.25], [0, 0.78, 4.25], C.STEEL_L);
  b.quad([rl, yr + 0.48, -4.25], [0, 0.48, -4.25], [0, 0.78, -4.25], [rl, yr + 0.78, -4.25], C.STEEL_L);
}

// ============================================================================
// 5. br_deck_broken (<= 160 tris) & br_deck_broken_far (<= 30 tris)
//    Last 12 m piece (-6..+6) of a blown bridge: intact join at x = -6, fractured at x = -2.2,
//    sloping steeply down into the water to y = -4.6 at x = +6, with bent steel rebar bars.
// ============================================================================

function buildDeckBroken(b) {
  const hw = 4.6, roadHw = 3.65;
  const xJ = -2.2, yJ = -0.12; // fracture hinge line

  // 1) Intact stub from x = -6.0 to x = -2.2 (joins seamlessly at x = -6 with NO -x cap!)
  b.quad([-6, 0, roadHw], [xJ, yJ, roadHw], [xJ, yJ, -roadHw], [-6, 0, -roadHw], C.ASPHALT);
  b.quad([-6, -0.45, -hw], [xJ, yJ - 0.45, -hw], [xJ, yJ - 0.45, hw], [-6, -0.45, hw], C.CONCRETE_D);
  b.quad([-6, -0.45, hw], [xJ, yJ - 0.45, hw], [xJ, yJ, hw], [-6, 0, hw], C.CONCRETE);
  b.quad([xJ, yJ - 0.45, -hw], [-6, -0.45, -hw], [-6, 0, -hw], [xJ, yJ, -hw], C.CONCRETE);
  // Two girders on intact stub (open at x=-6, closed at fracture) (16 tris)
  for (const gz of [-2.2, 2.2]) {
    b.box(-4.1, -1.45, gz, 3.8, 1.0, 0.85, C.CONCRETE_D, { bot: true, top: false, nx: false, px: true });
  }
  // Kerbs on intact stub (12 tris)
  for (const sz of [-1, 1]) {
    const cz = sz * (roadHw + (hw - roadHw) / 2);
    b.box(-4.1, 0, cz, 3.8, 0.24, hw - roadHw, C.CONCRETE_L, { bot: false, nx: false, px: true });
  }
  // Intact railing stub + 1 post per side (2 * (8 + 6) = 28 tris)
  for (const sz of [-1, 1]) {
    const rz = sz * (hw - 0.14);
    b.box(-4.1, 0.92, rz, 3.8, 0.12, 0.12, C.STEEL_L, { bot: true, nx: false, px: true });
    b.tube([-4.5, 0.24, rz], [-4.5, 0.96, rz], 0.055, 0.055, 3, C.STEEL_D);
  }

  // 2) Broken deck slab pitching steeply down into the river from x = -2.2 (y=-0.12) to x = +5.8 (y=-4.6)
  // Slightly twisted (z+ side dipped 0.35 m deeper than z- side for dramatic blown-bridge look)
  const xE = 5.8, yE_p = -4.85, yE_n = -4.45;
  // Road asphalt top (2) + slab underside (2) + sides (4) + jagged concrete end face (2) = 10 tris
  b.quad([xJ, yJ, roadHw], [xE, yE_p, roadHw], [xE, yE_n, -roadHw], [xJ, yJ, -roadHw], C.ASPHALT_D);
  b.quad([xJ, yJ - 0.55, -hw], [xE, yE_n - 0.55, -hw], [xE, yE_p - 0.55, hw], [xJ, yJ - 0.55, hw], C.CONCRETE_D);
  b.quad([xJ, yJ - 0.55, hw], [xE, yE_p - 0.55, hw], [xE, yE_p + 0.18, hw], [xJ, yJ + 0.18, hw], C.CONCRETE);
  b.quad([xE, yE_n - 0.55, -hw], [xJ, yJ - 0.55, -hw], [xJ, yJ + 0.18, -hw], [xE, yE_n + 0.18, -hw], C.CONCRETE);
  // Broken kerb tops along the pitched slab (4 tris)
  b.quad([xJ, yJ + 0.18, hw], [xE, yE_p + 0.18, hw], [xE, yE_p + 0.18, roadHw], [xJ, yJ + 0.18, roadHw], C.CONCRETE_L);
  b.quad([xJ, yJ + 0.18, -roadHw], [xE, yE_n + 0.18, -roadHw], [xE, yE_n + 0.18, -hw], [xJ, yJ + 0.18, -hw], C.CONCRETE_L);
  // Jagged blast-fractured concrete face at hinge (x = -2.2) & submerged end (x = +5.8) (4 tris)
  b.quad([xE, yE_p - 0.55, hw], [xE, yE_n - 0.55, -hw], [xE, yE_n + 0.18, -hw], [xE, yE_p + 0.18, hw], C.CONCRETE_BRK);
  b.quad([xJ, yJ - 0.55, hw], [xJ, yJ - 0.55, -hw], [xJ, yJ + 0.05, -hw], [xJ, yJ + 0.05, hw], C.CONCRETE_BRK);

  // Two broken under-deck concrete beams following the slope (2 * 6 = 12 tris)
  for (const gz of [-2.2, 2.2]) {
    const yEnd = gz > 0 ? yE_p : yE_n;
    const z0 = gz - 0.42, z1 = gz + 0.42;
    b.quad([xJ, yJ - 1.45, z1], [xE, yEnd - 1.35, z1], [xE, yEnd - 0.55, z1], [xJ, yJ - 0.55, z1], C.CONCRETE_D);
    b.quad([xE, yEnd - 1.35, z0], [xJ, yJ - 1.45, z0], [xJ, yJ - 0.55, z0], [xE, yEnd - 0.55, z0], C.CONCRETE_D);
    b.quad([xJ, yJ - 1.45, z0], [xE, yEnd - 1.35, z0], [xE, yEnd - 1.35, z1], [xJ, yJ - 1.45, z1], C.CONCRETE_BRK);
  }

  // Bent steel rebar rods protruding from the blast fracture at x = -2.2 (6 tubes * 6 = 36 tris)
  b.tube([xJ - 0.1, yJ - 0.15, -3.1], [xJ + 1.5, yJ + 0.55, -2.7], 0.04, 0.03, 3, C.REBAR);
  b.tube([xJ - 0.1, yJ - 0.18, -1.3], [xJ + 1.8, yJ + 0.35, -1.7], 0.04, 0.03, 3, C.REBAR);
  b.tube([xJ - 0.1, yJ - 0.12, 0.6], [xJ + 1.6, yJ + 0.65, 1.0], 0.04, 0.03, 3, C.REBAR);
  b.tube([xJ - 0.1, yJ - 0.18, 2.5], [xJ + 1.9, yJ + 0.25, 2.1], 0.04, 0.03, 3, C.REBAR);
  b.tube([xJ - 0.1, yJ - 0.25, -2.2], [xJ + 1.4, yJ + 0.15, -2.4], 0.045, 0.035, 3, C.REBAR);
  b.tube([xJ - 0.1, yJ - 0.25, 2.2], [xJ + 1.4, yJ + 0.10, 2.5], 0.045, 0.035, 3, C.REBAR);

  // Bent/mangled steel railings hanging off the broken slab + 2 bent support posts (4 tubes * 6 = 24 tris -> 160 <= 160!)
  b.tube([-2.2, 0.96, 4.46], [2.4, -1.95, 5.15], 0.06, 0.055, 3, C.STEEL_L);
  b.tube([-2.2, 0.96, -4.46], [2.8, -1.65, -4.95], 0.06, 0.055, 3, C.STEEL_L);
  b.tube([0.6, -1.70, 4.46], [0.8, -0.92, 4.92], 0.05, 0.05, 3, C.STEEL_D);
  b.tube([0.8, -1.55, -4.46], [1.0, -0.78, -4.78], 0.05, 0.05, 3, C.STEEL_D);
}

function buildDeckBrokenFar(b) {
  const hw = 4.6, xJ = -2.2, xE = 5.8, yE = -4.65;
  // Stub (8 tris) + sloping broken slab (10 tris) = 18 <= 30 tris
  b.quad([-6, 0, hw], [xJ, -0.1, hw], [xJ, -0.1, -hw], [-6, 0, -hw], C.ASPHALT);
  b.quad([-6, -1.4, hw], [xJ, -1.4, hw], [xJ, -0.1, hw], [-6, 0, hw], C.CONCRETE);
  b.quad([xJ, -1.4, -hw], [-6, -1.4, -hw], [-6, 0, -hw], [xJ, -0.1, -hw], C.CONCRETE);
  b.quad([-6, -1.4, -hw], [xJ, -1.4, -hw], [xJ, -1.4, hw], [-6, -1.4, hw], C.CONCRETE_D);

  b.quad([xJ, -0.1, hw], [xE, yE, hw], [xE, yE, -hw], [xJ, -0.1, -hw], C.ASPHALT_D);
  b.quad([xJ, -1.2, hw], [xE, yE - 1.1, hw], [xE, yE, hw], [xJ, -0.1, hw], C.CONCRETE);
  b.quad([xE, yE - 1.1, -hw], [xJ, -1.2, -hw], [xJ, -0.1, -hw], [xE, yE, -hw], C.CONCRETE);
  b.quad([xE, yE - 1.1, hw], [xE, yE - 1.1, -hw], [xE, yE, -hw], [xE, yE, hw], C.CONCRETE_BRK);
}

// ============================================================================
// DISPATCH
// ============================================================================

const BUILDERS = {
  br_deck_12: buildDeck12,
  br_deck_12_far: buildDeck12Far,
  br_pier: buildPier,
  br_pier_far: buildPierFar,
  br_abutment: buildAbutment,
  br_abutment_far: buildAbutmentFar,
  br_ramp: buildRamp,
  br_ramp_far: buildRampFar,
  br_deck_broken: buildDeckBroken,
  br_deck_broken_far: buildDeckBrokenFar,
};

export function buildBridgeGeo(THREE, name, { h = 3 } = {}) {
  const fn = BUILDERS[name];
  if (!fn) throw new Error(`Unknown bridge piece: ${name}`);
  const b = makeBuilder(THREE);
  fn(b, h);
  return b.finish();
}
