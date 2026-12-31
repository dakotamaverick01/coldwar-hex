/* ============================================================
   SOLDIERS (22 Dec 2026): US Army and Soviet motor rifle infantry, autumn 1985. Metres, x forward, y up, z right.
   One body bent at real joints (no gaps at knees or elbows), hands placed on the weapon first and the arms bent to reach them.
   US: woodland uniform, PASGT helmet, M16A2, M60, Dragon, PRC-77 radio. Soviet: khaki uniform, SSh-68 helmet, jackboots, AK-74, PKM, RPG-7.
   Two versions like the vehicles: near (battle camera) and far (map).
   ============================================================ */
Object.assign(VMAT, { bdu: [0xf2f2f2, 1], bdh: [0xd2d8cc, 1], alc: [0x3f4430, 0], bt: [0x1a1917, 0], khk: [0x665d3b, 0], ssh: [0x46532f, 0], lth: [0x4a3421, 0], bag: [0x4f4c31, 0], fac: [0xb88a69, 0], arm: [0x232423, 0], lam: [0x5a351a, 0], bak: [0x5e2f17, 0], olv: [0x4c5433, 0],
  shA: [0x8d8068, 0], shB: [0x5f635a, 0], shC: [0xa1967f, 0], shD: [0x6f5f4c, 0], vst: [0x3b372f, 0], pak: [0x6d543b, 0], brd: [0x281d16, 0], ptu: [0x57483a, 0], mul: [0x4a3a2c, 0], mul2: [0x2b231c, 0], pck: [0x8a7a55, 0] });      // Afghan clothes: long shirt, vest, flat wool cap (pakol), blanket (patu); mules
