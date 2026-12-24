/* ============================================================
   Cold War Hex — 1985 Tactical Map Marker Designs (A, B, C)
   Self-contained Canvas 2D renderer using MIL-STD-2525 / APP-6
   NATO symbols (matching neon/nato.js geometry & morale colors).
   ============================================================ */

// ---- Constants matching neon/nato.js ----
const ROLE = {
  M1: 'armour', M60: 'armour', T72: 'armour', T64: 'armour',
  M3: 'cav_arm', BRDM: 'cav',
  ITV: 'at', ATGM: 'at',
  INF: 'mech', BMP: 'mech',
  M106: 'mortar', S2S1: 'sp_arty',
  M577: 'hq', BMPK: 'hq',
  M35: 'supply', URAL: 'supply',
};

const MORALE_COLOR = {
  steady: '#2f9e44',
  shaken: '#e09f1f',
  broken: '#d93829',
};

const COLORS = {
  usFill: '#7cc4fa',
  usDim: '#64859d',
  suFill: '#f4867c',
  suDim: '#9e6b66',
  ink: '#121614',
  paper: '#efe8d4',
  paperHi: '#f7f2e4',
  sel: '#ffd84d',
  ammo: '#f2c94c',
  ochre: '#b84a1f',
};

// ---- World & Terrain Geometry (Flat 2D Autumn Valley, 1000 x 1600) ----
const WORLD_W = 1000;
const WORLD_H = 1600;
const BRIDGE = { x: 500, y: 780 };

const RIVER_PTS = [
  [565, -20], [552, 180], [538, 380], [522, 580],
  [500, 780], [478, 980], [452, 1180], [428, 1390], [412, 1620],
];

const ROAD_MAIN = [
  [-20, 845], [140, 828], [240, 810], [365, 792],
  [500, 780], [655, 766], [820, 744], [1020, 722],
];

const ROAD_EAST_SPUR = [
  [655, 766], [692, 580], [724, 380], [742, 160], [755, -20],
];

const ROAD_WEST_LANE = [
  [235, 810], [218, 1020], [188, 1240], [160, 1480],
];

const WOODS = [
  // NW woods
  [[70, 190], [190, 160], [295, 225], [315, 340], [250, 420], [125, 435], [55, 330]],
  // Central-west copse
  [[280, 565], [368, 548], [405, 618], [365, 682], [285, 675], [252, 622]],
  // SW woods
  [[65, 1150], [210, 1130], [285, 1215], [268, 1350], [165, 1410], [60, 1345]],
  // NE ridge woods
  [[740, 175], [885, 160], [955, 265], [935, 415], [815, 455], [730, 365]],
  // SE woods
  [[685, 1030], [835, 1005], [940, 1100], [925, 1265], [785, 1320], [665, 1210]],
];

const VILLAGE_BUILDINGS = [
  [162, 766, 26, 16, -0.08], [198, 762, 22, 15, -0.05], [230, 756, 30, 17, -0.08],
  [268, 762, 20, 14, 0.05],  [175, 792, 18, 13, -0.06], [254, 784, 24, 14, -0.08],
  [170, 834, 28, 16, -0.08], [208, 832, 22, 16, -0.04], [244, 826, 26, 15, -0.08],
  [280, 820, 19, 14, 0.04],  [192, 858, 20, 14, -0.05], [225, 854, 24, 15, -0.06],
  [142, 795, 16, 24, -0.08], [262, 848, 18, 14, 0.02],
];

// ---- 45 Platoons (20 US, 25 SU) — Identical across Designs A, B, C ----
// 9 platoons tightly crowded around the bridge (500, 780): u01..u04 & e01..e05
const PLATOONS = [
  // === 9 BRIDGE CLUSTER PLATOONS ===
  { id: 'u01', side: 'US', type: 'M1',   x: 432, y: 792, dir: -0.08, veh: 4, morale: 'steady', ammo: 5, acted: false, watch: false },
  { id: 'u02', side: 'US', type: 'INF',  x: 454, y: 754, dir: 0.12,  veh: 3, morale: 'shaken', ammo: 4, acted: false, watch: false },
  { id: 'u03', side: 'US', type: 'ITV',  x: 422, y: 834, dir: -0.25, veh: 4, morale: 'steady', ammo: 2, acted: false, watch: true  },
  { id: 'u04', side: 'US', type: 'M3',   x: 468, y: 814, dir: -0.04, veh: 2, morale: 'steady', ammo: 4, acted: true,  watch: false },
  { id: 'e01', side: 'SU', type: 'T72',  x: 544, y: 774, dir: 3.05,  veh: 3, morale: 'steady', ammo: 4, acted: false, watch: false, presetOdds: { pct: 70, aspect: 'REAR',  tier: 'good' } },
  { id: 'e02', side: 'SU', type: 'BMP',  x: 528, y: 736, dir: 2.95,  veh: 2, morale: 'shaken', ammo: 3, acted: true,  watch: false },
  { id: 'e03', side: 'SU', type: 'T64',  x: 576, y: 804, dir: 3.12,  veh: 4, morale: 'steady', ammo: 5, acted: false, watch: false, presetOdds: { pct: 47, aspect: 'SIDE',  tier: 'med'  } },
  { id: 'e04', side: 'SU', type: 'ATGM', x: 556, y: 842, dir: 2.85,  veh: 3, morale: 'steady', ammo: 2, acted: false, watch: true,  presetOdds: { pct: 15, aspect: 'FRONT', tier: 'poor' } },
  { id: 'e05', side: 'SU', type: 'BMP',  x: 574, y: 742, dir: 3.22,  veh: 1, morale: 'broken', ammo: 1, acted: false, watch: false },

  // === 16 REMAINING FRIENDLY (US) PLATOONS ===
  { id: 'u05', side: 'US', type: 'M1',   x: 266, y: 790, dir: -0.06, veh: 4, morale: 'steady', ammo: 6, acted: false, watch: true  },
  { id: 'u06', side: 'US', type: 'M60',  x: 312, y: 668, dir: 0.18,  veh: 3, morale: 'steady', ammo: 4, acted: true,  watch: false },
  { id: 'u07', side: 'US', type: 'INF',  x: 222, y: 836, dir: -0.05, veh: 4, morale: 'steady', ammo: 5, acted: false, watch: false },
  { id: 'u08', side: 'US', type: 'M1',   x: 356, y: 545, dir: 0.22,  veh: 3, morale: 'shaken', ammo: 2, acted: false, watch: false },
  { id: 'u09', side: 'US', type: 'M3',   x: 392, y: 405, dir: 0.08,  veh: 4, morale: 'steady', ammo: 5, acted: false, watch: true  },
  { id: 'u10', side: 'US', type: 'M60',  x: 245, y: 468, dir: 0.10,  veh: 2, morale: 'steady', ammo: 4, acted: true,  watch: false },
  { id: 'u11', side: 'US', type: 'INF',  x: 196, y: 332, dir: 0.04,  veh: 3, morale: 'steady', ammo: 6, acted: false, watch: true  },
  { id: 'u12', side: 'US', type: 'ITV',  x: 356, y: 960, dir: -0.18, veh: 4, morale: 'steady', ammo: 5, acted: false, watch: true  },
  { id: 'u13', side: 'US', type: 'M1',   x: 306, y: 1085, dir: -0.10, veh: 4, morale: 'steady', ammo: 6, acted: false, watch: false },
  { id: 'u14', side: 'US', type: 'M60',  x: 248, y: 1185, dir: -0.05, veh: 2, morale: 'broken', ammo: 1, acted: true,  watch: false },
  { id: 'u15', side: 'US', type: 'INF',  x: 176, y: 1278, dir: -0.08, veh: 3, morale: 'steady', ammo: 5, acted: true,  watch: false },
  { id: 'u16', side: 'US', type: 'M106', x: 118, y: 735, dir: 0.00,  veh: 4, morale: 'steady', ammo: 3, acted: true,  watch: false },
  { id: 'u17', side: 'US', type: 'M106', x: 112, y: 922, dir: 0.00,  veh: 4, morale: 'steady', ammo: 2, acted: false, watch: false },
  { id: 'u18', side: 'US', type: 'M577', x: 138, y: 825, dir: 0.00,  veh: 4, morale: 'steady', ammo: 6, acted: true,  watch: false },
  { id: 'u19', side: 'US', type: 'M35',  x: 78,  y: 856, dir: 0.00,  veh: 4, morale: 'steady', ammo: 6, acted: true,  watch: false },
  { id: 'u20', side: 'US', type: 'M3',   x: 382, y: 1345, dir: -0.12, veh: 3, morale: 'steady', ammo: 4, acted: false, watch: true  },

  // === 20 REMAINING ENEMY (SU) PLATOONS ===
  { id: 'e06', side: 'SU', type: 'T72',  x: 672, y: 758, dir: 3.10,  veh: 4, morale: 'steady', ammo: 5, acted: false, watch: false },
  { id: 'e07', side: 'SU', type: 'T64',  x: 748, y: 732, dir: 3.08,  veh: 3, morale: 'steady', ammo: 4, acted: true,  watch: false },
  { id: 'e08', side: 'SU', type: 'BMP',  x: 686, y: 676, dir: 3.00,  veh: 4, morale: 'steady', ammo: 5, acted: false, watch: false },
  { id: 'e09', side: 'SU', type: 'T72',  x: 638, y: 556, dir: 2.95,  veh: 3, morale: 'shaken', ammo: 4, acted: false, watch: false },
  { id: 'e10', side: 'SU', type: 'BRDM', x: 608, y: 416, dir: 3.05,  veh: 2, morale: 'steady', ammo: 5, acted: false, watch: true  },
  { id: 'e11', side: 'SU', type: 'BMP',  x: 722, y: 462, dir: 3.12,  veh: 4, morale: 'steady', ammo: 6, acted: true,  watch: false },
  { id: 'e12', side: 'SU', type: 'T64',  x: 782, y: 356, dir: 3.14,  veh: 4, morale: 'steady', ammo: 5, acted: false, watch: false },
  { id: 'e13', side: 'SU', type: 'ATGM', x: 646, y: 288, dir: 3.00,  veh: 3, morale: 'steady', ammo: 2, acted: false, watch: true  },
  { id: 'e14', side: 'SU', type: 'T72',  x: 865, y: 248, dir: 3.14,  veh: 4, morale: 'steady', ammo: 6, acted: true,  watch: false },
  { id: 'e15', side: 'SU', type: 'BMP',  x: 658, y: 882, dir: 3.18,  veh: 3, morale: 'steady', ammo: 4, acted: true,  watch: false },
  { id: 'e16', side: 'SU', type: 'T72',  x: 742, y: 952, dir: 3.22,  veh: 4, morale: 'steady', ammo: 5, acted: false, watch: false },
  { id: 'e17', side: 'SU', type: 'T64',  x: 606, y: 1022, dir: 3.15, veh: 2, morale: 'broken', ammo: 1, acted: true,  watch: false },
  { id: 'e18', side: 'SU', type: 'BMP',  x: 718, y: 1118, dir: 3.12, veh: 3, morale: 'shaken', ammo: 4, acted: false, watch: false },
  { id: 'e19', side: 'SU', type: 'ATGM', x: 588, y: 1196, dir: 3.08, veh: 4, morale: 'steady', ammo: 5, acted: false, watch: true  },
  { id: 'e20', side: 'SU', type: 'BRDM', x: 542, y: 1348, dir: 3.02, veh: 3, morale: 'steady', ammo: 4, acted: true,  watch: false },
  { id: 'e21', side: 'SU', type: 'T72',  x: 892, y: 706, dir: 3.14,  veh: 4, morale: 'steady', ammo: 6, acted: false, watch: false },
  { id: 'e22', side: 'SU', type: 'S2S1', x: 898, y: 548, dir: 3.14,  veh: 4, morale: 'steady', ammo: 3, acted: true,  watch: false },
  { id: 'e23', side: 'SU', type: 'S2S1', x: 892, y: 902, dir: 3.14,  veh: 3, morale: 'steady', ammo: 2, acted: false, watch: false },
  { id: 'e24', side: 'SU', type: 'BMPK', x: 838, y: 800, dir: 3.14,  veh: 4, morale: 'steady', ammo: 6, acted: true,  watch: false },
  { id: 'e25', side: 'SU', type: 'URAL', x: 922, y: 780, dir: 3.14,  veh: 4, morale: 'steady', ammo: 6, acted: true,  watch: false },
];

