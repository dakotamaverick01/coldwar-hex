/* ============================================================
   Neon Job 3: Map dressing for Autumn Forge (Hof Gap 1985)
   Builders return a THREE.Group sitting at local y = 0, merged into 1-3 meshes,
   with ctx.patch(material) applied to every material.

   Scale: 1 world unit = 12.5 m (house ~0.9 x 0.7 units).
   Context: ctx = { THREE, height(x,z), waterY(x), riverZ(x), patch(material) }

   Exports:
     buildStoneBridge(ctx, { length, width, deckY })
     buildChurch(ctx)
     buildFarmhouse(ctx, seed)
     buildBarn(ctx, seed)
     buildBorderStrip(ctx, { from:[x,z], to:[x,z] })
     buildRoadSign(ctx, { text, kind })
   ============================================================ */

function seededRand(seed = 1) {
  let s = (Math.abs(Math.floor(seed * 9301 + 49297)) % 233280) || 1;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

class MeshKit {
  constructor(THREE) {
    this.THREE = THREE;
    this.geos = [];
  }
  add(geo, col, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    const { THREE } = this;
    const g = geo.index ? geo.toNonIndexed() : geo;
    const m = new THREE.Matrix4().compose(
      new THREE.Vector3(x, y, z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)),
      new THREE.Vector3(1, 1, 1)
    );
    g.applyMatrix4(m);
    const c = new THREE.Color(col);
    const n = g.attributes.position.count;
    const arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      arr[i * 3] = c.r;
      arr[i * 3 + 1] = c.g;
      arr[i * 3 + 2] = c.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    if (g.attributes.uv) g.deleteAttribute('uv');
    this.geos.push(g);
    return this;
  }
  box(sx, sy, sz, col, x, y, z, rx = 0, ry = 0, rz = 0) {
    return this.add(new this.THREE.BoxGeometry(sx, sy, sz), col, x, y, z, rx, ry, rz);
  }
  cyl(r1, r2, len, col, x, y, z, rx = 0, ry = 0, rz = 0, seg = 8) {
    return this.add(new this.THREE.CylinderGeometry(r1, r2, len, seg), col, x, y, z, rx, ry, rz);
  }
  prismRoof(lenX, h, widZ, col, x, y, z, ry = 0) {
    // Triangular gable prism: ridge along X, gable ends at +/- lenX/2, base at local y=0
    const { THREE } = this;
    const hx = lenX / 2, hz = widZ / 2;
    const v = [
      [-hx, 0, -hz], [hx, 0, -hz], [hx, 0, hz], [-hx, 0, hz], // 0..3 base
      [-hx, h, 0],   [hx, h, 0],                               // 4..5 ridge
    ];
    const tris = [
      [0, 1, 5], [0, 5, 4], // -z slope
      [2, 3, 4], [2, 4, 5], // +z slope
      [3, 0, 4],            // -x gable
      [1, 2, 5],            // +x gable
    ];
    const pos = [];
    for (const [a, b, c] of tris) pos.push(...v[a], ...v[b], ...v[c]);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
    geo.computeVertexNormals();
    return this.add(geo, col, x, y, z, 0, ry, 0);
  }
  buildGeometry() {
    const { THREE } = this;
    let n = 0;
    for (const g of this.geos) n += g.attributes.position.count;
    const P = new Float32Array(n * 3);
    const N = new Float32Array(n * 3);
    const C = new Float32Array(n * 3);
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

function makeMat(ctx, opts) {
  const patch = ctx.patch || ((m) => m);
  return patch(new ctx.THREE.MeshStandardMaterial(opts));
}

function makeCanvasTex(THREE, w, h, drawFn) {
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  drawFn(cv.getContext('2d'), w, h);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/* ============================================================
   1. Stone Bridge: three-arch Franconian sandstone road bridge
      Centred at (0,0), running along Z, deck at y = deckY.
   ============================================================ */
export function buildStoneBridge(ctx, opts = {}) {
  const { THREE } = ctx;
  const length = opts.length ?? 4.8;
  const width = opts.width ?? 1.25;
  const deckY = opts.deckY ?? 0.90;
  const arches = length >= 4.0 ? 3 : 2;

  const K = new MeshKit(THREE);
  const stone = 0xb8a484;
  const stoneDk = 0x8f7d62;
  const stoneLt = 0xcbb99a;
  const road = 0x52524e;
  const curb = 0xa7977b;

  const halfL = length / 2;
  const halfW = width / 2;
  const deckThick = 0.16;
  const spanLen = (length - 0.72) / arches;

  // Roadway slab + asphalt surface
  K.box(width, deckThick, length, stone, 0, deckY - deckThick / 2, 0);
  K.box(width - 0.22, 0.03, length + 0.02, road, 0, deckY + 0.015, 0);

  // Stone parapets & capstones along +/- X edges
  const pH = 0.22, pW = 0.11;
  K.box(pW, pH, length, stone, halfW - pW / 2, deckY + pH / 2, 0);
  K.box(pW, pH, length, stone, -halfW + pW / 2, deckY + pH / 2, 0);
  K.box(pW + 0.03, 0.045, length + 0.04, stoneLt, halfW - pW / 2, deckY + pH + 0.02, 0);
  K.box(pW + 0.03, 0.045, length + 0.04, stoneLt, -halfW + pW / 2, deckY + pH + 0.02, 0);

  // End abutments + flared wing walls
  const abutL = 0.42;
  for (const s of [-1, 1]) {
    K.box(width + 0.08, deckY, abutL, stoneDk, 0, deckY / 2, s * (halfL - abutL / 2));
    K.box(0.14, pH + 0.05, 0.18, stoneLt, halfW - 0.04, deckY + (pH + 0.05) / 2, s * (halfL - 0.08));
    K.box(0.14, pH + 0.05, 0.18, stoneLt, -halfW + 0.04, deckY + (pH + 0.05) / 2, s * (halfL - 0.08));
  }

  // Interior piers with triangular upstream/downstream cutwaters
  const pierW = 0.26;
  const spanStart = -halfL + 0.36;
  for (let i = 1; i < arches; i++) {
    const pz = spanStart + i * spanLen;
    K.box(width + 0.06, deckY - deckThick, pierW, stoneDk, 0, (deckY - deckThick) / 2, pz);
    // Pointed cutwaters on +/- X faces
    K.cyl(0.15, 0.18, deckY - deckThick * 1.4, stoneDk, halfW + 0.06, (deckY - deckThick * 1.4) / 2, pz, 0, Math.PI / 4, 0, 4);
    K.cyl(0.15, 0.18, deckY - deckThick * 1.4, stoneDk, -halfW - 0.06, (deckY - deckThick * 1.4) / 2, pz, 0, Math.PI / 4, 0, 4);
    // Pilaster buttress rising to parapet
    K.box(0.08, deckY + pH, 0.18, curb, halfW + 0.02, (deckY + pH) / 2, pz);
    K.box(0.08, deckY + pH, 0.18, curb, -halfW - 0.02, (deckY + pH) / 2, pz);
  }

  // Arch rings & spandrel haunches for each span
  const segs = 6;
  const archR = Math.min(spanLen * 0.44, deckY - deckThick - 0.06);
  const springY = deckY - deckThick - archR;
  for (let i = 0; i < arches; i++) {
    const cz = spanStart + (i + 0.5) * spanLen;
    for (let s = 0; s < segs; s++) {
      const a0 = (s / segs) * Math.PI;
      const a1 = ((s + 1) / segs) * Math.PI;
      const am = (a0 + a1) / 2;
      const dz = Math.cos(am) * archR;
      const dy = springY + Math.sin(am) * archR;
      const chord = 2 * archR * Math.sin(Math.PI / (2 * segs)) + 0.05;
      // Arch barrel rib
      K.box(width - 0.02, 0.09, chord, stoneDk, 0, dy, cz + dz, am - Math.PI / 2, 0, 0);
      // Spandrel infill block between arch rib and deck
      const fillH = Math.max(0.05, (deckY - deckThick) - dy);
      K.box(width - 0.04, fillH, chord * 0.85, stone, 0, dy + fillH / 2, cz + dz);
    }
  }

  const grp = new THREE.Group();
  grp.name = 'StoneBridge';
  const mesh = new THREE.Mesh(K.buildGeometry(), makeMat(ctx, { vertexColors: true, roughness: 0.92, metalness: 0.02 }));
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  grp.add(mesh);
  return grp;
}

/* ============================================================
   2. Franconian Village Church: nave, tall pointed spire,
      clock faces, churchyard stone wall.
   ============================================================ */
export function buildChurch(ctx) {
  const { THREE } = ctx;
  const K = new MeshKit(THREE);

  const plaster = 0xefe7d4;
  const stone = 0x9b9282;
  const roof = 0xa94232;
  const slate = 0x3b4248;
  const wood = 0x573b26;
  const gold = 0xd2a83c;

  // Nave + choir apse
  K.box(1.18, 0.54, 0.64, plaster, -0.10, 0.27, 0);
  K.prismRoof(1.24, 0.38, 0.70, roof, -0.10, 0.54, 0);
  // Small polygonal choir at -X end
  K.cyl(0.28, 0.28, 0.46, plaster, -0.72, 0.23, 0, 0, 0, 0, 6);
  K.cyl(0.02, 0.32, 0.28, roof, -0.72, 0.60, 0, 0, 0, 0, 6);

  // Tall Franconian bell tower at +X end
  const tx = 0.58;
  K.box(0.42, 1.18, 0.42, plaster, tx, 0.59, 0);
  K.box(0.46, 0.06, 0.46, stone, tx, 0.03, 0); // plinth
  K.box(0.46, 0.05, 0.46, stone, tx, 1.18, 0); // cornice
  // Belfry arched louver slits
  K.box(0.44, 0.18, 0.12, wood, tx, 0.96, 0);
  K.box(0.12, 0.18, 0.44, wood, tx, 0.96, 0);
  // Steep dark slate pointed spire + golden cross
  K.cyl(0.02, 0.29, 0.92, slate, tx, 1.64, 0, 0, Math.PI / 8, 0, 8);
  K.cyl(0.014, 0.014, 0.22, gold, tx, 2.18, 0, 0, 0, 0, 6);
  K.box(0.12, 0.02, 0.02, gold, tx, 2.22, 0);

  // Nave side windows + arched front portal
  for (let i = 0; i < 3; i++) {
    const wx = -0.44 + i * 0.34;
    K.box(0.10, 0.22, 0.66, 0x3b4952, wx, 0.32, 0);
  }
  K.box(0.06, 0.26, 0.18, wood, tx + 0.20, 0.13, 0);

  // Low stone churchyard enclosure wall (with front gate opening)
  const wH = 0.16, wT = 0.07;
  K.box(2.35, wH, wT, stone, -0.05, wH / 2, 0.82);
  K.box(2.35, wH, wT, stone, -0.05, wH / 2, -0.82);
  K.box(wT, wH, 1.70, stone, -1.20, wH / 2, 0);
  K.box(wT, wH, 0.56, stone, 1.12, wH / 2, 0.54);
  K.box(wT, wH, 0.56, stone, 1.12, wH / 2, -0.54);
  // Gate pillars
  K.box(0.12, 0.24, 0.12, stone, 1.12, 0.12, 0.26);
  K.box(0.12, 0.24, 0.12, stone, 1.12, 0.12, -0.26);

  const grp = new THREE.Group();
  grp.name = 'FranconianChurch';
  const bodyMesh = new THREE.Mesh(K.buildGeometry(), makeMat(ctx, { vertexColors: true, roughness: 0.9, metalness: 0.04 }));
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  grp.add(bodyMesh);

  // Second mesh: 4 clock faces on the bell tower using a tiny 64x64 canvas texture
  const clockTex = makeCanvasTex(THREE, 64, 64, (c, w, h) => {
    c.fillStyle = '#24292c';
    c.beginPath(); c.arc(32, 32, 30, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#f5f0e0';
    c.beginPath(); c.arc(32, 32, 26, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#1d2224'; c.lineWidth = 3.5; c.lineCap = 'round';
    c.beginPath(); c.moveTo(32, 32); c.lineTo(32, 13); c.stroke(); // minute hand
    c.beginPath(); c.moveTo(32, 32); c.lineTo(44, 24); c.stroke(); // hour hand (~10:00)
    c.fillStyle = '#c29b38';
    c.beginPath(); c.arc(32, 32, 3.2, 0, Math.PI * 2); c.fill();
  });
  const clockMat = makeMat(ctx, { map: clockTex, roughness: 0.6, transparent: true });
  // Merge 4 clock quads into 1 BufferGeometry
  const qGeo = new THREE.PlaneGeometry(0.18, 0.18);
  const dirs = [
    [tx + 0.215, 0.72, 0, 0, Math.PI / 2],
    [tx - 0.215, 0.72, 0, 0, -Math.PI / 2],
    [tx, 0.72, 0.215, 0, 0],
    [tx, 0.72, -0.215, 0, Math.PI],
  ];
  const P = [], N = [], U = [];
  for (const [cx, cy, cz, rx, ry] of dirs) {
    const g = qGeo.clone().toNonIndexed();
    g.applyMatrix4(new THREE.Matrix4().compose(
      new THREE.Vector3(cx, cy, cz),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, 0)),
      new THREE.Vector3(1, 1, 1)
    ));
    P.push(...g.attributes.position.array);
    N.push(...g.attributes.normal.array);
    U.push(...g.attributes.uv.array);
  }
  const clkGeo = new THREE.BufferGeometry();
  clkGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3));
  clkGeo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(N), 3));
  clkGeo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(U), 2));
  grp.add(new THREE.Mesh(clkGeo, clockMat));

  return grp;
}

