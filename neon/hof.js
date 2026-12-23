/* City of Hof (1985, Autumn Forge) landmark and street buildings.
   Contract: handoff/NEON_HOF_BRIEF.md. Preview: neon/town_lab.html?mod=hof&view=row
   Metres, y up, ground at y = 0, walls from y = -2, long side along x, main front on +z.
   All geometry stays within L x B (roof overhang <= 0.5 m). Self-contained (no imports). */

export const KINDS = [
  'michaelis', 'rathaus', 'marien', 'lorenz', 'hospital',
  'hbf', 'platform_roof', 'engine_shed', 'turntable',
  'spinnerei', 'gas_tower', 'boiler_house', 'brewery',
  'cityrow', 'cornerhouse', 'flats60s', 'store70s',
  'viaduct9', 'viaduct8', 'stonebridge',
];

export const SIZES = {
  michaelis: [57, 35],
  rathaus: [46, 23],
  marien: [42, 24],
  lorenz: [35, 20],
  hospital: [24, 21],
  hbf: [139, 47],
  platform_roof: [100, 8],
  engine_shed: [60, 30],
  turntable: [24, 24],
  spinnerei: [113, 22],
  gas_tower: [14, 14],
  boiler_house: [26, 16],
  brewery: [37, 21],
  cityrow: [70, 13],
  cornerhouse: [16, 16],
  flats60s: [50, 11],
  store70s: [45, 35],
  viaduct9: [130, 9],
  viaduct8: [125, 9],
  stonebridge: [36, 8],
};

// Reuse town.js material IDs (20..28 intact, 32..37 damage) + Hof-specific 40..41
const M = {
  PLASTER: 20,
  SLATE_WALL: 21,
  TILE: 22,
  SLATE: 23,
  PLANKS: 24,
  BRICK: 25,
  SHEET: 26,
  STONE_CIVIC: 27,
  TRIM: 28,
  DMG_PLASTER: 32,
  DMG_ROOF: 33,
  CHARRED: 34,
  RUBBLE: 35,
  BROKEN_BRICK: 36,
  SOOT_WALL: 37,
};

// Bitmask flags matching town.js PAINT
const F = {
  WIN: 1,
  SHUT: 2,
  DOOR: 4,
  SHOP: 8,
  GATE: 16,
  EAST: 32,
  STAIR: 64,
  TALL: 128,
  GABLE: 256,
  TRIM: 512,
  STABLE: 1024,
};

// damaged walls keep their own color; the damage paint darkens them, and burnt-out ones go halfway to soot
const burnt = (K, c, d) => (d === 2 ? new K.THREE.Color().copy(c).lerp(K.lin(0x58534c), 0.45) : c);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

function colors(K, o) {
  const { lin } = K;
  const eastFlag = o.east ? F.EAST : 0;
  return {
    eastFlag,
    sandstone: lin(0xbeb5a2),
    sandDark: lin(0x8e8677),
    ochreWall: lin(0xc8b896),
    palePlaster: lin(0xcbc4b4),
    slate: lin(0x3a3f46),
    slateDark: lin(0x2e3339),
    tile: lin(0x744233),
    copper: lin(0x4c6258),
    tim: lin(0x3b3833),
    darkWood: lin(0x342a22),
    iron: lin(0x2d3136),
    charred: lin(0x1e1b18),
    rubble: lin(0x524b43),
    soot: lin(0x58534c),
  };
}

// ---------------- Geometry helpers (metres, y up) ----------------

// Gable roof (6 tris): ridge along x
function gableRoof(K, L, B, H, rise, ov, rMat, rCol, gMat, gCol, tim, gFlags, ox = 0, oz = 0) {
  const effT = rise / (B * 0.5);
  const effCos = Math.cos(Math.atan(effT));
  const Hr = H + rise, He = H - ov * effT;
  const x0 = ox - L / 2, x1 = ox + L / 2, z0 = oz - B / 2, z1 = oz + B / 2;
  const xr0 = x0 - ov, xr1 = x1 + ov, zr0 = z0 - ov, zr1 = z1 + ov;
  const sl = (B / 2 + ov) / effCos, rl = xr1 - xr0;
  K.tri([x1, H, z1], [x1, H, z0], [x1, Hr, oz], [0, H], [B, H], [B / 2, Hr], gCol, [gMat, B, gFlags, H], tim);
  K.tri([x0, H, z0], [x0, H, z1], [x0, Hr, oz], [0, H], [B, H], [B / 2, Hr], gCol, [gMat, B, gFlags, H], tim);
  K.quad([xr0, He, zr1], [xr1, He, zr1], [xr1, Hr, oz], [xr0, Hr, oz], [0, 0], [rl, 0], [rl, sl], [0, sl], rCol, [rMat, rl, 0, 0], tim);
  K.quad([xr1, He, zr0], [xr0, He, zr0], [xr0, Hr, oz], [xr1, Hr, oz], [0, 0], [rl, 0], [rl, sl], [0, sl], rCol, [rMat, rl, 0, 0], tim);
  return { Hr, He };
}

// Full hipped roof (6 tris): ridge along x
function hipRoof(K, L, B, H, rise, ov, rMat, rCol, tim, ox = 0, oz = 0, hipFrac = 0.22) {
  const effT = rise / (B * 0.5);
  const Hr = H + rise, He = H - ov * effT;
  const x0 = ox - L / 2 - ov, x1 = ox + L / 2 + ov;
  const z0 = oz - B / 2 - ov, z1 = oz + B / 2 + ov;
  const hipIn = Math.min(L * hipFrac, B * 0.46);
  const rx0 = ox - Math.max(0.4, L / 2 - hipIn);
  const rx1 = ox + Math.max(0.4, L / 2 - hipIn);
  const sl = Math.hypot(B / 2 + ov, rise);
  const rl = x1 - x0;
  K.quad([x0, He, z1], [x1, He, z1], [rx1, Hr, oz], [rx0, Hr, oz], [0, 0], [rl, 0], [rl - hipIn, sl], [hipIn, sl], rCol, [rMat, rl, 0, 0], tim);
  K.quad([x1, He, z0], [x0, He, z0], [rx0, Hr, oz], [rx1, Hr, oz], [0, 0], [rl, 0], [rl - hipIn, sl], [hipIn, sl], rCol, [rMat, rl, 0, 0], tim);
  K.tri([x1, He, z1], [x1, He, z0], [rx1, Hr, oz], [0, 0], [B + 2 * ov, 0], [B / 2 + ov, sl], rCol, [rMat, B + 2 * ov, 0, 0], tim);
  K.tri([x0, He, z0], [x0, He, z1], [rx0, Hr, oz], [0, 0], [B + 2 * ov, 0], [B / 2 + ov, sl], rCol, [rMat, B + 2 * ov, 0, 0], tim);
  return { Hr, He, rx0, rx1 };
}

// Regular N-sided prism or frustum (2*N tris side, optional cap)
function polyPrism(K, cx, cz, y0, y1, r0, r1, n, mat, col, tim, flags = 0, sb = y0, capTop = false) {
  const step = Math.PI * 2 / n;
  const rot = Math.PI / n;
  for (let i = 0; i < n; i++) {
    const a0 = i * step + rot, a1 = (i + 1) * step + rot;
    const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
    const p00 = [cx + c0 * r0, y0, cz + s0 * r0];
    const p10 = [cx + c1 * r0, y0, cz + s1 * r0];
    const p11 = [cx + c1 * r1, y1, cz + s1 * r1];
    const p01 = [cx + c0 * r1, y1, cz + s0 * r1];
    const w = Math.hypot(p10[0] - p00[0], p10[2] - p00[2]);
    // Outward winding (counter-clockwise when viewed from outside)
    K.quad(p10, p00, p01, p11, [0, y0], [w, y0], [w, y1], [0, y1], col, [mat, w, flags, sb], tim);
  }
  if (capTop && r1 > 0.02) {
    for (let i = 1; i < n - 1; i++) {
      const a0 = rot, a1 = i * step + rot, a2 = (i + 1) * step + rot;
      K.tri(
        [cx + Math.cos(a0) * r1, y1, cz + Math.sin(a0) * r1],
        [cx + Math.cos(a2) * r1, y1, cz + Math.sin(a2) * r1],
        [cx + Math.cos(a1) * r1, y1, cz + Math.sin(a1) * r1],
        [0, 0], [r1, 0], [0, r1], col, [mat, r1 * 2, 0, 0], tim
      );
    }
  }
}

// Regular N-sided pyramid / spire (N tris)
function polyCone(K, cx, cz, y0, y1, r, n, mat, col, tim) {
  const step = Math.PI * 2 / n;
  const rot = Math.PI / n;
  const apex = [cx, y1, cz];
  const sl = Math.hypot(r, y1 - y0);
  for (let i = 0; i < n; i++) {
    const a0 = i * step + rot, a1 = (i + 1) * step + rot;
    const p0 = [cx + Math.cos(a0) * r, y0, cz + Math.sin(a0) * r];
    const p1 = [cx + Math.cos(a1) * r, y0, cz + Math.sin(a1) * r];
    const w = Math.hypot(p1[0] - p0[0], p1[2] - p0[2]);
    K.tri(p1, p0, apex, [0, 0], [w, 0], [w * 0.5, sl], col, [mat, w, 0, 0], tim);
  }
}

// Octagonal Welsh hood / onion dome (Zwiebelhaube) with lantern (3 rings + cone = 8*2*3 + 8 = 56 tris; or 6-sided = 42 tris)
function onionDome(K, cx, cz, y0, h, rBase, n, mat, col, tim) {
  const y1 = y0 + h * 0.28;
  const y2 = y0 + h * 0.56;
  const y3 = y0 + h * 0.78;
  const y4 = y0 + h;
  polyPrism(K, cx, cz, y0, y1, rBase, rBase * 1.12, n, mat, col, tim);
  polyPrism(K, cx, cz, y1, y2, rBase * 1.12, rBase * 0.42, n, mat, col, tim);
  polyPrism(K, cx, cz, y2, y3, rBase * 0.42, rBase * 0.48, n, mat, col, tim);
  polyCone(K, cx, cz, y3, y4, rBase * 0.48, n, mat, col, tim);
}

// 5-sided polygonal choir apse protruding along +x from xBase (10 wall tris + 5 roof tris = 15 tris)
function choirApse(K, xBase, oz, depth, halfW, y0, yEave, yRoofTop, wMat, wCol, rMat, rCol, tim, wFlags = F.WIN, sb = 0) {
  const pts = [
    [xBase, oz + halfW],
    [xBase + depth * 0.52, oz + halfW * 0.88],
    [xBase + depth, oz + halfW * 0.36],
    [xBase + depth, oz - halfW * 0.36],
    [xBase + depth * 0.52, oz - halfW * 0.88],
    [xBase, oz - halfW],
  ];
  const apex = [xBase, yRoofTop, oz];
  for (let i = 0; i < 5; i++) {
    const a = pts[i], b = pts[i + 1];
    const w = Math.hypot(b[0] - a[0], b[1] - a[1]);
    K.quad([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], yEave, b[1]], [a[0], yEave, a[1]],
      [0, y0], [w, y0], [w, yEave], [0, yEave], wCol, [wMat, w, wFlags, sb], tim);
    if (rMat !== null) {
      const sl = Math.hypot(depth, yRoofTop - yEave);
      K.tri([a[0], yEave, a[1]], [b[0], yEave, b[1]], apex, [0, 0], [w, 0], [w * 0.5, sl], rCol, [rMat, w, 0, 0], tim);
    }
  }
}

// Simple rubble mound on ground (4 tris pyramid)
function rubbleMound(K, cx, cz, rx, rz, h, col, tim) {
  const apex = [cx, h, cz];
  const p0 = [cx - rx, 0, cz + rz], p1 = [cx + rx, 0, cz + rz];
  const p2 = [cx + rx, 0, cz - rz], p3 = [cx - rx, 0, cz - rz];
  K.tri(p0, p1, apex, [0, 0], [rx * 2, 0], [rx, h], col, [M.RUBBLE, rx * 2, 0, 0], tim);
  K.tri(p1, p2, apex, [0, 0], [rz * 2, 0], [rz, h], col, [M.RUBBLE, rz * 2, 0, 0], tim);
  K.tri(p2, p3, apex, [0, 0], [rx * 2, 0], [rx, h], col, [M.RUBBLE, rx * 2, 0, 0], tim);
  K.tri(p3, p0, apex, [0, 0], [rz * 2, 0], [rz, h], col, [M.RUBBLE, rz * 2, 0, 0], tim);
}

