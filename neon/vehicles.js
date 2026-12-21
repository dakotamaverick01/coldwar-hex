/* ============================================================
   Neon Visual Job 2: Vehicle Detail Pass v2 (Autumn Forge 1985)
   Drop-in replacement for buildModelGeo in tools/build_bridge_page_units.js.

   Contract:
     export function buildModelGeo(THREE, Kit, type, side, PAL)
       -> { hull: BufferGeometry, turret: BufferGeometry|null, tX: number, tY: number }

   Coordinate system:
     +x = forward, +y = up, +z = right, -z = left, ground = y = 0.
     Scale: M1 Abrams ~3.2 long x 1.6 wide; all other vehicles in true proportion.
     Budget: <= 2,500 triangles per vehicle (hull + turret combined), 1 material, <= 2 meshes.
   ============================================================ */

const EXTRA_PAL = {
  US: {
    canvas: 0x6f6c4f,
    rubber: 0x1b1d18,
    glass: 0x4b636e,
    wood: 0x6b4f32,
    uniform: 0x4b5336,
    helmet: 0x6f6a4b, // US CVC tanker helmet (tan/olive)
    skin: 0xc99c7a,
    camoNet: 0x4c5834,
    mark: 0xebe8dc,
  },
  SU: {
    canvas: 0x656c47,
    rubber: 0x191b16,
    glass: 0x455c66,
    wood: 0x735334,
    uniform: 0x2c2e28, // Soviet dark tanker coveralls
    helmet: 0x181917,  // Soviet TSh-4 black padded tanker helmet
    skin: 0xc99c7a,
    camoNet: 0x4a5531,
    mark: 0xf0eee6,    // White tactical numbers & air-recognition stripes
  },
};

// 1985 USAREUR camouflage schemes (vertex-colored, zero textures):
// UNSURE: exact per-battalion 1985 mix between MERDC Winter Verdant and NATO 3-color CARC;
// newer frontline vehicles (M1, M3, M901, M577) wear NATO CARC, older fleet wears MERDC Winter Verdant.
const US_SCHEME = {
  m1: 'carc',
  bradley: 'carc',
  itv: 'carc',
  m577: 'carc',
  m60: 'merdc',
  m113: 'merdc',
  m106: 'merdc',
  m35: 'merdc',
};

const CARC_COLS = [0x3d4e31, 0x5d452f, 0x20221e]; // NATO Forest Green, Field Brown, Charcoal Black
const MERDC_COLS = [0x3b4d30, 0x5c4f38, 0x8a7c58, 0x21231f]; // Winter Verdant: Green, Field Drab, Sand, Black

// Soviet 3-digit tactical numbers per turreted vehicle
const SU_BORT = {
  t72: '214',
  t64: '318',
  brdm: '105',
  bmp: '427',
  gun: '512',
};

// 7-segment style digit strokes in normalized [0..1] x [0..1] box (horizontal & vertical bars)
// Segments: 0:top, 1:mid, 2:bot, 3:TL, 4:TR, 5:BL, 6:BR
const DIGIT_SEGS = {
  '0': [0, 2, 3, 4, 5, 6],
  '1': [4, 6],
  '2': [0, 1, 2, 4, 5],
  '3': [0, 1, 2, 4, 6],
  '4': [1, 3, 4, 6],
  '5': [0, 1, 2, 3, 6],
  '6': [0, 1, 2, 3, 5, 6],
  '7': [0, 4, 6],
  '8': [0, 1, 2, 3, 4, 5, 6],
  '9': [0, 1, 2, 3, 4, 6],
};