/* ============================================================
   3. Franconian Half-Timbered (Fachwerk) Farmhouse
      ~0.9 x 0.7 units, steep red tile roof, seed varies size & palette.
   ============================================================ */
export function buildFarmhouse(ctx, seed = 1) {
  const { THREE } = ctx;
  const rnd = seededRand(seed);
  const K = new MeshKit(THREE);

  const wallPal = [0xf0e7d2, 0xe8ddc2, 0xead8be, 0xe2dfd2, 0xf2e4cc];
  const roofPal = [0xa84330, 0x993b2a, 0xb54d36, 0x8c392b];
  const timberPal = [0x4a3423, 0x3b2a1d, 0x573c27];

  const wall = wallPal[Math.floor(rnd() * wallPal.length)];
  const roof = roofPal[Math.floor(rnd() * roofPal.length)];
  const timber = timberPal[Math.floor(rnd() * timberPal.length)];
  const stone = 0x857f74;
  const winCol = 0x36444e;
  const shutter = rnd() > 0.5 ? 0x365239 : 0x5c362c;

  const lenX = 0.80 + rnd() * 0.28;   // ~0.80..1.08
  const widZ = 0.60 + rnd() * 0.18;   // ~0.60..0.78
  const wallH = 0.42 + rnd() * 0.10;  // ~0.42..0.52
  const roofH = 0.34 + rnd() * 0.10;

  // Stone foundation plinth
  K.box(lenX + 0.03, 0.08, widZ + 0.03, stone, 0, 0.04, 0);
  // Main plaster body
  K.box(lenX, wallH, widZ, wall, 0, 0.08 + wallH / 2, 0);
  // Steep red tile gable roof with slight eaves overhang
  K.prismRoof(lenX + 0.08, roofH, widZ + 0.10, roof, 0, 0.08 + wallH, 0);
  // Brick chimney
  K.box(0.10, 0.24, 0.10, 0x8a4838, (rnd() - 0.5) * lenX * 0.4, 0.08 + wallH + roofH * 0.72, 0.08);

  // Fachwerk half-timber beams (horizontal sills + corner & mid vertical posts)
  const beamT = 0.035;
  const midY = 0.08 + wallH * 0.52;
  const topY = 0.08 + wallH - 0.02;
  K.box(lenX + 0.02, beamT, widZ + 0.02, timber, 0, midY, 0);
  K.box(lenX + 0.02, beamT, widZ + 0.02, timber, 0, topY, 0);
  for (const sx of [-lenX / 2, 0, lenX / 2]) {
    K.box(beamT, wallH, widZ + 0.022, timber, sx, 0.08 + wallH / 2, 0);
  }
  for (const sz of [-widZ / 2, widZ / 2]) {
    K.box(lenX + 0.022, wallH, beamT, timber, 0, 0.08 + wallH / 2, sz);
  }

  // Windows with shutters on front/back faces + wooden door
  const wY = 0.08 + wallH * 0.72;
  for (const wx of [-lenX * 0.26, lenX * 0.26]) {
    K.box(0.11, 0.12, widZ + 0.025, winCol, wx, wY, 0);
    K.box(0.17, 0.12, widZ + 0.018, shutter, wx, wY, 0);
  }
  K.box(0.13, 0.20, 0.03, timber, 0, 0.18, widZ / 2 + 0.01);

  const grp = new THREE.Group();
  grp.name = `Farmhouse_${seed}`;
  const mesh = new THREE.Mesh(K.buildGeometry(), makeMat(ctx, { vertexColors: true, roughness: 0.9, metalness: 0.02 }));
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  grp.add(mesh);
  return grp;
}