// Hollow burnt-out shell box: outer walls keep window flags, dark interior floor & inner rim (18 tris)
function burntShellBox(K, L, B, H, wMat, wCol, tim, fLong, fEnd, sb = 0, ox = 0, oz = 0, r = () => 0.5) {
  const dH = H * (0.86 + 0.08 * r(11));
  K.walls(L, B, -2, dH, wMat, fLong | F.GABLE, fEnd | F.GABLE, wCol, tim, sb, ox, oz);
  // Black interior floor just above ground
  const inL = Math.max(1, L - 1.2), inB = Math.max(1, B - 1.2);
  const x0 = ox - inL / 2, x1 = ox + inL / 2, z0 = oz - inB / 2, z1 = oz + inB / 2;
  const charred = K.lin(0x161412);
  K.quad([x0, 0.25, z1], [x1, 0.25, z1], [x1, 0.25, z0], [x0, 0.25, z0],
    [0, 0], [inL, 0], [inL, inB], [0, inB], charred, [M.CHARRED, inL, 0, 0], tim);
  // Two diagonal charred roof beams across the top
  const by = dH - 0.5;
  K.quad([x0, by, z0 + 0.3], [x1, by, z1 - 0.3], [x1, by + 0.35, z1 - 0.3], [x0, by + 0.35, z0 + 0.3],
    [0, 0], [inL, 0], [inL, 0.35], [0, 0.35], charred, [M.CHARRED, inL, 0, 0], tim);
  // Rubble mound inside
  rubbleMound(K, ox, oz, inL * 0.36, inB * 0.36, Math.min(2.6, H * 0.22), K.lin(0x4a433b), tim);
}

// ---------------- Part 1: Old Town of Hof ----------------

// 1. St. Michaelis (57 x 35 m): main Protestant church, 3-aisled hall church,
//    big two-tower west front (-x), octagonal tower tops (1581-82), neo-Gothic renewal 1826-34.
//    UNSURE: exact tower height (modeled ~56 m) and exact nave eave height (modeled ~16 m).
function michaelisShell(K, o, dmg = 0) {
  const C = colors(K, o);
  const { L, B, r } = o;
  const twW = Math.min(8.5, L * 0.16);
  const twSpanZ = Math.min(B * 0.28, 9.2);
  const apseD = Math.min(9.5, L * 0.18);
  const naveL = L - twW - apseD;
  const naveB = B * 0.78;
  const naveOx = -L / 2 + twW + naveL / 2;
  const naveH = 15.5;
  const roofRise = 10.5;
  const wMat = dmg ? M.SOOT_WALL : M.STONE_CIVIC;
  const rMat = dmg === 1 ? M.DMG_ROOF : M.SLATE;
  const wCol = burnt(K, C.sandstone, dmg);

  // Nave + choir apse
  if (dmg === 2) {
    burntShellBox(K, naveL, naveB, naveH, wMat, wCol, C.tim, F.WIN | F.TALL, F.WIN, 0, naveOx, 0, r);
    choirApse(K, naveOx + naveL / 2, 0, apseD, naveB * 0.36, -2, naveH * 0.85, naveH * 0.85, wMat, wCol, null, C.slate, C.tim, F.WIN | F.GABLE, 0);
  } else {
    K.walls(naveL, naveB, -2, naveH, wMat, F.WIN | F.TALL, F.WIN, wCol, C.tim, 0, naveOx, 0);
    gableRoof(K, naveL, naveB, naveH, roofRise, 0.45, rMat, C.slate, wMat, wCol, C.tim, 0, naveOx, 0);
    choirApse(K, naveOx + naveL / 2, 0, apseD, naveB * 0.36, -2, naveH - 1.2, naveH + roofRise * 0.72, wMat, wCol, rMat, C.slate, C.tim, F.WIN, 0);
  }

  // West front connecting block between the two towers
  const tx = -L / 2 + twW / 2;
  const midZ = Math.max(4, twSpanZ * 2 - twW);
  K.walls(twW * 0.9, midZ, -2, naveH + 3.5, wMat, 0, F.DOOR | F.WIN, wCol, C.tim, 0, tx, 0);
  if (dmg < 2) {
    gableRoof(K, twW * 0.9, midZ, naveH + 3.5, 4.5, 0.2, rMat, C.slate, wMat, wCol, C.tim, 0, tx, 0);
  }

  // Twin west towers: square shaft -> 1581-82 octagonal upper storey -> slate Welsh hood & lantern
  const sqH = 30.0;
  const octH = 12.0;
  const domeH = 14.0;
  for (const s of [-1, 1]) {
    const tz = s * twSpanZ;
    K.walls(twW, twW, -2, sqH, wMat, F.GATE, F.GATE | (dmg === 0 ? F.STAIR : 0), wCol, C.tim, sqH - 6.5, tx, tz);
    // Octagonal upper tower (8 sides)
    const octTop = dmg === 2 ? sqH + octH * 0.82 : sqH + octH;
    polyPrism(K, tx, tz, sqH, octTop, twW * 0.46, twW * 0.44, 8, wMat, wCol, C.tim, F.GATE, sqH, dmg === 2);
    if (dmg === 0) {
      onionDome(K, tx, tz, sqH + octH, domeH, twW * 0.47, 8, M.SLATE, C.slate, C.tim);
    } else if (dmg === 1) {
      // One tower hood intact, one sheared/damaged
      if (s > 0) onionDome(K, tx, tz, sqH + octH, domeH, twW * 0.47, 8, M.DMG_ROOF, C.slate, C.tim);
      else polyPrism(K, tx, tz, sqH + octH, sqH + octH + 4.5, twW * 0.47, twW * 0.34, 8, M.DMG_ROOF, C.slate, C.tim, 0, sqH + octH, true);
    }
  }

  if (dmg === 1) {
    rubbleMound(K, naveOx + naveL * 0.15, naveB * 0.5 - 1.2, 4.5, 2.5, 2.2, C.rubble, C.tim);
  }
}

function michaelisExtras(K, o) {
  const C = colors(K, o);
  const { L, B } = o;
  const twW = Math.min(8.5, L * 0.16);
  const twSpanZ = Math.min(B * 0.28, 9.2);
  const apseD = Math.min(9.5, L * 0.18);
  const naveL = L - twW - apseD;
  const naveB = B * 0.78;
  const naveOx = -L / 2 + twW + naveL / 2;
  const naveH = 15.5;
  const tx = -L / 2 + twW / 2;

  // Neo-Gothic buttresses along north and south nave walls (6 per side = 12 * 10 = 120 tris)
  const nBut = 6;
  for (let i = 0; i < nBut; i++) {
    const bx = naveOx - naveL * 0.44 + (i / (nBut - 1)) * naveL * 0.88;
    for (const s of [-1, 1]) {
      const bz = s * (naveB / 2 + 0.55);
      K.box(bx, -2, bz, 1.1, naveH + 0.5, 1.1, M.TRIM, C.sandDark, C.tim);
    }
  }
  // West portal surround & gablet
  K.box(tx - twW * 0.48, 0, 0, 0.9, 6.2, 4.8, M.TRIM, C.sandDark, C.tim);
  // Tower cornice ledges at transition from square to octagon + spire finials
  for (const s of [-1, 1]) {
    const tz = s * twSpanZ;
    K.box(tx, 29.8, tz, twW + 0.7, 0.65, twW + 0.7, M.TRIM, C.sandDark, C.tim);
    // Finial needle on dome top
    K.box(tx, 55.8, tz, 0.22, 3.2, 0.22, M.TRIM, C.iron, C.tim);
  }
  // Side sacristy/vestry low wing on -z side
  const sacB = Math.min(3.4, (B - naveB) * 0.45);
  if (sacB > 1.2) {
    K.walls(10, sacB, -2, 5.2, M.STONE_CIVIC, F.WIN, F.DOOR, C.sandstone, C.tim, 0, naveOx + naveL * 0.22, -naveB / 2 - sacB / 2);
    hipRoof(K, 10, sacB, 5.2, 2.2, 0.25, M.SLATE, C.slate, C.tim, naveOx + naveL * 0.22, -naveB / 2 - sacB / 2);
  }
}

// 2. Rathaus Hof (46 x 23 m): 1563-66 Renaissance / 1823 Biedermeier facade,
//    3 storeys, hipped slate roof, central octagonal clock & stair tower (30 m) with balcony & onion dome,
//    two round corner bay windows (Eckerker) on the show front (+z).
function rathausShell(K, o, dmg = 0) {
  const C = colors(K, o);
  const { L, B, r } = o;
  const mainL = L - 2.6;
  const mainB = B * 0.74;
  const mainH = 12.2;
  const roofRise = 6.2;
  const oz = -B * 0.08;
  const wMat = dmg ? M.DMG_PLASTER : M.PLASTER;
  const rMat = dmg === 1 ? M.DMG_ROOF : M.SLATE;
  const wCol = burnt(K, C.ochreWall, dmg);

  if (dmg === 2) {
    burntShellBox(K, mainL, mainB, mainH, wMat, wCol, C.tim, F.WIN | F.TRIM | F.TALL, F.WIN | F.TRIM, 0.6, 0, oz, r);
  } else {
    K.walls(mainL, mainB, -2, mainH, wMat, F.WIN | F.DOOR | F.TRIM | F.TALL, F.WIN | F.TRIM, wCol, C.tim, 0.6, 0, oz);
    hipRoof(K, mainL, mainB, mainH, roofRise, 0.42, rMat, C.slate, C.tim, 0, oz, 0.2);
  }

  // Central octagonal clock & stair tower on the main front (+z), 30 m total height
  const tz = oz + mainB / 2 + 0.5;
  const tRad = Math.min(3.1, B * 0.135);
  const tShaftH = 21.5;
  const tTop = dmg === 2 ? tShaftH * 0.88 : tShaftH;
  polyPrism(K, 0, tz, -2, tTop, tRad, tRad * 0.96, 8, dmg ? M.SOOT_WALL : M.STONE_CIVIC, wCol, C.tim, F.STAIR, tShaftH - 5.2, dmg === 2);
  if (dmg < 2) {
    // Observation balcony ring
    polyPrism(K, 0, tz, tShaftH - 0.6, tShaftH + 0.9, tRad * 1.16, tRad * 1.16, 8, M.TRIM, C.sandDark, C.tim, 0, tShaftH, true);
    // Onion dome reaching ~30 m
    onionDome(K, 0, tz, tShaftH + 0.8, 7.8, tRad * 1.0, 8, rMat, C.slate, C.tim);
  }

  // Two round corner bay windows (Eckerker) on the 2nd & 3rd floors at +z corners
  const erkR = 1.5;
  const erkZ = oz + mainB / 2 - 0.2;
  for (const s of [-1, 1]) {
    const ex = s * (mainL / 2 - 0.25);
    const eTop = dmg === 2 ? mainH * 0.88 : mainH + 0.3;
    polyPrism(K, ex, erkZ, 4.0, eTop, erkR, erkR, 6, wMat, wCol, C.tim, F.WIN, 4.0, dmg === 2);
    if (dmg < 2) {
      polyCone(K, ex, erkZ, eTop, eTop + 3.8, erkR + 0.15, 6, rMat, C.slate, C.tim);
    }
  }

  if (dmg === 1) {
    rubbleMound(K, mainL * 0.22, oz + mainB * 0.45, 3.8, 2.2, 1.9, C.rubble, C.tim);
  }
}

function rathausExtras(K, o) {
  const C = colors(K, o);
  const { L, B } = o;
  const mainL = L - 2.6;
  const mainB = B * 0.74;
  const mainH = 12.2;
  const oz = -B * 0.08;
  const tz = oz + mainB / 2 + 0.5;

  // Dormers along the long slate roof (6 on front, 6 on back)
  for (let i = 0; i < 6; i++) {
    const dx = -mainL * 0.36 + (i / 5) * mainL * 0.72;
    if (Math.abs(dx) < 4.2) continue; // skip tower zone
    for (const s of [-1, 1]) {
      const dz = oz + s * (mainB * 0.35);
      K.box(dx, mainH + 0.6, dz, 1.5, 1.9, 1.6, M.PLASTER, C.ochreWall, C.tim);
      gableRoof(K, 1.7, 1.8, mainH + 2.5, 1.1, 0.12, M.SLATE, C.slate, M.PLASTER, C.ochreWall, C.tim, 0, dx, dz);
    }
  }
  // Eckerker stone corbel brackets underneath
  const erkZ = oz + mainB / 2 - 0.2;
  for (const s of [-1, 1]) {
    polyPrism(K, s * (mainL / 2 - 0.25), erkZ, 2.6, 4.0, 0.5, 1.5, 6, M.TRIM, C.sandDark, C.tim);
  }
  // Ground-floor central niche steps at base of tower
  K.box(0, 0, Math.min(B / 2 - 0.65, tz + 3.0), 4.2, 0.45, 1.1, M.TRIM, C.sandDark, C.tim);
  // Tower spire finial & chimneys
  K.box(0, 29.9, tz, 0.18, 2.4, 0.18, M.TRIM, C.iron, C.tim);
  K.box(-mainL * 0.3, mainH + 4.5, oz - 1.2, 0.9, 3.2, 0.9, M.BRICK, C.sandDark, C.tim);
  K.box(mainL * 0.3, mainH + 4.5, oz - 1.2, 0.9, 3.2, 0.9, M.BRICK, C.sandDark, C.tim);
}

