/* ============================================================
   Neon Air Job 1: Helicopters, Attack Jets & Air Defence
   (Autumn Forge, Hof Gap 1985)

   Contract:
     export function buildAirGeo(THREE, Kit, type, side, PAL)
       -> { hull, turret|null, tX, tY, rotor|null, rX, rY, tail|null, lX, lY, lZ }
       Each non-null part is one BufferGeometry with position, normal, color.

     export function buildRotorDisc(THREE, radius)
       -> THREE.Mesh (horizontal translucent spinning-rotor blur disc, y = 0)

   Coordinate system:
     +x = forward, +y = up, +z = right, -z = left.
     Aircraft belly/skids sit at y = 0 (drawn at 70% of vehicle scale).
     AA vehicles tracks sit at y = 0 (full vehicle scale, matching vehicles.js).
     rotor spins about its own Y axis at (rX, rY, 0).
     tail  spins about its own Z axis at (lX, lY, lZ).
     turret turns about its own Y axis at (tX, tY, 0).
     Budget: <= 3,000 triangles total per unit.
   ============================================================ */

const AIR_PAL = {
  US: {
    olive: 0x3b442c,      // AH-1S dark CARC olive drab
    oliveDark: 0x2b3220,
    euroGreen1: 0x36472c, // A-10A European One dark green (FS 34092)
    euroGreen2: 0x4b5c37, // A-10A European One medium green (FS 34102)
    euroGrey: 0x393d3b,   // A-10A European One charcoal grey (FS 36081)
    canopy: 0x2f4854,
    canopyHi: 0x4d6f80,
    steel: 0x2c2f2c,
    darkSteel: 0x1d1f1d,
    blade: 0x1e201e,
    tipYellow: 0xc9b044,
    ordWhite: 0xd8d7ce,   // Maverick / missile body
    ordOlive: 0x454e32,   // Rocket pod / TOW tube
    rubber: 0x1a1c18,
    radar: 0x5c6252,
    mark: 0xebe8dc,
  },
  SU: {
    green: 0x475732,      // Soviet air camo green
    brown: 0x624e35,      // Soviet air camo earth brown
    bellyBlue: 0x8aa8b8,  // Pale blue-grey underside
    darkGreen: 0x344026,
    canopy: 0x2b434e,
    canopyHi: 0x4a6b7a,
    steel: 0x2d302c,
    darkSteel: 0x1e201e,
    blade: 0x232622,
    tipYellow: 0xc9b044,
    ordGrey: 0x50554e,
    ordOlive: 0x444c34,
    rubber: 0x191b16,
    radar: 0x5a6342,
    starRed: 0xb82925,
    mark: 0xf0eee6,
  },
};

const CARC_COLS = [0x3d4e31, 0x5d452f, 0x20221e];
const MERDC_COLS = [0x3b4d30, 0x5c4f38, 0x8a7c58, 0x21231f];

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
  const a = Math.sin(x * 2.0 + z * 1.5 + y * 1.2 + seed) * 0.55;
  const b = Math.cos(x * 1.3 - z * 2.2 + y * 1.7 - seed * 0.7) * 0.45;
  const c = Math.sin((x - z) * 2.9 + y * 0.8 + seed * 1.3) * 0.22;
  return a + b + c;
}