/* ============================================================
   4. Franconian Barn / Scheune with big double door & walled yard option
   ============================================================ */
export function buildBarn(ctx, seed = 1) {
  const { THREE } = ctx;
  const rnd = seededRand(seed + 71);
  const K = new MeshKit(THREE);

  const baseStone = 0x8e8677;
  const woodWall = rnd() > 0.45 ? 0x6b4b31 : 0x5c422c;
  const doorCol = 0x45301f;
  const roofCol = rnd() > 0.5 ? 0x9b3e2e : 0x83382a;

  const lenX = 1.02 + rnd() * 0.26;
  const widZ = 0.64 + rnd() * 0.14;
  const hStone = 0.20;
  const hWood = 0.34;
  const roofH = 0.36;

  // Lower stone course + upper timber boarding
  K.box(lenX, hStone, widZ, baseStone, 0, hStone / 2, 0);
  K.box(lenX + 0.02, hWood, widZ + 0.02, woodWall, 0, hStone + hWood / 2, 0);
  K.prismRoof(lenX + 0.10, roofH, widZ + 0.10, roofCol, 0, hStone + hWood, 0);

  // Big double barn door on +Z side + hayloft hatch above
  K.box(0.36, 0.36, 0.04, doorCol, 0, 0.18, widZ / 2 + 0.02);
  K.box(0.03, 0.36, 0.05, 0x2f2014, 0, 0.18, widZ / 2 + 0.025); // door seam
  K.box(0.16, 0.14, 0.04, doorCol, 0, hStone + hWood + 0.06, widZ / 2 + 0.01);

  // Optional stone walled farmyard (when seed is even)
  if (Math.floor(seed) % 2 === 0) {
    const yW = lenX * 0.92, yD = 0.68, wH = 0.16, wT = 0.06;
    const z0 = widZ / 2 + yD;
    K.box(wT, wH, yD, baseStone, -yW / 2, wH / 2, widZ / 2 + yD / 2);
    K.box(wT, wH, yD, baseStone, yW / 2, wH / 2, widZ / 2 + yD / 2);
    // Front wall with wide gate opening
    const segW = yW * 0.32;
    K.box(segW, wH, wT, baseStone, -yW / 2 + segW / 2, wH / 2, z0);
    K.box(segW, wH, wT, baseStone, yW / 2 - segW / 2, wH / 2, z0);
  }

  const grp = new THREE.Group();
  grp.name = `Barn_${seed}`;
  const mesh = new THREE.Mesh(K.buildGeometry(), makeMat(ctx, { vertexColors: true, roughness: 0.92, metalness: 0.02 }));
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  grp.add(mesh);
  return grp;
}