// 3. St. Marien (42 x 24 m): Catholic church, neo-Gothic 1863-75, saddle roof,
//    double-tower west front (-x) with tall pointed spires, polygonal choir apse (+x).
//    UNSURE: exact spire height (modeled ~52 m) and exact stone color (warm sandstone/ochre).
function marienShell(K, o, dmg = 0) {
  const C = colors(K, o);
  const { L, B, r } = o;
  const twW = Math.min(6.4, L * 0.16);
  const twSpanZ = Math.min(B * 0.29, 6.8);
  const apseD = Math.min(7.5, L * 0.18);
  const naveL = L - twW - apseD;
  const naveB = B * 0.74;
  const naveOx = -L / 2 + twW + naveL / 2;
  const naveH = 14.0;
  const roofRise = 9.0;
  const wMat = dmg ? M.SOOT_WALL : M.STONE_CIVIC;
  const rMat = dmg === 1 ? M.DMG_ROOF : M.SLATE;
  const wCol = burnt(K, C.sandstone, dmg);

  if (dmg === 2) {
    burntShellBox(K, naveL, naveB, naveH, wMat, wCol, C.tim, F.WIN | F.TALL, F.WIN, 0, naveOx, 0, r);
    choirApse(K, naveOx + naveL / 2, 0, apseD, naveB * 0.38, -2, naveH * 0.84, naveH * 0.84, wMat, wCol, null, C.slate, C.tim, F.WIN | F.GABLE, 0);
  } else {
    K.walls(naveL, naveB, -2, naveH, wMat, F.WIN | F.TALL, F.WIN, wCol, C.tim, 0, naveOx, 0);
    gableRoof(K, naveL, naveB, naveH, roofRise, 0.4, rMat, C.slate, wMat, wCol, C.tim, 0, naveOx, 0);
    choirApse(K, naveOx + naveL / 2, 0, apseD, naveB * 0.38, -2, naveH - 1.0, naveH + roofRise * 0.68, wMat, wCol, rMat, C.slate, C.tim, F.WIN, 0);
  }

  // West front gable & entrance bay between twin towers
  const tx = -L / 2 + twW / 2;
  const midZ = Math.max(3.6, twSpanZ * 2 - twW);
  K.walls(twW * 0.88, midZ, -2, naveH + 2.5, wMat, 0, F.DOOR | F.WIN, wCol, C.tim, 0, tx, 0);
  if (dmg < 2) {
    gableRoof(K, twW * 0.88, midZ, naveH + 2.5, 5.2, 0.15, rMat, C.slate, wMat, wCol, C.tim, 0, tx, 0);
  }

  // Twin neo-Gothic west towers: square shaft -> tall slender octagonal spires
  const sqH = 29.0;
  const spireH = 22.5;
  for (const s of [-1, 1]) {
    const tz = s * twSpanZ;
    const tTop = dmg === 2 ? sqH * 0.92 : sqH;
    K.walls(twW, twW, -2, tTop, wMat, F.GATE, F.GATE | (dmg === 0 ? F.STAIR : 0), wCol, C.tim, sqH - 6.0, tx, tz);
    if (dmg === 0) {
      polyCone(K, tx, tz, sqH, sqH + spireH, twW * 0.48, 8, M.SLATE, C.slate, C.tim);
    } else if (dmg === 1) {
      const hS = s > 0 ? spireH : spireH * 0.55;
      polyCone(K, tx, tz, sqH, sqH + hS, twW * 0.48, 8, M.DMG_ROOF, C.slate, C.tim);
    }
  }

  if (dmg === 1) {
    rubbleMound(K, naveOx - naveL * 0.15, naveB * 0.48, 3.6, 2.2, 1.8, C.rubble, C.tim);
  }
}

function marienExtras(K, o) {
  const C = colors(K, o);
  const { L, B } = o;
  const twW = Math.min(6.4, L * 0.16);
  const twSpanZ = Math.min(B * 0.29, 6.8);
  const apseD = Math.min(7.5, L * 0.18);
  const naveL = L - twW - apseD;
  const naveB = B * 0.74;
  const naveOx = -L / 2 + twW + naveL / 2;
  const naveH = 14.0;
  const tx = -L / 2 + twW / 2;

  // Neo-Gothic stepped buttresses along both sides (5 per side)
  for (let i = 0; i < 5; i++) {
    const bx = naveOx - naveL * 0.42 + (i / 4) * naveL * 0.84;
    for (const s of [-1, 1]) {
      K.box(bx, -2, s * (naveB / 2 + 0.5), 0.95, naveH + 0.4, 1.0, M.TRIM, C.sandDark, C.tim);
    }
  }
  // West portal porch & spire crosses
  K.box(tx - twW * 0.48, 0, 0, 0.85, 5.4, 4.0, M.TRIM, C.sandDark, C.tim);
  for (const s of [-1, 1]) {
    const tz = s * twSpanZ;
    // Tower corner pinnacles (4 small boxes around spire base)
    K.box(tx, 28.8, tz, twW + 0.5, 0.55, twW + 0.5, M.TRIM, C.sandDark, C.tim);
    K.box(tx, 51.3, tz, 0.2, 2.6, 0.2, M.TRIM, C.iron, C.tim);
  }
}

// 4. St. Lorenz (35 x 20 m): oldest church in Hof, hall church, saddle roof,
//    one west tower of 1674-75 (-x) with octagonal top & baroque hood/lantern.
//    UNSURE: exact tower height (modeled ~37 m).
function lorenzShell(K, o, dmg = 0) {
  const C = colors(K, o);
  const { L, B, r } = o;
  const twW = Math.min(6.2, L * 0.18);
  const apseD = Math.min(6.0, L * 0.17);
  const naveL = L - twW - apseD;
  const naveB = B * 0.78;
  const naveOx = -L / 2 + twW + naveL / 2;
  const naveH = 10.5;
  const roofRise = 7.2;
  const wMat = dmg ? M.SOOT_WALL : M.STONE_CIVIC;
  const rMat = dmg === 1 ? M.DMG_ROOF : M.SLATE;
  const wCol = burnt(K, C.palePlaster, dmg);

  if (dmg === 2) {
    burntShellBox(K, naveL, naveB, naveH, wMat, wCol, C.tim, F.WIN | F.TALL, F.WIN, 0, naveOx, 0, r);
    choirApse(K, naveOx + naveL / 2, 0, apseD, naveB * 0.36, -2, naveH * 0.84, naveH * 0.84, wMat, wCol, null, C.slate, C.tim, F.WIN | F.GABLE, 0);
  } else {
    K.walls(naveL, naveB, -2, naveH, wMat, F.WIN | F.TALL, F.WIN, wCol, C.tim, 0, naveOx, 0);
    gableRoof(K, naveL, naveB, naveH, roofRise, 0.4, rMat, C.slate, wMat, wCol, C.tim, 0, naveOx, 0);
    choirApse(K, naveOx + naveL / 2, 0, apseD, naveB * 0.36, -2, naveH - 0.8, naveH + roofRise * 0.65, wMat, wCol, rMat, C.slate, C.tim, F.WIN, 0);
  }

  // Single west tower (1674-75): square shaft -> octagonal belfry -> baroque onion hood
  const tx = -L / 2 + twW / 2;
  const sqH = 21.0;
  const octH = 6.5;
  K.walls(twW, twW, -2, sqH, wMat, F.GATE, F.GATE | (dmg === 0 ? F.STAIR : 0), wCol, C.tim, sqH - 5.0, tx, 0);
  polyPrism(K, tx, 0, sqH, dmg === 2 ? sqH + octH * 0.75 : sqH + octH, twW * 0.45, twW * 0.43, 8, wMat, wCol, C.tim, F.GATE, sqH, dmg === 2);
  if (dmg === 0) {
    onionDome(K, tx, 0, sqH + octH, 9.5, twW * 0.46, 8, M.SLATE, C.slate, C.tim);
  } else if (dmg === 1) {
    polyPrism(K, tx, 0, sqH + octH, sqH + octH + 4.0, twW * 0.46, twW * 0.32, 8, M.DMG_ROOF, C.slate, C.tim, 0, sqH + octH, true);
    rubbleMound(K, naveOx, naveB * 0.46, 3.2, 2.0, 1.6, C.rubble, C.tim);
  }
}

function lorenzExtras(K, o) {
  const C = colors(K, o);
  const { L, B } = o;
  const twW = Math.min(6.2, L * 0.18);
  const apseD = Math.min(6.0, L * 0.17);
  const naveL = L - twW - apseD;
  const naveB = B * 0.78;
  const naveOx = -L / 2 + twW + naveL / 2;
  const naveH = 10.5;
  const tx = -L / 2 + twW / 2;

  // Buttresses (4 per side)
  for (let i = 0; i < 4; i++) {
    const bx = naveOx - naveL * 0.38 + (i / 3) * naveL * 0.76;
    for (const s of [-1, 1]) {
      K.box(bx, -2, s * (naveB / 2 + 0.45), 0.85, naveH + 0.2, 0.9, M.TRIM, C.sandDark, C.tim);
    }
  }
  // Tower cornice + finial + side porch
  K.box(tx, 20.8, 0, twW + 0.55, 0.5, twW + 0.55, M.TRIM, C.sandDark, C.tim);
  K.box(tx, 36.8, 0, 0.18, 2.2, 0.18, M.TRIM, C.iron, C.tim);
  const porchB = Math.min(2.6, (B - naveB) * 0.45);
  if (porchB > 0.9) {
    K.walls(5.2, porchB, -2, 4.2, M.STONE_CIVIC, F.DOOR, 0, C.palePlaster, C.tim, 0, naveOx - naveL * 0.18, naveB / 2 + porchB / 2);
    hipRoof(K, 5.2, porchB, 4.2, 1.5, 0.2, M.SLATE, C.slate, C.tim, naveOx - naveL * 0.18, naveB / 2 + porchB / 2);
  }
}

// 5. Hospitalkirche (24 x 21 m): four-bay hall, hipped roof, small roof turret (Dachreiter),
//    flat choir end (no projecting apse).
//    UNSURE: exact ridge & turret height (modeled eave 8.5 m, ridge 14.5 m, turret top ~23 m).
function hospitalShell(K, o, dmg = 0) {
  const C = colors(K, o);
  const { L, B, r } = o;
  const hallB = B * 0.72;
  const hallH = 8.5;
  const roofRise = 6.0;
  const wMat = dmg ? M.SOOT_WALL : M.STONE_CIVIC;
  const rMat = dmg === 1 ? M.DMG_ROOF : M.SLATE;
  const wCol = burnt(K, C.palePlaster, dmg);

  if (dmg === 2) {
    burntShellBox(K, L, hallB, hallH, wMat, wCol, C.tim, F.WIN | F.TALL, F.WIN | F.DOOR, 0, 0, 0, r);
  } else {
    K.walls(L, hallB, -2, hallH, wMat, F.WIN | F.TALL, F.WIN | F.DOOR, wCol, C.tim, 0, 0, 0);
    hipRoof(K, L, hallB, hallH, roofRise, 0.4, rMat, C.slate, C.tim, 0, 0, 0.26);
    // Small octagonal roof turret (Dachreiter) near west end of ridge
    const tx = -L * 0.18;
    const tBase = hallH + roofRise - 0.6;
    polyPrism(K, tx, 0, tBase, tBase + 4.2, 1.35, 1.28, 6, M.SLATE_WALL, C.slate, C.tim, F.GATE, tBase, false);
    if (dmg === 0) {
      onionDome(K, tx, 0, tBase + 4.2, 4.8, 1.38, 6, M.SLATE, C.slateDark, C.tim);
    } else {
      polyCone(K, tx, 0, tBase + 4.2, tBase + 6.4, 1.38, 6, M.DMG_ROOF, C.slateDark, C.tim);
    }
  }

  if (dmg === 1) {
    rubbleMound(K, L * 0.18, hallB * 0.45, 2.8, 1.8, 1.4, C.rubble, C.tim);
  }
}

