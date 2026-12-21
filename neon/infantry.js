/* ============================================================
   Neon Visual Job 3: Infantry Squad Figures (Autumn Forge 1985)

   Contract:
     export function buildSquadGeo(THREE, side, pose)
       -> BufferGeometry (ground at y = 0, facing +x, vertexColors)

   side: 'US' (6-man rifle squad: 4x M16A1, 1x M60, 1x M47 Dragon)
       | 'SU' (7-man motor-rifle squad: 5x AKM/AK-74, 1x RPK, 1x RPG-7)
   pose: 'dug'  (prone / in foxholes in a loose line, ~6 m / 2.0 u ahead)
       | 'move' (crouched, walking in a staggered file)
       | 'fire' (kneeling, rifles up in a firing line)

   Scale: 1 unit ~ 3 m; a standing soldier (1.8 m) is ~0.60 units tall.
   Budget: <= 1,200 triangles per squad, single vertex-colored mesh.
   ============================================================ */

const PAL = {
  US: {
    // Woodland BDU / olive drab + M1 steel helmet
    bduA: 0x4b5937,
    bduB: 0x5d4c35,
    web: 0x3b4129,
    helmet: 0x445132,
    skin: 0xc99c7a,
    boot: 0x201f1c,
    gun: 0x252724,
    tube: 0x555d3b,
    accent: 0xc8c3ad,
    dirt: 0x6b5840,
  },
  SU: {
    // Khaki-olive field uniform + SSh-68 olive-green steel helmet
    bduA: 0x7a6f4b,
    bduB: 0x6c6242,
    web: 0x5b4a33,
    helmet: 0x485634,
    skin: 0xc99c7a,
    boot: 0x1e1d1a,
    gun: 0x262624,
    wood: 0x764c2b,
    tube: 0x4c5436,
    accent: 0x3c4a2e,
    dirt: 0x6b5840,
  },
};