if (WINTER) for (const k of ['khk', 'ssh']) VMAT[k][1] = 1;      // on a snowy map the Soviet infantry wears white oversuits as well (tools/visual/winter.py)
const SOLDIER = (() => {
  const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => add(a, b, -1), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = (a) => Math.hypot(...a), unit = (a) => { const l = len(a) || 1; return a.map((v) => v / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  /* the elbow or knee between a and b for two bones of length l1 and l2, bent toward `pole`. A hand out of reach is pulled in. */
  const joint = (a, b, l1, l2, pole) => { const v = sub(b, a), D = Math.min(len(v), (l1 + l2) * 0.995), u = unit(v), k = (l1 * l1 - l2 * l2 + D * D) / (2 * D), h = Math.sqrt(Math.max(0, l1 * l1 - k * k)), p = unit(sub(pole, u.map((q) => q * dot(pole, u)))); return [add(add(a, u, k), p, h), add(a, u, D)]; };
  /* round limb through points with a radius at each */
  const limb = (H, mat, pts, rad, n) => { let ref = null; return H.skin(mat, pts.map((p, i) => { const d = unit(sub(pts[Math.min(pts.length - 1, i + 1)], pts[Math.max(0, i - 1)])); let u = ref ? sub(ref, d.map((q) => q * dot(ref, d))) : Math.abs(d[2]) > 0.9 ? cross(d, [0, 1, 0]) : cross(d, [0, 0, 1]); u = unit(u); ref = u; const w = cross(d, u), r = rad[i]; return Array.from({ length: n }, (_, j) => { const a = (j + 0.5) / n * Math.PI * 2; return add(add(p, u, Math.cos(a) * r), w, Math.sin(a) * r); }); }), { cr: 75 }); };
  /* flat-sided bar from a to b, h tall and w wide */
  const bar = (H, mat, a, b, h, w, up = [0, 1, 0]) => { const d = unit(sub(b, a)); let s = cross(d, up); if (len(s) < 0.05) s = [0, 0, 1]; s = unit(s); const u = cross(s, d), R = (p) => [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([i, j]) => add(add(p, u, i * h / 2), s, j * w / 2)); return H.skin(mat, [R(a), R(b)]); };

  const POSE = {
    stand: { hip: [-0.03, 0.96, 0], sh: [0.05, 1.42, 0], head: [0.13, 1.64, 0.03], la: [0.27, 0.1, -0.15], ra: [-0.24, 0.1, 0.17], butt: [0.14, 1.43, 0.15], pitch: 0 },
    kneel: { hip: [-0.12, 0.54, 0], sh: [0.0, 0.99, 0], head: [0.09, 1.21, 0.03], la: [0.34, 0.1, -0.14], ra: [-0.55, 0.12, 0.16], butt: [0.1, 1.0, 0.15], pitch: 0, rk: [0.05, -1, 0.1] },
    prone: { hip: [-0.5, 0.15, 0], sh: [-0.04, 0.25, 0], head: [0.13, 0.4, 0.03], la: [-1.33, 0.09, -0.27], ra: [-1.3, 0.09, 0.3], butt: [0.09, 0.27, 0.15], pitch: 0.02, flat: 1 },
    run: { hip: [-0.02, 0.93, 0], sh: [0.17, 1.36, 0], head: [0.31, 1.56, 0], la: [0.42, 0.16, -0.1], ra: [-0.56, 0.42, 0.11], butt: [0.2, 1.06, 0.22], pitch: 0.42, yaw: -0.75 },
  };
  /* weapons too heavy for one man, on the ground at 0, pointing along x: DShK on its tripod, 82 mm mortar, loaded mule */
  function prop(H, kind) {
    const n = H.near, rod = (m, a, b, r, k = 6) => limb(H, m, [a, b], [r, r], n ? k : 4);
    if (kind === 'dshk') { for (const [x, z] of [[0.75, 0.45], [0.75, -0.45], [-0.75, 0]]) rod('arm', [0, 0.72, 0], [x, 0.03, z], 0.032); rod('arm', [0, 0.7, 0], [0, 0.98, 0], 0.05); bar(H, 'arm', [-0.5, 1.02, 0], [0.25, 1.06, 0], 0.16, 0.12); rod('arm', [0.25, 1.06, 0], [1.4, 1.13, 0], 0.03, 8); rod('arm', [1.4, 1.13, 0], [1.52, 1.135, 0], 0.06, 8); bar(H, 'olv', [-0.12, 0.95, 0.24], [0.16, 0.95, 0.24], 0.24, 0.24); if (n) for (let i = 0; i < 5; i++) rod('arm', [0.35 + i * 0.13, 1.064 + i * 0.007, 0], [0.38 + i * 0.13, 1.066 + i * 0.007, 0], 0.045, 8); }
    else if (kind === 'mortar') { rod('arm', [-0.15, 0.06, 0], [0.5, 1.02, 0], 0.055, 9); for (const s of [-1, 1]) rod('arm', [0.36, 0.8, 0], [0.72, 0.02, s * 0.34], 0.022); limb(H, 'arm', [[-0.17, 0, 0], [-0.17, 0.05, 0]], [0.25, 0.22], n ? 12 : 6); for (const z of [0.5, 0.68, 0.86]) limb(H, 'olv', [[-0.3, 0.05, z], [0.05, 0.05, z]], [0.045, 0.045], n ? 7 : 4); }
    else { const m = kind === 'mule2' ? 'mul2' : 'mul'; limb(H, m, [[-0.75, 1.12, 0], [-0.45, 1.13, 0], [0.2, 1.08, 0], [0.55, 1.14, 0]], [0.2, 0.29, 0.28, 0.2], n ? 9 : 6); limb(H, m, [[0.5, 1.2, 0], [0.85, 1.55, 0]], [0.17, 0.11], n ? 7 : 5); limb(H, m, [[0.8, 1.6, 0], [1.22, 1.38, 0]], [0.115, 0.07], n ? 7 : 5); for (const s of [-1, 1]) { rod(m, [0.8, 1.66, s * 0.05], [0.76, 1.92, s * 0.09], 0.028, 4); for (const x of [-0.6, 0.45]) limb(H, m, [[x, 1.0, s * 0.14], [x + 0.03, 0.55, s * 0.14], [x, 0.03, s * 0.14]], [0.09, 0.05, 0.045], n ? 5 : 4); bar(H, 'pck', [-0.5, 1.12, s * 0.42], [0.25, 1.12, s * 0.42], 0.46, 0.26); bar(H, 'olv', [-0.45, 1.42, s * 0.3], [0.2, 1.42, s * 0.3], 0.14, 0.3); } bar(H, 'ptu', [-0.55, 1.42, 0], [0.3, 1.4, 0], 0.06, 0.62); rod(m, [-0.85, 1.15, 0], [-0.98, 0.6, 0], 0.03, 4); }
  }
  function weapon(H, su, role, P, near, flat) {      // P(t, up, side) = a point on the weapon, t metres from the butt
    const B = (m, a, b, h, w) => bar(H, m, P(...a), P(...b), h, w), rod = (m, a, b, r, n = 5) => limb(H, m, [P(...a), P(...b)], [r, r], n);
    if (role === 'stinger') { limb(H, 'olv', [P(-0.55, 0, 0), P(0.92, 0, 0)], [0.05, 0.05], near ? 8 : 5); limb(H, 'olv', [P(0.86, 0, 0), P(0.98, 0, 0)], [0.066, 0.066], near ? 8 : 5); B('arm', [0.3, -0.06, 0], [0.66, -0.06, 0], 0.11, 0.07); B('arm', [0.6, 0.1, 0], [0.75, 0.1, 0], 0.13, 0.03); return; }
    if (role === 'at' && !su) {                // M47 Dragon: tube with the wide foam-buffered tail, day tracker on the left
      limb(H, 'olv', [P(-0.42, 0, 0), P(-0.3, 0, 0), P(-0.16, 0, 0), P(0.62, 0, 0), P(0.7, 0, 0)], [0.14, 0.14, 0.076, 0.076, 0.105], near ? 9 : 6);
      B('arm', [0.12, 0.03, -0.15], [0.4, 0.03, -0.15], 0.15, 0.13); if (near) { rod('blk', [0.4, 0.05, -0.15], [0.43, 0.05, -0.15], 0.04, 7); }
      return;
    }
    if (role === 'at') {                       // RPG-7 with the PG-7 grenade
      rod('arm', [-0.42, 0, 0], [0.5, 0, 0], 0.024, near ? 7 : 5); limb(H, 'arm', [P(-0.58, 0, 0), P(-0.42, 0, 0)], [0.062, 0.026], near ? 8 : 5); rod('lam', [-0.22, 0, 0], [0.12, 0, 0], 0.036, near ? 7 : 5);
      limb(H, 'olv', [P(0.48, 0, 0), P(0.6, 0, 0), P(0.7, 0, 0), P(0.86, 0, 0)], [0.02, 0.043, 0.043, 0.008], near ? 8 : 5);
      B('lam', [0.2, -0.02, 0], [0.16, -0.14, 0], 0.05, 0.035); if (near) { B('arm', [0.34, -0.02, 0], [0.32, -0.12, 0], 0.045, 0.03); B('arm', [0.17, 0.08, -0.05], [0.31, 0.08, -0.05], 0.05, 0.035); }
      return;
    }
    if (role === 'mg') {
      if (su) { B(near ? 'lam' : 'lam', [0, -0.02, 0], [0.26, 0, 0], 0.1, 0.04); B('arm', [0.26, 0, 0], [0.58, 0, 0], 0.09, 0.05); rod('arm', [0.58, 0.01, 0], [1.13, 0.01, 0], 0.014); B('olv', [0.36, -0.13, 0.02], [0.53, -0.13, 0.02], 0.15, 0.08); }
      else { B('arm', [0, -0.01, 0], [0.28, 0, 0], 0.1, 0.045); B('arm', [0.28, 0, 0], [0.62, 0, 0], 0.095, 0.07); B('arm', [0.62, -0.005, 0], [0.84, -0.005, 0], 0.075, 0.06); rod('arm', [0.84, 0.01, 0], [1.1, 0.01, 0], 0.016); B('olv', [0.4, -0.1, -0.08], [0.55, -0.1, -0.08], 0.14, 0.08); }
      for (const s of [-1, 1]) rod('arm', [0.92, flat ? 0 : -0.02, s * 0.01], flat ? [0.98, -0.25, s * 0.13] : [0.66, -0.04, s * 0.025], 0.011, 3); if (near) B('arm', [0.35, -0.04, 0], [0.31, -0.14, 0], 0.04, 0.03); return;
    }
    if (su) {                                  // AK-74
      B('lam', [0, -0.045, 0], [0.25, -0.005, 0], 0.1, 0.035); B('arm', [0.25, 0, 0], [0.5, 0, 0], 0.075, 0.04); B('lam', [0.5, 0.0, 0], [0.68, 0.005, 0], 0.06, 0.045); rod('arm', [0.68, 0, 0], [0.94, 0, 0], 0.013, near ? 5 : 3);
      B('bak', [0.42, -0.03, 0], [0.47, -0.13, 0], 0.06, 0.028); if (near) { B('bak', [0.468, -0.125, 0], [0.54, -0.21, 0], 0.056, 0.028); B('lam', [0.29, -0.03, 0], [0.25, -0.13, 0], 0.035, 0.03); B('arm', [0.8, 0, 0], [0.81, 0.06, 0], 0.02, 0.012); rod('arm', [0.6, 0.035, 0], [0.76, 0.03, 0], 0.012, 4); }
    } else {                                   // M16A2
      B('arm', [0, -0.03, 0], [0.24, -0.005, 0], 0.095, 0.04); B('arm', [0.24, 0, 0], [0.45, 0, 0], 0.075, 0.04); rod('arm', [0.45, 0.005, 0], [0.75, 0.005, 0], 0.031, near ? 7 : 4); rod('arm', [0.75, 0.005, 0], [1.0, 0.005, 0], 0.012, near ? 5 : 3);
      B('arm', [0.4, -0.03, 0], [0.43, -0.19, 0], 0.06, 0.025); if (near) { B('arm', [0.27, 0.07, 0], [0.43, 0.07, 0], 0.03, 0.018); B('arm', [0.28, -0.03, 0], [0.24, -0.13, 0], 0.035, 0.03); B('arm', [0.77, 0, 0], [0.76, 0.075, 0], 0.025, 0.012); }
    }
  }
  /* one soldier into H, feet on y = 0 */
  function build(H, side, role, pose, seed) {
    if (side === 'UK') return INF_UK.build(H, role, pose, seed);      // neon/british.js
    if (role === 'dshk' || role === 'mortar' || role.startsWith('mule')) return prop(H, role);
    const muj = side === 'MUJ', sf = side === 'SF', loc = muj || sf, su = side === 'SU' || muj, near = H.near, p = POSE[pose], rnd = (i) => hash2(seed * 1.7 + i, i * 3.1 + 5) - 0.5, pick = (l, i) => l[Math.floor((rnd(i) + 0.5) * 3.999) % l.length], U = muj ? pick(['shA', 'shB', 'shC', 'shD'], 7) : su ? 'khk' : 'bdu', G = su ? 'bag' : 'alc', hs = 1.07;
    const sway = rnd(1) * 0.05, hip = p.hip, sh = add(p.sh, [0, 0, sway]), head = add(p.head, [0, 0, sway]);
    /* weapon first: the hands follow it */
    const yaw = (p.yaw || 0) + rnd(2) * 0.08, pit = p.pitch + rnd(3) * 0.05 + (role === 'at' && pose !== 'prone' ? 0.1 : 0), d = [Math.cos(pit) * Math.cos(yaw), Math.sin(pit), Math.cos(pit) * Math.sin(yaw)], s = unit(cross(d, [0, 1, 0])), u = cross(s, d);
    const at = role === 'at' || role === 'stinger', o = at ? add(p.butt, [0.0, pose === 'prone' ? 0.17 : 0.13, 0.03]) : add(p.butt, [0, 0, sway]), P = (t, y = 0, z = 0) => add(add(add(o, d, t), u, y), s, z); weapon(H, su, role, P, near, p.flat);
    const rh = at && !su ? P(0.24, -0.1, -0.1) : at ? P(0.17, -0.11) : P(role === 'mg' ? 0.32 : 0.26, -0.09), lh = at && !su ? P(0.4, -0.1, -0.15) : at ? P(0.33, -0.1) : role === 'mg' && pose === 'prone' ? P(0.12, -0.08, -0.04) : P(role === 'mg' ? 0.68 : 0.58, -0.05);
    /* body: cross-sections up the spine */
    const sp = sub(sh, hip), up = unit(sp), L = len(sp), zz = [0, 0, 1], fw = unit(cross(up, zz)), N = near ? 8 : 6, sec = (t, w, dp, off = 0) => Array.from({ length: N }, (_, i) => { const a = (i + 0.5) / N * Math.PI * 2; return add(add(add(hip, up, t * L), fw, Math.cos(a) * dp + off), zz, Math.sin(a) * w); });
    H.skin(U, near ? [sec(-0.22, 0.12, 0.1), sec(-0.05, 0.178, 0.135), sec(0.25, 0.165, 0.125), sec(0.65, 0.195, 0.14, 0.01), sec(0.93, 0.2, 0.125), sec(1.08, 0.13, 0.085), sec(1.16, 0.07, 0.07)] : [sec(-0.2, 0.14, 0.11), sec(0.2, 0.17, 0.13), sec(0.88, 0.205, 0.13), sec(1.13, 0.08, 0.08)], { cr: 75 });
    if (loc && pose !== 'prone') { const k = muj ? 1 : 0.8; H.skin(muj ? U : 'ptu', pose === 'kneel' ? [sec(-0.62 * k, 0.26, 0.24, 0.1), sec(-0.05, 0.2, 0.16)] : [sec(-0.95 * k, 0.24, 0.2), sec(0, 0.19, 0.15)], { cr: 75 }); }      // the long shirt
    if (loc) H.skin(muj ? 'vst' : 'ptu', [sec(0.1, 0.19, 0.15), sec(0.62, 0.212, 0.158, 0.01), sec(1.0, 0.19, 0.12), sec(1.1, 0.12, 0.09)], { cr: 75 });
    const on = (t, f, z) => add(add(add(hip, up, t * L), fw, f), zz, z), box = (m, t, f, z, h, l, w) => bar(H, m, on(t, f, z), add(on(t, f, z), up, h), l, w, fw);
    /* arms */
    for (const [k, h] of [[-1, lh], [1, rh]]) { const a = add(add(sh, up, -0.03), zz, k * 0.2), [e, w] = joint(a, h, 0.29, 0.27, pose === 'prone' ? [0.1, -1, k * 0.7] : [-0.15, -1, k * 0.75]); limb(H, U, near ? [add(a, up, 0.035), mix(a, e, 0.5), e, mix(e, w, 0.5), mix(e, w, 0.93)] : [add(a, up, 0.03), e, mix(e, w, 0.93)], near ? [0.072, 0.066, 0.055, 0.05, 0.037] : [0.074, 0.056, 0.038], near ? 5 : 4); const hd = unit(sub(w, e)); bar(H, 'fac', add(w, hd, -0.03), add(w, hd, 0.065), 0.06, 0.05); }
    /* legs, with bloused trousers over black boots; the Soviet boot comes up to the calf */
    for (const [k, a0] of [[-1, p.la], [1, p.ra]]) {
      const a = add(hip, [0, p.flat ? 0 : -0.02, k * 0.095]), pole = p.flat ? [0, -0.25, k] : k > 0 && p.rk ? p.rk : [1, 0.15, k * 0.22], [kn, an] = joint(a, a0, 0.45, 0.45, pole), bt = su ? 0.42 : 0.7, top = mix(kn, an, bt);
      limb(H, U, near ? [a, mix(a, kn, 0.45), kn, mix(kn, an, bt * 0.6), mix(kn, an, bt + 0.04)] : [a, kn, mix(kn, an, bt + 0.04)], near ? [0.1, 0.088, 0.066, 0.068, su ? 0.066 : 0.064] : [0.1, 0.07, 0.066], near ? 6 : 5);
      limb(H, 'bt', [top, an], [0.056, 0.05], near ? 5 : 4);
      const sn = unit(sub(an, kn)), down = p.flat || (k > 0 && (p.rk || pose === 'run')), f = down ? unit(add(sn, [0.15, -0.9, 0])) : [0.99, 0, k * 0.1], heel = down ? sn : [0, -1, 0], q = add(an, heel, 0.045);
      if (near) H.skin('bt', [[-0.075, 0.062, 0.036], [0.06, 0.06, 0.044], [0.15, 0.035, 0.046], [0.2, 0.022, 0.034]].map(([t, hh, w]) => { const c = add(q, f, t), b = add(c, heel, 0.045); return [add(add(b, heel, -hh * 1.6), zz, -w * 0.8), add(b, zz, -w), add(b, zz, w), add(add(b, heel, -hh * 1.6), zz, w * 0.8)]; }), { cr: 45 });
      else bar(H, 'bt', add(q, f, -0.07), add(q, f, 0.19), 0.09, 0.085, heel);
    }
    /* head and helmet, looking along the weapon */
    const hy = (p.yaw ? 0 : rnd(4) * 0.5), c = Math.cos(hy), sn = Math.sin(hy), tip = p.flat ? -0.05 : 0.06, hp = (x, y, z) => { const X = x - y * tip, Y = y + x * tip * -1; return add(head, [X * c - z * sn, Y, X * sn + z * c]); };
    limb(H, 'fac', [add(sh, up, 0.02), add(head, [-0.03, -0.04, 0])], [0.066, 0.06], near ? 6 : 4);
    const hr = (list, m, k, k2 = 1) => H.skin(m, list.map(([y, l, w, x = 0, ear = 0]) => Array.from({ length: k }, (_, i) => { const a = (i + 0.5) / k * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a); return hp(x + ca * l * k2, y - ear * (ca < 0.55 ? Math.min(1, 0.55 - ca) : 0), sa * w * k2); })), { cr: 75 });
    hr(near ? [[-0.13, 0.045, 0.04, 0.035], [-0.08, 0.085, 0.066, 0.012], [0.0, 0.1, 0.077], [0.06, 0.095, 0.075]] : [[-0.12, 0.06, 0.05, 0.02], [0.05, 0.1, 0.077]], 'fac', near ? 7 : 5);
    if (near) { bar(H, 'fac', hp(0.09, 0.0, 0), hp(0.118, -0.035, 0), 0.02, 0.026); for (const z of [-0.032, 0.032]) bar(H, 'blk', hp(0.085, 0.008, z), hp(0.1, 0.008, z), 0.012, 0.022); if (!loc) for (const z of [-1, 1]) bar(H, su ? 'lth' : 'alc', hp(0.0, 0.0, z * 0.082), hp(0.045, -0.125, z * 0.03), 0.02, 0.006); }
    if (loc) { hr(near ? [[0.045, 0.118, 0.1], [0.075, 0.142, 0.126], [0.105, 0.142, 0.126], [0.135, 0.12, 0.105], [0.142, 0.03, 0.03]] : [[0.045, 0.125, 0.108], [0.1, 0.142, 0.126], [0.142, 0.06, 0.05]], 'pak', near ? 9 : 6, hs); if (muj || rnd(9) > 0) hr(near ? [[-0.17, 0.05, 0.045, 0.075], [-0.1, 0.082, 0.07, 0.035], [-0.045, 0.07, 0.078, 0.02]] : [[-0.16, 0.05, 0.05, 0.07], [-0.05, 0.08, 0.078, 0.025]], 'brd', near ? 7 : 5); }
    else if (su) hr(near ? [[0.0, 0.152, 0.13, 0.004, 0.05], [0.035, 0.136, 0.116, 0.0, 0.03], [0.1, 0.118, 0.1], [0.15, 0.078, 0.066], [0.17, 0.025, 0.022]] : [[0.0, 0.15, 0.128, 0, 0.05], [0.09, 0.122, 0.104], [0.165, 0.045, 0.04]], 'ssh', near ? 9 : 6, hs);
    else { hr(near ? [[0.012, 0.158, 0.126, 0.008, 0.075], [0.04, 0.14, 0.128, 0, 0.06], [0.105, 0.124, 0.112], [0.155, 0.082, 0.074], [0.172, 0.028, 0.025]] : [[0.01, 0.152, 0.128, 0, 0.07], [0.095, 0.128, 0.114], [0.168, 0.046, 0.042]], 'bdh', near ? 9 : 6, hs); if (near) hr([[0.045, 0.1405, 0.128, 0, 0.055], [0.068, 0.1355, 0.124, 0, 0.045]], 'bt', 9, hs); }
    /* belt and pouches */
    if (near) H.skin(su ? 'lth' : 'alc', [sec(0.06, 0.182, 0.142), sec(0.17, 0.178, 0.138)], { cr: 75 });
    if (!p.flat) { if (su) { box('bag', 0.0, 0.135, 0.09, 0.19, 0.065, 0.13); if (near) box('bag', -0.12, -0.02, -0.2, 0.24, 0.17, 0.09); } else for (const z of near ? [-0.1, 0.1] : [-0.1]) box('alc', 0.0, 0.14, z, 0.16, 0.07, 0.1); }
    if (role === 'leader') { box(su ? 'olv' : 'alc', 0.3, -0.2, 0, 0.32, 0.12, 0.27); const q = on(1.0, -0.2, -0.1); limb(H, 'blk', [q, add(q, [-0.04, 0.5, 0]), add(q, [-0.12, 0.95, 0])], [0.007, 0.006, 0.004], 3); }
    else if (su) { limb(H, 'bag', [on(0.3, -0.19, 0), on(0.6, -0.21, 0), on(0.88, -0.17, 0)], [0.1, 0.12, 0.06], near ? 8 : 5); if (near) box('ssh', -0.1, -0.05, 0.2, 0.22, 0.1, 0.03); }
    else { box('alc', 0.02, -0.19, 0, 0.17, 0.12, 0.24); if (near) for (const z of [-0.17, 0.17]) box('alc', -0.06, -0.09, z, 0.18, 0.09, 0.07); }
    if (near) for (const z of [-0.085, 0.085]) { limb(H, su ? 'lth' : 'alc', [on(0.15, 0.14, z), on(0.62, 0.155, z), on(0.98, 0.09, z * 1.15), on(1.02, -0.02, z * 1.25), on(0.15, -0.14, z * 0.6)], [0.014, 0.016, 0.02, 0.022, 0.014], 3); }
  }
  const S = 0.382;                             // the same metres to map units as the vehicles beside them
  return { group(side, list, near) {          // list = [[role, pose, x, z, turn, seed], ...] in map units
    const gs = list.map(([role, pose, x, z, turn, seed]) => { const H = new MB(near, side === 'SU' ? (WINTER ? 6 : 0) : side === 'MUJ' ? 0 : 6, false); build(H, side, role, pose, seed); const g = H.geo(S); g.rotateY(turn || 0); g.translate(x, 0, z); return g; }), out = new THREE.BufferGeometry();
    for (const [k, w] of [['position', 3], ['normal', 3], ['color', 3], ['aCamo', 1]]) { const F = new Float32Array(gs.reduce((s, g) => s + g.attributes[k].array.length, 0)); let o = 0; for (const g of gs) { F.set(g.attributes[k].array, o); o += g.attributes[k].array.length; } out.setAttribute(k, new THREE.BufferAttribute(F, w)); } return out; },
  /* far version now, near version when the camera comes close (or a moment later) */
  make(side, list) { const c = { hull: this.group(side, list, false), turret: null, hi: null, mkHi: () => { if (!c.hi) c.hi = { hull: this.group(side, list, true), turret: null }; } }; VEH.queue.push(c); return c; } };
})();