function hospitalExtras(K, o) {
  const C = colors(K, o);
  const { L, B } = o;
  const hallB = B * 0.72;
  const hallH = 8.5;

  // Low side vestry wing on -z side
  const wingB = Math.min(3.2, (B - hallB) * 0.48);
  if (wingB > 1.0) {
    K.walls(8.0, wingB, -2, 4.2, M.PLASTER, F.WIN, F.DOOR, C.palePlaster, C.tim, 0, L * 0.16, -hallB / 2 - wingB / 2);
    hipRoof(K, 8.0, wingB, 4.2, 1.6, 0.2, M.SLATE, C.slate, C.tim, L * 0.16, -hallB / 2 - wingB / 2);
  }
  // West entrance portal frame & roof turret finial
  K.box(-L / 2 - 0.2, 0, 0, 0.5, 4.2, 3.0, M.TRIM, C.sandDark, C.tim);
  K.box(-L * 0.18, hallH + 6.0 - 0.6 + 9.0, 0, 0.14, 1.8, 0.14, M.TRIM, C.iron, C.tim);
  // Roof dormers (2 per side)
  for (const dx of [-L * 0.08, L * 0.22]) {
    for (const s of [-1, 1]) {
      K.box(dx, hallH + 0.6, s * hallB * 0.34, 1.3, 1.5, 1.3, M.SLATE_WALL, C.slate, C.tim);
      gableRoof(K, 1.5, 1.5, hallH + 2.1, 0.9, 0.1, M.SLATE, C.slate, M.SLATE_WALL, C.slate, C.tim, 0, dx, s * hallB * 0.34);
    }
  }
}

// ---------------- Part 2: The Main Station (Hof Hbf, 1874-80, G. F. Seidel) ----------------

// 6. Hof Hauptbahnhof (139 x 47 m): neo-Renaissance, 3-storey middle block with flat tent roof
//    and corner pavilions, long symmetrical wings (Bavarian/Saxon railway border down the middle),
//    and end pavilions.
//    UNSURE: exact roof ridge and pavilion heights (modeled middle 15.5 m, wings 10.6 m, ends 13.6 m).
function hbfShell(K, o, dmg = 0) {
  const C = colors(K, o);
  const { L, B, r } = o;
  const wMat = dmg ? M.DMG_PLASTER : M.PLASTER;
  const rMat = dmg === 1 ? M.DMG_ROOF : M.SLATE;
  const wCol = burnt(K, C.sandstone, dmg);
  const wingCol = burnt(K, C.ochreWall, dmg);

  const midL = L * 0.25;
  const midB = B * 0.62;
  const midH = 15.5;
  const wingL = L * 0.245;
  const wingB = B * 0.44;
  const wingH = 10.6;
  const endL = L * 0.13;
  const endB = B * 0.56;
  const endH = 13.6;

  // Central 3-storey main block + flat tent/hip roof
  if (dmg === 2) {
    burntShellBox(K, midL, midB, midH, wMat, wCol, C.tim, F.WIN | F.DOOR | F.TRIM | F.TALL, F.WIN | F.TRIM, 0.8, 0, 0, r);
  } else {
    K.walls(midL, midB, -2, midH, wMat, F.WIN | F.DOOR | F.TRIM | F.TALL, F.WIN | F.TRIM, wCol, C.tim, 0.8, 0, 0);
    hipRoof(K, midL, midB, midH, 3.8, 0.45, rMat, C.slate, C.tim, 0, 0, 0.34);
  }

  // Four raised corner pavilions on the central block
  const pW = Math.min(7.5, midL * 0.22);
  const pD = Math.min(6.8, midB * 0.24);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const px = sx * (midL / 2 - pW * 0.45);
      const pz = sz * (midB / 2 - pD * 0.42);
      const pH = dmg === 2 ? midH + 0.6 : midH + 2.2;
      K.walls(pW, pD, -2, pH, wMat, F.WIN | F.TRIM, F.WIN | F.TRIM, wCol, C.tim, 0.8, px, pz);
      if (dmg < 2) {
        hipRoof(K, pW, pD, pH, 2.6, 0.25, rMat, C.slateDark, C.tim, px, pz, 0.42);
      }
    }
  }

  // Symmetrical long 2-storey wings + 3-storey end pavilions
  for (const s of [-1, 1]) {
    const wx = s * (midL / 2 + wingL / 2 - 0.3);
    const ex = s * (L / 2 - endL / 2);
    if (dmg === 2) {
      burntShellBox(K, wingL, wingB, wingH, wMat, wingCol, C.tim, F.WIN | F.TRIM | F.TALL, F.WIN, 0.8, wx, 0, r);
      burntShellBox(K, endL, endB, endH, wMat, wCol, C.tim, F.WIN | F.TRIM | F.TALL, F.WIN | F.TRIM, 0.8, ex, 0, r);
    } else {
      K.walls(wingL, wingB, -2, wingH, wMat, F.WIN | F.TRIM | F.TALL, F.WIN, wingCol, C.tim, 0.8, wx, 0);
      hipRoof(K, wingL, wingB, wingH, 2.8, 0.35, rMat, C.slate, C.tim, wx, 0, 0.14);
      K.walls(endL, endB, -2, endH, wMat, F.WIN | F.TRIM | F.TALL, F.WIN | F.TRIM, wCol, C.tim, 0.8, ex, 0);
      hipRoof(K, endL, endB, endH, 3.2, 0.4, rMat, C.slate, C.tim, ex, 0, 0.32);
    }
  }

  // City-side (+z) central entrance portico & track-side (-z) long awning canopy
  const portB = Math.min(5.2, (B - midB) * 0.42);
  if (dmg < 2) {
    K.walls(midL * 0.56, portB, -2, 6.4, wMat, F.DOOR | F.TRIM, F.WIN, wCol, C.tim, 0.8, 0, midB / 2 + portB / 2 - 0.2);
    hipRoof(K, midL * 0.56, portB, 6.4, 1.5, 0.25, rMat, C.slate, C.tim, 0, midB / 2 + portB / 2 - 0.2, 0.25);
    // Track-side open canopy roof
    const awnZ0 = -midB / 2 - 5.5, awnZ1 = -wingB / 2;
    const awnL = L * 0.86;
    K.quad([-awnL / 2, 4.6, awnZ0], [awnL / 2, 4.6, awnZ0], [awnL / 2, 5.4, awnZ1], [-awnL / 2, 5.4, awnZ1],
      [0, 0], [awnL, 0], [awnL, 5.5], [0, 5.5], C.slateDark, [dmg === 1 ? M.DMG_ROOF : M.SHEET, awnL, 0, 0], C.tim);
  }

  if (dmg === 1) {
    rubbleMound(K, midL * 0.35, midB / 2 + 1.8, 5.0, 2.6, 2.2, C.rubble, C.tim);
    rubbleMound(K, -L * 0.28, wingB / 2 + 1.4, 4.2, 2.2, 1.8, C.rubble, C.tim);
  }
}

function hbfExtras(K, o) {
  const C = colors(K, o);
  const { L, B } = o;
  const midL = L * 0.25;
  const midB = B * 0.62;
  const midH = 15.5;
  const wingB = B * 0.44;
  const wingH = 10.6;
  const endL = L * 0.13;
  const endH = 13.6;

  // Central facade clock pediment & cornice bands
  K.box(0, midH - 0.4, midB / 2 + 0.15, midL * 0.42, 2.4, 0.9, M.STONE_CIVIC, C.sandstone, C.tim);
  K.box(0, 0, midB / 2 + 5.2, midL * 0.52, 0.45, 1.6, M.TRIM, C.sandDark, C.tim);

  // Track-side canopy support iron posts (11 posts along -z)
  const awnL = L * 0.84;
  const postZ = -midB / 2 - 4.4;
  for (let i = 0; i < 11; i++) {
    const px = -awnL / 2 + (i / 10) * awnL;
    K.box(px, -0.5, postZ, 0.35, 5.3, 0.35, M.TRIM, C.iron, C.tim);
  }

  // Roof ridge finials & chimneys along wings and end pavilions
  for (const s of [-1, 1]) {
    K.box(s * (L / 2 - endL / 2), endH + 2.4, 0, 1.2, 2.8, 1.2, M.BRICK, C.sandDark, C.tim);
    K.box(s * (midL * 0.72), wingH + 2.0, 0, 1.1, 2.6, 1.1, M.BRICK, C.sandDark, C.tim);
    K.box(s * (midL * 1.15), wingH + 2.0, 0, 1.1, 2.6, 1.1, M.BRICK, C.sandDark, C.tim);
  }
  // Cornice parapet strips on central block & end pavilions
  K.box(0, midH - 0.3, 0, midL + 0.4, 0.5, midB + 0.4, M.TRIM, C.sandDark, C.tim);
  for (const s of [-1, 1]) {
    const ex = s * (L / 2 - endL / 2);
    K.box(ex, endH - 0.3, 0, endL + 0.4, 0.5, B * 0.56 + 0.4, M.TRIM, C.sandDark, C.tim);
  }
}

// 7. Platform roof (100 x 8 m): iron platform canopy on posts, open underneath, no closed walls.
function platformRoofShell(K, o, dmg = 0) {
  const C = colors(K, o);
  const { L, B } = o;
  const eaveH = 4.6;
  const ridgeH = 5.45;
  const hw = B / 2;
  const rMat = dmg ? M.DMG_ROOF : M.SHEET;
  const rCol = burnt(K, C.slate, dmg);

  // Canopy roof slopes (butterfly/shallow pitched iron roof, split into 3 segments so damage can drop middle)
  const segs = 3;
  const segL = L / segs;
  for (let i = 0; i < segs; i++) {
    const x0 = -L / 2 + i * segL;
    const x1 = x0 + segL;
    if (dmg === 2 && i === 1) continue; // middle bay blown away
    const drop = (dmg === 1 && i === 1) ? -1.4 : (dmg === 2 ? -0.5 : 0);
    const e0 = eaveH + (i === 1 ? drop : 0);
    const e1 = eaveH + (i === 1 ? drop * 0.6 : 0);
    const r0 = ridgeH + (i === 1 ? drop : 0);
    const r1 = ridgeH + (i === 1 ? drop * 0.6 : 0);
    // +z slope & -z slope (butterfly: slightly higher outer eaves or pitched ridge — Hof Hbf has shallow pitched ridge)
    K.quad([x0, e0, hw], [x1, e1, hw], [x1, r1, 0], [x0, r0, 0],
      [0, 0], [segL, 0], [segL, hw], [0, hw], rCol, [rMat, segL, 0, 0], C.tim);
    K.quad([x1, e1, -hw], [x0, e0, -hw], [x0, r0, 0], [x1, r1, 0],
      [0, 0], [segL, 0], [segL, hw], [0, hw], rCol, [rMat, segL, 0, 0], C.tim);
  }

  // Central row of riveted iron columns (9 posts along x, 10 tris each = 90 tris)
  const nPosts = 9;
  for (let i = 0; i < nPosts; i++) {
    const px = -L * 0.44 + (i / (nPosts - 1)) * L * 0.88;
    const pH = (dmg === 2 && i === 4) ? 2.1 : ridgeH;
    K.box(px, -0.5, 0, 0.42, pH + 0.5, 0.42, M.TRIM, C.iron, C.tim);
  }

  if (dmg >= 1) {
    rubbleMound(K, 0, 0, 4.5, 2.6, 1.1, C.rubble, C.tim);
  }
}

function platformRoofExtras(K, o) {
  const C = colors(K, o);
  const { L, B } = o;
  const eaveH = 4.6;
  const hw = B / 2 - 0.3;
  // Cross truss beams at each of the 9 posts + central longitudinal purlin + hanging lamps
  const nPosts = 9;
  for (let i = 0; i < nPosts; i++) {
    const px = -L * 0.44 + (i / (nPosts - 1)) * L * 0.88;
    K.box(px, eaveH - 0.15, 0, 0.24, 0.38, hw * 2, M.TRIM, C.iron, C.tim);
  }
  // Longitudinal fascia valance beams along +z and -z eaves
  K.box(0, eaveH - 0.35, hw, L, 0.35, 0.14, M.TRIM, C.iron, C.tim);
  K.box(0, eaveH - 0.35, -hw, L, 0.35, 0.14, M.TRIM, C.iron, C.tim);
  // Platform benches (4)
  for (const bx of [-L * 0.32, -L * 0.1, L * 0.1, L * 0.32]) {
    K.box(bx, 0, 0.9, 2.4, 0.55, 0.65, M.PLANKS, C.darkWood, C.tim);
  }
}

