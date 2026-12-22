/* Town buildings for Autumn Forge (Hof Gap 1985: Upper Franconia / Frankenwald / Vogtland).
   Contract and jobs: handoff/NEON_TOWN_BRIEF.md. Preview in neon/town_lab.html.
   Metres, y up, +z is the street side, x along length L, z across width B, ground at y = 0.
   Regional notes: dark slate roofs (Schieferdach) and slate-hung gables (Schieferverkleidung)
   are widespread around Hof, Muenchberg, Oberkotzau and the Vogtland; exposed half-timber is rare. */

export const KINDS = [
  'townhouse', 'farmhouse', 'settler', 'villa', 'block', 'inn', 'barn', 'shed',
  'church', 'station', 'works', 'townhall', 'school', 'fire', 'lpg',
  'post', 'airtower', 'hangar', 'filling_station', 'silo',
];

export const SIZES = {
  townhouse: [13, 9],
  farmhouse: [22, 10],
  settler: [9.5, 8],
  villa: [13, 11],
  block: [32, 11],
  inn: [16, 10.5],
  barn: [16, 9],
  shed: [7, 5],
  church: [26, 12],
  station: [20, 9.5],
  works: [30, 14],
  townhall: [18, 12],
  school: [28, 11],
  fire: [14, 9.5],
  lpg: [36, 13],
  post: [12, 12],
  airtower: [7, 7],
  hangar: [32, 22],
  filling_station: [14, 9],
  silo: [9, 6],
};

// Material IDs 20..28 (intact) and 32..37 (battle damage) handled by PAINT below; 29..31 are reserved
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

// Bitmask flags encoded in aBMat.z (exact integers up to 4096)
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

// Muted 1985 Upper Franconia / Vogtland palettes (West vs East)
const WALL_W = [0xcfc7b6, 0xcab998, 0xc2bdae, 0xbcb6a6, 0xc8b29b, 0xb5b7aa, 0xc7bfb0, 0xbda995];
const WALL_E = [0x9e9a90, 0x938f86, 0x8b877d, 0xa29b8b, 0x8f8a80, 0x999282];
const VILLA_W = [0xd1c4a8, 0xc9b498, 0xc4beb0, 0xbdb9aa, 0xcbb8a6];
const INN_W = [0xcfb786, 0xc9a888, 0xcfc4a8, 0xc2aa88];
const TILE_W = [0x7c4333, 0x6e3d2f, 0x854a36, 0x613a30, 0x744638];
const TILE_E = [0x613c32, 0x563932, 0x6a4337, 0x4f3833];
const SLATE_C = [0x383d44, 0x41464d, 0x33373d, 0x464b52];
const PLANK_C = [0x5b4634, 0x4e3e30, 0x66503c, 0x4a4036];
const TRIM_W = [0x323b31, 0x473326, 0x3a3f45, 0x52342a, 0x3d4338];
const TRIM_E = [0x3e3a34, 0x35373a, 0x463d34, 0x383b36];

const pick = (arr, v) => arr[Math.min(arr.length - 1, Math.floor(v * arr.length))];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

function palette(K, o) {
  const { lin } = K, { r, east, kind } = o;
  const wallHex = east
    ? pick(WALL_E, r(1))
    : kind === 'inn' ? pick(INN_W, r(1))
    : kind === 'villa' ? pick(VILLA_W, r(1))
    : pick(WALL_W, r(1));
  const useSlate = (kind === 'block' || kind === 'shed')
    ? r(2) < 0.55
    : r(2) < (east ? 0.55 : 0.48); // Slate roofs very common in Hof / Muenchberg / Vogtland
  const roofMat = useSlate ? M.SLATE : M.TILE;
  const roofHex = useSlate ? pick(SLATE_C, r(3)) : pick(east ? TILE_E : TILE_W, r(3));
  const trimHex = pick(east ? TRIM_E : TRIM_W, r(4));
  const slateGable = !east ? r(5) < 0.42 : r(5) < 0.35; // Slate-hung gables (Schiefergiebel)
  return {
    wall: lin(wallHex),
    roof: lin(roofHex),
    roofMat,
    tim: lin(trimHex),
    slate: lin(pick(SLATE_C, r(6))),
    plank: lin(pick(PLANK_C, r(7))),
    brick: lin(east ? 0x6b453a : 0x7c4637),
    sheet: lin(east ? 0x6e716d : 0x787c79),
    stone: lin(east ? 0x6b6861 : 0x7b766c),
    metal: lin(east ? 0x464a4c : 0x505559),
    slateGable,
    eastFlag: east ? F.EAST : 0,
  };
}

// Compute capped roof rise so very wide footprints (up to 22 m) never become absurdly tall
function roofRise(B, pitchDeg, maxRise = 6.2) {
  const t = Math.tan(pitchDeg * Math.PI / 180);
  const rise = Math.min((B * 0.5) * t, maxRise);
  return { rise, effT: rise / (B * 0.5), effCos: Math.cos(Math.atan(rise / (B * 0.5))) };
}

// Gable roof (6 tris): ridge along x
function gableRoof(K, L, B, H, pitchDeg, ov, rMat, rCol, gMat, gCol, tim, gFlags, ox = 0, oz = 0, maxRise = 6.2) {
  const { rise, effT, effCos } = roofRise(B, pitchDeg, maxRise);
  const Hr = H + rise, He = H - ov * effT;
  const x0 = ox - L / 2, x1 = ox + L / 2, z0 = oz - B / 2, z1 = oz + B / 2;
  const xr0 = x0 - ov, xr1 = x1 + ov, zr0 = z0 - ov, zr1 = z1 + ov;
  const sl = (B / 2 + ov) / effCos, rl = xr1 - xr0;
  K.tri([x1, H, z1], [x1, H, z0], [x1, Hr, oz], [0, H], [B, H], [B / 2, Hr], gCol, [gMat, B, gFlags, H], tim);
  K.tri([x0, H, z0], [x0, H, z1], [x0, Hr, oz], [0, H], [B, H], [B / 2, Hr], gCol, [gMat, B, gFlags, H], tim);
  K.quad([xr0, He, zr1], [xr1, He, zr1], [xr1, Hr, oz], [xr0, Hr, oz], [0, 0], [rl, 0], [rl, sl], [0, sl], rCol, [rMat, rl, 0, 0], tim);
  K.quad([xr1, He, zr0], [xr0, He, zr0], [xr0, Hr, oz], [xr1, Hr, oz], [0, 0], [rl, 0], [rl, sl], [0, sl], rCol, [rMat, rl, 0, 0], tim);
  return { Hr, He, effT };
}

// Half-hipped roof / Krueppelwalmdach (14 tris): watertight lower gable + upper half-hip
function halfHipRoof(K, L, B, H, pitchDeg, ov, rMat, rCol, gMat, gCol, tim, gFlags, maxRise = 6.2, ox = 0) {
  const { rise, effT, effCos } = roofRise(B, pitchDeg, maxRise);
  const Hr = H + rise, He = H - ov * effT;
  const hipFrac = 0.42; // upper 42% of gable is clipped into a half-hip
  const Hk = H + rise * (1 - hipFrac);
  const hipIn = Math.min(L * 0.2, B * 0.34);
  const wk = B * hipFrac * 0.5;
  const xr = L / 2 + ov, zr = B / 2 + ov, rx = Math.max(0.5, L / 2 - hipIn);
  const sl1 = (zr - wk) / effCos, sl2 = wk / effCos;
  const hipSl = Math.hypot(xr - rx, Hr - Hk);
  const rl = 2 * xr, ridgeOff = xr - rx;
  // Two trapezoidal lower gables (4 tris) + two upper half-hip triangles (2 tris)
  for (const s of [1, -1]) {
    K.quad(
      [ox + s * L / 2, H, s * B / 2], [ox + s * L / 2, H, -s * B / 2],
      [ox + s * L / 2, Hk, -s * wk], [ox + s * L / 2, Hk, s * wk],
      [0, H], [B, H], [B * (0.5 + hipFrac * 0.5), Hk], [B * (0.5 - hipFrac * 0.5), Hk],
      gCol, [gMat, B, gFlags, H], tim
    );
    K.tri(
      [ox + s * xr, Hk, s * wk], [ox + s * xr, Hk, -s * wk], [ox + s * rx, Hr, 0],
      [0, 0], [wk * 2, 0], [wk, hipSl],
      rCol, [rMat, wk * 2, 0, 0], tim
    );
  }
  // Two main roof slopes split at y = Hk so eaves run full length [-xr..xr] and upper portion tapers to [-rx..rx] (8 tris)
  K.quad([ox - xr, He, zr], [ox + xr, He, zr], [ox + xr, Hk, wk], [ox - xr, Hk, wk], [0, 0], [rl, 0], [rl, sl1], [0, sl1], rCol, [rMat, rl, 0, 0], tim);
  K.quad([ox - xr, Hk, wk], [ox + xr, Hk, wk], [ox + rx, Hr, 0], [ox - rx, Hr, 0], [0, sl1], [rl, sl1], [rl - ridgeOff, sl1 + sl2], [ridgeOff, sl1 + sl2], rCol, [rMat, rl, 0, 0], tim);
  K.quad([ox + xr, He, -zr], [ox - xr, He, -zr], [ox - xr, Hk, -wk], [ox + xr, Hk, -wk], [0, 0], [rl, 0], [rl, sl1], [0, sl1], rCol, [rMat, rl, 0, 0], tim);
  K.quad([ox + xr, Hk, -wk], [ox - xr, Hk, -wk], [ox - rx, Hr, 0], [ox + rx, Hr, 0], [0, sl1], [rl, sl1], [rl - ridgeOff, sl1 + sl2], [ridgeOff, sl1 + sl2], rCol, [rMat, rl, 0, 0], tim);
  return { Hr, He, effT };
}

// Hipped roof / Walmdach (6 tris)
function hipRoof(K, L, B, H, pitchDeg, ov, rMat, rCol, tim, maxRise = 5.4) {
  const { rise, effT, effCos } = roofRise(B, pitchDeg, maxRise);
  const Hr = H + rise, He = H - ov * effT;
  const xr = L / 2 + ov, zr = B / 2 + ov;
  const hipIn = Math.min(xr * 0.72, zr * 0.85);
  const rx = Math.max(0.2, xr - hipIn);
  const sl = zr / effCos, endSl = Math.hypot(hipIn, Hr - He), rl = 2 * xr, ridgeOff = xr - rx;
  K.quad([-xr, He, zr], [xr, He, zr], [rx, Hr, 0], [-rx, Hr, 0], [0, 0], [rl, 0], [rl - ridgeOff, sl], [ridgeOff, sl], rCol, [rMat, rl, 0, 0], tim);
  K.quad([xr, He, -zr], [-xr, He, -zr], [-rx, Hr, 0], [rx, Hr, 0], [0, 0], [rl, 0], [rl - ridgeOff, sl], [ridgeOff, sl], rCol, [rMat, rl, 0, 0], tim);
  K.tri([xr, He, zr], [xr, He, -zr], [rx, Hr, 0], [0, 0], [2 * zr, 0], [zr, endSl], rCol, [rMat, 2 * zr, 0, 0], tim);
  K.tri([-xr, He, -zr], [-xr, He, zr], [-rx, Hr, 0], [0, 0], [2 * zr, 0], [zr, endSl], rCol, [rMat, 2 * zr, 0, 0], tim);
  return { Hr, He, effT };
}

// Mansard roof (14 tris): steep lower skirt + shallower hipped upper cap
function mansardRoof(K, L, B, H, ov, rMat, rCol, tim) {
  const h1 = clamp(B * 0.24, 1.8, 2.7), h2 = clamp(B * 0.16, 1.1, 2.0);
  const inX = clamp(B * 0.12, 0.7, 1.3), inZ = clamp(B * 0.14, 0.8, 1.5);
  const xr = L / 2 + ov, zr = B / 2 + ov;
  const x1 = Math.max(0.8, L / 2 - inX), z1 = Math.max(0.8, B / 2 - inZ);
  const rx = Math.max(0.2, x1 - z1 * 0.75);
  const Hk = H + h1, Hr = Hk + h2, He = H - 0.2;
  const sl1 = Math.hypot(zr - z1, h1), sl2 = Math.hypot(z1, h2);
  // Lower steep skirt (4 quads = 8 tris)
  K.quad([-xr, He, zr], [xr, He, zr], [x1, Hk, z1], [-x1, Hk, z1], [0, 0], [2 * xr, 0], [2 * xr - (xr - x1), sl1], [xr - x1, sl1], rCol, [rMat, 2 * xr, 0, 0], tim);
  K.quad([xr, He, -zr], [-xr, He, -zr], [-x1, Hk, -z1], [x1, Hk, -z1], [0, 0], [2 * xr, 0], [2 * xr - (xr - x1), sl1], [xr - x1, sl1], rCol, [rMat, 2 * xr, 0, 0], tim);
  K.quad([xr, He, zr], [xr, He, -zr], [x1, Hk, -z1], [x1, Hk, z1], [0, 0], [2 * zr, 0], [2 * zr - (zr - z1), sl1], [zr - z1, sl1], rCol, [rMat, 2 * zr, 0, 0], tim);
  K.quad([-xr, He, -zr], [-xr, He, zr], [-x1, Hk, z1], [-x1, Hk, -z1], [0, 0], [2 * zr, 0], [2 * zr - (zr - z1), sl1], [zr - z1, sl1], rCol, [rMat, 2 * zr, 0, 0], tim);
  // Upper hipped cap (6 tris)
  K.quad([-x1, Hk, z1], [x1, Hk, z1], [rx, Hr, 0], [-rx, Hr, 0], [0, 0], [2 * x1, 0], [2 * x1 - (x1 - rx), sl2], [x1 - rx, sl2], rCol, [rMat, 2 * x1, 0, 0], tim);
  K.quad([x1, Hk, -z1], [-x1, Hk, -z1], [-rx, Hr, 0], [rx, Hr, 0], [0, 0], [2 * x1, 0], [2 * x1 - (x1 - rx), sl2], [x1 - rx, sl2], rCol, [rMat, 2 * x1, 0, 0], tim);
  K.tri([x1, Hk, z1], [x1, Hk, -z1], [rx, Hr, 0], [0, 0], [2 * z1, 0], [z1, Math.hypot(x1 - rx, h2)], rCol, [rMat, 2 * z1, 0, 0], tim);
  K.tri([-x1, Hk, -z1], [-x1, Hk, z1], [-rx, Hr, 0], [0, 0], [2 * z1, 0], [z1, Math.hypot(x1 - rx, h2)], rCol, [rMat, 2 * z1, 0, 0], tim);
  return { Hr, He, effT: h1 / Math.max(0.5, zr - z1) };
}

// Shed / lean-to mono-pitch roof (4 tris)
function monoRoof(K, L, B, Hlow, Hhigh, ov, rMat, rCol, wMat, wCol, tim) {
  const x = L / 2, z = B / 2, xr = x + ov, zr = z + ov;
  const rise = Hhigh - Hlow, t = rise / B;
  const sl = (B + 2 * ov) / Math.cos(Math.atan(t));
  // Two end triangles
  K.tri([x, Hlow, z], [x, Hlow, -z], [x, Hhigh, -z], [0, Hlow], [B, Hlow], [B, Hhigh], wCol, [wMat, B, 0, Hlow], tim);
  K.tri([-x, Hlow, -z], [-x, Hlow, z], [-x, Hhigh, -z], [0, Hlow], [B, Hlow], [0, Hhigh], wCol, [wMat, B, 0, Hlow], tim);
  // Roof slope (high at -z, slopes down to +z street)
  K.quad([-xr, Hlow - ov * t, zr], [xr, Hlow - ov * t, zr], [xr, Hhigh + ov * t, -zr], [-xr, Hhigh + ov * t, -zr], [0, 0], [2 * xr, 0], [2 * xr, sl], [0, sl], rCol, [rMat, 2 * xr, 0, 0], tim);
  return { Hr: Hhigh, He: Hlow - ov * t };
}

// Compact shed dormer (6 tris): front with window, 2 cheek tris, sloping roof
function dormer(K, cx, yEave, zFace, w, h, d, rMat, rCol, wMat, wCol, tim, eastFlag) {
  const x0 = cx - w / 2, x1 = cx + w / 2, y1 = yEave + h, zb = zFace - d;
  K.quad([x0, yEave, zFace], [x1, yEave, zFace], [x1, y1, zFace], [x0, y1, zFace], [0, 0.5], [w, 0.5], [w, 0.5 + h], [0, 0.5 + h], wCol, [wMat, w, F.WIN | F.GABLE | eastFlag, 0], tim);
  K.tri([x1, yEave, zFace], [x1, yEave, zb], [x1, y1, zFace], [0, 0], [d, 0], [0, h], wCol, [wMat, d, eastFlag, 0], tim);
  K.tri([x0, yEave, zb], [x0, yEave, zFace], [x0, y1, zFace], [0, 0], [d, 0], [d, h], wCol, [wMat, d, eastFlag, 0], tim);
  K.quad([x0 - 0.12, y1 - 0.04, zFace + 0.16], [x1 + 0.12, y1 - 0.04, zFace + 0.16], [x1 + 0.12, y1 + 0.14, zb], [x0 - 0.12, y1 + 0.14, zb], [0, 0], [w + 0.24, 0], [w + 0.24, d + 0.2], [0, d + 0.2], rCol, [rMat, w + 0.24, 0, 0], tim);
}

// Tapered octagonal/polygonal ring between (y0, r0) and (y1, r1) centered at (cx, cz)
function polyRing(K, cx, cz, n, y0, r0, y1, r1, mat, col, tim, fl = 0) {
  const sl = Math.hypot(r1 - r0, y1 - y0);
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * Math.PI * 2 + Math.PI / n;
    const a1 = ((i + 1) / n) * Math.PI * 2 + Math.PI / n;
    const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
    const w0 = 2 * r0 * Math.sin(Math.PI / n);
    if (r1 < 0.02) {
      K.tri([cx + r0 * c0, y0, cz + r0 * s0], [cx + r0 * c1, y0, cz + r0 * s1], [cx, y1, cz], [0, 0], [w0, 0], [w0 * 0.5, sl], col, [mat, w0, fl, y0], tim);
    } else {
      K.quad([cx + r0 * c0, y0, cz + r0 * s0], [cx + r0 * c1, y0, cz + r0 * s1], [cx + r1 * c1, y1, cz + r1 * s1], [cx + r1 * c0, y1, cz + r1 * s0], [0, 0], [w0, 0], [w0, sl], [0, sl], col, [mat, w0, fl, y0], tim);
    }
  }
}

// Upper Franconian / Vogtland baroque curved church cap (Welsche Haube + lantern, ~88 tris)
function baroqueTowerCap(K, cx, cz, y0, w, capH, rMat, rCol, tim) {
  const r = w * 0.58;
  // Lower flared bell -> bulbous dome -> narrow lantern with dark arches -> upper onion -> finial
  const prof = [
    [0.00, r * 1.05, rMat, rCol, 0],
    [0.18, r * 1.18, rMat, rCol, 0],
    [0.42, r * 0.44, rMat, rCol, 0],
    [0.64, r * 0.42, M.STONE_CIVIC, K.lin(0x2d3236), F.GATE], // lantern
    [0.82, r * 0.56, rMat, rCol, 0],
    [1.00, 0.00, rMat, rCol, 0],
  ];
  for (let i = 0; i < prof.length - 1; i++) {
    const [f0, r0, m, c, fl] = prof[i], [f1, r1] = prof[i + 1];
    polyRing(K, cx, cz, 8, y0 + f0 * capH, r0, y0 + f1 * capH, r1, m, c, tim, fl);
  }
}

// Steep octagonal pointed spire (Spitzhelm, ~24 tris)
function pointedSpire(K, cx, cz, y0, w, spireH, rMat, rCol, tim) {
  const r = w * 0.62;
  polyRing(K, cx, cz, 8, y0, r, y0 + spireH * 0.14, r * 0.72, rMat, rCol, tim);
  polyRing(K, cx, cz, 8, y0 + spireH * 0.14, r * 0.72, y0 + spireH, 0, rMat, rCol, tim);
}

// Tapered 4-sided brick factory chimney (Schornstein, 10 tris)
function taperedChimney(K, cx, cz, y0, y1, w0, w1, col, tim) {
  polyRing(K, cx, cz, 4, y0, w0 * 0.707, y1, w1 * 0.707, M.BRICK, col, tim);
  const h = w1 * 0.5;
  K.quad([cx - h, y1, cz + h], [cx + h, y1, cz + h], [cx + h, y1, cz - h], [cx - h, y1, cz - h], [0, 0], [w1, 0], [w1, w1], [0, w1], K.lin(0x22201e), [M.TRIM, w1, 0, 0], tim);
}

// Saw-tooth factory roof (Sheddach): n bays along x, steep northlight glass + shallow back slope (6 tris/bay)
function sawtoothRoof(K, L, B, H, nBays, rMat, rCol, wallCol, tim, eastFlag) {
  const bayL = L / nBays, rise = clamp(bayL * 0.34, 1.4, 2.6);
  const glassCol = K.lin(0x2c3b44);
  for (let i = 0; i < nBays; i++) {
    const x0 = -L / 2 + i * bayL, x1 = x0 + bayL, xPeak = x0 + bayL * 0.22;
    const slGlass = Math.hypot(xPeak - x0, rise), slBack = Math.hypot(x1 - xPeak, rise);
    // Steep northlight glazed face
    K.quad([x0, H, B / 2], [x0, H, -B / 2], [xPeak, H + rise, -B / 2], [xPeak, H + rise, B / 2], [0, 0], [B, 0], [B, slGlass], [0, slGlass], glassCol, [M.TRIM, B, 0, 0], tim);
    // Shallow corrugated/slate back slope
    K.quad([xPeak, H + rise, B / 2], [xPeak, H + rise, -B / 2], [x1, H, -B / 2], [x1, H, B / 2], [0, 0], [B, 0], [B, slBack], [0, slBack], rCol, [rMat, B, 0, 0], tim);
    // Two triangular end gables
    K.tri([x0, H, B / 2], [x1, H, B / 2], [xPeak, H + rise, B / 2], [0, H], [bayL, H], [bayL * 0.22, H + rise], wallCol, [M.BRICK, bayL, eastFlag, H], tim);
    K.tri([x1, H, -B / 2], [x0, H, -B / 2], [xPeak, H + rise, -B / 2], [0, H], [bayL, H], [bayL * 0.78, H + rise], wallCol, [M.BRICK, bayL, eastFlag, H], tim);
  }
  return { Hr: H + rise, He: H };
}

// Cross-ridge gable roof (ridge runs along z, so gables face +z street/square and -z rear; 6 tris)
function crossGableRoof(K, L, B, H, pitchDeg, ov, rMat, rCol, gMat, gCol, tim, gFlagsFront, gFlagsBack, maxRise = 6.2) {
  const { rise, effT, effCos } = roofRise(L, pitchDeg, maxRise);
  const Hr = H + rise, He = H - ov * effT;
  const x = L / 2, z = B / 2, xr = x + ov, zr = z + ov;
  const sl = (x + ov) / effCos, rl = 2 * zr;
  // Front (+z) and back (-z) gable triangles
  K.tri([-x, H, z], [x, H, z], [0, Hr, z], [0, H], [L, H], [L / 2, Hr], gCol, [gMat, L, gFlagsFront, H], tim);
  K.tri([x, H, -z], [-x, H, -z], [0, Hr, -z], [0, H], [L, H], [L / 2, Hr], gCol, [gMat, L, gFlagsBack, H], tim);
  // Left (-x) and right (+x) roof slopes
  K.quad([xr, He, zr], [xr, He, -zr], [0, Hr, -zr], [0, Hr, zr], [0, 0], [rl, 0], [rl, sl], [0, sl], rCol, [rMat, rl, 0, 0], tim);
  K.quad([-xr, He, -zr], [-xr, He, zr], [0, Hr, zr], [0, Hr, -zr], [0, 0], [rl, 0], [rl, sl], [0, sl], rCol, [rMat, rl, 0, 0], tim);
  return { Hr, He, effT };
}