function makeWedge(THREE, l, h, w, topLen, topShiftX = 0) {
  const hl = l / 2, hh = h / 2, hw = w / 2;
  const x0b = -hl, x1b = hl;
  const x0t = topShiftX - topLen / 2, x1t = topShiftX + topLen / 2;
  const v = [
    [x0b, -hh, -hw], [x1b, -hh, -hw], [x1b, -hh, hw], [x0b, -hh, hw],
    [x0t,  hh, -hw], [x1t,  hh, -hw], [x1t,  hh, hw], [x0t,  hh, hw],
  ];
  const quads = [
    [0, 1, 2, 3],
    [7, 6, 5, 4],
    [1, 5, 6, 2],
    [0, 3, 7, 4],
    [3, 2, 6, 7],
    [0, 4, 5, 1],
  ];
  const pos = [];
  for (const [a, b, c, d] of quads) {
    pos.push(...v[a], ...v[b], ...v[c], ...v[a], ...v[c], ...v[d]);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  geo.computeVertexNormals();
  return geo;
}

// Smooth deterministic 3D field for organic hard-edge camouflage bands
function camoField(x, y, z, seed) {
  const a = Math.sin(x * 2.15 + z * 1.45 + y * 1.1 + seed) * 0.55;
  const b = Math.cos(x * 1.35 - z * 2.35 + y * 1.8 - seed * 0.7) * 0.45;
  const c = Math.sin((x - z) * 3.1 + y * 0.7 + seed * 1.3) * 0.22;
  return a + b + c;
}

function applyCamoAndAO(THREE, geo, { side, type, isTurret, hullColor, lightColor }) {
  if (!geo) return;
  const pos = geo.attributes.position;
  const norm = geo.attributes.normal;
  const col = geo.attributes.color;
  if (!pos || !col) return;

  const baseC = new THREE.Color(hullColor);
  const lightC = new THREE.Color(lightColor);
  const scheme = side === 'US' ? (US_SCHEME[type] || 'carc') : '4bo';
  const palette = (scheme === 'carc' ? CARC_COLS : MERDC_COLS).map((hex) => new THREE.Color(hex));
  const seed = type.split('').reduce((s, ch) => s + ch.charCodeAt(0) * 0.37, 0);

  const eps = 0.04;
  const tmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const nx = norm ? norm.getX(i) : 0;
    const ny = norm ? norm.getY(i) : 1;
    const nz = norm ? norm.getZ(i) : 0;

    let r = col.getX(i), g = col.getY(i), b = col.getZ(i);

    // 1. Vertex-color camouflage on hull/light armor surfaces only
    const isHull = Math.abs(r - baseC.r) < eps && Math.abs(g - baseC.g) < eps && Math.abs(b - baseC.b) < eps;
    const isLight = Math.abs(r - lightC.r) < eps && Math.abs(g - lightC.g) < eps && Math.abs(b - lightC.b) < eps;

    if (isHull || isLight) {
      if (side === 'US') {
        const f = camoField(x, y + (isTurret ? 0.8 : 0), z, seed);
        if (scheme === 'carc') {
          if (f > 0.30) tmp.copy(palette[1]);       // brown patch
          else if (f < -0.44) tmp.copy(palette[2]); // black disruptive band
          else tmp.copy(palette[0]);                // forest green base
        } else {
          // MERDC Winter Verdant: green dominant, drab/sand patches, small black streaks
          if (f > 0.38) tmp.copy(palette[1]);
          else if (f > 0.14 && Math.sin(x * 4.2 + z * 2.6 + seed) > 0.45) tmp.copy(palette[2]);
          else if (f < -0.52) tmp.copy(palette[3]);
          else tmp.copy(palette[0]);
        }
        const lift = isLight ? 1.07 : 1.0;
        r = Math.min(1, tmp.r * lift);
        g = Math.min(1, tmp.g * lift);
        b = Math.min(1, tmp.b * lift);
      } else {
        // Soviet 4BO olive: subtle weathered tonal variation across panels
        const v = 0.96 + 0.06 * Math.sin(x * 2.4 + z * 1.9 + seed);
        r = Math.min(1, r * v);
        g = Math.min(1, g * v);
        b = Math.min(1, b * v);
      }
    }

    // 2. Baked Ambient Occlusion (darker under overhangs, low on hull, in track recesses)
    let ao = 1.0;
    if (ny < 0) {
      // Underside / overhang darkening
      ao *= 0.62 + 0.38 * (1 + ny);
    } else if (ny > 0.65) {
      // Subtle top-surface sky bounce
      ao *= 1.05;
    } else {
      // Side walls slightly shaded vs top deck
      ao *= 0.94 + 0.04 * Math.abs(nx);
    }

    if (!isTurret) {
      // Ground proximity darkening
      if (y < 0.48) {
        const t = Math.max(0, y / 0.48);
        ao *= 0.66 + 0.34 * t;
      }
      // Track / fender cavity shadow
      const az = Math.abs(z);
      if (az > 0.40 && az < 0.78 && y > 0.20 && y < 0.52 && Math.abs(nz) < 0.7) {
        ao *= 0.80;
      }
    } else {
      // Turret ring contact shadow
      if (y < 0.06) {
        ao *= 0.82;
      }
    }

    ao = Math.max(0.42, Math.min(1.08, ao));
    col.setXYZ(i, Math.min(1, r * ao), Math.min(1, g * ao), Math.min(1, b * ao));
  }
  col.needsUpdate = true;
}