function makeBuilder(THREE) {
  const parts = [];
  const mat = new THREE.Matrix4();
  const quat = new THREE.Quaternion();
  const euler = new THREE.Euler();
  const pos = new THREE.Vector3();
  const scl = new THREE.Vector3(1, 1, 1);
  const col = new THREE.Color();

  function addBox(l, h, w, hex, x, y, z, rx = 0, ry = 0, rz = 0) {
    const g = new THREE.BoxGeometry(l, h, w).toNonIndexed();
    euler.set(rx, ry, rz);
    quat.setFromEuler(euler);
    pos.set(x, y, z);
    mat.compose(pos, quat, scl);
    g.applyMatrix4(mat);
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

  function build() {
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

    // Bake subtle ambient occlusion into vertex colors (ground contact + undersides)
    for (let i = 0; i < total; i++) {
      const y = P[i * 3 + 1];
      const ny = N[i * 3 + 1];
      let ao = 1.0;
      if (ny < 0) ao *= 0.68 + 0.32 * (1 + ny);
      else if (ny > 0.6) ao *= 1.06;
      if (y < 0.16) ao *= 0.72 + 0.28 * Math.max(0, y / 0.16);
      C[i * 3] = Math.min(1, C[i * 3] * ao);
      C[i * 3 + 1] = Math.min(1, C[i * 3 + 1] * ao);
      C[i * 3 + 2] = Math.min(1, C[i * 3 + 2] * ao);
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(P, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(N, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(C, 3));
    return geo;
  }

  return { addBox, build };
}

function addWeapon(B, side, role, wx, wy, wz, pitch, yaw, p) {
  const cp = Math.cos(pitch), sp = Math.sin(pitch);
  const cy = Math.cos(yaw), sy = Math.sin(yaw);
  const fwd = (d) => [wx + d * cp * cy, wy + d * sp, wz - d * cp * sy];

  if (role === 'm16') {
    const [bx, by, bz] = fwd(0.11);
    B.addBox(0.34, 0.036, 0.034, p.gun, bx, by, bz, 0, yaw, pitch);
    const [hx, hy, hz] = fwd(0.05);
    B.addBox(0.10, 0.036, 0.028, p.gun, hx, hy + 0.026, hz, 0, yaw, pitch); // carry handle
  } else if (role === 'm60') {
    const [bx, by, bz] = fwd(0.15);
    B.addBox(0.42, 0.048, 0.046, p.gun, bx, by, bz, 0, yaw, pitch);
    const [ax, ay, az] = fwd(0.10);
    B.addBox(0.07, 0.065, 0.08, p.web, ax, ay - 0.025, az + 0.035, 0, yaw, pitch); // ammo pouch
    const [px, py, pz] = fwd(0.30);
    B.addBox(0.025, 0.08, 0.08, p.gun, px, py - 0.04, pz, 0, yaw, pitch); // bipod
  } else if (role === 'dragon') {
    // M47 Dragon ATGM: chunky olive tube on shoulder with flared white/tan rear & tracker
    const [tx, ty, tz] = fwd(0.06);
    B.addBox(0.42, 0.072, 0.072, p.tube, tx, ty + 0.04, tz, 0, yaw, pitch);
    const [rx, ry, rz] = fwd(-0.14);
    B.addBox(0.07, 0.095, 0.095, p.accent, rx, ry + 0.04, rz, 0, yaw, pitch);
  } else if (role === 'ak') {
    const [bx, by, bz] = fwd(0.12);
    B.addBox(0.30, 0.036, 0.032, p.gun, bx, by, bz, 0, yaw, pitch);
    const [sx, sy, sz] = fwd(-0.02);
    B.addBox(0.11, 0.038, 0.034, p.wood, sx, sy - 0.005, sz, 0, yaw, pitch); // wooden stock
    const [mx, my, mz] = fwd(0.11);
    B.addBox(0.035, 0.075, 0.026, p.gun, mx, my - 0.045, mz, 0, yaw, pitch + 0.25); // curved mag
  } else if (role === 'rpk') {
    const [bx, by, bz] = fwd(0.16);
    B.addBox(0.40, 0.040, 0.038, p.gun, bx, by, bz, 0, yaw, pitch);
    const [sx, sy, sz] = fwd(-0.02);
    B.addBox(0.11, 0.042, 0.036, p.wood, sx, sy - 0.005, sz, 0, yaw, pitch);
    const [mx, my, mz] = fwd(0.13);
    B.addBox(0.04, 0.10, 0.032, p.gun, mx, my - 0.055, mz, 0, yaw, pitch + 0.18); // long RPK mag
  } else if (role === 'rpg') {
    // RPG-7: long dark tube + bulbous olive warhead protruding in front
    const [tx, ty, tz] = fwd(0.04);
    B.addBox(0.42, 0.044, 0.044, p.gun, tx, ty + 0.035, tz, 0, yaw, pitch);
    const [wx2, wy2, wz2] = fwd(0.28);
    B.addBox(0.12, 0.078, 0.078, p.accent, wx2, wy2 + 0.035, wz2, 0, yaw, pitch); // PG-7 warhead
    const [rx, ry, rz] = fwd(-0.18);
    B.addBox(0.06, 0.062, 0.062, p.gun, rx, ry + 0.035, rz, 0, yaw, pitch); // rear venturi
  }
}

function addSoldier(B, side, pose, role, x, z, yaw, idx) {
  const p = PAL[side] || PAL.US;
  const tunic = idx % 2 === 0 ? p.bduA : p.bduB;
  const pants = idx % 2 === 0 ? p.bduB : p.bduA;

  // Local offset helper rotated by soldier yaw around (x, z)
  const cy = Math.cos(yaw), sy = Math.sin(yaw);
  const place = (lx, ly, lz, l, h, w, hex, rx = 0, ry = 0, rz = 0) => {
    const wx = x + lx * cy + lz * sy;
    const wz = z - lx * sy + lz * cy;
    B.addBox(l, h, w, hex, wx, ly, wz, rx, yaw + ry, rz);
  };

  if (pose === 'dug') {
    // Foxhole dirt parapet in front + prone/dug-in soldier peeking over rim
    place(0.18, 0.07, 0, 0.24, 0.14, 0.44, p.dirt, 0, 0, -0.18);
    // Prone/low torso & webbing behind parapet
    place(-0.10, 0.12, 0, 0.28, 0.14, 0.20, tunic, 0, 0, -0.12);
    // Low legs stretched behind
    place(-0.34, 0.06, 0.045, 0.24, 0.09, 0.075, pants);
    place(-0.34, 0.06, -0.045, 0.24, 0.09, 0.075, pants);
    // Head + helmet peeking up
    place(0.05, 0.21, 0, 0.095, 0.095, 0.095, p.skin);
    place(0.04, 0.255, 0, 0.125, 0.07, 0.13, p.helmet, 0, 0, side === 'SU' ? -0.12 : 0);
    // Arms braced forward on parapet
    place(0.10, 0.15, 0.08, 0.16, 0.06, 0.06, tunic, 0, -0.25, 0.15);
    place(0.10, 0.15, -0.08, 0.16, 0.06, 0.06, tunic, 0, 0.25, 0.15);
    // Weapon resting over foxhole rim
    const wx = x + 0.14 * cy + 0.04 * sy;
    const wz = z - 0.14 * sy + 0.04 * cy;
    addWeapon(B, side, role, wx, 0.18, wz, 0.04, yaw, p);

  } else if (pose === 'fire') {
    // Kneeling firing stance (~0.46 units tall), rifles/AT raised
    // Rear kneeling leg + front planted leg
    place(-0.08, 0.055, 0.055, 0.22, 0.10, 0.085, pants);
    place(0.06, 0.11, -0.065, 0.11, 0.20, 0.085, pants, 0, 0, 0.12);
    // Leaning-forward torso + pack/webbing
    place(-0.01, 0.26, 0, 0.14, 0.21, 0.20, tunic, 0, 0, -0.16);
    place(-0.09, 0.27, 0, 0.07, 0.15, 0.15, p.web, 0, 0, -0.16);
    // Head + helmet
    place(0.03, 0.40, 0, 0.095, 0.095, 0.095, p.skin);
    place(0.02, 0.445, 0, 0.125, 0.072, 0.132, p.helmet, 0, 0, side === 'SU' ? -0.12 : 0);
    // Raised aiming arms
    place(0.09, 0.30, 0.08, 0.17, 0.062, 0.062, tunic, 0, -0.28, 0.12);
    place(0.11, 0.29, -0.07, 0.18, 0.062, 0.062, tunic, 0, 0.32, 0.16);
    // Shouldered weapon aimed forward (+x)
    const wx = x + 0.10 * cy + 0.05 * sy;
    const wz = z - 0.10 * sy + 0.05 * cy;
    addWeapon(B, side, role, wx, 0.325, wz, 0.05, yaw, p);

  } else {
    // 'move': crouched combat walk (~0.54 units tall), alternating stride
    const stride = idx % 2 === 0 ? 1 : -1;
    // Left & right legs mid-stride
    place(0.06 * stride, 0.13, 0.055, 0.10, 0.24, 0.08, pants, 0, 0, -0.26 * stride);
    place(-0.06 * stride, 0.13, -0.055, 0.10, 0.24, 0.08, pants, 0, 0, 0.26 * stride);
    // Boots
    place(0.09 * stride, 0.03, 0.055, 0.11, 0.055, 0.078, p.boot);
    place(-0.09 * stride, 0.03, -0.055, 0.11, 0.055, 0.078, p.boot);
    // Crouched torso leaning forward + pack
    place(0.02, 0.33, 0, 0.14, 0.22, 0.20, tunic, 0, 0, -0.22);
    place(-0.07, 0.35, 0, 0.075, 0.16, 0.15, p.web, 0, 0, -0.22);
    // Head + helmet
    place(0.07, 0.47, 0, 0.095, 0.095, 0.095, p.skin);
    place(0.06, 0.515, 0, 0.125, 0.072, 0.132, p.helmet, 0, 0, side === 'SU' ? -0.14 : 0);
    // Arms carrying weapon across chest / at port arms
    place(0.11, 0.34, 0.08, 0.16, 0.062, 0.062, tunic, 0, -0.35, -0.25);
    place(0.12, 0.34, -0.07, 0.16, 0.062, 0.062, tunic, 0, 0.35, -0.15);
    const wx = x + 0.12 * cy + 0.04 * sy;
    const wz = z - 0.12 * sy + 0.04 * cy;
    const carryPitch = (role === 'dragon' || role === 'rpg') ? 0.18 : -0.18;
    addWeapon(B, side, role, wx, 0.34, wz, carryPitch, yaw - 0.22, p);
  }
}

export function buildSquadGeo(THREE, side = 'US', pose = 'fire') {
  const isSU = side === 'SU';
  const roles = isSU
    ? ['ak', 'rpk', 'ak', 'rpg', 'ak', 'ak', 'ak']         // 7 Soviet motor-riflemen
    : ['m16', 'm60', 'm16', 'dragon', 'm16', 'm16'];       // 6 US riflemen

  const B = makeBuilder(THREE);
  const count = roles.length;

  for (let i = 0; i < count; i++) {
    const frac = count > 1 ? i / (count - 1) - 0.5 : 0; // -0.5 .. +0.5
    let x = 0, z = 0, yaw = 0;

    if (pose === 'dug') {
      // Loose defensive line ~6 m (2.0 u) ahead of the carrier
      const stagger = ((i % 3) - 1) * 0.22;
      x = 2.05 + stagger;
      z = frac * (isSU ? 3.8 : 3.4);
      yaw = -frac * 0.18; // subtle fan outward
    } else if (pose === 'move') {
      // Crouched, walking in a staggered combat file
      x = 1.65 - i * (isSU ? 0.56 : 0.62);
      z = (i % 2 === 0 ? 1 : -1) * 0.28;
      yaw = (i % 2 === 0 ? -0.06 : 0.06);
    } else {
      // 'fire': kneeling skirmish line facing +x
      const stagger = (i % 2 === 0 ? 0.16 : -0.16);
      x = 1.85 + stagger;
      z = frac * (isSU ? 3.7 : 3.3);
      yaw = -frac * 0.15;
    }

    addSoldier(B, isSU ? 'SU' : 'US', pose, roles[i], x, z, yaw, i);
  }

  return B.build();
}