// Derive shared building layout parameters so buildShell and buildExtras stay 100% aligned
function housePlan(o) {
  const { kind, L, B, r, east } = o;
  const sb = kind === 'barn' || kind === 'shed' ? 0.35 : 0.5;
  if (kind === 'townhouse') {
    const storeys = L > 18 || r(10) > 0.45 ? 3 : 2;
    const sh = 2.75;
    const H = sb + storeys * sh;
    const roofStyle = r(11) < 0.16 && L >= 10 && B >= 7 ? 'mansard' : r(11) < 0.48 ? 'halfhip' : 'gable';
    const pitch = 44 + r(12) * 7;
    const shop = !east ? r(13) < 0.42 : r(13) < 0.22;
    const gate = !shop && L >= 11 && r(14) < 0.28;
    const dormN = L >= 24 ? 3 : L >= 14 ? 2 : L >= 9 ? 1 : 0;
    return { sb, H, storeys, sh, roofStyle, pitch, shop, gate, dormN, ov: 0.35 };
  }
  if (kind === 'farmhouse') {
    const storeys = 2, sh = 2.65, H = sb + storeys * sh;
    const roofStyle = r(11) < 0.58 ? 'halfhip' : 'gable';
    const pitch = 42 + r(12) * 6;
    const liveFrac = clamp(0.46 + (r(13) - 0.5) * 0.14, 0.38, 0.58);
    return { sb, H, storeys, sh, roofStyle, pitch, liveFrac, ov: 0.45 };
  }
  if (kind === 'settler') {
    const sh = 2.65, H = sb + sh + 0.35; // 1 storey + kneewall (Drempel)
    const pitch = 48 + r(12) * 5;
    const porchW = clamp(L * 0.26, 1.8, 3.0), porchD = clamp(B * 0.18, 1.1, 1.7);
    const porchX = (r(13) < 0.5 ? 0 : (r(14) < 0.5 ? -1 : 1) * Math.min(L * 0.2, 1.8));
    return { sb, H, storeys: 1, sh, roofStyle: 'gable', pitch, porchW, porchD, porchX, ov: 0.42 };
  }
  if (kind === 'villa') {
    const storeys = 2, sh = 3.05, H = sb + 0.25 + storeys * sh;
    const roofStyle = r(11) < 0.55 ? 'hip' : 'halfhip';
    const pitch = 38 + r(12) * 6;
    const bayW = clamp(L * 0.34, 3.2, 5.4), bayD = clamp(B * 0.16, 0.9, 1.8);
    const bayX = r(13) < 0.5 ? 0 : (r(14) < 0.5 ? -1 : 1) * (L * 0.5 - bayW * 0.5 - 0.6);
    return { sb: sb + 0.25, H, storeys, sh, roofStyle, pitch, bayW, bayD, bayX, ov: 0.48 };
  }
  if (kind === 'block') {
    const storeys = L > 28 || r(10) > 0.45 ? 4 : 3;
    const sh = 2.75, H = sb + 0.2 + storeys * sh;
    const roofStyle = r(11) < 0.5 ? 'hip' : 'gable';
    const pitch = 17 + r(12) * 6;
    const balN = clamp(Math.floor(L / 10), 1, 4);
    return { sb: sb + 0.2, H, storeys, sh, roofStyle, pitch, balN, ov: 0.32 };
  }
  if (kind === 'inn') {
    const storeys = 2, sh = 3.0, H = sb + storeys * sh;
    const roofStyle = r(11) < 0.28 && B >= 7.5 ? 'mansard' : r(11) < 0.78 ? 'halfhip' : 'gable';
    const pitch = 43 + r(12) * 6;
    const dormN = L >= 18 ? 2 : L >= 11 ? 1 : 0;
    return { sb, H, storeys, sh, roofStyle, pitch, dormN, ov: 0.42 };
  }
  if (kind === 'barn') {
    const H = clamp(3.8 + B * 0.12, 4.0, 5.4);
    const roofStyle = r(11) < 0.35 ? 'halfhip' : 'gable';
    const pitch = 36 + r(12) * 7;
    return { sb, H, storeys: 1, sh: H, roofStyle, pitch, ov: 0.45 };
  }
  // shed
  const H = clamp(2.4 + B * 0.08, 2.4, 3.2);
  const roofStyle = r(11) < 0.6 ? 'mono' : 'gable';
  const pitch = 22 + r(12) * 10;
  return { sb, H, storeys: 1, sh: H, roofStyle, pitch, ov: 0.25 };
}

function buildRoofByStyle(K, L, B, H, plan, P, gMat, gCol, gFlags) {
  const { roofStyle, pitch, ov } = plan;
  if (roofStyle === 'mansard') return mansardRoof(K, L, B, H, ov, P.roofMat, P.roof, P.tim);
  if (roofStyle === 'hip') return hipRoof(K, L, B, H, pitch, ov, P.roofMat, P.roof, P.tim);
  if (roofStyle === 'halfhip') return halfHipRoof(K, L, B, H, pitch, ov, P.roofMat, P.roof, gMat, gCol, P.tim, gFlags);
  if (roofStyle === 'mono') return monoRoof(K, L, B, H, H + clamp(B * 0.22, 0.7, 1.5), ov, P.roofMat, P.roof, gMat, gCol, P.tim);
  return gableRoof(K, L, B, H, pitch, ov, P.roofMat, P.roof, gMat, gCol, P.tim, gFlags);
}