// 8. Engine shed (60 x 30 m): railway locomotive shed with tall doors and ridge smoke vents.
//    UNSURE: Hof Bw had a curved roundhouse; brief specifies rectangular 60 x 30 m footprint,
//    modeled as a brick multi-track locomotive shed with tall bay doors and smoke vents.
function engineShedShell(K, o, dmg = 0) {
  const C = colors(K, o);
  const { L, B, r } = o;
  const H = 8.4;
  const roofRise = 4.4;
  const brickCol = K.lin(0x754538);
  const wMat = dmg ? M.SOOT_WALL : M.BRICK;
  const rMat = dmg === 1 ? M.DMG_ROOF : M.SLATE;
  const wCol = burnt(K, brickCol, dmg);

  if (dmg === 2) {
    burntShellBox(K, L, B, H, wMat, wCol, C.tim, F.WIN | F.TALL | F.GATE, F.WIN | F.GATE, 0.5, 0, 0, r);
    // Broken smoke vent stub at one end
    K.box(-L * 0.3, H * 0.8, 0, 4.0, 1.5, 4.0, M.CHARRED, C.charred, C.tim);
  } else {
    K.walls(L, B, -2, H, wMat, F.WIN | F.TALL | F.GATE, F.WIN | F.TALL | F.GATE, wCol, C.tim, 0.5, 0, 0);
    gableRoof(K, L, B, H, roofRise, 0.45, rMat, C.slate, wMat, wCol, C.tim, 0, 0, 0);
    // Raised longitudinal clerestory / smoke monitor along the ridge
    const monL = L * 0.84, monB = 5.4, monY = H + roofRise - 0.5, monH = 2.2;
    K.walls(monL, monB, monY, monY + monH, M.SHEET, F.WIN, 0, C.slateDark, C.tim, monY, 0, 0);
    gableRoof(K, monL, monB, monY + monH, 1.3, 0.25, rMat, C.slateDark, M.SHEET, C.slateDark, C.tim, 0, 0, 0);
    // 5 tall locomotive bay door frames on +z front (recessed dark timber doors)
    for (let i = 0; i < 5; i++) {
      const dx = -L * 0.36 + (i / 4) * L * 0.72;
      K.box(dx, 0, B / 2 - 0.05, 4.2, 5.6, 0.28, M.PLANKS, C.darkWood, C.tim);
    }
  }

  if (dmg === 1) {
    rubbleMound(K, L * 0.16, B / 2 - 2.6, 4.2, 2.4, 2.0, C.rubble, C.tim);
  }
}

function engineShedExtras(K, o) {
  const C = colors(K, o);
  const { L, B } = o;
  const H = 8.4;
  const monTop = H + 4.4 - 0.5 + 2.2 + 1.3;
  // 8 tall round/square smoke exhaust stacks (Rauchabzuege) rising from the monitor roof
  for (let i = 0; i < 8; i++) {
    const sx = -L * 0.36 + (i / 7) * L * 0.72;
    K.box(sx, monTop - 0.4, 0, 0.9, 2.8, 0.9, M.TRIM, C.iron, C.tim);
  }
  // Brick pilasters along the back (-z) and ends
  for (let i = 0; i < 6; i++) {
    const px = -L * 0.42 + (i / 5) * L * 0.84;
    K.box(px, -2, -B / 2 - 0.15, 0.75, H + 2.0, 0.45, M.BRICK, K.lin(0x633a30), C.tim);
  }
  // Small side workshop annex inside footprint? No, footprint is full L x B, so add rain gutters & exhaust cowls
  K.box(0, H - 0.2, B / 2 + 0.18, L, 0.25, 0.25, M.TRIM, C.iron, C.tim);
  K.box(0, H - 0.2, -B / 2 - 0.18, L, 0.25, 0.25, M.TRIM, C.iron, C.tim);
}

// 9. Turntable (24 x 24 m): circular pit, steel plate-girder bridge and low operator cabin,
//    walls no higher than 1 m.
function turntableShell(K, o, dmg = 0) {
  const C = colors(K, o);
  const { L, B } = o;
  const R = Math.min(L, B) * 0.48; // 11.52 m radius (inside 24 x 24)
  const rimH = 0.42;
  const n = 16;
  const step = Math.PI * 2 / n;

  // Low circular concrete pit rim wall (height 0.42 m <= 1 m) + dark recessed pit floor at y = 0.2
  polyPrism(K, 0, 0, -0.5, rimH, R, R, n, dmg ? M.SOOT_WALL : M.STONE_CIVIC, C.sandDark, C.tim, 0, 0, false);
  // Dark pit floor disc (14 tris fan)
  const floorCol = K.lin(0x282725);
  for (let i = 1; i < n - 1; i++) {
    const a0 = 0, a1 = i * step, a2 = (i + 1) * step;
    K.tri(
      [Math.cos(a0) * R, 0.2, Math.sin(a0) * R],
      [Math.cos(a2) * R, 0.2, Math.sin(a2) * R],
      [Math.cos(a1) * R, 0.2, Math.sin(a1) * R],
      [0, 0], [R, 0], [0, R], floorCol, [M.CHARRED, R * 2, 0, 0], C.tim
    );
  }

  // Steel plate-girder turntable bridge spanning across x (height <= 0.96 m)
  const brL = R * 1.94;
  const brCol = burnt(K, C.iron, dmg);
  const brMat = dmg ? M.SOOT_WALL : M.TRIM;
  if (dmg === 2) {
    // Broken / collapsed bridge halves in pit
    K.box(-brL * 0.24, 0.08, 0.2, brL * 0.44, 0.55, 2.4, brMat, brCol, C.tim);
    K.box(brL * 0.24, 0.08, -0.3, brL * 0.42, 0.48, 2.4, brMat, brCol, C.tim);
    rubbleMound(K, 0, 0, 3.2, 3.2, 0.92, C.rubble, C.tim);
  } else {
    // Deck + two side plate girders (max y = 0.95 m <= 1.0 m)
    K.box(0, 0.14, 0, brL, 0.28, 2.4, brMat, C.slateDark, C.tim);
    K.box(0, 0.22, 1.32, brL, 0.72, 0.26, brMat, brCol, C.tim);
    K.box(0, 0.22, -1.32, brL, 0.72, 0.26, brMat, brCol, C.tim);
    // Low operator control cabin / housing on one end of bridge (top y = 0.98 m <= 1.0 m)
    K.box(brL * 0.36, 0.22, 2.15, 2.1, 0.76, 1.4, dmg ? M.SOOT_WALL : M.SHEET, C.slate, C.tim);
    if (dmg === 1) {
      rubbleMound(K, -brL * 0.15, 1.8, 2.2, 1.8, 0.85, C.rubble, C.tim);
    }
  }
}

function turntableExtras(K, o) {
  const C = colors(K, o);
  const { L, B } = o;
  const R = Math.min(L, B) * 0.48;
  const brL = R * 1.94;
  // Two steel rails along the turntable bridge deck
  K.box(0, 0.42, 0.72, brL, 0.14, 0.12, M.TRIM, C.sandDark, C.tim);
  K.box(0, 0.42, -0.72, brL, 0.14, 0.12, M.TRIM, C.sandDark, C.tim);
  // Central pivot bearing pedestal + walkway planks + safety handrail posts (<= 0.98 m)
  K.box(0, 0.06, 0, 1.8, 0.32, 1.8, M.TRIM, C.iron, C.tim);
  K.box(0, 0.36, 1.65, brL * 0.85, 0.08, 0.55, M.PLANKS, C.darkWood, C.tim);
  for (let i = 0; i < 6; i++) {
    const px = -brL * 0.4 + (i / 5) * brL * 0.8;
    K.box(px, 0.36, 1.9, 0.1, 0.6, 0.1, M.TRIM, C.iron, C.tim);
  }
}

// ---------------- Part 3: Mills and Industry ----------------

// 10. Spinnerei Neuhof (113 x 22 m): 1896/1905 spinning mill. Four storeys of bare brick,
//     ~44 window bays along the long wall, flat roof, 4 corner towers, pilaster strips.
//     UNSURE: exact cornice and corner tower heights (modeled 16.5 m body, 20.5 m corner towers).
function spinnereiShell(K, o, dmg = 0) {
  const C = colors(K, o);
  const { L, B, r } = o;
  const H = 16.5;
  const brickCol = K.lin(0x7c4636);
  const brickDark = K.lin(0x5e3429);
  const wMat = dmg ? M.SOOT_WALL : M.BRICK;
  const wCol = burnt(K, brickCol, dmg);

  // Main 4-storey brick mill hall (M.BRICK with F.WIN gives ~2.6 m spacing -> ~43-44 bays on 113 m)
  if (dmg === 2) {
    burntShellBox(K, L - 1.2, B - 1.2, H, wMat, wCol, C.tim, F.WIN, F.WIN, 0.5, 0, 0, r);
  } else {
    K.walls(L - 1.2, B - 1.2, -2, H, wMat, F.WIN, F.WIN, wCol, C.tim, 0.5, 0, 0);
    // Flat gravel/tar roof with low parapet
    const rw = L - 1.2, rb = B - 1.2;
    K.quad([-rw / 2, H, rb / 2], [rw / 2, H, rb / 2], [rw / 2, H, -rb / 2], [-rw / 2, H, -rb / 2],
      [0, 0], [rw, 0], [rw, rb], [0, rb], C.slateDark, [dmg === 1 ? M.DMG_ROOF : M.SHEET, rw, 0, 0], C.tim);
  }

  // Four projecting corner stair/water towers (within L x B)
  const tw = 5.6, td = 5.4;
  const twH = dmg === 2 ? H + 2.6 : H + 4.0;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const tx = sx * (L / 2 - tw / 2);
      const tz = sz * (B / 2 - td / 2);
      K.walls(tw, td, -2, twH, wMat, F.WIN, F.WIN, burnt(K, brickDark, dmg), C.tim, 0.5, tx, tz);
      if (dmg < 2) {
        K.quad([tx - tw / 2, twH, tz + td / 2], [tx + tw / 2, twH, tz + td / 2],
          [tx + tw / 2, twH, tz - td / 2], [tx - tw / 2, twH, tz - td / 2],
          [0, 0], [tw, 0], [tw, td], [0, td], C.slateDark, [dmg === 1 ? M.DMG_ROOF : M.SHEET, tw, 0, 0], C.tim);
      }
    }
  }

  // Central rooftop stair/lift bulkhead
  if (dmg < 2) {
    K.box(0, H, 0, 12.0, 2.4, 8.0, wMat, wCol, C.tim);
  }
  if (dmg === 1) {
    rubbleMound(K, L * 0.14, B / 2 - 2.6, 4.5, 2.2, 2.2, C.rubble, C.tim);
  }
}

function spinnereiExtras(K, o) {
  const C = colors(K, o);
  const { L, B } = o;
  const H = 16.5;
  const pilCol = K.lin(0x683a2d);
  // Brick pilaster strips (Lisenen) dividing the 44 window bays into groups of ~4 bays (11 per side = 22 boxes = 220 tris)
  const nPil = 11;
  for (let i = 0; i < nPil; i++) {
    const px = -L * 0.42 + (i / (nPil - 1)) * L * 0.84;
    for (const s of [-1, 1]) {
      K.box(px, -2, s * (B / 2 - 0.55), 0.72, H + 2.5, 0.42, M.BRICK, pilCol, C.tim);
    }
  }
  // Roof parapet coping strips & corner tower caps
  K.box(0, H, B / 2 - 0.75, L - 1.4, 0.75, 0.45, M.TRIM, C.sandDark, C.tim);
  K.box(0, H, -B / 2 + 0.75, L - 1.4, 0.75, 0.45, M.TRIM, C.sandDark, C.tim);
  // Roof skylights (3 low monitors)
  for (const sx of [-L * 0.28, 0, L * 0.28]) {
    K.box(sx, H, 0, 14.0, 1.1, 4.2, M.SHEET, C.slate, C.tim);
  }
}

// 11. Gas tower (14 x 14 m): six-storey tank tower of the old Hof gasworks, expressionist brick (1930).
//     UNSURE: exact height of the 1930 gasworks tower (modeled 24 m across 6 storeys).
function gasTowerShell(K, o, dmg = 0) {
  const C = colors(K, o);
  const { L, B, r } = o;
  const baseW = Math.min(L, B) * 0.86;
  const midW = baseW * 0.88;
  const topW = baseW * 0.94; // cantilevered/corbelled expressionist tank crown
  const clinker = K.lin(0x69392e);
  const clinkerDark = K.lin(0x522d25);
  const wMat = dmg ? M.SOOT_WALL : M.BRICK;
  const wCol = burnt(K, clinker, dmg);

  const h1 = 6.0, h2 = 17.5, h3 = 23.5;
  if (dmg === 2) {
    burntShellBox(K, baseW, baseW, h1, wMat, wCol, C.tim, F.WIN, F.WIN, 0.5, 0, 0, r);
    K.walls(midW, midW, h1 - 0.2, h2 + 2.0, wMat, F.WIN | F.GABLE, F.WIN | F.GABLE, wCol, C.tim, h1, 0, 0);
  } else {
    // 2-storey base plinth
    K.walls(baseW, baseW, -2, h1, wMat, F.WIN | F.GATE, F.WIN, wCol, C.tim, 0.5, 0, 0);
    // 3-storey expressionist shaft
    K.walls(midW, midW, h1, h2, wMat, F.WIN, F.WIN, wCol, C.tim, h1, 0, 0);
    // Corbelled upper tank storey (6th storey) + low hipped roof
    K.walls(topW, topW, h2, h3, wMat, F.WIN, F.WIN, burnt(K, clinkerDark, dmg), C.tim, h2, 0, 0);
    hipRoof(K, topW, topW, h3, 2.2, 0.25, dmg === 1 ? M.DMG_ROOF : M.SLATE, C.slateDark, C.tim, 0, 0, 0.42);
  }
  if (dmg === 1) {
    rubbleMound(K, baseW * 0.22, baseW * 0.35, 2.4, 2.0, 1.5, C.rubble, C.tim);
  }
}