// The game never tells the player which enemies have moved or hold fire, so none are shown that way.
for (const p of PLATOONS) if (p.side === 'SU') { p.acted = false; p.watch = false; }

// ---- Application State ----
const state = {
  design: 'A',          // 'A' | 'B' | 'C'
  zoomSlider: 0,        // 0..100 (0..33 far, 34..69 mid, 70..100 close)
  camX: BRIDGE.x,
  camY: BRIDGE.y,
  selectedId: 'u01',
  targetId: 'e01',
  oddsMode: 'good',     // 'good' (70% REAR) | 'med' (47% SIDE) | 'poor' (15% FRONT)
  expandedCluster: null,
};

// Hit-testing registry updated each frame (every interactive marker has >= 44px hit box)
let hitTargets = [];

// ---- Offscreen Symbol Sprite Cache (draw each symbol once, reuse) ----
const spriteCache = new Map();

function getSymbolSprite(type, side, w, h, dim, dpr) {
  const role = ROLE[type] || 'armour';
  const key = `${side}|${role}|${w}x${h}|${dim ? 1 : 0}|${dpr}`;
  const cached = spriteCache.get(key);
  if (cached) return cached;

  const pad = 4;
  const cw = Math.ceil((w + pad * 2) * dpr);
  const ch = Math.ceil((h + pad * 2) * dpr);
  const c = document.createElement('canvas');
  c.width = cw;
  c.height = ch;
  const g = c.getContext('2d');
  g.scale(dpr, dpr);
  g.translate(pad, pad);

  const isUS = side === 'US';
  const fill = isUS ? (dim ? COLORS.usDim : COLORS.usFill) : (dim ? COLORS.suDim : COLORS.suFill);
  const ink = dim ? '#2a3029' : COLORS.ink;

  // Map 68x39 core NATO frame coordinates into (w x h)
  const sx = w / 46;
  const sy = h / 34;
  g.save();
  g.scale(sx, sy);
  // Local coord system: frame centered at (23, 19), echelon dots at y=3.5
  const cx = 23;
  const cy = 19.5;

  // Echelon dots (••• platoon)
  g.fillStyle = ink;
  for (const dx of [-6, 0, 6]) {
    g.beginPath();
    g.arc(cx + dx, 3.2, 1.7, 0, Math.PI * 2);
    g.fill();
  }

  // Frame: blue rectangle (friendly) or red diamond (hostile)
  g.beginPath();
  if (isUS) {
    g.rect(3, 8, 40, 23);
  } else {
    g.moveTo(cx, 6.2);
    g.lineTo(44, cy);
    g.lineTo(cx, 32.8);
    g.lineTo(2, cy);
    g.closePath();
  }
  g.fillStyle = fill;
  g.fill();

  // Dimmed diagonal hatch inside frame for already moved & fired (non-color cue!)
  if (dim) {
    g.save();
    g.clip();
    g.strokeStyle = 'rgba(18,22,20,0.28)';
    g.lineWidth = 1.6;
    for (let x = -20; x < 64; x += 6.5) {
      g.beginPath();
      g.moveTo(x, 34);
      g.lineTo(x + 26, 5);
      g.stroke();
    }
    g.restore();
  }

  g.strokeStyle = ink;
  g.lineWidth = 2.2;
  g.lineJoin = 'miter';
  g.stroke();

  // HQ staff
  if (role === 'hq') {
    g.beginPath();
    if (isUS) {
      g.moveTo(3, 31);
      g.lineTo(3, 34);
    } else {
      g.moveTo(2, cy);
      g.lineTo(2, 34);
    }
    g.strokeStyle = ink;
    g.lineWidth = 2.4;
    g.stroke();
  }

  // Inner MIL-STD-2525 / APP-6 tactical icon
  g.strokeStyle = ink;
  g.fillStyle = ink;
  g.lineWidth = isUS ? 2.1 : 1.9;
  g.lineCap = 'butt';
  g.lineJoin = 'miter';

  const drawOval = (ox, oy, ow, oh) => {
    const r = oh / 2;
    g.beginPath();
    g.moveTo(ox + r, oy);
    g.lineTo(ox + ow - r, oy);
    g.arc(ox + ow - r, oy + r, r, -Math.PI / 2, Math.PI / 2);
    g.lineTo(ox + r, oy + oh);
    g.arc(ox + r, oy + r, r, Math.PI / 2, -Math.PI / 2);
    g.closePath();
    g.stroke();
  };

  if (role === 'armour') {
    if (isUS) drawOval(11, 13.5, 24, 12);
    else drawOval(13.5, 15, 19, 9);
  } else if (role === 'cav') {
    g.beginPath();
    if (isUS) { g.moveTo(3, 31); g.lineTo(43, 8); }
    else { g.moveTo(12.5, 26.5); g.lineTo(33.5, 12.5); }
    g.stroke();
  } else if (role === 'cav_arm') {
    g.beginPath();
    if (isUS) { g.moveTo(3, 31); g.lineTo(43, 8); }
    else { g.moveTo(12.5, 26.5); g.lineTo(33.5, 12.5); }
    g.stroke();
    if (isUS) drawOval(11, 13.5, 24, 12);
    else drawOval(13.5, 15, 19, 9);
  } else if (role === 'at') {
    g.beginPath();
    if (isUS) { g.moveTo(5, 30.5); g.lineTo(cx, 9.5); g.lineTo(41, 30.5); }
    else { g.moveTo(12.5, 26); g.lineTo(cx, 10.5); g.lineTo(33.5, 26); }
    g.stroke();
  } else if (role === 'mech') {
    g.beginPath();
    if (isUS) {
      g.moveTo(3, 8); g.lineTo(43, 31);
      g.moveTo(43, 8); g.lineTo(3, 31);
    } else {
      g.moveTo(12.5, 12.5); g.lineTo(33.5, 26.5);
      g.moveTo(33.5, 12.5); g.lineTo(12.5, 26.5);
    }
    g.stroke();
    if (isUS) drawOval(11, 13.5, 24, 12);
    else drawOval(13.5, 15, 19, 9);
  } else if (role === 'mortar') {
    g.beginPath();
    g.moveTo(cx, 25); g.lineTo(cx, 11.5);
    g.moveTo(18, 16); g.lineTo(cx, 10.8); g.lineTo(28, 16);
    g.stroke();
    g.beginPath();
    g.arc(cx, 25.8, 2.8, 0, Math.PI * 2);
    g.fill();
  } else if (role === 'sp_arty') {
    if (isUS) drawOval(11, 13.5, 24, 12);
    else drawOval(13.5, 15, 19, 9);
    g.beginPath();
    g.arc(cx, cy, 3.1, 0, Math.PI * 2);
    g.fill();
  } else if (role === 'hq') {
    g.font = '800 10.5px "Helvetica Neue", Arial, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('HQ', cx, cy + 0.5);
  } else if (role === 'supply') {
    g.beginPath();
    g.arc(cx, 18.5, 5.4, 0, Math.PI * 2);
    g.moveTo(cx - 5.4, 18.5); g.lineTo(cx + 5.4, 18.5);
    g.moveTo(cx, 13.1); g.lineTo(cx, 23.9);
    g.moveTo(13, 26.8); g.lineTo(33, 26.8);
    g.stroke();
  }

  g.restore();

  const entry = { canvas: c, pad, w, h };
  spriteCache.set(key, entry);
  return entry;
}

// ---- Pre-rendered Flat 2D Autumn Valley Terrain ----
let terrainCanvas = null;