// Shell: walls, roof, chimney, silhouette features. Always drawn for all buildings.
export function buildShell(K, o) {
  const { kind, L, B, r, east } = o;
  const P = palette(K, o);
  const plan = housePlan(o);
  const gMat = P.slateGable ? M.SLATE_WALL : M.PLASTER;
  const gCol = P.slateGable ? P.slate : P.wall;
  const gFlags = F.WIN | F.GABLE | P.eastFlag;

  if (kind === 'townhouse') {
    const flLong = F.WIN | (r(15) < 0.35 ? F.SHUT : 0) | (plan.shop ? F.SHOP : plan.gate ? F.GATE : F.DOOR) | P.eastFlag;
    const flEnd = (r(16) < 0.55 ? F.WIN : 0) | P.eastFlag;
    K.walls(L, B, -2, plan.H, M.PLASTER, flLong, flEnd, P.wall, P.tim, plan.sb);
    const rf = buildRoofByStyle(K, L, B, plan.H, plan, P, gMat, gCol, gFlags);
    // Dormers on street slope
    if (plan.dormN > 0 && B >= 6) {
      const dw = 1.45, dh = 1.35, dd = 1.5;
      const dy = plan.H + 0.45, dz = B * 0.5 - 0.55;
      for (let i = 0; i < plan.dormN; i++) {
        const cx = plan.dormN === 1 ? 0 : -L * 0.28 + (i / (plan.dormN - 1)) * L * 0.56;
        dormer(K, cx, dy, dz, dw, dh, dd, P.roofMat, P.roof, P.slateGable ? M.SLATE_WALL : M.PLASTER, P.slateGable ? P.slate : P.wall, P.tim, P.eastFlag);
      }
    }
    const chH = rf.Hr + 0.9;
    K.box(L * 0.22, plan.H, -B * 0.14, 0.65, chH - plan.H, 0.65, M.BRICK, P.brick, P.tim);
    if (L > 22) K.box(-L * 0.24, plan.H, -B * 0.14, 0.65, chH - plan.H, 0.65, M.BRICK, P.brick, P.tim);
    return;
  }

  if (kind === 'farmhouse') {
    // Einhaus: living part (plaster, windows, shutters, door) + stable/barn part (stone/planks, big gate) under one roof
    const liveL = L * plan.liveFrac, stabL = L - liveL;
    const liveCx = -L / 2 + liveL / 2, stabCx = L / 2 - stabL / 2;
    const flLive = F.WIN | F.DOOR | (r(15) < 0.65 ? F.SHUT : 0) | P.eastFlag;
    K.walls(liveL, B, -2, plan.H, M.PLASTER, flLive, F.WIN | F.SHUT | P.eastFlag, P.wall, P.tim, plan.sb, liveCx, 0);
    const stabMat = r(16) < 0.55 ? M.PLANKS : M.PLASTER;
    const stabCol = stabMat === M.PLANKS ? P.plank : P.stone;
    K.walls(stabL, B, -2, plan.H, stabMat, F.GATE | F.STABLE | P.eastFlag, F.STABLE | P.eastFlag, stabCol, P.tim, plan.sb, stabCx, 0);
    const rf = buildRoofByStyle(K, L, B, plan.H, plan, P, gMat, gCol, gFlags);
    const chH = rf.Hr + 0.9;
    K.box(liveCx, plan.H, -B * 0.12, 0.68, chH - plan.H, 0.68, M.BRICK, P.brick, P.tim);
    return;
  }

  if (kind === 'settler') {
    // Small 1930s-1950s Siedlungshaus: 1 storey + steep roof + compact entry porch
    const flLong = F.WIN | (r(15) < 0.7 ? F.SHUT : 0) | F.DOOR | P.eastFlag;
    K.walls(L, B, -2, plan.H, M.PLASTER, flLong, F.WIN | F.SHUT | P.eastFlag, P.wall, P.tim, plan.sb);
    const rf = buildRoofByStyle(K, L, B, plan.H, plan, P, gMat, gCol, gFlags);
    // Entry porch on street side
    const pz = B / 2 + plan.porchD / 2, pH = 2.55;
    K.walls(plan.porchW, plan.porchD, -1.5, pH, M.PLASTER, F.DOOR | P.eastFlag, F.WIN | P.eastFlag, P.wall, P.tim, plan.sb, plan.porchX, pz);
    // Lean-to porch roof (2 tris)
    const px0 = plan.porchX - plan.porchW / 2 - 0.18, px1 = plan.porchX + plan.porchW / 2 + 0.18;
    K.quad([px0, pH - 0.12, B / 2 + plan.porchD + 0.22], [px1, pH - 0.12, B / 2 + plan.porchD + 0.22], [px1, pH + 0.55, B / 2], [px0, pH + 0.55, B / 2], [0, 0], [px1 - px0, 0], [px1 - px0, plan.porchD + 0.4], [0, plan.porchD + 0.4], P.roof, [P.roofMat, px1 - px0, 0, 0], P.tim);
    const chH = rf.Hr + 0.85;
    K.box(-L * 0.15, plan.H, -B * 0.12, 0.6, chH - plan.H, 0.6, M.BRICK, P.brick, P.tim);
    return;
  }

  if (kind === 'villa') {
    // Around 1900 Gruenderzeit / Heimatstil villa: hipped or half-hipped roof + projecting bay / cross-gable
    const flLong = F.WIN | F.TALL | F.TRIM | (r(15) < 0.45 ? F.SHUT : 0) | F.DOOR | P.eastFlag;
    const flEnd = F.WIN | F.TALL | F.TRIM | P.eastFlag;
    K.walls(L, B, -2, plan.H, M.PLASTER, flLong, flEnd, P.wall, P.tim, plan.sb);
    const rf = buildRoofByStyle(K, L, B, plan.H, plan, P, gMat, gCol, gFlags);
    // Projecting front bay (Risalit) with cross-gable
    const bz = B / 2 + plan.bayD / 2;
    const bayH = plan.H + 0.35;
    K.walls(plan.bayW, plan.bayD, -2, bayH, M.PLASTER, F.WIN | F.TALL | F.TRIM | P.eastFlag, F.WIN | F.TALL | P.eastFlag, P.wall, P.tim, plan.sb, plan.bayX, bz);
    const bx0 = plan.bayX - plan.bayW / 2, bx1 = plan.bayX + plan.bayW / 2;
    const bHr = bayH + Math.min(plan.bayW * 0.42, 2.4), zf = B / 2 + plan.bayD, zb = B / 2 - 0.6;
    const bSl = Math.hypot(plan.bayW / 2 + 0.3, bHr - bayH);
    K.tri([bx0, bayH, zf], [bx1, bayH, zf], [plan.bayX, bHr, zf], [0, bayH], [plan.bayW, bayH], [plan.bayW / 2, bHr], P.wall, [M.PLASTER, plan.bayW, F.WIN | F.GABLE | P.eastFlag, bayH], P.tim);
    K.quad([bx0 - 0.25, bayH - 0.18, zf + 0.25], [bx0 - 0.25, bayH - 0.18, zb], [plan.bayX, bHr, zb], [plan.bayX, bHr, zf + 0.25], [0, 0], [zf - zb + 0.25, 0], [zf - zb + 0.25, bSl], [0, bSl], P.roof, [P.roofMat, zf - zb + 0.25, 0, 0], P.tim);
    K.quad([bx1 + 0.25, bayH - 0.18, zb], [bx1 + 0.25, bayH - 0.18, zf + 0.25], [plan.bayX, bHr, zf + 0.25], [plan.bayX, bHr, zb], [0, 0], [zf - zb + 0.25, 0], [zf - zb + 0.25, bSl], [0, bSl], P.roof, [P.roofMat, zf - zb + 0.25, 0, 0], P.tim);
    const chH = rf.Hr + 0.9;
    K.box(-L * 0.22, plan.H, -B * 0.16, 0.68, chH - plan.H, 0.68, M.BRICK, P.brick, P.tim);
    return;
  }

  if (kind === 'block') {
    // 3-4 storey postwar apartment block (West & East/Plattenbau-era plaster): shallow roof, stairwell strips, balconies
    const flLong = F.WIN | F.STAIR | F.DOOR | P.eastFlag;
    const flEnd = (r(16) < 0.35 ? F.WIN : 0) | P.eastFlag;
    K.walls(L, B, -2, plan.H, M.PLASTER, flLong, flEnd, P.wall, P.tim, plan.sb);
    const rf = buildRoofByStyle(K, L, B, plan.H, plan, P, M.PLASTER, P.wall, P.eastFlag);
    // Shallow balcony slabs on +z front (kept compact for shell triangle budget; rails added in buildExtras)
    const bw = clamp(L / (plan.balN * 2.4), 2.4, 4.2);
    const slabCol = K.lin(east ? 0x7c7b75 : 0xa3a098);
    for (let i = 0; i < plan.balN; i++) {
      const bx = plan.balN === 1 ? 0 : -L * 0.32 + (i / (plan.balN - 1)) * L * 0.64;
      // Only top & bottom band markers in shell if many floors, or 1 mid + 1 upper slab to keep <= 45 avg tris
      const ySlab = plan.sb + plan.sh * 1.0;
      K.quad([bx - bw / 2, ySlab, B / 2], [bx + bw / 2, ySlab, B / 2], [bx + bw / 2, ySlab, B / 2 + 1.05], [bx - bw / 2, ySlab, B / 2 + 1.05], [0, 0], [bw, 0], [bw, 1.05], [0, 1.05], slabCol, [M.TRIM, bw, 0, 0], P.tim);
      if (plan.storeys >= 3) {
        const y2 = plan.sb + plan.sh * 2.0;
        K.quad([bx - bw / 2, y2, B / 2], [bx + bw / 2, y2, B / 2], [bx + bw / 2, y2, B / 2 + 1.05], [bx - bw / 2, y2, B / 2 + 1.05], [0, 0], [bw, 0], [bw, 1.05], [0, 1.05], slabCol, [M.TRIM, bw, 0, 0], P.tim);
      }
    }
    const chH = rf.Hr + 1.0;
    K.box(L * 0.25, plan.H, -B * 0.15, 0.75, chH - plan.H, 0.75, M.BRICK, P.brick, P.tim);
    if (L > 20) K.box(-L * 0.25, plan.H, -B * 0.15, 0.75, chH - plan.H, 0.75, M.BRICK, P.brick, P.tim);
    return;
  }

  if (kind === 'inn') {
    // Village Gasthof: 2 tall storeys, warm plaster, trim/shutters, shop/tavern ground floor, hanging sign
    const flLong = F.WIN | F.TALL | F.TRIM | F.SHUT | (r(13) < 0.55 ? F.SHOP : F.DOOR) | P.eastFlag;
    const flEnd = F.WIN | F.TALL | F.TRIM | F.SHUT | P.eastFlag;
    K.walls(L, B, -2, plan.H, M.PLASTER, flLong, flEnd, P.wall, P.tim, plan.sb);
    const rf = buildRoofByStyle(K, L, B, plan.H, plan, P, gMat, gCol, gFlags);
    if (plan.dormN > 0 && B >= 6.5) {
      for (let i = 0; i < plan.dormN; i++) {
        const cx = plan.dormN === 1 ? 0 : -L * 0.24 + i * L * 0.48;
        dormer(K, cx, plan.H + 0.4, B / 2 - 0.55, 1.5, 1.35, 1.5, P.roofMat, P.roof, M.PLASTER, P.wall, P.tim, P.eastFlag);
      }
    }
    // Hanging inn sign (Ausleger) on +z street wall: wrought-iron arm + dark gilded-rim sign plate (no text)
    const sx = clamp(L * 0.28, 2.2, 4.5), sy = 3.85, sz = B / 2;
    const iron = K.lin(0x252729), signCol = K.lin(east ? 0x6b5c3e : 0x8f7438);
    K.quad([sx, sy + 0.35, sz], [sx, sy + 0.35, sz + 1.25], [sx, sy + 0.45, sz + 1.25], [sx, sy + 0.45, sz], [0, 0], [1.25, 0], [1.25, 0.1], [0, 0.1], iron, [M.TRIM, 1.25, 0, 0], P.tim);
    K.quad([sx, sy - 0.35, sz + 0.35], [sx, sy - 0.35, sz + 1.15], [sx, sy + 0.3, sz + 1.15], [sx, sy + 0.3, sz + 0.35], [0, 0], [0.8, 0], [0.8, 0.65], [0, 0.65], signCol, [M.TRIM, 0.8, 0, 0], iron);
    const chH = rf.Hr + 0.9;
    K.box(-L * 0.2, plan.H, -B * 0.15, 0.7, chH - plan.H, 0.7, M.BRICK, P.brick, P.tim);
    return;
  }

  if (kind === 'barn') {
    const wallMat = r(13) < 0.72 ? M.PLANKS : M.BRICK;
    const wallCol = wallMat === M.PLANKS ? P.plank : P.brick;
    K.walls(L, B, -2, plan.H, wallMat, F.GATE | F.STABLE | P.eastFlag, F.STABLE | P.eastFlag, wallCol, P.tim, plan.sb);
    const rfMat = east && r(14) < 0.4 ? M.SHEET : P.roofMat;
    const rfCol = rfMat === M.SHEET ? P.sheet : P.roof;
    const gM = wallMat === M.PLANKS ? M.PLANKS : M.SLATE_WALL;
    const gC = wallMat === M.PLANKS ? P.plank : P.slate;
    if (plan.roofStyle === 'halfhip') halfHipRoof(K, L, B, plan.H, plan.pitch, plan.ov, rfMat, rfCol, gM, gC, P.tim, P.eastFlag, 5.4);
    else gableRoof(K, L, B, plan.H, plan.pitch, plan.ov, rfMat, rfCol, gM, gC, P.tim, P.eastFlag, 0, 0, 5.4);
    return;
  }

  if (kind === 'church') {
    // Upper Franconian / Vogtland parish church (20x10 up to 41x22 m): nave, apse, tower with curved baroque cap or pointed spire
    const cWall = K.lin(east ? 0xa8a397 : pick([0xd4ccb9, 0xccc2aa, 0xc7bfb0], r(10)));
    const capCol = K.lin(r(12) < 0.6 ? 0x353a42 : 0x465c52); // dark slate or aged copper patina
    const naveRMat = r(13) < 0.55 ? M.SLATE : M.TILE;
    const naveRCol = naveRMat === M.SLATE ? P.slate : P.roof;
    const tw = clamp(B * 0.44, 4.4, 7.6);
    const apseD = clamp(L * 0.14, 2.5, 4.8);
    const naveL = Math.max(8, L - tw - apseD * 0.5);
    const naveH = clamp(6.6 + B * 0.18, 7.2, 10.2);
    const naveCx = -L / 2 + tw + naveL / 2;
    // Nave walls & roof (14 tris)
    K.walls(naveL, B, -2, naveH, M.STONE_CIVIC, F.WIN | F.TALL | P.eastFlag, F.DOOR | P.eastFlag, cWall, P.tim, 0.7, naveCx, 0);
    const rf = gableRoof(K, naveL, B, naveH, 48, 0.4, naveRMat, naveRCol, M.STONE_CIVIC, cWall, P.tim, P.eastFlag, naveCx, 0, 7.5);
    // Polygonal choir apse on +x end (9 tris)
    const ax0 = naveCx + naveL / 2, ax1 = ax0 + apseD, aw = B * 0.38, aw2 = aw * 0.55, aH = naveH - 0.6;
    K.quad([ax0, -2, aw], [ax1, -2, aw2], [ax1, aH, aw2], [ax0, aH, aw], [0, -2], [apseD, -2], [apseD, aH], [0, aH], cWall, [M.STONE_CIVIC, apseD, F.WIN | F.TALL | P.eastFlag, 0.7], P.tim);
    K.quad([ax1, -2, aw2], [ax1, -2, -aw2], [ax1, aH, -aw2], [ax1, aH, aw2], [0, -2], [aw2 * 2, -2], [aw2 * 2, aH], [0, aH], cWall, [M.STONE_CIVIC, aw2 * 2, F.WIN | F.TALL | P.eastFlag, 0.7], P.tim);
    K.quad([ax1, -2, -aw2], [ax0, -2, -aw], [ax0, aH, -aw], [ax1, aH, -aw2], [0, -2], [apseD, -2], [apseD, aH], [0, aH], cWall, [M.STONE_CIVIC, apseD, F.WIN | F.TALL | P.eastFlag, 0.7], P.tim);
    const aPeak = [ax0, rf.Hr - 1.2, 0];
    K.tri([ax0, aH, aw + 0.25], [ax1 + 0.2, aH, aw2 + 0.2], aPeak, [0, 0], [apseD, 0], [apseD * 0.5, 4], naveRCol, [naveRMat, apseD, 0, 0], P.tim);
    K.tri([ax1 + 0.2, aH, aw2 + 0.2], [ax1 + 0.2, aH, -aw2 - 0.2], aPeak, [0, 0], [aw2 * 2, 0], [aw2, 4], naveRCol, [naveRMat, aw2 * 2, 0, 0], P.tim);
    K.tri([ax1 + 0.2, aH, -aw2 - 0.2], [ax0, aH, -aw - 0.25], aPeak, [0, 0], [apseD, 0], [apseD * 0.5, 4], naveRCol, [naveRMat, apseD, 0, 0], P.tim);
    // West tower shaft with belfry louvers & clock face (8 tris)
    const tx = -L / 2 + tw / 2;
    const towerH = rf.Hr + clamp(5.5 + B * 0.28, 6.0, 10.5);
    K.walls(tw, tw, -2, towerH, M.STONE_CIVIC, F.GATE | F.STAIR | P.eastFlag, F.GATE | F.STAIR | P.eastFlag, cWall, P.tim, towerH - 5.2, tx, 0);
    // Tower top depends on r: baroque Welsche Haube (~88 tris) or pointed Spitzhelm (~24 tris)
    if (r(11) < 0.52) baroqueTowerCap(K, tx, 0, towerH, tw, clamp(tw * 1.95, 9.5, 14.5), M.SLATE, capCol, P.tim);
    else pointedSpire(K, tx, 0, towerH, tw, clamp(tw * 2.25, 11.0, 16.5), M.SLATE, capCol, P.tim);
    return;
  }

  if (kind === 'station') {
    // Small Upper Franconian / Vogtland brick or plaster railway station (Bahnhof) + freight wing + trackside canopy
    const useBrick = r(10) < 0.58;
    const wMat = useBrick ? M.BRICK : M.PLASTER;
    const wCol = useBrick ? P.brick : P.wall;
    const mainL = L * 0.64, wingL = L - mainL;
    const mainCx = -L / 2 + mainL / 2, wingCx = L / 2 - wingL / 2;
    const mainH = 6.6, wingH = 4.0;
    K.walls(mainL, B, -2, mainH, wMat, F.WIN | F.TALL | F.TRIM | F.DOOR | P.eastFlag, F.WIN | F.TALL | P.eastFlag, wCol, P.tim, 0.55, mainCx, 0);
    const rf = r(11) < 0.55
      ? halfHipRoof(K, mainL, B, mainH, 40, 0.5, P.roofMat, P.roof, wMat, wCol, P.tim, P.eastFlag, 4.8, mainCx)
      : gableRoof(K, mainL, B, mainH, 38, 0.5, P.roofMat, P.roof, wMat, wCol, P.tim, P.eastFlag, mainCx, 0, 4.6);
    if (wingL > 2.5) {
      K.walls(wingL, B * 0.86, -2, wingH, wMat, F.GATE | F.WIN | P.eastFlag, F.GATE | P.eastFlag, wCol, P.tim, 0.55, wingCx, 0);
      gableRoof(K, wingL, B * 0.86, wingH, 30, 0.4, P.roofMat, P.roof, wMat, wCol, P.tim, P.eastFlag, wingCx, 0, 2.8);
    }
    // Trackside (-z) and street (+z) platform canopy overhang (2 tris)
    const canD = clamp(B * 0.25, 1.8, 2.8), cy = 3.25;
    K.quad([mainCx - mainL / 2, cy - 0.35, -B / 2 - canD], [mainCx + mainL / 2, cy - 0.35, -B / 2 - canD], [mainCx + mainL / 2, cy, -B / 2], [mainCx - mainL / 2, cy, -B / 2], [0, 0], [mainL, 0], [mainL, canD], [0, canD], P.metal, [M.SHEET, mainL, 0, 0], P.tim);
    K.box(mainCx + mainL * 0.2, mainH, -B * 0.12, 0.7, rf.Hr + 0.9 - mainH, 0.7, M.BRICK, P.brick, P.tim);
    return;
  }

  if (kind === 'works') {
    // Hof / Muenchberg textile mill or workshop: brick, big multi-pane windows, saw-tooth or shallow roof, tall chimney
    const H = clamp(5.2 + (r(10) > 0.5 ? 2.4 : 0), 5.2, 8.0);
    const wCol = K.lin(east ? 0x62433a : pick([0x7c4435, 0x703e32, 0x844b3a], r(10)));
    K.walls(L, B, -2, H, M.BRICK, F.WIN | F.TALL | F.GATE | P.eastFlag, F.WIN | F.TALL | P.eastFlag, wCol, P.tim, 0.5);
    let Hr = H + 2.0;
    if (r(11) < 0.58 && L >= 14) {
      const nBays = clamp(Math.round(L / 7.5), 2, 5);
      const rf = sawtoothRoof(K, L, B, H, nBays, M.SHEET, P.sheet, wCol, P.tim, P.eastFlag);
      Hr = rf.Hr;
    } else {
      const rf = gableRoof(K, L, B, H, 16, 0.35, M.SHEET, P.sheet, M.BRICK, wCol, P.tim, P.eastFlag, 0, 0, 3.0);
      Hr = rf.Hr;
      // Raised clerestory skylight monitor along ridge (10 tris)
      K.box(0, Hr - 0.2, 0, L * 0.62, 1.1, clamp(B * 0.24, 2.0, 3.4), M.TRIM, K.lin(0x3a4850), P.tim);
    }
    // Tall tapered brick factory chimney on ~65% of works
    if (r(12) < 0.65) {
      const chH = clamp(15 + L * 0.22, 15, 23);
      taperedChimney(K, -L * 0.34, -B * 0.28, 0, chH, 2.0, 1.05, wCol, P.tim);
    }
    return;
  }

  if (kind === 'townhall') {
    // Rathaus: gable facing the square (+z), clock on front gable, roof ridge turret (Dachreiter)
    const thCol = K.lin(east ? 0x9f998d : pick([0xd4c29a, 0xcab08d, 0xc9c1b0], r(10)));
    const H = 6.8 + (L > 20 ? 2.8 : 0);
    K.walls(L, B, -2, H, M.PLASTER, F.WIN | F.TALL | F.TRIM | F.DOOR | P.eastFlag, F.WIN | F.TALL | F.TRIM | P.eastFlag, thCol, P.tim, 0.65);
    // Ridge along z so the main gable faces +z (the market square) with a civic clock face
    const rf = crossGableRoof(K, L, B, H, 45, 0.45, P.roofMat, P.roof, M.STONE_CIVIC, thCol, P.tim, F.STAIR | P.eastFlag, P.eastFlag, 6.2);
    // Projecting front civic stone balcony / portal hood on +z (10 tris)
    const bw = clamp(L * 0.28, 3.2, 5.2);
    K.box(0, 3.35, B / 2 + 0.55, bw, 0.45, 1.1, M.TRIM, P.stone, P.tim);
    // Roof ridge turret (Dachreiter: square shaft + 8-sided bell cupola, 32 tris)
    const turW = clamp(L * 0.14, 1.9, 2.8), turH = 3.2;
    K.walls(turW, turW, rf.Hr - 0.8, rf.Hr + turH, M.SLATE_WALL, F.GATE | P.eastFlag, F.GATE | P.eastFlag, P.slate, P.tim, rf.Hr - 0.8, 0, B * 0.12);
    baroqueTowerCap(K, 0, B * 0.12, rf.Hr + turH, turW, turW * 1.65, M.SLATE, K.lin(0x3a4745), P.tim);
    return;
  }

  if (kind === 'school') {
    // Long civic schoolhouse (Schule): 2-3 tall storeys, tall classroom windows, central entrance bay (Mittelrisalit)
    const storeys = L > 26 || r(10) > 0.5 ? 3 : 2;
    const sh = 3.25, H = 0.7 + storeys * sh;
    const sCol = K.lin(east ? 0x9a968c : pick([0xcfc5b0, 0xc6bba4, 0xc4beb2], r(10)));
    K.walls(L, B, -2, H, M.PLASTER, F.WIN | F.TALL | F.TRIM | F.DOOR | P.eastFlag, F.WIN | F.TALL | P.eastFlag, sCol, P.tim, 0.7);
    const rf = r(11) < 0.6
      ? hipRoof(K, L, B, H, 34, 0.45, P.roofMat, P.roof, P.tim, 4.8)
      : halfHipRoof(K, L, B, H, 36, 0.45, P.roofMat, P.roof, M.PLASTER, sCol, P.tim, P.eastFlag, 4.8);
    // Projecting central entrance bay with triangular pediment (13 tris)
    const rw = clamp(L * 0.24, 4.5, 7.5), rd = 1.0;
    K.walls(rw, rd, -2, H + 0.4, M.PLASTER, F.WIN | F.TALL | F.TRIM | F.DOOR | P.eastFlag, P.eastFlag, sCol, P.tim, 0.7, 0, B / 2 + rd / 2);
    const pedH = H + 0.4 + Math.min(rw * 0.3, 2.0), zf = B / 2 + rd;
    K.tri([-rw / 2, H + 0.4, zf], [rw / 2, H + 0.4, zf], [0, pedH, zf], [0, 0], [rw, 0], [rw / 2, pedH - H], sCol, [M.PLASTER, rw, P.eastFlag, 0], P.tim);
    K.quad([-rw / 2 - 0.2, H + 0.3, zf + 0.2], [-rw / 2 - 0.2, H + 0.3, B / 2 - 0.4], [0, pedH, B / 2 - 0.4], [0, pedH, zf + 0.2], [0, 0], [rd + 0.6, 0], [rd + 0.6, rw * 0.6], [0, rw * 0.6], P.roof, [P.roofMat, rd + 0.6, 0, 0], P.tim);
    K.quad([rw / 2 + 0.2, H + 0.3, B / 2 - 0.4], [rw / 2 + 0.2, H + 0.3, zf + 0.2], [0, pedH, zf + 0.2], [0, pedH, B / 2 - 0.4], [0, 0], [rd + 0.6, 0], [rd + 0.6, rw * 0.6], [0, rw * 0.6], P.roof, [P.roofMat, rd + 0.6, 0, 0], P.tim);
    K.box(L * 0.28, H, -B * 0.14, 0.75, rf.Hr + 0.9 - H, 0.75, M.BRICK, P.brick, P.tim);
    return;
  }

  if (kind === 'fire') {
    // UNSURE: exact hose tower proportions and red/green bay door colors for small 1985 Upper Franconia fire stations
    // Small fire station (Feuerwehrhaus): vehicle bay hall + tall square hose-drying tower (Schlauchturm)
    const hallH = 4.6, tw = clamp(Math.min(L, B) * 0.28, 2.5, 3.4);
    const fMat = r(10) < 0.45 ? M.BRICK : M.PLASTER;
    const fCol = fMat === M.BRICK ? P.brick : P.wall;
    const bayCol = K.lin(east ? 0x5c2c26 : 0x7c2b24); // muted fire-station bay door accent in vTimber
    K.walls(L, B, -2, hallH, fMat, F.GATE | F.STABLE | P.eastFlag, F.WIN | P.eastFlag, fCol, bayCol, 0.45);
    gableRoof(K, L, B, hallH, 30, 0.35, P.roofMat, P.roof, fMat, fCol, P.tim, P.eastFlag, 0, 0, 3.2);
    // Hose drying tower at right-rear corner (+x, -z)
    const tx = L / 2 - tw / 2 - 0.3, tz = -B / 2 + tw / 2 + 0.3, towerH = 11.8;
    const tMat = r(11) < 0.5 ? M.SLATE_WALL : fMat;
    const tCol = tMat === M.SLATE_WALL ? P.slate : fCol;
    K.walls(tw, tw, -2, towerH, tMat, F.STABLE | P.eastFlag, F.STABLE | P.eastFlag, tCol, P.tim, 0.45, tx, tz);
    // 4-sided pyramid cap on hose tower (4 tris)
    const hw = tw / 2 + 0.25, apex = [tx, towerH + 2.2, tz], sl = Math.hypot(hw, 2.2);
    for (const [a, b] of [[[-hw, hw], [hw, hw]], [[hw, hw], [hw, -hw]], [[hw, -hw], [-hw, -hw]], [[-hw, -hw], [-hw, hw]]]) {
      K.tri([tx + a[0], towerH, tz + a[1]], [tx + b[0], towerH, tz + b[1]], apex, [0, 0], [hw * 2, 0], [hw, sl], P.roof, [P.roofMat, hw * 2, 0, 0], P.tim);
    }
    return;
  }

  if (kind === 'lpg') {
    // Long low East German LPG collective farm barn (Typenstall): grey roughcast/prefab walls, shallow Welleternit roof, ridge vents
    const H = clamp(3.3 + B * 0.05, 3.4, 4.2);
    const lpgWall = K.lin(pick([0x96938a, 0x8c8981, 0x9e9a90], r(10)));
    const lpgRoof = K.lin(pick([0x737672, 0x696c68, 0x7a7c78], r(11)));
    K.walls(L, B, -2, H, M.PLASTER, F.STABLE | F.GATE | F.EAST, F.GATE | F.EAST, lpgWall, P.tim, 0.35);
    const rf = gableRoof(K, L, B, H, 15, 0.4, M.SHEET, lpgRoof, M.PLASTER, lpgWall, P.tim, F.EAST, 0, 0, 2.6);
    // 2 to 3 ridge exhaust ventilation cowls (10 tris each)
    const nV = L > 26 ? 3 : 2;
    for (let i = 0; i < nV; i++) {
      const vx = -L * 0.32 + (i / (nV - 1)) * L * 0.64;
      K.box(vx, rf.Hr - 0.15, 0, 1.3, 0.85, 1.1, M.SHEET, P.metal, P.tim);
    }
    return;
  }

  if (kind === 'post') {
    // Bundeswehr Fernmeldesektor F listening tower on Grosser Kornberg (1976-1994). Footprint 12 x 12 m, shell <= 420 tris.
    // UNSURE: exact deck count and radome diameter ratio on the 1985 Grosser Kornberg tower (3 circular decks + geodesic white radome used)
    const conc = K.lin(0x9b9991), concD = K.lin(0x7c7a72), radome = K.lin(0xc7c6be);
    const minD = Math.min(L, B), rShaft = clamp(minD * 0.21, 1.4, 2.6);
    // Concrete operations base block (10 tris)
    K.box(0, -2, 0, L * 0.84, 6.2, B * 0.84, M.STONE_CIVIC, concD, P.tim);
    // Tall 10-sided concrete shaft (y = 4.2 .. 25.5 m, 20 tris)
    polyRing(K, 0, 0, 10, 4.2, rShaft * 1.06, 25.5, rShaft * 0.94, M.STONE_CIVIC, conc, P.tim);
    // 3 cantilevered circular antenna/equipment decks (3 x 40 = 120 tris)
    for (const [dy, dr] of [[15.5, rShaft * 1.85], [19.8, rShaft * 1.95], [24.2, rShaft * 1.80]]) {
      polyRing(K, 0, 0, 10, dy - 0.55, rShaft * 0.98, dy, dr, M.STONE_CIVIC, concD, P.tim);
      polyRing(K, 0, 0, 10, dy, dr, dy + 0.45, dr, M.STONE_CIVIC, conc, P.tim);
      // Deck top cap (fan = 8 tris)
      for (let i = 1; i < 9; i++) {
        const a0 = Math.PI / 10, a1 = (i / 10) * Math.PI * 2 + a0, a2 = ((i + 1) / 10) * Math.PI * 2 + a0;
        K.tri([Math.cos(a0) * dr, dy + 0.45, Math.sin(a0) * dr], [Math.cos(a2) * dr, dy + 0.45, Math.sin(a2) * dr], [Math.cos(a1) * dr, dy + 0.45, Math.sin(a1) * dr], [0, 0], [dr, 0], [dr, dr], concD, [M.TRIM, dr, 0, 0], P.tim);
      }
    }
    // Upper receiver drum (y = 25.5 .. 28.6 m, 20 tris)
    const rDrum = rShaft * 1.32;
    polyRing(K, 0, 0, 10, 25.5, rDrum, 28.6, rDrum, M.STONE_CIVIC, conc, P.tim);
    // Off-white geodesic radome sphere crowning the tower (y = 28.6 .. 34.4 m, 50 tris)
    polyRing(K, 0, 0, 10, 28.6, rDrum * 0.92, 30.6, rDrum * 1.16, M.TRIM, radome, P.tim);
    polyRing(K, 0, 0, 10, 30.6, rDrum * 1.16, 32.8, rDrum * 0.84, M.TRIM, radome, P.tim);
    polyRing(K, 0, 0, 10, 32.8, rDrum * 0.84, 34.4, 0, M.TRIM, radome, P.tim);
    // Top lightning / UHF mast (10 tris)
    K.box(0, 34.3, 0, 0.14, 4.2, 0.14, M.TRIM, P.metal, P.tim);
    return;
  }

  if (kind === 'airtower') {
    // Small control tower at Hof airfield (7 x 7 m): glazed cab, aerials, windsock on roof. Shell <= 160 tris.
    // UNSURE: exact 1985 Hof airfield control tower cab height and plaster tint (muted off-white concrete + dark green-grey cab used)
    const towerCol = K.lin(0xbfbba9), cabTrim = K.lin(0x4b5357), glass = K.lin(0x1f2b32);
    const sw = L * 0.72, sd = B * 0.72, sh = 9.2;
    K.walls(sw, sd, -2, sh, M.PLASTER, F.WIN | F.DOOR | P.eastFlag, F.WIN | P.eastFlag, towerCol, P.tim, 0.45);
    // Cantilevered control cab apron (10 tris)
    K.box(0, sh, 0, L * 0.94, 0.95, B * 0.94, M.TRIM, cabTrim, P.tim);
    // Outward-flared glazed control cabin (8 tris)
    const w0 = L * 0.44, d0 = B * 0.44, w1 = L * 0.49, d1 = B * 0.49, y0 = sh + 0.95, y1 = sh + 2.95;
    K.quad([-w0, y0, d0], [w0, y0, d0], [w1, y1, d1], [-w1, y1, d1], [0, 0], [L, 0], [L, 2], [0, 2], glass, [M.TRIM, L, 0, 0], P.tim);
    K.quad([w0, y0, -d0], [-w0, y0, -d0], [-w1, y1, -d1], [w1, y1, -d1], [0, 0], [L, 0], [L, 2], [0, 2], glass, [M.TRIM, L, 0, 0], P.tim);
    K.quad([w0, y0, d0], [w0, y0, -d0], [w1, y1, -d1], [w1, y1, d1], [0, 0], [B, 0], [B, 2], [0, 2], glass, [M.TRIM, B, 0, 0], P.tim);
    K.quad([-w0, y0, -d0], [-w0, y0, d0], [-w1, y1, d1], [-w1, y1, -d1], [0, 0], [B, 0], [B, 2], [0, 2], glass, [M.TRIM, B, 0, 0], P.tim);
    // Overhanging flat cab roof (10 tris)
    K.box(0, y1, 0, L * 1.04, 0.35, B * 1.04, M.TRIM, cabTrim, P.tim);
    // Roof aerial mast (10 tris) + windsock pole & muted orange/white tapered sock (22 tris)
    K.box(-L * 0.25, y1 + 0.35, -B * 0.22, 0.1, 3.4, 0.1, M.TRIM, P.metal, P.tim);
    const wx = L * 0.28, wz = B * 0.22, wy = y1 + 0.35;
    K.box(wx, wy, wz, 0.08, 2.2, 0.08, M.TRIM, P.metal, P.tim);
    // Windsock pointing along +x (2 striped tapered 4-sided segments = 16 tris)
    const wsO = K.lin(0xa85232), wsW = K.lin(0xc7c3b6);
    const sockSeg = (x0, x1, r0, r1, col) => {
      const cy = wy + 2.05;
      for (let i = 0; i < 4; i++) {
        const a0 = (i / 4) * Math.PI * 2, a1 = ((i + 1) / 4) * Math.PI * 2;
        K.quad(
          [x0, cy + Math.cos(a0) * r0, wz + Math.sin(a0) * r0],
          [x1, cy + Math.cos(a0) * r1, wz + Math.sin(a0) * r1],
          [x1, cy + Math.cos(a1) * r1, wz + Math.sin(a1) * r1],
          [x0, cy + Math.cos(a1) * r0, wz + Math.sin(a1) * r0],
          [0, 0], [1, 0], [1, 1], [0, 1], col, [M.TRIM, 1, 0, 0], P.tim
        );
      }
    };
    sockSeg(wx + 0.12, wx + 0.85, 0.22, 0.16, wsO);
    sockSeg(wx + 0.85, wx + 1.55, 0.16, 0.10, wsW);
    return;
  }

  if (kind === 'hangar') {
    // Airfield hangar (16 x 16 m up to 62 x 36 m): curved/shallow roof, big sliding doors on +z, skylights, side offices. Shell <= 120 tris.
    const hasOffice = L >= 18;
    const offL = hasOffice ? clamp(L * 0.16, 3.0, 7.0) : 0;
    const mainL = L - offL;
    const mainCx = offL * 0.5;
    const H = clamp(5.8 + B * 0.12, 6.0, 10.2);
    const hWall = K.lin(east ? 0x767973 : 0x868a86), doorCol = K.lin(0x4b5154), roofCol = K.lin(0x5d6264);
    // Main hangar walls (8 tris) + big recessed sliding door leaves on +z (4 tris)
    K.walls(mainL, B, -2, H, M.SHEET, P.eastFlag, P.eastFlag, hWall, P.tim, 0.4, mainCx, 0);
    const dw = mainL * 0.84, dh = H - 0.8;
    K.quad([mainCx - dw / 2, 0, B / 2 + 0.06], [mainCx + dw / 2, 0, B / 2 + 0.06], [mainCx + dw / 2, dh, B / 2 + 0.06], [mainCx - dw / 2, dh, B / 2 + 0.06], [0, 0], [dw, 0], [dw, dh], [0, dh], doorCol, [M.SHEET, dw, 0, 0], P.tim);
    // 4-segment curved bowstring arch roof (or shallow gable) along X (16 tris) + 2 skylight strips (4 tris)
    const archH = clamp(B * 0.16, 2.0, 4.8);
    const x0 = mainCx - mainL / 2 - 0.3, x1 = mainCx + mainL / 2 + 0.3;
    const zPts = [-B / 2 - 0.3, -B * 0.25, 0, B * 0.25, B / 2 + 0.3];
    const yPts = [H - 0.1, H + archH * 0.72, H + archH, H + archH * 0.72, H - 0.1];
    for (let i = 0; i < 4; i++) {
      K.quad([x0, yPts[i + 1], zPts[i + 1]], [x1, yPts[i + 1], zPts[i + 1]], [x1, yPts[i], zPts[i]], [x0, yPts[i], zPts[i]], [0, 0], [mainL, 0], [mainL, B * 0.26], [0, B * 0.26], roofCol, [M.SHEET, mainL, 0, 0], P.tim);
      // End gable fill triangles on +x and -x (8 tris total)
      K.tri([mainCx + mainL / 2, H, zPts[i + 1]], [mainCx + mainL / 2, H, zPts[i]], [mainCx + mainL / 2, yPts[i + 1], zPts[i + 1]], [0, 0], [1, 0], [1, 1], hWall, [M.SHEET, B, 0, 0], P.tim);
      K.tri([mainCx - mainL / 2, H, zPts[i]], [mainCx - mainL / 2, H, zPts[i + 1]], [mainCx - mainL / 2, yPts[i + 1], zPts[i + 1]], [0, 0], [1, 0], [1, 1], hWall, [M.SHEET, B, 0, 0], P.tim);
    }
    // Two translucent skylight bands along the upper arch (4 tris)
    const skyCol = K.lin(0x8899a0);
    K.quad([mainCx - mainL * 0.38, yPts[2] - 0.04, 0.3], [mainCx + mainL * 0.38, yPts[2] - 0.04, 0.3], [mainCx + mainL * 0.38, yPts[1] + 0.18, B * 0.22], [mainCx - mainL * 0.38, yPts[1] + 0.18, B * 0.22], [0, 0], [mainL, 0], [mainL, 2], [0, 2], skyCol, [M.TRIM, mainL, 0, 0], P.tim);
    K.quad([mainCx + mainL * 0.38, yPts[2] - 0.04, -0.3], [mainCx - mainL * 0.38, yPts[2] - 0.04, -0.3], [mainCx - mainL * 0.38, yPts[1] + 0.18, -B * 0.22], [mainCx + mainL * 0.38, yPts[1] + 0.18, -B * 0.22], [0, 0], [mainL, 0], [mainL, 2], [0, 2], skyCol, [M.TRIM, mainL, 0, 0], P.tim);
    // Side office lean-to wing on -x (10 tris)
    if (hasOffice) {
      const ocx = -L / 2 + offL / 2;
      K.walls(offL, B * 0.86, -2, 3.6, M.PLASTER, F.WIN | F.DOOR | P.eastFlag, F.WIN | P.eastFlag, P.wall, P.tim, 0.4, ocx, 0);
      K.quad([ocx - offL / 2, 3.6, B * 0.43], [ocx + offL / 2, 3.6, B * 0.43], [ocx + offL / 2, 3.85, -B * 0.43], [ocx - offL / 2, 3.85, -B * 0.43], [0, 0], [offL, 0], [offL, B], [0, B], roofCol, [M.SHEET, offL, 0, 0], P.tim);
    }
    return;
  }

  if (kind === 'filling_station') {
    // 1970s filling station (14 x 9 m): kiosk, cantilevered flat canopy (no brand names), 2 pumps. Shell <= 90 tris.
    const kL = L * 0.34, kB = B * 0.62, kCx = -L / 2 + kL / 2, kCz = -B * 0.12;
    const cL = L * 0.64, cB = B * 0.74, cCx = L / 2 - cL / 2, cCz = B * 0.08;
    const fasciaCol = K.lin(east ? 0x627060 : pick([0x5a6e7c, 0x8a6d3b, 0x7c4a3e], r(10))); // muted 1970s band, no brand names
    const canCol = K.lin(0xbbb8ae);
    // Kiosk with shop window & flat roof (10 tris)
    K.walls(kL, kB, -2, 3.2, M.PLASTER, F.SHOP | F.WIN | P.eastFlag, F.WIN | P.eastFlag, P.wall, P.tim, 0.35, kCx, kCz);
    K.quad([kCx - kL / 2 - 0.15, 3.2, kCz + kB / 2 + 0.15], [kCx + kL / 2 + 0.15, 3.2, kCz + kB / 2 + 0.15], [kCx + kL / 2 + 0.15, 3.2, kCz - kB / 2 - 0.15], [kCx - kL / 2 - 0.15, 3.2, kCz - kB / 2 - 0.15], [0, 0], [kL, 0], [kL, kB], [0, kB], P.metal, [M.TRIM, kL, 0, 0], P.tim);
    // Cantilevered canopy slab (10 tris) + colored fascia trim band (8 tris)
    K.box(cCx, 3.95, cCz, cL, 0.42, cB, M.TRIM, canCol, P.tim);
    K.walls(cL + 0.06, cB + 0.06, 4.18, 4.44, M.TRIM, 0, 0, fasciaCol, P.tim, 4.18, cCx, cCz);
    // 2 steel canopy columns (20 tris)
    K.box(cCx - cL * 0.26, -0.5, cCz, 0.28, 4.5, 0.28, M.TRIM, P.metal, P.tim);
    K.box(cCx + cL * 0.26, -0.5, cCz, 0.28, 4.5, 0.28, M.TRIM, P.metal, P.tim);
    // Concrete pump island curb (10 tris) + 2 boxy 1970s fuel pumps (20 tris) -> 78 tris total
    K.box(cCx, -0.2, cCz, cL * 0.72, 0.38, 1.05, M.TRIM, P.stone, P.tim);
    K.box(cCx - cL * 0.14, 0.18, cCz, 0.65, 1.42, 0.44, M.TRIM, fasciaCol, P.tim);
    K.box(cCx + cL * 0.14, 0.18, cCz, 0.65, 1.42, 0.44, M.TRIM, fasciaCol, P.tim);
    return;
  }

  if (kind === 'silo') {
    // Farm grain / silage silo pair with inclined conveyor (9 x 6 m). Shell <= 110 tris.
    const rad = clamp(Math.min(L * 0.21, B * 0.42), 1.0, 3.2);
    const H = clamp(8.5 + B * 0.45, 9.0, 14.0);
    const sx = Math.min(L * 0.25, rad * 1.18);
    const siloCol = K.lin(east ? 0x82847e : pick([0x8b8e88, 0x5c6b5c, 0x7a7e78], r(10)));
    const capCol = K.lin(0x636769);
    // Concrete plinth base (10 tris)
    K.box(0, -2, 0, L * 0.92, 2.35, B * 0.84, M.TRIM, P.stone, P.tim);
    // Two 8-sided cylindrical silos + conical caps (2 x (16 + 8) = 48 tris)
    for (const cx of [-sx, sx]) {
      polyRing(K, cx, 0, 8, 0.35, rad, H, rad, M.SHEET, siloCol, P.tim);
      polyRing(K, cx, 0, 8, H, rad * 1.06, H + rad * 0.78, 0, M.SHEET, capCol, P.tim);
    }
    // Top cross-bridge conveyor housing between silo peaks (10 tris)
    K.box(0, H + rad * 0.55, 0, sx * 2.1, 0.72, 0.78, M.SHEET, P.metal, P.tim);
    // Inclined grain elevator / auger chute rising to silo top (20 tris)
    K.box(sx + rad * 0.85, 0.35, 0, 0.62, H + rad * 0.7, 0.62, M.SHEET, P.metal, P.tim);
    K.box(sx + rad * 0.42, H + rad * 0.55, 0, rad * 0.95, 0.55, 0.58, M.SHEET, P.metal, P.tim);
    return;
  }

  // shed
  const sMat = r(13) < 0.6 ? M.PLANKS : r(13) < 0.85 ? M.PLASTER : M.SHEET;
  const sCol = sMat === M.PLANKS ? P.plank : sMat === M.SHEET ? P.sheet : P.wall;
  const rfMat = r(14) < 0.55 ? M.SHEET : P.roofMat;
  const rfCol = rfMat === M.SHEET ? P.sheet : P.roof;
  K.walls(L, B, -2, plan.H, sMat, F.DOOR | P.eastFlag, P.eastFlag, sCol, P.tim, plan.sb);
  if (plan.roofStyle === 'mono') monoRoof(K, L, B, plan.H, plan.H + clamp(B * 0.22, 0.7, 1.4), plan.ov, rfMat, rfCol, sMat, sCol, P.tim);
  else gableRoof(K, L, B, plan.H, plan.pitch, plan.ov, rfMat, rfCol, sMat, sCol, P.tim, P.eastFlag, 0, 0, 2.2);
}