function gasTowerExtras(K, o) {
  const C = colors(K, o);
  const { L, B } = o;
  const baseW = Math.min(L, B) * 0.86;
  const midW = baseW * 0.88;
  const ribCol = K.lin(0x4e2a22);
  // Expressionist vertical brick ribs (3 per face = 12 ribs)
  for (const off of [-midW * 0.3, 0, midW * 0.3]) {
    for (const s of [-1, 1]) {
      K.box(off, 5.8, s * (midW / 2 + 0.15), 0.55, 11.9, 0.42, M.BRICK, ribCol, C.tim);
      K.box(s * (midW / 2 + 0.15), 5.8, off, 0.42, 11.9, 0.55, M.BRICK, ribCol, C.tim);
    }
  }
  // Stepped brick belt ledges at h1 (6 m) and h2 (17.5 m) + rooftop vent lantern
  K.box(0, 5.8, 0, baseW + 0.3, 0.55, baseW + 0.3, M.TRIM, C.sandDark, C.tim);
  K.box(0, 17.3, 0, baseW * 0.96, 0.55, baseW * 0.96, M.TRIM, C.sandDark, C.tim);
  K.box(0, 25.4, 0, 2.4, 1.6, 2.4, M.SHEET, C.iron, C.tim);
}

// 12. Boiler house (26 x 16 m): mill boiler house with a tall round brick chimney (35 to 45 m, modeled 40 m).
function boilerHouseShell(K, o, dmg = 0) {
  const C = colors(K, o);
  const { L, B, r } = o;
  const hallL = L * 0.68;
  const hallB = B * 0.84;
  const hallOx = -L / 2 + hallL / 2 + 0.4;
  const hallH = 8.2;
  const brickCol = K.lin(0x764335);
  const wMat = dmg ? M.SOOT_WALL : M.BRICK;
  const rMat = dmg === 1 ? M.DMG_ROOF : M.SLATE;
  const wCol = burnt(K, brickCol, dmg);

  // Brick boiler house
  if (dmg === 2) {
    burntShellBox(K, hallL, hallB, hallH, wMat, wCol, C.tim, F.WIN | F.TALL, F.WIN | F.GATE, 0.5, hallOx, 0, r);
  } else {
    K.walls(hallL, hallB, -2, hallH, wMat, F.WIN | F.TALL, F.WIN | F.GATE, wCol, C.tim, 0.5, hallOx, 0);
    gableRoof(K, hallL, hallB, hallH, 3.4, 0.38, rMat, C.slate, wMat, wCol, C.tim, 0, hallOx, 0);
  }

  // Tall round (10-sided) tapered brick chimney on square brick pedestal at +x end (40 m tall)
  const cx = L / 2 - 3.6;
  const pedW = 5.4;
  const pedH = 6.5;
  const chimH = dmg === 2 ? 33.5 : 40.0; // still tall & recognisable even when burnt out
  K.walls(pedW, pedW, -2, pedH, wMat, 0, 0, wCol, C.tim, 0, cx, 0);
  polyPrism(K, cx, 0, pedH, chimH, 2.05, 1.05, 10, wMat, wCol, C.tim, 0, pedH, true);
  // Chimney brick flue duct connecting boiler house to pedestal
  K.box(hallOx + hallL / 2 + 1.1, 1.5, 0, 2.8, 3.2, 3.0, wMat, wCol, C.tim);

  if (dmg === 1) {
    rubbleMound(K, hallOx, hallB * 0.42, 3.0, 1.8, 1.6, C.rubble, C.tim);
  }
}

function boilerHouseExtras(K, o) {
  const C = colors(K, o);
  const { L, B } = o;
  const hallL = L * 0.68;
  const hallOx = -L / 2 + hallL / 2 + 0.4;
  const cx = L / 2 - 3.6;
  // Chimney crown ring + steel tension bands along stack
  polyPrism(K, cx, 0, 38.8, 40.2, 1.12, 1.28, 10, M.TRIM, C.sandDark, C.tim, 0, 38.8, true);
  for (const hy of [14, 22, 30]) {
    const rad = 2.05 - ((hy - 6.5) / (40 - 6.5)) * 1.0 + 0.08;
    polyPrism(K, cx, 0, hy, hy + 0.35, rad, rad, 10, M.TRIM, C.iron, C.tim);
  }
  // Boiler house roof vent monitor & coal bunker box
  K.box(hallOx, 11.2, 0, hallL * 0.55, 1.4, 2.8, M.SHEET, C.slateDark, C.tim);
  K.box(hallOx - hallL * 0.25, 0, B * 0.42 - 0.8, 5.0, 2.2, 1.5, M.STONE_CIVIC, C.sandDark, C.tim);
}

// 13. Brewery (37 x 21 m): brick and plaster Franconian brewery with tall malt kiln (Malzdarre) and cowl.
//     UNSURE: generic Hof brewery massing (inspired by historic Hof breweries: brewhouse + malt kiln & cowl).
function breweryShell(K, o, dmg = 0) {
  const C = colors(K, o);
  const { L, B, r } = o;
  const mainL = L * 0.68;
  const mainB = B * 0.82;
  const mainOx = -L / 2 + mainL / 2;
  const mainH = 11.2;
  const kilnL = L - mainL;
  const kilnB = B * 0.72;
  const kilnOx = L / 2 - kilnL / 2;
  const kilnH = 14.5;
  const brickCol = K.lin(0x784638);
  const wMatP = dmg ? M.DMG_PLASTER : M.PLASTER;
  const wMatB = dmg ? M.SOOT_WALL : M.BRICK;
  const rMat = dmg === 1 ? M.DMG_ROOF : M.SLATE;

  // Main 3-storey plastered brewhouse (Sudhaus)
  if (dmg === 2) {
    burntShellBox(K, mainL, mainB, mainH, wMatP, burnt(K, C.ochreWall, dmg), C.tim, F.WIN | F.TRIM | F.TALL, F.WIN | F.GATE, 0.6, mainOx, 0, r);
  } else {
    K.walls(mainL, mainB, -2, mainH, wMatP, F.WIN | F.TRIM | F.TALL, F.WIN | F.GATE, burnt(K, C.ochreWall, dmg), C.tim, 0.6, mainOx, 0);
    gableRoof(K, mainL, mainB, mainH, 5.2, 0.42, rMat, C.slate, wMatP, burnt(K, C.ochreWall, dmg), C.tim, 0, mainOx, 0);
  }

  // Tall bare-brick malt kiln tower (Malzdarre) at +x end with pyramidal hood & cowl
  const kTop = dmg === 2 ? kilnH * 0.9 : kilnH;
  K.walls(kilnL, kilnB, -2, kTop, wMatB, F.WIN, F.WIN, burnt(K, brickCol, dmg), C.tim, 0.6, kilnOx, 0);
  if (dmg < 2) {
    // Pyramidal kiln roof + louvered shaft + sheet-metal kiln cowl (Darrehaube)
    hipRoof(K, kilnL, kilnB, kilnH, 4.6, 0.3, rMat, C.slateDark, C.tim, kilnOx, 0, 0.46);
    const cowlY = kilnH + 4.3;
    polyPrism(K, kilnOx, 0, cowlY, cowlY + 2.2, 1.4, 1.3, 6, M.SHEET, C.iron, C.tim);
    polyCone(K, kilnOx, 0, cowlY + 2.2, cowlY + 4.8, 1.55, 6, M.SHEET, C.slateDark, C.tim);
  }

  if (dmg === 1) {
    rubbleMound(K, mainOx, mainB * 0.42, 3.4, 1.8, 1.7, C.rubble, C.tim);
  }
}

function breweryExtras(K, o) {
  const C = colors(K, o);
  const { L, B } = o;
  const mainL = L * 0.68;
  const mainB = B * 0.82;
  const mainOx = -L / 2 + mainL / 2;
  const mainH = 11.2;
  const kilnOx = L / 2 - (L - mainL) / 2;
  // Loading dock awning & wooden beer barrels/crates along +z front
  const dockB = Math.min(2.6, (B - mainB) * 0.48);
  if (dockB > 0.8) {
    K.box(mainOx, 0, mainB / 2 + dockB / 2, mainL * 0.72, 1.1, dockB, M.STONE_CIVIC, C.sandDark, C.tim);
    K.quad([mainOx - mainL * 0.36, 3.8, mainB / 2 + dockB], [mainOx + mainL * 0.36, 3.8, mainB / 2 + dockB],
      [mainOx + mainL * 0.36, 4.4, mainB / 2], [mainOx - mainL * 0.36, 4.4, mainB / 2],
      [0, 0], [mainL * 0.72, 0], [mainL * 0.72, dockB], [0, dockB], C.slateDark, [M.SHEET, mainL * 0.72, 0, 0], C.tim);
  }
  // Roof dormers + brewmaster chimney + kiln cowl weathervane
  for (const dx of [mainOx - mainL * 0.25, mainOx + mainL * 0.22]) {
    K.box(dx, mainH + 0.6, mainB * 0.34, 1.6, 1.8, 1.5, M.PLASTER, C.ochreWall, C.tim);
    gableRoof(K, 1.8, 1.7, mainH + 2.4, 1.0, 0.1, M.SLATE, C.slate, M.PLASTER, C.ochreWall, C.tim, 0, dx, mainB * 0.34);
  }
  K.box(mainOx - mainL * 0.32, mainH + 3.5, -1.5, 1.2, 4.5, 1.2, M.BRICK, K.lin(0x784638), C.tim);
  K.box(kilnOx, 23.6, 0, 0.16, 1.8, 0.16, M.TRIM, C.iron, C.tim);
}

// ---------------- Part 4: City Streets ----------------

const ROW_WALLS = [0xc9c0ad, 0xc3b297, 0xbab4a4, 0xc5b29e, 0xb6b8ac, 0xc2b9a7, 0xbca993, 0xb4afa2];
const ROW_ROOFS = [0x393e45, 0x42474e, 0x764232, 0x693b2e, 0x34383f];

function cityrowPlan(o) {
  const { L, B, r } = o;
  // One house per 9 to 13 m; cap at 6 houses for 70 m so shell stays <= 84 <= 100 tris (14 tris/house <= 16)
  const n = clamp(Math.round(L / 11.5), 2, Math.max(2, Math.floor(L / 9.2)));
  const widths = [];
  let sum = 0;
  for (let i = 0; i < n; i++) {
    const w = 0.86 + 0.28 * r(10 + i);
    widths.push(w);
    sum += w;
  }
  const houses = [];
  let cx = -L / 2;
  for (let i = 0; i < n; i++) {
    const w = (widths[i] / sum) * L;
    const ox = cx + w / 2;
    cx += w;
    const storeys = r(30 + i) < 0.52 ? 3 : 4;
    const h = storeys === 3 ? 9.0 + r(50 + i) * 1.1 : 11.6 + r(50 + i) * 1.2;
    const rise = 3.2 + r(70 + i) * 1.4;
    const wallHex = ROW_WALLS[Math.floor(r(90 + i) * ROW_WALLS.length) % ROW_WALLS.length];
    const roofIdx = Math.floor(r(110 + i) * ROW_ROOFS.length) % ROW_ROOFS.length;
    const useTile = roofIdx === 2 || roofIdx === 3;
    const b = B * (0.92 + 0.08 * r(130 + i));
    houses.push({ ox, w, b, h, rise, wallHex, roofHex: ROW_ROOFS[roofIdx], useTile, i });
  }
  return houses;
}

