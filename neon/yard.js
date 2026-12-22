/* ============================================================
   Neon Campaign Job 3: Repair Yard Geometry (Autumn Forge, Hof Gap 1985)
   Export:
     buildYardGeo(THREE, name) -> BufferGeometry (position, normal, color; ground y = 0, facing +x)

   Scale: matched to M1 Abrams in neon/vehicles.js (3.2 units long; ~0.404 u/m).
   M88A1 real length 8.27 m -> ~3.32 units hull (shorter than M60A3 with gun forward).

   Supported names & triangle ceilings:
     m88          (<= 2,500)  M88A1 ARV with A-frame boom raised & spade down
     m88_tow      (<= 2,500)  M88A1 ARV with boom stowed & V tow bar extended
     gp_medium    (<=   300)  US Army GP Medium tent
     camo_net     (<=   400)  Camouflage net on poles, 6 units wide
     fuel_pod     (<=   200)  Fuel truck tank pod on ground skid
     ammo_crates  (<=   200)  Stacked wooden ammo crates on pallet
     engine_stand (<=   500)  AVDS-1790 tank power pack on maintenance stand
     lamp_pole    (<=    80)  Field yard work-light pole
   ============================================================ */

const PAL = {
  hull:     0x4d5837,
  hullLt:   0x606b46,
  hullDk:   0x343c25,
  brown:    0x5c4731,
  tan:      0x867855,
  track:    0x23251e,
  rubber:   0x1b1d18,
  steel:    0x383c36,
  steelLt:  0x5f645d,
  cable:    0x2a2d28,
  canvas:   0x585d40,
  canvasDk: 0x3e432d,
  wood:     0x7a5c3a,
  woodDk:   0x543d25,
  crate:    0x4a5436,
  standRed: 0x8f3424,
  lampGlow: 0xf7e6a8,
  hazard:   0xc99c2e,
};

class YardBuilder {
  constructor(THREE) {
    this.THREE = THREE;
    this.geos = [];
  }