// Extras: added on top of shell for the nearest ~12 buildings. Limit 450 tris per building.
// Never changes the outer silhouette of the shell.
export function buildExtras(K, o) {
  const { kind, L, B, r, east } = o;
  const P = palette(K, o);
  const metal = P.metal, stone = P.stone, dark = P.tim;

  // Job 2 landmark and work building extras
  if (kind === 'church') {
    const tw = clamp(B * 0.44, 4.4, 7.6), apseD = clamp(L * 0.14, 2.5, 4.8);
    const naveL = Math.max(8, L - tw - apseD * 0.5), naveH = clamp(6.6 + B * 0.18, 7.2, 10.2);
    const naveCx = -L / 2 + tw + naveL / 2, tx = -L / 2 + tw / 2;
    const { rise } = roofRise(B, 48, 7.5);
    const towerH = naveH + rise + clamp(5.5 + B * 0.28, 6.0, 10.5);
    const capH = r(11) < 0.52 ? clamp(tw * 1.95, 9.5, 14.5) : clamp(tw * 2.25, 11.0, 16.5);
    // Nave buttresses (up to 4 pairs = 80 tris)
    const nB = clamp(Math.floor(naveL / 5.5), 2, 4);
    for (let i = 0; i < nB; i++) {
      const bx = naveCx - naveL * 0.36 + (i / Math.max(1, nB - 1)) * naveL * 0.72;
      K.box(bx, 0, B / 2 + 0.25, 0.55, naveH - 1.0, 0.5, M.TRIM, stone, dark);
      K.box(bx, 0, -B / 2 - 0.25, 0.55, naveH - 1.0, 0.5, M.TRIM, stone, dark);
    }
    // Portal steps + tower cross finial (40 tris)
    K.box(tx, 0, tw / 2 + 0.55, 2.4, 0.45, 1.1, M.TRIM, stone, dark);
    const yCross = towerH + capH;
    K.box(tx, yCross - 0.1, 0, 0.12, 1.8, 0.12, M.TRIM, metal, dark);
    K.box(tx, yCross + 1.0, 0, 0.9, 0.12, 0.12, M.TRIM, metal, dark);
    // Nave gutters (20 tris)
    K.box(naveCx, naveH - 0.45, B / 2 + 0.44, naveL + 0.8, 0.14, 0.16, M.TRIM, metal, dark);
    K.box(naveCx, naveH - 0.45, -B / 2 - 0.44, naveL + 0.8, 0.14, 0.16, M.TRIM, metal, dark);
    return;
  }
  if (kind === 'station') {
    const mainL = L * 0.64, mainCx = -L / 2 + mainL / 2, canD = clamp(B * 0.25, 1.8, 2.8);
    // Trackside canopy iron posts (3-4 posts = 40 tris) + street steps & bench
    const nP = clamp(Math.floor(mainL / 3.8), 2, 4);
    for (let i = 0; i < nP; i++) {
      const px = mainCx - mainL * 0.42 + (i / (nP - 1)) * mainL * 0.84;
      K.box(px, 0, -B / 2 - canD + 0.25, 0.16, 2.95, 0.16, M.TRIM, metal, dark);
    }
    K.box(mainCx, 0, B / 2 + 0.45, 2.2, 0.4, 0.9, M.TRIM, stone, dark);
    K.box(mainCx, 0, -B / 2 - 0.45, mainL, 0.35, 0.9, M.TRIM, stone, dark); // platform curb
    K.box(mainCx, 6.25, B / 2 + 0.54, mainL + 0.9, 0.14, 0.14, M.TRIM, metal, dark);
    return;
  }
  if (kind === 'works') {
    // Loading dock + corner downpipes (50 tris)
    K.box(0, 0, B / 2 + 0.75, clamp(L * 0.32, 4.0, 9.0), 0.95, 1.5, M.TRIM, stone, dark);
    K.box(L / 2 + 0.1, 0, B / 2 + 0.1, 0.16, 5.2, 0.16, M.TRIM, metal, dark);
    K.box(-L / 2 - 0.1, 0, B / 2 + 0.1, 0.16, 5.2, 0.16, M.TRIM, metal, dark);
    return;
  }
  if (kind === 'townhall') {
    const bw = clamp(L * 0.28, 3.2, 5.2);
    // Civic entrance steps + balcony railing + corner downpipes (~80 tris)
    K.box(0, 0, B / 2 + 0.65, bw + 0.8, 0.3, 1.3, M.TRIM, stone, dark);
    K.box(0, 0.3, B / 2 + 0.4, bw + 0.2, 0.3, 0.8, M.TRIM, stone, dark);
    K.box(0, 4.55, B / 2 + 1.05, bw, 0.1, 0.1, M.TRIM, metal, dark);
    K.box(-bw / 2 + 0.08, 3.8, B / 2 + 0.6, 0.1, 0.8, 0.95, M.TRIM, metal, dark);
    K.box(bw / 2 - 0.08, 3.8, B / 2 + 0.6, 0.1, 0.8, 0.95, M.TRIM, metal, dark);
    K.box(L / 2 + 0.1, 0, B / 2 + 0.1, 0.14, 6.6, 0.14, M.TRIM, metal, dark);
    K.box(-L / 2 - 0.1, 0, B / 2 + 0.1, 0.14, 6.6, 0.14, M.TRIM, metal, dark);
    return;
  }
  if (kind === 'school') {
    const rw = clamp(L * 0.24, 4.5, 7.5);
    K.box(0, 0, B / 2 + 1.5, rw * 0.6, 0.35, 1.0, M.TRIM, stone, dark);
    K.box(0, 0.35, B / 2 + 1.25, rw * 0.52, 0.35, 0.55, M.TRIM, stone, dark);
    K.box(L / 2 + 0.1, 0, B / 2 + 0.1, 0.14, 7.0, 0.14, M.TRIM, metal, dark);
    K.box(-L / 2 - 0.1, 0, -B / 2 - 0.1, 0.14, 7.0, 0.14, M.TRIM, metal, dark);
    return;
  }
  if (kind === 'fire') {
    // Apron curb + gutter + hose tower cornice (50 tris)
    K.box(0, 4.35, B / 2 + 0.4, L + 0.7, 0.14, 0.14, M.TRIM, metal, dark);
    K.box(L / 2 + 0.08, 0, B / 2 + 0.08, 0.12, 4.4, 0.12, M.TRIM, metal, dark);
    K.box(-L / 2 - 0.08, 0, B / 2 + 0.08, 0.12, 4.4, 0.12, M.TRIM, metal, dark);
    return;
  }
  if (kind === 'lpg') {
    const H = clamp(3.3 + B * 0.05, 3.4, 4.2);
    // Sliding door rail + gutters (40 tris)
    K.box(0, H - 0.25, B / 2 + 0.44, L + 0.8, 0.14, 0.14, M.TRIM, metal, dark);
    K.box(0, H - 0.25, -B / 2 - 0.44, L + 0.8, 0.14, 0.14, M.TRIM, metal, dark);
    K.box(0, 3.15, B / 2 + 0.08, 7.2, 0.12, 0.12, M.TRIM, metal, dark);
    return;
  }

  if (kind === 'post') {
    // Extras for Grosser Kornberg listening tower (<= 450 tris): deck railings, microwave dishes, dipole aerials, entry steps
    const minD = Math.min(L, B), rShaft = clamp(minD * 0.21, 1.4, 2.6);
    const dishCol = K.lin(0xb7b5ad);
    // Deck safety railings on all 3 decks (3 x 20 = 60 tris)
    for (const [dy, dr] of [[15.5, rShaft * 1.85], [19.8, rShaft * 1.95], [24.2, rShaft * 1.80]]) {
      polyRing(K, 0, 0, 10, dy + 1.22, dr, dy + 1.32, dr, M.TRIM, metal, dark);
    }
    // 4 directional microwave drum dishes on middle & upper decks (4 x 20 = 80 tris)
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.35;
      const dy = i % 2 === 0 ? 20.6 : 25.0, dr = rShaft * 1.72;
      const dx = Math.cos(a) * dr, dz = Math.sin(a) * dr;
      K.box(dx, dy, dz, 0.85, 0.85, 0.85, M.TRIM, dishCol, dark);
      K.box(dx, dy - 0.35, dz, 0.16, 0.65, 0.16, M.TRIM, metal, dark);
    }
    // 4 vertical VHF/UHF log-periodic / dipole masts on lowest & top decks (4 x 20 = 80 tris)
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.8;
      const dy = i < 2 ? 16.0 : 24.7, dr = rShaft * 1.68;
      const dx = Math.cos(a) * dr, dz = Math.sin(a) * dr;
      K.box(dx, dy, dz, 0.08, 3.8, 0.08, M.TRIM, metal, dark);
      K.box(dx, dy + 2.8, dz, 1.2, 0.06, 0.06, M.TRIM, metal, dark);
    }
    // Base entry steps & security porch hood (20 tris)
    K.box(0, 0, B * 0.42 + 0.45, 2.2, 0.35, 0.9, M.TRIM, stone, dark);
    K.box(0, 2.6, B * 0.42 + 0.45, 2.4, 0.14, 0.95, M.TRIM, metal, dark);
    return;
  }

  if (kind === 'airtower') {
    // Extras for Hof airfield control tower (<= 300 tris): cab catwalk rail, window mullions, roof radar/VHF aerials, steps
    const sh = 9.2, y0 = sh + 0.95, y1 = sh + 2.95;
    // Catwalk railing around cab (4 rails x 10 = 40 tris)
    const rx = L * 0.51, rz = B * 0.51;
    K.box(0, y0 + 0.72, rz, L * 1.02, 0.08, 0.08, M.TRIM, metal, dark);
    K.box(0, y0 + 0.72, -rz, L * 1.02, 0.08, 0.08, M.TRIM, metal, dark);
    K.box(rx, y0 + 0.72, 0, 0.08, 0.08, B * 1.02, M.TRIM, metal, dark);
    K.box(-rx, y0 + 0.72, 0, 0.08, 0.08, B * 1.02, M.TRIM, metal, dark);
    // 4 corner cab mullions (40 tris)
    for (const [cx, cz] of [[-L * 0.46, B * 0.46], [L * 0.46, B * 0.46], [L * 0.46, -B * 0.46], [-L * 0.46, -B * 0.46]]) {
      K.box(cx, y0, cz, 0.1, 2.0, 0.1, M.TRIM, metal, dark);
    }
    // Roof anemometer, radar bar, VHF crossbars, base steps (50 tris)
    K.box(-L * 0.25, y1 + 3.2, -B * 0.22, 1.2, 0.06, 0.06, M.TRIM, metal, dark);
    K.box(-L * 0.25, y1 + 2.6, -B * 0.22, 0.06, 0.06, 1.0, M.TRIM, metal, dark);
    K.box(0, y1 + 0.35, 0, 0.24, 0.9, 0.24, M.TRIM, metal, dark);
    K.box(0, y1 + 1.25, 0, 1.4, 0.16, 0.16, M.TRIM, K.lin(0xbab7ad), dark);
    K.box(0, 0, B * 0.36 + 0.45, 1.8, 0.35, 0.9, M.TRIM, stone, dark);
    return;
  }

  if (kind === 'hangar') {
    // Extras for airfield hangar (<= 300 tris): sliding door track, door leaf mullions, side buttresses, downpipes
    const hasOffice = L >= 18, offL = hasOffice ? clamp(L * 0.16, 3.0, 7.0) : 0;
    const mainL = L - offL, mainCx = offL * 0.5;
    const H = clamp(5.8 + B * 0.12, 6.0, 10.2), dw = mainL * 0.84, dh = H - 0.8;
    // Top door rail (10 tris) + 5 vertical door leaf dividers (50 tris)
    K.box(mainCx, dh, B / 2 + 0.16, mainL * 0.94, 0.22, 0.24, M.TRIM, metal, dark);
    for (let i = 0; i < 5; i++) {
      const dx = mainCx - dw / 2 + (i / 4) * dw;
      K.box(dx, 0, B / 2 + 0.12, 0.14, dh, 0.12, M.TRIM, metal, dark);
    }
    // 4 exterior steel structural ribs along rear -z wall + 2 corner downpipes (60 tris)
    for (let i = 0; i < 4; i++) {
      const rx = mainCx - mainL * 0.38 + (i / 3) * mainL * 0.76;
      K.box(rx, 0, -B / 2 - 0.14, 0.22, H - 0.2, 0.26, M.TRIM, metal, dark);
    }
    K.box(mainCx + mainL / 2 + 0.1, 0, B / 2 + 0.08, 0.16, H, 0.16, M.TRIM, metal, dark);
    K.box(mainCx - mainL / 2 - 0.1, 0, -B / 2 - 0.08, 0.16, H, 0.16, M.TRIM, metal, dark);
    return;
  }

  if (kind === 'filling_station') {
    // Extras for 1970s filling station (<= 250 tris): pump dials, hoses, protective bollards, oil rack, blank price totem
    const cL = L * 0.64, cCx = L / 2 - cL / 2, cCz = B * 0.08;
    const kL = L * 0.34, kB = B * 0.62, kCx = -L / 2 + kL / 2, kCz = -B * 0.12;
    const dialCol = K.lin(0xccc9be), hoseCol = K.lin(0x252628);
    // Pump white dial faces & black side hoses (40 tris)
    for (const px of [cCx - cL * 0.14, cCx + cL * 0.14]) {
      K.box(px, 1.02, cCz, 0.48, 0.42, 0.48, M.TRIM, dialCol, dark);
      K.box(px + 0.36, 0.55, cCz, 0.08, 0.85, 0.08, M.TRIM, hoseCol, dark);
    }
    // 2 wheel-stop bollards at ends of pump island (20 tris)
    K.box(cCx - cL * 0.34, 0.18, cCz, 0.18, 0.72, 0.18, M.TRIM, K.lin(0x9a8340), dark);
    K.box(cCx + cL * 0.34, 0.18, cCz, 0.18, 0.72, 0.18, M.TRIM, K.lin(0x9a8340), dark);
    // Blank roadside price sign pylon (no brand names, 20 tris)
    K.box(cCx + cL * 0.44, 0, cCz + B * 0.32, 0.16, 3.6, 0.16, M.TRIM, metal, dark);
    K.box(cCx + cL * 0.44, 2.0, cCz + B * 0.32, 1.1, 1.5, 0.22, M.TRIM, dialCol, dark);
    // Kiosk doorstep + outdoor oil display rack (20 tris)
    K.box(kCx, 0, kCz + kB / 2 + 0.35, 1.4, 0.22, 0.7, M.TRIM, stone, dark);
    K.box(kCx + kL / 2 + 0.28, 0, kCz + 0.4, 0.45, 1.15, 0.9, M.TRIM, metal, dark);
    return;
  }

  if (kind === 'silo') {
    // Extras for farm silo pair (<= 150 tris): vertical ladder, blower pipe, unloading hopper, steel bands
    const rad = clamp(Math.min(L * 0.21, B * 0.42), 1.0, 3.2);
    const H = clamp(8.5 + B * 0.45, 9.0, 14.0);
    const sx = Math.min(L * 0.25, rad * 1.18);
    // Vertical access ladder rails on front of left silo (20 tris)
    K.box(-sx - 0.18, 0.35, rad + 0.12, 0.06, H - 0.4, 0.06, M.TRIM, metal, dark);
    K.box(-sx + 0.18, 0.35, rad + 0.12, 0.06, H - 0.4, 0.06, M.TRIM, metal, dark);
    // Silo top roof guardrails + blower pipe + unloading chute (40 tris)
    K.box(sx, 0.35, rad + 0.16, 0.18, H - 0.2, 0.18, M.TRIM, metal, dark);
    K.box(-sx, 1.6, -rad - 0.45, 1.1, 1.2, 0.85, M.TRIM, metal, dark);
    K.box(sx, 1.6, -rad - 0.45, 1.1, 1.2, 0.85, M.TRIM, metal, dark);
    K.box(0, H + rad * 0.55 + 0.72, 0.36, sx * 2.0, 0.08, 0.08, M.TRIM, metal, dark);
    return;
  }

  const plan = housePlan(o);
  const { rise, effT } = roofRise(B, plan.pitch, kind === 'barn' ? 5.4 : kind === 'shed' ? 2.2 : 6.2);
  const Hr = plan.roofStyle === 'mansard'
    ? plan.H + clamp(B * 0.24, 1.8, 2.7) + clamp(B * 0.16, 1.1, 2.0)
    : plan.roofStyle === 'mono' ? plan.H + clamp(B * 0.22, 0.7, 1.4)
    : plan.H + rise;
  const He = plan.roofStyle === 'mansard' ? plan.H - 0.2 : plan.H - plan.ov * effT;

  // 1. Eave gutters (front + back) and 2 corner downpipes (~40 tris)
  const gx = L + plan.ov * 2, gz = B / 2 + plan.ov + 0.06;
  K.box(0, He - 0.12, gz, gx, 0.12, 0.14, M.TRIM, metal, dark);
  if (plan.roofStyle !== 'mono') K.box(0, He - 0.12, -gz, gx, 0.12, 0.14, M.TRIM, metal, dark);
  K.box(L / 2 + 0.08, 0, B / 2 + 0.08, 0.11, plan.H - 0.1, 0.11, M.TRIM, metal, dark);
  K.box(-L / 2 - 0.08, 0, -B / 2 - 0.08, 0.11, plan.H - 0.1, 0.11, M.TRIM, metal, dark);

  // 2. Doorsteps & entry canopy on residential buildings (~30 tris)
  if (kind === 'townhouse' || kind === 'inn' || kind === 'villa' || kind === 'block' || kind === 'farmhouse') {
    const dx = kind === 'farmhouse' ? -L / 2 + (L * plan.liveFrac) * 0.5 : 0;
    const dz = B / 2;
    K.box(dx, 0, dz + 0.35, 1.5, 0.24, 0.7, M.TRIM, stone, dark);
    K.box(dx, 0.24, dz + 0.22, 1.35, 0.22, 0.44, M.TRIM, stone, dark);
    if (!plan.shop && !plan.gate) {
      const cy = plan.sb + 2.35;
      K.box(dx, cy, dz + 0.42, 1.75, 0.1, 0.85, M.TRIM, metal, dark);
    }
  } else if (kind === 'settler') {
    const dz = B / 2 + plan.porchD;
    K.box(plan.porchX, 0, dz + 0.32, 1.4, 0.25, 0.65, M.TRIM, stone, dark);
  }

  // 3. Projecting 3D window sills along the +z street front (capped so long buildings stay well under 450 tris)
  if (kind !== 'barn' && kind !== 'shed') {
    const wallLen = kind === 'farmhouse' ? L * plan.liveFrac : L;
    const xStart = kind === 'farmhouse' ? -L / 2 : -L / 2;
    const sp = (kind === 'villa' || kind === 'inn') ? 3.0 : 2.6;
    const nWin = Math.max(1, Math.floor((wallLen - 1.2) / sp) + 1);
    const off = (wallLen - (nWin - 1) * sp) * 0.5;
    const stepX = nWin > 7 ? 2 : 1; // keep sill count <= 14 even on 60m blocks
    const maxSt = Math.min(plan.storeys, 3);
    let sillCount = 0;
    for (let st = 0; st < maxSt; st++) {
      const sy = plan.sb + st * plan.sh + 0.76;
      if (sy > plan.H - 0.5) break;
      for (let i = 0; i < nWin && sillCount < 16; i += stepX) {
        if (st === 0 && (plan.shop || plan.gate || Math.abs(i - Math.floor(nWin * 0.5)) < 0.5)) continue;
        const wx = xStart + off + i * sp;
        K.box(wx, sy, B / 2 + 0.08, 1.18, 0.1, 0.16, M.TRIM, stone, dark);
        sillCount++;
      }
    }
  }

  // 4. Balcony railings on apartment blocks (front + side rail strips: 8 tris per balcony)
  if (kind === 'block') {
    const bw = clamp(L / (plan.balN * 2.4), 2.4, 4.2);
    const floors = plan.storeys >= 3 ? [1, 2] : [1];
    const zf = B / 2 + 1.03, zb = B / 2;
    for (let i = 0; i < plan.balN; i++) {
      const bx = plan.balN === 1 ? 0 : -L * 0.32 + (i / (plan.balN - 1)) * L * 0.64;
      const x0 = bx - bw / 2, x1 = bx + bw / 2;
      for (const fl of floors) {
        const y0 = plan.sb + plan.sh * fl, y1 = y0 + 0.96, ym = y0 + 0.52;
        K.quad([x0, y1 - 0.08, zf], [x1, y1 - 0.08, zf], [x1, y1, zf], [x0, y1, zf], [0, 0], [bw, 0], [bw, 0.08], [0, 0.08], metal, [M.TRIM, bw, 0, 0], dark);
        K.quad([x0, ym - 0.14, zf], [x1, ym - 0.14, zf], [x1, ym + 0.14, zf], [x0, ym + 0.14, zf], [0, 0], [bw, 0], [bw, 0.28], [0, 0.28], metal, [M.TRIM, bw, 0, 0], dark);
        K.quad([x0, y0, zb], [x0, y0, zf], [x0, y1, zf], [x0, y1, zb], [0, 0], [1.03, 0], [1.03, 0.96], [0, 0.96], metal, [M.TRIM, 1.03, 0, 0], dark);
        K.quad([x1, y0, zf], [x1, y0, zb], [x1, y1, zb], [x1, y1, zf], [0, 0], [1.03, 0], [1.03, 0.96], [0, 0.96], metal, [M.TRIM, 1.03, 0, 0], dark);
      }
    }
  }

  // 5. Chimney cap & flue pot + 1985 rooftop VHF/UHF TV aerial (Yagi mast) on residential buildings
  if (kind !== 'barn' && kind !== 'shed') {
    const cx = kind === 'farmhouse' ? -L / 2 + (L * plan.liveFrac) * 0.5
      : kind === 'settler' ? -L * 0.15
      : kind === 'villa' ? -L * 0.22
      : kind === 'inn' ? -L * 0.2
      : kind === 'block' ? L * 0.25 : L * 0.22;
    const cz = kind === 'block' || kind === 'inn' ? -B * 0.15 : kind === 'villa' ? -B * 0.16 : -B * 0.14;
    const chTop = Hr + (kind === 'block' ? 1.0 : kind === 'settler' ? 0.85 : 0.9);
    K.box(cx, chTop, cz, 0.86, 0.1, 0.86, M.TRIM, stone, dark);
    K.box(cx, chTop + 0.1, cz, 0.28, 0.24, 0.28, M.TRIM, P.brick, dark);

    // 1985 TV aerial (mast + VHF/UHF cross-bars, no satellite dishes)
    if (r(21) < 0.78) {
      const ax = -cx * 0.45, az = 0.0;
      const mastH = 2.4 + r(22) * 0.9;
      K.box(ax, Hr - 0.15, az, 0.06, mastH, 0.06, M.TRIM, metal, dark);
      const y1 = Hr + mastH - 0.35;
      K.box(ax, y1, az, 1.15, 0.04, 0.04, M.TRIM, metal, dark);
      K.box(ax - 0.42, y1, az, 0.04, 0.04, 1.05, M.TRIM, metal, dark);
      K.box(ax + 0.35, y1, az, 0.04, 0.04, 0.72, M.TRIM, metal, dark);
    }
  }
}