// 14. City row (20 x 11 up to 70 x 13 m): closed row of 3- and 4-storey town houses,
//     <= 16 tris per house in shell (14 tris/house, <= 100 for 70 m).
function cityrowShell(K, o, dmg = 0) {
  const C = colors(K, o);
  const { r } = o;
  const houses = cityrowPlan(o);
  for (const h of houses) {
    const isHit = dmg === 1 && (h.i === Math.floor(houses.length / 2) || r(150 + h.i) < 0.35);
    const wCol = burnt(K, K.lin(h.wallHex), dmg === 2 ? 2 : isHit ? 1 : 0);
    const wMat = dmg === 2 || isHit ? M.DMG_PLASTER : M.PLASTER;
    const rMat = isHit ? M.DMG_ROOF : (h.useTile ? M.TILE : M.SLATE);
    const rCol = K.lin(h.roofHex);
    const flags = F.WIN | F.SHOP | F.TRIM | C.eastFlag;
    if (dmg === 2) {
      burntShellBox(K, h.w, h.b, h.h, M.DMG_PLASTER, wCol, C.tim, flags, F.WIN, 0.4, h.ox, 0, r);
    } else {
      K.walls(h.w, h.b, -2, h.h, wMat, flags, F.WIN, wCol, C.tim, 0.4, h.ox, 0);
      gableRoof(K, h.w, h.b, h.h, h.rise, 0.3, rMat, rCol, wMat, wCol, C.tim, 0, h.ox, 0);
    }
  }
  if (dmg === 1) {
    rubbleMound(K, 0, o.B * 0.28, 3.6, 1.8, 1.6, C.rubble, C.tim);
  }
}

function cityrowExtras(K, o) {
  const C = colors(K, o);
  const houses = cityrowPlan(o);
  for (const h of houses) {
    const wCol = K.lin(h.wallHex);
    const rCol = K.lin(h.roofHex);
    const rMat = h.useTile ? M.TILE : M.SLATE;
    // 2 dormers on the street (+z) roof slope
    const dOff = h.w * 0.24;
    for (const dx of [h.ox - dOff, h.ox + dOff]) {
      K.box(dx, h.h + 0.4, h.b * 0.32, 1.4, 1.6, 1.4, M.PLASTER, wCol, C.tim);
      gableRoof(K, 1.55, 1.55, h.h + 2.0, 0.85, 0.1, rMat, rCol, M.PLASTER, wCol, C.tim, 0, dx, h.b * 0.32);
    }
    // Chimney stack near ridge
    K.box(h.ox + h.w * 0.18, h.h + h.rise * 0.55, -h.b * 0.12, 0.75, h.rise * 0.55 + 1.1, 0.75, M.BRICK, C.sandDark, C.tim);
    // Ground-floor shop awning on +z
    K.box(h.ox, 2.55, h.b / 2 + 0.22, h.w * 0.78, 0.22, 0.48, M.TRIM, C.tim, C.tim);
  }
}

// 15. Corner house (16 x 16 m): 4-storey Wilhelminian/Gründerzeit corner building with a cut-off
//     or turreted corner at (+x, +z). Shell <= 70, extras <= 350.
function cornerhouseShell(K, o, dmg = 0) {
  const C = colors(K, o);
  const { L, B, r } = o;
  const H = 12.6;
  const rise = 4.2;
  const wallHex = ROW_WALLS[Math.floor(r(1) * ROW_WALLS.length) % ROW_WALLS.length];
  const wCol = burnt(K, K.lin(wallHex), dmg);
  const wMat = dmg ? M.DMG_PLASTER : M.PLASTER;
  const rMat = dmg === 1 ? M.DMG_ROOF : M.SLATE;
  const turreted = r(2) < 0.6;
  const mainL = L - 1.2, mainB = B - 1.2;

  if (dmg === 2) {
    burntShellBox(K, mainL, mainB, H, M.DMG_PLASTER, wCol, C.tim, F.WIN | F.SHOP | F.TRIM, F.WIN | F.SHOP | F.TRIM, 0.5, 0, 0, r);
  } else {
    K.walls(mainL, mainB, -2, H, wMat, F.WIN | F.SHOP | F.TRIM, F.WIN | F.SHOP | F.TRIM, wCol, C.tim, 0.5, 0, 0);
    hipRoof(K, mainL, mainB, H, rise, 0.4, rMat, C.slate, C.tim, 0, 0, 0.32);
  }

  // Corner turret / oriel (Eckerker) at (+x, +z) corner, staying strictly within L x B
  const tx = mainL / 2 - 1.35;
  const tz = mainB / 2 - 1.35;
  const tRad = 1.85;
  const tTop = dmg === 2 ? H + 0.4 : (turreted ? H + 2.2 : H + 0.6);
  polyPrism(K, tx, tz, turreted ? 3.2 : -2, tTop, tRad, tRad, 6, wMat, wCol, C.tim, F.WIN, 3.2, dmg === 2);
  if (dmg < 2) {
    polyCone(K, tx, tz, tTop, tTop + (turreted ? 5.2 : 2.6), tRad + 0.15, 6, rMat, C.slateDark, C.tim);
  }
  if (dmg === 1) {
    rubbleMound(K, -L * 0.15, mainB * 0.35, 2.8, 1.8, 1.5, C.rubble, C.tim);
  }
}

function cornerhouseExtras(K, o) {
  const C = colors(K, o);
  const { L, B, r } = o;
  const H = 12.6;
  const mainL = L - 1.2, mainB = B - 1.2;
  const wallHex = ROW_WALLS[Math.floor(r(1) * ROW_WALLS.length) % ROW_WALLS.length];
  const wCol = K.lin(wallHex);
  // Roof dormers on both street faces (+z and +x)
  for (const dx of [-mainL * 0.22, mainL * 0.08]) {
    K.box(dx, H + 0.5, mainB * 0.34, 1.5, 1.7, 1.4, M.PLASTER, wCol, C.tim);
    gableRoof(K, 1.65, 1.55, H + 2.2, 0.9, 0.1, M.SLATE, C.slate, M.PLASTER, wCol, C.tim, 0, dx, mainB * 0.34);
  }
  for (const dz of [-mainB * 0.22, mainB * 0.08]) {
    K.box(mainL * 0.34, H + 0.5, dz, 1.4, 1.7, 1.5, M.PLASTER, wCol, C.tim);
    gableRoof(K, 1.55, 1.65, H + 2.2, 0.9, 0.1, M.SLATE, C.slate, M.PLASTER, wCol, C.tim, 0, mainL * 0.34, dz);
  }
  // Chimneys + corner turret finial + cornice ledges
  K.box(-mainL * 0.2, H + 2.8, -mainB * 0.2, 0.85, 2.8, 0.85, M.BRICK, C.sandDark, C.tim);
  K.box(mainL / 2 - 1.35, H + (r(2) < 0.6 ? 7.4 : 3.2), mainB / 2 - 1.35, 0.14, 1.8, 0.14, M.TRIM, C.iron, C.tim);
  K.box(0, 3.2, mainB / 2 + 0.1, mainL * 0.75, 0.32, 0.25, M.TRIM, C.sandDark, C.tim);
}

// 16. 1960s flats (50 x 11 m): plain 5-storey West German apartment slab with balconies, flat roof.
//     Shell <= 40, extras <= 400, damage <= 260.
function flats60sShell(K, o, dmg = 0) {
  const C = colors(K, o);
  const { L, B, r } = o;
  const H = 14.5;
  const slabB = B - 2.2; // leave room for +z balconies and -z entrance canopies within L x B
  const oz = -0.25;
  const wallHex = [0xc5c2b8, 0xbab9b0, 0xc9c1b2, 0xb5b7b0][Math.floor(r(1) * 4)];
  const wCol = burnt(K, K.lin(wallHex), dmg);
  const wMat = dmg ? M.DMG_PLASTER : M.PLASTER;

  if (dmg === 2) {
    burntShellBox(K, L, slabB, H, M.DMG_PLASTER, wCol, C.tim, F.WIN | F.STAIR, F.WIN, 0.5, 0, oz, r);
  } else {
    // Main 5-storey box (8 tris walls + 2 tris flat roof = 10 tris)
    K.walls(L, slabB, -2, H, wMat, F.WIN | F.STAIR | F.DOOR, F.WIN, wCol, C.tim, 0.5, 0, oz);
    K.quad([-L / 2, H, oz + slabB / 2], [L / 2, H, oz + slabB / 2], [L / 2, H, oz - slabB / 2], [-L / 2, H, oz - slabB / 2],
      [0, 0], [L, 0], [L, slabB], [0, slabB], C.slateDark, [dmg === 1 ? M.DMG_ROOF : M.SHEET, L, 0, 0], C.tim);
    // Two rooftop lift/stair bulkheads (2 * 10 = 20 tris -> total 30 <= 40!)
    K.box(-L * 0.24, H, oz, 4.2, 2.2, 3.6, wMat, wCol, C.tim);
    K.box(L * 0.24, H, oz, 4.2, 2.2, 3.6, wMat, wCol, C.tim);
  }
  if (dmg === 1) {
    rubbleMound(K, L * 0.12, oz + slabB / 2 + 0.1, 3.5, 1.2, 1.6, C.rubble, C.tim);
  }
}

function flats60sExtras(K, o) {
  const C = colors(K, o);
  const { L, B } = o;
  const slabB = B - 2.2;
  const oz = -0.25;
  const frontZ = oz + slabB / 2;
  const balCol = K.lin(0xaeaba2);
  // 4 upper floors of projecting concrete balconies (4 bays x 4 floors = 16 balcony boxes = 160 tris)
  const nBays = 4;
  for (let i = 0; i < nBays; i++) {
    const bx = -L * 0.36 + (i / (nBays - 1)) * L * 0.72;
    for (let fl = 1; fl <= 4; fl++) {
      const y = 0.5 + fl * 2.8;
      K.box(bx, y, frontZ + 0.6, 5.2, 1.05, 1.2, M.PLASTER, balCol, C.tim);
    }
  }
  // 2 entrance canopies on -z side + rooftop parapet coping
  for (const ex of [-L * 0.24, L * 0.24]) {
    K.box(ex, 2.45, oz - slabB / 2 - 0.35, 3.2, 0.25, 0.75, M.TRIM, C.sandDark, C.tim);
  }
  K.box(0, 14.5, frontZ - 0.15, L, 0.45, 0.3, M.TRIM, C.sandDark, C.tim);
  K.box(0, 14.5, oz - slabB / 2 + 0.15, L, 0.45, 0.3, M.TRIM, C.sandDark, C.tim);
}

// 17. 1970s department store (45 x 35 m): concrete Kaufhaus of the 1970s, glazed ground floor,
//     overhanging windowless precast concrete upper storeys, flat roof. Shell <= 50, extras <= 300.
function store70sShell(K, o, dmg = 0) {
  const C = colors(K, o);
  const { L, B, r } = o;
  const gfH = 4.2;
  const topH = 13.8;
  const concCol = burnt(K, K.lin(0xb2afa6), dmg);
  const darkCol = burnt(K, K.lin(0x7c7a74), dmg);

  if (dmg === 2) {
    burntShellBox(K, L - 1.6, B - 1.6, topH, M.DMG_PLASTER, concCol, C.tim, F.SHOP, F.SHOP, 0.2, 0, 0, r);
  } else {
    // Slightly recessed glazed ground floor with shop windows (8 tris)
    K.walls(L - 2.6, B - 2.6, -2, gfH, dmg ? M.DMG_PLASTER : M.PLASTER, F.SHOP, F.SHOP, darkCol, C.tim, 0.2, 0, 0);
    // Overhanging windowless concrete upper block (8 tris walls + 2 tris flat roof = 10 tris)
    K.walls(L, B, gfH, topH, dmg ? M.SOOT_WALL : M.STONE_CIVIC, 0, 0, concCol, C.tim, gfH, 0, 0);
    K.quad([-L / 2, topH, B / 2], [L / 2, topH, B / 2], [L / 2, topH, -B / 2], [-L / 2, topH, -B / 2],
      [0, 0], [L, 0], [L, B], [0, B], C.slateDark, [dmg === 1 ? M.DMG_ROOF : M.SHEET, L, 0, 0], C.tim);
    // Rooftop HVAC / escalator mechanical penthouse (10 tris)
    K.box(-L * 0.12, topH, -B * 0.1, 14.0, 3.2, 10.0, M.SHEET, C.slate, C.tim);
  }
  if (dmg === 1) {
    rubbleMound(K, L * 0.18, B / 2 - 2.2, 4.2, 2.0, 2.0, C.rubble, C.tim);
  }
}

function store70sExtras(K, o) {
  const C = colors(K, o);
  const { L, B } = o;
  const gfH = 4.2, topH = 13.8;
  const finCol = K.lin(0x9a978e);
  // Precast vertical concrete facade fins along +z and -z (8 per side = 160 tris)
  for (let i = 0; i < 8; i++) {
    const fx = -L * 0.42 + (i / 7) * L * 0.84;
    for (const s of [-1, 1]) {
      K.box(fx, gfH, s * (B / 2 - 0.15), 0.75, topH - gfH, 0.55, M.TRIM, finCol, C.tim);
    }
  }
  // Ground-floor arcade columns at corners + rooftop HVAC units
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      K.box(sx * (L / 2 - 0.6), -0.5, sz * (B / 2 - 0.6), 0.7, gfH + 0.5, 0.7, M.TRIM, C.sandDark, C.tim);
    }
  }
  K.box(L * 0.2, topH, B * 0.15, 5.5, 1.8, 3.8, M.SHEET, C.iron, C.tim);
  K.box(L * 0.2, topH, -B * 0.18, 4.0, 1.5, 3.2, M.SHEET, C.iron, C.tim);
}

