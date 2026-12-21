/* ============================================================
   Neon Air Job 2: Close-Up Soldiers (Autumn Forge, Hof Gap 1985)

   Contract:
     export function buildSoldierGeo(THREE, side, role, pose, seed)
       -> BufferGeometry (feet at y = 0, facing +x, position/normal/color)

   side: 'US' | 'SU'
   role: 'rifle' | 'mg' | 'at' | 'leader'
   pose: 'stand' | 'kneel' | 'prone' | 'run'
   seed: number (varies pose slightly and camo phase)

   Scale: matches neon/infantry.js (~0.60 units standing height, 1 u ~ 3 m).
   Budget: <= 450 triangles per soldier, single vertex-colored BufferGeometry.
   ============================================================ */

const PAL = {
  US: {
    base: 0x4b5a36,     // M81 Woodland base tag (replaced by 4-color vertex camo)
    web: 0x3b422a,      // ALICE webbing / suspenders / pouches
    pack: 0x454d32,     // ALICE medium rucksack
    helmet: 0x435032,   // Helmet cover base (camo-eligible)
    band: 0x262920,     // Helmet cat-eye band
    skin: 0xc99c7a,
    boot: 0x1b1a18,     // Black leather combat boots
    gun: 0x232523,      // Parkerized steel / black furniture
    gunDark: 0x171817,
    tube: 0x525a38,     // M47 Dragon launch tube
    accent: 0xd4cfb8,   // Dragon rear endcap / tracker accent
    radio: 0x3d462e,    // AN/PRC-77 radio
  },
  SU: {
    base: 0x7c704a,     // Soviet khaki-olive M69/Afghanka field uniform
    web: 0x5b4a33,      // Leather/canvas belt & Y-harness
    pack: 0x6b6040,     // Veshmeshok / RD-54 field pack
    helmet: 0x485734,   // SSh-68 painted olive-green steel helmet
    band: 0x3a4629,
    skin: 0xc99c7a,
    boot: 0x1c1b19,     // Black kirza jackboots
    gun: 0x252624,      // Blued steel
    gunDark: 0x181918,
    wood: 0x7a4b28,     // AK-74/RPK laminated wood furniture
    bakelite: 0x994a24, // Orange-brown bakelite magazine
    tube: 0x495234,     // RPG-7 warhead / tube olive
    accent: 0x3a462c,
    radio: 0x4d5438,    // R-107M / R-126 squad radio
  },
};

// M81 US Woodland 4-color vertex palette: Forest Green, Field Brown, Khaki Tan, Black
const WOODLAND_COLS = [0x3d4f2f, 0x5d442d, 0x7d724f, 0x1e201b];