// ---- Battle damage (Job 1): level 1 = hit (<= 160 tris), level 2 = burnt out (<= 260 tris, church/townhall <= 320) ----

// Slim 3-sided charred beam/rafter between 3D points a and b (6 tris)
function charredBeam(K, a, b, rad, col, tim) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
  const len = Math.hypot(dx, dy, dz) || 1;
  const ux = dx / len, uy = dy / len, uz = dz / len;
  const ax = Math.abs(uy) < 0.9 ? 0 : 1, ay = Math.abs(uy) < 0.9 ? 1 : 0;
  const px = -uz * ay, py = uz * ax, pz = ux * ay - uy * ax;
  const pl = Math.hypot(px, py, pz) || 1;
  const u1 = [px / pl, py / pl, pz / pl];
  const u2 = [uy * u1[2] - uz * u1[1], uz * u1[0] - ux * u1[2], ux * u1[1] - uy * u1[0]];
  const ring = (p) => [0, 1, 2].map((k) => {
    const ang = (k / 3) * Math.PI * 2;
    const c = Math.cos(ang) * rad, s = Math.sin(ang) * rad;
    return [p[0] + u1[0] * c + u2[0] * s, p[1] + u1[1] * c + u2[1] * s, p[2] + u1[2] * c + u2[2] * s];
  });
  const r0 = ring(a), r1 = ring(b);
  for (let i = 0; i < 3; i++) {
    const j = (i + 1) % 3;
    K.quad(r0[i], r0[j], r1[j], r1[i], [0, 0], [rad * 2, 0], [rad * 2, len], [0, len], col, [M.CHARRED, rad * 2, 0, 0], tim);
  }
}

// Irregular faceted rubble heap (6 tris) centered at (cx, cz), base at y0
function rubbleHeap(K, cx, cz, rx, rz, h, y0, col, tim, r, k0) {
  const n = 6, pts = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + r(k0 + i) * 0.35;
    const sc = 0.72 + r(k0 + i + 6) * 0.42;
    pts.push([cx + Math.cos(a) * rx * sc, y0, cz + Math.sin(a) * rz * sc]);
  }
  const apex = [cx + (r(k0 + 13) - 0.5) * rx * 0.35, y0 + h, cz + (r(k0 + 14) - 0.5) * rz * 0.35];
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    K.tri(pts[j], pts[i], apex, [0, 0], [rx, 0], [rx * 0.5, h], col, [M.RUBBLE, rx, 0, 0], tim);
  }
}

// Level-1 walls with one ragged broken corner (14 tris vs 8 tris intact) + dark interior backing + corner rubble
function dmg1Walls(K, L, B, y0, H, mat, flLong, flEnd, col, tim, sb, r, ox = 0, oz = 0) {
  const hx = L / 2, hz = B / 2;
  const cxS = r(70) < 0.5 ? -1 : 1, czS = r(71) < 0.5 ? 1 : -1;
  const nwX = Math.min(L * 0.32, 2.8), nwZ = Math.min(B * 0.34, 2.4);
  const drop = clamp(H * 0.38, 1.3, 2.8);
  const brokenCol = K.lin(0x4b3b34), charCol = K.lin(0x1f1c1a);
  const sides = [
    { a: [-hx, hz], b: [hx, hz], len: L, fl: flLong, brk: czS > 0 ? (cxS < 0 ? 'start' : 'end') : null, nw: nwX },
    { a: [hx, -hz], b: [-hx, -hz], len: L, fl: flLong, brk: czS < 0 ? (cxS > 0 ? 'start' : 'end') : null, nw: nwX },
    { a: [hx, hz], b: [hx, -hz], len: B, fl: flEnd, brk: cxS > 0 ? (czS > 0 ? 'start' : 'end') : null, nw: nwZ },
    { a: [-hx, -hz], b: [-hx, hz], len: B, fl: flEnd, brk: cxS < 0 ? (czS < 0 ? 'start' : 'end') : null, nw: nwZ },
  ];
  for (const s of sides) {
    const ax = ox + s.a[0], az = oz + s.a[1], bx = ox + s.b[0], bz = oz + s.b[1];
    if (!s.brk) {
      K.quad([ax, y0, az], [bx, y0, bz], [bx, H, bz], [ax, H, az], [0, y0], [s.len, y0], [s.len, H], [0, H], col, [mat, s.len, s.fl, sb], tim);
    } else if (s.brk === 'start') {
      const f = clamp(s.nw / s.len, 0.15, 0.45);
      const mx = ax + (bx - ax) * f, mz = az + (bz - az) * f;
      const hb = Math.max(sb + 0.5, H - drop);
      K.quad([ax, y0, az], [mx, y0, mz], [mx, H, mz], [ax, hb, az], [0, y0], [s.len * f, y0], [s.len * f, H], [0, hb], col, [mat, s.len, s.fl, sb], tim);
      K.quad([mx, y0, mz], [bx, y0, bz], [bx, H, bz], [mx, H, mz], [s.len * f, y0], [s.len, y0], [s.len, H], [s.len * f, H], col, [mat, s.len, s.fl, sb], tim);
      // Exposed broken masonry top edge
      K.quad([ax, hb, az], [mx, H, mz], [mx - (bz - az) / s.len * 0.3, H, mz + (bx - ax) / s.len * 0.3], [ax - (bz - az) / s.len * 0.3, hb, az + (bx - ax) / s.len * 0.3], [0, 0], [s.nw, 0], [s.nw, 0.3], [0, 0.3], brokenCol, [M.BROKEN_BRICK, s.nw, 0, 0], tim);
    } else {
      const f = clamp(1 - s.nw / s.len, 0.55, 0.85);
      const mx = ax + (bx - ax) * f, mz = az + (bz - az) * f;
      const hb = Math.max(sb + 0.5, H - drop);
      K.quad([ax, y0, az], [mx, y0, mz], [mx, H, mz], [ax, H, az], [0, y0], [s.len * f, y0], [s.len * f, H], [0, H], col, [mat, s.len, s.fl, sb], tim);
      K.quad([mx, y0, mz], [bx, y0, bz], [bx, hb, bz], [mx, H, mz], [s.len * f, y0], [s.len, y0], [s.len, hb], [s.len * f, H], col, [mat, s.len, s.fl, sb], tim);
      K.quad([mx, H, mz], [bx, hb, bz], [bx - (bz - az) / s.len * 0.3, hb, bz + (bx - ax) / s.len * 0.3], [mx - (bz - az) / s.len * 0.3, H, mz + (bx - ax) / s.len * 0.3], [0, 0], [s.nw, 0], [s.nw, 0.3], [0, 0.3], brokenCol, [M.BROKEN_BRICK, s.nw, 0, 0], tim);
    }
  }
  // Dark interior corner floor/backing inside the breach (4 tris) + rubble at base (6 tris)
  const ix = ox + cxS * (hx - nwX * 0.5), iz = oz + czS * (hz - nwZ * 0.5);
  const yb = Math.max(sb + 0.3, H - drop - 0.1);
  K.quad([ix - nwX * 0.45, yb, iz + nwZ * 0.45], [ix + nwX * 0.45, yb, iz + nwZ * 0.45], [ix + nwX * 0.45, yb, iz - nwZ * 0.45], [ix - nwX * 0.45, yb, iz - nwZ * 0.45], [0, 0], [nwX, 0], [nwX, nwZ], [0, nwZ], charCol, [M.CHARRED, nwX, 0, 0], tim);
  rubbleHeap(K, ox + cxS * (hx - 0.35), oz + czS * (hz - 0.35), Math.min(1.4, nwX * 0.6), Math.min(1.3, nwZ * 0.6), 0.75, 0, brokenCol, tim, r, 75);
  return { cxS, czS };
}

// Level-1 roof slope with a ragged hole cut out + bare rafters spanning the opening (~30 tris)
function dmg1RoofHole(K, L, B, H, pitchDeg, ov, rCol, gMat, gCol, tim, gFlags, r, ox = 0, oz = 0, maxRise = 6.2) {
  const { rise, effT, effCos } = roofRise(B, pitchDeg, maxRise);
  const Hr = H + rise, He = H - ov * effT;
  const x0 = ox - L / 2, x1 = ox + L / 2, z0 = oz - B / 2, z1 = oz + B / 2;
  const xr0 = x0 - ov, xr1 = x1 + ov, zr0 = z0 - ov, zr1 = z1 + ov;
  const sl = (B / 2 + ov) / effCos, rl = xr1 - xr0;
  // Two end gables (2 tris)
  K.tri([x1, H, z1], [x1, H, z0], [x1, Hr, oz], [0, H], [B, H], [B / 2, Hr], gCol, [gMat, B, gFlags, H], tim);
  K.tri([x0, H, z0], [x0, H, z1], [x0, Hr, oz], [0, H], [B, H], [B / 2, Hr], gCol, [gMat, B, gFlags, H], tim);

  // Pick front (+z) or back (-z) slope for the ragged hole
  const frontHole = r(72) < 0.65;
  const holeSide = frontHole ? 1 : -1;
  // Hole bounds in normalized slope coords u in [0..1] along x, v in [0..1] from eave to ridge
  const uCenter = 0.28 + r(73) * 0.44;
  const uHalf = clamp(1.8 / rl, 0.14, 0.28);
  const uA = clamp(uCenter - uHalf, 0.10, 0.62), uB = clamp(uCenter + uHalf, uA + 0.18, 0.90);
  const vA = 0.20 + r(74) * 0.12, vB = clamp(vA + 0.46 + r(75) * 0.16, 0.65, 0.88);
  const ptOnSlope = (u, v, s) => [
    xr0 + u * rl,
    He + v * (Hr - He),
    s > 0 ? zr1 + v * (oz - zr1) : zr0 + v * (oz - zr0),
  ];

  // Intact opposite slope (with DMG_ROOF missing tiles shader, 2 tris)
  if (frontHole) {
    K.quad([xr1, He, zr0], [xr0, He, zr0], [xr0, Hr, oz], [xr1, Hr, oz], [0, 0], [rl, 0], [rl, sl], [0, sl], rCol, [M.DMG_ROOF, rl, 0, 0], tim);
  } else {
    K.quad([xr0, He, zr1], [xr1, He, zr1], [xr1, Hr, oz], [xr0, Hr, oz], [0, 0], [rl, 0], [rl, sl], [0, sl], rCol, [M.DMG_ROOF, rl, 0, 0], tim);
  }

  // Holed slope split into 4 surrounding quads (8 tris)
  const qSlope = (ua, ub, va, vb) => {
    const p0 = ptOnSlope(ua, va, holeSide), p1 = ptOnSlope(ub, va, holeSide);
    const p2 = ptOnSlope(ub, vb, holeSide), p3 = ptOnSlope(ua, vb, holeSide);
    if (holeSide > 0) {
      K.quad(p0, p1, p2, p3, [ua * rl, va * sl], [ub * rl, va * sl], [ub * rl, vb * sl], [ua * rl, vb * sl], rCol, [M.DMG_ROOF, rl, 0, 0], tim);
    } else {
      K.quad(p1, p0, p3, p2, [ub * rl, va * sl], [ua * rl, va * sl], [ua * rl, vb * sl], [ub * rl, vb * sl], rCol, [M.DMG_ROOF, rl, 0, 0], tim);
    }
  };
  qSlope(0, uA, 0, 1);
  qSlope(uB, 1, 0, 1);
  qSlope(uA, uB, 0, vA);
  qSlope(uA, uB, vB, 1);

  // Dark attic floor below the hole (2 tris)
  const xA = xr0 + uA * rl, xB = xr0 + uB * rl;
  K.quad([xA, H - 0.08, oz + holeSide * (B * 0.44)], [xB, H - 0.08, oz + holeSide * (B * 0.44)], [xB, H - 0.08, oz], [xA, H - 0.08, oz], [0, 0], [xB - xA, 0], [xB - xA, B * 0.44], [0, B * 0.44], K.lin(0x161413), [M.CHARRED, xB - xA, 0, 0], tim);

  // 3 bare rafters + 1 purlin spanning the ragged hole (24 tris)
  const beamCol = K.lin(0x2a211b);
  for (let i = 0; i < 3; i++) {
    const u = uA + (uB - uA) * (0.2 + i * 0.3);
    const a = ptOnSlope(u, Math.max(0.05, vA - 0.06), holeSide);
    const b = ptOnSlope(u, Math.min(0.96, vB + 0.06), holeSide);
    a[1] -= 0.08; b[1] -= 0.08;
    charredBeam(K, a, b, 0.075, beamCol, tim);
  }
  const vm = (vA + vB) * 0.5;
  const pa = ptOnSlope(Math.max(0.02, uA - 0.05), vm, holeSide);
  const pb = ptOnSlope(Math.min(0.98, uB + 0.05), vm, holeSide);
  pa[1] -= 0.14; pb[1] -= 0.14;
  charredBeam(K, pa, pb, 0.07, beamCol, tim);

  return { Hr, He, effT };
}

// Level-2 burnt-out hollow wall with thickness, inside face, uneven broken top, and real see-through black window holes
// Budget: ~26–36 tris per long wall (with 2–3 open windows), ~18–22 tris per end wall
function ruinWall(K, ax, az, bx, bz, y0, H, matOut, colOut, tim, sb, r, seedK, withWindows, standTall) {
  const dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz) || 1;
  // Inward normal (to the left of a->b when viewed from +y, i.e., pointing inside the room)
  const inX = dz / len * 0.32, inZ = -dx / len * 0.32;
  const inCol = K.lin(0x2d2825), capCol = K.lin(0x473a33);
  const pt = (t) => [ax + dx * t, az + dz * t];

  // Uneven broken wall top profile at 4 stations (t = 0, 0.33, 0.67, 1.0)
  const baseFrac = standTall ? 0.78 : 0.42;
  const hAt = (i) => {
    const f = clamp(baseFrac + (r(seedK + i) - 0.35) * 0.48, 0.24, 0.96);
    return Math.max(sb + 0.55, H * f);
  };
  const h0 = hAt(0), h1 = hAt(1), h2 = hAt(2), h3 = hAt(3);

  if (withWindows && len >= 5.0 && H >= 3.2) {
    // 2 or 3 real see-through window holes at ground/main storey (capped at 3 to guarantee <= 260 tris at 60m)
    const nWin = len >= 14 ? 3 : 2;
    const winW = clamp(len / (nWin * 3.1), 0.9, 1.5);
    const wy0 = sb + 0.85, wy1 = Math.min(H - 0.6, wy0 + 1.35);
    const minTop = Math.min(h0, h1, h2, h3);
    const canCut = minTop > wy1 + 0.25;

    if (canCut) {
      // Lower solid strip (y0 .. wy0): outer + inner (4 tris)
      K.quad([ax, y0, az], [bx, y0, bz], [bx, wy0, bz], [ax, wy0, az], [0, y0], [len, y0], [len, wy0], [0, wy0], colOut, [matOut, len, 0, sb], tim);
      K.quad([bx + inX, y0, bz + inZ], [ax + inX, y0, az + inZ], [ax + inX, wy0, az + inZ], [bx + inX, wy0, bz + inZ], [0, y0], [len, y0], [len, wy0], [0, wy0], inCol, [M.BROKEN_BRICK, len, 0, sb], tim);

      // Piers between the open window holes (nWin + 1 piers, each outer + inner = 4 tris)
      const sp = len / (nWin + 1);
      const intervals = [];
      let cur = 0;
      for (let i = 0; i < nWin; i++) {
        const wc = sp * (i + 1);
        const wa = clamp(wc - winW / 2, cur + 0.35, len - 0.8);
        const wb = clamp(wc + winW / 2, wa + 0.5, len - 0.35);
        intervals.push([cur, wa]);
        cur = wb;
      }
      intervals.push([cur, len]);
      for (const [u0, u1] of intervals) {
        if (u1 - u0 < 0.15) continue;
        const p0 = pt(u0 / len), p1 = pt(u1 / len);
        K.quad([p0[0], wy0, p0[1]], [p1[0], wy0, p1[1]], [p1[0], wy1, p1[1]], [p0[0], wy1, p0[1]], [u0, wy0], [u1, wy0], [u1, wy1], [u0, wy1], colOut, [matOut, len, 0, sb], tim);
        K.quad([p1[0] + inX, wy0, p1[1] + inZ], [p0[0] + inX, wy0, p0[1] + inZ], [p0[0] + inX, wy1, p0[1] + inZ], [p1[0] + inX, wy1, p1[1] + inZ], [u0, wy0], [u1, wy0], [u1, wy1], [u0, wy1], inCol, [M.BROKEN_BRICK, len, 0, sb], tim);
      }

      // Upper uneven broken wall strip (wy1 .. h0/h1/h2/h3): 3 segments outer + inner + top cap (18 tris)
      const ts = [0, 0.33, 0.67, 1], hs = [h0, h1, h2, h3];
      for (let i = 0; i < 3; i++) {
        const p0 = pt(ts[i]), p1 = pt(ts[i + 1]), ya = hs[i], yb = hs[i + 1];
        const u0 = ts[i] * len, u1 = ts[i + 1] * len;
        K.quad([p0[0], wy1, p0[1]], [p1[0], wy1, p1[1]], [p1[0], yb, p1[1]], [p0[0], ya, p0[1]], [u0, wy1], [u1, wy1], [u1, yb], [u0, ya], colOut, [matOut, len, 0, sb], tim);
        K.quad([p1[0] + inX, wy1, p1[1] + inZ], [p0[0] + inX, wy1, p0[1] + inZ], [p0[0] + inX, ya, p0[1] + inZ], [p1[0] + inX, yb, p1[1] + inZ], [u0, wy1], [u1, wy1], [u1, ya], [u0, yb], inCol, [M.BROKEN_BRICK, len, 0, sb], tim);
        K.quad([p0[0], ya, p0[1]], [p1[0], yb, p1[1]], [p1[0] + inX, yb, p1[1] + inZ], [p0[0] + inX, ya, p0[1] + inZ], [0, 0], [u1 - u0, 0], [u1 - u0, 0.32], [0, 0.32], capCol, [M.BROKEN_BRICK, u1 - u0, 0, 0], tim);
      }
      return { h0, h1, h2, h3 };
    }
  }

  // Fallback / end wall: 3 jagged segments, outer + inner + top cap (18 tris)
  const ts = [0, 0.33, 0.67, 1], hs = [h0, h1, h2, h3];
  for (let i = 0; i < 3; i++) {
    const p0 = pt(ts[i]), p1 = pt(ts[i + 1]), ya = hs[i], yb = hs[i + 1];
    const u0 = ts[i] * len, u1 = ts[i + 1] * len;
    K.quad([p0[0], y0, p0[1]], [p1[0], y0, p1[1]], [p1[0], yb, p1[1]], [p0[0], ya, p0[1]], [u0, y0], [u1, y0], [u1, yb], [u0, ya], colOut, [matOut, len, 0, sb], tim);
    K.quad([p1[0] + inX, y0, p1[1] + inZ], [p0[0] + inX, y0, p0[1] + inZ], [p0[0] + inX, ya, p0[1] + inZ], [p1[0] + inX, yb, p1[1] + inZ], [u0, y0], [u1, y0], [u1, ya], [u0, yb], inCol, [M.BROKEN_BRICK, len, 0, sb], tim);
    K.quad([p0[0], ya, p0[1]], [p1[0], yb, p1[1]], [p1[0] + inX, yb, p1[1] + inZ], [p0[0] + inX, ya, p0[1] + inZ], [0, 0], [u1 - u0, 0], [u1 - u0, 0.32], [0, 0.32], capCol, [M.BROKEN_BRICK, u1 - u0, 0, 0], tim);
  }
  return { h0, h1, h2, h3 };
}