  add(geo, col, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
    const THREE = this.THREE;
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    const m = new THREE.Matrix4().compose(
      new THREE.Vector3(x, y, z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)),
      new THREE.Vector3(sx, sy, sz)
    );
    g.applyMatrix4(m);
    if (!g.attributes.normal) g.computeVertexNormals();
    const c = col instanceof THREE.Color ? col : new THREE.Color(col);
    const pos = g.attributes.position;
    const norm = g.attributes.normal;
    const n = pos.count;
    const arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const py = pos.getY(i);
      const ny = norm.getY(i);
      let ao = 0.93 + 0.08 * ny;
      if (py < 0.16) ao *= 0.80 + 0.20 * Math.max(0, py / 0.16);
      arr[i * 3]     = Math.min(1, c.r * ao);
      arr[i * 3 + 1] = Math.min(1, c.g * ao);
      arr[i * 3 + 2] = Math.min(1, c.b * ao);
    }
    g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    if (g.attributes.uv) g.deleteAttribute('uv');
    this.geos.push(g);
    return this;
  }

  box(l, h, w, col, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    return this.add(new this.THREE.BoxGeometry(l, h, w), col, x, y, z, rx, ry, rz);
  }

  cyl(r1, r2, len, col, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, seg = 8) {
    return this.add(new this.THREE.CylinderGeometry(r1, r2, len, seg), col, x, y, z, rx, ry, rz);
  }

  // Beam between two 3D points (x0,y0,z0) and (x1,y1,z1)
  strut(x0, y0, z0, x1, y1, z1, thickness, col, isCyl = false, seg = 6) {
    const THREE = this.THREE;
    const a = new THREE.Vector3(x0, y0, z0);
    const b = new THREE.Vector3(x1, y1, z1);
    const dir = new THREE.Vector3().subVectors(b, a);
    const len = dir.length();
    if (len < 1e-5) return this;
    const mid = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    const e = new THREE.Euler().setFromQuaternion(q);
    if (isCyl) {
      return this.cyl(thickness * 0.5, thickness * 0.5, len, col, mid.x, mid.y, mid.z, e.x, e.y, e.z, seg);
    }
    return this.box(thickness, len, thickness, col, mid.x, mid.y, mid.z, e.x, e.y, e.z);
  }

  wedge(l, h, w, topLen, topShiftX, col, x = 0, y = 0, z = 0) {
    const THREE = this.THREE;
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
    return this.add(geo, col, x, y, z);
  }

  build() {
    const THREE = this.THREE;
    let total = 0;
    for (const g of this.geos) total += g.attributes.position.count;
    const P = new Float32Array(total * 3);
    const N = new Float32Array(total * 3);
    const C = new Float32Array(total * 3);
    let o = 0;
    for (const g of this.geos) {
      P.set(g.attributes.position.array, o * 3);
      N.set(g.attributes.normal.array, o * 3);
      C.set(g.attributes.color.array, o * 3);
      o += g.attributes.position.count;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(P, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(N, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(C, 3));
    return geo;
  }
}

// Shared M88A1 Armored Recovery Vehicle chassis & superstructure
// Real M88A1: 8.27 m L x 3.43 m W x 3.12 m H -> ~3.30 u L x 1.48 u W x 1.28 u H
function buildM88Base(B, spadeDown) {
  const trackLen = 2.95;
  const trackZ = 0.56;
  const trackY = 0.27;

  // Tracks, 6 road wheels + 3 return rollers per side (M48/M60 running gear)
  for (const sgn of [1, -1]) {
    const z = trackZ * sgn;
    // Lower & upper track runs
    B.box(trackLen - 0.14, 0.055, 0.34, PAL.track, 0, 0.03, z);
    B.box(trackLen - 0.24, 0.22, 0.16, PAL.track, 0, trackY, z - sgn * 0.06);
    B.box(trackLen - 0.18, 0.05, 0.34, PAL.track, 0, 0.48, z);
    // Front idler & rear drive sprocket
    B.cyl(0.18, 0.18, 0.32, PAL.track,  1.42, 0.33, z, Math.PI / 2, 0, 0, 8);
    B.cyl(0.12, 0.12, 0.35, PAL.steel,  1.42, 0.33, z, Math.PI / 2, 0, 0, 6);
    B.cyl(0.19, 0.19, 0.32, PAL.track, -1.42, 0.33, z, Math.PI / 2, 0, 0, 8);
    B.cyl(0.14, 0.14, 0.36, PAL.steel, -1.42, 0.33, z, Math.PI / 2, 0, 0, 6);
    // 6 road wheels
    for (let i = 0; i < 6; i++) {
      const wx = -1.12 + (2.24 * i) / 5;
      B.cyl(0.185, 0.185, 0.15, PAL.rubber, wx, 0.215, z + sgn * 0.06, Math.PI / 2, 0, 0, 8);
      B.cyl(0.115, 0.115, 0.17, PAL.hull,   wx, 0.215, z + sgn * 0.06, Math.PI / 2, 0, 0, 6);
    }
    // 3 return rollers
    for (let i = 0; i < 3; i++) {
      const rx = -0.82 + 0.82 * i;
      B.cyl(0.065, 0.065, 0.12, PAL.rubber, rx, 0.45, z + sgn * 0.06, Math.PI / 2, 0, 0, 6);
    }
    // Fender & side stowage bins
    B.box(3.04, 0.05, 0.38, PAL.hullDk, 0, 0.56, z);
    B.box(1.10, 0.16, 0.20, PAL.hullDk, -0.58, 0.66, z + sgn * 0.02);
  }

  // Lower hull tub & sloped front glacis
  B.box(2.70, 0.34, 1.06, PAL.hull, -0.10, 0.46, 0);
  B.wedge(0.70, 0.34, 1.06, 0.24, -0.22, PAL.hull, 1.38, 0.46, 0);

  // Tall boxy M88A1 armored casemate / crew compartment (forward-mid)
  B.wedge(1.88, 0.64, 1.24, 1.44, -0.12, PAL.hull, 0.36, 0.94, 0);
  // Subtle camo tone patch on casemate sides
  B.box(0.72, 0.42, 1.26, PAL.brown, 0.22, 0.92, 0);
  B.box(0.46, 0.30, 1.26, PAL.hullLt, -0.20, 0.88, 0);

  // Rear engine deck, raised exhaust grille & tow cable stowage
  B.box(1.16, 0.30, 1.14, PAL.hull, -0.96, 0.78, 0);
  B.box(0.84, 0.06, 0.94, PAL.hullDk, -0.98, 0.95, 0);
  B.box(0.18, 0.18, 0.98, PAL.steel, -1.48, 0.80, 0);
  // Twin auxiliary fuel/oil drums & rear recovery shackles
  B.cyl(0.12, 0.12, 0.32, PAL.hullDk, -1.42, 0.96, 0.34, 0, 0, Math.PI / 2, 7);
  B.cyl(0.12, 0.12, 0.32, PAL.hullDk, -1.42, 0.96, -0.34, 0, 0, Math.PI / 2, 7);

  // Commander's cupola & M2HB .50 cal on roof
  B.cyl(0.22, 0.24, 0.18, PAL.hullDk, 0.46, 1.33, 0.22, 0, 0, 0, 8);
  B.box(0.18, 0.08, 0.08, PAL.steel, 0.62, 1.44, 0.22);
  B.cyl(0.022, 0.022, 0.46, PAL.steel, 0.92, 1.44, 0.22, 0, 0, Math.PI / 2, 6);
  // Driver/mechanic roof hatches & spare track pads on glacis
  B.cyl(0.17, 0.17, 0.06, PAL.hullDk, 0.44, 1.28, -0.28, 0, 0, 0, 8);
  B.box(0.24, 0.14, 0.48, PAL.track, 1.18, 0.82, 0, 0, 0, -0.68);
  // Headlights
  B.box(0.10, 0.09, 0.12, PAL.lampGlow, 1.40, 0.68, 0.46);
  B.box(0.10, 0.09, 0.12, PAL.lampGlow, 1.40, 0.68, -0.46);

  // Front hydraulic dozer / stabilizing spade
  if (spadeDown) {
    // Anchored firmly on ground y = 0 ahead of front hull
    B.box(0.12, 0.44, 1.48, PAL.hullDk, 1.84, 0.22, 0, 0, 0, 0.22);
    B.box(0.14, 0.08, 1.50, PAL.steel,  1.88, 0.04, 0);
    // Hydraulic push arms & cylinders
    B.strut(1.25, 0.34,  0.48, 1.80, 0.18,  0.48, 0.09, PAL.steel);
    B.strut(1.25, 0.34, -0.48, 1.80, 0.18, -0.48, 0.09, PAL.steel);
    B.strut(1.28, 0.56,  0.48, 1.80, 0.34,  0.48, 0.06, PAL.steelLt, true, 6);
    B.strut(1.28, 0.56, -0.48, 1.80, 0.34, -0.48, 0.06, PAL.steelLt, true, 6);
  } else {
    // Raised in travel position
    B.box(0.12, 0.42, 1.48, PAL.hullDk, 1.80, 0.50, 0, 0, 0, -0.18);
    B.box(0.14, 0.08, 1.50, PAL.steel,  1.83, 0.31, 0);
    B.strut(1.25, 0.38,  0.48, 1.76, 0.44,  0.48, 0.09, PAL.steel);
    B.strut(1.25, 0.38, -0.48, 1.76, 0.44, -0.48, 0.09, PAL.steel);
  }
}

function buildM88(THREE, raised) {
  const B = new YardBuilder(THREE);
  buildM88Base(B, raised);

  if (raised) {
    // A-frame boom pivoted near front-lower casemate sides, raised forward & high (+x)
    const apexX = 2.86, apexY = 3.05;
    // Left & right main A-frame box beams
    B.strut(0.95, 0.72,  0.66, apexX, apexY,  0.14, 0.12, PAL.hullLt);
    B.strut(0.95, 0.72, -0.66, apexX, apexY, -0.14, 0.12, PAL.hullLt);
    // Cross-braces on the A-frame
    B.strut(1.65, 1.58,  0.46, 1.65, 1.58, -0.46, 0.07, PAL.hullDk);
    B.strut(2.26, 2.32,  0.29, 2.26, 2.32, -0.29, 0.07, PAL.hullDk);
    B.box(0.24, 0.18, 0.42, PAL.steel, apexX, apexY, 0);
    // Stay / back-brace cables & hydraulic luffing cylinders to rear casemate
    B.strut(-0.42, 1.24,  0.52, apexX - 0.18, apexY - 0.15,  0.16, 0.032, PAL.cable, true, 5);
    B.strut(-0.42, 1.24, -0.52, apexX - 0.18, apexY - 0.15, -0.16, 0.032, PAL.cable, true, 5);
    B.strut(0.75, 1.12,  0.62, 1.62, 1.54,  0.46, 0.075, PAL.steelLt, true, 6);
    B.strut(0.75, 1.12, -0.62, 1.62, 1.54, -0.46, 0.075, PAL.steelLt, true, 6);
    // Pulley sheave, twin hoist cables & heavy lifting hook block hanging down
    B.cyl(0.11, 0.11, 0.22, PAL.steelLt, apexX + 0.04, apexY - 0.14, 0, Math.PI / 2, 0, 0, 7);
    B.strut(apexX + 0.04, apexY - 0.14,  0.05, apexX + 0.04, 1.68,  0.05, 0.026, PAL.cable, true, 5);
    B.strut(apexX + 0.04, apexY - 0.14, -0.05, apexX + 0.04, 1.68, -0.05, 0.026, PAL.cable, true, 5);
    // Hook block (yellow/black hazard stripe) + steel hook
    B.box(0.20, 0.24, 0.18, PAL.hazard, apexX + 0.04, 1.62, 0);
    B.box(0.08, 0.18, 0.08, PAL.steel,  apexX + 0.04, 1.44, 0);
    B.box(0.16, 0.07, 0.08, PAL.steel,  apexX + 0.08, 1.35, 0);
  } else {
    // Boom stowed flat back along roof toward rear (-x)
    const apexX = -1.48, apexY = 1.48;
    B.strut(0.95, 0.72,  0.66, apexX, apexY,  0.16, 0.11, PAL.hullLt);
    B.strut(0.95, 0.72, -0.66, apexX, apexY, -0.16, 0.11, PAL.hullLt);
    B.strut(-0.55, 1.22,  0.34, -0.55, 1.22, -0.34, 0.06, PAL.hullDk);
    B.box(0.22, 0.16, 0.40, PAL.steel, apexX, apexY, 0);
    // Heavy V-shaped rigid steel tow bar extended forward (+x)
    const tipX = 3.18, tipY = 0.42;
    B.strut(1.76, 0.40,  0.46, tipX, tipY, 0, 0.085, PAL.steel, true, 6);
    B.strut(1.76, 0.40, -0.46, tipX, tipY, 0, 0.085, PAL.steel, true, 6);
    B.strut(2.40, 0.41,  0.24, 2.40, 0.41, -0.24, 0.055, PAL.steelLt, true, 6);
    // Tow pintle ring at tip
    B.cyl(0.09, 0.09, 0.06, PAL.hazard, tipX + 0.06, tipY, 0, 0, 0, 0, 8);
  }

  return B.build();
}

// GP Medium tent: ~3.8 u long x 2.0 u wide x 1.38 u ridge height, olive canvas, open front
function buildGpMedium(THREE) {
  const B = new YardBuilder(THREE);
  const L = 3.8, W = 2.0, wallH = 0.78, ridgeH = 1.38;
  const hL = L / 2, hW = W / 2;

  // Dark interior floor & back wall
  B.box(L - 0.12, 0.04, W - 0.12, PAL.canvasDk, 0, 0.02, 0);
  // Left & right canvas side walls
  B.box(L, wallH, 0.07, PAL.canvas, 0, wallH / 2,  hW - 0.04);
  B.box(L, wallH, 0.07, PAL.canvas, 0, wallH / 2, -hW + 0.04);
  // Rear wall & front doorway flaps (facing +x)
  B.box(0.07, wallH, W, PAL.canvasDk, -hL + 0.04, wallH / 2, 0);
  B.box(0.07, wallH, 0.56, PAL.canvas, hL - 0.04, wallH / 2,  hW - 0.30);
  B.box(0.07, wallH, 0.56, PAL.canvas, hL - 0.04, wallH / 2, -hW + 0.30);

  // Pitched canvas roof (two sloped panels + gable triangles)
  const slopeW = Math.hypot(hW + 0.08, ridgeH - wallH);
  const slopeAng = Math.atan2(ridgeH - wallH, hW + 0.08);
  const midY = (wallH + ridgeH) / 2 + 0.02;
  B.box(L + 0.14, 0.06, slopeW, PAL.hullLt, 0, midY,  (hW + 0.04) / 2,  slopeAng, 0, 0);
  B.box(L + 0.14, 0.06, slopeW, PAL.canvas, 0, midY, -(hW + 0.04) / 2, -slopeAng, 0, 0);
  // Ridge pole cap & vent chimney
  B.box(L + 0.18, 0.07, 0.10, PAL.canvasDk, 0, ridgeH + 0.02, 0);
  B.cyl(0.06, 0.06, 0.34, PAL.steel, -0.7, ridgeH + 0.12, 0.25, 0, 0, 0, 6);

  // Gable infill panels front & back (wedge)
  B.wedge(0.08, ridgeH - wallH, W - 0.08, 0.08, 0, PAL.canvasDk, -hL + 0.06, (wallH + ridgeH) / 2, 0);

  // Corner wooden poles & guy ropes to stakes
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      B.box(0.06, wallH, 0.06, PAL.wood, sx * (hL - 0.05), wallH / 2, sz * (hW - 0.05));
      B.strut(sx * (hL - 0.04), wallH, sz * hW, sx * (hL + 0.26), 0.02, sz * (hW + 0.34), 0.022, PAL.tan);
    }
  }
  return B.build();
}