function seededRand(seed) {
  let s = (Math.floor(seed * 1000) ^ 0x6d2b79f5) >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeBuilder(THREE) {
  const parts = [];
  const mat = new THREE.Matrix4();
  const quat = new THREE.Quaternion();
  const euler = new THREE.Euler();
  const pos = new THREE.Vector3();
  const scl = new THREE.Vector3(1, 1, 1);
  const col = new THREE.Color();
  const upVec = new THREE.Vector3(0, 1, 0);
  const dirVec = new THREE.Vector3();

  function pushGeo(geo, hex, m) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    g.applyMatrix4(m);
    col.setHex(hex);
    const n = g.attributes.position.count;
    const arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      arr[i * 3] = col.r;
      arr[i * 3 + 1] = col.g;
      arr[i * 3 + 2] = col.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    if (g.attributes.uv) g.deleteAttribute('uv');
    parts.push(g);
  }

  function addBox(l, h, w, hex, x, y, z, rx = 0, ry = 0, rz = 0) {
    euler.set(rx, ry, rz);
    quat.setFromEuler(euler);
    pos.set(x, y, z);
    mat.compose(pos, quat, scl);
    pushGeo(new THREE.BoxGeometry(l, h, w), hex, mat);
  }

  function addCyl(r1, r2, len, hex, x, y, z, rx = 0, ry = 0, rz = 0, seg = 5, open = false) {
    euler.set(rx, ry, rz);
    quat.setFromEuler(euler);
    pos.set(x, y, z);
    mat.compose(pos, quat, scl);
    pushGeo(new THREE.CylinderGeometry(r1, r2, len, seg, 1, open), hex, mat);
  }

  // Rounded limb segment connecting 3D points a -> b (tapered cylinder, very low tri count)
  function addLimb(a, b, rA, rB, hex, seg = 5, open = false) {
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
    const len = Math.hypot(dx, dy, dz);
    if (len < 1e-4) return;
    dirVec.set(dx / len, dy / len, dz / len);
    quat.setFromUnitVectors(upVec, dirVec);
    pos.set((a[0] + b[0]) * 0.5, (a[1] + b[1]) * 0.5, (a[2] + b[2]) * 0.5);
    mat.compose(pos, quat, scl);
    pushGeo(new THREE.CylinderGeometry(rB, rA, len, seg, 1, open), hex, mat);
  }

  function addSphere(r, sx, sy, sz, hex, x, y, z, ws = 6, hs = 4) {
    const g = new THREE.SphereGeometry(r, ws, hs);
    g.scale(sx, sy, sz);
    euler.set(0, 0, 0);
    quat.setFromEuler(euler);
    pos.set(x, y, z);
    mat.compose(pos, quat, scl);
    pushGeo(g, hex, mat);
  }

  function addHelmet(side, x, y, z, pitch, yaw, p) {
    // UNSURE: In autumn 1985 USAREUR units were mid-transition between the steel M1 helmet
    // and the new PASGT ("Fritz") Kevlar helmet; we model a flared PASGT/M1-compatible silhouette.
    const dome = new THREE.SphereGeometry(0.068, 7, 4, 0, Math.PI * 2, 0, Math.PI * 0.58);
    if (side === 'US') {
      dome.scale(1.10, 0.94, 1.06); // PASGT slightly deeper ear/neck cover
    } else {
      dome.scale(1.08, 0.90, 1.02); // Soviet SSh-68 sloped crown
    }
    euler.set(0, yaw, pitch + (side === 'SU' ? -0.10 : 0.04));
    quat.setFromEuler(euler);
    pos.set(x, y, z);
    mat.compose(pos, quat, scl);
    pushGeo(dome, p.helmet, mat);

    // Flared lower helmet rim / skirt
    const rim = new THREE.CylinderGeometry(0.066, 0.075, 0.024, 7, 1, true);
    rim.scale(1.10, 1.0, 1.05);
    pos.set(x - Math.sin(pitch) * 0.01, y - 0.012, z);
    mat.compose(pos, quat, scl);
    pushGeo(rim, side === 'US' ? p.band : p.helmet, mat);
  }

  function build(side, baseHex, helmetHex, seed) {
    let total = 0;
    for (const g of parts) total += g.attributes.position.count;
    const P = new Float32Array(total * 3);
    const N = new Float32Array(total * 3);
    const C = new Float32Array(total * 3);
    let off = 0;
    for (const g of parts) {
      P.set(g.attributes.position.array, off * 3);
      N.set(g.attributes.normal.array, off * 3);
      C.set(g.attributes.color.array, off * 3);
      off += g.attributes.position.count;
    }

    const baseC = new THREE.Color(baseHex);
    const helmC = new THREE.Color(helmetHex);
    const wlCols = WOODLAND_COLS.map((h) => new THREE.Color(h));
    const tmp = new THREE.Color();
    const eps = 0.04;
    const ph = seed * 1.73;

    for (let i = 0; i < total; i++) {
      const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2];
      const ny = N[i * 3 + 1];
      let r = C[i * 3], g = C[i * 3 + 1], b = C[i * 3 + 2];

      const isUniform = Math.abs(r - baseC.r) < eps && Math.abs(g - baseC.g) < eps && Math.abs(b - baseC.b) < eps;
      const isHelm = side === 'US' && Math.abs(r - helmC.r) < eps && Math.abs(g - helmC.g) < eps && Math.abs(b - helmC.b) < eps;

      if (isUniform || isHelm) {
        if (side === 'US') {
          // 4-color M81 Woodland camouflage by vertex position
          const f = Math.sin(x * 16.5 + y * 13.0 + z * 14.0 + ph) * 0.55
                  + Math.cos(x * 11.0 - z * 18.0 + y * 9.5 - ph * 0.6) * 0.45;
          if (f > 0.36) tmp.copy(wlCols[1]);       // brown
          else if (f > 0.14) tmp.copy(wlCols[2]);  // tan
          else if (f < -0.42) tmp.copy(wlCols[3]); // black
          else tmp.copy(wlCols[0]);                // forest green
          r = tmp.r; g = tmp.g; b = tmp.b;
        } else {
          // Soviet khaki: subtle fabric shading variation
          const v = 0.93 + 0.09 * Math.sin(x * 12 + y * 14 + z * 11 + ph);
          r = Math.min(1, r * v); g = Math.min(1, g * v); b = Math.min(1, b * v);
        }
      }

      // Baked AO: ground contact + underside darkening + top sky lift
      let ao = 1.0;
      if (ny < 0) ao *= 0.66 + 0.34 * (1 + ny);
      else if (ny > 0.6) ao *= 1.05;
      if (y < 0.14) ao *= 0.72 + 0.28 * Math.max(0, y / 0.14);

      C[i * 3] = Math.min(1, r * ao);
      C[i * 3 + 1] = Math.min(1, g * ao);
      C[i * 3 + 2] = Math.min(1, b * ao);
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(P, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(N, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(C, 3));
    return geo;
  }

  return { addBox, addCyl, addLimb, addSphere, addHelmet, build };
}

function addWeapon(B, side, role, wx, wy, wz, pitch, yaw, p) {
  const cp = Math.cos(pitch), sp = Math.sin(pitch);
  const cy = Math.cos(yaw), sy = Math.sin(yaw);
  const pt = (d, up = 0, right = 0) => [
    wx + d * cp * cy - up * sp * cy + right * sy,
    wy + d * sp + up * cp,
    wz - d * cp * sy + up * sp * sy + right * cy,
  ];
  const seg = (d0, d1, up0, up1, r0, r1, hex, sides = 5, right = 0, open = true) => {
    B.addLimb(pt(d0, up0, right), pt(d1, up1, right), r0, r1, hex, sides, open);
  };

  if (side === 'US') {
    if (role === 'mg') {
      // M60 GPMG: receiver, long barrel, gas tube, side ammo pouch, folded/deployed bipod
      const [rx, ry, rz] = pt(0.06, 0, 0);
      B.addBox(0.20, 0.042, 0.036, p.gun, rx, ry, rz, 0, yaw, pitch);
      seg(-0.10, -0.02, -0.006, 0.0, 0.020, 0.022, p.gunDark, 5); // buttstock
      seg(0.15, 0.37, 0.008, 0.008, 0.011, 0.009, p.gun, 5);      // long barrel
      seg(0.15, 0.30, -0.010, -0.010, 0.009, 0.009, p.gunDark, 4); // gas cylinder
      const [ax, ay, az] = pt(0.08, -0.022, -0.036);
      B.addBox(0.06, 0.06, 0.045, p.web, ax, ay, az, 0, yaw, pitch); // ammo pouch
      seg(0.31, 0.33, -0.005, -0.075, 0.006, 0.005, p.gunDark, 4, 0.028); // bipod R
      seg(0.31, 0.33, -0.005, -0.075, 0.006, 0.005, p.gunDark, 4, -0.028); // bipod L
    } else if (role === 'at') {
      // M47 Dragon ATGM: chunky olive tube on shoulder, flared tan rear endcap, day tracker
      seg(-0.19, 0.24, 0.042, 0.042, 0.036, 0.036, p.tube, 6);
      seg(-0.22, -0.16, 0.042, 0.042, 0.046, 0.038, p.accent, 6); // flared rear endcap
      seg(0.22, 0.26, 0.042, 0.042, 0.042, 0.042, p.accent, 6);   // front ring
      const [tx, ty, tz] = pt(0.04, 0.082, -0.028);
      B.addBox(0.09, 0.042, 0.042, p.gunDark, tx, ty, tz, 0, yaw, pitch); // day tracker
    } else {
      // M16A1 ('rifle' & 'leader'): buttstock, receiver + carry handle, triangular handguard, barrel, mag
      const [rx, ry, rz] = pt(0.06, 0.0, 0);
      B.addBox(0.14, 0.032, 0.024, p.gun, rx, ry, rz, 0, yaw, pitch); // receiver
      const [hx, hy, hz] = pt(0.04, 0.024, 0);
      B.addBox(0.09, 0.020, 0.018, p.gun, hx, hy, hz, 0, yaw, pitch); // iconic carry handle
      seg(-0.09, 0.0, -0.004, 0.0, 0.018, 0.015, p.gunDark, 5);       // straight stock
      seg(0.12, 0.23, 0.002, 0.002, 0.016, 0.011, p.gunDark, 5);      // triangular handguard
      seg(0.22, 0.34, 0.004, 0.004, 0.007, 0.006, p.gun, 4);          // slender barrel + front sight
      const [mx, my, mz] = pt(0.08, -0.038, 0);
      B.addBox(0.026, 0.062, 0.016, p.gunDark, mx, my, mz, 0, yaw, pitch + 0.14); // 30rd magazine
    }
  } else {
    if (role === 'mg') {
      // RPK-74: wooden stock, long barrel, bipod, long curved bakelite magazine
      const [rx, ry, rz] = pt(0.06, 0, 0);
      B.addBox(0.15, 0.032, 0.026, p.gun, rx, ry, rz, 0, yaw, pitch);
      seg(-0.09, 0.0, -0.008, 0.0, 0.019, 0.015, p.wood, 5);          // wood stock
      seg(0.12, 0.22, 0.0, 0.0, 0.015, 0.013, p.wood, 5);             // wood handguard
      seg(0.21, 0.38, 0.004, 0.004, 0.009, 0.008, p.gun, 5);          // long heavy barrel
      const [mx, my, mz] = pt(0.10, -0.052, 0);
      B.addBox(0.028, 0.095, 0.018, p.bakelite, mx, my, mz, 0, yaw, pitch + 0.22); // 45rd bakelite mag
      seg(0.34, 0.35, -0.004, -0.072, 0.005, 0.004, p.gunDark, 4, 0.024);
      seg(0.34, 0.35, -0.004, -0.072, 0.005, 0.004, p.gunDark, 4, -0.024);
    } else if (role === 'at') {
      // RPG-7: long dark tube, flared rear venturi, bulbous PG-7 warhead protruding in front
      seg(-0.18, 0.22, 0.042, 0.042, 0.018, 0.018, p.gun, 6);
      seg(-0.24, -0.17, 0.042, 0.042, 0.030, 0.018, p.gunDark, 6);    // flared exhaust cone
      seg(0.22, 0.30, 0.042, 0.042, 0.016, 0.036, p.tube, 6);         // PG-7 rear cone
      seg(0.30, 0.37, 0.042, 0.042, 0.036, 0.008, p.tube, 6);         // PG-7 warhead nose
      const [sx, sy, sz] = pt(0.05, 0.076, -0.022);
      B.addBox(0.05, 0.034, 0.020, p.gunDark, sx, sy, sz, 0, yaw, pitch); // PGO-7 sight
    } else {
      // AK-74 ('rifle' & 'leader'): angled wood stock, wood handguard, curved bakelite mag, gas tube
      const [rx, ry, rz] = pt(0.06, 0, 0);
      B.addBox(0.14, 0.030, 0.024, p.gun, rx, ry, rz, 0, yaw, pitch);
      seg(-0.08, 0.0, -0.010, 0.0, 0.018, 0.014, p.wood, 5);          // wood buttstock
      seg(0.12, 0.21, 0.0, 0.0, 0.014, 0.012, p.wood, 5);             // wood foregrip
      seg(0.20, 0.32, 0.004, 0.004, 0.008, 0.007, p.gun, 4);          // barrel + muzzle brake
      const [mx, my, mz] = pt(0.09, -0.042, 0);
      B.addBox(0.026, 0.072, 0.016, p.bakelite, mx, my, mz, 0, yaw, pitch + 0.26); // curved bakelite mag
    }
  }
}

/* ==================== MAIN EXPORT ==================== */

export function buildSoldierGeo(THREE, side = 'US', role = 'rifle', pose = 'stand', seed = 0) {
  const isSU = side === 'SU';
  const sideKey = isSU ? 'SU' : 'US';
  const p = PAL[sideKey];
  const rand = seededRand(seed + (isSU ? 17 : 3));

  // Subtle deterministic pose variation from seed
  const headYaw = (rand() - 0.5) * 0.26;
  const torsoTwist = (rand() - 0.5) * 0.14;
  const aimJitter = (rand() - 0.5) * 0.08;
  const strideSign = rand() > 0.5 ? 1 : -1;

  const B = makeBuilder(THREE);

  // Articulated joint layout per pose (feet/boots sit at y = 0, facing +x)
  let hip, chest, neck, headPos, headPitch;
  let lHip, lKnee, lAnkle, rHip, rKnee, rAnkle;
  let lSh, lElb, lHand, rSh, rElb, rHand;
  let wPos, wPitch, wYaw;

  if (pose === 'prone') {
    // Prone firing stance (~0.24 units tall, belly & boots at y ~ 0.03)
    hip     = [-0.14, 0.065, 0];
    chest   = [ 0.04, 0.095, 0];
    neck    = [ 0.12, 0.130, 0];
    headPos = [ 0.15, 0.175, 0];
    headPitch = 0.18;

    lHip   = [-0.15, 0.055, -0.048]; lKnee  = [-0.28, 0.045, -0.070]; lAnkle = [-0.41, 0.032, -0.082];
    rHip   = [-0.15, 0.055,  0.048]; rKnee  = [-0.28, 0.045,  0.072]; rAnkle = [-0.41, 0.032,  0.085];

    lSh    = [ 0.06, 0.110, -0.075]; lElb   = [ 0.16, 0.050, -0.085]; lHand  = [ 0.24, 0.115, -0.012];
    rSh    = [ 0.06, 0.110,  0.075]; rElb   = [ 0.12, 0.050,  0.090]; rHand  = [ 0.15, 0.115,  0.025];

    wPos   = [ 0.15, 0.125,  0.015];
    wPitch = 0.05 + aimJitter;
    wYaw   = headYaw * 0.4;

  } else if (pose === 'kneel') {
    // Kneeling firing stance (~0.46 units tall)
    hip     = [-0.03, 0.185, 0];
    chest   = [ 0.02, 0.325, 0];
    neck    = [ 0.04, 0.365, 0];
    headPos = [ 0.05, 0.415, 0];
    headPitch = -0.06;

    // Left leg planted forward, right knee down on ground
    lHip   = [-0.02, 0.180, -0.050]; lKnee  = [ 0.09, 0.165, -0.065]; lAnkle = [ 0.08, 0.028, -0.065];
    rHip   = [-0.04, 0.175,  0.050]; rKnee  = [-0.01, 0.034,  0.065]; rAnkle = [-0.15, 0.032,  0.065];

    lSh    = [ 0.02, 0.325, -0.078]; lElb   = [ 0.11, 0.245, -0.068]; lHand  = [ 0.20, 0.315, -0.005];
    rSh    = [ 0.01, 0.325,  0.078]; rElb   = [ 0.05, 0.255,  0.105]; rHand  = [ 0.11, 0.315,  0.030];

    wPos   = [ 0.11, 0.325,  0.020];
    wPitch = 0.04 + aimJitter;
    wYaw   = torsoTwist;

  } else if (pose === 'run') {
    // Crouched combat run (~0.55 units tall, alternating bent knees & elbows)
    const s = strideSign;
    hip     = [ 0.00, 0.270, 0];
    chest   = [ 0.06, 0.415, 0];
    neck    = [ 0.08, 0.455, 0];
    headPos = [ 0.10, 0.505, 0];
    headPitch = -0.14;

    lHip   = [ 0.00, 0.265, -0.048];
    lKnee  = [ 0.07 * s, 0.155, -0.052];
    lAnkle = [ 0.09 * s - (s < 0 ? 0.04 : 0), 0.028 + (s < 0 ? 0.025 : 0), -0.052];

    rHip   = [ 0.00, 0.265,  0.048];
    rKnee  = [-0.07 * s, 0.155,  0.052];
    rAnkle = [-0.09 * s - (s > 0 ? 0.04 : 0), 0.028 + (s > 0 ? 0.025 : 0),  0.052];

    lSh    = [ 0.06, 0.410, -0.078]; lElb   = [ 0.11, 0.335, -0.095]; lHand  = [ 0.19, 0.345, -0.018];
    rSh    = [ 0.05, 0.410,  0.078]; rElb   = [ 0.04, 0.335,  0.102]; rHand  = [ 0.13, 0.330,  0.042];

    wPos   = [ 0.13, 0.340,  0.022];
    wPitch = role === 'at' ? 0.16 : -0.14 + aimJitter;
    wYaw   = -0.26 + torsoTwist;

  } else {
    // 'stand': alert ready/firing stance (~0.60 units tall)
    hip     = [ 0.00, 0.295, 0];
    chest   = [ 0.02, 0.455, 0];
    neck    = [ 0.03, 0.495, 0];
    headPos = [ 0.04, 0.545, 0];
    headPitch = -0.03;

    lHip   = [ 0.01, 0.290, -0.048]; lKnee  = [ 0.05, 0.160, -0.054]; lAnkle = [ 0.04, 0.028, -0.056];
    rHip   = [-0.01, 0.290,  0.048]; rKnee  = [-0.03, 0.160,  0.056]; rAnkle = [-0.05, 0.028,  0.060];

    lSh    = [ 0.02, 0.450, -0.080]; lElb   = [ 0.10, 0.375, -0.075]; lHand  = [ 0.20, 0.430, -0.005];
    rSh    = [ 0.01, 0.450,  0.080]; rElb   = [ 0.05, 0.380,  0.108]; rHand  = [ 0.11, 0.430,  0.032];

    wPos   = [ 0.11, 0.440,  0.022];
    wPitch = 0.03 + aimJitter;
    wYaw   = torsoTwist;
  }

  // AT role raises hands slightly to shoulder-mounted tube
  if (role === 'at' && pose !== 'prone') {
    wPos[1] += 0.022;
    wPos[2] += 0.030;
    lHand[1] += 0.030;
    rHand[1] += 0.030;
  }

  // 1. Torso & pelvis (rounded tapered cylinder, open/capped)
  B.addLimb(hip, chest, 0.068, 0.080, p.base, 6, false);
  // Shoulder cap bar to give broad jacket silhouette
  B.addLimb(lSh, rSh, 0.040, 0.040, p.base, 5, false);

  // 2. Webbing belt, ammo pouches & field pack (or leader radio + whip antenna)
  const torsoAngleZ = -Math.atan2(chest[0] - hip[0], Math.max(0.01, chest[1] - hip[1]));
  const beltY = hip[1] + (chest[1] - hip[1]) * 0.22;
  const beltX = hip[0] + (chest[0] - hip[0]) * 0.22;
  B.addCyl(0.074, 0.074, 0.026, p.web, beltX, beltY, 0, 0, 0, torsoAngleZ, 6, true);
  // Front ammo pouches on webbing
  B.addBox(0.032, 0.048, 0.034, p.web, beltX + 0.068, beltY + 0.01,  0.042, 0, 0, torsoAngleZ);
  B.addBox(0.032, 0.048, 0.034, p.web, beltX + 0.068, beltY + 0.01, -0.042, 0, 0, torsoAngleZ);

  // Back pack or squad radio (leader)
  const backX = hip[0] + (chest[0] - hip[0]) * 0.60 - Math.cos(torsoAngleZ) * 0.082;
  const backY = hip[1] + (chest[1] - hip[1]) * 0.60 - Math.sin(torsoAngleZ) * 0.082;
  if (role === 'leader') {
    B.addBox(0.065, 0.135, 0.110, p.radio, backX, backY, 0, 0, 0, torsoAngleZ);
    // Tall whip antenna (clear squad-leader silhouette!)
    B.addLimb(
      [backX - 0.01, backY + 0.06, -0.038],
      [backX - 0.04, backY + 0.34, -0.045],
      0.004, 0.002, p.gunDark, 4, true
    );
  } else {
    B.addBox(0.068, 0.125, 0.118, p.pack, backX, backY, 0, 0, 0, torsoAngleZ);
  }

  // 3. Articulated legs (thigh + calf) + combat boots
  B.addLimb(lHip, lKnee, 0.040, 0.033, p.base, 5, true);
  B.addLimb(lKnee, lAnkle, 0.032, 0.026, p.base, 5, true);
  B.addLimb(rHip, rKnee, 0.040, 0.033, p.base, 5, true);
  B.addLimb(rKnee, rAnkle, 0.032, 0.026, p.base, 5, true);

  // Boots sitting flat on y = 0 (or toe-down in prone)
  if (pose === 'prone') {
    B.addBox(0.055, 0.065, 0.042, p.boot, lAnkle[0] - 0.02, 0.033, lAnkle[2]);
    B.addBox(0.055, 0.065, 0.042, p.boot, rAnkle[0] - 0.02, 0.033, rAnkle[2]);
  } else {
    B.addBox(0.088, 0.044, 0.046, p.boot, lAnkle[0] + 0.018, Math.max(0.022, lAnkle[1] - 0.006), lAnkle[2]);
    B.addBox(0.088, 0.044, 0.046, p.boot, rAnkle[0] + 0.018, Math.max(0.022, rAnkle[1] - 0.006), rAnkle[2]);
  }

  // 4. Articulated arms (upper arm + forearm) + hands gripping weapon
  B.addLimb(lSh, lElb, 0.031, 0.025, p.base, 5, true);
  B.addLimb(lElb, lHand, 0.024, 0.020, p.base, 5, true);
  B.addLimb(rSh, rElb, 0.031, 0.025, p.base, 5, true);
  B.addLimb(rElb, rHand, 0.024, 0.020, p.base, 5, true);

  // Hands on the weapon
  B.addBox(0.032, 0.028, 0.028, p.skin, lHand[0], lHand[1], lHand[2]);
  B.addBox(0.032, 0.028, 0.028, p.skin, rHand[0], rHand[1], rHand[2]);

  // 5. Neck, rounded face under helmet, and real helmet shape
  B.addLimb(chest, headPos, 0.028, 0.026, p.skin, 5, true);
  B.addSphere(0.050, 1.04, 1.12, 0.94, p.skin, headPos[0], headPos[1], headPos[2], 6, 3);
  B.addHelmet(sideKey, headPos[0] - 0.004, headPos[1] + 0.018, headPos[2], headPitch, headYaw, p);

  // 6. Role-specific weapon
  addWeapon(B, sideKey, role, wPos[0], wPos[1], wPos[2], wPitch, wYaw, p);

  return B.build(sideKey, p.base, p.helmet, seed);
}