// ---------------- Part 5: Bridges ----------------

// Shared masonry arch bridge / viaduct builder along x, road/track surface at y = H, both ends flush at ±L/2.
// style: 'segmental' (flat segmental arch), 'pointed' (Gothic pointed arch), 'round' (semi-circular/stone bridge).
function archBridgeShell(K, o, nArches, style, stoneColHex, dmg = 0) {
  const C = colors(K, o);
  const { L, B } = o;
  const H = clamp(o.H || (nArches === 3 ? 6.0 : 14.0), 4, 20);
  const stoneCol = burnt(K, K.lin(stoneColHex), dmg);
  const deckCol = K.lin(nArches === 3 ? 0x585651 : 0x45423d);
  const wMat = dmg ? M.SOOT_WALL : M.STONE_CIVIC;
  const pierW = clamp(L / (nArches * 5.2), 1.4, 3.2);
  const endW = pierW * 1.15;
  const span = (L - endW * 2 - pierW * (nArches - 1)) / nArches;
  const hz = B / 2;

  // Which arches are dropped in damage (1 arch at dmg=1, 2 arches at dmg=2)
  const dropA = Math.floor(nArches / 2);
  const dropB = Math.max(0, dropA - 1);
  const isDropped = (i) => (dmg >= 1 && i === dropA) || (dmg >= 2 && i === dropB);

  // Compute pier x-intervals (pier 0 is flush at -L/2, pier nArches is flush at +L/2)
  const piers = [];
  let cx = -L / 2;
  for (let i = 0; i <= nArches; i++) {
    const pw = (i === 0 || i === nArches) ? endW : pierW;
    piers.push({ x0: cx, x1: cx + pw, pw });
    cx += pw + span;
  }

  // Draw piers (and abutments) from y = -2 to y = H
  for (let i = 0; i <= nArches; i++) {
    const p = piers[i];
    const px = (p.x0 + p.x1) * 0.5;
    // If both adjacent arches are dropped (dmg=2 middle pier), shatter top of pier
    const bothDropped = dmg === 2 && i > 0 && i < nArches && isDropped(i - 1) && isDropped(i);
    const pH = bothDropped ? H * 0.52 : H;
    K.walls(p.pw, B, -2, pH, wMat, 0, 0, stoneCol, C.tim, 0, px, 0);
    if (!bothDropped) {
      K.quad([p.x0, H, hz], [p.x1, H, hz], [p.x1, H, -hz], [p.x0, H, -hz],
        [0, 0], [p.pw, 0], [p.pw, B], [0, B], deckCol, [M.TRIM, p.pw, 0, 0], C.tim);
    }
    // Stone cutwaters (starlings) on interior piers of stonebridge
    if (nArches === 3 && i > 0 && i < nArches) {
      const cwH = Math.min(H * 0.62, 3.8);
      for (const s of [-1, 1]) {
        const zBase = s * hz;
        const zTip = s * (hz + 0.48);
        K.tri([p.x0, -2, zBase], [p.x1, -2, zBase], [px, -2, zTip], [0, 0], [p.pw, 0], [p.pw * 0.5, 0.5], stoneCol, [wMat, p.pw, 0, 0], C.tim);
        K.quad([p.x0, -2, zBase], [px, -2, zTip], [px, cwH, zTip], [p.x0, cwH, zBase],
          [0, 0], [1, 0], [1, cwH], [0, cwH], stoneCol, [wMat, 1, 0, 0], C.tim);
        K.quad([px, -2, zTip], [p.x1, -2, zBase], [p.x1, cwH, zBase], [px, cwH, zTip],
          [0, 0], [1, 0], [1, cwH], [0, cwH], stoneCol, [wMat, 1, 0, 0], C.tim);
      }
    }
  }

  // Arch curve height function for u in [0, 1]
  const deckThick = Math.min(1.15, H * 0.16);
  const archRise = style === 'segmental'
    ? Math.min(span * 0.24, H * 0.42)
    : style === 'pointed'
      ? Math.min(span * 0.46, H * 0.62)
      : Math.min(span * 0.34, H * 0.52);
  const springY = Math.max(0.6, H - deckThick - archRise);
  const archY = (u) => {
    const t = Math.abs(u - 0.5) * 2; // 0 at crown, 1 at springing
    if (style === 'pointed') return springY + archRise * (1 - Math.pow(t, 1.35));
    if (style === 'segmental') return springY + archRise * (1 - t * t);
    return springY + archRise * Math.sqrt(Math.max(0, 1 - t * t));
  };

  const segs = 4;
  for (let i = 0; i < nArches; i++) {
    const ax0 = piers[i].x1;
    const ax1 = piers[i + 1].x0;
    const amid = (ax0 + ax1) * 0.5;
    if (isDropped(i)) {
      rubbleMound(K, amid, 0, span * 0.38, hz * 0.88, Math.min(2.4, H * 0.28), C.rubble, C.tim);
      continue;
    }
    // Road / track deck surface at y = H
    K.quad([ax0, H, hz], [ax1, H, hz], [ax1, H, -hz], [ax0, H, -hz],
      [0, 0], [span, 0], [span, B], [0, B], deckCol, [M.TRIM, span, 0, 0], C.tim);

    // 4-segment arch spandrels (+z, -z) and soffit underside
    for (let s = 0; s < segs; s++) {
      const u0 = s / segs, u1 = (s + 1) / segs;
      const x0 = ax0 + u0 * span, x1 = ax0 + u1 * span;
      const y0 = archY(u0), y1 = archY(u1);
      const segW = x1 - x0;
      // +z spandrel
      K.quad([x0, y0, hz], [x1, y1, hz], [x1, H, hz], [x0, H, hz],
        [0, y0], [segW, y1], [segW, H], [0, H], stoneCol, [wMat, segW, 0, 0], C.tim);
      // -z spandrel
      K.quad([x1, y1, -hz], [x0, y0, -hz], [x0, H, -hz], [x1, H, -hz],
        [0, y1], [segW, y0], [segW, H], [0, H], stoneCol, [wMat, segW, 0, 0], C.tim);
      // Underside arch soffit
      K.quad([x0, y0, -hz], [x1, y1, -hz], [x1, y1, hz], [x0, y0, hz],
        [0, 0], [segW, 0], [segW, B], [0, B], C.sandDark, [wMat, segW, 0, 0], C.tim);
    }
  }
}

function archBridgeExtras(K, o, isIronWalk = false) {
  const C = colors(K, o);
  const { L, B } = o;
  const H = clamp(o.H || (isIronWalk ? 6.0 : 14.0), 4, 20);
  const hz = B / 2;
  // Cornice band along both sides + parapet / iron railing
  for (const s of [-1, 1]) {
    K.box(0, H - 0.35, s * (hz - 0.12), L, 0.35, 0.35, M.TRIM, C.sandDark, C.tim);
    if (isIronWalk) {
      // Untere Steinerne Brücke: 1878 iron railing & handrail posts
      K.box(0, H + 0.92, s * (hz - 0.12), L, 0.12, 0.12, M.TRIM, C.iron, C.tim);
      K.box(0, H + 0.45, s * (hz - 0.12), L, 0.08, 0.08, M.TRIM, C.iron, C.tim);
      const nP = 7;
      for (let i = 0; i < nP; i++) {
        const px = -L * 0.46 + (i / (nP - 1)) * L * 0.92;
        K.box(px, H, s * (hz - 0.12), 0.12, 1.0, 0.12, M.TRIM, C.iron, C.tim);
      }
    } else {
      // Railway viaduct: low stone parapet & refuge alcoves + twin track ballast strips
      K.box(0, H, s * (hz - 0.2), L, 0.95, 0.32, M.STONE_CIVIC, C.sandDark, C.tim);
    }
  }
  if (!isIronWalk) {
    // Double railway track rails along the viaduct deck
    K.box(0, H, 1.6, L, 0.14, 1.45, M.TRIM, C.iron, C.tim);
    K.box(0, H, -1.6, L, 0.14, 1.45, M.TRIM, C.iron, C.tim);
  }
}

// ---------------- Dispatch ----------------

export function buildShell(K, o) {
  switch (o.kind) {
    case 'michaelis': return michaelisShell(K, o, 0);
    case 'rathaus': return rathausShell(K, o, 0);
    case 'marien': return marienShell(K, o, 0);
    case 'lorenz': return lorenzShell(K, o, 0);
    case 'hospital': return hospitalShell(K, o, 0);
    case 'hbf': return hbfShell(K, o, 0);
    case 'platform_roof': return platformRoofShell(K, o, 0);
    case 'engine_shed': return engineShedShell(K, o, 0);
    case 'turntable': return turntableShell(K, o, 0);
    case 'spinnerei': return spinnereiShell(K, o, 0);
    case 'gas_tower': return gasTowerShell(K, o, 0);
    case 'boiler_house': return boilerHouseShell(K, o, 0);
    case 'brewery': return breweryShell(K, o, 0);
    case 'cityrow': return cityrowShell(K, o, 0);
    case 'cornerhouse': return cornerhouseShell(K, o, 0);
    case 'flats60s': return flats60sShell(K, o, 0);
    case 'store70s': return store70sShell(K, o, 0);
    case 'viaduct9': return archBridgeShell(K, o, 9, 'segmental', 0x8f8c84, 0);
    case 'viaduct8': return archBridgeShell(K, o, 8, 'pointed', 0x9c9282, 0);
    case 'stonebridge': return archBridgeShell(K, o, 3, 'round', 0x968e7e, 0);
  }
}

export function buildExtras(K, o) {
  switch (o.kind) {
    case 'michaelis': return michaelisExtras(K, o);
    case 'rathaus': return rathausExtras(K, o);
    case 'marien': return marienExtras(K, o);
    case 'lorenz': return lorenzExtras(K, o);
    case 'hospital': return hospitalExtras(K, o);
    case 'hbf': return hbfExtras(K, o);
    case 'platform_roof': return platformRoofExtras(K, o);
    case 'engine_shed': return engineShedExtras(K, o);
    case 'turntable': return turntableExtras(K, o);
    case 'spinnerei': return spinnereiExtras(K, o);
    case 'gas_tower': return gasTowerExtras(K, o);
    case 'boiler_house': return boilerHouseExtras(K, o);
    case 'brewery': return breweryExtras(K, o);
    case 'cityrow': return cityrowExtras(K, o);
    case 'cornerhouse': return cornerhouseExtras(K, o);
    case 'flats60s': return flats60sExtras(K, o);
    case 'store70s': return store70sExtras(K, o);
    case 'viaduct9': return archBridgeExtras(K, o, false);
    case 'viaduct8': return archBridgeExtras(K, o, false);
    case 'stonebridge': return archBridgeExtras(K, o, true);
  }
}

export function buildDamaged(K, o, level = 1) {
  const dmg = level >= 2 ? 2 : 1;
  switch (o.kind) {
    case 'michaelis': return michaelisShell(K, o, dmg);
    case 'rathaus': return rathausShell(K, o, dmg);
    case 'marien': return marienShell(K, o, dmg);
    case 'lorenz': return lorenzShell(K, o, dmg);
    case 'hospital': return hospitalShell(K, o, dmg);
    case 'hbf': return hbfShell(K, o, dmg);
    case 'platform_roof': return platformRoofShell(K, o, dmg);
    case 'engine_shed': return engineShedShell(K, o, dmg);
    case 'turntable': return turntableShell(K, o, dmg);
    case 'spinnerei': return spinnereiShell(K, o, dmg);
    case 'gas_tower': return gasTowerShell(K, o, dmg);
    case 'boiler_house': return boilerHouseShell(K, o, dmg);
    case 'brewery': return breweryShell(K, o, dmg);
    case 'cityrow': return cityrowShell(K, o, dmg);
    case 'cornerhouse': return cornerhouseShell(K, o, dmg);
    case 'flats60s': return flats60sShell(K, o, dmg);
    case 'store70s': return store70sShell(K, o, dmg);
    case 'viaduct9': return archBridgeShell(K, o, 9, 'segmental', 0x8f8c84, dmg);
    case 'viaduct8': return archBridgeShell(K, o, 8, 'pointed', 0x9c9282, dmg);
    case 'stonebridge': return archBridgeShell(K, o, 3, 'round', 0x968e7e, dmg);
  }
}

export const PAINT = ``;