/* ============================================================
   5. Inner-German Border Strip (1985, Bavaria / GDR near Hof):
      - East German metal mesh fence (Metallgitterzaun)
      - Ploughed sandy control strip (Kontrollstreifen)
      - BT-11 concrete octagonal watchtower(s)
      - Black-red-gold GDR border posts (Grenzsaeulen)
      - Bavarian "HALT! HIER GRENZE" signs on the West (+right) side
   ============================================================ */
export function buildBorderStrip(ctx, opts = {}) {
  const { THREE } = ctx;
  const from = opts.from || [-8, 0];
  const to = opts.to || [8, 0];
  const heightAt = ctx.height || (() => 0);

  const dx = to[0] - from[0];
  const dz = to[1] - from[1];
  const totalLen = Math.max(1, Math.hypot(dx, dz));
  const ux = dx / totalLen, uz = dz / totalLen;
  // Normal pointing to the West (Bavarian) side (+right of travel) and East (GDR) side (-left)
  const wx = -uz, wz = ux;
  const yaw = Math.atan2(dx, dz); // aligns local +Z along (from -> to)

  const K = new MeshKit(THREE);
  const concrete = 0xa9a69d;
  const concDk = 0x7c7a72;
  const glass = 0x3b4d56;
  const steel = 0x5c6360;
  const sand = 0xb99d72;

  const pt = (s, lateral) => {
    const x = from[0] + ux * s + wx * lateral;
    const z = from[1] + uz * s + wz * lateral;
    return [x, heightAt(x, z), z];
  };

  // 1. Ploughed control strip (Kontrollstreifen) on the East side: a band of bare earth that follows the ground
  const stripSteps = Math.max(1, Math.min(400, Math.ceil(totalLen / 0.8)));
  const segLen = totalLen / stripSteps;
  const ribbon = (at, col) => {      // at(s) gives the two edges of the band at distance s
    const v = [];
    for (let i = 0; i < stripSteps; i++) {
      const [a, b] = at(i * segLen), [c, d] = at((i + 1) * segLen);
      v.push(...a, ...b, ...d, ...a, ...d, ...c);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(v), 3));
    g.computeVertexNormals();
    K.add(g, col);
  };
  const lift = (p, h) => [p[0], p[1] + h, p[2]];
  const furrow = [0x7d6446, 0x8c7250, 0x755d41, 0x876d4c];
  for (let k = 0; k < 4; k++) {      // four plough passes, slightly different browns
    const o0 = -0.24 - k * 0.16, o1 = o0 - 0.16;
    ribbon((d) => [lift(pt(d, o1), 0.05), lift(pt(d, o0), 0.05)], furrow[k]);
  }

  // 2. East German metal mesh fence posts & rails (lateral = -0.15)
  const postStep = Math.max(1.8, Math.min(3.5, totalLen / Math.max(4, Math.min(72, Math.round(totalLen / 3)))));
  for (let s = 0; s <= totalLen + 0.01; s += postStep) {
    const sc = Math.min(s, totalLen);
    const [x, y, z] = pt(sc, -0.15);
    K.box(0.045, 0.34, 0.045, concrete, x, y + 0.17, z, 0, yaw, 0);
  }
  // Top & bottom fence rails, both faces
  for (const h of [0.3, 0.15]) {
    ribbon((d) => { const p = pt(d, -0.15); return [lift(p, h), lift(p, h + 0.025)]; }, steel);
    ribbon((d) => { const p = pt(d, -0.15); return [lift(p, h + 0.025), lift(p, h)]; }, steel);
  }

  // 3. BT-11 Watchtowers (11m tall -> ~0.88 units; octagonal shaft + wider observation cabin)
  const towerCount = opts.towers !== undefined ? opts.towers : Math.max(1, Math.min(6, Math.floor(totalLen / 38) + 1));
  for (let i = 0; i < towerCount; i++) {
    const s = totalLen * ((i + 0.5) / towerCount);
    const [x, y, z] = pt(s, -0.95);
    K.cyl(0.16, 0.18, 0.68, concrete, x, y + 0.34, z, 0, 0, 0, 8); // concrete shaft
    K.box(0.46, 0.24, 0.46, concrete, x, y + 0.78, z, 0, yaw, 0);  // observation cabin
    K.box(0.48, 0.09, 0.48, glass, x, y + 0.80, z, 0, yaw, 0);     // wrap-around windows
    K.box(0.50, 0.05, 0.50, concDk, x, y + 0.92, z, 0, yaw, 0);    // roof slab + parapet
    K.cyl(0.03, 0.03, 0.12, steel, x, y + 1.00, z, 0, 0, 0, 6);    // roof searchlight mast
  }

  // 4. GDR black-red-gold border posts (Grenzsaeulen) along East edge (lateral = 0.05)
  const gdrStep = Math.max(4.5, Math.min(12, totalLen / Math.max(2, Math.min(20, Math.round(totalLen / 10)))));
  for (let s = gdrStep * 0.4; s < totalLen; s += gdrStep) {
    const [x, y, z] = pt(s, 0.06);
    K.box(0.05, 0.08, 0.05, 0xd4a428, x, y + 0.04, z, 0, yaw, 0); // gold bottom
    K.box(0.05, 0.08, 0.05, 0xb82924, x, y + 0.12, z, 0, yaw, 0); // red middle
    K.box(0.05, 0.08, 0.05, 0x1d1e1c, x, y + 0.20, z, 0, yaw, 0); // black top
  }

  // 5. Bavarian "HALT! HIER GRENZE" sign posts on West side (lateral = +0.42)
  const signPositions = [];
  const signStep = Math.max(5.5, Math.min(22, totalLen / Math.max(2, Math.min(12, Math.round(totalLen / 18)))));
  for (let s = signStep * 0.5; s < totalLen; s += signStep) {
    const [x, y, z] = pt(s, 0.44);
    K.cyl(0.015, 0.015, 0.28, steel, x, y + 0.14, z, 0, 0, 0, 6);
    K.box(0.24, 0.15, 0.018, 0xe8e4d8, x, y + 0.23, z, 0, yaw + Math.PI / 2, 0);
    signPositions.push([x, y + 0.23, z]);
  }

  const grp = new THREE.Group();
  grp.name = 'InnerGermanBorder';

  // Mesh 1: All solid border structures (control strip, posts, towers, GDR pillars, sign frames)
  const solidMesh = new THREE.Mesh(K.buildGeometry(), makeMat(ctx, { vertexColors: true, roughness: 0.92, metalness: 0.05 }));
  solidMesh.castShadow = true;
  solidMesh.receiveShadow = true;
  grp.add(solidMesh);

  // Mesh 2: Semi-transparent expanded metal mesh fence ribbon (tiny 64x64 procedural texture)
  const wireTex = makeCanvasTex(THREE, 64, 64, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    c.strokeStyle = 'rgba(72, 78, 74, 0.88)';
    c.lineWidth = 2;
    for (let i = -h; i < w + h; i += 8) {
      c.beginPath(); c.moveTo(i, 0); c.lineTo(i + h, h); c.stroke();
      c.beginPath(); c.moveTo(i, h); c.lineTo(i + h, 0); c.stroke();
    }
  });
  wireTex.wrapS = THREE.RepeatWrapping;
  wireTex.wrapT = THREE.RepeatWrapping;
  wireTex.repeat.set(Math.max(2, Math.round(totalLen * 2)), 1);
  const fP = [], fN = [], fU = [];
  for (let i = 0; i < stripSteps; i++) {
    const s0 = i * segLen, s1 = (i + 1) * segLen;
    const p0 = pt(s0, -0.15), p1 = pt(s1, -0.15);
    const hF = 0.31;
    const u0 = i / stripSteps, u1 = (i + 1) / stripSteps;
    fP.push(
      p0[0], p0[1] + 0.02, p0[2],  p1[0], p1[1] + 0.02, p1[2],  p1[0], p1[1] + hF, p1[2],
      p0[0], p0[1] + 0.02, p0[2],  p1[0], p1[1] + hF, p1[2],    p0[0], p0[1] + hF, p0[2]
    );
    for (let k = 0; k < 6; k++) fN.push(wx, 0, wz);
    fU.push(u0, 0, u1, 0, u1, 1, u0, 0, u1, 1, u0, 1);
  }
  const fenceGeo = new THREE.BufferGeometry();
  fenceGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(fP), 3));
  fenceGeo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(fN), 3));
  fenceGeo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(fU), 2));
  const fenceMat = makeMat(ctx, { map: wireTex, transparent: true, alphaTest: 0.25, side: THREE.DoubleSide, roughness: 0.75 });
  grp.add(new THREE.Mesh(fenceGeo, fenceMat));

  // Mesh 3: Bavarian "HALT! HIER GRENZE" sign faces (merged into 1 mesh)
  const haltTex = makeCanvasTex(THREE, 128, 80, (c, w, h) => {
    c.fillStyle = '#f2efe4'; c.fillRect(0, 0, w, h);
    c.strokeStyle = '#b9261f'; c.lineWidth = 6; c.strokeRect(4, 4, w - 8, h - 8);
    c.fillStyle = '#b9261f'; c.font = '900 24px sans-serif'; c.textAlign = 'center';
    c.fillText('HALT!', w / 2, 32);
    c.fillStyle = '#181a18'; c.font = '800 16px sans-serif';
    c.fillText('HIER GRENZE', w / 2, 58);
  });
  const sP = [], sN = [], sU = [];
  const baseQ = new THREE.PlaneGeometry(0.24, 0.15);
  for (const [sx, sy, sz] of signPositions) {
    const g = baseQ.clone().toNonIndexed();
    g.applyMatrix4(new THREE.Matrix4().compose(
      new THREE.Vector3(sx + wx * 0.012, sy, sz + wz * 0.012),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw - Math.PI / 2, 0)),
      new THREE.Vector3(1, 1, 1)
    ));
    sP.push(...g.attributes.position.array);
    sN.push(...g.attributes.normal.array);
    sU.push(...g.attributes.uv.array);
  }
  const sGeo = new THREE.BufferGeometry();
  sGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(sP), 3));
  sGeo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(sN), 3));
  sGeo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(sU), 2));
  grp.add(new THREE.Mesh(sGeo, makeMat(ctx, { map: haltTex, roughness: 0.65, side: THREE.DoubleSide })));

  return grp;
}