// Level-2 full burnt-out building shell (~165–205 tris): 4 thick ruined walls with inside faces & see-through windows,
// optional standing gable & chimney, charred beams, interior & exterior rubble piles
function ruinBox(K, L, B, H, sb, matOut, colOut, tim, r, opts = {}) {
  const ox = opts.ox || 0, oz = opts.oz || 0;
  const hx = L / 2, hz = B / 2;
  const x0 = ox - hx, x1 = ox + hx, z0 = oz - hz, z1 = oz + hz;
  const tallSide = r(80) < 0.5 ? 'left' : 'right';
  const charCol = K.lin(0x211b17), rubCol = K.lin(0x52463e);

  // 4 thick walls with inside faces and open black window holes on long sides
  const wf = ruinWall(K, x0, z1, x1, z1, -2, H, matOut, colOut, tim, sb, r, 81, opts.win !== false, r(85) < 0.45);
  const wb = ruinWall(K, x1, z0, x0, z0, -2, H, matOut, colOut, tim, sb, r, 86, opts.win !== false, r(90) < 0.45);
  const wr = ruinWall(K, x1, z1, x1, z0, -2, H, matOut, colOut, tim, sb, r, 91, false, tallSide === 'right');
  const wl = ruinWall(K, x0, z0, x0, z1, -2, H, matOut, colOut, tim, sb, r, 95, false, tallSide === 'left');

  // Standing broken gable on one end (~60% of ruins, 2 tris outer+inner)
  if (opts.gable !== false && r(99) < 0.65) {
    const gx = tallSide === 'right' ? x1 : x0;
    const gH = tallSide === 'right' ? Math.max(wr.h1, wr.h2) : Math.max(wl.h1, wl.h2);
    const peak = gH + clamp(B * 0.34, 1.4, 3.8);
    const inS = tallSide === 'right' ? -0.32 : 0.32;
    if (tallSide === 'right') {
      K.tri([gx, gH - 0.3, z1 - 0.15], [gx, gH - 0.3, z0 + 0.15], [gx, peak, oz], [0, gH], [B, gH], [B / 2, peak], colOut, [matOut, B, 0, sb], tim);
      K.tri([gx + inS, gH - 0.3, z0 + 0.15], [gx + inS, gH - 0.3, z1 - 0.15], [gx + inS, peak, oz], [0, gH], [B, gH], [B / 2, peak], K.lin(0x2c2623), [M.BROKEN_BRICK, B, 0, sb], tim);
    } else {
      K.tri([gx, gH - 0.3, z0 + 0.15], [gx, gH - 0.3, z1 - 0.15], [gx, peak, oz], [0, gH], [B, gH], [B / 2, peak], colOut, [matOut, B, 0, sb], tim);
      K.tri([gx + inS, gH - 0.3, z1 - 0.15], [gx + inS, gH - 0.3, z0 + 0.15], [gx + inS, peak, oz], [0, gH], [B, gH], [B / 2, peak], K.lin(0x2c2623), [M.BROKEN_BRICK, B, 0, sb], tim);
    }
  }

  // Charred fallen roof beams & floor joists (5 beams = 30 tris)
  const nBeams = 5;
  for (let i = 0; i < nBeams; i++) {
    const f = 0.14 + (i / (nBeams - 1)) * 0.72;
    const bx0 = x0 + f * L, bx1 = clamp(bx0 + (r(101 + i) - 0.5) * 1.4, x0 + 0.3, x1 - 0.3);
    const yA = i % 2 === 0 ? Math.min(wf.h1, H * 0.72) : 0.35 + r(106 + i) * 0.8;
    const yB = i % 2 === 0 ? 0.25 + r(111 + i) * 0.7 : Math.min(wb.h1, H * 0.72);
    charredBeam(K, [bx0, yA, z1 - 0.35], [bx1, yB, z0 + 0.35], 0.1, charCol, tim);
  }

  // Dark ash/rubble interior floor (2 tris) + 3 rubble heaps (inside and against outer walls, 18 tris)
  K.quad([x0 + 0.3, 0.08, z1 - 0.3], [x1 - 0.3, 0.08, z1 - 0.3], [x1 - 0.3, 0.08, z0 + 0.3], [x0 + 0.3, 0.08, z0 + 0.3], [0, 0], [L, 0], [L, B], [0, B], K.lin(0x231e1b), [M.RUBBLE, L, 0, 0], tim);
  rubbleHeap(K, ox + (r(116) - 0.5) * L * 0.4, oz + (r(117) - 0.5) * B * 0.35, Math.min(L * 0.28, 3.2), Math.min(B * 0.28, 2.4), clamp(H * 0.26, 0.8, 1.8), 0.05, rubCol, tim, r, 118);
  rubbleHeap(K, ox + (r(120) - 0.5) * L * 0.45, z1 - 0.25, Math.min(L * 0.22, 2.2), Math.min(B * 0.18, 1.3), 0.85, 0, rubCol, tim, r, 121);
  rubbleHeap(K, tallSide === 'right' ? x0 + 0.25 : x1 - 0.25, oz + (r(124) - 0.5) * B * 0.3, Math.min(L * 0.18, 1.6), Math.min(B * 0.24, 1.8), 0.95, 0, rubCol, tim, r, 125);

  // Standing lone brick chimney (~70% of residential ruins, 10 tris)
  if (opts.chimney !== false && r(128) < 0.72) {
    const chX = ox + (r(129) < 0.5 ? 0.22 : -0.22) * L, chZ = oz - B * 0.14;
    const chH = H + clamp(B * 0.35, 1.8, 3.6);
    K.box(chX, 0, chZ, 0.72, chH, 0.72, M.SOOT_WALL, K.lin(0x52362d), tim);
  }
}

// Drawn INSTEAD of buildShell(K, o) when a building is damaged. level 1 = hit, level 2 = burnt out.
export function buildDamaged(K, o, level) {
  const { kind, L, B, r, east } = o;
  const P = palette(K, o);
  const plan = housePlan(o);
  const lv = level >= 2 ? 2 : 1;
  const gMat = P.slateGable ? M.SLATE_WALL : M.DMG_PLASTER;
  const gCol = P.slateGable ? P.slate : P.wall;
  const gFlags = F.WIN | F.GABLE | P.eastFlag;

  // ---- CHURCH ----
  if (kind === 'church') {
    const cWall = K.lin(east ? 0xa8a397 : pick([0xd4ccb9, 0xccc2aa, 0xc7bfb0], r(10)));
    const capCol = K.lin(r(12) < 0.6 ? 0x353a42 : 0x465c52);
    const naveRMat = r(13) < 0.55 ? M.SLATE : M.TILE;
    const naveRCol = naveRMat === M.SLATE ? P.slate : P.roof;
    const tw = clamp(B * 0.44, 4.4, 7.6);
    const apseD = clamp(L * 0.14, 2.5, 4.8);
    const naveL = Math.max(8, L - tw - apseD * 0.5);
    const naveH = clamp(6.6 + B * 0.18, 7.2, 10.2);
    const naveCx = -L / 2 + tw + naveL / 2;
    const tx = -L / 2 + tw / 2;
    const { rise } = roofRise(B, 48, 7.5);
    const towerH = naveH + rise + clamp(5.5 + B * 0.28, 6.0, 10.5);

    if (lv === 1) {
      // Hit church: nave has broken corner + roof hole with bare rafters, tower intact with compact 6-sided cap (<= 160 tris)
      dmg1Walls(K, naveL, B, -2, naveH, M.SOOT_WALL, F.WIN | F.TALL | P.eastFlag, F.DOOR | P.eastFlag, cWall, P.tim, 0.7, r, naveCx, 0);
      const rf = dmg1RoofHole(K, naveL, B, naveH, 48, 0.4, naveRCol, M.SOOT_WALL, cWall, P.tim, P.eastFlag, r, naveCx, 0, 7.5);
      // Apse intact (9 tris)
      const ax0 = naveCx + naveL / 2, ax1 = ax0 + apseD, aw = B * 0.38, aw2 = aw * 0.55, aH = naveH - 0.6;
      K.quad([ax0, -2, aw], [ax1, -2, aw2], [ax1, aH, aw2], [ax0, aH, aw], [0, -2], [apseD, -2], [apseD, aH], [0, aH], cWall, [M.SOOT_WALL, apseD, F.WIN | F.TALL | P.eastFlag, 0.7], P.tim);
      K.quad([ax1, -2, aw2], [ax1, -2, -aw2], [ax1, aH, -aw2], [ax1, aH, aw2], [0, -2], [aw2 * 2, -2], [aw2 * 2, aH], [0, aH], cWall, [M.SOOT_WALL, aw2 * 2, F.WIN | F.TALL | P.eastFlag, 0.7], P.tim);
      K.quad([ax1, -2, -aw2], [ax0, -2, -aw], [ax0, aH, -aw], [ax1, aH, -aw2], [0, -2], [apseD, -2], [apseD, aH], [0, aH], cWall, [M.SOOT_WALL, apseD, F.WIN | F.TALL | P.eastFlag, 0.7], P.tim);
      const aPeak = [ax0, rf.Hr - 1.2, 0];
      K.tri([ax0, aH, aw + 0.25], [ax1 + 0.2, aH, aw2 + 0.2], aPeak, [0, 0], [apseD, 0], [apseD * 0.5, 4], naveRCol, [M.DMG_ROOF, apseD, 0, 0], P.tim);
      K.tri([ax1 + 0.2, aH, aw2 + 0.2], [ax1 + 0.2, aH, -aw2 - 0.2], aPeak, [0, 0], [aw2 * 2, 0], [aw2, 4], naveRCol, [M.DMG_ROOF, aw2 * 2, 0, 0], P.tim);
      K.tri([ax1 + 0.2, aH, -aw2 - 0.2], [ax0, aH, -aw - 0.25], aPeak, [0, 0], [apseD, 0], [apseD * 0.5, 4], naveRCol, [M.DMG_ROOF, apseD, 0, 0], P.tim);
      // Tower shaft + scorched cap (6-sided so total <= 155 tris)
      K.walls(tw, tw, -2, towerH, M.SOOT_WALL, F.GATE | F.STAIR | P.eastFlag, F.GATE | F.STAIR | P.eastFlag, cWall, P.tim, towerH - 5.2, tx, 0);
      const capH = clamp(tw * 2.0, 9.5, 14.5), cr = tw * 0.6;
      if (r(11) < 0.52) {
        polyRing(K, tx, 0, 6, towerH, cr, towerH + capH * 0.25, cr * 1.12, M.DMG_ROOF, capCol, P.tim);
        polyRing(K, tx, 0, 6, towerH + capH * 0.25, cr * 1.12, towerH + capH * 0.55, cr * 0.42, M.DMG_ROOF, capCol, P.tim);
        polyRing(K, tx, 0, 6, towerH + capH * 0.55, cr * 0.42, towerH + capH, 0, M.DMG_ROOF, capCol, P.tim);
      } else {
        polyRing(K, tx, 0, 6, towerH, cr, towerH + capH, 0, M.DMG_ROOF, capCol, P.tim);
      }
      return;
    }

    // Level 2 church: tower stands, spire burnt off, nave open and roofless (<= 320 tris)
    K.walls(tw, tw, -2, towerH, M.SOOT_WALL, F.GATE | F.STAIR | P.eastFlag, F.GATE | F.STAIR | P.eastFlag, cWall, P.tim, towerH - 5.2, tx, 0);
    // Burnt-off spire stub: charred floor + 4 broken charred spire rafters sticking up (~26 tris)
    const charCol = K.lin(0x1f1a17);
    K.quad([tx - tw / 2, towerH - 0.1, tw / 2], [tx + tw / 2, towerH - 0.1, tw / 2], [tx + tw / 2, towerH - 0.1, -tw / 2], [tx - tw / 2, towerH - 0.1, -tw / 2], [0, 0], [tw, 0], [tw, tw], [0, tw], charCol, [M.CHARRED, tw, 0, 0], P.tim);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.4;
      const rx0 = tx + Math.cos(a) * tw * 0.42, rz0 = Math.sin(a) * tw * 0.42;
      const stubH = 1.8 + r(70 + i) * 2.4;
      charredBeam(K, [rx0, towerH - 0.3, rz0], [tx + Math.cos(a) * tw * 0.12, towerH + stubH, Math.sin(a) * tw * 0.12], 0.13, charCol, P.tim);
    }
    // Open ruined nave with inside faces, window holes, fallen charred trusses, rubble
    ruinBox(K, naveL, B, naveH, 0.7, M.SOOT_WALL, cWall, P.tim, r, { ox: naveCx, oz: 0, chimney: false, gable: true });
    // Broken roofless apse walls (6 tris)
    const ax0 = naveCx + naveL / 2, ax1 = ax0 + apseD, aw = B * 0.36, aw2 = aw * 0.55, aH = naveH * 0.55;
    K.quad([ax0, -2, aw], [ax1, -2, aw2], [ax1, aH * 0.8, aw2], [ax0, aH, aw], [0, -2], [apseD, -2], [apseD, aH], [0, aH], cWall, [M.SOOT_WALL, apseD, 0, 0.7], P.tim);
    K.quad([ax1, -2, aw2], [ax1, -2, -aw2], [ax1, aH * 0.65, -aw2], [ax1, aH * 0.8, aw2], [0, -2], [aw2 * 2, -2], [aw2 * 2, aH], [0, aH], cWall, [M.SOOT_WALL, aw2 * 2, 0, 0.7], P.tim);
    K.quad([ax1, -2, -aw2], [ax0, -2, -aw], [ax0, aH * 0.9, -aw], [ax1, aH * 0.65, -aw2], [0, -2], [apseD, -2], [apseD, aH], [0, aH], cWall, [M.SOOT_WALL, apseD, 0, 0.7], P.tim);
    return;
  }

  // ---- TOWNHALL ----
  if (kind === 'townhall') {
    const thCol = K.lin(east ? 0x9f998d : pick([0xd4c29a, 0xcab08d, 0xc9c1b0], r(10)));
    const H = 6.8 + (L > 20 ? 2.8 : 0);
    if (lv === 1) {
      dmg1Walls(K, L, B, -2, H, M.DMG_PLASTER, F.WIN | F.TALL | F.TRIM | F.DOOR | P.eastFlag, F.WIN | F.TALL | F.TRIM | P.eastFlag, thCol, P.tim, 0.65, r);
      const rf = crossGableRoof(K, L, B, H, 45, 0.45, M.DMG_ROOF, P.roof, M.SOOT_WALL, thCol, P.tim, F.STAIR | P.eastFlag, P.eastFlag, 6.2);
      // Exposed rafters along a breached section of the +x slope (18 tris)
      for (let i = 0; i < 3; i++) {
        const z = -B * 0.25 + i * B * 0.25;
        charredBeam(K, [L * 0.48, H + 0.2, z], [0.2, rf.Hr - 0.1, z], 0.09, K.lin(0x28201b), P.tim);
      }
      const bw = clamp(L * 0.28, 3.2, 5.2);
      K.box(0, 3.35, B / 2 + 0.55, bw, 0.45, 1.1, M.TRIM, P.stone, P.tim);
      // Scorched turret with compact 6-sided cupola (<= 155 tris total)
      const turW = clamp(L * 0.14, 1.9, 2.8), turH = 3.0;
      K.walls(turW, turW, rf.Hr - 0.8, rf.Hr + turH, M.SLATE_WALL, F.GATE | P.eastFlag, F.GATE | P.eastFlag, P.slate, P.tim, rf.Hr - 0.8, 0, B * 0.12);
      polyRing(K, 0, B * 0.12, 6, rf.Hr + turH, turW * 0.6, rf.Hr + turH + turW * 1.4, 0, M.DMG_ROOF, K.lin(0x3a4745), P.tim);
      return;
    }
    // Level 2 townhall: roofless burnt shell + tall standing front gable on +z with scorched clock
    ruinBox(K, L, B, H, 0.65, M.DMG_PLASTER, thCol, P.tim, r, { gable: false, chimney: false });
    const gPeak = H + clamp(L * 0.35, 2.6, 5.2);
    K.tri([-L / 2 + 0.2, H * 0.78, B / 2], [L / 2 - 0.2, H * 0.72, B / 2], [0, gPeak, B / 2], [0, H], [L, H], [L / 2, gPeak], thCol, [M.SOOT_WALL, L, F.STAIR | P.eastFlag, H], P.tim);
    K.tri([L / 2 - 0.2, H * 0.72, B / 2 - 0.32], [-L / 2 + 0.2, H * 0.78, B / 2 - 0.32], [0, gPeak, B / 2 - 0.32], [0, H], [L, H], [L / 2, gPeak], K.lin(0x2c2623), [M.BROKEN_BRICK, L, 0, H], P.tim);
    return;
  }

  // ---- WORKS (textile mill / factory) ----
  if (kind === 'works') {
    const H = clamp(5.2 + (r(10) > 0.5 ? 2.4 : 0), 5.2, 8.0);
    const wCol = K.lin(east ? 0x62433a : pick([0x7c4435, 0x703e32, 0x844b3a], r(10)));
    if (lv === 1) {
      dmg1Walls(K, L, B, -2, H, M.SOOT_WALL, F.WIN | F.TALL | F.GATE | P.eastFlag, F.WIN | F.TALL | P.eastFlag, wCol, P.tim, 0.5, r);
      dmg1RoofHole(K, L, B, H, 16, 0.35, P.sheet, M.SOOT_WALL, wCol, P.tim, P.eastFlag, r, 0, 0, 3.0);
      if (r(12) < 0.65) {
        const chH = clamp(15 + L * 0.22, 15, 23);
        taperedChimney(K, -L * 0.34, -B * 0.28, 0, chH, 2.0, 1.05, wCol, P.tim);
      }
      return;
    }
    ruinBox(K, L, B, H, 0.5, M.SOOT_WALL, wCol, P.tim, r, { gable: false, chimney: false });
    if (r(12) < 0.65) {
      const chH = clamp(15 + L * 0.22, 15, 23) * (r(73) < 0.5 ? 0.62 : 0.92);
      taperedChimney(K, -L * 0.34, -B * 0.28, 0, chH, 2.0, 1.15, K.lin(0x49332b), P.tim);
    }
    return;
  }

  // ---- STATION ----
  if (kind === 'station') {
    const useBrick = r(10) < 0.58;
    const wMat = useBrick ? M.SOOT_WALL : M.DMG_PLASTER;
    const wCol = useBrick ? P.brick : P.wall;
    const mainL = L * 0.64, wingL = L - mainL;
    const mainCx = -L / 2 + mainL / 2, wingCx = L / 2 - wingL / 2;
    const mainH = 6.6, wingH = 4.0;
    if (lv === 1) {
      dmg1Walls(K, mainL, B, -2, mainH, wMat, F.WIN | F.TALL | F.TRIM | F.DOOR | P.eastFlag, F.WIN | F.TALL | P.eastFlag, wCol, P.tim, 0.55, r, mainCx, 0);
      const rf = dmg1RoofHole(K, mainL, B, mainH, 38, 0.5, P.roof, wMat, wCol, P.tim, P.eastFlag, r, mainCx, 0, 4.6);
      if (wingL > 2.5) {
        K.walls(wingL, B * 0.86, -2, wingH, wMat, F.GATE | F.WIN | P.eastFlag, F.GATE | P.eastFlag, wCol, P.tim, 0.55, wingCx, 0);
        gableRoof(K, wingL, B * 0.86, wingH, 30, 0.4, M.DMG_ROOF, P.roof, wMat, wCol, P.tim, P.eastFlag, wingCx, 0, 2.8);
      }
      K.box(mainCx + mainL * 0.2, mainH, -B * 0.12, 0.7, rf.Hr + 0.9 - mainH, 0.7, M.SOOT_WALL, P.brick, P.tim);
      return;
    }
    ruinBox(K, L, B, mainH, 0.55, wMat, wCol, P.tim, r, { chimney: true });
    return;
  }

  // ---- SCHOOL ----
  if (kind === 'school') {
    const storeys = L > 26 || r(10) > 0.5 ? 3 : 2;
    const sh = 3.25, H = 0.7 + storeys * sh;
    const sCol = K.lin(east ? 0x9a968c : pick([0xcfc5b0, 0xc6bba4, 0xc4beb2], r(10)));
    if (lv === 1) {
      dmg1Walls(K, L, B, -2, H, M.DMG_PLASTER, F.WIN | F.TALL | F.TRIM | F.DOOR | P.eastFlag, F.WIN | F.TALL | P.eastFlag, sCol, P.tim, 0.7, r);
      const rf = dmg1RoofHole(K, L, B, H, 34, 0.45, P.roof, M.DMG_PLASTER, sCol, P.tim, P.eastFlag, r, 0, 0, 4.8);
      const rw = clamp(L * 0.24, 4.5, 7.5), rd = 1.0;
      K.walls(rw, rd, -2, H + 0.4, M.DMG_PLASTER, F.WIN | F.TALL | F.TRIM | F.DOOR | P.eastFlag, P.eastFlag, sCol, P.tim, 0.7, 0, B / 2 + rd / 2);
      K.box(L * 0.28, H, -B * 0.14, 0.75, rf.Hr + 0.9 - H, 0.75, M.SOOT_WALL, P.brick, P.tim);
      return;
    }
    ruinBox(K, L, B, H, 0.7, M.DMG_PLASTER, sCol, P.tim, r, { gable: false, chimney: true });
    return;
  }

  // ---- FIRE STATION ----
  if (kind === 'fire') {
    const hallH = 4.6, tw = clamp(Math.min(L, B) * 0.28, 2.5, 3.4);
    const fMat = r(10) < 0.45 ? M.SOOT_WALL : M.DMG_PLASTER;
    const fCol = fMat === M.SOOT_WALL ? P.brick : P.wall;
    const bayCol = K.lin(east ? 0x5c2c26 : 0x7c2b24);
    const tx = L / 2 - tw / 2 - 0.3, tz = -B / 2 + tw / 2 + 0.3, towerH = 11.8;
    const tMat = r(11) < 0.5 ? M.SLATE_WALL : fMat;
    const tCol = tMat === M.SLATE_WALL ? P.slate : fCol;
    if (lv === 1) {
      dmg1Walls(K, L, B, -2, hallH, fMat, F.GATE | F.STABLE | P.eastFlag, F.WIN | P.eastFlag, fCol, bayCol, 0.45, r);
      dmg1RoofHole(K, L, B, hallH, 30, 0.35, P.roof, fMat, fCol, P.tim, P.eastFlag, r, 0, 0, 3.2);
      K.walls(tw, tw, -2, towerH, tMat, F.STABLE | P.eastFlag, F.STABLE | P.eastFlag, tCol, P.tim, 0.45, tx, tz);
      const hw = tw / 2 + 0.25, apex = [tx, towerH + 2.2, tz], sl = Math.hypot(hw, 2.2);
      for (const [a, b] of [[[-hw, hw], [hw, hw]], [[hw, hw], [hw, -hw]], [[hw, -hw], [-hw, -hw]], [[-hw, -hw], [-hw, hw]]]) {
        K.tri([tx + a[0], towerH, tz + a[1]], [tx + b[0], towerH, tz + b[1]], apex, [0, 0], [hw * 2, 0], [hw, sl], P.roof, [M.DMG_ROOF, hw * 2, 0, 0], P.tim);
      }
      return;
    }
    ruinBox(K, L, B, hallH, 0.45, fMat, fCol, P.tim, r, { chimney: false });
    K.walls(tw, tw, -2, towerH * 0.82, M.SOOT_WALL, F.STABLE | P.eastFlag, F.STABLE | P.eastFlag, tCol, P.tim, 0.45, tx, tz);
    return;
  }

  // ---- LPG ----
  if (kind === 'lpg') {
    const H = clamp(3.3 + B * 0.05, 3.4, 4.2);
    const lpgWall = K.lin(pick([0x96938a, 0x8c8981, 0x9e9a90], r(10)));
    const lpgRoof = K.lin(pick([0x737672, 0x696c68, 0x7a7c78], r(11)));
    if (lv === 1) {
      dmg1Walls(K, L, B, -2, H, M.DMG_PLASTER, F.STABLE | F.GATE | F.EAST, F.GATE | F.EAST, lpgWall, P.tim, 0.35, r);
      dmg1RoofHole(K, L, B, H, 15, 0.4, lpgRoof, M.DMG_PLASTER, lpgWall, P.tim, F.EAST, r, 0, 0, 2.6);
      return;
    }
    ruinBox(K, L, B, H, 0.35, M.DMG_PLASTER, lpgWall, P.tim, r, { chimney: false, win: false });
    return;
  }

  // ---- POST (Grosser Kornberg listening tower) ----
  if (kind === 'post') {
    const conc = K.lin(0x8a8880), concD = K.lin(0x6d6b64), radome = K.lin(0x9a9992), charCol = K.lin(0x211d1a);
    const minD = Math.min(L, B), rShaft = clamp(minD * 0.21, 1.4, 2.6);
    if (lv === 1) {
      // Hit tower: scorched base with corner rubble, 8-sided shaft, 2 decks, breached/scorched radome (<= 160 tris)
      dmg1Walls(K, L * 0.84, B * 0.84, -2, 4.2, M.SOOT_WALL, 0, 0, concD, P.tim, 0.4, r);
      polyRing(K, 0, 0, 8, 4.2, rShaft * 1.06, 25.5, rShaft * 0.94, M.SOOT_WALL, conc, P.tim);
      for (const [dy, dr] of [[16.0, rShaft * 1.85], [22.5, rShaft * 1.90]]) {
        polyRing(K, 0, 0, 8, dy - 0.5, rShaft * 0.98, dy, dr, M.SOOT_WALL, concD, P.tim);
        polyRing(K, 0, 0, 8, dy, dr, dy + 0.45, dr, M.SOOT_WALL, conc, P.tim);
      }
      polyRing(K, 0, 0, 8, 25.5, rShaft * 1.3, 28.4, rShaft * 1.3, M.SOOT_WALL, conc, P.tim);
      polyRing(K, 0, 0, 8, 28.4, rShaft * 1.2, 31.2, rShaft * 1.35, M.DMG_ROOF, radome, P.tim);
      polyRing(K, 0, 0, 8, 31.2, rShaft * 1.35, 33.4, rShaft * 0.45, M.CHARRED, charCol, P.tim);
      charredBeam(K, [0, 33.2, 0], [1.4, 36.2, 0.6], 0.1, charCol, P.tim);
      return;
    }
    // Burnt-out tower: ruined base, scorched shaft, radome blown off leaving charred top stubs (<= 260 tris)
    ruinBox(K, L * 0.84, B * 0.84, 4.2, 0.4, M.SOOT_WALL, concD, P.tim, r, { gable: false, chimney: false, win: false });
    polyRing(K, 0, 0, 8, 4.0, rShaft * 1.04, 24.5, rShaft * 0.92, M.SOOT_WALL, conc, P.tim);
    polyRing(K, 0, 0, 8, 16.0, rShaft * 1.8, 16.5, rShaft * 1.8, M.SOOT_WALL, concD, P.tim);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + r(70 + i);
      charredBeam(K, [Math.cos(a) * rShaft * 0.8, 24.2, Math.sin(a) * rShaft * 0.8], [Math.cos(a) * rShaft * 1.5, 27.5 + r(74 + i) * 2.5, Math.sin(a) * rShaft * 1.5], 0.12, charCol, P.tim);
    }
    return;
  }

  // ---- AIRTOWER (Hof airfield control tower) ----
  if (kind === 'airtower') {
    const towerCol = K.lin(0xbfbba9), cabTrim = K.lin(0x4b5357), charCol = K.lin(0x211c19);
    const sw = L * 0.72, sd = B * 0.72, sh = 9.2;
    if (lv === 1) {
      dmg1Walls(K, sw, sd, -2, sh, M.DMG_PLASTER, F.WIN | F.DOOR | P.eastFlag, F.WIN | P.eastFlag, towerCol, P.tim, 0.45, r);
      K.box(0, sh, 0, L * 0.94, 0.95, B * 0.94, M.SOOT_WALL, cabTrim, P.tim);
      // Blown-out cab glass (dark hollow interior + 3 bent mullions + tilted roof)
      K.walls(L * 0.88, B * 0.88, sh + 0.95, sh + 2.95, M.CHARRED, 0, 0, charCol, P.tim, sh + 0.95);
      K.box(0, sh + 2.95, 0, L * 1.02, 0.32, B * 1.02, M.SOOT_WALL, cabTrim, P.tim);
      charredBeam(K, [-L * 0.2, sh + 3.2, 0], [L * 0.35, sh + 5.6, 0.3], 0.08, charCol, P.tim);
      return;
    }
    // Burnt-out control tower: hollow ruined shaft, cab blown out leaving charred roof frame & rubble
    ruinBox(K, sw, sd, sh, 0.45, M.DMG_PLASTER, towerCol, P.tim, r, { gable: false, chimney: false });
    K.box(0, sh * 0.82, 0, L * 0.9, 0.65, B * 0.9, M.SOOT_WALL, cabTrim, P.tim);
    for (let i = 0; i < 3; i++) {
      const a = i * 2.1 + r(70);
      charredBeam(K, [Math.cos(a) * L * 0.38, sh * 0.88, Math.sin(a) * B * 0.38], [Math.cos(a) * L * 0.12, sh + 2.2, Math.sin(a) * B * 0.12], 0.1, charCol, P.tim);
    }
    return;
  }

  // ---- HANGAR ----
  if (kind === 'hangar') {
    const H = clamp(5.8 + B * 0.12, 6.0, 10.2);
    const hWall = K.lin(east ? 0x767973 : 0x868a86), roofCol = K.lin(0x5d6264);
    if (lv === 1) {
      dmg1Walls(K, L, B, -2, H, M.SOOT_WALL, P.eastFlag, P.eastFlag, hWall, P.tim, 0.4, r);
      dmg1RoofHole(K, L, B, H, 14, 0.35, roofCol, M.SOOT_WALL, hWall, P.tim, P.eastFlag, r, 0, 0, 3.6);
      return;
    }
    ruinBox(K, L, B, H, 0.4, M.SOOT_WALL, hWall, P.tim, r, { gable: false, chimney: false, win: false });
    return;
  }

  // ---- FILLING STATION ----
  if (kind === 'filling_station') {
    const kL = L * 0.34, kB = B * 0.62, kCx = -L / 2 + kL / 2, kCz = -B * 0.12;
    const cL = L * 0.64, cB = B * 0.74, cCx = L / 2 - cL / 2, cCz = B * 0.08;
    const fasciaCol = K.lin(east ? 0x627060 : pick([0x5a6e7c, 0x8a6d3b, 0x7c4a3e], r(10)));
    const charCol = K.lin(0x231e1b), rubCol = K.lin(0x4f463e);
    if (lv === 1) {
      dmg1Walls(K, kL, kB, -2, 3.2, M.DMG_PLASTER, F.SHOP | F.WIN | P.eastFlag, F.WIN | P.eastFlag, P.wall, P.tim, 0.35, r, kCx, kCz);
      K.box(cCx, 3.9, cCz, cL, 0.4, cB, M.SOOT_WALL, fasciaCol, P.tim);
      K.box(cCx - cL * 0.26, -0.5, cCz, 0.28, 4.45, 0.28, M.SOOT_WALL, P.metal, P.tim);
      K.box(cCx + cL * 0.26, -0.5, cCz, 0.28, 4.45, 0.28, M.SOOT_WALL, P.metal, P.tim);
      K.box(cCx - cL * 0.14, 0.18, cCz, 0.65, 1.4, 0.44, M.CHARRED, charCol, P.tim);
      rubbleHeap(K, cCx + cL * 0.14, cCz, 1.1, 0.9, 0.7, 0, rubCol, P.tim, r, 72);
      return;
    }
    // Burnt-out filling station: ruined hollow kiosk + collapsed canopy slab resting on ground & bent columns
    ruinBox(K, kL, kB, 3.2, 0.35, M.DMG_PLASTER, P.wall, P.tim, r, { ox: kCx, oz: kCz, gable: false, chimney: false, win: false });
    const x0 = cCx - cL / 2, x1 = cCx + cL / 2, z0 = cCz - cB / 2, z1 = cCz + cB / 2;
    K.quad([x0, 0.35, z1], [x1, 2.1, z1], [x1, 2.3, z0], [x0, 0.55, z0], [0, 0], [cL, 0], [cL, cB], [0, cB], fasciaCol, [M.SOOT_WALL, cL, 0, 0], P.tim);
    charredBeam(K, [cCx + cL * 0.25, 0, cCz], [cCx + cL * 0.18, 2.2, cCz], 0.14, charCol, P.tim);
    rubbleHeap(K, cCx, cCz, cL * 0.3, cB * 0.28, 0.9, 0, rubCol, P.tim, r, 74);
    return;
  }

  // ---- SILO ----
  if (kind === 'silo') {
    const rad = clamp(Math.min(L * 0.21, B * 0.42), 1.0, 3.2);
    const H = clamp(8.5 + B * 0.45, 9.0, 14.0);
    const sx = Math.min(L * 0.25, rad * 1.18);
    const siloCol = K.lin(east ? 0x82847e : pick([0x8b8e88, 0x5c6b5c, 0x7a7e78], r(10)));
    const charCol = K.lin(0x211c19), rubCol = K.lin(0x52483e);
    if (lv === 1) {
      K.box(0, -2, 0, L * 0.92, 2.35, B * 0.84, M.SOOT_WALL, P.stone, P.tim);
      polyRing(K, -sx, 0, 8, 0.35, rad, H, rad, M.SOOT_WALL, siloCol, P.tim);
      polyRing(K, -sx, 0, 8, H, rad * 1.05, H + rad * 0.75, 0, M.DMG_ROOF, P.metal, P.tim);
      // Second silo roof blown off & rim jagged
      polyRing(K, sx, 0, 8, 0.35, rad, H * 0.82, rad, M.SOOT_WALL, siloCol, P.tim);
      charredBeam(K, [-sx, H + 0.4, 0], [sx, H * 0.78, 0.2], 0.16, charCol, P.tim);
      rubbleHeap(K, sx, rad * 0.6, rad * 0.85, rad * 0.75, 1.0, 0.3, rubCol, P.tim, r, 75);
      return;
    }
    // Burnt-out silos: both roofless and sheared off at uneven heights, collapsed elevator, rubble
    K.box(0, -2, 0, L * 0.92, 2.35, B * 0.84, M.SOOT_WALL, P.stone, P.tim);
    const hA = H * (0.42 + r(70) * 0.26), hB = H * (0.28 + r(71) * 0.26);
    polyRing(K, -sx, 0, 8, 0.35, rad, hA, rad, M.SOOT_WALL, siloCol, P.tim);
    polyRing(K, sx, 0, 8, 0.35, rad, hB, rad, M.SOOT_WALL, siloCol, P.tim);
    charredBeam(K, [-sx, hA, 0], [sx, 0.5, rad * 0.5], 0.15, charCol, P.tim);
    charredBeam(K, [sx, hB, -0.2], [-sx * 0.3, 0.4, -rad * 0.4], 0.14, charCol, P.tim);
    rubbleHeap(K, -sx, 0, rad * 0.95, rad * 0.95, 1.5, 0.35, rubCol, P.tim, r, 76);
    rubbleHeap(K, sx, 0, rad * 0.95, rad * 0.95, 1.2, 0.35, rubCol, P.tim, r, 80);
    return;
  }

  // ---- BARN & SHED ----
  if (kind === 'barn' || kind === 'shed') {
    const isBarn = kind === 'barn';
    const wallMat = isBarn ? (r(13) < 0.72 ? M.SOOT_WALL : M.SOOT_WALL) : M.SOOT_WALL;
    const wallCol = isBarn ? (r(13) < 0.72 ? P.plank : P.brick) : (r(13) < 0.6 ? P.plank : r(13) < 0.85 ? P.wall : P.sheet);
    const rfCol = (east && r(14) < 0.4) || (!isBarn && r(14) < 0.55) ? P.sheet : P.roof;
    if (lv === 1) {
      dmg1Walls(K, L, B, -2, plan.H, wallMat, (isBarn ? F.GATE | F.STABLE : F.DOOR) | P.eastFlag, P.eastFlag, wallCol, P.tim, plan.sb, r);
      dmg1RoofHole(K, L, B, plan.H, plan.pitch, plan.ov, rfCol, wallMat, wallCol, P.tim, P.eastFlag, r, 0, 0, isBarn ? 5.4 : 2.2);
      return;
    }
    ruinBox(K, L, B, plan.H, plan.sb, wallMat, wallCol, P.tim, r, { chimney: false, win: false });
    return;
  }

  // ---- RESIDENTIAL & VILLAGE KINDS (townhouse, farmhouse, settler, villa, block, inn) ----
  const flLong = kind === 'townhouse'
    ? F.WIN | (r(15) < 0.35 ? F.SHUT : 0) | (plan.shop ? F.SHOP : plan.gate ? F.GATE : F.DOOR) | P.eastFlag
    : kind === 'farmhouse'
    ? F.WIN | F.DOOR | (r(15) < 0.65 ? F.SHUT : 0) | P.eastFlag
    : kind === 'settler'
    ? F.WIN | (r(15) < 0.7 ? F.SHUT : 0) | F.DOOR | P.eastFlag
    : kind === 'villa'
    ? F.WIN | F.TALL | F.TRIM | (r(15) < 0.45 ? F.SHUT : 0) | F.DOOR | P.eastFlag
    : kind === 'block'
    ? F.WIN | F.STAIR | F.DOOR | P.eastFlag
    : F.WIN | F.TALL | F.TRIM | F.SHUT | (r(13) < 0.55 ? F.SHOP : F.DOOR) | P.eastFlag;
  const flEnd = (kind === 'block' && r(16) >= 0.35) ? P.eastFlag : F.WIN | P.eastFlag;

  if (lv === 1) {
    dmg1Walls(K, L, B, -2, plan.H, M.DMG_PLASTER, flLong, flEnd, P.wall, P.tim, plan.sb, r);
    const rf = dmg1RoofHole(K, L, B, plan.H, plan.pitch, plan.ov, P.roof, gMat, gCol, P.tim, gFlags, r);
    // Keep defining silhouette accents (porch / bay / chimney)
    if (kind === 'settler') {
      const pz = B / 2 + plan.porchD / 2, pH = 2.55;
      K.walls(plan.porchW, plan.porchD, -1.5, pH, M.DMG_PLASTER, F.DOOR | P.eastFlag, F.WIN | P.eastFlag, P.wall, P.tim, plan.sb, plan.porchX, pz);
      const px0 = plan.porchX - plan.porchW / 2 - 0.18, px1 = plan.porchX + plan.porchW / 2 + 0.18;
      K.quad([px0, pH - 0.12, B / 2 + plan.porchD + 0.22], [px1, pH - 0.12, B / 2 + plan.porchD + 0.22], [px1, pH + 0.55, B / 2], [px0, pH + 0.55, B / 2], [0, 0], [px1 - px0, 0], [px1 - px0, plan.porchD + 0.4], [0, plan.porchD + 0.4], P.roof, [M.DMG_ROOF, px1 - px0, 0, 0], P.tim);
    } else if (kind === 'villa') {
      const bz = B / 2 + plan.bayD / 2, bayH = plan.H + 0.35;
      K.walls(plan.bayW, plan.bayD, -2, bayH, M.DMG_PLASTER, F.WIN | F.TALL | F.TRIM | P.eastFlag, F.WIN | F.TALL | P.eastFlag, P.wall, P.tim, plan.sb, plan.bayX, bz);
    } else if (kind === 'block') {
      const bw = clamp(L / (plan.balN * 2.4), 2.4, 4.2);
      const slabCol = K.lin(east ? 0x6c6b65 : 0x8d8a82);
      for (let i = 0; i < Math.min(plan.balN, 3); i++) {
        const bx = plan.balN === 1 ? 0 : -L * 0.32 + (i / (plan.balN - 1)) * L * 0.64;
        const ySlab = plan.sb + plan.sh;
        K.quad([bx - bw / 2, ySlab, B / 2], [bx + bw / 2, ySlab, B / 2], [bx + bw / 2, ySlab, B / 2 + 1.05], [bx - bw / 2, ySlab, B / 2 + 1.05], [0, 0], [bw, 0], [bw, 1.05], [0, 1.05], slabCol, [M.TRIM, bw, 0, 0], P.tim);
      }
    }
    const chH = rf.Hr + 0.85;
    K.box(L * 0.2, plan.H, -B * 0.14, 0.65, chH - plan.H, 0.65, M.SOOT_WALL, P.brick, P.tim);
    return;
  }

  // Level 2: burnt-out residential ruin
  ruinBox(K, L, B, plan.H, plan.sb, M.DMG_PLASTER, P.wall, P.tim, r, {
    gable: plan.roofStyle !== 'hip',
    chimney: true,
  });
}