export function buildModelGeo(THREE, Kit, type, side, PAL) {
  const base = PAL[side] || PAL.US;
  const ext = EXTRA_PAL[side] || EXTRA_PAL.US;
  const p = {
    hull: base.hull,
    dark: base.dark,
    track: base.track,
    steel: base.steel,
    light: base.light,
    wheel: base.wheel,
    canvas: base.canvas ?? ext.canvas,
    rubber: base.rubber ?? ext.rubber,
    glass: base.glass ?? ext.glass,
    wood: base.wood ?? ext.wood,
    uniform: ext.uniform,
    helmet: ext.helmet,
    skin: ext.skin,
    camoNet: ext.camoNet,
    mark: ext.mark,
  };

  const H = new Kit();
  const Tt = new Kit();
  let tX = 0, tY = 1;

  // Subdivided box for main hull/turret surfaces so vertex-color camo reads crisply
  const camoBox = (K, l, h, w, col, x, y, z, sx = 4, sy = 2, sz = 3, rx = 0, ry = 0, rz = 0) =>
    K.add(new THREE.BoxGeometry(l, h, w, sx, sy, sz), col, x, y, z, rx, ry, rz);

  const addWedge = (K, l, h, w, topLen, topShift, col, x, y, z, rx = 0, ry = 0, rz = 0) =>
    K.add(makeWedge(THREE, l, h, w, topLen, topShift), col, x, y, z, rx, ry, rz);

  // Road wheels with darker rubber rim + painted inner hub
  const roadWheels = (n, r, x0, x1, y, z, w = 0.16, hubCol = p.hull) => {
    for (let i = 0; i < n; i++) {
      const x = n === 1 ? x0 : x0 + (x1 - x0) * i / (n - 1);
      // Outer dark rubber rim
      H.cyl(r, r, w, p.rubber, x, y, z, Math.PI / 2, 0, 0, 8);
      H.cyl(r, r, w, p.rubber, x, y, -z, Math.PI / 2, 0, 0, 8);
      // Inner wheel hub disc
      H.cyl(r * 0.64, r * 0.64, w + 0.025, hubCol, x, y, z, Math.PI / 2, 0, 0, 6);
      H.cyl(r * 0.64, r * 0.64, w + 0.025, hubCol, x, y, -z, Math.PI / 2, 0, 0, 6);
    }
  };

  const returnRollers = (n, r, x0, x1, y, z, w = 0.12) => {
    for (let i = 0; i < n; i++) {
      const x = x0 + (x1 - x0) * i / (n - 1);
      H.cyl(r, r, w, p.rubber, x, y, z, Math.PI / 2, 0, 0, 6);
      H.cyl(r, r, w, p.rubber, x, y, -z, Math.PI / 2, 0, 0, 6);
    }
  };

  // Detailed tracks: lower run, sagging upper run between rollers/wheels, toothed sprockets & track guards
  const tracks = (len, y, z, h = 0.28, w = 0.36, sagSegs = 4) => {
    const halfL = len / 2;
    const botY = y - h * 0.42;
    const topY = y + h * 0.44;
    for (const sgn of [1, -1]) {
      const zs = z * sgn;
      // Lower track run & inner backing
      H.box(len - 0.16, 0.055, w, p.track, 0, botY, zs);
      H.box(len - 0.24, h * 0.62, w * 0.52, p.track, 0, y, zs - sgn * 0.06);
      // Upper track run with visible sag between wheels/rollers
      const span = (len - 0.34) / sagSegs;
      for (let i = 0; i < sagSegs; i++) {
        const cx = -halfL + 0.17 + (i + 0.5) * span;
        // Two gently tilted plates forming a subtle V-sag per span
        H.box(span * 0.54, 0.042, w, p.track, cx - span * 0.24, topY - 0.015, zs, 0, 0, -0.08);
        H.box(span * 0.54, 0.042, w, p.track, cx + span * 0.24, topY - 0.015, zs, 0, 0, 0.08);
      }
      // Front idler & rear drive sprocket (with steel tooth collar)
      const sr = h * 0.58;
      H.cyl(sr, sr, w * 0.92, p.track, halfL - 0.06, y + 0.06, zs, Math.PI / 2, 0, 0, 8);
      H.cyl(sr * 0.72, sr * 0.72, w + 0.02, p.steel, halfL - 0.06, y + 0.06, zs, Math.PI / 2, 0, 0, 6);
      H.cyl(sr, sr, w * 0.92, p.track, -halfL + 0.06, y + 0.06, zs, Math.PI / 2, 0, 0, 8);
      H.cyl(sr * 0.78, sr * 0.78, w + 0.03, p.steel, -halfL + 0.06, y + 0.06, zs, Math.PI / 2, 0, 0, 6);
      // Track guard / fender + front mudflap
      H.box(len + 0.06, 0.04, w + 0.08, p.dark, 0, topY + 0.06, zs);
      H.box(0.05, 0.16, w + 0.06, p.rubber, halfL + 0.05, y + 0.02, zs, 0, 0, -0.25);
    }
  };

  const gunTube = (r, len, col, x, y, z) =>
    Tt.cyl(r, r, len, col, x + len / 2, y, z, 0, 0, Math.PI / 2, 8);

  // Commander head & shoulders in open hatch (part of turret geometry so it turns with turret)
  const addCommander = (x, y, z, hatchDir = -1) => {
    // Open hatch cover hinged to side/rear
    Tt.cyl(0.16, 0.16, 0.035, p.dark, x + hatchDir * 0.18, y + 0.14, z, 0, 0, hatchDir * 1.15, 6);
    // Shoulders & torso
    Tt.box(0.16, 0.17, 0.30, p.uniform, x, y + 0.08, z);
    // Face / head
    Tt.box(0.11, 0.11, 0.11, p.skin, x + 0.02, y + 0.21, z);
    // Helmet
    if (side === 'US') {
      // US CVC tan/olive tanker helmet + dark goggle strap
      Tt.box(0.14, 0.10, 0.15, p.helmet, x, y + 0.25, z);
      Tt.box(0.03, 0.04, 0.13, p.rubber, x + 0.07, y + 0.24, z);
    } else {
      // Soviet TSh-4 black padded tanker helmet
      Tt.box(0.14, 0.11, 0.15, p.helmet, x, y + 0.25, z);
      Tt.box(0.15, 0.03, 0.16, p.steel, x, y + 0.29, z);
    }
  };

  // Stowage helpers: bedroll, jerry can, spare track block, camo net bundle
  const addBedroll = (K, x, y, z, len = 0.44, r = 0.075, rotY = 0) =>
    K.cyl(r, r, len, p.canvas, x, y, z, Math.PI / 2, 0, rotY, 6);

  const addJerryCan = (K, x, y, z, rotY = 0) =>
    K.box(0.14, 0.22, 0.08, p.dark, x, y, z, 0, rotY, 0);

  const addTrackBlocks = (K, x, y, z, count = 3, rx = 0, ry = 0, rz = 0) => {
    for (let i = 0; i < count; i++) {
      K.box(0.11, 0.04, 0.14, p.track, x, y, z + (i - (count - 1) / 2) * 0.17, rx, ry, rz);
    }
  };

  // Soviet 3-digit white tactical number on both sides of turret (zero textures, crisp at 24m)
  const addBortNumber = (digits, xCenter, yCenter, zHalf, charH = 0.16, charW = 0.09) => {
    const t = 0.022; // stroke thickness
    const gap = charW * 1.38;
    for (const sgn of [1, -1]) {
      const z = sgn * (zHalf + 0.012);
      for (let idx = 0; idx < digits.length; idx++) {
        const ch = digits[idx];
        const segs = DIGIT_SEGS[ch];
        if (!segs) continue;
        // Read left-to-right when viewed from outside each side
        const cx = xCenter + (idx - 1) * gap * (sgn > 0 ? -1 : 1);
        const hw = charW / 2, hh = charH / 2;
        for (const s of segs) {
          if (s === 0) Tt.box(charW, t, 0.014, p.mark, cx, yCenter + hh, z);
          else if (s === 1) Tt.box(charW, t, 0.014, p.mark, cx, yCenter, z);
          else if (s === 2) Tt.box(charW, t, 0.014, p.mark, cx, yCenter - hh, z);
          else if (s === 3) Tt.box(t, hh, 0.014, p.mark, cx + (sgn > 0 ? hw : -hw), yCenter + hh / 2, z);
          else if (s === 4) Tt.box(t, hh, 0.014, p.mark, cx + (sgn > 0 ? -hw : hw), yCenter + hh / 2, z);
          else if (s === 5) Tt.box(t, hh, 0.014, p.mark, cx + (sgn > 0 ? hw : -hw), yCenter - hh / 2, z);
          else if (s === 6) Tt.box(t, hh, 0.014, p.mark, cx + (sgn > 0 ? -hw : hw), yCenter - hh / 2, z);
        }
      }
    }
  };

  // White air-recognition band or cross on Soviet vehicle roof
  // UNSURE: Warsaw Pact 1985 air-recognition bands varied by army/exercise (white stripe or cross on roof)
  const addAirRecMark = (K, style, x, y, z, size = 0.55) => {
    if (style === 'band') {
      K.box(0.11, 0.018, size, p.mark, x, y, z);
    } else {
      K.box(size * 0.7, 0.018, 0.09, p.mark, x, y, z);
      K.box(0.09, 0.018, size * 0.7, p.mark, x, y, z);
    }
  };

  const m113Hull = () => {
    tracks(2.55, 0.25, 0.54, 0.24, 0.30, 4);
    roadWheels(5, 0.16, -0.95, 0.95, 0.20, 0.62, 0.14);
    camoBox(H, 2.15, 0.66, 1.18, p.hull, -0.18, 0.68, 0, 4, 2, 2);
    addWedge(H, 0.72, 0.64, 1.18, 0.12, -0.30, p.hull, 1.24, 0.67, 0);
    // Trim vane + headlights + spare track blocks on glacis
    H.box(0.06, 0.18, 1.12, p.dark, 1.54, 0.62, 0, 0, 0, -0.55);
    H.box(0.10, 0.08, 0.12, p.light, 1.34, 0.88, 0.44);
    H.box(0.10, 0.08, 0.12, p.light, 1.34, 0.88, -0.44);
    addTrackBlocks(H, 1.38, 0.72, 0, 2, 0, 0, -0.55);
    // Rear ramp + engine grille + side stowage (bedroll + jerry cans)
    H.box(0.06, 0.54, 0.82, p.dark, -1.27, 0.66, 0);
    H.box(0.55, 0.04, 0.42, p.dark, 0.52, 1.02, 0.30);
    H.cyl(0.04, 0.04, 0.65, p.steel, 0.25, 1.04, 0.54, 0, 0, Math.PI / 2, 6);
    addBedroll(H, -0.42, 0.96, -0.64, 0.52, 0.075, Math.PI / 2);
    addJerryCan(H, -1.16, 0.82, 0.52);
    addJerryCan(H, -1.16, 0.82, -0.52);
  };

  const brdmHull = () => {
    addWedge(H, 2.35, 0.44, 1.12, 1.95, -0.12, p.hull, -0.05, 0.62, 0);
    addWedge(H, 1.85, 0.20, 1.02, 2.20, 0.05, p.dark, -0.02, 0.32, 0);
    H.box(0.50, 0.24, 1.08, p.hull, 1.12, 0.56, 0, 0, 0, -0.52);
    H.box(0.24, 0.16, 0.42, p.dark, 0.72, 0.84, 0.26, 0, 0, -0.45);
    H.box(0.24, 0.16, 0.42, p.dark, 0.72, 0.84, -0.26, 0, 0, -0.45);
    H.box(0.55, 0.05, 0.82, p.dark, -0.78, 0.86, 0);
    H.box(0.18, 0.22, 0.34, p.dark, -1.24, 0.60, 0);
    // Stowage: bedroll + jerry can on rear deck
    addBedroll(H, -0.92, 0.92, 0, 0.66, 0.07);
    addJerryCan(H, -0.62, 0.88, -0.46);
    for (const x of [0.76, -0.76]) {
      H.cyl(0.30, 0.30, 0.22, p.rubber, x, 0.30, 0.58, Math.PI / 2, 0, 0, 10);
      H.cyl(0.30, 0.30, 0.22, p.rubber, x, 0.30, -0.58, Math.PI / 2, 0, 0, 10);
      H.cyl(0.15, 0.15, 0.24, p.hull, x, 0.30, 0.58, Math.PI / 2, 0, 0, 6);
      H.cyl(0.15, 0.15, 0.24, p.hull, x, 0.30, -0.58, Math.PI / 2, 0, 0, 6);
    }
  };

  /* ==================== US VEHICLES ==================== */
  if (type === 'm1') {
    // M1 Abrams (1985): 3.22 long x 1.62 wide, 7 road wheels, NATO CARC, bustle rack + camo net, commander
    tracks(3.15, 0.26, 0.62, 0.26, 0.36, 4);
    roadWheels(7, 0.16, -1.26, 1.26, 0.21, 0.70, 0.15);
    camoBox(H, 2.85, 0.34, 1.20, p.hull, -0.08, 0.52, 0, 5, 2, 2);
    addWedge(H, 0.90, 0.30, 1.20, 0.22, -0.34, p.hull, 1.48, 0.50, 0);
    // Heavy ballistic side skirts (subdivided for camo)
    camoBox(H, 3.08, 0.30, 0.08, p.hull, 0.02, 0.44, 0.80, 5, 1, 1);
    camoBox(H, 3.08, 0.30, 0.08, p.hull, 0.02, 0.44, -0.80, 5, 1, 1);
    H.box(0.55, 0.32, 0.09, p.light, 1.28, 0.46, 0.80);
    H.box(0.55, 0.32, 0.09, p.light, 1.28, 0.46, -0.80);
    // Rear engine deck & exhaust grilles + spare track blocks
    H.box(0.82, 0.07, 1.06, p.dark, -1.08, 0.72, 0);
    H.box(0.08, 0.22, 0.95, p.dark, -1.52, 0.52, 0);
    addTrackBlocks(H, -1.52, 0.64, 0, 2);

    tX = 0.06; tY = 0.86;
    camoBox(Tt, 1.56, 0.34, 1.22, p.hull, -0.08, 0, 0, 4, 2, 2);
    addWedge(Tt, 0.78, 0.34, 1.22, 0.34, -0.22, p.hull, 0.94, 0, 0);
    Tt.box(0.32, 0.26, 0.36, p.dark, 1.12, -0.02, 0);
    // Open-frame bustle rack + bundled camo net + bedroll + jerry cans
    Tt.box(0.56, 0.05, 1.14, p.dark, -1.12, -0.06, 0);
    Tt.box(0.04, 0.22, 1.14, p.dark, -1.39, 0.04, 0);
    Tt.box(0.56, 0.04, 0.04, p.dark, -1.12, 0.14, 0.55);
    Tt.box(0.56, 0.04, 0.04, p.dark, -1.12, 0.14, -0.55);
    // Camo net roll & stowage inside bustle rack
    Tt.cyl(0.12, 0.13, 0.72, p.camoNet, -1.14, 0.09, 0.14, Math.PI / 2, 0, 0, 7);
    addBedroll(Tt, -1.18, 0.17, -0.34, 0.38, 0.08);
    addJerryCan(Tt, -1.08, 0.08, -0.44, Math.PI / 2);
    // 105mm M68A1 gun + bore evacuator
    gunTube(0.068, 2.15, p.steel, 1.15, 0.0, 0);
    Tt.cyl(0.098, 0.098, 0.42, p.steel, 1.82, 0.0, 0, 0, 0, Math.PI / 2, 8);
    // Commander's cupola + commander figure + M2 .50 cal + gunner sight + loader hatch
    Tt.cyl(0.16, 0.18, 0.14, p.dark, -0.18, 0.22, 0.34, 0, 0, 0, 8);
    addCommander(-0.18, 0.24, 0.34, -1);
    gunTube(0.024, 0.44, p.steel, -0.06, 0.34, 0.44);
    Tt.box(0.24, 0.14, 0.22, p.dark, 0.38, 0.23, 0.34);
    Tt.cyl(0.15, 0.15, 0.08, p.dark, -0.15, 0.20, -0.34, 0, 0, 0, 8);
    // Smoke dischargers
    Tt.box(0.16, 0.12, 0.10, p.steel, 0.65, 0.12, 0.64, 0, 0.25, 0);
    Tt.box(0.16, 0.12, 0.10, p.steel, 0.65, 0.12, -0.64, 0, -0.25, 0);

  } else if (type === 'm60') {
    // M60A3: 3.05 long x 1.56 wide, 6 road wheels + 3 return rollers, MERDC camo, bustle + camo net, commander
    tracks(3.00, 0.28, 0.60, 0.26, 0.34, 4);
    roadWheels(6, 0.19, -1.18, 1.18, 0.24, 0.68, 0.15);
    returnRollers(3, 0.07, -0.85, 0.85, 0.48, 0.68);
    camoBox(H, 2.55, 0.40, 1.12, p.hull, -0.12, 0.56, 0, 4, 2, 2);
    H.cyl(0.56, 0.56, 0.40, p.hull, 1.15, 0.56, 0, 0, 0, 0, 10);
    camoBox(H, 2.92, 0.06, 1.50, p.light, 0, 0.64, 0, 4, 1, 2);
    H.box(0.95, 0.16, 0.22, p.dark, -0.35, 0.74, 0.64);
    H.box(0.95, 0.16, 0.22, p.dark, -0.35, 0.74, -0.64);
    H.box(0.70, 0.09, 0.96, p.dark, -1.02, 0.78, 0);
    addJerryCan(H, -1.26, 0.84, 0.56);
    addTrackBlocks(H, 1.32, 0.66, 0, 2, 0, 0, -0.45);

    tX = 0.08; tY = 0.96;
    Tt.cyl(0.60, 0.68, 0.44, p.hull, -0.05, 0, 0, 0, 0, 0, 10);
    addWedge(Tt, 0.82, 0.36, 0.82, 0.44, -0.16, p.hull, 0.48, -0.02, 0);
    gunTube(0.070, 2.02, p.steel, 0.86, 0.02, 0);
    Tt.cyl(0.098, 0.098, 0.38, p.steel, 1.58, 0.02, 0, 0, 0, Math.PI / 2, 8);
    // AN/VSS-1 xenon searchlight
    Tt.box(0.28, 0.26, 0.32, p.dark, 0.72, 0.31, 0);
    Tt.box(0.04, 0.20, 0.24, p.glass, 0.87, 0.31, 0);
    // Big M19 commander's cupola + commander figure
    Tt.cyl(0.25, 0.28, 0.22, p.hull, -0.14, 0.32, 0.20, 0, 0, 0, 8);
    addCommander(-0.14, 0.40, 0.20, -1);
    gunTube(0.026, 0.42, p.steel, 0.06, 0.38, 0.34);
    Tt.cyl(0.08, 0.08, 1.32, p.dark, 0.10, 0.08, 0, Math.PI / 2, 0, 0, 6);
    // Bustle rack with camo net & bedroll
    Tt.box(0.42, 0.05, 0.88, p.dark, -0.80, -0.05, 0);
    Tt.box(0.04, 0.20, 0.88, p.dark, -1.00, 0.04, 0);
    Tt.cyl(0.11, 0.12, 0.64, p.camoNet, -0.82, 0.08, 0.08, Math.PI / 2, 0, 0, 6);
    addBedroll(Tt, -0.82, 0.18, -0.26, 0.34, 0.07);

  } else if (type === 'bradley') {
    // M3 Bradley CFV: 2.85 long x 1.48 wide, 6 road wheels, NATO CARC, TOW box on LEFT (-z), commander
    tracks(2.80, 0.28, 0.56, 0.26, 0.32, 4);
    roadWheels(6, 0.17, -1.08, 1.08, 0.22, 0.65, 0.14);
    camoBox(H, 2.42, 0.62, 1.18, p.hull, -0.18, 0.70, 0, 4, 2, 2);
    addWedge(H, 0.76, 0.56, 1.18, 0.16, -0.30, p.hull, 1.24, 0.66, 0);
    camoBox(H, 2.74, 0.26, 0.07, p.light, 0, 0.48, 0.76, 4, 1, 1);
    camoBox(H, 2.74, 0.26, 0.07, p.light, 0, 0.48, -0.76, 4, 1, 1);
    H.box(0.08, 0.52, 0.92, p.dark, -1.41, 0.68, 0);
    H.box(0.55, 0.05, 0.48, p.dark, 0.78, 1.02, 0.30);
    // Side stowage: bedroll + jerry can + spare track blocks
    addBedroll(H, -0.78, 0.98, 0.64, 0.54, 0.075, Math.PI / 2);
    addJerryCan(H, -1.25, 0.86, 0.56);
    addTrackBlocks(H, 1.38, 0.72, 0, 2, 0, 0, -0.52);

    tX = 0.08; tY = 1.15;
    camoBox(Tt, 0.96, 0.34, 0.86, p.hull, -0.02, 0, 0.06, 3, 2, 2);
    addWedge(Tt, 0.36, 0.30, 0.84, 0.14, -0.10, p.hull, 0.58, -0.02, 0.06);
    gunTube(0.044, 1.32, p.steel, 0.66, 0.02, 0.06);
    // 2-tube TOW launcher box on turret's LEFT (-z)
    Tt.box(0.68, 0.28, 0.30, p.dark, -0.02, 0.08, -0.56);
    Tt.cyl(0.06, 0.06, 0.72, p.steel, 0.02, 0.14, -0.56, 0, 0, Math.PI / 2, 6);
    Tt.box(0.22, 0.16, 0.20, p.dark, 0.20, 0.24, 0.32);
    Tt.cyl(0.14, 0.15, 0.10, p.dark, -0.20, 0.21, 0.26, 0, 0, 0, 8);
    // Commander in open hatch
    addCommander(-0.20, 0.22, 0.26, -1);

  } else if (type === 'itv') {
    m113Hull();
    tX = 0.10; tY = 1.06;
    Tt.cyl(0.32, 0.35, 0.16, p.dark, 0, 0.04, 0, 0, 0, 0, 8);
    Tt.box(0.18, 0.54, 0.20, p.dark, -0.04, 0.36, 0, 0, 0, 0.18);
    camoBox(Tt, 0.68, 0.30, 0.94, p.hull, 0.08, 0.70, 0, 2, 1, 2);
    Tt.cyl(0.095, 0.095, 0.96, p.steel, 0.18, 0.74, 0.34, 0, 0, Math.PI / 2, 8);
    Tt.cyl(0.095, 0.095, 0.96, p.steel, 0.18, 0.74, -0.34, 0, 0, Math.PI / 2, 8);
    Tt.box(0.34, 0.18, 0.22, p.dark, 0.26, 0.72, 0);

  } else if (type === 'm113') {
    m113Hull();
    H.box(0.68, 0.06, 0.78, p.light, -0.58, 1.04, 0);
    tX = 0.18; tY = 1.06;
    Tt.cyl(0.22, 0.24, 0.14, p.dark, 0, 0.04, 0, 0, 0, 0, 8);
    Tt.box(0.06, 0.24, 0.34, p.hull, 0.18, 0.18, 0);
    gunTube(0.032, 0.68, p.steel, 0.16, 0.22, 0);

  } else if (type === 'm106') {
    m113Hull();
    H.box(0.92, 0.06, 0.92, p.track, -0.52, 1.02, 0);
    H.box(0.92, 0.26, 0.06, p.light, -0.52, 1.14, 0.50, 0.25, 0, 0);
    H.box(0.92, 0.26, 0.06, p.light, -0.52, 1.14, -0.50, -0.25, 0, 0);
    H.cyl(0.22, 0.22, 0.06, p.steel, -0.82, 0.72, -0.62, Math.PI / 2, 0, 0, 8);
    tX = -0.52; tY = 1.00;
    Tt.cyl(0.14, 0.16, 0.12, p.dark, 0, 0.06, 0, 0, 0, 0, 8);
    Tt.cyl(0.085, 0.095, 1.12, p.steel, 0.22, 0.48, 0, 0, 0, -0.52, 8);
    Tt.box(0.06, 0.42, 0.28, p.dark, 0.26, 0.24, 0, 0, 0, 0.28);

  } else if (type === 'm577') {
    m113Hull();
    camoBox(H, 1.56, 0.56, 1.18, p.hull, -0.48, 1.28, 0, 3, 2, 2);
    H.box(0.36, 0.30, 0.46, p.dark, 1.06, 0.92, 0.26);
    H.box(0.36, 0.42, 1.02, p.canvas, -1.38, 1.18, 0);
    H.cyl(0.04, 0.05, 0.16, p.dark, -1.06, 1.62, 0.44, 0, 0, 0, 6);
    H.cyl(0.018, 0.012, 1.15, p.steel, -1.06, 2.22, 0.44, 0, 0, 0, 6);
    H.cyl(0.04, 0.05, 0.16, p.dark, -1.06, 1.62, -0.44, 0, 0, 0, 6);
    H.cyl(0.018, 0.012, 1.05, p.steel, -1.06, 2.16, -0.44, 0, 0, 0, 6);

  } else if (type === 'm35') {
    H.box(2.68, 0.16, 0.52, p.dark, -0.02, 0.40, 0);
    H.box(0.14, 0.16, 1.14, p.steel, 1.36, 0.42, 0);
    for (const x of [0.96, -0.58, -1.16]) {
      H.cyl(0.28, 0.28, 0.22, p.rubber, x, 0.28, 0.52, Math.PI / 2, 0, 0, 10);
      H.cyl(0.28, 0.28, 0.22, p.rubber, x, 0.28, -0.52, Math.PI / 2, 0, 0, 10);
      H.cyl(0.13, 0.13, 0.24, p.hull, x, 0.28, 0.52, Math.PI / 2, 0, 0, 6);
      H.cyl(0.13, 0.13, 0.24, p.hull, x, 0.28, -0.52, Math.PI / 2, 0, 0, 6);
    }
    camoBox(H, 0.82, 0.42, 0.68, p.hull, 0.90, 0.72, 0, 2, 1, 2);
    H.box(0.06, 0.34, 0.58, p.dark, 1.32, 0.72, 0);
    H.box(0.62, 0.08, 0.26, p.light, 0.96, 0.62, 0.46);
    H.box(0.62, 0.08, 0.26, p.light, 0.96, 0.62, -0.46);
    camoBox(H, 0.60, 0.40, 1.06, p.hull, 0.24, 0.72, 0, 2, 1, 2);
    camoBox(H, 0.56, 0.36, 1.04, p.hull, 0.22, 1.10, 0, 2, 1, 2);
    H.box(0.05, 0.24, 0.92, p.glass, 0.51, 1.08, 0, 0, 0, -0.10);
    H.cyl(0.032, 0.032, 0.85, p.steel, -0.06, 1.08, 0.56, 0, 0, 0, 6);
    camoBox(H, 1.56, 0.34, 1.16, p.hull, -0.88, 0.72, 0, 3, 1, 2);
    H.box(1.52, 0.58, 1.12, p.canvas, -0.88, 1.18, 0);
    H.cyl(0.56, 0.56, 1.52, p.canvas, -0.88, 1.46, 0, 0, 0, Math.PI / 2, 8);
    H.box(0.06, 0.52, 0.86, p.dark, -1.65, 1.18, 0);
    addJerryCan(H, -0.06, 0.62, -0.58);

  /* ==================== SOVIET VEHICLES ==================== */
  } else if (type === 't72' || type === 't64') {
    // T-72A / T-64B: 4BO olive, unditching log, white 3-digit bort numbers, air-rec band, commander
    tracks(2.96, 0.25, 0.58, 0.24, 0.34, 4);
    if (type === 't72') {
      roadWheels(6, 0.22, -1.14, 1.14, 0.26, 0.67, 0.15);
      H.box(2.58, 0.24, 0.06, p.rubber, 0.06, 0.42, 0.78);
      H.box(2.58, 0.24, 0.06, p.rubber, 0.06, 0.42, -0.78);
    } else {
      roadWheels(6, 0.145, -1.14, 1.14, 0.20, 0.67, 0.14);
      returnRollers(4, 0.06, -0.96, 0.96, 0.44, 0.68);
      for (let i = 0; i < 4; i++) {
        H.box(0.46, 0.24, 0.05, p.dark, 0.86 - i * 0.54, 0.45, 0.82, 0.34, 0, 0);
        H.box(0.46, 0.24, 0.05, p.dark, 0.86 - i * 0.54, 0.45, -0.82, -0.34, 0, 0);
      }
    }
    H.box(2.58, 0.30, 1.12, p.hull, -0.08, 0.48, 0);
    addWedge(H, 0.82, 0.28, 1.12, 0.16, -0.33, p.hull, 1.38, 0.47, 0);
    H.box(0.08, 0.10, 1.02, p.dark, 1.56, 0.62, 0, 0, 0, -0.58);
    H.box(0.76, 0.06, 0.96, p.dark, -0.96, 0.65, 0);
    // Rear external fuel drums + unditching log with retaining brackets + spare track blocks
    H.cyl(0.16, 0.16, 0.56, p.dark, -1.48, 0.64, 0.32, Math.PI / 2, 0, 0, 8);
    H.cyl(0.16, 0.16, 0.56, p.dark, -1.48, 0.64, -0.32, Math.PI / 2, 0, 0, 8);
    H.cyl(0.105, 0.105, 1.38, p.wood, -1.56, 0.42, 0, Math.PI / 2, 0, 0, 8);
    H.box(0.04, 0.22, 0.06, p.steel, -1.56, 0.42, 0.42);
    H.box(0.04, 0.22, 0.06, p.steel, -1.56, 0.42, -0.42);
    addTrackBlocks(H, 1.24, 0.63, 0, 3, 0, 0, -0.35);

    tX = 0.08; tY = 0.63;
    const domeGeo = new THREE.SphereGeometry(0.68, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2);
    domeGeo.scale(1.06, 0.54, 0.96);
    Tt.add(domeGeo, p.hull, 0, 0, 0);
    gunTube(0.068, 2.38, p.steel, 0.54, 0.12, 0);
    Tt.cyl(0.098, 0.098, 0.34, p.steel, 1.62, 0.12, 0, 0, 0, Math.PI / 2, 8);
    Tt.box(0.22, 0.19, 0.18, p.dark, 0.50, 0.28, type === 't72' ? 0.32 : -0.32);
    // Commander cupola + Soviet commander in black padded helmet + NSVT AA MG
    Tt.cyl(0.15, 0.17, 0.11, p.dark, -0.06, 0.34, 0.22, 0, 0, 0, 8);
    addCommander(-0.06, 0.35, 0.22, -1);
    gunTube(0.026, 0.46, p.steel, 0.04, 0.46, 0.32);
    // Rear snorkel tube + side stowage box + bedroll
    Tt.cyl(0.05, 0.05, 0.92, p.dark, -0.58, 0.22, 0, Math.PI / 2, 0, 0, 6);
    Tt.box(0.36, 0.16, 0.18, p.dark, -0.26, 0.16, -0.60);
    addBedroll(Tt, -0.52, 0.28, -0.20, 0.42, 0.07);
    // White 3-digit tactical number on turret sides + white air-recognition band on turret roof
    addBortNumber(SU_BORT[type], 0.06, 0.14, 0.64, 0.15, 0.085);
    addAirRecMark(Tt, 'band', 0.12, 0.37, 0, 0.64);

  } else if (type === 'brdm') {
    brdmHull();
    addAirRecMark(H, 'cross', -0.45, 0.87, 0, 0.50);
    tX = 0.08; tY = 0.84;
    Tt.cyl(0.20, 0.32, 0.32, p.hull, 0, 0.16, 0, 0, 0, 0, 10);
    gunTube(0.036, 0.82, p.steel, 0.22, 0.20, 0);
    Tt.box(0.14, 0.10, 0.14, p.dark, 0.06, 0.34, 0);
    addBortNumber(SU_BORT.brdm, 0, 0.14, 0.29, 0.12, 0.065);

  } else if (type === 'brdmat') {
    brdmHull();
    addAirRecMark(H, 'band', 0.32, 0.86, 0, 0.72);
    tX = -0.08; tY = 0.86;
    Tt.cyl(0.24, 0.28, 0.12, p.dark, 0, 0.06, 0, 0, 0, 0, 8);
    Tt.box(0.16, 0.36, 0.18, p.steel, 0, 0.24, 0);
    Tt.box(0.22, 0.08, 0.96, p.steel, 0.04, 0.42, 0);
    for (let k = -2; k <= 2; k++) {
      Tt.cyl(0.062, 0.062, 0.72, p.dark, 0.08, 0.50, k * 0.18, 0, 0, Math.PI / 2 - 0.12, 6);
    }

  } else if (type === 'bmp') {
    // BMP-1: 4BO olive, ribbed nose, stowage, white 3-digit tactical number, air-rec cross, commander
    tracks(2.78, 0.24, 0.56, 0.22, 0.30, 4);
    roadWheels(6, 0.18, -1.08, 1.08, 0.21, 0.64, 0.14);
    H.box(2.12, 0.40, 1.14, p.hull, -0.34, 0.52, 0);
    addWedge(H, 1.18, 0.36, 1.14, 0.14, -0.52, p.hull, 1.18, 0.48, 0);
    for (let i = 0; i < 4; i++) {
      H.box(0.05, 0.03, 1.04, p.dark, 0.80 + i * 0.24, 0.62 - i * 0.075, 0, 0, 0, -0.32);
    }
    for (let i = 0; i < 2; i++) {
      H.box(0.32, 0.05, 0.36, p.dark, -0.62 - i * 0.44, 0.74, 0.26);
      H.box(0.32, 0.05, 0.36, p.dark, -0.62 - i * 0.44, 0.74, -0.26);
    }
    H.box(0.06, 0.34, 0.94, p.dark, -1.41, 0.52, 0);
    // Stowage + air-rec cross on rear troop deck
    addBedroll(H, -0.92, 0.78, 0, 0.72, 0.075);
    addJerryCan(H, -1.26, 0.68, 0.48);
    addAirRecMark(H, 'cross', -0.42, 0.74, 0, 0.48);

    tX = 0.06; tY = 0.72;
    Tt.cyl(0.28, 0.44, 0.24, p.hull, 0, 0.12, 0, 0, 0, 0, 10);
    gunTube(0.055, 1.12, p.steel, 0.32, 0.14, 0);
    Tt.box(0.46, 0.05, 0.06, p.steel, 0.50, 0.28, 0);
    Tt.cyl(0.048, 0.055, 0.38, p.dark, 0.58, 0.34, 0, 0, 0, Math.PI / 2, 6);
    // Commander/gunner in open turret hatch
    addCommander(-0.08, 0.20, 0, -1);
    addBortNumber(SU_BORT.bmp, 0, 0.11, 0.39, 0.13, 0.07);

  } else if (type === 'gun') {
    tracks(3.00, 0.24, 0.58, 0.22, 0.32, 4);
    roadWheels(7, 0.15, -1.20, 1.20, 0.19, 0.66, 0.14);
    H.box(2.58, 0.42, 1.18, p.hull, -0.14, 0.52, 0);
    addWedge(H, 0.84, 0.38, 1.18, 0.16, -0.34, p.hull, 1.38, 0.49, 0);
    H.box(0.68, 0.06, 0.92, p.dark, 0.68, 0.75, 0);
    addTrackBlocks(H, 1.34, 0.58, 0, 2, 0, 0, -0.45);
    addBedroll(H, 0.42, 0.78, -0.48, 0.46, 0.07, Math.PI / 2);

    tX = -0.46; tY = 0.94;
    Tt.box(1.18, 0.44, 1.06, p.hull, -0.06, 0, 0);
    addWedge(Tt, 0.48, 0.42, 1.04, 0.18, -0.15, p.hull, 0.70, -0.01, 0);
    Tt.cyl(0.16, 0.18, 0.10, p.dark, -0.22, 0.26, -0.28, 0, 0, 0, 8);
    gunTube(0.075, 2.02, p.steel, 0.78, 0.02, 0);
    Tt.cyl(0.105, 0.105, 0.36, p.steel, 1.88, 0.02, 0, 0, 0, Math.PI / 2, 8);
    Tt.box(0.24, 0.16, 0.22, p.dark, 2.82, 0.02, 0);
    addBortNumber(SU_BORT.gun, -0.08, 0.04, 0.54, 0.16, 0.085);
    addAirRecMark(Tt, 'band', 0.18, 0.23, 0, 0.82);

  } else if (type === 'ural') {
    H.box(2.86, 0.18, 0.54, p.dark, -0.02, 0.42, 0);
    H.box(0.14, 0.18, 1.18, p.steel, 1.46, 0.44, 0);
    for (const x of [1.02, -0.62, -1.24]) {
      H.cyl(0.30, 0.30, 0.24, p.rubber, x, 0.30, 0.54, Math.PI / 2, 0, 0, 10);
      H.cyl(0.30, 0.30, 0.24, p.rubber, x, 0.30, -0.54, Math.PI / 2, 0, 0, 10);
      H.cyl(0.14, 0.14, 0.26, p.hull, x, 0.30, 0.54, Math.PI / 2, 0, 0, 6);
      H.cyl(0.14, 0.14, 0.26, p.hull, x, 0.30, -0.54, Math.PI / 2, 0, 0, 6);
    }
    addWedge(H, 0.92, 0.44, 0.70, 0.80, -0.06, p.hull, 0.96, 0.76, 0);
    H.box(0.06, 0.36, 0.62, p.dark, 1.42, 0.74, 0);
    H.box(0.66, 0.09, 0.28, p.light, 1.02, 0.66, 0.48);
    H.box(0.66, 0.09, 0.28, p.light, 1.02, 0.66, -0.48);
    H.box(0.62, 0.42, 1.12, p.hull, 0.24, 0.76, 0);
    H.box(0.58, 0.38, 1.08, p.hull, 0.22, 1.14, 0);
    H.box(0.05, 0.24, 0.42, p.glass, 0.52, 1.12, 0.25, 0, 0, -0.14);
    H.box(0.05, 0.24, 0.42, p.glass, 0.52, 1.12, -0.25, 0, 0, -0.14);
    H.cyl(0.27, 0.27, 0.18, p.rubber, -0.16, 0.82, 0.32, 0, 0, Math.PI / 2, 8);
    H.box(1.56, 0.36, 1.20, p.hull, -1.04, 0.76, 0);
    H.box(1.52, 0.62, 1.16, p.canvas, -1.04, 1.24, 0);
    H.cyl(0.58, 0.58, 1.52, p.canvas, -1.04, 1.54, 0, 0, 0, Math.PI / 2, 8);
    H.box(0.06, 0.54, 0.88, p.dark, -1.81, 1.24, 0);
    addJerryCan(H, -0.12, 0.66, -0.58);
  }

  const hull = H.mesh().geometry;
  const turret = Tt.geos.length ? Tt.mesh().geometry : null;

  applyCamoAndAO(THREE, hull, { side, type, isTurret: false, hullColor: p.hull, lightColor: p.light });
  if (turret) {
    applyCamoAndAO(THREE, turret, { side, type, isTurret: true, hullColor: p.hull, lightColor: p.light });
  }

  return { hull, turret, tX, tY };
}