// Camouflage net on poles: 6.0 units wide (along z), ~4.0 units deep (along x), ~1.72 units high
function buildCamoNet(THREE) {
  const B = new YardBuilder(THREE);
  const W = 6.0, D = 4.0, H = 1.72;

  // 6 support poles (4 corners + 2 center ridge poles)
  const poles = [
    [-D * 0.44, -W * 0.44, H - 0.22],
    [ D * 0.44, -W * 0.44, H - 0.22],
    [-D * 0.44,  W * 0.44, H - 0.22],
    [ D * 0.44,  W * 0.44, H - 0.22],
    [ 0,        -W * 0.16, H + 0.16],
    [ 0,         W * 0.16, H + 0.16],
  ];
  for (const [px, pz, ph] of poles) {
    B.cyl(0.04, 0.045, ph, PAL.woodDk, px, ph / 2, pz, 0, 0, 0, 5);
  }

  // Draped faceted camo canopy mesh (6 x 4 grid -> 48 quads = 96 triangles, doubled top/bottom = 192 tris)
  const nx = 4, nz = 6;
  const cols = [PAL.hull, PAL.hullDk, PAL.brown, PAL.hullLt];
  const gridY = (ix, iz) => {
    const u = ix / nx - 0.5;
    const v = iz / nz - 0.5;
    // Slight dome over center spreader poles, sagging gently toward edges
    const dCenter = Math.hypot(u * 1.4, v * 0.9);
    const edgeDrop = (ix === 0 || ix === nx || iz === 0 || iz === nz) ? 0.34 : 0;
    const ripple = Math.sin(ix * 2.1 + iz * 1.7) * 0.06;
    return H + 0.18 - dCenter * 0.45 - edgeDrop + ripple;
  };

  const pos = [];
  const colArr = [];
  const cTmp = new THREE.Color();

  const pushTri = (a, b, c, hex) => {
    cTmp.setHex(hex);
    pos.push(...a, ...b, ...c);
    colArr.push(cTmp.r, cTmp.g, cTmp.b, cTmp.r, cTmp.g, cTmp.b, cTmp.r, cTmp.g, cTmp.b);
  };

  for (let ix = 0; ix < nx; ix++) {
    for (let iz = 0; iz < nz; iz++) {
      const x0 = (ix / nx - 0.5) * D, x1 = ((ix + 1) / nx - 0.5) * D;
      const z0 = (iz / nz - 0.5) * W, z1 = ((iz + 1) / nz - 0.5) * W;
      const p00 = [x0, gridY(ix, iz), z0];
      const p10 = [x1, gridY(ix + 1, iz), z0];
      const p11 = [x1, gridY(ix + 1, iz + 1), z1];
      const p01 = [x0, gridY(ix, iz + 1), z1];
      const c1 = cols[(ix * 3 + iz * 5) % cols.length];
      const c2 = cols[(ix * 5 + iz * 2 + 1) % cols.length];
      // Top side
      pushTri(p00, p01, p11, c1);
      pushTri(p00, p11, p10, c2);
      // Underside (darker)
      pushTri(p00, p11, p01, PAL.hullDk);
      pushTri(p00, p10, p11, PAL.hullDk);
    }
  }
  const netGeo = new THREE.BufferGeometry();
  netGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  netGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(colArr), 3));
  netGeo.computeVertexNormals();
  B.geos.push(netGeo);

  // 4 corner tie-down guy lines
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      B.strut(sx * D * 0.5, H - 0.55, sz * W * 0.5, sx * (D * 0.5 + 0.4), 0.02, sz * (W * 0.5 + 0.4), 0.022, PAL.tan);
    }
  }
  return B.build();
}