// Tapered 8-vertex wedge/frustum along X (matches vehicles.js)
function makeWedge(THREE, l, h, w, topLen, topShiftX = 0) {
  const hl = l / 2, hh = h / 2, hw = w / 2;
  const x0b = -hl, x1b = hl;
  const x0t = topShiftX - topLen / 2, x1t = topShiftX + topLen / 2;
  const v = [
    [x0b, -hh, -hw], [x1b, -hh, -hw], [x1b, -hh, hw], [x0b, -hh, hw],
    [x0t,  hh, -hw], [x1t,  hh, -hw], [x1t,  hh, hw], [x0t,  hh, hw],
  ];
  const quads = [
    [0, 1, 2, 3], [7, 6, 5, 4], [1, 5, 6, 2],
    [0, 3, 7, 4], [3, 2, 6, 7], [0, 4, 5, 1],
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

// Tapered fuselage/wing section: lofted 8-sided or 4-sided cross-sections along X
// stations: Array of { x, y, w, h, topFlat?, botFlat? }
function makeLoftX(THREE, stations, segs = 8) {
  const nS = stations.length;
  const rings = [];
  for (let i = 0; i < nS; i++) {
    const st = stations[i];
    const ring = [];
    for (let s = 0; s < segs; s++) {
      const ang = (s / segs) * Math.PI * 2;
      const cz = Math.cos(ang);
      const sy = Math.sin(ang);
      const z = cz * (st.w * 0.5);
      const y = st.y + sy * (st.h * 0.5);
      ring.push([st.x, y, z]);
    }
    rings.push(ring);
  }
  const verts = [];
  const idx = [];
  for (let i = 0; i < nS; i++) {
    for (let s = 0; s < segs; s++) {
      verts.push(...rings[i][s]);
    }
  }
  // Connect rings; check normal direction: +X increases with i or decreases with i
  const forward = stations[nS - 1].x > stations[0].x;
  for (let i = 0; i < nS - 1; i++) {
    for (let s = 0; s < segs; s++) {
      const sn = (s + 1) % segs;
      const a = i * segs + s;
      const b = i * segs + sn;
      const c = (i + 1) * segs + sn;
      const d = (i + 1) * segs + s;
      if (forward) {
        idx.push(a, c, b, a, d, c);
      } else {
        idx.push(a, b, c, a, c, d);
      }
    }
  }
  // End caps
  const c0 = verts.length / 3;
  verts.push(stations[0].x, stations[0].y, 0);
  const c1 = verts.length / 3;
  verts.push(stations[nS - 1].x, stations[nS - 1].y, 0);
  for (let s = 0; s < segs; s++) {
    const sn = (s + 1) % segs;
    if (forward) {
      idx.push(c0, s, sn);
      idx.push(c1, (nS - 1) * segs + sn, (nS - 1) * segs + s);
    } else {
      idx.push(c0, sn, s);
      idx.push(c1, (nS - 1) * segs + s, (nS - 1) * segs + sn);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(verts), 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

// Swept/tapered wing panel from z0 to z1 (with optional dihedral/anhedral and sweep)
function makeWingPanel(THREE, rootX, rootY, rootZ, rootChord, rootThick, tipX, tipY, tipZ, tipChord, tipThick) {
  const sgn = tipZ >= rootZ ? 1 : -1;
  const rLead = rootX + rootChord * 0.5, rTrail = rootX - rootChord * 0.5;
  const tLead = tipX + tipChord * 0.5, tTrail = tipX - tipChord * 0.5;
  const rh = rootThick * 0.5, th = tipThick * 0.5;
  const v = [
    [rLead,  rootY + rh, rootZ], // 0 root top lead
    [rTrail, rootY + rh * 0.55, rootZ], // 1 root top trail
    [rTrail, rootY - rh * 0.55, rootZ], // 2 root bot trail
    [rLead,  rootY - rh, rootZ], // 3 root bot lead
    [tLead,  tipY + th, tipZ],   // 4 tip top lead
    [tTrail, tipY + th * 0.55, tipZ],   // 5 tip top trail
    [tTrail, tipY - th * 0.55, tipZ],   // 6 tip bot trail
    [tLead,  tipY - th, tipZ],   // 7 tip bot lead
  ];
  const quads = sgn > 0
    ? [[0, 1, 5, 4], [3, 7, 6, 2], [0, 4, 7, 3], [1, 2, 6, 5], [4, 5, 6, 7], [0, 3, 2, 1]]
    : [[0, 4, 5, 1], [3, 2, 6, 7], [0, 3, 7, 4], [1, 5, 6, 2], [4, 7, 6, 5], [0, 1, 2, 3]];
  const pos = [];
  for (const [a, b, c, d] of quads) {
    pos.push(...v[a], ...v[b], ...v[c], ...v[a], ...v[c], ...v[d]);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  geo.computeVertexNormals();
  return geo;
}

// Swept vertical tail fin in XY plane (centered at z=0, thickness t)
function makeFin(THREE, baseLead, baseTrail, baseY, tipLead, tipTrail, tipY, thick) {
  const hz = thick * 0.5;
  const v = [
    [baseLead,  baseY,  hz], // 0
    [baseTrail, baseY,  hz], // 1
    [tipTrail,  tipY,   hz * 0.65], // 2
    [tipLead,   tipY,   hz * 0.65], // 3
    [baseLead,  baseY, -hz], // 4
    [baseTrail, baseY, -hz], // 5
    [tipTrail,  tipY,  -hz * 0.65], // 6
    [tipLead,   tipY,  -hz * 0.65], // 7
  ];
  const quads = [
    [0, 1, 2, 3], // +Z side
    [5, 4, 7, 6], // -Z side
    [0, 3, 7, 4], // leading edge
    [1, 5, 6, 2], // trailing edge
    [3, 2, 6, 7], // top edge
    [0, 4, 5, 1], // base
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

// 5-point star plaque on both sides of a tail/boom (symmetric, reads identically from both sides)
function addSideStar(K, x, y, zHalf, r, col) {
  for (const sgn of [1, -1]) {
    const z = sgn * (zHalf + 0.008);
    // filled five-pointed star with a thin white edge
    for (const [q, c, dz] of [[1.28, 0xe8e6dc, 0], [1, col, 0.006]]) {
      const P = [0, 0, 0], ix = [];
      for (let k = 0; k < 10; k++) { const a = Math.PI / 2 + k * Math.PI / 5, rr = r * q * (k % 2 ? 0.40 : 1); P.push(Math.cos(a) * rr, Math.sin(a) * rr, 0); ix.push(0, k + 1, (k + 1) % 10 + 1); }
      const g = new K.THREE.BufferGeometry(); g.setAttribute('position', new K.THREE.BufferAttribute(new Float32Array(P), 3)); g.setIndex(ix); g.computeVertexNormals();
      K.add(g, c, x, y, z + sgn * dz, 0, sgn > 0 ? 0 : Math.PI, 0);
    }
  }
}

// Readable 3-digit Soviet tactical number on both sides (never mirrored)
function addBortNumber(K, digits, xCenter, yCenter, zHalf, col, charH = 0.15, charW = 0.085) {
  const t = 0.020;
  const gap = charW * 1.38;
  for (const sgn of [1, -1]) {
    const z = sgn * (zHalf + 0.012);
    for (let idx = 0; idx < digits.length; idx++) {
      const segs = DIGIT_SEGS[digits[idx]];
      if (!segs) continue;
      // Read left-to-right when viewed from outside each side (+Z looks -Z, so +x is right; -Z looks +Z, so -x is right)
      const cx = xCenter + (idx - 1) * gap * (sgn > 0 ? 1 : -1);
      const hw = charW / 2, hh = charH / 2;
      for (const s of segs) {
        if (s === 0) K.box(charW, t, 0.012, col, cx, yCenter + hh, z);
        else if (s === 1) K.box(charW, t, 0.012, col, cx, yCenter, z);
        else if (s === 2) K.box(charW, t, 0.012, col, cx, yCenter - hh, z);
        else if (s === 3) K.box(t, hh, 0.012, col, cx + (sgn > 0 ? -hw : hw), yCenter + hh / 2, z);
        else if (s === 4) K.box(t, hh, 0.012, col, cx + (sgn > 0 ? hw : -hw), yCenter + hh / 2, z);
        else if (s === 5) K.box(t, hh, 0.012, col, cx + (sgn > 0 ? -hw : hw), yCenter - hh / 2, z);
        else if (s === 6) K.box(t, hh, 0.012, col, cx + (sgn > 0 ? hw : -hw), yCenter - hh / 2, z);
      }
    }
  }
}

// Post-process vertex colors for aircraft camo & baked AO
function applyAirPaintAndAO(THREE, geo, opts) {
  if (!geo) return;
  const pos = geo.attributes.position;
  const norm = geo.attributes.normal;
  const col = geo.attributes.color;
  if (!pos || !col) return;

  const { mode, baseHex, lightHex, isTurret, seed } = opts;
  const baseC = baseHex != null ? new THREE.Color(baseHex) : null;
  const lightC = lightHex != null ? new THREE.Color(lightHex) : null;
  const eps = 0.003;      // exact paint only: the dark glass is close to the dark green
  const tmp = new THREE.Color();

  const euroCols = [
    new THREE.Color(AIR_PAL.US.euroGreen1),
    new THREE.Color(AIR_PAL.US.euroGreen2),
    new THREE.Color(AIR_PAL.US.euroGrey),
  ];
  const suAirCols = [
    new THREE.Color(AIR_PAL.SU.green),
    new THREE.Color(AIR_PAL.SU.brown),
    new THREE.Color(AIR_PAL.SU.bellyBlue),
  ];
  const carcCols = CARC_COLS.map((h) => new THREE.Color(h));
  const merdcCols = MERDC_COLS.map((h) => new THREE.Color(h));

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const nx = norm ? norm.getX(i) : 0;
    const ny = norm ? norm.getY(i) : 1;

    let r = col.getX(i), g = col.getY(i), b = col.getZ(i);
    const isBase = baseC && Math.abs(r - baseC.r) < eps && Math.abs(g - baseC.g) < eps && Math.abs(b - baseC.b) < eps;
    const isLight = lightC && Math.abs(r - lightC.r) < eps && Math.abs(g - lightC.g) < eps && Math.abs(b - lightC.b) < eps;

    if (isBase || isLight) {
      if (mode === 'euro1') {
        const f = camoField(x * 0.85, y * 1.1, z * 0.85, seed);
        if (f > 0.25) tmp.copy(euroCols[1]);
        else if (f < -0.22) tmp.copy(euroCols[2]);
        else tmp.copy(euroCols[0]);
        r = tmp.r; g = tmp.g; b = tmp.b;
      } else if (mode === 'su_air') {
        // Pale blue-grey belly on downward-facing or low surfaces, two-tone green/brown on top
        if (ny < -0.25 || y < (opts.bellyY ?? 0.24)) {
          tmp.copy(suAirCols[2]);
        } else {
          const f = camoField(x * 0.9, y * 1.1, z * 0.9, seed);
          tmp.copy(f > 0.10 ? suAirCols[1] : suAirCols[0]);
        }
        r = tmp.r; g = tmp.g; b = tmp.b;
      } else if (mode === 'us_olive') {
        const v = 0.94 + 0.07 * Math.sin(x * 2.1 + z * 2.3 + seed);
        r = Math.min(1, r * v); g = Math.min(1, g * v); b = Math.min(1, b * v);
      } else if (mode === 'carc' || mode === 'merdc') {
        const pal = mode === 'carc' ? carcCols : merdcCols;
        const f = camoField(x, y + (isTurret ? 0.8 : 0), z, seed);
        if (mode === 'carc') {
          if (f > 0.30) tmp.copy(pal[1]);
          else if (f < -0.44) tmp.copy(pal[2]);
          else tmp.copy(pal[0]);
        } else {
          if (f > 0.38) tmp.copy(pal[1]);
          else if (f > 0.14 && Math.sin(x * 4.2 + z * 2.6 + seed) > 0.45) tmp.copy(pal[2]);
          else if (f < -0.52) tmp.copy(pal[3]);
          else tmp.copy(pal[0]);
        }
        const lift = isLight ? 1.07 : 1.0;
        r = Math.min(1, tmp.r * lift); g = Math.min(1, tmp.g * lift); b = Math.min(1, tmp.b * lift);
      } else if (mode === '4bo') {
        const v = 0.96 + 0.06 * Math.sin(x * 2.4 + z * 1.9 + seed);
        r = Math.min(1, r * v); g = Math.min(1, g * v); b = Math.min(1, b * v);
      }
    }

    // Baked AO
    let ao = 1.0;
    if (ny < 0) ao *= 0.68 + 0.32 * (1 + ny);
    else if (ny > 0.65) ao *= 1.05;
    else ao *= 0.94 + 0.04 * Math.abs(nx);

    if (opts.groundAO && !isTurret && y < 0.44) {
      ao *= 0.68 + 0.32 * Math.max(0, y / 0.44);
    }
    ao = Math.max(0.48, Math.min(1.08, ao));
    col.setXYZ(i, Math.min(1, r * ao), Math.min(1, g * ao), Math.min(1, b * ao));
  }
  col.needsUpdate = true;
}

// Reusable ground-vehicle track helper (matches vehicles.js)
function addTracks(H, p, len, y, z, h = 0.24, w = 0.30, sagSegs = 4) {
  const halfL = len / 2;
  const botY = y - h * 0.42;
  const topY = y + h * 0.44;
  for (const sgn of [1, -1]) {
    const zs = z * sgn;
    H.box(len - 0.16, 0.055, w, p.track, 0, botY, zs);
    H.box(len - 0.24, h * 0.62, w * 0.52, p.track, 0, y, zs - sgn * 0.06);
    const span = (len - 0.34) / sagSegs;
    for (let i = 0; i < sagSegs; i++) {
      const cx = -halfL + 0.17 + (i + 0.5) * span;
      H.box(span * 0.54, 0.04, w, p.track, cx - span * 0.24, topY - 0.015, zs, 0, 0, -0.08);
      H.box(span * 0.54, 0.04, w, p.track, cx + span * 0.24, topY - 0.015, zs, 0, 0, 0.08);
    }
    const sr = h * 0.58;
    H.cyl(sr, sr, w * 0.92, p.track, halfL - 0.06, y + 0.06, zs, Math.PI / 2, 0, 0, 8);
    H.cyl(sr * 0.72, sr * 0.72, w + 0.02, p.steel, halfL - 0.06, y + 0.06, zs, Math.PI / 2, 0, 0, 6);
    H.cyl(sr, sr, w * 0.92, p.track, -halfL + 0.06, y + 0.06, zs, Math.PI / 2, 0, 0, 8);
    H.cyl(sr * 0.78, sr * 0.78, w + 0.03, p.steel, -halfL + 0.06, y + 0.06, zs, Math.PI / 2, 0, 0, 6);
    H.box(len + 0.06, 0.04, w + 0.08, p.dark, 0, topY + 0.06, zs);
    H.box(0.05, 0.15, w + 0.06, p.rubber, halfL + 0.05, y + 0.02, zs, 0, 0, -0.25);
  }
}

function addRoadWheels(H, p, n, r, x0, x1, y, z, w = 0.14) {
  for (let i = 0; i < n; i++) {
    const x = n === 1 ? x0 : x0 + (x1 - x0) * i / (n - 1);
    H.cyl(r, r, w, p.rubber, x, y, z, Math.PI / 2, 0, 0, 8);
    H.cyl(r, r, w, p.rubber, x, y, -z, Math.PI / 2, 0, 0, 8);
    H.cyl(r * 0.62, r * 0.62, w + 0.02, p.hull, x, y, z, Math.PI / 2, 0, 0, 6);
    H.cyl(r * 0.62, r * 0.62, w + 0.02, p.hull, x, y, -z, Math.PI / 2, 0, 0, 6);
  }
}

/* ==================== MAIN EXPORT ==================== */

export function buildAirGeo(THREE, Kit, type, side, PAL) {
  const isSU = side === 'SU' || type === 'mi24' || type === 'su25' || type === 'zsu23';
  const sideKey = isSU ? 'SU' : 'US';
  const ap = AIR_PAL[sideKey];
  const vBase = (PAL && PAL[sideKey]) || {
    hull: isSU ? 0x5e6a39 : 0x5a613f,
    dark: isSU ? 0x46502a : 0x3d422b,
    track: 0x24261d,
    steel: 0x30322a,
    light: isSU ? 0x707c48 : 0x6d7250,
    wheel: 0x2c2e24,
  };
  const vp = { ...vBase, rubber: ap.rubber, radar: ap.radar, mark: ap.mark };

  const H = new Kit();
  H.THREE = THREE;
  const Tt = new Kit();
  const R = new Kit();
  const L = new Kit();

  let tX = 0, tY = 0;
  let rX = 0, rY = 0;
  let lX = 0, lY = 0, lZ = 0;
  let paintOpts = { mode: 'us_olive', baseHex: ap.olive, seed: 1.1 };

  /* -------------------- 1. AH-1S COBRA -------------------- */
  if (type === 'ah1') {
    paintOpts = { mode: 'us_olive', baseHex: ap.olive, seed: 1.3 };
    // Skids sitting at y = 0 (tubular skids + cross struts)
    for (const sgn of [1, -1]) {
      const sz = sgn * 0.34;
      H.cyl(0.024, 0.024, 1.48, ap.darkSteel, 0.14, 0.024, sz, 0, 0, Math.PI / 2, 6);
      H.cyl(0.022, 0.022, 0.22, ap.darkSteel, 0.94, 0.08, sz, 0, 0, Math.PI / 2 - 0.55, 6); // upturned front toe
      // Front & rear angled struts up into belly
      H.cyl(0.018, 0.018, 0.40, ap.darkSteel, 0.52, 0.19, sgn * 0.24, -sgn * 0.58, 0, 0, 6);
      H.cyl(0.018, 0.018, 0.40, ap.darkSteel, -0.34, 0.19, sgn * 0.24, -sgn * 0.58, 0, 0, 6);
    }

    // Narrow Cobra fuselage lofted along X (70% scale: ~3.75 u overall length)
    const fuse = makeLoftX(THREE, [
      { x: -2.05, y: 0.54, w: 0.10, h: 0.14 }, // tail boom end
      { x: -1.15, y: 0.52, w: 0.18, h: 0.22 }, // mid boom
      { x: -0.45, y: 0.50, w: 0.34, h: 0.36 }, // boom root / engine
      { x:  0.15, y: 0.52, w: 0.36, h: 0.44 }, // center fuselage
      { x:  0.85, y: 0.46, w: 0.34, h: 0.38 }, // cockpit lower
      { x:  1.45, y: 0.42, w: 0.24, h: 0.24 }, // nose TOW sight fairing
      { x:  1.66, y: 0.42, w: 0.12, h: 0.12 }, // TSU nose tip
    ], 8);
    H.add(fuse, ap.olive, 0, 0, 0);

    // Armored flat-plate canopy (AH-1S Mod signature faceted glass)
    H.add(makeWedge(THREE, 1.02, 0.26, 0.28, 0.52, -0.10), ap.canopy, 0.72, 0.72, 0);
    // Canopy frame ribs
    H.box(0.03, 0.27, 0.29, ap.oliveDark, 0.66, 0.72, 0, 0, 0, -0.15);
    H.box(0.03, 0.24, 0.29, ap.oliveDark, 0.96, 0.71, 0, 0, 0, -0.52);
    // Engine cowling / transmission fairing + upward IR-suppressed exhaust
    H.box(0.82, 0.24, 0.28, ap.olive, -0.16, 0.78, 0);
    H.cyl(0.09, 0.11, 0.28, ap.darkSteel, -0.62, 0.76, 0, 0, 0, Math.PI / 2 + 0.32, 8);
    // TSU nose optical sight window
    H.box(0.06, 0.10, 0.14, ap.canopyHi, 1.64, 0.43, 0);

    // Swept vertical tail fin + horizontal elevator
    H.add(makeFin(THREE, -1.78, -2.08, 0.54, -2.14, -2.36, 1.12, 0.08), ap.olive, 0, 0, 0);
    H.box(0.18, 0.035, 0.58, ap.oliveDark, -1.52, 0.54, 0);
    // Tail skid
    H.cyl(0.012, 0.012, 0.20, ap.darkSteel, -1.96, 0.42, 0, 0, 0, 0.45, 5);

    // Stub wings + 2x M261/M158 rocket pods (inner) + 2x 4-round TOW racks (outer)
    for (const sgn of [1, -1]) {
      H.add(makeWingPanel(THREE, 0.18, 0.46, sgn * 0.16, 0.44, 0.07, 0.10, 0.42, sgn * 0.66, 0.28, 0.045), ap.olive, 0, 0, 0);
      // Inner rocket pod
      H.cyl(0.065, 0.065, 0.42, ap.ordOlive, 0.16, 0.33, sgn * 0.36, 0, 0, Math.PI / 2, 8);
      H.cyl(0.060, 0.060, 0.04, ap.darkSteel, 0.38, 0.33, sgn * 0.36, 0, 0, Math.PI / 2, 8);
      // Outer 4-round TOW rack (2x2 tubes)
      H.box(0.08, 0.08, 0.16, ap.oliveDark, 0.12, 0.37, sgn * 0.58);
      for (const dy of [-0.042, 0.042]) {
        for (const dz of [-0.042, 0.042]) {
          H.cyl(0.026, 0.026, 0.44, ap.ordOlive, 0.14, 0.28 + dy, sgn * 0.58 + dz, 0, 0, Math.PI / 2, 6);
        }
      }
    }

    // Nose M197 20 mm 3-barrel chin turret
    tX = 1.38; tY = 0.26;
    Tt.cyl(0.11, 0.12, 0.12, ap.oliveDark, 0, 0, 0, 0, 0, 0, 8);
    Tt.box(0.20, 0.10, 0.14, ap.darkSteel, 0.06, -0.02, 0);
    // 3 barrels in triangular cluster
    for (const [by, bz] of [[0.022, 0], [-0.014, 0.020], [-0.014, -0.020]]) {
      Tt.cyl(0.011, 0.011, 0.46, ap.steel, 0.30, -0.02 + by, bz, 0, 0, Math.PI / 2, 5);
    }

    // Main 2-blade teetering rotor (spins about Y at rX, rY)
    rX = 0.06; rY = 1.08;
    R.cyl(0.045, 0.055, 0.22, ap.darkSteel, 0, -0.09, 0, 0, 0, 0, 8);
    R.box(0.16, 0.05, 0.09, ap.steel, 0, 0, 0);
    for (const sgn of [1, -1]) {
      R.box(1.86, 0.018, 0.105, ap.blade, sgn * 0.94, 0.01, 0);
      R.box(0.12, 0.020, 0.106, ap.tipYellow, sgn * 1.80, 0.01, 0);
    }

    // 2-blade tail rotor (spins about Z at lX, lY, lZ)
    // UNSURE: AH-1S production moved tail rotor to right (+Z) side; early AH-1G/Q had it on left (-Z).
    lX = -2.18; lY = 0.98; lZ = 0.08;
    L.cyl(0.032, 0.032, 0.06, ap.darkSteel, 0, 0, 0, Math.PI / 2, 0, 0, 6);
    for (const sgn of [1, -1]) {
      L.box(0.042, 0.34, 0.012, ap.blade, 0, sgn * 0.17, 0.02);
      L.box(0.044, 0.05, 0.014, ap.tipYellow, 0, sgn * 0.32, 0.02);
    }

  /* -------------------- 2. Mi-24V HIND-E -------------------- */
  } else if (type === 'mi24') {
    paintOpts = { mode: 'su_air', baseHex: ap.green, bellyY: 0.24, seed: 2.7 };
    // Heavy gunship fuselage, wheels up (belly sits at y = 0), 70% scale (~4.6 u long)
    const fuse = makeLoftX(THREE, [
      { x: -2.42, y: 0.62, w: 0.14, h: 0.18 }, // tail end
      { x: -1.45, y: 0.56, w: 0.26, h: 0.30 }, // mid tail boom
      { x: -0.62, y: 0.50, w: 0.52, h: 0.58 }, // cabin rear
      { x:  0.18, y: 0.42, w: 0.62, h: 0.84 }, // main troop cabin (belly y = 0.0)
      { x:  0.96, y: 0.38, w: 0.52, h: 0.72 }, // pilot cockpit
      { x:  1.62, y: 0.32, w: 0.40, h: 0.50 }, // gunner nose
      { x:  1.92, y: 0.28, w: 0.20, h: 0.28 }, // nose tip
    ], 10);
    H.add(fuse, ap.green, 0, 0, 0);

    // Double-bubble stepped tandem canopies (iconic Mi-24D/V silhouette)
    const pilotDome = new THREE.SphereGeometry(0.24, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.55);
    pilotDome.scale(1.65, 0.85, 0.82);
    H.add(pilotDome, ap.canopy, 0.92, 0.72, 0);
    const gunnerDome = new THREE.SphereGeometry(0.21, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.55);
    gunnerDome.scale(1.55, 0.78, 0.78);
    H.add(gunnerDome, ap.canopy, 1.48, 0.56, 0);

    // Twin TV3-117 engine intakes & upper doghouse fairing
    H.box(1.18, 0.32, 0.48, ap.green, -0.04, 0.86, 0);
    for (const sgn of [1, -1]) {
      H.cyl(0.11, 0.11, 0.22, ap.darkSteel, 0.60, 0.88, sgn * 0.16, 0, 0, Math.PI / 2, 8);
      H.cyl(0.085, 0.095, 0.26, ap.steel, -0.52, 0.80, sgn * 0.26, 0, sgn * 0.35, Math.PI / 2, 7); // side exhaust
    }

    // Swept vertical tail fin + horizontal stabilizer + red stars
    H.add(makeFin(THREE, -2.06, -2.44, 0.62, -2.52, -2.80, 1.34, 0.10), ap.green, 0, 0, 0);
    H.box(0.22, 0.04, 0.76, ap.green, -1.88, 0.60, 0);
    addSideStar(H, -2.44, 0.98, 0.055, 0.11, ap.starRed);

    // Drooped anhedral stub wings (~2.0 u span) + UB-32 rocket pods + 9M114 Shturm wingtip pairs
    for (const sgn of [1, -1]) {
      H.add(makeWingPanel(THREE, 0.20, 0.62, sgn * 0.28, 0.56, 0.09, 0.06, 0.44, sgn * 1.02, 0.34, 0.055), ap.green, 0, 0, 0);
      // Inner & mid UB-32 rocket pods
      for (const [pyX, pyY, pyZ] of [[0.18, 0.41, 0.52], [0.14, 0.36, 0.78]]) {
        H.box(0.16, 0.10, 0.04, ap.darkGreen, pyX, pyY + 0.09, sgn * pyZ);
        H.cyl(0.072, 0.072, 0.46, ap.ordGrey, pyX + 0.02, pyY, sgn * pyZ, 0, 0, Math.PI / 2, 8);
        H.cyl(0.066, 0.066, 0.04, ap.darkSteel, pyX + 0.26, pyY, sgn * pyZ, 0, 0, Math.PI / 2, 8);
      }
      // Wingtip twin 9M114 Shturm ATGM launch tubes
      H.box(0.10, 0.05, 0.14, ap.darkGreen, 0.06, 0.42, sgn * 1.04);
      H.cyl(0.030, 0.030, 0.52, ap.ordOlive, 0.10, 0.47, sgn * 1.05, 0, 0, Math.PI / 2, 6);
      H.cyl(0.030, 0.030, 0.52, ap.ordOlive, 0.10, 0.38, sgn * 1.05, 0, 0, Math.PI / 2, 6);
    }

    // Chin YakB-12.7 4-barrel rotary gun turret
    tX = 1.78; tY = 0.14;
    Tt.cyl(0.11, 0.13, 0.12, ap.darkGreen, 0, 0.02, 0, 0, 0, 0, 8);
    Tt.cyl(0.034, 0.038, 0.44, ap.steel, 0.24, 0.0, 0, 0, 0, Math.PI / 2, 6);

    // 5-blade main rotor
    rX = 0.08; rY = 1.24;
    R.cyl(0.06, 0.07, 0.24, ap.darkSteel, 0, -0.10, 0, 0, 0, 0, 8);
    R.cyl(0.14, 0.14, 0.06, ap.steel, 0, 0.02, 0, 0, 0, 0, 8);
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2;
      const bx = Math.cos(a) * 1.18, bz = Math.sin(a) * 1.18;
      R.box(2.26, 0.018, 0.095, ap.blade, bx, 0.02, bz, 0, -a, 0);
      const tx = Math.cos(a) * 2.24, tz = Math.sin(a) * 2.24;
      R.box(0.14, 0.020, 0.098, ap.tipYellow, tx, 0.02, tz, 0, -a, 0);
    }

    // 3-blade tail rotor on LEFT (-Z) side (Mi-24V)
    lX = -2.62; lY = 1.20; lZ = -0.10;
    L.cyl(0.038, 0.038, 0.07, ap.darkSteel, 0, 0, 0, Math.PI / 2, 0, 0, 6);
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI * 2;
      const dx = Math.cos(a) * 0.22, dy = Math.sin(a) * 0.22;
      L.box(0.42, 0.044, 0.012, ap.blade, dx, dy, -0.02, 0, 0, a);
    }

  /* -------------------- 3. A-10A THUNDERBOLT II -------------------- */
  } else if (type === 'a10') {
    paintOpts = { mode: 'euro1', baseHex: ap.euroGreen1, seed: 3.5 };
    // Belly at y = 0, 70% scale (~4.55 u long, ~4.90 u wingspan)
    const fuse = makeLoftX(THREE, [
      { x: -2.28, y: 0.34, w: 0.22, h: 0.24 }, // tail cone
      { x: -1.40, y: 0.32, w: 0.44, h: 0.44 }, // aft fuselage
      { x: -0.25, y: 0.30, w: 0.56, h: 0.56 }, // mid fuselage
      { x:  0.95, y: 0.28, w: 0.54, h: 0.54 }, // cockpit fuselage (belly y ~ 0.01)
      { x:  1.72, y: 0.27, w: 0.47, h: 0.48 }, // nose
      { x:  2.08, y: 0.26, w: 0.37, h: 0.38 }, // blunt nose
      { x:  2.22, y: 0.25, w: 0.20, h: 0.21 }, // rounded tip
    ], 10);
    H.add(fuse, ap.euroGreen1, 0, 0, 0);

    // Bubble canopy
    const can = new THREE.SphereGeometry(0.22, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.55);
    can.scale(2.1, 0.92, 0.84);
    H.add(can, ap.canopy, 1.02, 0.52, 0);

    // GAU-8/A 30 mm Avenger rotary cannon protruding from nose
    H.cyl(0.055, 0.062, 0.42, ap.darkSteel, 2.24, 0.16, -0.03, 0, 0, Math.PI / 2, 8);
    // Nose gear fairing bump on right (+Z)
    H.cyl(0.05, 0.05, 0.36, ap.euroGrey, 1.85, 0.06, 0.09, 0, 0, Math.PI / 2, 6);

    // Straight thick A-10 wing (inner flat section + outer slight dihedral + turned-down wingtips)
    for (const sgn of [1, -1]) {
      H.add(makeWingPanel(THREE, 0.22, 0.16, sgn * 0.24, 0.94, 0.12, 0.22, 0.16, sgn * 1.12, 0.86, 0.10), ap.euroGreen1, 0, 0, 0);
      H.add(makeWingPanel(THREE, 0.22, 0.16, sgn * 1.12, 0.86, 0.10, 0.20, 0.26, sgn * 2.38, 0.58, 0.065), ap.euroGreen1, 0, 0, 0);
      // Turned-down wingtip
      H.add(makeWingPanel(THREE, 0.20, 0.26, sgn * 2.38, 0.58, 0.065, 0.18, 0.16, sgn * 2.50, 0.42, 0.04), ap.euroGreen1, 0, 0, 0);
      // Main landing gear sponson pod under wing
      H.cyl(0.09, 0.10, 0.72, ap.euroGrey, 0.44, 0.09, sgn * 0.86, 0, 0, Math.PI / 2, 8);

      // Underwing pylons + AGM-65 Mavericks (white missiles) + Mk-82 / rocket pod
      // Inner Maverick pair
      H.box(0.24, 0.08, 0.04, ap.euroGrey, 0.24, 0.10, sgn * 1.24);
      H.cyl(0.048, 0.048, 0.52, ap.ordWhite, 0.26, 0.055, sgn * 1.24, 0, 0, Math.PI / 2, 7);
      H.cyl(0.015, 0.048, 0.09, ap.darkSteel, 0.56, 0.055, sgn * 1.24, 0, 0, Math.PI / 2, 7);
      // Mid pylon Maverick
      H.box(0.24, 0.09, 0.04, ap.euroGrey, 0.22, 0.12, sgn * 1.62);
      H.cyl(0.046, 0.046, 0.50, ap.ordWhite, 0.24, 0.07, sgn * 1.62, 0, 0, Math.PI / 2, 7);
      // Outer ALQ-119 ECM / rocket pod
      H.box(0.20, 0.08, 0.035, ap.euroGrey, 0.20, 0.16, sgn * 2.02);
      H.cyl(0.042, 0.042, 0.44, ap.ordOlive, 0.22, 0.11, sgn * 2.02, 0, 0, Math.PI / 2, 6);

      // High-mounted rear TF34 turbofan engine nacelles on pylons
      H.box(0.32, 0.08, 0.34, ap.euroGrey, -0.78, 0.56, sgn * 0.34, sgn * 0.45, 0, 0);
      H.cyl(0.22, 0.20, 0.96, ap.euroGreen1, -0.82, 0.72, sgn * 0.46, 0, 0, Math.PI / 2, 10);
      H.cyl(0.18, 0.18, 0.06, ap.darkSteel, -0.33, 0.72, sgn * 0.46, 0, 0, Math.PI / 2, 8); // intake fan face
      H.cyl(0.14, 0.16, 0.12, ap.darkSteel, -1.32, 0.72, sgn * 0.46, 0, 0, Math.PI / 2, 8); // nozzle
    }

    // Horizontal stabilizer + twin vertical tail fins at tips
    H.add(makeWingPanel(THREE, -1.94, 0.42, 0, 0.48, 0.055, -1.98, 0.42,  0.90, 0.42, 0.045), ap.euroGreen1, 0, 0, 0);
    H.add(makeWingPanel(THREE, -1.94, 0.42, 0, 0.48, 0.055, -1.98, 0.42, -0.90, 0.42, 0.045), ap.euroGreen1, 0, 0, 0);
    for (const sgn of [1, -1]) {
      H.add(makeFin(THREE, -1.78, -2.20, 0.22, -1.96, -2.24, 1.06, 0.065), ap.euroGreen1, 0, 0, sgn * 0.88);
    }

  /* -------------------- 4. Su-25 FROGFOOT -------------------- */
  } else if (type === 'su25') {
    paintOpts = { mode: 'su_air', baseHex: ap.green, bellyY: 0.20, seed: 4.1 };
    // Belly at y = 0, 70% scale (~4.35 u long, ~4.0 u wingspan)
    const fuse = makeLoftX(THREE, [
      { x: -2.12, y: 0.30, w: 0.22, h: 0.24 }, // tail cone
      { x: -1.15, y: 0.28, w: 0.56, h: 0.44 }, // aft engine bay
      { x:  0.05, y: 0.26, w: 0.62, h: 0.50 }, // center fuselage (belly y ~ 0.01)
      { x:  1.15, y: 0.26, w: 0.46, h: 0.46 }, // cockpit section
      { x:  1.88, y: 0.22, w: 0.28, h: 0.28 }, // sloped nose
      { x:  2.22, y: 0.19, w: 0.10, h: 0.10 }, // laser rangefinder nose tip
    ], 10);
    H.add(fuse, ap.green, 0, 0, 0);

    // Armored low-profile cockpit canopy
    const can = new THREE.SphereGeometry(0.19, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.55);
    can.scale(2.0, 0.82, 0.76);
    H.add(can, ap.canopy, 1.18, 0.46, 0);
    // Pitot probe on nose
    H.cyl(0.008, 0.012, 0.28, ap.steel, 2.34, 0.19, 0, 0, 0, Math.PI / 2, 5);

    // Twin side-mounted engine nacelles tucked into lower fuselage
    for (const sgn of [1, -1]) {
      H.cyl(0.16, 0.17, 1.62, ap.green, -0.35, 0.22, sgn * 0.32, 0, 0, Math.PI / 2, 8);
      H.cyl(0.13, 0.13, 0.08, ap.darkSteel, 0.48, 0.24, sgn * 0.32, 0, 0, Math.PI / 2, 7); // intake
      H.cyl(0.12, 0.14, 0.16, ap.darkSteel, -1.20, 0.22, sgn * 0.32, 0, 0, Math.PI / 2, 7); // nozzle
    }

    // High shoulder-mounted swept trapezoidal wing + wingtip airbrake/ECM pods + 4 pylons/side
    for (const sgn of [1, -1]) {
      H.add(makeWingPanel(THREE, 0.24, 0.46, sgn * 0.24, 0.92, 0.09, -0.30, 0.40, sgn * 1.98, 0.38, 0.05), ap.green, 0, 0, 0);
      // Iconic Su-25 wingtip pods
      H.cyl(0.055, 0.055, 0.62, ap.darkGreen, -0.28, 0.40, sgn * 2.00, 0, 0, Math.PI / 2, 7);

      // Pylon 1 (inner): FAB-500 bomb
      H.box(0.22, 0.10, 0.035, ap.darkGreen, 0.08, 0.36, sgn * 0.68);
      H.cyl(0.062, 0.058, 0.48, ap.ordGrey, 0.08, 0.27, sgn * 0.68, 0, 0, Math.PI / 2, 7);
      // Pylon 2: UB-32 rocket pod
      H.box(0.22, 0.10, 0.035, ap.darkGreen, -0.02, 0.35, sgn * 1.04);
      H.cyl(0.065, 0.065, 0.44, ap.ordOlive, -0.02, 0.26, sgn * 1.04, 0, 0, Math.PI / 2, 8);
      // Pylon 3: FAB-250 bomb
      H.box(0.18, 0.09, 0.03, ap.darkGreen, -0.12, 0.34, sgn * 1.38);
      H.cyl(0.052, 0.048, 0.40, ap.ordGrey, -0.12, 0.26, sgn * 1.38, 0, 0, Math.PI / 2, 7);
      // Pylon 4 (outer): R-60 / small rocket pod
      H.box(0.16, 0.08, 0.03, ap.darkGreen, -0.22, 0.33, sgn * 1.68);
      H.cyl(0.036, 0.036, 0.36, ap.ordWhite, -0.22, 0.27, sgn * 1.68, 0, 0, Math.PI / 2, 6);
    }

    // Swept horizontal tailplanes + tall single swept vertical tail fin + red stars
    for (const sgn of [1, -1]) {
      H.add(makeWingPanel(THREE, -1.68, 0.32, sgn * 0.12, 0.48, 0.05, -2.06, 0.32, sgn * 0.78, 0.22, 0.035), ap.green, 0, 0, 0);
    }
    H.add(makeFin(THREE, -1.24, -2.06, 0.42, -1.96, -2.36, 1.32, 0.08), ap.green, 0, 0, 0);
    addSideStar(H, -1.92, 0.90, 0.045, 0.12, ap.starRed);

  /* -------------------- 5. M163 VADS (FULL SCALE) -------------------- */
  } else if (type === 'm163') {
    paintOpts = { mode: 'merdc', baseHex: vp.hull, lightHex: vp.light, groundAO: true, seed: 5.2 };
    // M113 hull (exact scale & footprint from vehicles.js)
    addTracks(H, vp, 2.55, 0.25, 0.54, 0.24, 0.30, 4);
    addRoadWheels(H, vp, 5, 0.16, -0.95, 0.95, 0.20, 0.62, 0.14);
    H.add(new THREE.BoxGeometry(2.15, 0.66, 1.18, 4, 2, 2), vp.hull, -0.18, 0.68, 0);
    H.add(makeWedge(THREE, 0.72, 0.64, 1.18, 0.12, -0.30), vp.hull, 1.24, 0.67, 0);
    // Swim vane, headlights, rear ramp, exhaust, side floats (M163 amphibious float pods)
    H.box(0.06, 0.18, 1.12, vp.dark, 1.54, 0.62, 0, 0, 0, -0.55);
    H.box(0.10, 0.08, 0.12, vp.light, 1.30, 0.80, 0.44);
    H.box(0.10, 0.08, 0.12, vp.light, 1.30, 0.80, -0.44);
    H.box(0.06, 0.54, 0.82, vp.dark, -1.27, 0.66, 0);
    H.box(0.55, 0.04, 0.42, vp.dark, 0.52, 1.02, 0.30);
    H.cyl(0.04, 0.04, 0.65, vp.steel, 0.25, 1.04, 0.54, 0, 0, Math.PI / 2, 6);
    // Driver cupola
    H.cyl(0.17, 0.19, 0.09, vp.dark, 0.52, 1.04, -0.30, 0, 0, 0, 8);

    // M163 open-top circular gun turret + 6-barrel 20 mm Vulcan + AN/VPS-2 range radar on right (+Z)
    tX = -0.22; tY = 1.02;
    // Turret ring & open armored tub
    Tt.cyl(0.48, 0.52, 0.16, vp.hull, 0, 0.08, 0, 0, 0, 0, 12);
    Tt.box(0.12, 0.36, 0.74, vp.hull, 0.36, 0.28, 0); // front gun shield
    Tt.box(0.52, 0.30, 0.08, vp.hull, 0.06, 0.26, 0.42);  // right shield wall
    Tt.box(0.52, 0.30, 0.08, vp.hull, 0.06, 0.26, -0.42); // left shield wall
    Tt.box(0.16, 0.24, 0.58, vp.dark, -0.34, 0.22, 0);    // rear bustle / electronics
    // Gun breech & ammo drum
    Tt.cyl(0.16, 0.16, 0.34, vp.dark, 0.04, 0.30, -0.14, 0, 0, Math.PI / 2, 8);
    Tt.box(0.32, 0.20, 0.24, vp.steel, 0.22, 0.34, 0);
    // 6-barrel M168 20 mm Vulcan cluster (elevated slightly at +0.26 rad for AA silhouette)
    const elev = 0.28;
    const ce = Math.cos(elev), se = Math.sin(elev);
    const bLen = 1.05;
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      const offY = Math.cos(a) * 0.042;
      const offZ = Math.sin(a) * 0.042;
      const bx = 0.34 + (bLen * 0.5) * ce - offY * se;
      const by = 0.38 + (bLen * 0.5) * se + offY * ce;
      Tt.cyl(0.013, 0.013, bLen, vp.steel, bx, by, offZ, 0, 0, Math.PI / 2 + elev, 5);
    }
    // Barrel clamp rings
    for (const d of [0.35, 0.78]) {
      Tt.cyl(0.060, 0.060, 0.045, vp.dark, 0.34 + d * ce, 0.38 + d * se, 0, 0, 0, Math.PI / 2 + elev, 8);
    }
    // Small AN/VPS-2 range-only radar dish on right (+Z) side of turret
    Tt.box(0.10, 0.20, 0.10, vp.dark, 0.14, 0.44, 0.44);
    Tt.cyl(0.17, 0.17, 0.05, vp.radar, 0.20, 0.56, 0.48, 0, 0, Math.PI / 2 - 0.18, 10);
    Tt.cyl(0.02, 0.04, 0.10, vp.steel, 0.26, 0.58, 0.48, 0, 0, Math.PI / 2 - 0.18, 6);

  /* -------------------- 6. ZSU-23-4 SHILKA (FULL SCALE) -------------------- */
  } else if (type === 'zsu23') {
    paintOpts = { mode: '4bo', baseHex: vp.hull, lightHex: vp.light, groundAO: true, seed: 6.4 };
    // GM-575 tracked chassis (full vehicle scale: ~2.96 long x 1.48 wide, 6 road wheels)
    addTracks(H, vp, 2.94, 0.24, 0.58, 0.22, 0.30, 4);
    addRoadWheels(H, vp, 6, 0.17, -1.12, 1.12, 0.21, 0.66, 0.14);
    // Low wide hull with sloped front glacis
    H.box(2.34, 0.44, 1.24, vp.hull, -0.18, 0.56, 0);
    H.add(makeWedge(THREE, 0.84, 0.42, 1.24, 0.18, -0.33), vp.hull, 1.24, 0.54, 0);
    // Driver hatches & front vision blocks
    H.box(0.32, 0.06, 0.34, vp.dark, 0.92, 0.78, -0.26);
    H.box(0.08, 0.08, 0.10, vp.light, 1.36, 0.63, 0.44);
    H.box(0.08, 0.08, 0.10, vp.light, 1.36, 0.63, -0.44);
    // Rear engine deck & gas-turbine exhaust grilles
    H.box(0.76, 0.06, 1.02, vp.dark, -0.96, 0.80, 0);
    H.box(0.08, 0.34, 0.98, vp.dark, -1.36, 0.56, 0);

    // Wide flat chamfered Shilka turret
    tX = -0.06; tY = 0.78;
    Tt.add(makeWedge(THREE, 1.48, 0.36, 1.28, 1.18, -0.06), vp.hull, -0.06, 0.18, 0);
    // Side bevel cheeks
    Tt.box(1.18, 0.24, 0.10, vp.hull, -0.06, 0.16, 0.66, 0.22, 0, 0);
    Tt.box(1.18, 0.24, 0.10, vp.hull, -0.06, 0.16, -0.66, -0.22, 0, 0);
    // Gun mantlet housing at turret front
    Tt.box(0.34, 0.24, 0.64, vp.dark, 0.68, 0.18, 0);

    // Quad 23 mm AZP-23 water-cooled barrels (2x2 rectangular cluster, elevated at +0.30 rad)
    const elev = 0.30;
    const ce = Math.cos(elev), se = Math.sin(elev);
    const bLen = 1.18;
    for (const [oy, oz] of [[0.055, 0.12], [0.055, -0.12], [-0.055, 0.12], [-0.055, -0.12]]) {
      const bx = 0.76 + (bLen * 0.5) * ce - oy * se;
      const by = 0.20 + (bLen * 0.5) * se + oy * ce;
      // Water-cooling jacket (thicker base) + slender muzzle half + flash hider
      Tt.cyl(0.032, 0.036, bLen * 0.56, vp.dark, 0.76 + (bLen * 0.28) * ce - oy * se, 0.20 + (bLen * 0.28) * se + oy * ce, oz, 0, 0, Math.PI / 2 + elev, 6);
      Tt.cyl(0.019, 0.022, bLen, vp.steel, bx, by, oz, 0, 0, Math.PI / 2 + elev, 6);
      Tt.cyl(0.028, 0.020, 0.09, vp.steel, 0.76 + (bLen + 0.03) * ce - oy * se, 0.20 + (bLen + 0.03) * se + oy * ce, oz, 0, 0, Math.PI / 2 + elev, 6);
    }

    // Commander & gunner roof hatches
    Tt.cyl(0.15, 0.16, 0.06, vp.dark, 0.16, 0.39, 0.32, 0, 0, 0, 8);
    Tt.cyl(0.15, 0.16, 0.06, vp.dark, 0.16, 0.39, -0.32, 0, 0, 0, 8);

    // Raised round RPK-2 Tobol ("Gun Dish") radar dish at back of turret
    Tt.cyl(0.14, 0.18, 0.24, vp.dark, -0.48, 0.44, 0, 0, 0, 0, 8);
    Tt.box(0.16, 0.26, 0.14, vp.dark, -0.48, 0.64, 0);
    // Parabolic dish tilted slightly upward toward +x
    const dishGeo = new THREE.SphereGeometry(0.38, 14, 6, 0, Math.PI * 2, 0, Math.PI * 0.34);
    dishGeo.scale(1, 0.55, 1);
    Tt.add(dishGeo, vp.radar, -0.36, 0.86, 0, 0, 0, -Math.PI / 2 + 0.22);
    // Dish backing & feed horn
    Tt.cyl(0.32, 0.18, 0.08, vp.dark, -0.44, 0.84, 0, 0, 0, Math.PI / 2 - 0.22, 10);
    Tt.cyl(0.018, 0.028, 0.22, vp.steel, -0.28, 0.88, 0, 0, 0, Math.PI / 2 - 0.22, 6);

    // Readable 3-digit bort number on turret sides + white air-rec stripe on hull roof
    addBortNumber(Tt, '614', -0.06, 0.18, 0.73, vp.mark, 0.24, 0.14);
    H.box(0.11, 0.018, 0.66, vp.mark, 0.62, 0.79, 0);
  } else {
    return null;
  }

  const hull = H.mesh().geometry;
  const turret = Tt.geos.length ? Tt.mesh().geometry : null;
  const rotor = R.geos.length ? R.mesh().geometry : null;
  const tail = L.geos.length ? L.mesh().geometry : null;

  applyAirPaintAndAO(THREE, hull, { ...paintOpts, isTurret: false });
  if (turret) applyAirPaintAndAO(THREE, turret, { ...paintOpts, isTurret: true });
  if (rotor) applyAirPaintAndAO(THREE, rotor, { mode: 'none', isTurret: true, seed: 0 });
  if (tail) applyAirPaintAndAO(THREE, tail, { mode: 'none', isTurret: true, seed: 0 });

  return { hull, turret, tX, tY, rotor, rX, rY, tail, lX, lY, lZ };
}

/* ==================== SPINNING ROTOR BLUR DISC ==================== */

export function buildRotorDisc(THREE, radius = 1.85) {
  const geo = new THREE.CircleGeometry(radius, 28);
  geo.rotateX(-Math.PI / 2);

  let mat;
  if (typeof document !== 'undefined') {
    const cv = document.createElement('canvas');
    cv.width = 256;
    cv.height = 256;
    const ctx = cv.getContext('2d');
    const cx = 128, cy = 128;

    // Radial faint blur disc with subtle motion streaks & yellow tip ring
    const grad = ctx.createRadialGradient(cx, cy, 8, cx, cy, 126);
    grad.addColorStop(0.0, 'rgba(30, 32, 28, 0.36)');
    grad.addColorStop(0.16, 'rgba(32, 35, 30, 0.18)');
    grad.addColorStop(0.86, 'rgba(28, 31, 26, 0.14)');
    grad.addColorStop(0.93, 'rgba(205, 180, 70, 0.28)');
    grad.addColorStop(0.97, 'rgba(30, 32, 28, 0.22)');
    grad.addColorStop(1.0, 'rgba(30, 32, 28, 0.0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, 126, 0, Math.PI * 2);
    ctx.fill();

    // Subtle blade-sweep wedges so rotation is visible even at high RPM
    ctx.fillStyle = 'rgba(18, 20, 18, 0.16)';
    for (let k = 0; k < 2; k++) {
      const a0 = k * Math.PI;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, 124, a0, a0 + 0.42);
      ctx.closePath();
      ctx.fill();
    }

    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    mat = new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
  } else {
    mat = new THREE.MeshBasicMaterial({
      color: 0x222520,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
  }

  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = 2;
  return mesh;
}
