/* ============================================================
   Neon Close-Up Job 1: High-Detail Close-Up Vehicle Models
   (Autumn Forge, Hof Gap 1985)

   Contract:
     export function buildModelGeoHi(THREE, Kit, type, side, PAL)
       -> { hull: BufferGeometry, turret: BufferGeometry|null, tX: number, tY: number } | null

   Supported types: 'm1', 'm60', 'bradley', 't72', 'bmp'. Returns null for any other type.
   Coordinate system:
     +x = forward, +y = up, +z = right, -z = left, ground = y = 0.
     Exact same dimensions, origin, facing, turret pivot (tX, tY) and gun position
     as neon/vehicles.js so the game can swap LODs without a jump.
     Budget: <= 9,000 triangles per vehicle (hull + turret), 2 meshes, vertex colours only.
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
    lens: 0xd9d4b8,   // Warm glass headlight lens
    optic: 0x2a4552,  // Dark coated thermal/day sight glass
    cable: 0x3b3d38,  // Steel braided tow cable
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
    lens: 0xd4cfb4,
    optic: 0x233842,
    cable: 0x383a34,
  },
};

// 1985 USAREUR camouflage schemes (copied unchanged from vehicles.js):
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

const SU_BORT = {
  t72: '214',
  bmp: '427',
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

// Smooth deterministic 3D field for organic hard-edge camouflage bands (unchanged from vehicles.js)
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

/* ==================== GEOMETRY BUILDERS ==================== */

// Push a triangle guaranteed to face along expected outward normal `out`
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

// Subdivided flat quad (hard normals, crisp US camo sampling)
function pushSubQuad(pos, a, b, c, d, nu, nv, out) {
  for (let iu = 0; iu < nu; iu++) {
    const u0 = iu / nu, u1 = (iu + 1) / nu;
    const ab0 = lerp3(a, b, u0), ab1 = lerp3(a, b, u1);
    const dc0 = lerp3(d, c, u0), dc1 = lerp3(d, c, u1);
    for (let iv = 0; iv < nv; iv++) {
      const v0 = iv / nv, v1 = (iv + 1) / nv;
      const p00 = lerp3(ab0, dc0, v0);
      const p10 = lerp3(ab1, dc1, v0);
      const p11 = lerp3(ab1, dc1, v1);
      const p01 = lerp3(ab0, dc0, v1);
      pushQuad(pos, p00, p10, p11, p01, out);
    }
  }
}