// Fuel truck tank pod on the ground: horizontal oval/cylindrical tank on steel skid cradle
function buildFuelPod(THREE) {
  const B = new YardBuilder(THREE);
  // Skid rails & cross cradles
  B.box(1.90, 0.08, 0.12, PAL.steel, 0, 0.04,  0.34);
  B.box(1.90, 0.08, 0.12, PAL.steel, 0, 0.04, -0.34);
  B.box(0.14, 0.22, 0.80, PAL.steel, -0.58, 0.15, 0);
  B.box(0.14, 0.22, 0.80, PAL.steel,  0.58, 0.15, 0);
  // Main horizontal fuel tank body (10-seg cylinder -> 40 tris)
  B.cyl(0.42, 0.42, 1.76, PAL.hull, 0, 0.56, 0, 0, 0, Math.PI / 2, 10);
  // Subtle hazard / MOGAS band around center
  B.cyl(0.43, 0.43, 0.18, PAL.hazard, 0, 0.56, 0, 0, 0, Math.PI / 2, 10);
  // Top fill hatch dome & pump/hose manifold box at front (+x)
  B.cyl(0.12, 0.12, 0.12, PAL.hullDk, -0.15, 1.00, 0, 0, 0, 0, 6);
  B.box(0.32, 0.36, 0.44, PAL.hullDk, 0.96, 0.30, 0);
  B.cyl(0.10, 0.10, 0.14, PAL.rubber, 1.12, 0.34, 0.10, 0, 0, Math.PI / 2, 6);
  return B.build();
}