function buildTerrainCanvas() {
  const c = document.createElement('canvas');
  c.width = WORLD_W;
  c.height = WORLD_H;
  const g = c.getContext('2d');

  // 1. Flat autumn valley floor (warm olive-ochre meadow)
  g.fillStyle = '#a5a474';
  g.fillRect(0, 0, WORLD_W, WORLD_H);

  // Subtle autumn fallow / harvested field patches (flat 2D map tinting)
  const fields = [
    [20, 40, 320, 150, '#b5a978'],
    [590, 50, 380, 180, '#9c9b6b'],
    [35, 520, 260, 200, '#b1a272'],
    [620, 520, 350, 200, '#a99e70'],
    [50, 910, 320, 210, '#9b9c6e'],
    [560, 880, 390, 190, '#b4a574'],
    [280, 1320, 220, 240, '#ae9f71'],
    [600, 1310, 350, 240, '#9c9b6c'],
  ];
  for (const [x, y, w, h, col] of fields) {
    g.fillStyle = col;
    g.fillRect(x, y, w, h);
    g.strokeStyle = 'rgba(58, 66, 44, 0.16)';
    g.lineWidth = 1.5;
    g.strokeRect(x, y, w, h);
  }

  // Valley elevation bands (flat topo contours, west & east rises)
  g.strokeStyle = 'rgba(84, 72, 48, 0.24)';
  g.lineWidth = 1.4;
  for (const band of [160, 270, 360]) {
    g.beginPath();
    g.moveTo(band, 0);
    g.bezierCurveTo(band + 40, 480, band - 30, 1080, band + 10, WORLD_H);
    g.stroke();
  }
  for (const band of [670, 790, 895]) {
    g.beginPath();
    g.moveTo(band, 0);
    g.bezierCurveTo(band - 35, 520, band + 35, 1040, band - 20, WORLD_H);
    g.stroke();
  }

  // 2. Dark autumn woods
  for (const poly of WOODS) {
    g.beginPath();
    poly.forEach(([x, y], i) => (i === 0 ? g.moveTo(x, y) : g.lineTo(x, y)));
    g.closePath();
    g.fillStyle = '#3f4b30';
    g.fill();
    g.strokeStyle = '#252d1c';
    g.lineWidth = 2.5;
    g.stroke();

    // Subtle dark canopy clusters + occasional autumn russet crown
    g.save();
    g.clip();
    let minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9;
    for (const [x, y] of poly) {
      if (x < minX) minX = x;
      if (y < minY) minY = y;
      if (x > maxX) maxX = x;
      if (y > maxY) maxY = y;
    }
    for (let y = minY + 12; y < maxY; y += 26) {
      for (let x = minX + 12; x < maxX; x += 26) {
        const h = ((x * 73 + y * 137) % 100) / 100;
        const ox = (h - 0.5) * 14;
        const oy = (((x * 41 + y * 97) % 100) / 100 - 0.5) * 14;
        g.beginPath();
        g.arc(x + ox, y + oy, 9 + (h * 5), 0, Math.PI * 2);
        g.fillStyle = h > 0.84 ? '#6e4728' : h > 0.45 ? '#313c24' : '#4a5738';
        g.fill();
      }
    }
    g.restore();
  }

  // 3. Winding river (flat topo blue-slate + banks)
  const strokePath = (pts, width, color) => {
    g.beginPath();
    pts.forEach(([x, y], i) => (i === 0 ? g.moveTo(x, y) : g.lineTo(x, y)));
    g.strokeStyle = color;
    g.lineWidth = width;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.stroke();
  };
  strokePath(RIVER_PTS, 58, '#6f7858'); // bank verge
  strokePath(RIVER_PTS, 48, '#2b3d4a'); // dark shore ink
  strokePath(RIVER_PTS, 42, '#5a8198'); // river water
  strokePath(RIVER_PTS, 14, '#6e96ad'); // center channel

  // 4. Secondary dirt roads & main valley road
  strokePath(ROAD_EAST_SPUR, 16, '#5c4d38');
  strokePath(ROAD_EAST_SPUR, 12, '#c5b088');
  strokePath(ROAD_WEST_LANE, 13, '#5c4d38');
  strokePath(ROAD_WEST_LANE, 9,  '#bfaa82');

  strokePath(ROAD_MAIN, 24, '#443828');
  strokePath(ROAD_MAIN, 19, '#d6bf92');
  // Center dashed line
  g.save();
  g.setLineDash([12, 12]);
  strokePath(ROAD_MAIN, 1.8, 'rgba(68,56,40,0.45)');
  g.restore();

  // 5. One Bridge at (500, 780)
  g.save();
  g.translate(BRIDGE.x, BRIDGE.y);
  g.rotate(-0.085);
  // Abutments
  g.fillStyle = '#4e4c45';
  g.strokeStyle = '#181c16';
  g.lineWidth = 2.5;
  g.fillRect(-38, -20, 76, 40);
  g.strokeRect(-38, -20, 76, 40);
  // Roadway deck
  g.fillStyle = '#c8beaa';
  g.fillRect(-36, -13, 72, 26);
  // Girder rails & bridge wing ticks
  g.strokeStyle = '#181c16';
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(-42, -17); g.lineTo(-36, -13); g.lineTo(36, -13); g.lineTo(42, -17);
  g.moveTo(-42, 17);  g.lineTo(-36, 13);  g.lineTo(36, 13);  g.lineTo(42, 17);
  g.stroke();
  g.restore();

  // 6. Village (flat roofs & crisp map ink)
  for (const [bx, by, bw, bh, rot] of VILLAGE_BUILDINGS) {
    g.save();
    g.translate(bx, by);
    g.rotate(rot);
    g.fillStyle = '#8f4c35';
    g.strokeStyle = '#1d1b17';
    g.lineWidth = 2;
    g.fillRect(-bw / 2, -bh / 2, bw, bh);
    g.strokeRect(-bw / 2, -bh / 2, bw, bh);
    // Roof ridge line
    g.beginPath();
    g.moveTo(-bw / 2 + 2, 0);
    g.lineTo(bw / 2 - 2, 0);
    g.strokeStyle = 'rgba(24,20,16,0.45)';
    g.lineWidth = 1.2;
    g.stroke();
    g.restore();
  }

  // 7. 1985 NATO 1 km UTM Grid (subtle printed map grid)
  g.strokeStyle = 'rgba(26, 36, 28, 0.16)';
  g.lineWidth = 1;
  for (let x = 200; x < WORLD_W; x += 200) {
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x, WORLD_H);
    g.stroke();
  }
  for (let y = 200; y < WORLD_H; y += 200) {
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(WORLD_W, y);
    g.stroke();
  }
  // Tiny map grid numbers along left/top edges
  g.fillStyle = 'rgba(24, 30, 22, 0.45)';
  g.font = 'bold 14px "Courier New", monospace';
  g.fillText('48', 206, 22);
  g.fillText('49', 406, 22);
  g.fillText('50', 606, 22);
  g.fillText('51', 806, 22);

  return c;
}

// ---- Camera & Zoom Helpers ----
function getZoomTier() {
  if (state.zoomSlider <= 33) return 'far';
  if (state.zoomSlider <= 69) return 'mid';
  return 'close';
}

function getScale(viewW, viewH) {
  // Base scale fits entire 1000x1600 world cleanly inside view at slider=0
  const fitScale = Math.min(viewW / WORLD_W, viewH / WORLD_H) * 1.02;
  const t = state.zoomSlider / 100;
  // Exponential zoom: 1.0x at far -> ~2.2x at mid -> ~4.4x at close
  return fitScale * Math.pow(4.4, t) * (1 + Math.max(0, t - 0.69) * 2.2);
}

function clampCamera(viewW, viewH, scale) {
  const halfW = viewW / (2 * scale);
  const halfH = viewH / (2 * scale);
  if (halfW * 2 >= WORLD_W) state.camX = WORLD_W / 2;
  else state.camX = Math.max(halfW, Math.min(WORLD_W - halfW, state.camX));

  if (halfH * 2 >= WORLD_H) state.camY = WORLD_H / 2;
  else state.camY = Math.max(halfH, Math.min(WORLD_H - halfH, state.camY));
}

function worldToScreen(wx, wy, viewW, viewH, scale) {
  return {
    x: (wx - state.camX) * scale + viewW / 2,
    y: (wy - state.camY) * scale + viewH / 2,
  };
}

function screenToWorld(sx, sy, viewW, viewH, scale) {
  return {
    x: (sx - viewW / 2) / scale + state.camX,
    y: (sy - viewH / 2) / scale + state.camY,
  };
}

// ---- Shared Status Glyphs (Non-Color-Alone) ----
function drawVehiclePips(ctx, x, y, w, h, alive, isUS, dim) {
  const count = 4;
  const gap = 2;
  const pw = (w - gap * (count - 1)) / count;
  const fill = isUS ? (dim ? '#92b4cc' : '#c8e9ff') : (dim ? '#c29994' : '#ffd0c9');
  for (let i = 0; i < count; i++) {
    const px = x + i * (pw + gap);
    ctx.fillStyle = i < alive ? fill : '#252924';
    ctx.fillRect(px, y, pw, h);
    ctx.strokeStyle = COLORS.ink;
    ctx.lineWidth = 1;
    ctx.strokeRect(px + 0.5, y + 0.5, pw - 1, h - 1);
  }
}

function drawMoraleBadge(ctx, cx, cy, morale, size = 11) {
  if (morale === 'steady') return;
  const half = size / 2;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = MORALE_COLOR[morale];
  ctx.strokeStyle = COLORS.ink;
  ctx.lineWidth = 1.6;

  if (morale === 'shaken') {
    // Amber diamond/square with dark zigzag crack (shape + color)
    ctx.fillRect(-half, -half, size, size);
    ctx.strokeRect(-half, -half, size, size);
    ctx.beginPath();
    ctx.moveTo(-half + 2.5, 1.5);
    ctx.lineTo(-1, -2.5);
    ctx.lineTo(1, 2.5);
    ctx.lineTo(half - 2.5, -1.5);
    ctx.strokeStyle = COLORS.ink;
    ctx.lineWidth = 1.8;
    ctx.stroke();
  } else if (morale === 'broken') {
    // Red square with bold white/ink X (shape + color)
    ctx.fillRect(-half, -half, size, size);
    ctx.strokeRect(-half, -half, size, size);
    ctx.beginPath();
    ctx.moveTo(-half + 2.5, -half + 2.5);
    ctx.lineTo(half - 2.5, half - 2.5);
    gLine(ctx, half - 2.5, -half + 2.5, -half + 2.5, half - 2.5);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.restore();
}

function gLine(ctx, x1, y1, x2, y2) {
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
}

function drawWatchBadge(ctx, cx, cy, size = 12) {
  const r = size / 2;
  ctx.save();
  ctx.translate(cx, cy);
  // Crisp square paper stamp with dark eye/watch reticle
  ctx.fillStyle = COLORS.paperHi;
  ctx.strokeStyle = COLORS.ink;
  ctx.lineWidth = 1.5;
  ctx.fillRect(-r, -r, size, size);
  ctx.strokeRect(-r, -r, size, size);
  // Eye almond + pupil
  ctx.beginPath();
  ctx.moveTo(-r + 2, 0);
  ctx.quadraticCurveTo(0, -r + 1.5, r - 2, 0);
  ctx.quadraticCurveTo(0, r - 1.5, -r + 2, 0);
  ctx.strokeStyle = COLORS.ink;
  ctx.lineWidth = 1.3;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, 1.8, 0, Math.PI * 2);
  ctx.fillStyle = COLORS.ink;
  ctx.fill();
  ctx.restore();
}

function drawLowAmmoBadge(ctx, cx, cy, size = 12) {
  const half = size / 2;
  ctx.save();
  ctx.translate(cx, cy);
  // Distinct upward triangle (warning shell silhouette) + '!'
  ctx.beginPath();
  ctx.moveTo(0, -half - 1);
  ctx.lineTo(half + 1, half);
  ctx.lineTo(-half - 1, half);
  ctx.closePath();
  ctx.fillStyle = COLORS.ammo;
  ctx.fill();
  ctx.strokeStyle = COLORS.ink;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // Exclamation bar
  ctx.fillStyle = COLORS.ink;
  ctx.fillRect(-0.9, -2.5, 1.8, 4.2);
  ctx.fillRect(-0.9, 2.8, 1.8, 1.6);
  ctx.restore();
}