/* Per-pixel GLSL paint for material types 20..28 (intact) and 32..37 (battle damage).
   Constraints: no loops, <= 4 calls to lt_noise (3 used here, plus nz from GLSL_BUILDING),
   fade fine lines with det and windows with det2. */
export const PAINT = /* glsl */`
  float nCoarse = lt_noise(w * 0.42 + vWPos.xz * 0.65);
  float nStreak = lt_noise(vec2(w.x * 2.1 + vWPos.x * 1.7, w.y * 0.25 + vWPos.z * 0.4));
  float nPatch  = lt_noise(w * 1.1 + vWPos.xz * 1.9 + 4.7);
  float isEast  = bHas(fl, 32.0);
  float aa = fw * 0.75;

  if (t < 20.5) {
    // 20: Residential roughcast plaster + stone plinth + windows/shutters/doors/shops/stairwells
    if (yy < 0.0) {
      // Coursed granite / sandstone plinth
      float pr = floor((w.y + 4.0) / 0.32);
      float pb = w.x / 0.58 + 0.5 * mod(pr, 2.0);
      float pMort = 1.0 - smoothstep(0.0, 0.08 + fw, min(min(fract(pb), 1.0 - fract(pb)) * 0.58, min(fract((w.y + 4.0) / 0.32), 1.0 - fract((w.y + 4.0) / 0.32)) * 0.32));
      vec3 plinthC = mix(vec3(0.24, 0.23, 0.21), vec3(0.18, 0.17, 0.15), isEast);
      plinthC *= 0.82 + 0.34 * lt_hash(vec2(floor(pb), pr));
      c = mix(plinthC, vec3(0.14, 0.13, 0.12), pMort * 0.55 * det);
      c *= 0.78 + 0.22 * smoothstep(-0.3, 0.35, w.y);
    } else {
      // Roughcast wall body
      c *= (0.88 + 0.14 * nz) * (0.93 + 0.12 * nCoarse);
      // Splash dirt just above plinth
      c *= 1.0 - 0.18 * (1.0 - smoothstep(0.0, 0.65, yy));
      // Rain streaks
      c *= 1.0 - (0.07 + 0.07 * isEast) * smoothstep(0.58, 0.92, nStreak);
      // Patched plaster & exposed brick/mortar on weathered / East walls
      float patchM = smoothstep(0.76 - 0.11 * isEast, 0.84 - 0.08 * isEast, nPatch);
      vec3 patchCol = mix(c * 0.88, vec3(0.22, 0.13, 0.10) * (0.85 + 0.3 * nz), isEast * 0.75);
      c = mix(c, patchCol, patchM * (0.35 + 0.45 * isEast) * det2);

      float sh = mix(2.72, 3.02, bHas(fl, 128.0));
      // Optional horizontal belt course (Gesims) between storeys
      if (bHas(fl, 512.0) > 0.5) {
        float belt = 1.0 - smoothstep(0.06, 0.09 + aa, abs(mod(yy, sh) - 0.05));
        float quoin = (1.0 - smoothstep(0.32, 0.35 + aa, min(w.x, len - w.x))) * step(0.5, fract(yy / 0.45));
        c = mix(c, c * 1.14 + vec3(0.03), max(belt, quoin * 0.6) * det2);
      }

      float st = floor(yy / sh);
      float v = yy - st * sh;
      float isGable = bHas(fl, 256.0);
      float hasWin = bHas(fl, 1.0);
      float hasDoor = bHas(fl, 4.0);
      float hasShop = bHas(fl, 8.0);
      float hasGate = bHas(fl, 16.0);
      float hasStair = bHas(fl, 64.0);
      float hasStable = bHas(fl, 1024.0);

      // Ground-floor shop front (townhouse / inn)
      if (hasShop > 0.5 && st < 0.5 && isGable < 0.5 && len > 6.0) {
        // Dark fascia signboard band (no readable text)
        float fascia = smoothstep(2.18 - aa, 2.18 + aa, v) * (1.0 - smoothstep(2.58 - aa, 2.58 + aa, v)) * smoothstep(0.4, 0.5, w.x) * (1.0 - smoothstep(len - 0.5, len - 0.4, w.x));
        c = mix(c, vTimber * 0.85 + vec3(0.04), fascia * det2);
        // Shop bays spaced every ~4.5m
        float nS = max(1.0, floor((len - 1.2) / 4.2));
        float spS = (len - 1.0) / nS;
        float sx = w.x - 0.5;
        float si = clamp(floor(sx / spS), 0.0, nS - 1.0);
        float lu = sx - (si + 0.5) * spS;
        float isEnt = step(abs(si - floor(nS * 0.5)), 0.1) * step(0.35, lu / spS + 0.5);
        float sw = min(spS * 0.38, 1.55);
        float inShop = (1.0 - smoothstep(sw - aa, sw + aa, abs(lu))) * smoothstep(0.35 - aa, 0.35 + aa, v) * (1.0 - smoothstep(2.08 - aa, 2.08 + aa, v)) * step(0.5, w.x) * step(w.x, len - 0.5);
        float inFrame = (1.0 - smoothstep(sw - 0.08 - aa, sw - 0.08 + aa, abs(lu))) * smoothstep(0.43 - aa, 0.43 + aa, v) * (1.0 - smoothstep(2.0 - aa, 2.0 + aa, v));
        float shopLit = step(0.45, lt_hash(vec2(si + floor(vWPos.x * 0.5), floor(vWPos.z * 0.5))));
        vec3 sGlass = mix(vec3(0.03, 0.04, 0.05), vec3(0.28, 0.21, 0.11), shopLit * (0.8 - 0.4 * isEast));
        vec3 sCol = mix(vTimber * 0.7, sGlass, inFrame);
        c = mix(c, sCol, inShop * det2);
      } else if (hasWin + hasDoor + hasGate + hasStable > 0.5) {
        // Standard window / door / gateway / stairwell grid in metres
        float sp = mix(2.6, 3.0, bHas(fl, 128.0));
        float nW = max(1.0, floor((len - 1.2) / sp) + 1.0);
        float off = (len - (nW - 1.0) * sp) * 0.5;
        float wi = clamp(floor((w.x - off) / sp + 0.5), 0.0, nW - 1.0);
        float dx = abs(w.x - (off + wi * sp));
        float wSeed = lt_hash(vec2(wi * 13.7 + st * 29.3 + floor(vWPos.x * 0.4), floor(vWPos.z * 0.4) + 7.1));

        // Stairwell vertical strip on apartment blocks every ~5 bays
        float isStairBay = hasStair * step(0.9, nW - 2.0) * step(abs(mod(wi + 2.0, 5.0) - 2.0), 0.1) * (1.0 - isGable);
        // Ground-floor door(s): center bay, or every 5th bay on long buildings
        float isDoorBay = hasDoor * (1.0 - isGable) * step(st, 0.5) * max(
          step(abs(wi - floor(nW * 0.5)), 0.1),
          step(7.5, nW) * step(abs(mod(wi + 2.0, 5.0) - 2.0), 0.1)
        );
        // Arched / wide carriage gateway at center ground floor
        float isGateBay = hasGate * (1.0 - isGable) * step(st, 0.5) * step(abs(w.x - len * 0.5), 1.45);

        if (isGateBay > 0.5) {
          float gx = abs(w.x - len * 0.5);
          float archY = 2.05 + sqrt(max(0.0, 1.0 - min(1.0, (gx / 1.35) * (gx / 1.35)))) * 0.45;
          float inG = (1.0 - smoothstep(1.35 - aa, 1.35 + aa, gx)) * (1.0 - smoothstep(archY - aa, archY + aa, v));
          float plankG = 0.85 + 0.15 * step(0.1, fract(w.x / 0.22));
          c = mix(c, vTimber * 0.65 * plankG, inG * det2);
        } else if (isStairBay > 0.5) {
          // Tall narrow stairwell landing window, offset vertically by half a storey
          float sv = mod(yy + sh * 0.45, sh);
          float inS = (1.0 - smoothstep(0.38 - aa, 0.38 + aa, dx)) * smoothstep(0.25 - aa, 0.25 + aa, sv) * (1.0 - smoothstep(sh - 0.35 - aa, sh - 0.35 + aa, sv));
          float inSG = (1.0 - smoothstep(0.31 - aa, 0.31 + aa, dx)) * smoothstep(0.32 - aa, 0.32 + aa, sv) * (1.0 - smoothstep(sh - 0.42 - aa, sh - 0.42 + aa, sv));
          float bar = 1.0 - smoothstep(0.025, 0.03 + aa, abs(fract(sv / 0.55) - 0.5) * 0.55);
          vec3 sGlass = mix(vec3(0.04, 0.05, 0.06), vec3(0.22, 0.19, 0.13), step(0.7, wSeed));
          vec3 sCol = mix(vec3(0.45, 0.44, 0.41), sGlass, inSG * (1.0 - bar * 0.65 * det));
          c = mix(c, sCol, inS * det2);
        } else if (isDoorBay > 0.5) {
          float inD = (1.0 - smoothstep(0.55 - aa, 0.55 + aa, dx)) * (1.0 - smoothstep(2.18 - aa, 2.18 + aa, v));
          float inDF = (1.0 - smoothstep(0.46 - aa, 0.46 + aa, dx)) * smoothstep(0.06, 0.09, v) * (1.0 - smoothstep(2.10 - aa, 2.10 + aa, v));
          float transom = smoothstep(1.62 - aa, 1.62 + aa, v) * (1.0 - smoothstep(2.04 - aa, 2.04 + aa, v)) * (1.0 - smoothstep(0.36 - aa, 0.36 + aa, dx));
          vec3 dCol = mix(vec3(0.58, 0.56, 0.52) * (1.0 - 0.25 * isEast), vTimber * 0.72, inDF);
          dCol = mix(dCol, vec3(0.05, 0.06, 0.07), transom * det);
          c = mix(c, dCol, inD * det2);
        } else if (hasWin + hasStable > 0.5) {
          float hw = hasStable > 0.5 ? 0.42 : (isGable > 0.5 ? 0.40 : 0.48);
          float wy0 = hasStable > 0.5 ? 1.45 : 0.84;
          float wy1 = hasStable > 0.5 ? 2.05 : mix(2.04, 2.24, bHas(fl, 128.0));
          // Painted plaster surround (Faschen) + stone sill
          float inSur = (1.0 - smoothstep(hw + 0.11 - aa, hw + 0.11 + aa, dx)) * smoothstep(wy0 - 0.08 - aa, wy0 - 0.08 + aa, v) * (1.0 - smoothstep(wy1 + 0.10 - aa, wy1 + 0.10 + aa, v));
          float inSill = (1.0 - smoothstep(hw + 0.14 - aa, hw + 0.14 + aa, dx)) * smoothstep(wy0 - 0.10 - aa, wy0 - 0.10 + aa, v) * (1.0 - smoothstep(wy0 + 0.02 - aa, wy0 + 0.02 + aa, v));
          vec3 surCol = mix(c * 1.16 + vec3(0.03), c * 1.04, isEast);
          c = mix(c, surCol, inSur * (1.0 - hasStable) * 0.65 * det2);
          c = mix(c, vec3(0.34, 0.33, 0.30) * (1.0 - 0.2 * isEast), inSill * det2);

          // Window opening, frame, mullions, curtains, warm interior light, closed/open shutters
          float inW = (1.0 - smoothstep(hw - aa, hw + aa, dx)) * smoothstep(wy0 - aa, wy0 + aa, v) * (1.0 - smoothstep(wy1 - aa, wy1 + aa, v));
          float inG = (1.0 - smoothstep(hw - 0.07 - aa, hw - 0.07 + aa, dx)) * smoothstep(wy0 + 0.07 - aa, wy0 + 0.07 + aa, v) * (1.0 - smoothstep(wy1 - 0.07 - aa, wy1 - 0.07 + aa, v));
          float mull = max(1.0 - smoothstep(0.025, 0.032 + aa, dx), 1.0 - smoothstep(0.025, 0.032 + aa, abs(v - mix(wy0, wy1, 0.56))));
          vec3 frameCol = mix(vec3(0.68, 0.66, 0.60), vec3(0.36, 0.34, 0.30), isEast);
          float lit = step(0.84 + 0.07 * isEast, wSeed);
          float curt = step(0.45, wSeed) * (1.0 - lit) * smoothstep(wy0 + 0.1, wy1 - 0.15, v);
          vec3 glass = vec3(0.025, 0.033, 0.042) + vec3(0.035, 0.045, 0.055) * smoothstep(wy0, wy1, v);
          glass = mix(glass, vec3(0.34, 0.33, 0.29), curt * 0.42 * det);
          glass = mix(glass, vec3(0.42, 0.30, 0.14), lit * 0.85);
          float shutClosed = bHas(fl, 2.0) * step(0.82, lt_hash(vec2(wi * 5.3 + st * 11.1, wSeed * 19.0)));
          vec3 wc = mix(frameCol, glass, inG * (1.0 - mull * det));
          wc = mix(wc, vTimber * (0.85 + 0.15 * step(0.5, fract(v / 0.1))), shutClosed);
          c = mix(c, wc, inW * det2);

          // Open flanking shutters (when not closed)
          if (bHas(fl, 2.0) > 0.5 && shutClosed < 0.5) {
            float inSh = step(hw + 0.03, dx) * step(dx, hw + 0.44) * step(wy0, v) * step(v, wy1);
            float slat = 0.86 + 0.14 * step(0.5, fract(v / 0.11));
            c = mix(c, vTimber * slat, inSh * det2);
          }
        }
      }
    }
  } else if (t < 21.5) {
    // 21: Slate-hung wall / gable (Schieferverkleidung)
    float rh = 0.22, tw = 0.28;
    float row = floor(w.y / rh), rv = fract(w.y / rh);
    float txs = w.x / tw + 0.5 * mod(row, 2.0), tu = fract(txs);
    c *= 0.84 + 0.26 * lt_hash(vec2(floor(txs), row));
    c *= mix(1.0, 0.74 + 0.26 * smoothstep(0.0, 0.5, rv), det);
    c *= 1.0 - 0.25 * (1.0 - smoothstep(0.0, 0.08, min(tu, 1.0 - tu))) * det;
    // Attic / gable windows on slate-hung gable
    if (bHas(fl, 1.0) > 0.5 && yy > 0.1) {
      float dx = abs(w.x - len * 0.5);
      float wOff = len > 8.5 ? 1.4 : 0.0;
      float dx2 = wOff > 0.5 ? abs(dx - wOff) : dx;
      float inW = (1.0 - smoothstep(0.42 - aa, 0.42 + aa, dx2)) * smoothstep(0.55 - aa, 0.55 + aa, yy) * (1.0 - smoothstep(1.65 - aa, 1.65 + aa, yy));
      float inG = (1.0 - smoothstep(0.34 - aa, 0.34 + aa, dx2)) * smoothstep(0.63 - aa, 0.63 + aa, yy) * (1.0 - smoothstep(1.57 - aa, 1.57 + aa, yy));
      vec3 frameC = mix(vec3(0.68, 0.67, 0.62), vec3(0.40, 0.39, 0.36), isEast);
      c = mix(c, mix(frameC, vec3(0.03, 0.038, 0.048), inG), inW * det2);
    }
  } else if (t < 22.5) {
    // 22: Weathered clay roof tiles (Biberschwanz / Pfannen), metric non-stretching
    float rh = 0.32, tw = 0.24;
    float row = floor(w.y / rh), rv = fract(w.y / rh);
    float txs = w.x / tw + 0.5 * mod(row, 2.0), tu = fract(txs);
    c *= 0.82 + 0.28 * lt_hash(vec2(floor(txs), row));
    c *= mix(1.0, 0.68 + 0.32 * smoothstep(0.0, 0.55, rv), det);
    c *= 1.0 - 0.28 * (1.0 - smoothstep(0.0, 0.08, min(tu, 1.0 - tu))) * det;
    c = mix(c, c * vec3(0.72, 0.78, 0.58), smoothstep(0.56, 0.86, nCoarse) * 0.45);
    c *= 0.86 + 0.14 * smoothstep(0.0, 0.8, w.y); // eave darkening
  } else if (t < 23.5) {
    // 23: Dark slate roof (Schieferdach)
    float rh = 0.20, tw = 0.28;
    float row = floor(w.y / rh), rv = fract(w.y / rh);
    float txs = w.x / tw + 0.5 * mod(row, 2.0), tu = fract(txs);
    c *= 0.84 + 0.26 * lt_hash(vec2(floor(txs), row));
    c *= mix(1.0, 0.72 + 0.28 * smoothstep(0.0, 0.5, rv), det);
    c *= 1.0 - 0.24 * (1.0 - smoothstep(0.0, 0.08, min(tu, 1.0 - tu))) * det;
    c = mix(c, c * vec3(0.76, 0.82, 0.66), smoothstep(0.62, 0.90, nCoarse) * 0.32);
  } else if (t < 24.5) {
    // 24: Vertical weathered timber planks + stone plinth + optional barn double-gate
    if (yy < 0.0) {
      float pr = floor((w.y + 4.0) / 0.34), pb = w.x / 0.55 + 0.5 * mod(pr, 2.0);
      c = vec3(0.22, 0.21, 0.19) * (0.8 + 0.35 * lt_hash(vec2(floor(pb), pr)));
    } else {
      float pb = w.x / 0.22, bid = floor(pb), pu = fract(pb);
      float gap = 1.0 - smoothstep(0.0, 0.07 + fw, min(pu, 1.0 - pu));
      c *= (0.80 + 0.32 * lt_hash(vec2(bid, 3.0))) * (0.9 + 0.18 * nz);
      c *= 1.0 - 0.42 * gap * det;
      c *= 1.0 - 0.22 * (1.0 - smoothstep(0.0, 0.9, yy));
      if (bHas(fl, 16.0) > 0.5) {
        float gx = abs(w.x - len * 0.5);
        float inG = step(gx, min(1.85, len * 0.32)) * step(yy, 3.4);
        float zb = min(min(abs(yy - 0.35), abs(yy - 3.05)), abs(gx - 0.04));
        c = mix(c, c * 0.65, inG);
        c = mix(c, vTimber * 0.85, inG * (1.0 - smoothstep(0.07, 0.1 + fw, zb)) * det);
      }
      if (bHas(fl, 1024.0) > 0.5 && yy > 3.5) {
        float lx = abs(w.x - len * 0.5);
        float inL = step(lx, 0.55) * step(3.7, yy) * step(yy, 4.65);
        c = mix(c, vec3(0.04, 0.035, 0.03), inL * det2);
      }
    }
  } else if (t < 25.5) {
    // 25: Brick (chimneys, barns, textile works, stations, fire stations)
    if (yy < 0.0 && bHas(fl, 1.0) + bHas(fl, 16.0) > 0.5) {
      float pr = floor((w.y + 4.0) / 0.32), pb = w.x / 0.58 + 0.5 * mod(pr, 2.0);
      c = vec3(0.22, 0.21, 0.19) * (0.82 + 0.3 * lt_hash(vec2(floor(pb), pr)));
    } else {
      float row = floor((w.y + 4.0) / 0.09), bxs = w.x / 0.25 + 0.5 * mod(row, 2.0);
      float bu = fract(bxs), bv = fract((w.y + 4.0) / 0.09);
      float mort = 1.0 - smoothstep(0.0, 0.11 + fw, min(min(bu, 1.0 - bu) * 0.25, min(bv, 1.0 - bv) * 0.09));
      c *= 0.82 + 0.28 * lt_hash(vec2(floor(bxs), row));
      c *= (0.90 + 0.14 * nCoarse) * (1.0 - 0.12 * isEast * smoothstep(0.55, 0.9, nStreak));
      c = mix(c, vec3(0.32, 0.30, 0.27), mort * 0.45 * det);
      // Tall multi-pane industrial / station windows
      if (bHas(fl, 1.0) > 0.5 && yy > 0.0) {
        float sp = bHas(fl, 128.0) > 0.5 ? 3.2 : 2.6;
        float nW = max(1.0, floor((len - 1.4) / sp) + 1.0);
        float off = (len - (nW - 1.0) * sp) * 0.5;
        float wi = clamp(floor((w.x - off) / sp + 0.5), 0.0, nW - 1.0);
        float dx = abs(w.x - (off + wi * sp));
        float sh = 3.6, st = floor(yy / sh), v = yy - st * sh;
        float hw = bHas(fl, 128.0) > 0.5 ? 0.95 : 0.55;
        float inW = (1.0 - smoothstep(hw - aa, hw + aa, dx)) * smoothstep(0.75 - aa, 0.75 + aa, v) * (1.0 - smoothstep(3.15 - aa, 3.15 + aa, v));
        float gx = abs(fract(dx / 0.32) - 0.5) * 0.32, gy = abs(fract(v / 0.42) - 0.5) * 0.42;
        float grid = max(1.0 - smoothstep(0.02, 0.028 + aa, gx), 1.0 - smoothstep(0.02, 0.028 + aa, gy));
        vec3 fGlass = vec3(0.03, 0.04, 0.05) + vec3(0.04, 0.05, 0.06) * smoothstep(0.75, 3.15, v);
        c = mix(c, mix(fGlass, vec3(0.18, 0.19, 0.20), grid * 0.75 * det), inW * det2);
      }
      // Loading / fire-station wide bay doors
      if (bHas(fl, 16.0) > 0.5 && yy > 0.0 && yy < 3.4) {
        float isFireBay = bHas(fl, 1024.0);
        float bx = isFireBay > 0.5 ? abs(abs(w.x - len * 0.5) - min(2.2, len * 0.22)) : abs(w.x - len * 0.5);
        float bw = isFireBay > 0.5 ? 1.45 : min(1.85, len * 0.3);
        float inG = (1.0 - smoothstep(bw - aa, bw + aa, bx)) * (1.0 - smoothstep(3.15 - aa, 3.15 + aa, yy));
        float panel = 0.86 + 0.14 * step(0.08, fract(yy / 0.45));
        vec3 doorC = isFireBay > 0.5 ? vTimber * panel : vTimber * 0.65;
        c = mix(c, doorC, inG * det2);
      }
    }
  } else if (t < 26.5) {
    // 26: Corrugated asbestos-cement / sheet metal (Welleternit / Wellblech)
    float rib = abs(fract(w.x / 0.28) - 0.5) * 2.0;
    c *= 0.92 + 0.14 * nCoarse;
    c *= 1.0 - 0.18 * (1.0 - smoothstep(0.0, 0.22 + fw, rib)) * det;
    c = mix(c, vec3(0.22, 0.14, 0.09), smoothstep(0.68, 0.94, nStreak) * 0.32);
  } else if (t < 27.5) {
    // 27: Church & civic stone/plaster: tall round-arched windows, belfry louver slits, round clock face
    c *= (0.89 + 0.14 * nz) * (0.93 + 0.12 * nCoarse);
    c *= 1.0 - 0.16 * (1.0 - smoothstep(0.0, 0.8, w.y));
    if (bHas(fl, 1.0) > 0.5 && yy > 0.0) {
      float sp = 3.8;
      float nW = max(1.0, floor((len - 1.8) / sp) + 1.0);
      float off = (len - (nW - 1.0) * sp) * 0.5;
      float wi = clamp(floor((w.x - off) / sp + 0.5), 0.0, nW - 1.0);
      float dx = abs(w.x - (off + wi * sp));
      float hw = 0.68, wy0 = 1.6, wy1 = 5.6;
      float archD = length(vec2(dx / hw, max(0.0, yy - (wy1 - hw)) / hw));
      float inW = (1.0 - smoothstep(hw - aa, hw + aa, dx)) * smoothstep(wy0 - aa, wy0 + aa, yy) * (1.0 - smoothstep(1.0 - aa, 1.0 + aa, archD));
      float mull = max(1.0 - smoothstep(0.03, 0.04 + aa, dx), 1.0 - smoothstep(0.03, 0.04 + aa, abs(fract(yy / 0.9) - 0.5) * 0.9));
      vec3 cGlass = vec3(0.03, 0.038, 0.048) + vec3(0.04, 0.05, 0.06) * smoothstep(wy0, wy1, yy);
      c = mix(c, mix(cGlass, vec3(0.32, 0.31, 0.28), mull * 0.65 * det), inW * det2);
    }
    // Belfry louver openings (church tower / turret)
    if (bHas(fl, 16.0) > 0.5 && yy > 0.5) {
      float dx = abs(w.x - len * 0.5);
      float hw = min(0.65, len * 0.18);
      float inB = (1.0 - smoothstep(hw - aa, hw + aa, dx)) * smoothstep(1.2 - aa, 1.2 + aa, yy) * (1.0 - smoothstep(3.6 - aa, 3.6 + aa, yy));
      float louv = 0.55 + 0.45 * step(0.45, fract(yy / 0.18));
      c = mix(c, vec3(0.05, 0.05, 0.055) * louv, inB * det2);
    }
    // Round civic / church tower clock face with dark rim and hands (fl & 64)
    if (bHas(fl, 64.0) > 0.5) {
      float cy = sb + 1.55;
      vec2 dp = vec2(w.x - len * 0.5, w.y - cy);
      float cr = min(0.92, len * 0.22);
      float rDist = length(dp);
      float inRim = 1.0 - smoothstep(cr - aa, cr + aa, rDist);
      float inDial = 1.0 - smoothstep(cr * 0.86 - aa, cr * 0.86 + aa, rDist);
      float handH = (1.0 - smoothstep(0.045, 0.055 + aa, abs(dp.x))) * step(0.0, dp.y) * step(dp.y, cr * 0.62);
      float handM = (1.0 - smoothstep(0.04, 0.05 + aa, abs(dp.y))) * step(0.0, dp.x) * step(dp.x, cr * 0.48);
      vec3 dialC = mix(vec3(0.14, 0.14, 0.13), vec3(0.76, 0.74, 0.68), inDial);
      dialC = mix(dialC, vec3(0.05, 0.05, 0.06), max(handH, handM) * det);
      c = mix(c, dialC, inRim * det2);
    }
  } else if (t < 28.5) {
    // 28: Solid weathered trim, gutters, metal, stone sills, inn sign, factory glazing
    c *= 0.92 + 0.12 * nz;
  } else if (t > 31.5 && t < 32.5) {
    // 32: Damaged plaster wall: blown-out black windows (glass gone), soot plumes above windows, broken plaster over brick
    if (yy < 0.0) {
      float pr = floor((w.y + 4.0) / 0.32), pb = w.x / 0.58 + 0.5 * mod(pr, 2.0);
      c = vec3(0.18, 0.17, 0.15) * (0.8 + 0.32 * lt_hash(vec2(floor(pb), pr)));
    } else {
      c *= (0.82 + 0.14 * nz) * (0.88 + 0.14 * nCoarse);
      // Exposed brick patches where plaster spalled off
      float spall = smoothstep(0.56, 0.72, nPatch);
      float rowB = floor((w.y + 4.0) / 0.09), bxB = w.x / 0.25 + 0.5 * mod(rowB, 2.0);
      vec3 brkC = vec3(0.24, 0.12, 0.09) * (0.78 + 0.34 * lt_hash(vec2(floor(bxB), rowB)));
      c = mix(c, brkC, spall * 0.85 * det2);
      // General smoke & soot wash near top and streaks
      c *= 1.0 - 0.32 * smoothstep(0.45, 0.88, nStreak);
      if (bHas(fl, 1.0) + bHas(fl, 4.0) + bHas(fl, 8.0) > 0.5) {
        float sh = mix(2.72, 3.02, bHas(fl, 128.0));
        float sp = mix(2.6, 3.0, bHas(fl, 128.0));
        float nW = max(1.0, floor((len - 1.2) / sp) + 1.0);
        float off = (len - (nW - 1.0) * sp) * 0.5;
        float wi = clamp(floor((w.x - off) / sp + 0.5), 0.0, nW - 1.0);
        float dx = abs(w.x - (off + wi * sp));
        float st = floor(yy / sh), v = yy - st * sh;
        float hw = 0.48, wy0 = 0.84, wy1 = mix(2.04, 2.24, bHas(fl, 128.0));
        float wSeed = lt_hash(vec2(wi * 11.3 + st * 23.1, floor(vWPos.x * 0.4) + 3.7));
        // Rising soot plume above ~65% of windows
        float plume = step(0.35, wSeed) * (1.0 - smoothstep(0.18, hw + 0.55, dx)) * smoothstep(wy1 - 0.1, wy1 + 0.2, v) * (1.0 - smoothstep(wy1 + 0.2, sh + 0.65, v));
        c = mix(c, vec3(0.035, 0.033, 0.032), plume * (0.58 + 0.3 * nStreak));
        // Blown-out hollow black window opening (glass gone)
        float inW = (1.0 - smoothstep(hw - aa, hw + aa, dx)) * smoothstep(wy0 - aa, wy0 + aa, v) * (1.0 - smoothstep(wy1 - aa, wy1 + aa, v));
        c = mix(c, vec3(0.015, 0.015, 0.016), inW * det2);
      }
    }
  } else if (t > 32.5 && t < 33.5) {
    // 33: Damaged roof: missing tile/slate patches showing dark void + scorch marks
    float rh = 0.28, tw = 0.26;
    float row = floor(w.y / rh), rv = fract(w.y / rh);
    float txs = w.x / tw + 0.5 * mod(row, 2.0), tu = fract(txs);
    float tid = lt_hash(vec2(floor(txs), row));
    c *= 0.80 + 0.28 * tid;
    c *= mix(1.0, 0.70 + 0.30 * smoothstep(0.0, 0.55, rv), det);
    c *= 1.0 - 0.26 * (1.0 - smoothstep(0.0, 0.08, min(tu, 1.0 - tu))) * det;
    // Missing individual tiles & clusters exposing dark charred battens
    float miss = step(0.76, tid * 0.55 + nPatch * 0.65);
    c = mix(c, vec3(0.035, 0.030, 0.028), miss * 0.92 * det2);
    // Scorch marks
    c *= 1.0 - 0.55 * smoothstep(0.55, 0.85, nCoarse);
  } else if (t > 33.5 && t < 34.5) {
    // 34: Charred wood / burnt beams and rafters
    float grain = abs(fract(w.y * 5.0 + nz * 0.4) - 0.5) * 2.0;
    c = mix(vec3(0.03, 0.026, 0.024), vec3(0.09, 0.075, 0.065), grain * 0.55 + nCoarse * 0.35);
    c = mix(c, vec3(0.16, 0.15, 0.14), smoothstep(0.72, 0.92, nPatch) * 0.45);
  } else if (t > 34.5 && t < 35.5) {
    // 35: Rubble heap (broken brick, grey plaster chunks, dark ash)
    vec2 cell = floor(w * 2.8);
    float rid = lt_hash(cell + floor(vWPos.xz * 2.0));
    vec3 chunk = rid < 0.35 ? vec3(0.24, 0.13, 0.10) : rid < 0.72 ? vec3(0.28, 0.26, 0.23) : vec3(0.10, 0.095, 0.09);
    c = mix(c * 0.45, chunk, 0.75) * (0.78 + 0.36 * nz);
    c *= 0.80 + 0.28 * nCoarse;
  } else if (t > 35.5 && t < 36.5) {
    // 36: Broken plaster over exposed brick / scorched interior masonry
    float row = floor((w.y + 4.0) / 0.09), bxs = w.x / 0.25 + 0.5 * mod(row, 2.0);
    vec3 brk = vec3(0.22, 0.11, 0.085) * (0.78 + 0.34 * lt_hash(vec2(floor(bxs), row)));
    c = mix(c * 0.65, brk, smoothstep(0.32, 0.68, nPatch) * 0.75);
    c *= 0.68 + 0.32 * (1.0 - smoothstep(0.45, 0.85, nStreak));
  } else if (t > 36.5 && t < 37.5) {
    // 37: Soot-blackened stone / brick / plank wall (church, works, barn, chimney)
    c *= (0.78 + 0.16 * nz) * (0.82 + 0.18 * nCoarse);
    c *= 1.0 - 0.52 * smoothstep(0.38, 0.84, nStreak);
    if (bHas(fl, 1.0) > 0.5 && yy > 0.0) {
      float sp = bHas(fl, 128.0) > 0.5 ? 3.5 : 2.8;
      float nW = max(1.0, floor((len - 1.4) / sp) + 1.0);
      float off = (len - (nW - 1.0) * sp) * 0.5;
      float wi = clamp(floor((w.x - off) / sp + 0.5), 0.0, nW - 1.0);
      float dx = abs(w.x - (off + wi * sp));
      float hw = bHas(fl, 128.0) > 0.5 ? 0.75 : 0.52;
      float inW = (1.0 - smoothstep(hw - aa, hw + aa, dx)) * smoothstep(1.0 - aa, 1.0 + aa, mod(yy, 3.6)) * (1.0 - smoothstep(3.1 - aa, 3.1 + aa, mod(yy, 3.6)));
      float plume = (1.0 - smoothstep(0.2, hw + 0.5, dx)) * smoothstep(2.9, 3.3, mod(yy, 3.6));
      c = mix(c, vec3(0.025, 0.024, 0.023), plume * 0.65);
      c = mix(c, vec3(0.014, 0.014, 0.015), inW * det2);
    }
  }
`;