// Ammo crates: wooden pallet + stacked olive-drab ammunition boxes + steel cans
function buildAmmoCrates(THREE) {
  const B = new YardBuilder(THREE);
  // Pallet base
  B.box(1.16, 0.08, 0.96, PAL.wood, 0, 0.04, 0);
  // Bottom tier crates
  B.box(0.52, 0.26, 0.38, PAL.crate,  -0.26, 0.21, -0.22);
  B.box(0.52, 0.26, 0.38, PAL.wood,    0.28, 0.21, -0.22);
  B.box(0.54, 0.26, 0.40, PAL.hullDk, -0.24, 0.21,  0.22);
  B.box(0.48, 0.26, 0.38, PAL.crate,   0.29, 0.21,  0.22);
  // Second tier slightly offset/angled
  B.box(0.54, 0.24, 0.36, PAL.wood,   -0.18, 0.46, -0.14, 0, 0.08, 0);
  B.box(0.50, 0.24, 0.36, PAL.crate,   0.26, 0.46,  0.14, 0, -0.06, 0);
  // Top steel .50 cal / 25mm ammo cans
  B.box(0.26, 0.16, 0.16, PAL.hull,   -0.18, 0.66, -0.12, 0, 0.12, 0);
  B.box(0.26, 0.16, 0.16, PAL.hullLt,  0.16, 0.66,  0.16, 0, -0.15, 0);
  return B.build();
}