function drawSelectionBrackets(ctx, x, y, w, h) {
  const pad = 4;
  const rx = x - pad;
  const ry = y - pad;
  const rw = w + pad * 2;
  const rh = h + pad * 2;
  const arm = 8;

  // Grease-pencil yellow backing outline
  ctx.save();
  ctx.strokeStyle = COLORS.ink;
  ctx.lineWidth = 5.5;
  ctx.strokeRect(rx, ry, rw, rh);
  ctx.strokeStyle = COLORS.sel;
  ctx.lineWidth = 3;
  ctx.strokeRect(rx, ry, rw, rh);

  // Corner L-brackets (readable even without color)
  ctx.strokeStyle = COLORS.ink;
  ctx.lineWidth = 2;
  const corners = [
    [rx - 2, ry - 2, 1, 1],
    [rx + rw + 2, ry - 2, -1, 1],
    [rx - 2, ry + rh + 2, 1, -1],
    [rx + rw + 2, ry + rh + 2, -1, -1],
  ];
  for (const [cx, cy, dx, dy] of corners) {
    ctx.beginPath();
    ctx.moveTo(cx, cy + dy * arm);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx + dx * arm, cy);
    ctx.stroke();
  }
  ctx.restore();
}

// ---- Close-Zoom Plain Vehicle Boxes (4-vehicle platoon formation) ----
function drawVehicleBoxes(ctx, p, sx, sy, scale) {
  const isUS = p.side === 'US';
  const hullFill = isUS ? '#5b6c46' : '#5e5642';
  const hullDim = isUS ? '#4b5542' : '#4f4a3f';
  // Formation offsets in world units (4-vehicle platoon wedge/line)
  const offsets = [
    [-11, -7],
    [11, -7],
    [-11, 9],
    [11, 9],
  ];
  const boxL = Math.max(10, 12 * scale * 0.48);
  const boxW = Math.max(6, 7.5 * scale * 0.48);

  ctx.save();
  ctx.translate(sx, sy);
  for (let i = 0; i < 4; i++) {
    const [ox, oy] = offsets[i];
    const vx = ox * scale * 0.48;
    const vy = oy * scale * 0.48;
    const alive = i < p.veh;

    ctx.save();
    ctx.translate(vx, vy);
    ctx.rotate(p.dir);
    if (alive) {
      // Plain rectangular vehicle hull box + simple directional tick
      ctx.fillStyle = p.acted ? hullDim : hullFill;
      ctx.strokeStyle = COLORS.ink;
      ctx.lineWidth = 1.6;
      ctx.fillRect(-boxL / 2, -boxW / 2, boxL, boxW);
      ctx.strokeRect(-boxL / 2, -boxW / 2, boxL, boxW);
      // Plain front gun/bow tick so heading is clear
      ctx.beginPath();
      ctx.moveTo(boxL * 0.1, 0);
      ctx.lineTo(boxL * 0.72, 0);
      ctx.strokeStyle = COLORS.ink;
      ctx.lineWidth = 1.8;
      ctx.stroke();
    } else {
      // Destroyed vehicle: dashed hollow box + X
      ctx.strokeStyle = 'rgba(20,24,18,0.55)';
      ctx.lineWidth = 1.2;
      ctx.setLineDash([2.5, 2]);
      ctx.strokeRect(-boxL / 2, -boxW / 2, boxL, boxW);
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.moveTo(-boxL / 3, -boxW / 3);
      ctx.lineTo(boxL / 3, boxW / 3);
      ctx.moveTo(boxL / 3, -boxW / 3);
      ctx.lineTo(-boxL / 3, boxW / 3);
      ctx.stroke();
    }
    ctx.restore();
  }
  ctx.restore();
}

// ---- Odds Calculation & Non-Overlapping Edge-Clamped Callout ----
function getTargetOdds(target) {
  if (target.presetOdds) return target.presetOdds;
  // Compute realistic aspect & odds from selected unit for any other tapped enemy
  const sel = PLATOONS.find(u => u.id === state.selectedId) || PLATOONS[0];
  const dx = sel.x - target.x;
  const dy = sel.y - target.y;
  const angleToShooter = Math.atan2(dy, dx);
  let diff = Math.abs(angleToShooter - target.dir) % (Math.PI * 2);
  if (diff > Math.PI) diff = Math.PI * 2 - diff;
  if (diff < Math.PI * 0.35) return { pct: 15, aspect: 'FRONT', tier: 'poor' };
  if (diff < Math.PI * 0.72) return { pct: 47, aspect: 'SIDE',  tier: 'med'  };
  return { pct: 70, aspect: 'REAR', tier: 'good' };
}

function rectsOverlap(a, b, pad = 0) {
  return !(
    a.x + a.w + pad <= b.x ||
    b.x + b.w + pad <= a.x ||
    a.y + a.h + pad <= b.y ||
    b.y + b.h + pad <= a.y
  );
}

function drawOddsCallout(ctx, targetBox, targetUnit, viewW, viewH, otherBoxes = []) {
  if (!targetBox || !targetUnit) return;
  const odds = getTargetOdds(targetUnit);
  const bw = 104;
  const bh = 66;
  const margin = 8;
  const gap = 14;

  const tcx = targetBox.x + targetBox.w / 2;
  const tcy = targetBox.y + targetBox.h / 2;

  // Try places in rings around the target; take the one that hides the least, then the nearest
  let chosen = null, bestScore = Infinity;
  for (const far of [0, 26, 60, 100]) for (let i = 0; i < 16; i++) {
    const a = -Math.PI / 2 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI / 8;
    const cx = tcx + Math.cos(a) * (targetBox.w / 2 + bw / 2 + gap + far), cy = tcy + Math.sin(a) * (targetBox.h / 2 + bh / 2 + gap + far);
    const c = { x: Math.max(margin, Math.min(viewW - bw - margin, cx - bw / 2)), y: Math.max(margin, Math.min(viewH - bh - margin, cy - bh / 2)), w: bw, h: bh };
    if (rectsOverlap(c, targetBox, 6)) continue;
    let score = Math.hypot(c.x + bw / 2 - tcx, c.y + bh / 2 - tcy);
    for (const o of otherBoxes) {
      const ox = Math.min(c.x + bw, o.x + o.w) - Math.max(c.x, o.x), oy = Math.min(c.y + bh, o.y + o.h) - Math.max(c.y, o.y);
      for (let q = 0.1; q < 1; q += 0.2) { const lx = tcx + (c.x + bw / 2 - tcx) * q, ly = tcy + (c.y + bh / 2 - tcy) * q; if (lx > o.x && lx < o.x + o.w && ly > o.y && ly < o.y + o.h) score += 25; }
      if (ox > 0 && oy > 0) score += 40 + ox * oy * (o.heavy ? 1 : 0.25);
    }
    if (score < bestScore) { bestScore = score; chosen = c; }
  }
  if (!chosen) return;

  // Target reticle around enemy marker (grease-pencil red-ochre crosshairs)
  ctx.save();
  ctx.strokeStyle = COLORS.ink;
  ctx.lineWidth = 4;
  ctx.strokeRect(targetBox.x - 3, targetBox.y - 3, targetBox.w + 6, targetBox.h + 6);
  ctx.strokeStyle = COLORS.ochre;
  ctx.lineWidth = 2.2;
  ctx.strokeRect(targetBox.x - 3, targetBox.y - 3, targetBox.w + 6, targetBox.h + 6);

  // Leader line from callout box edge to target perimeter (never crossing inside target)
  const bx = chosen.x + bw / 2;
  const by = chosen.y + bh / 2;
  const lx = bx - tcx, ly = by - tcy;
  const cut = Math.min((targetBox.w / 2 + 4) / (Math.abs(lx) || 1e-6), (targetBox.h / 2 + 4) / (Math.abs(ly) || 1e-6));
  const edgeX = tcx + lx * cut, edgeY = tcy + ly * cut;

  ctx.beginPath();
  ctx.moveTo(bx, by);
  ctx.lineTo(edgeX, edgeY);
  ctx.strokeStyle = COLORS.paperHi;
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.strokeStyle = COLORS.ink;
  ctx.lineWidth = 2;
  ctx.stroke();

  // Odds placard body (1985 printed map chit — zero glow, zero glass, crisp square edges)
  const tierColor = odds.tier === 'good' ? MORALE_COLOR.steady
    : odds.tier === 'med' ? MORALE_COLOR.shaken
    : MORALE_COLOR.broken;

  ctx.fillStyle = COLORS.paperHi;
  ctx.fillRect(chosen.x, chosen.y, bw, bh);

  // Top color/pattern band (non-color cue via distinct shape + pattern per tier)
  ctx.fillStyle = tierColor;
  ctx.fillRect(chosen.x, chosen.y, bw, 23);

  if (odds.tier === 'poor') {
    // Diagonal hazard stripes in poor (15%) header
    ctx.save();
    ctx.beginPath();
    ctx.rect(chosen.x, chosen.y, bw, 23);
    ctx.clip();
    ctx.strokeStyle = 'rgba(18,22,20,0.35)';
    ctx.lineWidth = 3;
    for (let sx = chosen.x - 16; sx < chosen.x + bw + 16; sx += 9) {
      ctx.beginPath();
      ctx.moveTo(sx, chosen.y + 23);
      ctx.lineTo(sx + 10, chosen.y);
      ctx.stroke();
    }
    ctx.restore();
  } else if (odds.tier === 'med') {
    // Dashed inner rule for medium (47%)
    ctx.save();
    ctx.setLineDash([4, 3]);
    ctx.strokeStyle = COLORS.ink;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(chosen.x + 2, chosen.y + 23);
    ctx.lineTo(chosen.x + bw - 2, chosen.y + 23);
    ctx.stroke();
    ctx.restore();
  }

  // Aspect word in top band (FRONT / SIDE / REAR) + tier glyph (▲ / ◆ / ▼)
  const glyph = odds.tier === 'good' ? '▲ ' : odds.tier === 'med' ? '◆ ' : '▼ ';
  ctx.fillStyle = odds.tier === 'med' ? COLORS.ink : '#ffffff';
  ctx.font = '900 16px "Helvetica Neue", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(glyph + odds.aspect, chosen.x + bw / 2, chosen.y + 12.5);

  // Large arm's-length percentage
  ctx.fillStyle = COLORS.ink;
  ctx.font = '900 32px "Helvetica Neue", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${odds.pct}%`, chosen.x + bw / 2, chosen.y + 46);

  // Crisp square outer border (double border on good)
  ctx.strokeStyle = COLORS.ink;
  ctx.lineWidth = 2.4;
  ctx.strokeRect(chosen.x, chosen.y, bw, bh);
  if (odds.tier === 'good') {
    ctx.lineWidth = 1;
    ctx.strokeRect(chosen.x + 3, chosen.y + 26, bw - 6, bh - 29);
  }
  ctx.restore();
}