/* ============================================================
   6. German Road Sign:
      - kind: 'town' (yellow Ortsschild) or 'dir' (white Wegweiser)
   ============================================================ */
export function buildRoadSign(ctx, opts = {}) {
  const { THREE } = ctx;
  const text = opts.text || 'Hof';
  const kind = opts.kind || 'town';
  const isTown = kind === 'town';

  const K = new MeshKit(THREE);
  const postCol = 0x767c7a;
  const backCol = 0x8d918e;
  const boardW = isTown ? 0.34 : 0.36;
  const boardH = isTown ? 0.20 : 0.12;
  const boardY = isTown ? 0.30 : 0.32;

  if (isTown) {
    K.cyl(0.014, 0.014, 0.34, postCol, -0.10, 0.17, 0, 0, 0, 0, 6);
    K.cyl(0.014, 0.014, 0.34, postCol,  0.10, 0.17, 0, 0, 0, 0, 6);
  } else {
    K.cyl(0.016, 0.016, 0.36, postCol, 0, 0.18, 0, 0, 0, 0, 6);
  }
  K.box(boardW, boardH, 0.018, backCol, 0, boardY, 0);

  const tex = makeCanvasTex(THREE, 128, 64, (c, w, h) => {
    if (isTown) {
      c.fillStyle = '#f2c522'; c.fillRect(0, 0, w, h);
      c.strokeStyle = '#181a18'; c.lineWidth = 6; c.strokeRect(4, 4, w - 8, h - 8);
      c.fillStyle = '#141614'; c.font = '800 24px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(text, w / 2, h / 2 - 4);
      c.font = '700 11px sans-serif';
      c.fillText('Lkr. Hof', w / 2, h - 13);
    } else {
      c.fillStyle = '#f4f4ee'; c.fillRect(0, 0, w, h);
      c.strokeStyle = '#242624'; c.lineWidth = 4; c.strokeRect(3, 3, w - 6, h - 6);
      c.fillStyle = '#181a18'; c.font = '800 20px sans-serif'; c.textAlign = 'left'; c.textBaseline = 'middle';
      c.fillText(text, 12, h / 2);
      // Right arrow
      c.beginPath(); c.moveTo(w - 28, h / 2 - 10); c.lineTo(w - 10, h / 2); c.lineTo(w - 28, h / 2 + 10); c.fill();
    }
  });

  const grp = new THREE.Group();
  grp.name = `RoadSign_${kind}`;
  const postMesh = new THREE.Mesh(K.buildGeometry(), makeMat(ctx, { vertexColors: true, roughness: 0.75, metalness: 0.25 }));
  postMesh.castShadow = true;
  grp.add(postMesh);

  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(boardW, boardH),
    makeMat(ctx, { map: tex, roughness: 0.55 })
  );
  face.position.set(0, boardY, 0.011);
  grp.add(face);

  return grp;
}