// Engine stand: AVDS-1790 tank power pack (V12 diesel + transmission + twin fans) on heavy steel stand
function buildEngineStand(THREE) {
  const B = new YardBuilder(THREE);
  // Heavy red-oxide maintenance stand frame
  B.box(1.42, 0.08, 0.08, PAL.standRed, 0, 0.04,  0.46);
  B.box(1.42, 0.08, 0.08, PAL.standRed, 0, 0.04, -0.46);
  B.box(0.08, 0.08, 0.96, PAL.standRed, -0.66, 0.04, 0);
  B.box(0.08, 0.08, 0.96, PAL.standRed,  0.66, 0.04, 0);
  // 4 upright support legs & cradle rails
  for (const sx of [-0.54, 0.54]) {
    for (const sz of [-0.42, 0.42]) {
      B.box(0.07, 0.38, 0.07, PAL.standRed, sx, 0.23, sz);
    }
  }
  B.box(1.24, 0.06, 0.08, PAL.standRed, 0, 0.42,  0.42);
  B.box(1.24, 0.06, 0.08, PAL.standRed, 0, 0.42, -0.42);

  // V12 Diesel engine block + twin angled cylinder banks
  B.box(0.86, 0.34, 0.56, PAL.steel, -0.16, 0.62, 0);
  B.box(0.78, 0.22, 0.24, PAL.hullDk, -0.16, 0.80,  0.26,  0.42, 0, 0);
  B.box(0.78, 0.22, 0.24, PAL.hullDk, -0.16, 0.80, -0.26, -0.42, 0, 0);
  // Exhaust manifolds & twin cylindrical air cleaners
  B.cyl(0.09, 0.09, 0.52, PAL.steelLt, -0.18, 0.94,  0.34, 0, 0, Math.PI / 2, 6);
  B.cyl(0.09, 0.09, 0.52, PAL.steelLt, -0.18, 0.94, -0.34, 0, 0, Math.PI / 2, 6);
  // Twin top cooling fans
  B.cyl(0.20, 0.20, 0.07, PAL.steelLt, -0.36, 0.98, 0, 0, 0, 0, 8);
  B.cyl(0.20, 0.20, 0.07, PAL.steelLt,  0.04, 0.98, 0, 0, 0, 0, 8);
  // Cross-drive transmission housing at +x end + final drive hubs
  B.box(0.36, 0.36, 0.72, PAL.steelLt, 0.44, 0.63, 0);
  B.cyl(0.14, 0.14, 0.92, PAL.steel, 0.48, 0.60, 0, Math.PI / 2, 0, 0, 6);
  // Lifting eye ring on top
  B.box(0.10, 0.10, 0.06, PAL.hazard, 0.04, 1.06, 0);
  return B.build();
}