// Close zoom: a free place for each tag, first choice as designed (ox, oy = tag centre from the platoon centre)
function placeTags(visible, scale, w, h, ox, oy) {
  const r = 13 * scale * 0.48 + 6, taken = visible.map(v => ({ id: v.p.id, x: v.sx - r, y: v.sy - r, w: 2 * r, h: 2 * r })), out = new Map();
  const near = [[ox, oy], [-ox, oy], [ox, -oy], [-ox, -oy], [0, -r - h / 2 - 5], [0, r + h / 2 + 5], [r + w / 2 + 5, 0], [-r - w / 2 - 5, 0]];
  for (const v of visible) {
    let best = null, score = Infinity;
    near.forEach(([dx, dy], i) => {
      const b = { x: v.sx + dx - w / 2, y: v.sy + dy - h / 2, w, h };
      let sc = i;
      for (const t of taken) { const a = Math.min(b.x + w, t.x + t.w) - Math.max(b.x, t.x), c = Math.min(b.y + h, t.y + t.h) - Math.max(b.y, t.y); if (a > 0 && c > 0) sc += a * c; }
      if (sc < score) { score = sc; best = { dx, dy, b }; }
    });
    taken.push(best.b); out.set(v.p.id, best);
  }
  return out;
}
const vehR = scale => 13 * scale * 0.48 + 4;
function unionBox(sx, sy, r, b) { const x = Math.min(sx - r, b.x), y = Math.min(sy - r, b.y); return { x, y, w: Math.max(sx + r, b.x + b.w) - x, h: Math.max(sy + r, b.y + b.h) - y }; }

// ---- Design A: LEADER FAN (Nudge apart with thin leader lines) ----
function solveLeaderPushApart(items, padX, padY, viewW, viewH) {
  // Initialize draw positions at true screen positions
  const nodes = items.map(it => ({
    ...it,
    dx: it.sx,
    dy: it.sy,
  }));

  const z = getScale(viewW, viewH), tl = worldToScreen(0, 0, viewW, viewH, z), br = worldToScreen(WORLD_W, WORLD_H, viewW, viewH, z);   // nothing leaves the map
  const iterations = 60;
  for (let iter = 0; iter < iterations; iter++) {
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const a = nodes[i];
        const b = nodes[j];
        const minDistX = (a.w + b.w) / 2 + padX;
        const minDistY = (a.h + b.h) / 2 + padY;
        const rx = b.dx - a.dx;
        const ry = b.dy - a.dy;
        const ox = minDistX - Math.abs(rx);
        const oy = minDistY - Math.abs(ry);
        if (ox > 0 && oy > 0) {
          // Push apart along axis of least overlap, biasing slightly by side
          if (ox < oy) {
            const sign = rx === 0 ? (a.p.side === 'US' ? 1 : -1) : Math.sign(rx);
            const push = ox * 0.52;
            a.dx -= sign * push;
            b.dx += sign * push;
          } else {
            const sign = ry === 0 ? (i % 2 === 0 ? 1 : -1) : Math.sign(ry);
            const push = oy * 0.52;
            a.dy -= sign * push;
            b.dy += sign * push;
          }
        }
      }
    }
    // Gentle spring back toward the true ground spot; the last rounds only push, so nothing ends up touching
    if (iter < iterations - 24) for (const n of nodes) {
      n.dx += (n.sx - n.dx) * 0.06;
      n.dy += (n.sy - n.dy) * 0.06;
    }
    for (const n of nodes) {
      n.dx = Math.max(tl.x + n.w / 2 + 6, Math.min(br.x - n.w / 2 - 6, n.dx));
      n.dy = Math.max(tl.y + n.h / 2 + 6, Math.min(br.y - n.h / 2 - 6, n.dy));
    }
  }
  return nodes;
}

