/* ============================================================
   Neon Air Job 3: Close-Up Versions of the Other 10 Vehicles
   (Autumn Forge, Hof Gap 1985)

   Contract:
     export function buildModelGeoHi2(THREE, Kit, type, side, PAL)
       -> { hull: BufferGeometry, turret: BufferGeometry|null, tX: number, tY: number } | null

   Supported types (10):
     US: 'itv', 'm113', 'm106', 'm577', 'm35'
     SU: 't64', 'brdm', 'brdmat', 'gun', 'ural'
   Returns null for any other type.

   Coordinate system & LOD parity:
     +x = forward, +y = up, +z = right, -z = left, ground = y = 0.
     Exact same outer size and turret pivot (tX, tY) as neon/vehicles.js.
     Budget: <= 5,000 triangles per vehicle (hull + turret), vertex colors only.
   ============================================================ */

const EXTRA_PAL = {
  US: {
    canvas: 0x6f6c4f,
    rubber: 0x1b1d18,
    glass: 0x4b636e,
    wood: 0x6b4f32,
    uniform: 0x4b5336,
    helmet: 0x6f6a4b,
    skin: 0xc99c7a,
    camoNet: 0x4c5834,
    mark: 0xebe8dc,
    lens: 0xd9d4b8,
    optic: 0x2a4552,
    cable: 0x3b3d38,
  },
  SU: {
    canvas: 0x656c47,
    rubber: 0x191b16,
    glass: 0x455c66,
    wood: 0x735334,
    uniform: 0x2c2e28,
    helmet: 0x181917,
    skin: 0xc99c7a,
    camoNet: 0x4a5531,
    mark: 0xf0eee6,
    lens: 0xd4cfb4,
    optic: 0x233842,
    cable: 0x383a34,
  },
};

// UNSURE: exact per-battalion 1985 mix between MERDC Winter Verdant and NATO 3-color CARC;
// matches vehicles.js assignments so LOD swaps keep identical camouflage.
const US_SCHEME = {
  itv: 'carc',
  m577: 'carc',
  m113: 'merdc',
  m106: 'merdc',
  m35: 'merdc',
};

const CARC_COLS = [0x3d4e31, 0x5d452f, 0x20221e];
const MERDC_COLS = [0x3b4d30, 0x5c4f38, 0x8a7c58, 0x21231f];

const SU_BORT = {
  t64: '318',
  brdm: '105',
  gun: '512',
};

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

    const isHull = Math.abs(r - baseC.r) < eps && Math.abs(g - baseC.g) < eps && Math.abs(b - baseC.b) < eps;
    const isLight = Math.abs(r - lightC.r) < eps && Math.abs(g - lightC.g) < eps && Math.abs(b - lightC.b) < eps;

    if (isHull || isLight) {
      if (side === 'US') {
        const f = camoField(x, y + (isTurret ? 0.8 : 0), z, seed);
        if (scheme === 'carc') {
          if (f > 0.30) tmp.copy(palette[1]);
          else if (f < -0.44) tmp.copy(palette[2]);
          else tmp.copy(palette[0]);
        } else {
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
        const v = 0.96 + 0.06 * Math.sin(x * 2.4 + z * 1.9 + seed);
        r = Math.min(1, r * v);
        g = Math.min(1, g * v);
        b = Math.min(1, b * v);
      }
    }

    let ao = 1.0;
    if (ny < 0) ao *= 0.62 + 0.38 * (1 + ny);
    else if (ny > 0.65) ao *= 1.05;
    else ao *= 0.94 + 0.04 * Math.abs(nx);

    if (!isTurret) {
      if (y < 0.48) ao *= 0.66 + 0.34 * Math.max(0, y / 0.48);
      const az = Math.abs(z);
      if (az > 0.40 && az < 0.78 && y > 0.20 && y < 0.52 && Math.abs(nz) < 0.7) ao *= 0.80;
    } else if (y < 0.06) {
      ao *= 0.82;
    }

    ao = Math.max(0.42, Math.min(1.08, ao));
    col.setXYZ(i, Math.min(1, r * ao), Math.min(1, g * ao), Math.min(1, b * ao));
  }
  col.needsUpdate = true;
}

/* ==================== COMPACT BEVEL / PROFILE HELPERS ==================== */

function pushTri(pos, a, b, c, out) {
  const abx = b[0] - a[0], aby = b[1] - a[1], abz = b[2] - a[2];
  const acx = c[0] - a[0], acy = c[1] - a[1], acz = c[2] - a[2];
  const nx = aby * acz - abz * acy;
  const ny = abz * acx - abx * acz;
  const nz = abx * acy - aby * acx;
  if (nx * out[0] + ny * out[1] + nz * out[2] >= 0) {
    pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
  } else {
    pos.push(a[0], a[1], a[2], c[0], c[1], c[2], b[0], b[1], b[2]);
  }
}

function pushQuad(pos, a, b, c, d, out) {
  pushTri(pos, a, b, c, out);
  pushTri(pos, a, c, d, out);
}