// Field maintenance work-light pole: <= 80 triangles
function buildLampPole(THREE) {
  const B = new YardBuilder(THREE);
  // Base plate & vertical mast (6 boxes = 72 triangles total)
  B.box(0.46, 0.06, 0.46, PAL.steel, 0, 0.03, 0);
  B.box(0.07, 2.75, 0.07, PAL.steelLt, 0, 1.40, 0);
  // Crossbar + twin floodlight housings facing +x
  B.box(0.08, 0.07, 0.56, PAL.steel, 0.02, 2.76, 0);
  B.box(0.14, 0.16, 0.18, PAL.hullDk, 0.08, 2.80,  0.18, 0, 0, -0.25);
  B.box(0.14, 0.16, 0.18, PAL.hullDk, 0.08, 2.80, -0.18, 0, 0, -0.25);
  B.box(0.03, 0.12, 0.48, PAL.lampGlow, 0.15, 2.78, 0, 0, 0, -0.25);
  return B.build();
}

export function buildYardGeo(THREE, name) {
  switch (name) {
    case 'm88':          return buildM88(THREE, true);
    case 'm88_tow':      return buildM88(THREE, false);
    case 'gp_medium':    return buildGpMedium(THREE);
    case 'camo_net':     return buildCamoNet(THREE);
    case 'fuel_pod':     return buildFuelPod(THREE);
    case 'ammo_crates':  return buildAmmoCrates(THREE);
    case 'engine_stand': return buildEngineStand(THREE);
    case 'lamp_pole':    return buildLampPole(THREE);
    default:             return null;
  }
}