function renderDesignA(ctx, viewW, viewH, scale, tier, dpr) {
  const visible = [];
  for (const p of PLATOONS) {
    const pos = worldToScreen(p.x, p.y, viewW, viewH, scale);
    visible.push({ p, sx: pos.x, sy: pos.y });
  }

  let targetBox = null;
  let targetUnit = null;
  const otherBoxes = [];

  if (tier === 'close') {
    // Close zoom: plain vehicle boxes + compact NATO corner tag
    const tagW = 24;
    const tagH = 18;
    const r = vehR(scale), tags = placeTags(visible, scale, 40, 36, -r - 12, -r - 12);
    for (const { p, sx, sy } of visible) drawVehicleBoxes(ctx, p, sx, sy, scale);
    for (const item of visible) {
      const { p, sx, sy } = item, tg = tags.get(p.id);

      const tx = sx + tg.dx;
      const ty = sy + tg.dy;
      const fullBox = unionBox(sx, sy, r, tg.b);

      if (p.id === state.selectedId) {
        drawSelectionBrackets(ctx, sx - r, sy - r, 2 * r, 2 * r);
      }

      // Thin tick linking corner tag to platoon center
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      ctx.lineTo(sx + tg.dx * 0.45, sy + tg.dy * 0.45);
      ctx.strokeStyle = COLORS.ink;
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Cached mini NATO symbol
      const sp = getSymbolSprite(p.type, p.side, tagW, tagH, p.acted, dpr);
      ctx.drawImage(sp.canvas, tx - tagW / 2 - sp.pad, ty - tagH / 2 - sp.pad, tagW + sp.pad * 2, tagH + sp.pad * 2);

      // 4 vehicle pips under mini tag
      ctx.fillStyle = 'rgba(18,22,20,0.9)';
      ctx.fillRect(tx - tagW / 2 - 1.5, ty + tagH / 2 - 0.5, tagW + 3, 7.5);
      drawVehiclePips(ctx, tx - tagW / 2, ty + tagH / 2 + 1, tagW, 4.5, p.veh, p.side === 'US', p.acted);

      // Compact non-color state glyphs
      if (p.watch) drawWatchBadge(ctx, tx + tagW / 2 + 2, ty - tagH / 2 + 2, 10);
      if (p.ammo <= 2) drawLowAmmoBadge(ctx, tx - tagW / 2 - 2, ty - tagH / 2 + 2, 10);
      if (p.morale !== 'steady') drawMoraleBadge(ctx, tx + tagW / 2 + 2, ty + tagH / 2, p.morale, 10);

      hitTargets.push({ id: p.id, side: p.side, cx: sx, cy: sy, r: 28 });
      if (p.id === state.targetId) {
        targetBox = fullBox;
        targetUnit = p;
      } else {
        otherBoxes.push({ ...fullBox, heavy: p.id === state.selectedId });
      }
    }
    drawOddsCallout(ctx, targetBox, targetUnit, viewW, viewH, otherBoxes);
    return;
  }

  // Far & Mid zoom
  const isFar = tier === 'far';
  const symW = isFar ? 30 : 42;
  const symH = isFar ? 22 : 31;
  const stripH = isFar ? 7 : 9;
  const totalH = symH + stripH;

  const rawItems = visible.map(v => ({
    ...v,
    w: symW,
    h: totalH,
  }));

  const nodes = isFar
    ? solveLeaderPushApart(rawItems, 7, 7, viewW, viewH)
    : solveLeaderPushApart(rawItems, 6, 6, viewW, viewH);

  // Pass 1: leader lines & ground anchor pins (drawn behind symbols)
  for (const n of nodes) {
    const dist = Math.hypot(n.dx - n.sx, n.dy - n.sy);
    if (dist > 6) {
      ctx.beginPath();
      ctx.moveTo(n.sx, n.sy);
      ctx.lineTo(n.dx, n.dy);
      ctx.strokeStyle = 'rgba(247,242,228,0.75)';
      ctx.lineWidth = 2.6;
      ctx.stroke();
      ctx.strokeStyle = COLORS.ink;
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Ground anchor pin (square for US, diamond for SU)
      ctx.save();
      ctx.translate(n.sx, n.sy);
      ctx.fillStyle = n.p.side === 'US' ? COLORS.usFill : COLORS.suFill;
      ctx.strokeStyle = COLORS.ink;
      ctx.lineWidth = 1.3;
      if (n.p.side === 'US') {
        ctx.fillRect(-3, -3, 6, 6);
        ctx.strokeRect(-3, -3, 6, 6);
      } else {
        ctx.beginPath();
        ctx.moveTo(0, -4); ctx.lineTo(4, 0); ctx.lineTo(0, 4); ctx.lineTo(-4, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  // Pass 2: draw markers (selected & targeted last so they sit on top)
  nodes.sort((a, b) => {
    const pa = a.p.id === state.selectedId || a.p.id === state.targetId ? 2 : a.p.acted ? 0 : 1;
    const pb = b.p.id === state.selectedId || b.p.id === state.targetId ? 2 : b.p.acted ? 0 : 1;
    return pa - pb;
  });

  for (const n of nodes) {
    const { p, dx, dy } = n;
    const x = dx - symW / 2;
    const y = dy - totalH / 2;

    if (p.id === state.selectedId) {
      drawSelectionBrackets(ctx, x, y, symW, totalH);
    }

    // Cached NATO army symbol
    const sp = getSymbolSprite(p.type, p.side, symW, symH, p.acted, dpr);
    ctx.drawImage(sp.canvas, x - sp.pad, y - sp.pad, symW + sp.pad * 2, symH + sp.pad * 2);

    // Bottom status strip: 4 vehicle pips + morale color bar
    const stripY = y + symH;
    ctx.fillStyle = 'rgba(18,22,20,0.9)';
    ctx.fillRect(x + 1, stripY, symW - 2, stripH);
    const pipAreaW = symW - 11;
    drawVehiclePips(ctx, x + 2.5, stripY + 1.5, pipAreaW, stripH - 3, p.veh, p.side === 'US', p.acted);

    // Morale color block on right of strip
    ctx.fillStyle = MORALE_COLOR[p.morale];
    ctx.fillRect(x + symW - 7.5, stripY + 1.5, 5.5, stripH - 3);

    // Non-color corner badges
    const badgeSize = isFar ? 10 : 12;
    if (p.watch) drawWatchBadge(ctx, x + symW - 1, y + 3, badgeSize);
    if (p.ammo <= 2) drawLowAmmoBadge(ctx, x + 1, y + 3, badgeSize);
    if (p.morale !== 'steady') drawMoraleBadge(ctx, x + symW - 1, y + totalH - 2, p.morale, badgeSize);

    hitTargets.push({ id: p.id, side: p.side, cx: dx, cy: dy, r: Math.max(22, symW / 2 + 4) });
    if (p.id === state.targetId) {
      targetBox = { x, y, w: symW, h: totalH };
      targetUnit = p;
    } else {
      otherBoxes.push({ x, y, w: symW, h: totalH, heavy: p.id === state.selectedId });
    }
  }

  drawOddsCallout(ctx, targetBox, targetUnit, viewW, viewH, otherBoxes);
}

// ---- Design B: STACK & COUNT (Cluster neighbors into stacked counters) ----
function drawVerticalVehiclePips(ctx, x, y, w, h, alive, isUS, dim) {
  const count = 4;
  const gap = 1.5;
  const ph = (h - gap * (count - 1)) / count;
  const fill = isUS ? (dim ? '#92b4cc' : '#c8e9ff') : (dim ? '#c29994' : '#ffd0c9');
  for (let i = 0; i < count; i++) {
    // Fill from bottom up so full platoon fills the bar upward
    const idx = count - 1 - i;
    const py = y + i * (ph + gap);
    ctx.fillStyle = idx < alive ? fill : '#252924';
    ctx.fillRect(x, py, w, ph);
    ctx.strokeStyle = COLORS.ink;
    ctx.lineWidth = 0.9;
    ctx.strokeRect(x + 0.5, py + 0.5, w - 1, ph - 1);
  }
}

function clusterBySide(visible, radiusPx) {
  const clusters = [];
  const used = new Set();
  // Prioritize selected & targeted units as cluster seeds for deterministic layout
  const ordered = [...visible].sort((a, b) => {
    const sa = a.p.id === state.selectedId || a.p.id === state.targetId ? 0 : 1;
    const sb = b.p.id === state.selectedId || b.p.id === state.targetId ? 0 : 1;
    return sa - sb;
  });

  for (const item of ordered) {
    if (used.has(item.p.id)) continue;
    const members = [item];
    used.add(item.p.id);
    for (const other of ordered) {
      if (used.has(other.p.id) || other.p.side !== item.p.side) continue;
      if (Math.hypot(other.sx - item.sx, other.sy - item.sy) <= radiusPx) {
        members.push(other);
        used.add(other.p.id);
      }
    }
    let cx = 0, cy = 0;
    for (const m of members) { cx += m.sx; cy += m.sy; }
    cx /= members.length;
    cy /= members.length;

    // Choose lead symbol: selected > targeted > active > first
    const lead = members.find(m => m.p.id === state.selectedId)
      || members.find(m => m.p.id === state.targetId)
      || members.find(m => !m.p.acted)
      || members[0];

    clusters.push({
      key: `${item.p.side}:${members.map(m => m.p.id).sort().join(',')}`,
      side: item.p.side,
      members,
      lead: lead.p,
      cx,
      cy,
    });
  }
  return clusters;
}

function renderDesignB(ctx, viewW, viewH, scale, tier, dpr) {
  const visible = [];
  for (const p of PLATOONS) {
    const pos = worldToScreen(p.x, p.y, viewW, viewH, scale);
    visible.push({ p, sx: pos.x, sy: pos.y });
  }

  let targetBox = null;
  let targetUnit = null;
  const otherBoxes = [];

  if (tier === 'close') {
    // Close zoom: plain vehicle boxes + compact bottom-edge nameplate chit
    const tagW = 24;
    const tagH = 17;
    const chitW = 54;
    const chitH = 22;
    const r = vehR(scale), tags = placeTags(visible, scale, chitW + 6, chitH + 8, 0, r + chitH / 2 + 6);
    for (const { p, sx, sy } of visible) drawVehicleBoxes(ctx, p, sx, sy, scale);
    for (const { p, sx, sy } of visible) {
      const tg = tags.get(p.id);
      if (p.id === state.selectedId) {
        drawSelectionBrackets(ctx, sx - r, sy - r, 2 * r, 2 * r);
      }

      const cx = sx + tg.dx - chitW / 2;
      const cy = sy + tg.dy - chitH / 2;
      ctx.fillStyle = p.acted ? '#cfc6ab' : COLORS.paperHi;
      ctx.strokeStyle = COLORS.ink;
      ctx.lineWidth = 1.6;
      ctx.fillRect(cx, cy, chitW, chitH);
      ctx.strokeRect(cx, cy, chitW, chitH);

      // Mini cached NATO symbol on left of chit
      const sp = getSymbolSprite(p.type, p.side, tagW, tagH, p.acted, dpr);
      ctx.drawImage(sp.canvas, cx + 3 - sp.pad, cy + 2.5 - sp.pad, tagW + sp.pad * 2, tagH + sp.pad * 2);

      // 4 vehicle pips + morale bar on right of chit
      drawVehiclePips(ctx, cx + 29, cy + 4, 22, 5.5, p.veh, p.side === 'US', p.acted);
      ctx.fillStyle = MORALE_COLOR[p.morale];
      ctx.fillRect(cx + 29, cy + 12.5, 22, 5);
      ctx.strokeStyle = COLORS.ink;
      ctx.lineWidth = 1;
      ctx.strokeRect(cx + 29.5, cy + 13, 21, 4);

      if (p.watch) drawWatchBadge(ctx, cx + chitW, cy, 10);
      if (p.ammo <= 2) drawLowAmmoBadge(ctx, cx, cy, 10);
      if (p.morale !== 'steady') drawMoraleBadge(ctx, cx + chitW, cy + chitH, p.morale, 10);

      hitTargets.push({ id: p.id, side: p.side, cx: sx, cy: sy + 6, r: 28 });
      const b = unionBox(sx, sy, r, tg.b);
      if (p.id === state.targetId) {
        targetBox = b;
        targetUnit = p;
      } else {
        otherBoxes.push({ ...b, heavy: p.id === state.selectedId });
      }
    }
    drawOddsCallout(ctx, targetBox, targetUnit, viewW, viewH, otherBoxes);
    return;
  }

  if (tier === 'mid') {
    // Middle zoom: individual 1985 boardgame counter-chits with left vertical vehicle pips
    const cardW = 48;
    const cardH = 38;
    const symW = 36;
    const symH = 27;

    const nodes = solveLeaderPushApart(
      visible.map(v => ({ ...v, w: cardW, h: cardH })),
      5, 5, viewW, viewH
    );

    nodes.sort((a, b) => {
      const pa = a.p.id === state.selectedId || a.p.id === state.targetId ? 2 : a.p.acted ? 0 : 1;
      const pb = b.p.id === state.selectedId || b.p.id === state.targetId ? 2 : b.p.acted ? 0 : 1;
      return pa - pb;
    });

    for (const n of nodes) {
      const { p, dx, dy } = n;
      const x = dx - cardW / 2;
      const y = dy - cardH / 2;

      if (p.id === state.selectedId) {
        drawSelectionBrackets(ctx, x, y, cardW, cardH);
      }

      // Crisp square counter-chit backing
      ctx.fillStyle = p.acted ? '#c7be9f' : COLORS.paperHi;
      ctx.strokeStyle = COLORS.ink;
      ctx.lineWidth = 2;
      ctx.fillRect(x, y, cardW, cardH);
      ctx.strokeRect(x, y, cardW, cardH);

      // Left vertical column: 4 vehicle pips
      drawVerticalVehiclePips(ctx, x + 3, y + 3, 6.5, cardH - 6, p.veh, p.side === 'US', p.acted);

      // Bottom morale color strip under symbol
      ctx.fillStyle = MORALE_COLOR[p.morale];
      ctx.fillRect(x + 11.5, y + cardH - 6.5, cardW - 14.5, 4);

      // Cached NATO symbol
      const sp = getSymbolSprite(p.type, p.side, symW, symH, p.acted, dpr);
      ctx.drawImage(sp.canvas, x + 11 - sp.pad, y + 2.5 - sp.pad, symW + sp.pad * 2, symH + sp.pad * 2);

      // Non-color corner glyphs
      if (p.watch) drawWatchBadge(ctx, x + cardW - 1, y + 1, 12);
      if (p.ammo <= 2) drawLowAmmoBadge(ctx, x + 1, y + 1, 12);
      if (p.morale !== 'steady') drawMoraleBadge(ctx, x + cardW - 1, y + cardH - 1, p.morale, 12);

      hitTargets.push({ id: p.id, side: p.side, cx: dx, cy: dy, r: 26 });
      const b = { x, y, w: cardW, h: cardH };
      if (p.id === state.targetId) {
        targetBox = b;
        targetUnit = p;
      } else {
        otherBoxes.push({ ...b, heavy: p.id === state.selectedId });
      }
    }
    drawOddsCallout(ctx, targetBox, targetUnit, viewW, viewH, otherBoxes);
    return;
  }

  // Far zoom: Cluster nearby same-side platoons into stacked counters with count badges
  const clusters = clusterBySide(visible, 44);
  const symW = 32;
  const symH = 24;
  const cardW = 38;
  const cardH = 34;

  // Lightly nudge clusters apart only if opposite-side stacks touch at the bridge
  const clusterNodes = solveLeaderPushApart(
    clusters.map(cl => ({ p: cl.lead, cl, sx: cl.cx, sy: cl.cy, w: cardW + 9, h: cardH + 12 })),
    5, 5, viewW, viewH
  );

  // Draw clusters (stacks containing selected/target on top)
  clusterNodes.sort((a, b) => {
    const hasSpec = cl => cl.members.some(m => m.p.id === state.selectedId || m.p.id === state.targetId);
    return (hasSpec(a.cl) ? 1 : 0) - (hasSpec(b.cl) ? 1 : 0);
  });

  let expandedNode = null;

  for (const n of clusterNodes) {
    const { cl, dx, dy } = n;
    const count = cl.members.length;
    const x = dx - cardW / 2;
    const y = dy - cardH / 2;
    const allActed = cl.members.every(m => m.p.acted);
    const anyWatch = cl.members.some(m => m.p.watch);
    const anyLowAmmo = cl.members.some(m => m.p.ammo <= 2);
    const worstMorale = cl.members.some(m => m.p.morale === 'broken') ? 'broken'
      : cl.members.some(m => m.p.morale === 'shaken') ? 'shaken' : 'steady';
    const hasSel = cl.members.some(m => m.p.id === state.selectedId);
    const hasTarget = cl.members.some(m => m.p.id === state.targetId);

    if (hasSel) {
      drawSelectionBrackets(ctx, x, y, cardW + (count > 1 ? 5 : 0), cardH + (count > 1 ? 5 : 0));
    }

    // Offset stacked counter cards behind the top symbol when count > 1
    const layers = Math.min(3, count - 1);
    for (let l = layers; l >= 1; l--) {
      const off = l * 3;
      ctx.fillStyle = l === 1 ? '#d8cfb2' : '#bfb596';
      ctx.strokeStyle = COLORS.ink;
      ctx.lineWidth = 1.6;
      ctx.fillRect(x + off, y + off, cardW, cardH);
      ctx.strokeRect(x + off, y + off, cardW, cardH);
    }

    // Top counter card
    ctx.fillStyle = allActed ? '#c7be9f' : COLORS.paperHi;
    ctx.strokeStyle = COLORS.ink;
    ctx.lineWidth = 1.8;
    ctx.fillRect(x, y, cardW, cardH);
    ctx.strokeRect(x, y, cardW, cardH);

    // Cached NATO army symbol on top card
    const sp = getSymbolSprite(cl.lead.type, cl.side, symW, symH, allActed, dpr);
    ctx.drawImage(sp.canvas, x + (cardW - symW) / 2 - sp.pad, y + 1.5 - sp.pad, symW + sp.pad * 2, symH + sp.pad * 2);

    // Bottom bar: 4 vehicle pips of lead unit + morale block
    drawVehiclePips(ctx, x + 3, y + cardH - 7, cardW - 13, 4.5, cl.lead.veh, cl.side === 'US', allActed);
    ctx.fillStyle = MORALE_COLOR[worstMorale];
    ctx.fillRect(x + cardW - 8.5, y + cardH - 7, 5.5, 4.5);

    // Count badge (×N) in top-right corner when stacked
    if (count > 1) {
      const bw = 22;
      const bh = 15;
      const bx = x + cardW - 12;
      const by = y - 11;
      ctx.fillStyle = COLORS.ink;
      ctx.fillRect(bx, by, bw, bh);
      ctx.strokeStyle = COLORS.paperHi;
      ctx.lineWidth = 1.2;
      ctx.strokeRect(bx + 0.5, by + 0.5, bw - 1, bh - 1);
      ctx.fillStyle = COLORS.paperHi;
      ctx.font = '900 11px "Helvetica Neue", Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`×${count}`, bx + bw / 2, by + bh / 2 + 0.5);
    }

    // Non-color state alerts
    if (anyLowAmmo) drawLowAmmoBadge(ctx, x, y, 10);
    if (anyWatch) drawWatchBadge(ctx, x, y + cardH, 10);
    if (worstMorale !== 'steady') drawMoraleBadge(ctx, x + cardW + (count > 1 ? 4 : 0), y + cardH + (count > 1 ? 4 : 0), worstMorale, 10);

    if (count > 1) {
      hitTargets.push({ clusterKey: cl.key, side: cl.side, cx: dx, cy: dy, r: 25 });
      if (state.expandedCluster === cl.key) expandedNode = n;
    } else {
      hitTargets.push({ id: cl.lead.id, side: cl.side, cx: dx, cy: dy, r: 24 });
    }

    const b = count > 1 ? { x, y: y - 11, w: cardW + 12, h: cardH + 20 } : { x, y, w: cardW, h: cardH };
    if (hasTarget) {
      targetBox = b;
      targetUnit = cl.members.find(m => m.p.id === state.targetId).p;
    } else {
      otherBoxes.push({ ...b, heavy: hasSel });
    }
  }

  // If user tapped a stacked cluster at far zoom, show its expanded tray
  if (expandedNode) {
    const members = expandedNode.cl.members;
    const cellW = 46;
    const cellH = 44;
    const pad = 6;
    const trayW = members.length * cellW + pad * 2;
    const trayH = cellH + pad * 2;
    const tx = Math.max(8, Math.min(viewW - trayW - 8, expandedNode.dx - trayW / 2));
    const ty = Math.max(8, Math.min(viewH - trayH - 8, expandedNode.dy - trayH - 26));

    ctx.fillStyle = COLORS.paperHi;
    ctx.strokeStyle = COLORS.ink;
    ctx.lineWidth = 2.4;
    ctx.fillRect(tx, ty, trayW, trayH);
    ctx.strokeRect(tx, ty, trayW, trayH);

    otherBoxes.push({ x: tx, y: ty, w: trayW, h: trayH, heavy: true });
    members.forEach((m, i) => {
      const mx = tx + pad + i * cellW + cellW / 2;
      const my = ty + pad + cellH / 2;
      const p = m.p;
      if (p.id === state.selectedId) {
        drawSelectionBrackets(ctx, mx - 19, my - 18, 38, 36);
      }
      const sp = getSymbolSprite(p.type, p.side, 32, 24, p.acted, dpr);
      ctx.drawImage(sp.canvas, mx - 16 - sp.pad, my - 16 - sp.pad, 32 + sp.pad * 2, 24 + sp.pad * 2);
      drawVehiclePips(ctx, mx - 16, my + 10, 24, 5, p.veh, p.side === 'US', p.acted);
      ctx.fillStyle = MORALE_COLOR[p.morale];
      ctx.fillRect(mx + 10, my + 10, 6, 5);
      if (p.watch) drawWatchBadge(ctx, mx + 16, my - 14, 10);
      if (p.ammo <= 2) drawLowAmmoBadge(ctx, mx - 16, my - 14, 10);
      if (p.morale !== 'steady') drawMoraleBadge(ctx, mx + 16, my + 13, p.morale, 10);
      hitTargets.push({ id: p.id, side: p.side, cx: mx, cy: my, r: 23, top: true });
    });
  }

  drawOddsCallout(ctx, targetBox, targetUnit, viewW, viewH, otherBoxes);
}

// ---- Design C: ACTION FOCUS (Shrink spent units; keep ready/active bold) ----
function renderDesignC(ctx, viewW, viewH, scale, tier, dpr) {
  const visible = [];
  for (const p of PLATOONS) {
    const pos = worldToScreen(p.x, p.y, viewW, viewH, scale);
    visible.push({ p, sx: pos.x, sy: pos.y });
  }

  let targetBox = null;
  let targetUnit = null;
  const otherBoxes = [];

  if (tier === 'close') {
    // Close zoom: plain vehicle boxes + crisp top-right pennant flag on a staff
    const flagW = 24;
    const flagH = 17;
    const r = vehR(scale), tags = placeTags(visible, scale, 40, 38, r + 14, -r - 8);
    for (const { p, sx, sy } of visible) drawVehicleBoxes(ctx, p, sx, sy, scale);
    for (const { p, sx, sy } of visible) {
      const tg = tags.get(p.id);
      if (p.id === state.selectedId) {
        drawSelectionBrackets(ctx, sx - r, sy - r, 2 * r, 2 * r);
      }

      const poleX = sx + tg.dx - 13;
      const poleTop = sy + tg.dy - 14;
      const poleBot = poleTop + 34;

      // Vertical ink map-pin staff
      ctx.beginPath();
      ctx.moveTo(poleX, poleBot);
      ctx.lineTo(poleX, poleTop);
      ctx.strokeStyle = COLORS.paperHi;
      ctx.lineWidth = 3.2;
      ctx.stroke();
      ctx.strokeStyle = COLORS.ink;
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Pin base dot
      ctx.beginPath();
      ctx.arc(poleX, poleBot, 2.5, 0, Math.PI * 2);
      ctx.fillStyle = COLORS.ink;
      ctx.fill();

      // Pennant flag to right of staff
      const fx = poleX + 1;
      const fy = poleTop;
      const sp = getSymbolSprite(p.type, p.side, flagW, flagH, p.acted, dpr);
      ctx.drawImage(sp.canvas, fx - sp.pad, fy - sp.pad, flagW + sp.pad * 2, flagH + sp.pad * 2);
      drawVehiclePips(ctx, fx, fy + flagH + 1, flagW, 4.5, p.veh, p.side === 'US', p.acted);

      if (p.watch) drawWatchBadge(ctx, fx + flagW + 2, fy + 2, 10);
      if (p.ammo <= 2) drawLowAmmoBadge(ctx, fx, fy - 3, 10);
      if (p.morale !== 'steady') drawMoraleBadge(ctx, fx + flagW + 2, fy + flagH + 3, p.morale, 10);

      hitTargets.push({ id: p.id, side: p.side, cx: sx + 8, cy: sy - 8, r: 28 });
      const b = unionBox(sx, sy, r, tg.b);
      if (p.id === state.targetId) {
        targetBox = b;
        targetUnit = p;
      } else {
        otherBoxes.push({ ...b, heavy: p.id === state.selectedId });
      }
    }
    drawOddsCallout(ctx, targetBox, targetUnit, viewW, viewH, otherBoxes);
    return;
  }

  const isFar = tier === 'far';

  // Split into spent (already moved & fired) vs active (can still act / selected / targeted)
  const isPriority = p => !p.acted || p.id === state.selectedId || p.id === state.targetId;
  const spentItems = visible.filter(v => !isPriority(v.p));
  const activeItems = visible.filter(v => isPriority(v.p));

  // Pass 1: Draw spent units small & quiet in place (dim + diagonal hatch + spent check bar)
  const spW = isFar ? 19 : 32;
  const spH = isFar ? 14 : 23;
  for (const { p, sx, sy } of spentItems) {
    const x = sx - spW / 2;
    const y = sy - spH / 2;
    ctx.save();
    ctx.globalAlpha = isFar ? 0.72 : 0.82;
    const sp = getSymbolSprite(p.type, p.side, spW, spH, true, dpr);
    ctx.drawImage(sp.canvas, x - sp.pad, y - sp.pad, spW + sp.pad * 2, spH + sp.pad * 2);

    // Compact 4-pip vehicle bar underneath
    drawVehiclePips(ctx, x + 1, y + spH + 1, spW - 2, isFar ? 3.5 : 4.5, p.veh, p.side === 'US', true);

    // Non-color morale alert still visible even on spent units
    if (p.morale !== 'steady') {
      drawMoraleBadge(ctx, x + spW, y + spH + 2, p.morale, isFar ? 9 : 11);
    }
    if (p.ammo <= 2 && !isFar) {
      drawLowAmmoBadge(ctx, x, y + 1, 10);
    }
    ctx.restore();

    hitTargets.push({ id: p.id, side: p.side, cx: sx, cy: sy, r: 22 });
    otherBoxes.push({ x, y, w: spW, h: spH + 6 });
  }

  // Pass 2: Active units (can still act) stay full-size with high-contrast paper collar + gentle separation
  const actW = isFar ? 34 : 42;
  const actH = isFar ? 25 : 31;
  const pipH = isFar ? 5.5 : 6.5;
  const totalH = actH + pipH + 4;

  const activeNodes = solveLeaderPushApart(
    activeItems.map(v => ({ ...v, w: actW + 4, h: totalH + 4 })),
    isFar ? 5 : 4, isFar ? 5 : 4, viewW, viewH
  );

  // Subtle leader ticks only if an active unit had to nudge > 8px
  for (const n of activeNodes) {
    if (Math.hypot(n.dx - n.sx, n.dy - n.sy) > 8) {
      ctx.beginPath();
      ctx.moveTo(n.sx, n.sy);
      ctx.lineTo(n.dx, n.dy);
      ctx.strokeStyle = 'rgba(20,24,18,0.65)';
      ctx.lineWidth = 1.2;
      ctx.setLineDash([3, 2]);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  activeNodes.sort((a, b) => {
    const pa = a.p.id === state.selectedId || a.p.id === state.targetId ? 1 : 0;
    const pb = b.p.id === state.selectedId || b.p.id === state.targetId ? 1 : 0;
    return pa - pb;
  });

  for (const n of activeNodes) {
    const { p, dx, dy } = n;
    const x = dx - actW / 2;
    const y = dy - totalH / 2;

    if (p.id === state.selectedId) {
      drawSelectionBrackets(ctx, x - 2, y - 2, actW + 4, totalH + 4);
    }

    // Crisp cream paper collar so active units jump out over autumn terrain
    ctx.fillStyle = COLORS.paperHi;
    ctx.strokeStyle = COLORS.ink;
    ctx.lineWidth = 1.8;
    ctx.fillRect(x - 2, y - 2, actW + 4, totalH + 4);
    ctx.strokeRect(x - 2, y - 2, actW + 4, totalH + 4);

    // Top-mounted 4 vehicle pips + morale color indicator
    drawVehiclePips(ctx, x + 1, y + 0.5, actW - 10, pipH, p.veh, p.side === 'US', false);
    ctx.fillStyle = MORALE_COLOR[p.morale];
    ctx.fillRect(x + actW - 7.5, y + 0.5, 6.5, pipH);
    ctx.strokeStyle = COLORS.ink;
    ctx.lineWidth = 0.9;
    ctx.strokeRect(x + actW - 7.5, y + 0.5, 6.5, pipH);

    // Cached full NATO army symbol
    const sp = getSymbolSprite(p.type, p.side, actW, actH, false, dpr);
    ctx.drawImage(sp.canvas, x - sp.pad, y + pipH + 2 - sp.pad, actW + sp.pad * 2, actH + sp.pad * 2);

    // Non-color state glyphs
    const bs = isFar ? 10 : 12;
    if (p.watch) drawWatchBadge(ctx, x + actW + 2, y + pipH + 3, bs);
    if (p.ammo <= 2) drawLowAmmoBadge(ctx, x - 2, y + pipH + 3, bs);
    if (p.morale !== 'steady') drawMoraleBadge(ctx, x + actW + 2, y + totalH + 1, p.morale, bs);

    hitTargets.push({ id: p.id, side: p.side, cx: dx, cy: dy, r: 24 });
    const b = { x: x - 2, y: y - 2, w: actW + 4, h: totalH + 4 };
    if (p.id === state.targetId) {
      targetBox = b;
      targetUnit = p;
    } else {
      otherBoxes.push({ ...b, heavy: p.id === state.selectedId });
    }
  }

  drawOddsCallout(ctx, targetBox, targetUnit, viewW, viewH, otherBoxes);
}

// ---- Main Render Loop ----
const canvas = document.getElementById('map');
const ctx = canvas.getContext('2d');
let viewW = 402;
let viewH = 700;
let dpr = Math.min(window.devicePixelRatio || 1, 2);

function resize() {
  const rect = canvas.parentElement.getBoundingClientRect();
  viewW = Math.max(200, Math.round(rect.width));
  viewH = Math.max(200, Math.round(rect.height));
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(viewW * dpr);
  canvas.height = Math.round(viewH * dpr);
  render();
}

function render() {
  if (!terrainCanvas) terrainCanvas = buildTerrainCanvas();
  const scale = getScale(viewW, viewH);
  clampCamera(viewW, viewH, scale);
  const tier = getZoomTier();

  ctx.save();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, viewW, viewH);

  // Draw flat autumn valley background from cached offscreen terrain
  const tl = worldToScreen(0, 0, viewW, viewH, scale);
  ctx.drawImage(terrainCanvas, tl.x, tl.y, WORLD_W * scale, WORLD_H * scale);

  // Reset hit-test registry
  hitTargets = [];

  if (state.design === 'A') {
    renderDesignA(ctx, viewW, viewH, scale, tier, dpr);
  } else if (state.design === 'B') {
    renderDesignB(ctx, viewW, viewH, scale, tier, dpr);
  } else {
    renderDesignC(ctx, viewW, viewH, scale, tier, dpr);
  }

  ctx.restore();
}

// ---- UI Wiring ----
const designBtns = document.querySelectorAll('.design-btn');
const zoomBtns = document.querySelectorAll('.zoom-btn');
const oddsBtns = document.querySelectorAll('.odds-btn');
const zoomSlider = document.getElementById('zoomSlider');
const wideBtn = document.getElementById('wideBtn');
const shell = document.getElementById('shell');

function syncUI() {
  designBtns.forEach(b => {
    const active = b.dataset.design === state.design;
    b.classList.toggle('active', active);
    b.setAttribute('aria-selected', String(active));
  });
  const tier = getZoomTier();
  zoomBtns.forEach(b => {
    const z = Number(b.dataset.zoom);
    const active = (tier === 'far' && z <= 33) || (tier === 'mid' && z > 33 && z <= 69) || (tier === 'close' && z > 69);
    b.classList.toggle('active', active);
  });
  oddsBtns.forEach(b => {
    b.classList.toggle('active', b.dataset.odds === state.oddsMode);
  });
  zoomSlider.value = String(state.zoomSlider);
}

designBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    state.design = btn.dataset.design;
    state.expandedCluster = null;
    syncUI();
    render();
  });
});

zoomBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    state.zoomSlider = Number(btn.dataset.zoom);
    if (getZoomTier() === 'far') { state.camX = BRIDGE.x; state.camY = BRIDGE.y; }
    state.expandedCluster = null;
    syncUI();
    render();
  });
});

oddsBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    state.oddsMode = btn.dataset.odds;
    if (state.oddsMode === 'good') state.targetId = 'e01';
    else if (state.oddsMode === 'med') state.targetId = 'e03';
    else state.targetId = 'e04';
    syncUI();
    render();
  });
});

zoomSlider.addEventListener('input', () => {
  state.zoomSlider = Number(zoomSlider.value);
  state.expandedCluster = null;
  syncUI();
  render();
});

if (wideBtn) {
  wideBtn.addEventListener('click', () => {
    shell.classList.toggle('wide');
    wideBtn.textContent = shell.classList.contains('wide') ? 'FULL' : '402';
    resize();
  });
}

// ---- Pointer Pan & Tap Interaction (>= 44px hit areas) ----
let dragStart = null;
let dragMoved = false;

const fingers = new Map();
let pinch = null;
const spread = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
const liftFinger = e => { fingers.delete(e.pointerId); if (pinch && !fingers.size) pinch = null; };
canvas.addEventListener('pointercancel', e => { liftFinger(e); dragStart = null; });

canvas.addEventListener('pointerdown', e => {
  canvas.setPointerCapture(e.pointerId);
  fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (fingers.size === 2) { pinch = { d: spread(), z: state.zoomSlider }; dragStart = null; return; }
  if (pinch) return;
  dragStart = { x: e.clientX, y: e.clientY, camX: state.camX, camY: state.camY };
  dragMoved = false;
});