function lerp3(a, b, t) {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

function pushSubQuad(pos, a, b, c, d, nu, nv, out) {
  for (let iu = 0; iu < nu; iu++) {
    const u0 = iu / nu, u1 = (iu + 1) / nu;
    const ab0 = lerp3(a, b, u0), ab1 = lerp3(a, b, u1);
    const dc0 = lerp3(d, c, u0), dc1 = lerp3(d, c, u1);
    for (let iv = 0; iv < nv; iv++) {
      const v0 = iv / nv, v1 = (iv + 1) / nv;
      pushQuad(pos, lerp3(ab0, dc0, v0), lerp3(ab1, dc1, v0), lerp3(ab1, dc1, v1), lerp3(ab0, dc0, v1), out);
    }
  }
}

// Beveled box with hard armor edges (subdivided main faces for crisp vertex camo)
function makeBeveledBox(THREE, l, h, w, bevel = 0.022, sx = 2, sy = 1, sz = 2) {
  const b = Math.min(bevel, l * 0.22, h * 0.22, w * 0.22);
  const hx = l / 2, hy = h / 2, hz = w / 2;
  const ix = hx - b, iy = hy - b, iz = hz - b;
  const pos = [];

  pushSubQuad(pos, [-ix, hy, -iz], [ix, hy, -iz], [ix, hy, iz], [-ix, hy, iz], sx, sz, [0, 1, 0]);
  pushSubQuad(pos, [-ix, -hy, iz], [ix, -hy, iz], [ix, -hy, -iz], [-ix, -hy, -iz], sx, sz, [0, -1, 0]);
  pushSubQuad(pos, [-ix, -iy, hz], [ix, -iy, hz], [ix, iy, hz], [-ix, iy, hz], sx, sy, [0, 0, 1]);
  pushSubQuad(pos, [ix, -iy, -hz], [-ix, -iy, -hz], [-ix, iy, -hz], [ix, iy, -hz], sx, sy, [0, 0, -1]);
  pushSubQuad(pos, [hx, -iy, iz], [hx, -iy, -iz], [hx, iy, -iz], [hx, iy, iz], sz, sy, [1, 0, 0]);
  pushSubQuad(pos, [-hx, -iy, -iz], [-hx, -iy, iz], [-hx, iy, iz], [-hx, iy, -iz], sz, sy, [-1, 0, 0]);

  for (const syS of [-1, 1]) {
    for (const szS of [-1, 1]) {
      pushQuad(pos, [-ix, syS * hy, szS * iz], [ix, syS * hy, szS * iz], [ix, syS * iy, szS * hz], [-ix, syS * iy, szS * hz], [0, syS, szS]);
    }
  }
  for (const sxS of [-1, 1]) {
    for (const syS of [-1, 1]) {
      pushQuad(pos, [sxS * ix, syS * hy, -iz], [sxS * ix, syS * hy, iz], [sxS * hx, syS * iy, iz], [sxS * hx, syS * iy, -iz], [sxS, syS, 0]);
    }
  }
  for (const sxS of [-1, 1]) {
    for (const szS of [-1, 1]) {
      pushQuad(pos, [sxS * hx, -iy, szS * iz], [sxS * hx, iy, szS * iz], [sxS * ix, iy, szS * hz], [sxS * ix, -iy, szS * hz], [sxS, 0, szS]);
    }
  }
  for (const sxS of [-1, 1]) {
    for (const syS of [-1, 1]) {
      for (const szS of [-1, 1]) {
        pushTri(pos, [sxS * hx, syS * iy, szS * iz], [sxS * ix, syS * hy, szS * iz], [sxS * ix, syS * iy, szS * hz], [sxS, syS, szS]);
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  geo.computeVertexNormals();
  return geo;
}

function makeWedge(THREE, l, h, w, topLen, topShiftX = 0) {
  const hl = l / 2, hh = h / 2, hw = w / 2;
  const x0b = -hl, x1b = hl;
  const x0t = topShiftX - topLen / 2, x1t = topShiftX + topLen / 2;
  const v = [
    [x0b, -hh, -hw], [x1b, -hh, -hw], [x1b, -hh, hw], [x0b, -hh, hw],
    [x0t,  hh, -hw], [x1t,  hh, -hw], [x1t,  hh, hw], [x0t,  hh, hw],
  ];
  const quads = [[0, 1, 2, 3], [7, 6, 5, 4], [1, 5, 6, 2], [0, 3, 7, 4], [3, 2, 6, 7], [0, 4, 5, 1]];
  const pos = [];
  for (const [a, b, c, d] of quads) pos.push(...v[a], ...v[b], ...v[c], ...v[a], ...v[c], ...v[d]);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  geo.computeVertexNormals();
  return geo;
}

// Smooth-normal lofted mesh from closed horizontal rings (for cast Soviet turrets)
function makeSmoothLoft(THREE, rings) {
  const nR = rings.length, segs = rings[0].length;
  const verts = [], idx = [];
  for (let r = 0; r < nR; r++) for (let s = 0; s < segs; s++) verts.push(...rings[r][s]);
  for (let r = 0; r < nR - 1; r++) {
    for (let s = 0; s < segs; s++) {
      const sn = (s + 1) % segs;
      const a = r * segs + s, b = r * segs + sn, c = (r + 1) * segs + sn, d = (r + 1) * segs + s;
      idx.push(a, c, b, a, d, c);
    }
  }
  const topC = verts.length / 3;
  let tx = 0, ty = 0, tz = 0;
  for (let s = 0; s < segs; s++) { tx += rings[nR - 1][s][0]; ty += rings[nR - 1][s][1]; tz += rings[nR - 1][s][2]; }
  verts.push(tx / segs, ty / segs, tz / segs);
  for (let s = 0; s < segs; s++) {
    const sn = (s + 1) % segs;
    idx.push(topC, (nR - 1) * segs + s, (nR - 1) * segs + sn);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(verts), 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

const SUPPORTED = new Set(['t64', 'itv', 'm113', 'm106', 'm577', 'brdm', 'brdmat', 'gun', 'm35', 'ural']);

/* ==================== MAIN EXPORT ==================== */

export function buildModelGeoHi2(THREE, Kit, type, side, PAL) {
  if (!SUPPORTED.has(type)) return null;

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
    lens: ext.lens,
    optic: ext.optic,
    cable: ext.cable,
  };

  const H = new Kit();
  const Tt = new Kit();
  let tX = 0, tY = 1;

  const bevBox = (K, l, h, w, col, x, y, z, b = 0.020, sx = 2, sy = 1, sz = 2, rx = 0, ry = 0, rz = 0) =>
    K.add(makeBeveledBox(THREE, l, h, w, b, sx, sy, sz), col, x, y, z, rx, ry, rz);

  const addWedge = (K, l, h, w, topLen, topShift, col, x, y, z, rx = 0, ry = 0, rz = 0) =>
    K.add(makeWedge(THREE, l, h, w, topLen, topShift), col, x, y, z, rx, ry, rz);

  // Detailed road wheels: rubber tire + dished painted rim + central hub cap
  const roadWheelsHi = (n, r, x0, x1, y, z, w = 0.15, hubCol = p.hull) => {
    for (let i = 0; i < n; i++) {
      const x = n === 1 ? x0 : x0 + (x1 - x0) * i / (n - 1);
      for (const sgn of [1, -1]) {
        const zs = z * sgn;
        H.cyl(r, r, w, p.rubber, x, y, zs, Math.PI / 2, 0, 0, 12);
        H.cyl(r * 0.68, r * 0.68, w + 0.018, hubCol, x, y, zs, Math.PI / 2, 0, 0, 10);
        H.cyl(r * 0.28, r * 0.32, w + 0.042, p.dark, x, y, zs, Math.PI / 2, 0, 0, 7);
      }
    }
  };

  const returnRollersHi = (n, r, x0, x1, y, z, w = 0.12) => {
    for (let i = 0; i < n; i++) {
      const x = x0 + (x1 - x0) * i / (n - 1);
      for (const sgn of [1, -1]) {
        H.cyl(r, r, w, p.rubber, x, y, z * sgn, Math.PI / 2, 0, 0, 8);
        H.cyl(r * 0.55, r * 0.55, w + 0.016, p.dark, x, y, z * sgn, Math.PI / 2, 0, 0, 6);
      }
    }
  };

  // Detailed tracks with sprockets, sagged upper run, grouser ribs & mudflaps
  const tracksHi = (len, y, z, h = 0.24, w = 0.30, sagSegs = 5) => {
    const halfL = len / 2;
    const botY = y - h * 0.42;
    const topY = y + h * 0.44;
    for (const sgn of [1, -1]) {
      const zs = z * sgn;
      H.box(len - 0.14, 0.056, w, p.track, 0, botY, zs);
      H.box(len - 0.22, h * 0.62, w * 0.52, p.track, 0, y, zs - sgn * 0.06);
      const span = (len - 0.32) / sagSegs;
      for (let i = 0; i < sagSegs; i++) {
        const cx = -halfL + 0.16 + (i + 0.5) * span;
        H.box(span * 0.54, 0.042, w, p.track, cx - span * 0.24, topY - 0.014, zs, 0, 0, -0.08);
        H.box(span * 0.54, 0.042, w, p.track, cx + span * 0.24, topY - 0.014, zs, 0, 0, 0.08);
      }
      // Front idler + rear toothed sprocket
      const sr = h * 0.58;
      H.cyl(sr, sr, w * 0.92, p.track, halfL - 0.06, y + 0.06, zs, Math.PI / 2, 0, 0, 10);
      H.cyl(sr * 0.72, sr * 0.72, w + 0.025, p.steel, halfL - 0.06, y + 0.06, zs, Math.PI / 2, 0, 0, 8);
      H.cyl(sr * 0.34, sr * 0.34, w + 0.055, p.dark, halfL - 0.06, y + 0.06, zs, Math.PI / 2, 0, 0, 6);

      H.cyl(sr, sr, w * 0.92, p.track, -halfL + 0.06, y + 0.06, zs, Math.PI / 2, 0, 0, 10);
      H.cyl(sr * 0.78, sr * 0.78, w + 0.030, p.steel, -halfL + 0.06, y + 0.06, zs, Math.PI / 2, 0, 0, 8);
      H.cyl(sr * 0.36, sr * 0.36, w + 0.060, p.dark, -halfL + 0.06, y + 0.06, zs, Math.PI / 2, 0, 0, 6);

      // Fender + front mudflap
      H.box(len + 0.08, 0.042, w + 0.08, p.dark, 0, topY + 0.06, zs);
      H.box(0.05, 0.16, w + 0.06, p.rubber, halfL + 0.05, y + 0.02, zs, 0, 0, -0.25);
    }
  };

  // Detailed truck/scout wheel: rubber tire + shoulder ring + steel rim + lug hub
  const truckWheelHi = (x, y, z, r, w) => {
    for (const sgn of [1, -1]) {
      const zs = z * sgn;
      H.cyl(r, r, w, p.rubber, x, y, zs, Math.PI / 2, 0, 0, 14);
      H.cyl(r * 0.86, r * 0.86, w + 0.014, p.rubber, x, y, zs, Math.PI / 2, 0, 0, 12);
      H.cyl(r * 0.56, r * 0.56, w + 0.024, p.hull, x, y, zs, Math.PI / 2, 0, 0, 10);
      H.cyl(r * 0.24, r * 0.28, w + 0.048, p.dark, x, y, zs, Math.PI / 2, 0, 0, 7);
    }
  };

  const addHeadlight = (K, x, y, z) => {
    K.cyl(0.046, 0.052, 0.07, p.dark, x, y, z, 0, 0, Math.PI / 2, 8);
    K.cyl(0.038, 0.038, 0.02, p.lens, x + 0.036, y, z, 0, 0, Math.PI / 2, 8);
    // Brush guard hoop
    K.box(0.07, 0.014, 0.12, p.steel, x + 0.01, y + 0.058, z);
  };

  const addBedroll = (K, x, y, z, len = 0.44, r = 0.075, rotY = 0) => {
    K.cyl(r, r, len, p.canvas, x, y, z, Math.PI / 2, 0, rotY, 8);
    // Straps
    K.cyl(r + 0.006, r + 0.006, 0.03, p.dark, x, y, z, Math.PI / 2, 0, rotY, 8);
  };

  const addJerryCan = (K, x, y, z, rotY = 0) => {
    K.box(0.14, 0.22, 0.08, p.dark, x, y, z, 0, rotY, 0);
    K.box(0.10, 0.03, 0.05, p.steel, x, y + 0.12, z, 0, rotY, 0);
  };

  const addTrackBlocks = (K, x, y, z, count = 2, rx = 0, ry = 0, rz = 0) => {
    for (let i = 0; i < count; i++) {
      K.box(0.11, 0.042, 0.14, p.track, x, y, z + (i - (count - 1) / 2) * 0.17, rx, ry, rz);
    }
  };

  const addCommander = (x, y, z, hatchDir = -1) => {
    Tt.cyl(0.16, 0.16, 0.032, p.dark, x + hatchDir * 0.18, y + 0.14, z, 0, 0, hatchDir * 1.15, 8);
    Tt.box(0.15, 0.17, 0.28, p.uniform, x, y + 0.08, z);
    Tt.cyl(0.055, 0.052, 0.10, p.skin, x + 0.02, y + 0.21, z, 0, 0, 0, 7);
    const helm = new THREE.SphereGeometry(0.075, 8, 5, 0, Math.PI * 2, 0, Math.PI * 0.6);
    Tt.add(helm, p.helmet, x + 0.01, y + 0.24, z);
    if (side === 'US') {
      Tt.box(0.025, 0.032, 0.11, p.rubber, x + 0.075, y + 0.245, z);
    } else {
      Tt.box(0.13, 0.026, 0.14, p.steel, x + 0.01, y + 0.29, z);
    }
  };

  // Readable 3-digit Soviet tactical number on both sides (never mirrored)
  const addBortNumber = (K, digits, xCenter, yCenter, zHalf, charH = 0.15, charW = 0.085) => {
    const t = 0.020;
    const gap = charW * 1.38;
    for (const sgn of [1, -1]) {
      const z = sgn * (zHalf + 0.012);
      for (let idx = 0; idx < digits.length; idx++) {
        const segs = DIGIT_SEGS[digits[idx]];
        if (!segs) continue;
        const cx = xCenter + (idx - 1) * gap * (sgn > 0 ? 1 : -1);
        const hw = charW / 2, hh = charH / 2;
        for (const s of segs) {
          if (s === 0) K.box(charW, t, 0.012, p.mark, cx, yCenter + hh, z);
          else if (s === 1) K.box(charW, t, 0.012, p.mark, cx, yCenter, z);
          else if (s === 2) K.box(charW, t, 0.012, p.mark, cx, yCenter - hh, z);
          else if (s === 3) K.box(t, hh, 0.012, p.mark, cx + (sgn > 0 ? -hw : hw), yCenter + hh / 2, z);
          else if (s === 4) K.box(t, hh, 0.012, p.mark, cx + (sgn > 0 ? hw : -hw), yCenter + hh / 2, z);
          else if (s === 5) K.box(t, hh, 0.012, p.mark, cx + (sgn > 0 ? -hw : hw), yCenter - hh / 2, z);
          else if (s === 6) K.box(t, hh, 0.012, p.mark, cx + (sgn > 0 ? hw : -hw), yCenter - hh / 2, z);
        }
      }
    }
  };

  const addAirRecMark = (K, style, x, y, z, size = 0.55) => {
    if (style === 'band') {
      K.box(0.11, 0.018, size, p.mark, x, y, z);
    } else {
      K.box(size * 0.7, 0.018, 0.09, p.mark, x, y, z);
      K.box(0.09, 0.018, size * 0.7, p.mark, x, y, z);
    }
  };

  const gunTube = (r, len, col, x, y, z, seg = 10) =>
    Tt.cyl(r, r, len, col, x + len / 2, y, z, 0, 0, Math.PI / 2, seg);

  // Shared high-detail M113A2 hull (for itv, m113, m106, m577)
  const m113HullHi = () => {
    tracksHi(2.55, 0.25, 0.54, 0.24, 0.30, 5);
    roadWheelsHi(5, 0.16, -0.95, 0.95, 0.20, 0.62, 0.14);
    bevBox(H, 2.15, 0.66, 1.18, p.hull, -0.18, 0.68, 0, 0.022, 4, 2, 2);
    addWedge(H, 0.72, 0.64, 1.18, 0.12, -0.30, p.hull, 1.24, 0.67, 0);
    // Side hull rub-rails & tow shackles
    H.box(2.12, 0.045, 0.04, p.dark, -0.18, 0.44, 0.60);
    H.box(2.12, 0.045, 0.04, p.dark, -0.18, 0.44, -0.60);
    // Front trim vane with struts + brush-guarded headlights + spare track blocks
    H.box(0.05, 0.18, 1.12, p.dark, 1.54, 0.62, 0, 0, 0, -0.55);
    addHeadlight(H, 1.34, 0.88, 0.44);
    addHeadlight(H, 1.34, 0.88, -0.44);
    addTrackBlocks(H, 1.38, 0.72, 0, 2, 0, 0, -0.55);
    // Driver hatch & periscope ring
    H.cyl(0.16, 0.18, 0.06, p.dark, 0.56, 1.03, -0.30, 0, 0, 0, 9);
    // Engine deck louvers & exhaust muffler
    H.box(0.55, 0.04, 0.42, p.dark, 0.52, 1.02, 0.30);
    for (let i = 0; i < 4; i++) H.box(0.04, 0.05, 0.38, p.steel, 0.34 + i * 0.12, 1.03, 0.30);
    H.cyl(0.042, 0.042, 0.66, p.steel, 0.25, 1.04, 0.54, 0, 0, Math.PI / 2, 8);
    // Rear ramp with recessed door, hinges & side stowage
    H.box(0.06, 0.54, 0.82, p.dark, -1.27, 0.66, 0);
    H.box(0.08, 0.34, 0.32, p.hull, -1.29, 0.64, -0.16);
    addBedroll(H, -0.42, 0.96, -0.64, 0.52, 0.075, Math.PI / 2);
    addJerryCan(H, -1.16, 0.82, 0.52);
    addJerryCan(H, -1.16, 0.82, -0.52);
  };

  // Shared high-detail BRDM-2 hull (for brdm, brdmat)
  const brdmHullHi = () => {
    addWedge(H, 2.35, 0.44, 1.12, 1.95, -0.12, p.hull, -0.05, 0.62, 0);
    addWedge(H, 1.85, 0.20, 1.02, 2.20, 0.05, p.dark, -0.02, 0.32, 0);
    // Sloped nose & armored windshield visors
    bevBox(H, 0.50, 0.24, 1.08, p.hull, 1.12, 0.56, 0, 0.016, 2, 1, 2, 0, 0, -0.52);
    H.box(0.24, 0.16, 0.42, p.dark, 0.72, 0.84, 0.26, 0, 0, -0.45);
    H.box(0.24, 0.16, 0.42, p.dark, 0.72, 0.84, -0.26, 0, 0, -0.45);
    H.box(0.04, 0.08, 0.32, p.optic, 0.84, 0.84, 0.26, 0, 0, -0.45);
    H.box(0.04, 0.08, 0.32, p.optic, 0.84, 0.84, -0.26, 0, 0, -0.45);
    // Headlights + trim vane + rear engine louvers + waterjet shroud
    addHeadlight(H, 1.18, 0.70, 0.42);
    addHeadlight(H, 1.18, 0.70, -0.42);
    H.box(0.55, 0.05, 0.82, p.dark, -0.78, 0.86, 0);
    for (let i = 0; i < 4; i++) H.box(0.04, 0.06, 0.76, p.steel, -0.96 + i * 0.12, 0.87, 0);
    H.box(0.18, 0.22, 0.34, p.dark, -1.24, 0.60, 0);
    // Stowage
    addBedroll(H, -0.92, 0.92, 0, 0.66, 0.07);
    addJerryCan(H, -0.62, 0.88, -0.46);
    // 4 main wheels + 2 pairs of retractable mid-hull belly wheels (BRDM-2 signature)
    for (const x of [0.76, -0.76]) truckWheelHi(x, 0.30, 0.58, 0.30, 0.22);
    for (const x of [0.16, -0.22]) {
      H.cyl(0.16, 0.16, 0.11, p.rubber, x, 0.22, 0.52, Math.PI / 2, 0, 0, 8);
      H.cyl(0.16, 0.16, 0.11, p.rubber, x, 0.22, -0.52, Math.PI / 2, 0, 0, 8);
    }
  };

  /* ==================== 10 CLOSE-UP VEHICLES ==================== */

  if (type === 't64') {
    tracksHi(2.96, 0.25, 0.58, 0.24, 0.34, 5);
    roadWheelsHi(6, 0.145, -1.14, 1.14, 0.20, 0.67, 0.14);
    returnRollersHi(4, 0.06, -0.96, 0.96, 0.44, 0.68);
    // T-64B signature 4-panel "gill" side armor skirts
    for (let i = 0; i < 4; i++) {
      H.box(0.46, 0.24, 0.048, p.dark, 0.86 - i * 0.54, 0.45, 0.82, 0.34, 0, 0);
      H.box(0.46, 0.24, 0.048, p.dark, 0.86 - i * 0.54, 0.45, -0.82, -0.34, 0, 0);
    }
    bevBox(H, 2.58, 0.30, 1.12, p.hull, -0.08, 0.48, 0, 0.020, 3, 1, 2);
    addWedge(H, 0.82, 0.28, 1.12, 0.16, -0.33, p.hull, 1.38, 0.47, 0);
    // V-splash board + headlights + spare tracks + rear engine grille
    H.box(0.08, 0.10, 1.02, p.dark, 1.56, 0.62, 0, 0, 0, -0.58);
    addHeadlight(H, 1.34, 0.64, 0.46);
    addTrackBlocks(H, 1.24, 0.63, 0, 3, 0, 0, -0.35);
    H.box(0.76, 0.06, 0.96, p.dark, -0.96, 0.65, 0);
    for (let i = 0; i < 4; i++) H.box(0.05, 0.07, 0.88, p.steel, -1.20 + i * 0.16, 0.66, 0);
    // Rear fuel drums + unditching log + brackets
    H.cyl(0.16, 0.16, 0.56, p.dark, -1.48, 0.64, 0.32, Math.PI / 2, 0, 0, 10);
    H.cyl(0.16, 0.16, 0.56, p.dark, -1.48, 0.64, -0.32, Math.PI / 2, 0, 0, 10);
    H.cyl(0.105, 0.105, 1.38, p.wood, -1.56, 0.42, 0, Math.PI / 2, 0, 0, 10);
    H.box(0.04, 0.22, 0.06, p.steel, -1.56, 0.42, 0.42);
    H.box(0.04, 0.22, 0.06, p.steel, -1.56, 0.42, -0.42);

    // Smooth cast T-64B turret dome (exact pivot tX=0.08, tY=0.63)
    tX = 0.08; tY = 0.63;
    const rings = [];
    const ringSpecs = [
      [0.00, 0.72, 0.65],
      [0.10, 0.70, 0.63],
      [0.22, 0.60, 0.54],
      [0.32, 0.42, 0.38],
      [0.37, 0.18, 0.16],
    ];
    for (const [ry, rx, rz] of ringSpecs) {
      const ring = [];
      for (let s = 0; s < 16; s++) {
        const a = (s / 16) * Math.PI * 2;
        ring.push([Math.cos(a) * rx, ry, Math.sin(a) * rz]);
      }
      rings.push(ring);
    }
    Tt.add(makeSmoothLoft(THREE, rings), p.hull, 0, 0, 0);
    // Gun mantlet, 125mm 2A46 barrel with thermal sleeve & bore evacuator
    Tt.box(0.24, 0.18, 0.28, p.dark, 0.62, 0.13, 0);
    gunTube(0.068, 2.38, p.steel, 0.54, 0.12, 0, 10);
    Tt.cyl(0.098, 0.098, 0.36, p.steel, 1.62, 0.12, 0, 0, 0, Math.PI / 2, 10);
    // Luna IR searchlight on LEFT (-z) (T-64 signature vs T-72 right)
    Tt.box(0.22, 0.19, 0.18, p.dark, 0.50, 0.28, -0.32);
    Tt.cyl(0.075, 0.075, 0.04, p.optic, 0.62, 0.28, -0.32, 0, 0, Math.PI / 2, 8);
    // Smoke dischargers (Tucha 81mm clusters)
    for (const sgn of [1, -1]) {
      for (let k = 0; k < 3; k++) {
        Tt.cyl(0.024, 0.024, 0.16, p.steel, 0.34 + k * 0.06, 0.20, sgn * (0.58 - k * 0.04), 0, sgn * 0.35, Math.PI / 2 - 0.35, 6);
      }
    }
    // Commander cupola + Soviet commander + NSVT 12.7mm remote AA MG
    Tt.cyl(0.15, 0.17, 0.11, p.dark, -0.06, 0.34, 0.22, 0, 0, 0, 10);
    addCommander(-0.06, 0.35, 0.22, -1);
    gunTube(0.026, 0.48, p.steel, 0.04, 0.46, 0.32, 6);
    // Snorkel + side stowage box + bedroll + readable bort '318' + roof air-rec band
    Tt.cyl(0.05, 0.05, 0.92, p.dark, -0.58, 0.22, 0, Math.PI / 2, 0, 0, 8);
    Tt.box(0.36, 0.16, 0.18, p.dark, -0.26, 0.16, -0.60);
    addBedroll(Tt, -0.52, 0.28, -0.20, 0.42, 0.07);
    addBortNumber(Tt, SU_BORT.t64, 0.06, 0.14, 0.64, 0.15, 0.085);
    addAirRecMark(Tt, 'band', 0.12, 0.38, 0, 0.64);

  } else if (type === 'itv') {
    m113HullHi();
    tX = 0.10; tY = 1.06;
    // M901 Improved TOW Vehicle elevating hammerhead turret
    Tt.cyl(0.32, 0.36, 0.16, p.dark, 0, 0.04, 0, 0, 0, 0, 12);
    // Twin elevating arms + hydraulic actuator
    Tt.box(0.16, 0.56, 0.08, p.dark, -0.04, 0.36, 0.10, 0, 0, 0.18);
    Tt.box(0.16, 0.56, 0.08, p.dark, -0.04, 0.36, -0.10, 0, 0, 0.18);
    Tt.cyl(0.036, 0.036, 0.46, p.steel, 0.08, 0.34, 0, 0, 0, 0.32, 8);
    // Armored hammerhead launcher housing (beveled)
    bevBox(Tt, 0.68, 0.30, 0.94, p.hull, 0.08, 0.70, 0, 0.020, 2, 1, 2);
    // Twin TOW launch tubes + flared muzzles + central day/TAS thermal sight pod
    for (const sgn of [1, -1]) {
      Tt.cyl(0.095, 0.095, 0.98, p.steel, 0.18, 0.74, sgn * 0.34, 0, 0, Math.PI / 2, 10);
      Tt.cyl(0.110, 0.100, 0.08, p.dark, 0.66, 0.74, sgn * 0.34, 0, 0, Math.PI / 2, 10);
      Tt.cyl(0.072, 0.072, 0.04, p.rubber, 0.69, 0.74, sgn * 0.34, 0, 0, Math.PI / 2, 8);
    }
    Tt.box(0.36, 0.18, 0.22, p.dark, 0.26, 0.72, 0);
    Tt.cyl(0.062, 0.062, 0.04, p.optic, 0.45, 0.74, 0, 0, 0, Math.PI / 2, 8);

  } else if (type === 'm113') {
    m113HullHi();
    // Rear troop roof hatch with twin grab handles + whip antenna
    bevBox(H, 0.68, 0.06, 0.78, p.light, -0.58, 1.04, 0, 0.012, 2, 1, 2);
    H.cyl(0.014, 0.010, 0.95, p.steel, -1.08, 1.48, 0.46, 0, 0, 0, 6);
    // Commander's cupola + 3-sided ACAV shield + M2HB .50 cal MG
    tX = 0.18; tY = 1.06;
    Tt.cyl(0.22, 0.25, 0.14, p.dark, 0, 0.04, 0, 0, 0, 0, 12);
    Tt.box(0.055, 0.25, 0.34, p.hull, 0.18, 0.18, 0);
    Tt.box(0.24, 0.23, 0.045, p.hull, 0.06, 0.17, 0.19, 0, -0.25, 0);
    Tt.box(0.24, 0.23, 0.045, p.hull, 0.06, 0.17, -0.19, 0, 0.25, 0);
    // M2HB receiver, perforated barrel shroud, barrel & ammo box
    Tt.box(0.24, 0.08, 0.07, p.dark, 0.12, 0.22, 0);
    Tt.box(0.09, 0.11, 0.07, p.dark, 0.12, 0.20, -0.09);
    gunTube(0.032, 0.68, p.steel, 0.16, 0.22, 0, 8);

  } else if (type === 'm106') {
    m113HullHi();
    // Recessed open mortar well + angled folding roof doors + external heavy baseplate on left side
    H.box(0.92, 0.06, 0.92, p.track, -0.52, 1.02, 0);
    H.box(0.92, 0.26, 0.055, p.light, -0.52, 1.14, 0.50, 0.25, 0, 0);
    H.box(0.92, 0.26, 0.055, p.light, -0.52, 1.14, -0.50, -0.25, 0, 0);
    H.cyl(0.24, 0.24, 0.055, p.steel, -0.82, 0.72, -0.62, Math.PI / 2, 0, 0, 12);
    H.cyl(0.11, 0.11, 0.08, p.dark, -0.82, 0.72, -0.63, Math.PI / 2, 0, 0, 8);
    // 107mm M30 heavy mortar on turntable (exact pivot tX=-0.52, tY=1.00)
    tX = -0.52; tY = 1.00;
    Tt.cyl(0.20, 0.22, 0.08, p.dark, 0, 0.04, 0, 0, 0, 0, 10);
    Tt.cyl(0.085, 0.096, 1.12, p.steel, 0.22, 0.48, 0, 0, 0, -0.52, 12);
    Tt.cyl(0.110, 0.110, 0.06, p.dark, 0.49, 0.94, 0, 0, 0, -0.52, 10); // muzzle collar
    // Bipod & elevation gear
    Tt.cyl(0.025, 0.025, 0.56, p.dark, 0.28, 0.26, 0.12, 0.22, 0, 0.28, 6);
    Tt.cyl(0.025, 0.025, 0.56, p.dark, 0.28, 0.26, -0.12, -0.22, 0, 0.28, 6);
    Tt.box(0.08, 0.12, 0.24, p.steel, 0.28, 0.48, 0);

  } else if (type === 'm577') {
    m113HullHi();
    // Raised beveled command-post penthouse superstructure
    bevBox(H, 1.56, 0.56, 1.18, p.hull, -0.48, 1.28, 0, 0.022, 3, 2, 2);
    // Roof hatches & ventilation dome
    H.cyl(0.18, 0.20, 0.06, p.dark, -0.22, 1.58, 0.22, 0, 0, 0, 10);
    H.box(0.46, 0.05, 0.52, p.light, -0.78, 1.58, 0);
    // Auxiliary power generator box on right glacis + louvered face
    bevBox(H, 0.36, 0.30, 0.46, p.dark, 1.06, 0.92, 0.26, 0.015, 1, 1, 1);
    H.box(0.04, 0.22, 0.36, p.steel, 1.25, 0.92, 0.26);
    // Rolled rear command tent canopy on rear bulkhead
    H.cyl(0.20, 0.20, 1.06, p.canvas, -1.36, 1.22, 0, Math.PI / 2, 0, 0, 10);
    H.box(0.22, 0.30, 0.96, p.canvas, -1.34, 1.12, 0);
    // Twin tall radio whip antennas on spring bases
    for (const [az, hLen] of [[0.44, 1.15], [-0.44, 1.05]]) {
      H.cyl(0.042, 0.052, 0.16, p.dark, -1.06, 1.62, az, 0, 0, 0, 8);
      H.cyl(0.018, 0.011, hLen, p.steel, -1.06, 1.68 + hLen * 0.5, az, 0, 0, 0, 6);
    }

  } else if (type === 'brdm') {
    brdmHullHi();
    addAirRecMark(H, 'cross', -0.45, 0.87, 0, 0.50);
    tX = 0.08; tY = 0.84;
    // Conical BPU-1 turret with top hatch, periscope, 14.5mm KPVT + coax PKT + bort '105'
    Tt.cyl(0.20, 0.33, 0.32, p.hull, 0, 0.16, 0, 0, 0, 0, 14);
    Tt.cyl(0.18, 0.18, 0.04, p.dark, -0.02, 0.33, 0, 0, 0, 0, 10);
    Tt.box(0.14, 0.10, 0.14, p.dark, 0.06, 0.34, 0);
    Tt.box(0.12, 0.12, 0.18, p.dark, 0.24, 0.20, 0); // mantlet
    gunTube(0.036, 0.84, p.steel, 0.22, 0.20, 0, 8);   // 14.5mm KPVT
    gunTube(0.016, 0.52, p.steel, 0.22, 0.19, 0.065, 6); // 7.62mm PKT coax
    addBortNumber(Tt, SU_BORT.brdm, 0, 0.14, 0.29, 0.12, 0.065);

  } else if (type === 'brdmat') {
    brdmHullHi();
    addAirRecMark(H, 'band', 0.32, 0.86, 0, 0.72);
    tX = -0.08; tY = 0.86;
    // 9P148 Konkurs 5-tube ATGM launcher pedestal
    Tt.cyl(0.24, 0.28, 0.12, p.dark, 0, 0.06, 0, 0, 0, 0, 12);
    Tt.box(0.16, 0.36, 0.18, p.steel, 0, 0.24, 0);
    Tt.box(0.24, 0.08, 0.98, p.steel, 0.04, 0.42, 0);
    // 5 Konkurs launch tubes with front/rear endcaps + guidance sight box
    for (let k = -2; k <= 2; k++) {
      const tz = k * 0.185;
      Tt.cyl(0.060, 0.060, 0.72, p.dark, 0.08, 0.50, tz, 0, 0, Math.PI / 2 - 0.12, 8);
      Tt.cyl(0.068, 0.068, 0.06, p.hull, 0.42, 0.54, tz, 0, 0, Math.PI / 2 - 0.12, 8);
    }
    Tt.box(0.22, 0.14, 0.14, p.dark, 0.16, 0.34, 0.34);
    Tt.cyl(0.042, 0.042, 0.04, p.optic, 0.28, 0.34, 0.34, 0, 0, Math.PI / 2, 8);

  } else if (type === 'gun') {
    // 2S1 Gvozdika 122mm SP Howitzer
    tracksHi(3.00, 0.24, 0.58, 0.22, 0.32, 5);
    roadWheelsHi(7, 0.15, -1.20, 1.20, 0.19, 0.66, 0.14);
    bevBox(H, 2.58, 0.42, 1.18, p.hull, -0.14, 0.52, 0, 0.020, 3, 1, 2);
    addWedge(H, 0.84, 0.38, 1.18, 0.16, -0.34, p.hull, 1.38, 0.49, 0);
    // Front engine deck louvers, headlights, spare tracks & bedroll
    H.box(0.68, 0.06, 0.92, p.dark, 0.68, 0.75, 0);
    for (let i = 0; i < 4; i++) H.box(0.04, 0.07, 0.84, p.steel, 0.44 + i * 0.15, 0.76, 0);
    addHeadlight(H, 1.54, 0.58, 0.44);
    addHeadlight(H, 1.54, 0.58, -0.44);
    addTrackBlocks(H, 1.34, 0.58, 0, 2, 0, 0, -0.45);
    addBedroll(H, 0.42, 0.78, -0.48, 0.46, 0.07, Math.PI / 2);

    // Rear-mounted faceted 2S1 turret (exact pivot tX=-0.46, tY=0.94)
    tX = -0.46; tY = 0.94;
    bevBox(Tt, 1.18, 0.44, 1.06, p.hull, -0.06, 0, 0, 0.024, 2, 1, 2);
    addWedge(Tt, 0.48, 0.42, 1.04, 0.18, -0.15, p.hull, 0.70, -0.01, 0);
    // Commander & loader hatches + roof sight
    Tt.cyl(0.16, 0.18, 0.10, p.dark, -0.22, 0.26, -0.28, 0, 0, 0, 10);
    Tt.cyl(0.15, 0.16, 0.07, p.dark, -0.22, 0.25, 0.26, 0, 0, 0, 10);
    Tt.box(0.18, 0.10, 0.16, p.dark, 0.22, 0.26, -0.24);
    // 122mm 2A31 howitzer barrel, recoil cradle, bore evacuator & double-baffle muzzle brake
    Tt.box(0.32, 0.20, 0.26, p.dark, 0.78, 0.02, 0);
    gunTube(0.075, 2.02, p.steel, 0.78, 0.02, 0, 10);
    Tt.cyl(0.105, 0.105, 0.36, p.steel, 1.88, 0.02, 0, 0, 0, Math.PI / 2, 10);
    Tt.box(0.24, 0.16, 0.22, p.dark, 2.82, 0.02, 0);
    Tt.box(0.05, 0.18, 0.24, p.steel, 2.74, 0.02, 0);
    Tt.box(0.05, 0.18, 0.24, p.steel, 2.90, 0.02, 0);
    addBortNumber(Tt, SU_BORT.gun, -0.08, 0.04, 0.54, 0.16, 0.085);
    addAirRecMark(Tt, 'band', 0.18, 0.23, 0, 0.82);

  } else if (type === 'm35') {
    // M35A2 2.5-ton 6x6 US Cargo Truck
    H.box(2.68, 0.16, 0.52, p.dark, -0.02, 0.40, 0);
    H.box(0.14, 0.16, 1.14, p.steel, 1.36, 0.42, 0);
    H.cyl(0.08, 0.08, 0.36, p.steel, 1.36, 0.46, 0, Math.PI / 2, 0, 0, 8); // front winch drum
    for (const x of [0.96, -0.58, -1.16]) {
      truckWheelHi(x, 0.28, 0.52, 0.28, 0.22);
      H.cyl(0.055, 0.055, 0.96, p.dark, x, 0.28, 0, Math.PI / 2, 0, 0, 6); // axle shaft
    }
    // Beveled hood, radiator grille bars, fenders & brush-guarded headlights
    bevBox(H, 0.82, 0.42, 0.68, p.hull, 0.90, 0.72, 0, 0.020, 2, 1, 2);
    H.box(0.06, 0.34, 0.58, p.dark, 1.32, 0.72, 0);
    for (let i = -2; i <= 2; i++) H.box(0.07, 0.28, 0.024, p.steel, 1.34, 0.72, i * 0.10);
    H.box(0.62, 0.08, 0.26, p.light, 0.96, 0.62, 0.46);
    H.box(0.62, 0.08, 0.26, p.light, 0.96, 0.62, -0.46);
    addHeadlight(H, 1.24, 0.68, 0.44);
    addHeadlight(H, 1.24, 0.68, -0.44);
    // Cab, windshield + frame, side mirrors, vertical exhaust stack
    bevBox(H, 0.60, 0.40, 1.06, p.hull, 0.24, 0.72, 0, 0.018, 2, 1, 2);
    bevBox(H, 0.56, 0.36, 1.04, p.hull, 0.22, 1.10, 0, 0.018, 2, 1, 2);
    H.box(0.05, 0.24, 0.92, p.glass, 0.51, 1.08, 0, 0, 0, -0.10);
    H.box(0.06, 0.25, 0.03, p.dark, 0.52, 1.08, 0, 0, 0, -0.10); // center mullion
    H.cyl(0.032, 0.032, 0.85, p.steel, -0.06, 1.08, 0.56, 0, 0, 0, 8);
    // Cargo bed + ribbed arched canvas cover + tailgate + fuel tank / jerry can
    bevBox(H, 1.56, 0.34, 1.16, p.hull, -0.88, 0.72, 0, 0.016, 3, 1, 2);
    H.box(1.52, 0.58, 1.12, p.canvas, -0.88, 1.18, 0);
    H.cyl(0.56, 0.56, 1.52, p.canvas, -0.88, 1.46, 0, 0, 0, Math.PI / 2, 12);
    for (let i = 0; i < 4; i++) {
      H.cyl(0.575, 0.575, 0.04, p.dark, -1.48 + i * 0.40, 1.46, 0, 0, 0, Math.PI / 2, 12);
    }
    H.box(0.06, 0.52, 0.86, p.dark, -1.65, 1.18, 0);
    addJerryCan(H, -0.06, 0.62, -0.58);

  } else if (type === 'ural') {
    // Ural-375D / 4320 6x6 Soviet Cargo Truck
    H.box(2.86, 0.18, 0.54, p.dark, -0.02, 0.42, 0);
    H.box(0.14, 0.18, 1.18, p.steel, 1.46, 0.44, 0);
    for (const x of [1.02, -0.62, -1.24]) {
      truckWheelHi(x, 0.30, 0.54, 0.30, 0.24);
      H.cyl(0.06, 0.06, 1.00, p.dark, x, 0.30, 0, Math.PI / 2, 0, 0, 6);
    }
    // Tapered Soviet Ural hood + vertical grille bars + rounded fenders + headlights
    addWedge(H, 0.92, 0.44, 0.70, 0.80, -0.06, p.hull, 0.96, 0.76, 0);
    H.box(0.06, 0.36, 0.62, p.dark, 1.42, 0.74, 0);
    for (let i = -2; i <= 2; i++) H.box(0.07, 0.30, 0.026, p.steel, 1.44, 0.74, i * 0.11);
    H.box(0.66, 0.09, 0.28, p.light, 1.02, 0.66, 0.48);
    H.box(0.66, 0.09, 0.28, p.light, 1.02, 0.66, -0.48);
    addHeadlight(H, 1.34, 0.72, 0.46);
    addHeadlight(H, 1.34, 0.72, -0.46);
    // Beveled cab + split windshield + spare wheel behind cab
    bevBox(H, 0.62, 0.42, 1.12, p.hull, 0.24, 0.76, 0, 0.020, 2, 1, 2);
    bevBox(H, 0.58, 0.38, 1.08, p.hull, 0.22, 1.14, 0, 0.020, 2, 1, 2);
    H.box(0.05, 0.24, 0.42, p.glass, 0.52, 1.12, 0.25, 0, 0, -0.14);
    H.box(0.05, 0.24, 0.42, p.glass, 0.52, 1.12, -0.25, 0, 0, -0.14);
    H.cyl(0.27, 0.27, 0.18, p.rubber, -0.16, 0.82, 0.32, 0, 0, Math.PI / 2, 10);
    H.cyl(0.14, 0.14, 0.20, p.hull, -0.16, 0.82, 0.32, 0, 0, Math.PI / 2, 8);
    // Wooden/steel cargo bed + high arched ribbed canvas cover + tailgate + jerry can
    bevBox(H, 1.56, 0.36, 1.20, p.hull, -1.04, 0.76, 0, 0.016, 3, 1, 2);
    H.box(1.52, 0.62, 1.16, p.canvas, -1.04, 1.24, 0);
    H.cyl(0.58, 0.58, 1.52, p.canvas, -1.04, 1.54, 0, 0, 0, Math.PI / 2, 12);
    for (let i = 0; i < 4; i++) {
      H.cyl(0.595, 0.595, 0.04, p.dark, -1.64 + i * 0.40, 1.54, 0, 0, 0, Math.PI / 2, 12);
    }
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