// Flat-shaded beveled box: 6 hard-edged faces + 12 narrow 45-deg edge bevel strips + 8 corner chamfers
function makeBeveledBox(THREE, l, h, w, bevel = 0.025, sx = 2, sy = 1, sz = 2) {
  const b = Math.min(bevel, l * 0.24, h * 0.24, w * 0.24);
  const hx = l / 2, hy = h / 2, hz = w / 2;
  const ix = hx - b, iy = hy - b, iz = hz - b;
  const pos = [];

  // 6 main faces (subdivided for vertex camo)
  // +Y top & -Y bottom
  pushSubQuad(pos, [-ix, hy, -iz], [ix, hy, -iz], [ix, hy, iz], [-ix, hy, iz], sx, sz, [0, 1, 0]);
  pushSubQuad(pos, [-ix, -hy, iz], [ix, -hy, iz], [ix, -hy, -iz], [-ix, -hy, -iz], sx, sz, [0, -1, 0]);
  // +Z right & -Z left
  pushSubQuad(pos, [-ix, -iy, hz], [ix, -iy, hz], [ix, iy, hz], [-ix, iy, hz], sx, sy, [0, 0, 1]);
  pushSubQuad(pos, [ix, -iy, -hz], [-ix, -iy, -hz], [-ix, iy, -hz], [ix, iy, -hz], sx, sy, [0, 0, -1]);
  // +X front & -X rear
  pushSubQuad(pos, [hx, -iy, iz], [hx, -iy, -iz], [hx, iy, -iz], [hx, iy, iz], sz, sy, [1, 0, 0]);
  pushSubQuad(pos, [-hx, -iy, -iz], [-hx, -iy, iz], [-hx, iy, iz], [-hx, iy, -iz], sz, sy, [-1, 0, 0]);

  // 12 edge bevel strips
  // Along X (4 edges)
  for (const sySgn of [-1, 1]) {
    for (const szSgn of [-1, 1]) {
      const a = [-ix, sySgn * hy, szSgn * iz];
      const bPt = [ix, sySgn * hy, szSgn * iz];
      const c = [ix, sySgn * iy, szSgn * hz];
      const d = [-ix, sySgn * iy, szSgn * hz];
      pushSubQuad(pos, a, bPt, c, d, sx, 1, [0, sySgn, szSgn]);
    }
  }
  // Along Z (4 edges)
  for (const sxSgn of [-1, 1]) {
    for (const sySgn of [-1, 1]) {
      const a = [sxSgn * ix, sySgn * hy, -iz];
      const bPt = [sxSgn * ix, sySgn * hy, iz];
      const c = [sxSgn * hx, sySgn * iy, iz];
      const d = [sxSgn * hx, sySgn * iy, -iz];
      pushSubQuad(pos, a, bPt, c, d, sz, 1, [sxSgn, sySgn, 0]);
    }
  }
  // Along Y (4 edges)
  for (const sxSgn of [-1, 1]) {
    for (const szSgn of [-1, 1]) {
      const a = [sxSgn * hx, -iy, szSgn * iz];
      const bPt = [sxSgn * hx, iy, szSgn * iz];
      const c = [sxSgn * ix, iy, szSgn * hz];
      const d = [sxSgn * ix, -iy, szSgn * hz];
      pushSubQuad(pos, a, bPt, c, d, sy, 1, [sxSgn, 0, szSgn]);
    }
  }

  // 8 corner bevel triangles
  for (const sxSgn of [-1, 1]) {
    for (const sySgn of [-1, 1]) {
      for (const szSgn of [-1, 1]) {
        const px = [sxSgn * hx, sySgn * iy, szSgn * iz];
        const py = [sxSgn * ix, sySgn * hy, szSgn * iz];
        const pz = [sxSgn * ix, sySgn * iy, szSgn * hz];
        pushTri(pos, px, py, pz, [sxSgn, sySgn, szSgn]);
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  geo.computeVertexNormals();
  return geo;
}

// Flat-shaded beveled extrusion of a 2D CCW convex polygon in XY along Z with narrow edge bevels.
// Automatically adds a narrow 2D corner chamfer and Z-bevel strip so every armour edge catches light.
function makeBeveledProfile(THREE, rawPts, width, bevel = 0.024, zSegs = 2) {
  const nRaw = rawPts.length;
  // Ensure CCW orientation in XY
  let area = 0;
  for (let i = 0; i < nRaw; i++) {
    const [x0, y0] = rawPts[i], [x1, y1] = rawPts[(i + 1) % nRaw];
    area += x0 * y1 - x1 * y0;
  }
  const src = area < 0 ? [...rawPts].reverse() : rawPts;

  // Chamfer sharp 2D corners slightly so perimeter plate junctions catch sun
  const pts = [];
  for (let i = 0; i < src.length; i++) {
    const prev = src[(i + src.length - 1) % src.length];
    const curr = src[i];
    const next = src[(i + 1) % src.length];
    const v1x = prev[0] - curr[0], v1y = prev[1] - curr[1];
    const v2x = next[0] - curr[0], v2y = next[1] - curr[1];
    const l1 = Math.hypot(v1x, v1y) || 1;
    const l2 = Math.hypot(v2x, v2y) || 1;
    const c = Math.min(bevel * 0.85, l1 * 0.22, l2 * 0.22);
    pts.push([curr[0] + (v1x / l1) * c, curr[1] + (v1y / l1) * c]);
    pts.push([curr[0] + (v2x / l2) * c, curr[1] + (v2y / l2) * c]);
  }

  const n = pts.length;
  let cx = 0, cy = 0;
  for (const p of pts) { cx += p[0]; cy += p[1]; }
  cx /= n; cy /= n;

  // Inset vertices for side bevels
  const b = Math.min(bevel, width * 0.22);
  const hz = width / 2;
  const iz = hz - b;
  const ptsIn = pts.map(([x, y]) => {
    const dx = cx - x, dy = cy - y;
    const d = Math.hypot(dx, dy) || 1;
    const s = Math.min(b, d * 0.35);
    return [x + (dx / d) * s, y + (dy / d) * s];
  });

  const pos = [];
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const p0 = pts[i], p1 = pts[j];
    const q0 = ptsIn[i], q1 = ptsIn[j];
    const edx = p1[0] - p0[0], edy = p1[1] - p0[1];
    const elen = Math.hypot(edx, edy);
    if (elen < 1e-5) continue;
    const onx = edy / elen, ony = -edx / elen; // outward 2D normal for CCW

    // Perimeter plate between -iz and +iz (subdivided along long plates for camo)
    const uSegs = elen > 0.7 ? Math.min(4, Math.ceil(elen / 0.55)) : 1;
    pushSubQuad(
      pos,
      [p0[0], p0[1], -iz],
      [p1[0], p1[1], -iz],
      [p1[0], p1[1], iz],
      [p0[0], p0[1], iz],
      uSegs,
      zSegs,
      [onx, ony, 0]
    );

    // +Z and -Z bevel strips
    pushQuad(pos, [p0[0], p0[1], iz], [p1[0], p1[1], iz], [q1[0], q1[1], hz], [q0[0], q0[1], hz], [onx, ony, 1]);
    pushQuad(pos, [q0[0], q0[1], -hz], [q1[0], q1[1], -hz], [p1[0], p1[1], -iz], [p0[0], p0[1], -iz], [onx, ony, -1]);

    // +Z and -Z side faces (split at midpoint to centroid for better camo vertex density)
    const m0 = [(cx + q0[0]) * 0.5, (cy + q0[1]) * 0.5];
    const m1 = [(cx + q1[0]) * 0.5, (cy + q1[1]) * 0.5];
    pushQuad(pos, [q0[0], q0[1], hz], [q1[0], q1[1], hz], [m1[0], m1[1], hz], [m0[0], m0[1], hz], [0, 0, 1]);
    pushTri(pos, [m0[0], m0[1], hz], [m1[0], m1[1], hz], [cx, cy, hz], [0, 0, 1]);

    pushQuad(pos, [m0[0], m0[1], -hz], [m1[0], m1[1], -hz], [q1[0], q1[1], -hz], [q0[0], q0[1], -hz], [0, 0, -1]);
    pushTri(pos, [m1[0], m1[1], -hz], [m0[0], m0[1], -hz], [cx, cy, -hz], [0, 0, -1]);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  geo.computeVertexNormals();
  return geo;
}

// Smooth-normal lofted mesh from an array of closed rings (each ring has `segs` [x,y,z] points).
// Indexed so computeVertexNormals() produces smooth curved normals before Kit.add() unpacks it.
function makeSmoothLoft(THREE, rings, closedTop = true, closedBot = true) {
  const nRings = rings.length;
  const segs = rings[0].length;
  const verts = [];
  const idx = [];

  for (let r = 0; r < nRings; r++) {
    for (let s = 0; s < segs; s++) {
      const p = rings[r][s];
      verts.push(p[0], p[1], p[2]);
    }
  }

  // Check radial orientation on middle ring to ensure outward normals
  const midR = Math.floor(nRings / 2);
  let cx = 0, cz = 0;
  for (let s = 0; s < segs; s++) { cx += rings[midR][s][0]; cz += rings[midR][s][2]; }
  cx /= segs; cz /= segs;
  const p00 = rings[0][0], p01 = rings[0][1], p10 = rings[1][0];
  const e1 = [p01[0] - p00[0], p01[1] - p00[1], p01[2] - p00[2]];
  const e2 = [p10[0] - p00[0], p10[1] - p00[1], p10[2] - p00[2]];
  const nrm = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
  const outVec = [p00[0] - cx, 0, p00[2] - cz];
  const flip = (nrm[0] * outVec[0] + nrm[2] * outVec[2]) < 0;

  for (let r = 0; r < nRings - 1; r++) {
    for (let s = 0; s < segs; s++) {
      const sn = (s + 1) % segs;
      const a = r * segs + s;
      const b = r * segs + sn;
      const c = (r + 1) * segs + sn;
      const d = (r + 1) * segs + s;
      if (!flip) {
        idx.push(a, b, c, a, c, d);
      } else {
        idx.push(a, c, b, a, d, c);
      }
    }
  }

  if (closedBot) {
    let bx = 0, by = 0, bz = 0;
    for (let s = 0; s < segs; s++) { bx += rings[0][s][0]; by += rings[0][s][1]; bz += rings[0][s][2]; }
    const ci = verts.length / 3;
    verts.push(bx / segs, by / segs, bz / segs);
    for (let s = 0; s < segs; s++) {
      const sn = (s + 1) % segs;
      if (!flip) idx.push(ci, sn, s);
      else idx.push(ci, s, sn);
    }
  }

  if (closedTop) {
    let tx = 0, ty = 0, tz = 0;
    const last = nRings - 1;
    for (let s = 0; s < segs; s++) { tx += rings[last][s][0]; ty += rings[last][s][1]; tz += rings[last][s][2]; }
    const ci = verts.length / 3;
    verts.push(tx / segs, ty / segs, tz / segs);
    const base = last * segs;
    for (let s = 0; s < segs; s++) {
      const sn = (s + 1) % segs;
      if (!flip) idx.push(ci, base + s, base + sn);
      else idx.push(ci, base + sn, base + s);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(verts), 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

// Smooth tube along a 3D polyline (used for tow cables & curved grab rails)
function makeTube(THREE, pts, radius, segs = 6) {
  const n = pts.length;
  const rings = [];
  const upRef = new THREE.Vector3(0, 1, 0);
  const altRef = new THREE.Vector3(1, 0, 0);

  for (let i = 0; i < n; i++) {
    const curr = new THREE.Vector3(...pts[i]);
    const prev = i > 0 ? new THREE.Vector3(...pts[i - 1]) : curr;
    const next = i < n - 1 ? new THREE.Vector3(...pts[i + 1]) : curr;
    const tang = next.clone().sub(prev).normalize();
    if (tang.lengthSq() < 1e-6) tang.set(1, 0, 0);
    const ref = Math.abs(tang.dot(upRef)) > 0.9 ? altRef : upRef;
    const side1 = new THREE.Vector3().crossVectors(tang, ref).normalize();
    const side2 = new THREE.Vector3().crossVectors(tang, side1).normalize();
    const ring = [];
    for (let s = 0; s < segs; s++) {
      const a = (s / segs) * Math.PI * 2;
      const p = curr.clone()
        .addScaledVector(side1, Math.cos(a) * radius)
        .addScaledVector(side2, Math.sin(a) * radius);
      ring.push([p.x, p.y, p.z]);
    }
    rings.push(ring);
  }
  return makeSmoothLoft(THREE, rings, true, true);
}

// Smooth beveled road wheel tire (chamfered outer sidewall + tread, 14 sides)
function makeTireGeo(THREE, r, w, segs = 14) {
  const hw = w / 2;
  const ch = Math.min(r * 0.09, w * 0.16);
  const innerR = r * 0.72;
  const profile = [
    new THREE.Vector2(r, -hw),
    new THREE.Vector2(r, hw - ch),
    new THREE.Vector2(r - ch, hw),
    new THREE.Vector2(innerR, hw),
  ];
  const geo = new THREE.LatheGeometry(profile, segs);
  geo.rotateX(Math.PI / 2); // Align wheel axis along +Z (outer face at +hw)
  geo.computeVertexNormals();
  return geo;
}

// Smooth dished steel wheel rim & hub cap (visible outer dished face, 14 sides)
function makeRimHubGeo(THREE, r, w, segs = 14) {
  const hw = w / 2;
  const rimR = r * 0.73;
  const dishR = r * 0.54;
  const hubR = r * 0.24;
  const profile = [
    new THREE.Vector2(rimR, hw + 0.004),
    new THREE.Vector2(dishR, hw - 0.016),
    new THREE.Vector2(hubR + 0.012, hw - 0.012),
    new THREE.Vector2(hubR, hw + 0.015),
    new THREE.Vector2(0.002, hw + 0.015),
  ];
  const geo = new THREE.LatheGeometry(profile, segs);
  geo.rotateX(Math.PI / 2); // Outer dished face at +Z
  geo.computeVertexNormals();
  return geo;
}

// Smooth tapered gun barrel with bore evacuator and muzzle collar/ring
function makeGunBarrelLathe(THREE, pts2d, segs = 16) {
  // pts2d: array of [xAlongBarrel, radius]
  const v2 = pts2d.map(([x, r]) => new THREE.Vector2(Math.max(0.001, r), x));
  const geo = new THREE.LatheGeometry(v2, segs);
  // Lathe revolves around +Y; rotate -90 deg around Z so +Y becomes +X
  geo.rotateZ(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

export function buildModelGeoHi(THREE, Kit, type, side, PAL) {
  if (type !== 'm1' && type !== 'm60' && type !== 'bradley' && type !== 't72' && type !== 'bmp') {
    return null;
  }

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

  const bBox = (K, l, h, w, col, x, y, z, bev = 0.022, sx = 2, sy = 1, sz = 2, rx = 0, ry = 0, rz = 0) =>
    K.add(makeBeveledBox(THREE, l, h, w, bev, sx, sy, sz), col, x, y, z, rx, ry, rz);

  const bProf = (K, pts, w, col, x, y, z, bev = 0.024, zSegs = 2, rx = 0, ry = 0, rz = 0) =>
    K.add(makeBeveledProfile(THREE, pts, w, bev, zSegs), col, x, y, z, rx, ry, rz);

  // Road wheels with 14-sided rubber tire + dished painted steel rim & dark hub cap
  const roadWheelsHi = (n, r, x0, x1, y, z, w = 0.16, hubCol = p.hull) => {
    const tireProto = makeTireGeo(THREE, r, w, 14);
    const rimProto = makeRimHubGeo(THREE, r, w, 14);
    for (let i = 0; i < n; i++) {
      const x = n === 1 ? x0 : x0 + (x1 - x0) * i / (n - 1);
      for (const sgn of [1, -1]) {
        const rotY = sgn > 0 ? 0 : Math.PI;
        H.add(tireProto.clone(), p.rubber, x, y, sgn * z, 0, rotY, 0);
        H.add(rimProto.clone(), hubCol, x, y, sgn * z, 0, rotY, 0);
        // Dark center hub cap bolt ring on outer face
        H.cyl(r * 0.15, r * 0.15, 0.022, p.dark, x, y, sgn * (z + w * 0.5 + 0.012), Math.PI / 2, 0, 0, 6);
      }
    }
  };

  const returnRollersHi = (n, r, x0, x1, y, z, w = 0.12) => {
    for (let i = 0; i < n; i++) {
      const x = x0 + (x1 - x0) * i / (n - 1);
      for (const sgn of [1, -1]) {
        H.cyl(r, r, w, p.rubber, x, y, sgn * z, Math.PI / 2, 0, 0, 14);
      }
    }
  };

  // High-detail tracks: lower run, sagging upper run, 14-sided sprockets with teeth,
  // and separate individual track links wrapping around the front idler & rear sprocket curves
  const tracksHi = (len, y, z, h = 0.28, w = 0.36, sagSegs = 4) => {
    const halfL = len / 2;
    const botY = y - h * 0.42;
    const topY = y + h * 0.44;
    const sr = h * 0.56;
    const frontX = halfL - 0.07;
    const rearX = -halfL + 0.07;
    const hubY = y + 0.05;

    for (const sgn of [1, -1]) {
      const zs = z * sgn;
      // Lower ground track run + inner backing shadow
      H.box(len - 0.20, 0.048, w, p.track, 0, botY, zs);
      H.box(len - 0.28, h * 0.58, w * 0.46, p.track, 0, y, zs - sgn * 0.07);

      // Grouser pads along lower run
      const nLowPads = 7;
      for (let i = 0; i < nLowPads; i++) {
        const px = rearX + 0.16 + (frontX - rearX - 0.32) * (i / (nLowPads - 1));
        H.box(0.10, 0.022, w + 0.014, p.rubber, px, botY - 0.024, zs);
      }

      // Upper track run with visible sag between return rollers / road wheels
      const span = (len - 0.36) / sagSegs;
      for (let i = 0; i < sagSegs; i++) {
        const cx = -halfL + 0.18 + (i + 0.5) * span;
        H.box(span * 0.54, 0.038, w, p.track, cx - span * 0.24, topY - 0.014, zs, 0, 0, -0.08);
        H.box(span * 0.54, 0.038, w, p.track, cx + span * 0.24, topY - 0.014, zs, 0, 0, 0.08);
      }

      // Front idler wheel (14-sided smooth rim + recessed steel hub)
      H.add(new THREE.CylinderGeometry(sr * 0.92, sr * 0.92, w * 0.86, 14, 1, true), p.track, frontX, hubY, zs, Math.PI / 2, 0, 0);
      H.cyl(sr * 0.72, sr * 0.72, w + 0.018, p.steel, frontX, hubY, zs, Math.PI / 2, 0, 0, 14);

      // Rear drive sprocket (14-sided + 8 visible sprocket teeth around outer ring)
      H.add(new THREE.CylinderGeometry(sr * 0.90, sr * 0.90, w * 0.86, 14, 1, true), p.track, rearX, hubY, zs, Math.PI / 2, 0, 0);
      H.cyl(sr * 0.74, sr * 0.74, w + 0.024, p.steel, rearX, hubY, zs, Math.PI / 2, 0, 0, 14);
      for (let t = 0; t < 8; t++) {
        const ang = (t / 8) * Math.PI * 2;
        const tx = rearX + Math.cos(ang) * (sr * 0.94);
        const ty = hubY + Math.sin(ang) * (sr * 0.94);
        H.box(0.036, 0.028, w + 0.03, p.steel, tx, ty, zs, 0, 0, ang);
      }

      // Separate track links wrapping around the front idler curve (7 links)
      const curveR = sr + 0.022;
      const nFrontLinks = 7;
      for (let i = 0; i < nFrontLinks; i++) {
        const ang = -Math.PI * 0.52 + (i / (nFrontLinks - 1)) * (Math.PI * 1.04);
        const lx = frontX + Math.cos(ang) * curveR;
        const ly = hubY + Math.sin(ang) * curveR;
        H.box(0.036, 0.072, w + 0.016, p.track, lx, ly, zs, 0, 0, ang);
      }

      // Separate track links wrapping around the rear drive sprocket curve (7 links)
      const nRearLinks = 7;
      for (let i = 0; i < nRearLinks; i++) {
        const ang = Math.PI * 0.48 + (i / (nRearLinks - 1)) * (Math.PI * 1.04);
        const lx = rearX + Math.cos(ang) * curveR;
        const ly = hubY + Math.sin(ang) * curveR;
        H.box(0.036, 0.072, w + 0.016, p.track, lx, ly, zs, 0, 0, ang);
      }

      // Beveled track guard / fender + rubber front & rear mudflaps
      bBox(H, len + 0.08, 0.042, w + 0.09, p.dark, 0, topY + 0.06, zs, 0.012, 2, 1, 1);
      H.box(0.045, 0.16, w + 0.06, p.rubber, halfL + 0.05, y + 0.02, zs, 0, 0, -0.25);
      H.box(0.042, 0.13, w + 0.05, p.rubber, -halfL - 0.04, y + 0.03, zs, 0, 0, 0.22);
    }
  };

  // Detailed headlights with armored brush guard cage
  const addHeadlight = (K, x, y, z) => {
    K.cyl(0.042, 0.048, 0.065, p.dark, x, y, z, 0, 0, Math.PI / 2, 10);
    K.cyl(0.034, 0.034, 0.012, p.lens, x + 0.034, y, z, 0, 0, Math.PI / 2, 10);
    // Brush guard bars around lamp
    K.box(0.09, 0.014, 0.11, p.steel, x + 0.01, y + 0.055, z);
    K.box(0.014, 0.09, 0.014, p.steel, x + 0.045, y + 0.01, z + 0.052);
    K.box(0.014, 0.09, 0.014, p.steel, x + 0.045, y + 0.01, z - 0.052);
  };

  // Multi-barrel smoke grenade discharger bank
  const addSmokeBank = (K, x, y, z, sideSgn, count = 4, yaw = 0.28) => {
    // Mounting bracket
    K.box(0.14, 0.06, 0.05, p.steel, x, y - 0.02, z, 0, sideSgn * yaw, 0);
    for (let i = 0; i < count; i++) {
      const f = count === 1 ? 0 : (i / (count - 1)) - 0.5;
      const spread = f * 0.34;
      const ox = f * 0.09;
      const oy = (i % 2) * 0.038 + 0.03;
      const oz = sideSgn * 0.025;
      K.cyl(0.021, 0.023, 0.14, p.steel, x + ox, y + oy, z + oz, sideSgn * (0.25 + spread), 0, -0.58, 8);
    }
  };

  // Grab rail along a turret or hull surface (2 standoffs + tube)
  const addGrabRail = (K, x0, y0, z0, x1, y1, z1, offX, offY, offZ) => {
    const pts = [
      [x0, y0, z0],
      [x0 + offX, y0 + offY, z0 + offZ],
      [x1 + offX, y1 + offY, z1 + offZ],
      [x1, y1, z1],
    ];
    K.add(makeTube(THREE, pts, 0.012, 6), p.steel, 0, 0, 0);
  };

  // Tow cable with forged tow-eyes at ends
  const addTowCable = (K, pts) => {
    K.add(makeTube(THREE, pts, 0.018, 6), p.cable, 0, 0, 0);
    const first = pts[0], last = pts[pts.length - 1];
    K.cyl(0.036, 0.036, 0.022, p.steel, first[0], first[1], first[2], 0, 0, 0, 10);
    K.cyl(0.036, 0.036, 0.022, p.steel, last[0], last[1], last[2], 0, 0, 0, 10);
  };

  // Circular hatch with rim, hinge & optional periscopes
  const addHatch = (K, x, y, z, r = 0.16, col = p.hull, periscopes = 3) => {
    K.cyl(r + 0.02, r + 0.025, 0.035, p.dark, x, y, z, 0, 0, 0, 14);
    K.cyl(r * 0.92, r * 0.96, 0.028, col, x, y + 0.024, z, 0, 0, 0, 14);
    K.box(0.04, 0.03, 0.06, p.steel, x - r, y + 0.02, z);
    for (let i = 0; i < periscopes; i++) {
      const a = -0.8 + (periscopes === 1 ? 0.8 : (i / (periscopes - 1)) * 1.6);
      const px = x + Math.cos(a) * (r + 0.025);
      const pz = z + Math.sin(a) * (r + 0.025);
      K.box(0.042, 0.038, 0.052, p.dark, px, y + 0.032, pz, 0, -a, 0);
      K.box(0.012, 0.022, 0.038, p.optic, px + Math.cos(a) * 0.02, y + 0.032, pz + Math.sin(a) * 0.02, 0, -a, 0);
    }
  };

  // Commander figure in open hatch (rounder helmet & shoulders for close-up)
  const addCommanderHi = (x, y, z, hatchDir = -1) => {
    // Open hatch lid + hinge
    Tt.cyl(0.16, 0.17, 0.032, p.dark, x + hatchDir * 0.18, y + 0.14, z, 0, 0, hatchDir * 1.15, 14);
    Tt.box(0.04, 0.03, 0.07, p.steel, x + hatchDir * 0.14, y + 0.03, z);
    // Shoulders & torso
    bBox(Tt, 0.16, 0.17, 0.30, p.uniform, x, y + 0.08, z, 0.025, 1, 1, 1);
    // Head
    Tt.add(new THREE.SphereGeometry(0.064, 10, 8), p.skin, x + 0.015, y + 0.215, z);
    if (side === 'US') {
      // US CVC tanker helmet (domed) + ear cups + dark goggles
      const helm = new THREE.SphereGeometry(0.078, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.65);
      Tt.add(helm, p.helmet, x, y + 0.23, z);
      Tt.box(0.03, 0.036, 0.13, p.rubber, x + 0.068, y + 0.235, z);
      Tt.cyl(0.026, 0.026, 0.16, p.helmet, x, y + 0.215, z, Math.PI / 2, 0, 0, 8);
    } else {
      // Soviet TSh-4 black padded tanker helmet with distinctive padded ribs
      const helm = new THREE.SphereGeometry(0.080, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.68);
      Tt.add(helm, p.helmet, x, y + 0.23, z);
      Tt.box(0.14, 0.026, 0.032, p.steel, x, y + 0.295, z);
      Tt.box(0.14, 0.024, 0.026, p.steel, x, y + 0.285, z + 0.042);
      Tt.box(0.14, 0.024, 0.026, p.steel, x, y + 0.285, z - 0.042);
    }
  };

  // Stowage helpers
  const addBedrollHi = (K, x, y, z, len = 0.44, r = 0.075, rotY = 0) => {
    K.cyl(r, r, len, p.canvas, x, y, z, Math.PI / 2, 0, rotY, 12);
    // Straps
    for (const d of [-len * 0.28, len * 0.28]) {
      const dx = Math.sin(rotY) * d, dz = Math.cos(rotY) * d;
      K.cyl(r + 0.006, r + 0.006, 0.028, p.dark, x + dx, y, z + dz, Math.PI / 2, 0, rotY, 10);
    }
  };

  const addJerryCanHi = (K, x, y, z, rotY = 0) => {
    bBox(K, 0.14, 0.22, 0.08, p.dark, x, y, z, 0.012, 1, 1, 1, 0, rotY, 0);
    K.box(0.08, 0.024, 0.022, p.steel, x, y + 0.12, z, 0, rotY, 0);
  };

  const addTrackBlocksHi = (K, x, y, z, count = 3, rx = 0, ry = 0, rz = 0) => {
    for (let i = 0; i < count; i++) {
      K.box(0.11, 0.04, 0.14, p.track, x, y, z + (i - (count - 1) / 2) * 0.17, rx, ry, rz);
      K.box(0.08, 0.018, 0.11, p.rubber, x, y + 0.024, z + (i - (count - 1) / 2) * 0.17, rx, ry, rz);
    }
  };

  // Soviet 3-digit white tactical number on turret sides
  const addBortNumber = (digits, xCenter, yCenter, zHalf, charH = 0.16, charW = 0.09) => {
    const t = 0.022;
    const gap = charW * 1.38;
    for (const sgn of [1, -1]) {
      const z = sgn * (zHalf + 0.014);
      for (let idx = 0; idx < digits.length; idx++) {
        const ch = digits[idx];
        const segs = DIGIT_SEGS[ch];
        if (!segs) continue;
        const cx = xCenter + (idx - 1) * gap * (sgn > 0 ? -1 : 1);
        const hw = charW / 2, hh = charH / 2;
        for (const s of segs) {
          if (s === 0) Tt.box(charW, t, 0.012, p.mark, cx, yCenter + hh, z);
          else if (s === 1) Tt.box(charW, t, 0.012, p.mark, cx, yCenter, z);
          else if (s === 2) Tt.box(charW, t, 0.012, p.mark, cx, yCenter - hh, z);
          else if (s === 3) Tt.box(t, hh, 0.012, p.mark, cx + (sgn > 0 ? hw : -hw), yCenter + hh / 2, z);
          else if (s === 4) Tt.box(t, hh, 0.012, p.mark, cx + (sgn > 0 ? -hw : hw), yCenter + hh / 2, z);
          else if (s === 5) Tt.box(t, hh, 0.012, p.mark, cx + (sgn > 0 ? hw : -hw), yCenter - hh / 2, z);
          else if (s === 6) Tt.box(t, hh, 0.012, p.mark, cx + (sgn > 0 ? -hw : hw), yCenter - hh / 2, z);
        }
      }
    }
  };

  // UNSURE: Warsaw Pact 1985 air-recognition bands varied by army/exercise (white stripe or cross on roof)
  const addAirRecMark = (K, style, x, y, z, size = 0.55) => {
    if (style === 'band') {
      K.box(0.11, 0.016, size, p.mark, x, y, z);
    } else {
      K.box(size * 0.7, 0.016, 0.09, p.mark, x, y, z);
      K.box(0.09, 0.016, size * 0.7, p.mark, x, y, z);
    }
  };

  /* ==================== 1. M1 ABRAMS (1985) ==================== */
  if (type === 'm1') {
    tracksHi(3.15, 0.26, 0.62, 0.26, 0.36, 5);
    roadWheelsHi(7, 0.16, -1.26, 1.26, 0.21, 0.70, 0.15, p.hull);

    // Beveled M1 hull side profile: sharp upper glacis, lower glacis, flat deck, angled rear
    const m1HullPts = [
      [-1.50, 0.36],
      [1.46, 0.35],
      [1.92, 0.49],  // sharp beak nose
      [1.24, 0.69],  // upper glacis meets deck
      [-0.70, 0.69],
      [-0.78, 0.73], // raised turbine engine deck
      [-1.48, 0.72],
    ];
    bProf(H, m1HullPts, 1.20, p.hull, 0, 0, 0, 0.026, 3);

    // Heavy ballistic side skirts (7 individual beveled panels per side, front panel thicker/lighter)
    for (const sgn of [1, -1]) {
      const zs = sgn * 0.80;
      bBox(H, 0.55, 0.32, 0.09, p.light, 1.28, 0.46, zs, 0.015, 2, 1, 1);
      for (let i = 0; i < 6; i++) {
        const sx = 0.80 - i * 0.43;
        bBox(H, 0.41, 0.30, 0.08, p.hull, sx, 0.44, zs, 0.012, 1, 1, 1);
      }
      // Front fender headlights with brush guards
      addHeadlight(H, 1.56, 0.63, sgn * 0.64);
    }

    // Driver's hatch & 3 vision blocks on front hull deck
    addHatch(H, 1.06, 0.69, 0.0, 0.14, p.hull, 3);

    // Turbine engine deck intake grilles & rear louver exhaust
    bBox(H, 0.82, 0.06, 1.04, p.dark, -1.08, 0.73, 0, 0.012, 1, 1, 1);
    for (let i = 0; i < 4; i++) {
      H.box(0.14, 0.02, 0.92, p.steel, -0.78 - i * 0.19, 0.765, 0);
    }
    bBox(H, 0.08, 0.24, 0.96, p.dark, -1.52, 0.52, 0, 0.012, 1, 1, 1);
    addTrackBlocksHi(H, -1.52, 0.65, 0, 2);

    // Front tow shackles & rear draped tow cable
    for (const sgn of [1, -1]) {
      H.cyl(0.032, 0.032, 0.05, p.steel, 1.88, 0.44, sgn * 0.40, Math.PI / 2, 0, 0, 8);
    }
    addTowCable(H, [
      [-1.48, 0.62, -0.46],
      [-1.55, 0.56, -0.22],
      [-1.56, 0.52, 0.0],
      [-1.55, 0.56, 0.22],
      [-1.48, 0.62, 0.46],
    ]);

    // ---- M1 TURRET (exact pivot tX = 0.06, tY = 0.86) ----
    tX = 0.06; tY = 0.86;
    // Asymmetric slab-sided beveled turret silhouette with steeply sloped Chobham cheeks
    const m1TurPts = [
      [-0.86, -0.17],
      [1.06, -0.17],
      [1.33, -0.05], // lower cheek bevel
      [0.74, 0.17],  // sloped turret cheek to roof
      [-0.86, 0.17],
    ];
    bProf(Tt, m1TurPts, 1.22, p.hull, 0, 0, 0, 0.026, 3);
    // Recessed armored gun mantlet
    bBox(Tt, 0.34, 0.26, 0.38, p.dark, 1.12, -0.02, 0, 0.018, 1, 1, 1);

    // Blow-off ammunition panels on turret rear roof
    bBox(Tt, 0.54, 0.025, 0.48, p.light, -0.50, 0.18, 0.28, 0.008, 1, 1, 1);
    bBox(Tt, 0.54, 0.025, 0.48, p.light, -0.50, 0.18, -0.28, 0.008, 1, 1, 1);

    // Open-frame bustle rack with tubular rails + camo net + bedroll + jerry can
    Tt.box(0.56, 0.04, 1.14, p.dark, -1.12, -0.06, 0);
    Tt.box(0.035, 0.22, 1.14, p.dark, -1.39, 0.04, 0);
    for (const sgn of [1, -1]) {
      Tt.cyl(0.016, 0.016, 0.58, p.steel, -1.12, 0.14, sgn * 0.56, 0, 0, Math.PI / 2, 6);
      Tt.cyl(0.016, 0.016, 0.22, p.steel, -1.38, 0.04, sgn * 0.56, 0, 0, 0, 6);
      Tt.cyl(0.016, 0.016, 0.22, p.steel, -1.12, 0.04, sgn * 0.56, 0, 0, 0, 6);
    }
    Tt.cyl(0.016, 0.016, 1.14, p.steel, -1.39, 0.15, 0, Math.PI / 2, 0, 0, 6);
    Tt.cyl(0.12, 0.13, 0.72, p.camoNet, -1.14, 0.09, 0.14, Math.PI / 2, 0, 0, 12);
    addBedrollHi(Tt, -1.18, 0.17, -0.34, 0.38, 0.08);
    addJerryCanHi(Tt, -1.08, 0.08, -0.44, Math.PI / 2);

    // 105mm M68A1 gun: exact start x=1.15, len=2.15 (tip x=3.30), y=0, z=0, with thermal shroud, bore evacuator & muzzle
    const m1GunGeo = makeGunBarrelLathe(THREE, [
      [0.00, 0.082], // recoil sleeve
      [0.32, 0.074],
      [0.34, 0.068],
      [0.46, 0.068],
      [0.50, 0.100], // bore evacuator front/rear tapered collar (centered at 1.15+0.67 = 1.82)
      [0.84, 0.100],
      [0.88, 0.066],
      [2.07, 0.058], // slight taper toward muzzle
      [2.09, 0.068], // muzzle collar
      [2.15, 0.068],
      [2.15, 0.044], // bore rim
    ], 16);
    Tt.add(m1GunGeo, p.steel, 1.15, 0.0, 0);
    // Dark recessed bore face + muzzle reference sensor (MRS) mast
    Tt.cyl(0.044, 0.044, 0.02, p.rubber, 3.29, 0.0, 0, 0, 0, Math.PI / 2, 12);
    Tt.box(0.03, 0.09, 0.022, p.steel, 3.24, 0.08, 0);

    // Commander's CWS cupola with 6 vision blocks + commander + M2 .50 cal MG
    Tt.cyl(0.16, 0.18, 0.14, p.dark, -0.18, 0.22, 0.34, 0, 0, 0, 14);
    addCommanderHi(-0.18, 0.24, 0.34, -1);
    Tt.cyl(0.022, 0.024, 0.44, p.steel, 0.16, 0.34, 0.44, 0, 0, Math.PI / 2, 10);
    Tt.box(0.16, 0.06, 0.055, p.dark, -0.06, 0.34, 0.44);

    // Gunner's Primary Sight (GPS) doghouse with optic glass + Loader's hatch + M240 pintle
    bBox(Tt, 0.26, 0.15, 0.24, p.dark, 0.38, 0.23, 0.34, 0.014, 1, 1, 1);
    Tt.box(0.02, 0.09, 0.16, p.optic, 0.51, 0.23, 0.34);
    addHatch(Tt, -0.15, 0.18, -0.34, 0.15, p.hull, 2);
    // Crosswind sensor mast + whip antennas
    Tt.cyl(0.018, 0.022, 0.24, p.steel, -0.76, 0.29, -0.44, 0, 0, 0, 8);
    Tt.cyl(0.008, 0.012, 0.95, p.steel, -0.78, 0.64, 0.48, 0, 0, 0, 6);

    // M250 6-barrel smoke dischargers + turret side grab rails
    addSmokeBank(Tt, 0.65, 0.10, 0.63, 1, 4, 0.28);
    addSmokeBank(Tt, 0.65, 0.10, -0.63, -1, 4, 0.28);
    addGrabRail(Tt, -0.70, 0.08, 0.61, 0.25, 0.08, 0.61, 0, 0, 0.05);
    addGrabRail(Tt, -0.70, 0.08, -0.61, 0.25, 0.08, -0.61, 0, 0, -0.05);

  /* ==================== 2. M60A3 PATTON (1985) ==================== */
  } else if (type === 'm60') {
    tracksHi(3.00, 0.28, 0.60, 0.26, 0.34, 5);
    roadWheelsHi(6, 0.19, -1.18, 1.18, 0.24, 0.68, 0.15, p.hull);
    returnRollersHi(3, 0.07, -0.85, 0.85, 0.48, 0.68);

    // Main hull tub (beveled)
    bBox(H, 2.55, 0.40, 1.12, p.hull, -0.12, 0.56, 0, 0.028, 4, 2, 2);

    // Distinctive M60A3 cast rounded "boat-hull" nose (smooth-normal lofted beak)
    const noseSegs = 16;
    const noseRings = [];
    const noseLevels = [
      { y: 0.36, rx: 0.44, rz: 0.50 },
      { y: 0.44, rx: 0.52, rz: 0.55 },
      { y: 0.53, rx: 0.57, rz: 0.57 }, // cast beak ridge
      { y: 0.64, rx: 0.50, rz: 0.56 },
      { y: 0.74, rx: 0.34, rz: 0.53 },
      { y: 0.76, rx: 0.22, rz: 0.48 },
    ];
    for (const lv of noseLevels) {
      const ring = [];
      for (let s = 0; s < noseSegs; s++) {
        const a = (s / noseSegs) * Math.PI * 2;
        const ca = Math.cos(a), sa = Math.sin(a);
        // Full rounded ellipsoid in front (+x), flat/slightly tucked behind
        const xOff = ca >= 0 ? ca * lv.rx : ca * 0.28;
        ring.push([1.14 + xOff, lv.y, sa * lv.rz]);
      }
      noseRings.push(ring);
    }
    H.add(makeSmoothLoft(THREE, noseRings, true, true), p.hull, 0, 0, 0);

    // Wide beveled fenders + stowage bins + headlights with brush guards
    bBox(H, 2.92, 0.06, 1.50, p.light, 0, 0.64, 0, 0.015, 4, 1, 2);
    for (const sgn of [1, -1]) {
      bBox(H, 0.95, 0.16, 0.22, p.dark, -0.35, 0.74, sgn * 0.64, 0.014, 2, 1, 1);
      addHeadlight(H, 1.38, 0.72, sgn * 0.62);
    }

    // Driver's hatch + engine deck grilles + spare track blocks + jerry can + rear tow cable
    addHatch(H, 1.12, 0.76, 0.0, 0.14, p.hull, 3);
    bBox(H, 0.70, 0.09, 0.96, p.dark, -1.02, 0.78, 0, 0.014, 1, 1, 1);
    for (let i = 0; i < 3; i++) {
      H.box(0.16, 0.02, 0.84, p.steel, -0.82 - i * 0.20, 0.83, 0);
    }
    addJerryCanHi(H, -1.26, 0.84, 0.56);
    addTrackBlocksHi(H, 1.38, 0.64, 0, 2, 0, 0, -0.45);
    addTowCable(H, [
      [-1.36, 0.68, -0.44],
      [-1.43, 0.58, -0.18],
      [-1.44, 0.54, 0.0],
      [-1.43, 0.58, 0.18],
      [-1.36, 0.68, 0.44],
    ]);

    // ---- M60A3 CAST TURRET (exact pivot tX = 0.08, tY = 0.96) ----
    tX = 0.08; tY = 0.96;
    // Distinctive cast needle-nose / pear-shaped rounded turret (smooth-normal loft, 20 radial x 7 rings)
    const turSegs = 20;
    const turRings = [];
    const turLevels = [
      { y: -0.22, sFront: 0.78, sRear: 0.62, sSide: 0.64 },
      { y: -0.14, sFront: 0.88, sRear: 0.68, sSide: 0.69 },
      { y: -0.02, sFront: 0.90, sRear: 0.70, sSide: 0.68 },
      { y: 0.10,  sFront: 0.82, sRear: 0.66, sSide: 0.62 },
      { y: 0.19,  sFront: 0.66, sRear: 0.56, sSide: 0.52 },
      { y: 0.23,  sFront: 0.44, sRear: 0.42, sSide: 0.36 },
    ];
    for (const lv of turLevels) {
      const ring = [];
      for (let s = 0; s < turSegs; s++) {
        const a = (s / turSegs) * Math.PI * 2;
        const ca = Math.cos(a), sa = Math.sin(a);
        // Elongated pinched nose (+x), full rounded sides, slight bustle overhang (-x)
        const x = ca >= 0 ? ca * lv.sFront : ca * lv.sRear;
        const pinch = ca > 0 ? 1.0 - 0.38 * Math.pow(ca, 1.4) : 1.0 - 0.12 * Math.pow(-ca, 1.5);
        const z = sa * lv.sSide * pinch;
        ring.push([x - 0.02, lv.y, z]);
      }
      turRings.push(ring);
    }
    Tt.add(makeSmoothLoft(THREE, turRings, true, true), p.hull, 0, 0, 0);

    // Canvas mantlet dust cover + gun shield
    bBox(Tt, 0.24, 0.24, 0.36, p.canvas, 0.80, 0.01, 0, 0.022, 1, 1, 1);

    // 105mm M68 gun with thermal shroud, bore evacuator & muzzle (exact start x=0.86, len=2.02, y=0.02)
    const m60GunGeo = makeGunBarrelLathe(THREE, [
      [0.00, 0.080],
      [0.36, 0.072],
      [0.52, 0.070],
      [0.56, 0.102], // bore evacuator centered around 0.86 + 0.72 = 1.58
      [0.88, 0.102],
      [0.92, 0.066],
      [1.94, 0.058],
      [1.96, 0.068],
      [2.02, 0.068],
      [2.02, 0.044],
    ], 16);
    Tt.add(m60GunGeo, p.steel, 0.86, 0.02, 0);
    Tt.cyl(0.044, 0.044, 0.02, p.rubber, 2.87, 0.02, 0, 0, 0, Math.PI / 2, 12);

    // AN/VSS-1 xenon searchlight above mantlet + glass lens + guard frame
    bBox(Tt, 0.28, 0.26, 0.32, p.dark, 0.72, 0.31, 0, 0.016, 1, 1, 1);
    Tt.box(0.03, 0.20, 0.24, p.lens, 0.865, 0.31, 0);

    // Optical/laser rangefinder blisters on both turret sides
    Tt.cyl(0.085, 0.085, 1.34, p.dark, 0.10, 0.08, 0, Math.PI / 2, 0, 0, 12);
    for (const sgn of [1, -1]) {
      Tt.cyl(0.05, 0.05, 0.03, p.optic, 0.15, 0.08, sgn * 0.65, 0, 0, Math.PI / 2, 10);
    }

    // Tall M19 commander's cupola (smooth 16-sided) + vision blocks + commander + M85 .50 cal
    Tt.cyl(0.25, 0.28, 0.22, p.hull, -0.14, 0.32, 0.20, 0, 0, 0, 16);
    addCommanderHi(-0.14, 0.40, 0.20, -1);
    Tt.cyl(0.024, 0.026, 0.42, p.steel, 0.27, 0.38, 0.34, 0, 0, Math.PI / 2, 10);
    // Loader's hatch + crosswind sensor
    addHatch(Tt, -0.14, 0.22, -0.26, 0.14, p.hull, 1);
    Tt.cyl(0.016, 0.020, 0.26, p.steel, -0.46, 0.30, 0.18, 0, 0, 0, 8);

    // M239 smoke dischargers + turret side grab rails
    addSmokeBank(Tt, 0.42, 0.08, 0.56, 1, 4, 0.30);
    addSmokeBank(Tt, 0.42, 0.08, -0.56, -1, 4, 0.30);
    addGrabRail(Tt, -0.54, 0.02, 0.56, 0.18, 0.02, 0.64, 0, 0, 0.055);
    addGrabRail(Tt, -0.54, 0.02, -0.56, 0.18, 0.02, -0.64, 0, 0, -0.055);

    // Tubular bustle rack with camo net & bedroll
    Tt.box(0.42, 0.04, 0.88, p.dark, -0.80, -0.05, 0);
    Tt.box(0.035, 0.20, 0.88, p.dark, -1.00, 0.04, 0);
    for (const sgn of [1, -1]) {
      Tt.cyl(0.015, 0.015, 0.44, p.steel, -0.80, 0.13, sgn * 0.43, 0, 0, Math.PI / 2, 6);
    }
    Tt.cyl(0.11, 0.12, 0.64, p.camoNet, -0.82, 0.08, 0.08, Math.PI / 2, 0, 0, 12);
    addBedrollHi(Tt, -0.82, 0.18, -0.26, 0.34, 0.07);

  /* ==================== 3. M3 BRADLEY CFV (1985) ==================== */
  } else if (type === 'bradley') {
    tracksHi(2.80, 0.28, 0.56, 0.26, 0.32, 5);
    roadWheelsHi(6, 0.17, -1.08, 1.08, 0.22, 0.65, 0.14, p.hull);

    // Tall, sloped Bradley hull profile (beveled aluminum/spaced laminate armour)
    const bradHullPts = [
      [-1.39, 0.39],
      [1.22, 0.38],
      [1.62, 0.52], // lower/upper glacis beak
      [0.94, 1.01], // tall sloped glacis to roof
      [-1.39, 1.01],
    ];
    bProf(H, bradHullPts, 1.18, p.hull, 0, 0, 0, 0.026, 3);

    // Trim vane folded on nose + spare track blocks + armored headlight housings
    bBox(H, 0.05, 0.16, 1.10, p.dark, 1.48, 0.64, 0, 0.010, 1, 1, 1, 0, 0, -0.60);
    addTrackBlocksHi(H, 1.38, 0.72, 0, 2, 0, 0, -0.52);
    for (const sgn of [1, -1]) {
      // Spaced side skirts (beveled)
      bBox(H, 2.74, 0.26, 0.07, p.light, 0, 0.48, sgn * 0.76, 0.014, 4, 1, 1);
      addHeadlight(H, 1.36, 0.80, sgn * 0.50);
    }

    // Rear troop ramp + door + firing port detail + engine grille + driver hatch
    bBox(H, 0.08, 0.54, 0.94, p.dark, -1.41, 0.68, 0, 0.014, 1, 1, 1);
    H.box(0.03, 0.38, 0.36, p.hull, -1.45, 0.65, 0.16);
    bBox(H, 0.55, 0.045, 0.48, p.dark, 0.78, 1.02, 0.30, 0.010, 1, 1, 1);
    addHatch(H, 0.74, 1.01, -0.32, 0.13, p.hull, 3);
    // Side stowage + tow cable on rear
    addBedrollHi(H, -0.78, 0.98, 0.64, 0.54, 0.075, Math.PI / 2);
    addJerryCanHi(H, -1.25, 0.86, 0.56);
    addTowCable(H, [
      [-1.42, 0.96, -0.44],
      [-1.46, 0.92, 0.0],
      [-1.42, 0.96, 0.44],
    ]);

    // ---- M3 BRADLEY TURRET (exact pivot tX = 0.08, tY = 1.15) ----
    tX = 0.08; tY = 1.15;
    // Beveled angular Bradley turret offset slightly to +z (0.06) to balance TOW box on -z
    const bradTurPts = [
      [-0.50, -0.17],
      [0.64, -0.17],
      [0.76, -0.04],
      [0.48, 0.17],
      [-0.50, 0.17],
    ];
    bProf(Tt, bradTurPts, 0.86, p.hull, 0, 0, 0.06, 0.022, 2);
    // Turret rear stowage basket
    Tt.box(0.24, 0.035, 0.78, p.dark, -0.62, -0.06, 0.06);
    Tt.box(0.03, 0.16, 0.78, p.dark, -0.73, 0.02, 0.06);

    // 25mm M242 Bushmaster chain gun (exact start x=0.66, len=1.32 -> tip 1.98, y=0.02, z=0.06)
    const bradGunGeo = makeGunBarrelLathe(THREE, [
      [0.00, 0.064], // mantlet shroud
      [0.24, 0.056],
      [0.26, 0.044], // barrel
      [1.16, 0.034],
      [1.18, 0.048], // flash suppressor / muzzle brake
      [1.32, 0.048],
      [1.32, 0.024],
    ], 14);
    Tt.add(bradGunGeo, p.steel, 0.66, 0.02, 0.06);
    Tt.cyl(0.024, 0.024, 0.02, p.rubber, 1.97, 0.02, 0.06, 0, 0, Math.PI / 2, 10);

    // 2-tube TOW armored launcher box on turret LEFT (-z) with twin launch tubes & pivot arm
    bBox(Tt, 0.68, 0.28, 0.30, p.dark, -0.02, 0.08, -0.56, 0.016, 2, 1, 1);
    Tt.cyl(0.056, 0.056, 0.72, p.steel, 0.02, 0.14, -0.50, 0, 0, Math.PI / 2, 12);
    Tt.cyl(0.056, 0.056, 0.72, p.steel, 0.02, 0.14, -0.62, 0, 0, Math.PI / 2, 12);
    Tt.box(0.14, 0.14, 0.16, p.steel, -0.08, 0.06, -0.39);

    // Integrated Sight Unit (ISU) thermal hood + glass lens + hatches + commander + smoke dischargers
    bBox(Tt, 0.24, 0.17, 0.22, p.dark, 0.22, 0.24, 0.32, 0.012, 1, 1, 1);
    Tt.box(0.02, 0.10, 0.15, p.optic, 0.34, 0.24, 0.32);
    Tt.cyl(0.14, 0.15, 0.10, p.dark, -0.20, 0.21, 0.26, 0, 0, 0, 14);
    addCommanderHi(-0.20, 0.22, 0.26, -1);
    addHatch(Tt, -0.18, 0.17, -0.16, 0.12, p.hull, 2);
    addSmokeBank(Tt, 0.56, 0.02, 0.46, 1, 4, 0.18);
    addSmokeBank(Tt, 0.56, 0.02, -0.34, -1, 4, 0.18);
    addGrabRail(Tt, -0.42, 0.08, 0.50, 0.26, 0.08, 0.50, 0, 0, 0.045);

  /* ==================== 4. T-72A (1985) ==================== */
  } else if (type === 't72') {
    tracksHi(2.96, 0.25, 0.58, 0.24, 0.34, 5);
    roadWheelsHi(6, 0.22, -1.14, 1.14, 0.26, 0.67, 0.15, p.hull);

    // Low-slung beveled T-72 hull with steep composite glacis & splash board
    const t72HullPts = [
      [-1.37, 0.33],
      [1.36, 0.33],
      [1.79, 0.45], // sharp nose beak
      [1.08, 0.63], // steep 68-deg upper glacis
      [-1.37, 0.63],
    ];
    bProf(H, t72HullPts, 1.12, p.hull, 0, 0, 0, 0.024, 3);

    // Rubberized side skirts (5 segmented flaps per side) + fender fuel tanks + headlights
    for (const sgn of [1, -1]) {
      for (let i = 0; i < 5; i++) {
        bBox(H, 0.50, 0.24, 0.055, p.rubber, 1.08 - i * 0.51, 0.42, sgn * 0.78, 0.008, 1, 1, 1);
      }
      // Fender-mounted stowage / external fuel cells
      bBox(H, 0.72, 0.11, 0.20, p.dark, 0.34, 0.63, sgn * 0.64, 0.010, 1, 1, 1);
      addHeadlight(H, 1.46, 0.60, sgn * 0.52);
    }

    // V-shaped wave/splash board on glacis + spare track blocks + driver periscope
    H.box(0.06, 0.09, 1.02, p.dark, 1.56, 0.56, 0, 0, 0, -0.58);
    addTrackBlocksHi(H, 1.24, 0.61, 0, 3, 0, 0, -0.35);
    H.box(0.08, 0.05, 0.12, p.dark, 0.94, 0.65, 0);
    H.box(0.02, 0.03, 0.09, p.optic, 0.98, 0.65, 0);

    // Engine deck radiator grille + rear external fuel drums (14-sided) + unditching log + tow cables
    bBox(H, 0.76, 0.055, 0.96, p.dark, -0.96, 0.65, 0, 0.010, 1, 1, 1);
    for (let i = 0; i < 4; i++) {
      H.box(0.14, 0.018, 0.86, p.steel, -0.68 - i * 0.18, 0.685, 0);
    }
    for (const sgn of [1, -1]) {
      H.cyl(0.16, 0.16, 0.56, p.dark, -1.48, 0.64, sgn * 0.32, Math.PI / 2, 0, 0, 14);
      // Drum reinforcement ribs
      H.cyl(0.168, 0.168, 0.03, p.steel, -1.48, 0.64, sgn * 0.18, Math.PI / 2, 0, 0, 12);
      H.cyl(0.168, 0.168, 0.03, p.steel, -1.48, 0.64, sgn * 0.46, Math.PI / 2, 0, 0, 12);
    }
    // Unditching log + steel retaining straps
    H.cyl(0.105, 0.105, 1.38, p.wood, -1.56, 0.42, 0, Math.PI / 2, 0, 0, 12);
    H.box(0.04, 0.22, 0.06, p.steel, -1.56, 0.42, 0.42);
    H.box(0.04, 0.22, 0.06, p.steel, -1.56, 0.42, -0.42);
    // Draped tow cable along hull rear/side
    addTowCable(H, [
      [1.48, 0.58, -0.58],
      [0.80, 0.65, -0.68],
      [-0.30, 0.66, -0.68],
      [-1.28, 0.64, -0.58],
    ]);

    // ---- T-72A DOMED CAST TURRET (exact pivot tX = 0.08, tY = 0.63) ----
    tX = 0.08; tY = 0.63;
    // Smooth-normal cast "frying pan" dome with thicker T-72A composite front cheek bulges (24 radial x 8 rings)
    const dSegs = 24;
    const dRings = [];
    const nLat = 8;
    for (let r = 0; r < nLat; r++) {
      const t = r / (nLat - 1); // 0 = base, 1 = crown
      const phi = t * (Math.PI * 0.48); // 0..86 deg
      const cosP = Math.cos(phi);
      const sinP = Math.sin(phi);
      // Slight undercut right at the turret ring
      const undercut = r === 0 ? 0.94 : 1.0;
      const y = sinP * 0.375;
      const ring = [];
      for (let s = 0; s < dSegs; s++) {
        const a = (s / dSegs) * Math.PI * 2;
        const ca = Math.cos(a), sa = Math.sin(a);
        // Subtle T-72A composite cheek bulges at front-left / front-right (~±40 deg)
        const cheekBulge = (ca > 0.15) ? 1.0 + 0.09 * Math.sin(Math.min(1, ca) * Math.PI) * Math.pow(Math.abs(sa), 0.7) * cosP : 1.0;
        const rx = 0.72 * cosP * undercut * cheekBulge;
        const rz = 0.65 * cosP * undercut * cheekBulge;
        ring.push([ca * rx, y, sa * rz]);
      }
      dRings.push(ring);
    }
    Tt.add(makeSmoothLoft(THREE, dRings, true, true), p.hull, 0, 0, 0);

    // Gun mantlet collar
    bBox(Tt, 0.22, 0.18, 0.26, p.dark, 0.62, 0.12, 0, 0.015, 1, 1, 1);

    // 125mm 2A46 smoothbore gun with thermal sleeve, bore evacuator & muzzle (exact start x=0.54, len=2.38 -> tip 2.92, y=0.12)
    const t72GunGeo = makeGunBarrelLathe(THREE, [
      [0.00, 0.082],
      [0.36, 0.074],
      [0.90, 0.068],
      [0.94, 0.100], // bore evacuator centered at 0.54 + 1.08 = 1.62
      [1.22, 0.100],
      [1.26, 0.066],
      [2.30, 0.056],
      [2.32, 0.066], // muzzle collar
      [2.38, 0.066],
      [2.38, 0.044],
    ], 16);
    Tt.add(t72GunGeo, p.steel, 0.54, 0.12, 0);
    Tt.cyl(0.044, 0.044, 0.02, p.rubber, 2.91, 0.12, 0, 0, 0, Math.PI / 2, 12);

    // Luna L-2AG IR searchlight on right of gun + gunner TPD-K1 sight hood
    bBox(Tt, 0.22, 0.19, 0.18, p.dark, 0.50, 0.28, 0.32, 0.014, 1, 1, 1);
    Tt.cyl(0.065, 0.065, 0.02, p.optic, 0.615, 0.28, 0.32, 0, 0, Math.PI / 2, 12);
    bBox(Tt, 0.16, 0.12, 0.14, p.dark, 0.36, 0.31, -0.22, 0.010, 1, 1, 1);
    Tt.box(0.02, 0.07, 0.10, p.optic, 0.445, 0.31, -0.22);

    // Commander cupola + Soviet commander in TSh-4 helmet + NSVT 12.7mm AA MG + gunner hatch
    Tt.cyl(0.15, 0.17, 0.11, p.dark, -0.06, 0.34, 0.22, 0, 0, 0, 14);
    addCommanderHi(-0.06, 0.35, 0.22, -1);
    Tt.cyl(0.022, 0.024, 0.46, p.steel, 0.27, 0.46, 0.32, 0, 0, Math.PI / 2, 10);
    addHatch(Tt, -0.06, 0.34, -0.24, 0.14, p.hull, 2);

    // 81mm 902B Tucha smoke discharger banks on turret front cheeks + grab rails
    addSmokeBank(Tt, 0.48, 0.14, 0.54, 1, 4, 0.32);
    addSmokeBank(Tt, 0.48, 0.14, -0.54, -1, 4, 0.32);
    addGrabRail(Tt, -0.44, 0.14, 0.58, 0.12, 0.14, 0.64, 0, 0, 0.045);
    addGrabRail(Tt, -0.44, 0.14, -0.58, 0.12, 0.14, -0.64, 0, 0, -0.045);

    // Rear snorkel tube + side stowage box + bedroll + white bort numbers + air-rec band
    Tt.cyl(0.05, 0.05, 0.92, p.dark, -0.58, 0.22, 0, Math.PI / 2, 0, 0, 10);
    bBox(Tt, 0.36, 0.16, 0.18, p.dark, -0.26, 0.16, -0.60, 0.012, 1, 1, 1);
    addBedrollHi(Tt, -0.52, 0.28, -0.20, 0.42, 0.07);
    addBortNumber(SU_BORT.t72, 0.06, 0.14, 0.66, 0.15, 0.085);
    addAirRecMark(Tt, 'band', 0.12, 0.38, 0, 0.64);

  /* ==================== 5. BMP-1 (1985) ==================== */
  } else if (type === 'bmp') {
    tracksHi(2.78, 0.24, 0.56, 0.22, 0.30, 5);
    roadWheelsHi(6, 0.18, -1.08, 1.08, 0.21, 0.64, 0.14, p.hull);

    // Long, low, sharply pointed amphibious BMP-1 hull profile (beveled)
    const bmpHullPts = [
      [-1.40, 0.32],
      [1.22, 0.30],
      [1.77, 0.44], // razor-sharp amphibious bow
      [0.64, 0.72], // long steeply sloped ribbed glacis
      [-1.40, 0.72],
    ];
    bProf(H, bmpHullPts, 1.14, p.hull, 0, 0, 0, 0.022, 3);

    // Ribbed amphibious glacis engine cover + trim vane + headlights
    for (let i = 0; i < 4; i++) {
      H.box(0.05, 0.032, 1.02, p.dark, 0.80 + i * 0.24, 0.63 - i * 0.058, 0, 0, 0, -0.25);
    }
    H.box(0.04, 0.10, 1.06, p.dark, 1.72, 0.49, 0, 0, 0, -0.45);
    for (const sgn of [1, -1]) {
      addHeadlight(H, 1.48, 0.54, sgn * 0.46);
    }

    // Driver & commander hull hatches on left front + 4 rear troop roof hatches
    addHatch(H, 0.52, 0.72, -0.32, 0.12, p.hull, 2);
    for (let i = 0; i < 2; i++) {
      bBox(H, 0.32, 0.045, 0.36, p.dark, -0.62 - i * 0.44, 0.74, 0.26, 0.008, 1, 1, 1);
      bBox(H, 0.32, 0.045, 0.36, p.dark, -0.62 - i * 0.44, 0.74, -0.26, 0.008, 1, 1, 1);
    }

    // Twin rear fuel-cell troop doors + firing ports along hull sides + grab rails + tow cable
    bBox(H, 0.06, 0.34, 0.44, p.dark, -1.41, 0.52, 0.24, 0.010, 1, 1, 1);
    bBox(H, 0.06, 0.34, 0.44, p.dark, -1.41, 0.52, -0.24, 0.010, 1, 1, 1);
    for (const sgn of [1, -1]) {
      for (let i = 0; i < 3; i++) {
        H.cyl(0.028, 0.032, 0.04, p.steel, -0.46 - i * 0.34, 0.56, sgn * 0.58, Math.PI / 2, 0, 0, 8);
      }
      addGrabRail(H, -1.24, 0.64, sgn * 0.57, -0.36, 0.64, sgn * 0.57, 0, 0, sgn * 0.04);
    }
    addBedrollHi(H, -0.92, 0.78, 0, 0.72, 0.075);
    addJerryCanHi(H, -1.26, 0.68, 0.48);
    addAirRecMark(H, 'cross', -0.42, 0.74, 0, 0.48);
    addTowCable(H, [
      [-1.38, 0.68, -0.46],
      [-1.44, 0.62, 0.0],
      [-1.38, 0.68, 0.46],
    ]);

    // ---- BMP-1 CONICAL TURRET (exact pivot tX = 0.06, tY = 0.72) ----
    tX = 0.06; tY = 0.72;
    // Smooth 24-sided beveled truncated cone
    const bmpTurLathe = new THREE.LatheGeometry([
      new THREE.Vector2(0.002, 0.00),
      new THREE.Vector2(0.44, 0.00),
      new THREE.Vector2(0.43, 0.02),
      new THREE.Vector2(0.30, 0.22),
      new THREE.Vector2(0.28, 0.24),
      new THREE.Vector2(0.002, 0.24),
    ], 24);
    bmpTurLathe.computeVertexNormals();
    Tt.add(bmpTurLathe, p.hull, 0, 0, 0);

    // Armored mantlet housing
    bBox(Tt, 0.22, 0.14, 0.20, p.dark, 0.32, 0.13, 0, 0.012, 1, 1, 1);

    // 73mm 2A28 Grom low-pressure gun (exact start x=0.32, len=1.12 -> tip 1.44, y=0.14, z=0)
    const bmpGunGeo = makeGunBarrelLathe(THREE, [
      [0.00, 0.066],
      [0.24, 0.060],
      [0.26, 0.055],
      [1.04, 0.048],
      [1.06, 0.058], // muzzle rim
      [1.12, 0.058],
      [1.12, 0.036],
    ], 16);
    Tt.add(bmpGunGeo, p.steel, 0.32, 0.14, 0);
    Tt.cyl(0.036, 0.036, 0.02, p.rubber, 1.43, 0.14, 0, 0, 0, Math.PI / 2, 10);

    // AT-3 Sagger (9M14 Malyutka) launch rail + finned missile above barrel
    Tt.box(0.46, 0.042, 0.055, p.steel, 0.50, 0.275, 0);
    Tt.cyl(0.016, 0.048, 0.12, p.dark, 0.77, 0.34, 0, 0, 0, -Math.PI / 2, 10); // missile nosecone
    Tt.cyl(0.048, 0.048, 0.28, p.dark, 0.57, 0.34, 0, 0, 0, Math.PI / 2, 10);  // missile body
    Tt.box(0.10, 0.14, 0.014, p.steel, 0.46, 0.34, 0); // vertical fins
    Tt.box(0.10, 0.014, 0.14, p.steel, 0.46, 0.34, 0); // horizontal fins

    // OU-3GA2 IR searchlight + periscopes + smoke dischargers + commander in open hatch + bort number
    Tt.cyl(0.052, 0.056, 0.09, p.dark, 0.22, 0.28, 0.20, 0, 0, Math.PI / 2, 10);
    Tt.cyl(0.042, 0.042, 0.015, p.optic, 0.268, 0.28, 0.20, 0, 0, Math.PI / 2, 10);
    addSmokeBank(Tt, -0.26, 0.14, 0.34, 1, 3, 0.35);
    addSmokeBank(Tt, -0.26, 0.14, -0.34, -1, 3, 0.35);
    addCommanderHi(-0.08, 0.20, 0, -1);
    addBortNumber(SU_BORT.bmp, 0, 0.11, 0.39, 0.13, 0.07);
  }

  const hull = H.mesh().geometry;
  const turret = Tt.geos.length ? Tt.mesh().geometry : null;

  applyCamoAndAO(THREE, hull, { side, type, isTurret: false, hullColor: p.hull, lightColor: p.light });
  if (turret) {
    applyCamoAndAO(THREE, turret, { side, type, isTurret: true, hullColor: p.hull, lightColor: p.light });
  }

  return { hull, turret, tX, tY };
}