canvas.addEventListener('pointermove', e => {
  if (fingers.has(e.pointerId)) fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pinch) {
    if (fingers.size === 2) { state.zoomSlider = Math.max(0, Math.min(100, pinch.z + 60 * Math.log2(spread() / pinch.d))); state.expandedCluster = null; syncUI(); render(); }
    return;
  }
  if (!dragStart) return;
  const dx = e.clientX - dragStart.x;
  const dy = e.clientY - dragStart.y;
  if (Math.hypot(dx, dy) > 6) dragMoved = true;
  if (dragMoved) {
    const scale = getScale(viewW, viewH);
    state.camX = dragStart.camX - dx / scale;
    state.camY = dragStart.camY - dy / scale;
    render();
  }
});

canvas.addEventListener('pointerup', e => {
  liftFinger(e);
  if (!dragStart) return;
  const wasTap = !dragMoved;
  dragStart = null;
  if (!wasTap) return;

  const rect = canvas.getBoundingClientRect();
  const px = e.clientX - rect.left;
  const py = e.clientY - rect.top;

  // Find closest hit target (all >= 22px radius -> >= 44px diameter)
  let best = null;
  let bestDist = Infinity;
  for (const h of hitTargets) {
    const d = Math.hypot(px - h.cx, py - h.cy);
    if (d <= h.r && (h.top && !(best && best.top) || d < bestDist && !(best && best.top && !h.top))) {
      best = h;
      bestDist = d;
    }
  }

  if (best) {
    if (best.clusterKey) {
      state.expandedCluster = state.expandedCluster === best.clusterKey ? null : best.clusterKey;
    } else if (best.side === 'US') {
      state.selectedId = best.id;
    } else {
      state.targetId = best.id;
      const t = PLATOONS.find(u => u.id === best.id);
      if (t && t.presetOdds) state.oddsMode = t.presetOdds.tier;
      else state.oddsMode = '';
    }
    syncUI();
    render();
  } else if (state.expandedCluster) {
    state.expandedCluster = null;
    render();
  }
});

canvas.addEventListener('wheel', e => {
  e.preventDefault();
  const delta = e.deltaY > 0 ? -6 : 6;
  state.zoomSlider = Math.max(0, Math.min(100, state.zoomSlider + delta));
  state.expandedCluster = null;
  syncUI();
  render();
}, { passive: false });

const ro = new ResizeObserver(resize);
ro.observe(canvas.parentElement);

// ---- Key and note ----
const panel = document.getElementById('panel'), note = document.getElementById('note'), saved = document.getElementById('saved');
function drawKey() {
  const badge = { low: c => drawLowAmmoBadge(c, 17, 16, 18), watch: c => drawWatchBadge(c, 17, 15, 18), shaken: c => drawMoraleBadge(c, 17, 15, 'shaken', 18), broken: c => drawMoraleBadge(c, 17, 15, 'broken', 18),
    lost: c => drawVehiclePips(c, 1, 11, 32, 8, 3, true, false),
    moved: c => { const sp = getSymbolSprite('M1', 'US', 30, 22, true, 2); c.drawImage(sp.canvas, 2 - sp.pad, 3 - sp.pad, 30 + sp.pad * 2, 22 + sp.pad * 2); } };
  for (const cv of document.querySelectorAll('#key canvas')) { cv.width = 68; cv.height = 60; const c = cv.getContext('2d'); c.scale(2, 2); badge[cv.dataset.k](c); }
}
document.getElementById('noteBtn').addEventListener('click', () => { panel.hidden = false; drawKey(); });
document.getElementById('closeBtn').addEventListener('click', () => { panel.hidden = true; });
let db = null, timer = 0, touched = false;
const save = async () => {
  if (!db) { saved.textContent = 'Not saved: open this page in Claude'; return; }
  try { await db.doc('notes/markers').set({ text: note.value, design: state.design, at: Date.now() }); saved.textContent = 'Saved'; } catch (e) { saved.textContent = 'Not saved, try again'; }
};
note.addEventListener('input', () => { touched = true; saved.textContent = '…'; clearTimeout(timer); timer = setTimeout(save, 700); });
(async () => {
  try {
    db = window.claude && window.claude.use ? await window.claude.use('db') : null;
    if (!db) return;
    const snap = await db.doc('notes/markers').get();
    if (snap.exists && !touched) note.value = snap.data().text || '';
    if (touched) save();
  } catch (e) { /* the page works without notes */ }
})();

syncUI();
resize();
