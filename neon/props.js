/* ============================================================
   Neon Close-Up Job 2: Farm & Battlefield Props
   (Autumn Forge, Hof Gap 1985)

   Contract:
     export function buildPropGeo(THREE, name, seed)
       -> BufferGeometry (position, normal, color; ground at y = 0; InstancedMesh-ready) | null

   Scale: sized against the M1 Abrams model (3.2 units long); round bale ~0.5 units across.
   Supported names & triangle ceilings:
     bale_round (120), bale_stack (300), fence (80), pole (100), trough (80),
     cart (400), raised_hide (250), shrine (120), crater (160), sandbags (300).
   ============================================================ */

// Deterministic PRNG (Mulberry32) so the same seed always gives the exact same geometry
function makeRng(seed) {
  let h = 2166136261 >>> 0;
  const s = String(seed ?? 0);
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  let a = (h ^ 0x9e3779b9) >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Shift an sRGB hex color slightly in warmth/lightness based on deterministic seed jitter
function tintHex(THREE, hex, dl, ds = 0, dh = 0) {
  const c = new THREE.Color(hex);
  const hsl = { h: 0, s: 0, l: 0 };
  c.getHSL(hsl);
  c.setHSL(
    (hsl.h + dh + 1) % 1,
    Math.max(0, Math.min(1, hsl.s + ds)),
    Math.max(0.04, Math.min(0.95, hsl.l + dl))
  );
  return c;
}

class PropBuilder {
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
    const n = g.attributes.position.count;
    const arr = new Float32Array(n * 3);
    const pos = g.attributes.position;
    const norm = g.attributes.normal;
    // Subtle baked vertical/normal shading so instanced props read crisply
    for (let i = 0; i < n; i++) {
      const py = pos.getY(i);
      const ny = norm.getY(i);
      let ao = 0.94 + 0.08 * ny;
      if (py < 0.14) ao *= 0.80 + 0.20 * Math.max(0, py / 0.14);
      arr[i * 3] = Math.min(1, c.r * ao);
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

  cyl(r1, r2, len, seg, col, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, openEnded = false) {
    return this.add(new this.THREE.CylinderGeometry(r1, r2, len, seg, 1, openEnded), col, x, y, z, rx, ry, rz);
  }

  build(leanX = 0, leanZ = 0, scale = 1, groundSnap = true) {
    const THREE = this.THREE;
    let total = 0;
    for (const g of this.geos) total += g.attributes.position.count;
    const P = new Float32Array(total * 3);
    const N = new Float32Array(total * 3);
    const C = new Float32Array(total * 3);
    let o = 0;
    for (const g of this.geos) {
      const cnt = g.attributes.position.count;
      P.set(g.attributes.position.array, o * 3);
      N.set(g.attributes.normal.array, o * 3);
      C.set(g.attributes.color.array, o * 3);
      o += cnt;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(P, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(N, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(C, 3));

    if (leanX !== 0 || leanZ !== 0 || scale !== 1) {
      const m = new THREE.Matrix4().compose(
        new THREE.Vector3(0, 0, 0),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(leanX, 0, leanZ)),
        new THREE.Vector3(scale, scale, scale)
      );
      geo.applyMatrix4(m);
    }

    if (groundSnap) {
      geo.computeBoundingBox();
      const minY = geo.boundingBox ? geo.boundingBox.min.y : 0;
      if (Math.abs(minY) > 1e-4) {
        geo.translate(0, -minY, 0);
      }
    }
    geo.computeBoundingSphere();
    return geo;
  }
}

// Plump 6-sided pillow sandbag (16 tris)
function makeSandbagGeo(THREE, len, h, w) {
  const g = new THREE.CylinderGeometry(h * 0.52, h * 0.52, len, 6, 1, false);
  g.rotateZ(Math.PI / 2);
  g.scale(1, 0.72, w / (h * 1.04));
  // Pinch ends slightly so it reads like a tied burlap sack
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    if (Math.abs(x) > len * 0.42) {
      pos.setY(i, pos.getY(i) * 0.72);
      pos.setZ(i, pos.getZ(i) * 0.84);
    }
  }
  g.computeVertexNormals();
  return g;
}

export function buildPropGeo(THREE, name, seed = 1) {
  const rng = makeRng(`${name}:${seed}`);
  const jitter = (amp) => (rng() - 0.5) * 2 * amp;
  const B = new PropBuilder(THREE);

  const scale = 1 + jitter(0.06);
  const dl = jitter(0.045);
  const dh = jitter(0.015);

  /* -------------------- 1. BALE_ROUND (<= 120 tris) -------------------- */
  if (name === 'bale_round') {
    const straw = tintHex(THREE, 0xc9a558, dl, jitter(0.04), dh);
    const twine = tintHex(THREE, 0x6b5636, dl * 0.6);
    const r = 0.25;
    const len = 0.46;
    // 12-sided straw cylinder lying on its curved side (48 tris)
    B.cyl(r, r, len, 12, straw, 0, r, 0, Math.PI / 2, 0, 0, false);
    // Two dark baling-twine bands (2 x 20 = 40 tris; total = 88 tris)
    B.cyl(r + 0.006, r + 0.006, 0.032, 10, twine, 0, r, -len * 0.24, Math.PI / 2, 0, 0, true);
    B.cyl(r + 0.006, r + 0.006, 0.032, 10, twine, 0, r,  len * 0.24, Math.PI / 2, 0, 0, true);
    return B.build(jitter(0.03), jitter(0.03), scale, true);

  /* -------------------- 2. BALE_STACK (<= 300 tris) -------------------- */
  } else if (name === 'bale_stack') {
    const strawA = tintHex(THREE, 0xc8a457, dl, jitter(0.04), dh);
    const strawB = tintHex(THREE, 0xbfa054, dl - 0.02, jitter(0.04), dh);
    const strawC = tintHex(THREE, 0xd0ae62, dl + 0.02, jitter(0.04), dh);
    const twine = tintHex(THREE, 0x675234, dl * 0.5);
    const r = 0.245;
    const len = 0.46;
    const addBale = (x, y, z, ry, col) => {
      // 10-sided body (40 tris) + 2 open 8-sided twine bands (32 tris) = 72 tris each
      B.cyl(r, r, len, 10, col, x, y, z, Math.PI / 2, ry, 0, false);
      const dx = Math.sin(ry) * (len * 0.23);
      const dz = Math.cos(ry) * (len * 0.23);
      B.cyl(r + 0.006, r + 0.006, 0.03, 8, twine, x - dx, y, z - dz, Math.PI / 2, ry, 0, true);
      B.cyl(r + 0.006, r + 0.006, 0.03, 8, twine, x + dx, y, z + dz, Math.PI / 2, ry, 0, true);
    };
    // 2 bottom bales + 1 cradled on top (3 x 72 = 216 tris)
    addBale(-0.26 + jitter(0.02), r, jitter(0.03), jitter(0.08), strawA);
    addBale( 0.26 + jitter(0.02), r, jitter(0.03), jitter(0.08), strawB);
    addBale(jitter(0.02), r + r * 1.72, jitter(0.02), jitter(0.09), strawC);
    return B.build(jitter(0.02), jitter(0.02), scale, true);

  /* -------------------- 3. FENCE (2-unit section, <= 80 tris) ---------- */
  } else if (name === 'fence') {
    const woodPost = tintHex(THREE, 0x5c4630, dl, jitter(0.03), dh);
    const woodRail = tintHex(THREE, 0x6f5539, dl + 0.02, jitter(0.03), dh);
    // 2 main posts + 1 center stake + 2 horizontal rails = 5 boxes = 60 tris
    B.box(0.085, 0.44, 0.085, woodPost, -0.94, 0.22, 0, jitter(0.05), 0, jitter(0.05));
    B.box(0.085, 0.44, 0.085, woodPost,  0.94, 0.22, 0, jitter(0.05), 0, jitter(0.05));
    B.box(0.065, 0.41, 0.065, woodPost,  0.00, 0.205, 0, jitter(0.04), 0, jitter(0.04));
    B.box(2.02, 0.052, 0.036, woodRail, 0, 0.35 + jitter(0.01), 0.04, 0, 0, jitter(0.015));
    B.box(2.02, 0.052, 0.036, woodRail, 0, 0.17 + jitter(0.01), 0.04, 0, 0, jitter(0.015));
    return B.build(jitter(0.02), jitter(0.02), 1 + jitter(0.03), true);

  /* -------------------- 4. POLE (telegraph pole, <= 100 tris) ---------- */
  } else if (name === 'pole') {
    const poleWood = tintHex(THREE, 0x4b3c2c, dl, jitter(0.02), dh);
    const crossWood = tintHex(THREE, 0x5d4b37, dl + 0.02);
    const iron = tintHex(THREE, 0x3b3e3d, dl * 0.5);
    const ceramic = tintHex(THREE, 0xd8dcd6, dl * 0.4);
    const h = 2.25;
    // 6-sided tapered pole (24 tris)
    B.cyl(0.048, 0.078, h, 6, poleWood, 0, h / 2, 0, 0, 0, 0, false);
    // Wooden crossbar (12 tris) + iron V-brace (2 x 12 = 24 tris)
    B.box(0.055, 0.065, 0.72, crossWood, 0.04, h - 0.16, 0);
    B.box(0.024, 0.024, 0.28, iron, 0.04, h - 0.28, -0.14,  0.72, 0, 0);
    B.box(0.024, 0.024, 0.28, iron, 0.04, h - 0.28,  0.14, -0.72, 0, 0);
    // 4 ceramic insulators (4 x 4-sided cones = 4 x 8 = 32 tris -> total 92 tris <= 100)
    for (const z of [-0.30, -0.12, 0.12, 0.30]) {
      B.add(new THREE.ConeGeometry(0.028, 0.06, 4), ceramic, 0.04, h - 0.10, z);
    }
    return B.build(jitter(0.045), jitter(0.045), scale, true);

  /* -------------------- 5. TROUGH (<= 80 tris) ------------------------- */
  } else if (name === 'trough') {
    const stone = tintHex(THREE, 0x7b786d, dl, jitter(0.02), dh);
    const stoneDark = tintHex(THREE, 0x626056, dl);
    const water = tintHex(THREE, 0x486978, dl * 0.5);
    const iron = tintHex(THREE, 0x343836, dl * 0.4);
    // Base + 4 walls + iron spout = 6 boxes (72 tris) + water quad (2 tris) = 74 tris
    B.box(0.86, 0.06, 0.38, stoneDark, 0, 0.03, 0);
    B.box(0.86, 0.22, 0.055, stone, 0, 0.17,  0.162);
    B.box(0.86, 0.22, 0.055, stone, 0, 0.17, -0.162);
    B.box(0.06, 0.22, 0.27, stone, -0.40, 0.17, 0);
    B.box(0.06, 0.22, 0.27, stone,  0.40, 0.17, 0);
    // Water surface plane (2 tris)
    const waterGeo = new THREE.PlaneGeometry(0.74, 0.27);
    waterGeo.rotateX(-Math.PI / 2);
    B.add(waterGeo, water, 0, 0.225, 0);
    // Small standpipe at one end
    B.box(0.045, 0.42, 0.045, iron, -0.46, 0.21, 0);
    return B.build(jitter(0.02), jitter(0.02), scale, true);

  /* -------------------- 6. CART (hay wagon, <= 400 tris) --------------- */
  } else if (name === 'cart') {
    const wood = tintHex(THREE, 0x6a4e32, dl, jitter(0.03), dh);
    const woodDark = tintHex(THREE, 0x4b3622, dl);
    const iron = tintHex(THREE, 0x2f312e, dl * 0.4);
    const hay = tintHex(THREE, 0xc9a556, dl + 0.02, jitter(0.04), dh);

    for (const wx of [-0.46, 0.46]) {
      B.box(0.06, 0.06, 0.78, woodDark, wx, 0.22, 0); // 12 tris x 2 = 24
      for (const sgn of [1, -1]) {
        const r = wx > 0 ? 0.20 : 0.23; // classic slightly larger rear wheels
        // 10-sided open-ended iron tire band (20 tris) + 10-sided wood wheel face (40 tris) = 60 tris x 4 = 240
        B.cyl(r, r, 0.056, 10, iron, wx, r, sgn * 0.38, Math.PI / 2, 0, 0, true);
        B.cyl(r * 0.88, r * 0.88, 0.048, 10, wood, wx, r, sgn * 0.38, Math.PI / 2, 0, 0, false);
      }
    }
    // Flatbed + endboards + side rails + drawbar (6 boxes = 72 tris)
    B.box(1.38, 0.06, 0.68, woodDark, 0, 0.34, 0);
    B.box(0.05, 0.34, 0.66, wood, -0.66, 0.52, 0, 0, 0,  0.14);
    B.box(0.05, 0.30, 0.66, wood,  0.66, 0.50, 0, 0, 0, -0.14);
    B.box(1.34, 0.05, 0.04, wood, 0, 0.54,  0.37,  0.22, 0, 0);
    B.box(1.34, 0.05, 0.04, wood, 0, 0.54, -0.37, -0.22, 0, 0);
    B.box(0.62, 0.04, 0.04, woodDark, 0.96, 0.26, 0, 0, 0, -0.18);
    // Mounded golden hay load (6-sided cylinder = 24 tris -> total = 360 tris <= 400!)
    B.cyl(0.28, 0.33, 1.18, 6, hay, -0.02, 0.54, 0, 0, 0, Math.PI / 2, false);
    return B.build(jitter(0.02), jitter(0.02), scale, true);

  /* -------------------- 7. RAISED_HIDE (Hochsitz, <= 250 tris) --------- */
  } else if (name === 'raised_hide') {
    const timber = tintHex(THREE, 0x5c452d, dl, jitter(0.03), dh);
    const boards = tintHex(THREE, 0x6f5437, dl + 0.02, jitter(0.03), dh);
    const roofCol = tintHex(THREE, 0x3b3d35, dl); // dark tar-paper / shingle roof
    // 4 splayed corner stilts (4 x 12 = 48 tris)
    const legH = 1.28;
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        B.box(0.055, legH, 0.055, timber, sx * 0.28, legH * 0.5, sz * 0.28, -sz * 0.07, 0, sx * 0.07);
      }
    }
    // 3 diagonal/horizontal braces (3 x 12 = 36 tris)
    B.box(0.62, 0.04, 0.04, timber, 0, 0.56,  0.29, 0, 0,  0.32);
    B.box(0.62, 0.04, 0.04, timber, 0, 0.56, -0.29, 0, 0, -0.32);
    B.box(0.04, 0.04, 0.62, timber, -0.29, 0.62, 0, 0.30, 0, 0);
    // Slanted ladder on front/side (+x): 2 rails + 4 rungs (6 x 12 = 72 tris)
    for (const sz of [-0.12, 0.12]) {
      B.box(0.038, 1.38, 0.038, timber, 0.44, 0.64, sz, 0, 0, 0.24);
    }
    for (let i = 0; i < 4; i++) {
      const f = (i + 0.6) / 4.2;
      B.box(0.032, 0.028, 0.26, timber, 0.58 - f * 0.30, f * 1.20, 0);
    }
    // Enclosed hunter's blind cabin (floor + 3 walls + low shooting parapet + pitched roof = 6 x 12 = 72 tris)
    // Total: 48 + 36 + 72 + 72 = 228 tris <= 250!
    B.box(0.62, 0.05, 0.62, timber, 0, 1.24, 0);
    B.box(0.045, 0.56, 0.58, boards, -0.27, 1.54, 0);
    B.box(0.56, 0.56, 0.045, boards, 0, 1.54,  0.27);
    B.box(0.56, 0.56, 0.045, boards, 0, 1.54, -0.27);
    B.box(0.045, 0.30, 0.58, boards,  0.27, 1.41, 0); // open shooting window above
    B.box(0.76, 0.05, 0.74, roofCol, 0.02, 1.86, 0, 0, 0, -0.16); // pitched overhang roof
    return B.build(jitter(0.03), jitter(0.03), scale, true);

  /* -------------------- 8. SHRINE (wayside cross, <= 120 tris) --------- */
  } else if (name === 'shrine') {
    const stone = tintHex(THREE, 0x878378, dl, jitter(0.02), dh);
    const wood = tintHex(THREE, 0x4f3b28, dl);
    const roof = tintHex(THREE, 0x5c3627, dl); // reddish-brown Bavarian wooden shingles
    const brass = tintHex(THREE, 0xb8964e, dl * 0.5);
    // Stepped stone plinth (2 x 12 = 24) + cross upright & arm (2 x 12 = 24) + pitched rain hood (2 x 12 = 24) + corpus/plaque (12) = 84 tris <= 120!
    B.box(0.46, 0.12, 0.46, stone, 0, 0.06, 0);
    B.box(0.32, 0.18, 0.32, stone, 0, 0.21, 0);
    B.box(0.075, 0.92, 0.075, wood, 0, 0.74, 0);
    B.box(0.065, 0.075, 0.48, wood, 0, 0.98, 0);
    B.box(0.20, 0.032, 0.32, roof, 0.01, 1.24, -0.12,  0.55, 0, 0);
    B.box(0.20, 0.032, 0.32, roof, 0.01, 1.24,  0.12, -0.55, 0, 0);
    B.box(0.03, 0.20, 0.14, brass, 0.045, 0.94, 0);
    return B.build(jitter(0.035), jitter(0.035), scale, true);

  /* -------------------- 9. CRATER (1.6 units wide, <= 160 tris) -------- */
  } else if (name === 'crater') {
    const scorch = tintHex(THREE, 0x26231e, dl * 0.4);
    const subsoil = tintHex(THREE, 0x5d4833, dl, jitter(0.03), dh);
    const rimEarth = tintHex(THREE, 0x493a29, dl);
    const outerEarth = tintHex(THREE, 0x5a503a, dl);

    const segs = 14;
    // Concentric rings: r=0 (center), r1=0.26 (pit edge), r2=0.52 (raised jagged rim), r3=0.80 (outer apron = 1.6 wide)
    const ringDef = [
      { r: 0.26, y: 0.025, col: scorch,   wob: 0.04 },
      { r: 0.52, y: 0.175, col: subsoil,  wob: 0.07 },
      { r: 0.68, y: 0.085, col: rimEarth, wob: 0.06 },
      { r: 0.80, y: 0.000, col: outerEarth, wob: 0.05 },
    ];
    const rings = [];
    for (let ri = 0; ri < ringDef.length; ri++) {
      const d = ringDef[ri];
      const pts = [];
      for (let s = 0; s < segs; s++) {
        const a = (s / segs) * Math.PI * 2;
        const rr = d.r * (1 + jitter(d.wob));
        const yy = d.y > 0 ? d.y * (1 + jitter(0.22)) : 0;
        pts.push([Math.cos(a) * rr, yy, Math.sin(a) * rr]);
      }
      rings.push(pts);
    }

    const pos = [];
    const col = [];
    const pushV = (p, c) => { pos.push(p[0], p[1], p[2]); col.push(c.r, c.g, c.b); };
    const center = [0, 0.008, 0];

    // Center fan (14 tris)
    for (let s = 0; s < segs; s++) {
      const sn = (s + 1) % segs;
      pushV(center, scorch);
      pushV(rings[0][sn], scorch);
      pushV(rings[0][s], scorch);
    }
    // 3 radial bands (3 x 14 x 2 = 84 tris; total mesh = 98 tris)
    for (let ri = 0; ri < rings.length - 1; ri++) {
      const cA = ringDef[ri].col;
      const cB = ringDef[ri + 1].col;
      for (let s = 0; s < segs; s++) {
        const sn = (s + 1) % segs;
        const a = rings[ri][s], b = rings[ri][sn];
        const c = rings[ri + 1][sn], d = rings[ri + 1][s];
        pushV(a, cA); pushV(b, cA); pushV(c, cB);
        pushV(a, cA); pushV(c, cB); pushV(d, cB);
      }
    }

    const craterGeo = new THREE.BufferGeometry();
    craterGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
    craterGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(col), 3));
    craterGeo.computeVertexNormals();
    B.geos.push(craterGeo);

    // 3 scattered earth clods around rim (3 x 12 = 36 tris; grand total = 134 tris <= 160!)
    for (let i = 0; i < 3; i++) {
      const a = rng() * Math.PI * 2;
      const dist = 0.48 + rng() * 0.22;
      const sz = 0.07 + rng() * 0.05;
      B.box(sz * 1.3, sz * 0.8, sz, rimEarth, Math.cos(a) * dist, 0.11, Math.sin(a) * dist, jitter(0.5), rng() * 3, jitter(0.5));
    }
    return B.build(0, 0, 1 + jitter(0.05), true);

  /* -------------------- 10. SANDBAGS (<= 300 tris) --------------------- */
  } else if (name === 'sandbags') {
    const bagA = tintHex(THREE, 0x9c8b68, dl, jitter(0.03), dh);
    const bagB = tintHex(THREE, 0x8d7e5e, dl - 0.02, jitter(0.03), dh);
    const bagC = tintHex(THREE, 0x7c7456, dl + 0.01, jitter(0.03), dh);
    const cols = [bagA, bagB, bagC];
    const bagProto = makeSandbagGeo(THREE, 0.25, 0.13, 0.17); // 24 tris? Let's check: 6-sided cyl = 24 tris!
    // Wait: 6-sided closed cyl = 6*2 sides + 6*2 caps = 24 tris!
    // 11 bags x 24 = 264 tris <= 300! Let's do a crisp 3-course curved parapet of 11 plump bags (5 + 4 + 2, or 5 + 4 + 3 = 12 x 24 = 288 <= 300!)
    const courses = [
      { n: 5, y: 0.055, span: 1.18, arc: 0.18 },
      { n: 4, y: 0.145, span: 0.94, arc: 0.16 },
      { n: 3, y: 0.235, span: 0.70, arc: 0.14 },
    ];
    let idx = 0;
    for (const c of courses) {
      for (let i = 0; i < c.n; i++) {
        const f = c.n === 1 ? 0 : (i / (c.n - 1)) - 0.5;
        const x = f * c.span + jitter(0.015);
        const z = -c.arc * (1 - 4 * f * f) + jitter(0.015);
        const yaw = -f * 0.55 + jitter(0.08);
        B.add(
          bagProto,
          cols[(idx++) % cols.length],
          x,
          c.y + jitter(0.006),
          z,
          jitter(0.05),
          yaw,
          jitter(0.05),
          1 + jitter(0.06),
          1 + jitter(0.06),
          1 + jitter(0.06)
        );
      }
    }
    return B.build(jitter(0.015), jitter(0.015), scale, true);
  }

  return null;
}
