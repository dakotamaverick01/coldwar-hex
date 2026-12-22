/* ============================================================
   NEW SOVIET VEHICLES and the shared look for aircraft and foot teams (pick-your-force stage).
   T-80, T-55, BMP-2, BTR-60 and BM-21 are built from Neon's hulls plus new turrets and bodies.
   Same contract as NEON_VEH.buildModelGeo: { hull, turret, tX, tY }, facing +x, plus aCamo per vertex (2 = painted, 0 = plain).
   ============================================================ */
const NEWV = (() => {
  const W = 0xededed, DK = 0x2c2f25, ST = 0x30322a, TR = 0x24261d, WH = 0x2c2e24;
  function join(parts) {                       // [[geometry, camo 0|2 or null = keep its own], ...] -> one geometry
    const gs = parts.filter((p) => p[0]).map(([g, camo]) => { const n = g.index ? g.toNonIndexed() : g; const c = camo === null && n.attributes.aCamo ? n.attributes.aCamo.array : new Float32Array(n.attributes.position.count).fill(camo || 0); return { n, c }; });
    const out = new THREE.BufferGeometry();
    for (const k of ['position', 'normal', 'color']) { const F = new Float32Array(gs.reduce((s, q) => s + q.n.attributes[k].array.length, 0)); let o = 0; for (const q of gs) { F.set(q.n.attributes[k].array, o); o += q.n.attributes[k].array.length; } out.setAttribute(k, new THREE.BufferAttribute(F, 3)); }
    const C = new Float32Array(gs.reduce((s, q) => s + q.c.length, 0)); let o = 0; for (const q of gs) { C.set(q.c, o); o += q.c.length; } out.setAttribute('aCamo', new THREE.BufferAttribute(C, 1));
    return out;
  }
  const geoOf = (k) => (k.geos.length ? k.mesh().geometry : null);
  const both = (paint, plain, more = []) => join([...more, [geoOf(paint), 2.25], [geoOf(plain), 0]]);
  const neon = (type, near) => (near ? NEON_VEH_HI.buildModelGeoHi(THREE, Kit, type, 'SU', PAL) || NEON_VEH_HI2.buildModelGeoHi2(THREE, Kit, type, 'SU', PAL) : null) || NEON_VEH.buildModelGeo(THREE, Kit, type, 'SU', PAL);
  const shift = (g, x, y, z, s = 1) => { const n = g.clone(); n.scale(s, s, s); n.translate(x, y, z); return n; };
  const wedge = (k, len, h, w, top, col, x, y, z) => { const g = new THREE.BoxGeometry(len, h, w), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) { p.setX(i, p.getX(i) * top); p.setZ(i, p.getZ(i) * (0.5 + top * 0.5)); } g.computeVertexNormals(); return k.add(g, col, x, y, z); };
  function build(type, near) {
    const P = new Kit(), Q = new Kit(), p = new Kit(), q = new Kit();     // P/Q = hull painted/plain, p/q = turret painted/plain
    if (type === 't80') {                      // T-64 family hull, wider turret, gas-turbine exhaust box at the back
      const h = neon('t64', near), t = neon('t72', near);
      Q.box(0.10, 0.26, 0.86, DK, -1.56, 0.60, 0); Q.box(0.04, 0.18, 0.74, 0x15160f, -1.62, 0.60, 0);
      for (const s of [1, -1]) { P.box(2.7, 0.24, 0.05, W, 0.05, 0.44, s * 0.83); for (let i = 0; i < 4; i++) q.cyl(0.045, 0.045, 0.2, ST, 0.52 - i * 0.07, 0.17 + i * 0.03, s * (0.44 + i * 0.05), 0, s * -0.5, Math.PI / 2 - 0.35, 6); }
      return { hull: both(P, Q, [[h.hull, null]]), turret: both(p, q, [[t.turret, null]]), tX: h.tX, tY: h.tY };
    }
    if (type === 't55') {                      // five big wheels with the gap after the first, high round turret, thin 100 mm gun
      for (const s of [1, -1]) {
        Q.box(2.95, 0.2, 0.32, TR, 0, 0.12, s * 0.6); Q.box(2.7, 0.08, 0.34, TR, 0, 0.5, s * 0.6);
        for (const x of [1.02, 0.42, -0.06, -0.54, -1.02]) { Q.wheel(0.225, WH, x, 0.27, s * 0.7, 0.14); Q.wheel(0.09, ST, x, 0.27, s * 0.78, 0.05); }
        Q.wheel(0.15, WH, 1.42, 0.34, s * 0.62, 0.2); Q.wheel(0.16, WH, -1.42, 0.34, s * 0.62, 0.2);
        P.box(3.0, 0.05, 0.42, W, 0, 0.58, s * 0.62); P.box(0.8, 0.13, 0.26, W, 0.1, 0.66, s * 0.66); Q.cyl(0.09, 0.09, 0.6, DK, -0.7, 0.68, s * 0.66, 0, 0, Math.PI / 2, 8);
        Q.box(0.07, 0.09, 0.12, 0xb9b59a, 1.42, 0.62, s * 0.4); Q.cyl(0.16, 0.16, 0.6, DK, -1.56, 0.66, s * 0.32, Math.PI / 2, 0, 0, 10);
      }
      P.box(2.6, 0.34, 0.98, W, -0.1, 0.46, 0); P.box(0.72, 0.2, 0.98, W, 1.36, 0.46, 0, 0, 0, -0.6); Q.box(0.7, 0.04, 0.84, DK, -1.0, 0.65, 0);
      const dome = new THREE.SphereGeometry(0.62, 18, 9, 0, Math.PI * 2, 0, Math.PI / 2); dome.scale(1.06, 0.74, 0.96); p.add(dome, W, 0, 0, 0);
      q.cyl(0.055, 0.065, 2.1, ST, 1.55, 0.2, 0, 0, 0, Math.PI / 2, 8); q.cyl(0.085, 0.085, 0.22, ST, 2.5, 0.2, 0, 0, 0, Math.PI / 2, 8); p.box(0.3, 0.24, 0.36, W, 0.58, 0.17, 0);
      q.cyl(0.16, 0.18, 0.1, DK, -0.12, 0.44, 0.24); q.cyl(0.15, 0.17, 0.08, DK, -0.08, 0.43, -0.24); q.cyl(0.1, 0.1, 0.09, 0x55604a, 0.5, 0.42, 0.24, 0, 0, Math.PI / 2, 8); q.barrel(0.022, 0.5, ST, -0.1, 0.54, -0.24);
      p.box(0.34, 0.2, 0.9, W, -0.62, 0.16, 0);
      return { hull: both(P, Q), turret: both(p, q), tX: 0.12, tY: 0.62 };
    }
    if (type === 'bmp2') {                     // BMP-1 hull, wide two-man turret with a long thin 30 mm cannon and a missile on the roof
      const h = neon('bmp', near);
      wedge(p, 1.15, 0.25, 1.02, 0.72, W, 0, 0.1, 0); p.box(0.24, 0.16, 0.3, W, 0.5, 0.1, 0);
      q.barrel(0.03, 1.3, ST, 0.58, 0.12, 0); q.cyl(0.042, 0.042, 0.12, ST, 1.86, 0.12, 0, 0, 0, Math.PI / 2, 6);
      q.cyl(0.17, 0.19, 0.07, DK, -0.06, 0.25, 0.22); q.cyl(0.17, 0.19, 0.07, DK, -0.06, 0.25, -0.22); q.box(0.08, 0.12, 0.08, DK, 0.05, 0.3, 0); q.cyl(0.06, 0.06, 0.72, 0x4a5136, 0.12, 0.4, 0, 0, 0, Math.PI / 2, 8);
      for (const s of [1, -1]) for (let i = 0; i < 3; i++) q.cyl(0.035, 0.035, 0.14, ST, 0.34 - i * 0.1, 0.18, s * 0.46, s * 0.7, 0, 0, 6);
      for (const s of [1, -1]) P.box(2.4, 0.16, 0.05, W, 0, 0.46, s * 0.77);
      return { hull: both(P, Q, [[h.hull, null]]), turret: both(p, q), tX: h.tX - 0.05, tY: h.tY };
    }
    if (type === 'btr') {                      // eight wheels, long boat hull, tiny turret up front
      for (const s of [1, -1]) for (const x of [1.12, 0.48, -0.42, -1.06]) { Q.wheel(0.27, 0x1e201b, x, 0.27, s * 0.58, 0.22); Q.wheel(0.12, 0x596041, x, 0.27, s * 0.7, 0.03); }
      wedge(P, 3.0, 0.42, 1.24, 0.9, W, -0.06, 0.8, 0); P.box(2.9, 0.26, 1.0, W, -0.04, 0.5, 0); P.box(0.66, 0.34, 1.02, W, 1.42, 0.66, 0, 0, 0, -0.62); P.box(0.4, 0.34, 1.0, W, -1.5, 0.68, 0, 0, 0, 0.35);
      for (const s of [1, -1]) { P.box(2.8, 0.05, 0.2, W, 0, 0.6, s * 0.62); Q.box(0.06, 0.1, 0.24, 0x33424a, 1.36, 0.92, s * 0.26, 0, 0, -0.5); Q.box(0.06, 0.08, 0.1, 0xb9b59a, 1.6, 0.74, s * 0.44); for (let i = 0; i < 3; i++) Q.box(0.14, 0.03, 0.02, DK, -0.1 - i * 0.4, 0.84, s * 0.615); Q.cyl(0.05, 0.05, 0.6, ST, -1.2, 0.86, s * 0.64, 0, 0, Math.PI / 2, 6); }
      Q.box(0.5, 0.03, 0.4, DK, -0.5, 1.02, 0.2); Q.box(0.5, 0.03, 0.4, DK, -0.5, 1.02, -0.2);
      p.cyl(0.2, 0.3, 0.24, W, 0, 0.1, 0, 0, 0, 0, 10); q.barrel(0.035, 0.75, ST, 0.18, 0.12, 0); q.barrel(0.018, 0.4, ST, 0.18, 0.12, 0.08);
      return { hull: both(P, Q), turret: both(p, q), tX: 0.55, tY: 1.02 };
    }
    if (type === 'bm21') {                     // Ural truck with forty tubes, tilted up and turned with the "turret"
      for (const s of [1, -1]) for (const x of [1.12, -0.42, -1.0]) { Q.wheel(0.29, 0x1e201b, x, 0.29, s * 0.58, 0.24); Q.wheel(0.12, 0x596041, x, 0.29, s * 0.71, 0.03); }
      Q.box(3.0, 0.14, 0.7, DK, -0.05, 0.52, 0);
      P.box(0.72, 0.36, 0.78, W, 1.2, 0.78, 0); for (const s of [1, -1]) { P.box(0.8, 0.07, 0.26, W, 1.16, 0.64, s * 0.56); Q.wheel(0.08, 0xb9b59a, 1.6, 0.74, s * 0.42, 0.04); }
      P.box(0.62, 0.34, 1.12, W, 0.54, 0.8, 0); P.box(0.56, 0.32, 1.08, W, 0.5, 1.12, 0); Q.box(0.03, 0.2, 0.92, 0x33424a, 0.79, 1.14, 0); for (const s of [1, -1]) Q.box(0.3, 0.2, 0.02, 0x33424a, 0.54, 1.14, s * 0.55); Q.box(0.03, 0.26, 0.6, ST, 1.57, 0.8, 0);
      P.box(1.7, 0.08, 1.1, W, -0.72, 0.64, 0);
      q.cyl(0.26, 0.3, 0.14, DK, 0, 0, 0, 0, 0, 0, 10); const e = 0.5, ce = Math.cos(e), se = Math.sin(e);
      p.box(1.0, 0.1, 0.9, W, 0.0, 0.18, 0, 0, 0, e * 0.6);
      for (let i = 0; i < 4; i++) for (let k = 0; k < 10; k++) { const up = 0.32 + i * 0.105; q.cyl(0.045, 0.045, 1.75, k % 2 ? 0x4d5637 : 0x434b30, 0.12 * ce - up * se, 0.12 * se + up * ce, (k - 4.5) * 0.1, 0, 0, Math.PI / 2 + e, 6); }
      return { hull: both(P, Q), turret: both(p, q), tX: -0.85, tY: 0.76 };
    }
    if (type === 'leo1') {                     // Leopard 1A4: long low hull, seven wheels behind notched skirts, wedge turret, 105 mm gun with a long bustle
      for (const s of [1, -1]) {
        Q.box(3.05, 0.12, 0.32, TR, 0, 0.08, s * 0.62); Q.box(2.9, 0.08, 0.32, TR, 0, 0.5, s * 0.62);
        for (let i = 0; i < 7; i++) { Q.wheel(0.17, WH, 1.16 - i * 0.385, 0.22, s * 0.7, 0.15); Q.wheel(0.07, 0x596041, 1.16 - i * 0.385, 0.22, s * 0.79, 0.04); }
        Q.wheel(0.14, WH, 1.5, 0.36, s * 0.64, 0.2); Q.wheel(0.15, WH, -1.52, 0.36, s * 0.64, 0.2);
        P.box(3.2, 0.05, 0.4, W, -0.02, 0.6, s * 0.64); for (let i = 0; i < 6; i++) P.box(0.44, 0.22 + (i % 2) * 0.03, 0.03, W, 1.1 - i * 0.46, 0.48, s * 0.82); P.box(0.5, 0.12, 0.24, W, -0.5, 0.68, s * 0.68); P.box(0.7, 0.1, 0.22, W, 0.5, 0.67, s * 0.7);
        for (let i = 0; i < 7; i++) Q.box(0.03, 0.12, 0.05, DK, -1.05 - i * 0.07, 0.68, s * 0.79);      // exhaust grilles
        Q.box(0.06, 0.09, 0.12, 0xb9b59a, 1.52, 0.6, s * 0.46); q.cyl(0.03, 0.03, 0.14, ST, 0.36, 0.2, s * 0.56, s * 0.8, 0, 0.5, 6); q.cyl(0.03, 0.03, 0.14, ST, 0.26, 0.2, s * 0.58, s * 0.8, 0, 0.5, 6);
      }
      P.box(2.7, 0.3, 1.0, W, -0.2, 0.48, 0); P.box(0.95, 0.17, 1.0, W, 1.4, 0.5, 0, 0, 0, -0.38); P.box(0.6, 0.16, 1.0, W, 1.42, 0.32, 0, 0, 0, 0.6); P.box(1.15, 0.12, 1.02, W, -1.02, 0.68, 0); Q.box(0.8, 0.02, 0.7, DK, -1.05, 0.75, 0); Q.cyl(0.13, 0.13, 0.02, DK, 0.92, 0.66, 0.28);
      wedge(p, 1.25, 0.32, 1.14, 0.74, W, -0.06, 0.15, 0); wedge(p, 0.6, 0.26, 0.62, 0.7, W, 0.56, 0.13, 0); p.box(0.5, 0.2, 0.92, W, -0.74, 0.16, 0); q.box(0.22, 0.12, 1.0, ST, -1.04, 0.14, 0);
      q.cyl(0.05, 0.06, 2.1, ST, 1.75, 0.15, 0, 0, 0, Math.PI / 2, 10); q.cyl(0.085, 0.085, 0.34, ST, 1.72, 0.15, 0, 0, 0, Math.PI / 2, 10); p.box(0.24, 0.2, 0.44, W, 0.84, 0.15, 0);
      q.cyl(0.17, 0.19, 0.07, DK, -0.1, 0.34, -0.26); q.cyl(0.15, 0.17, 0.06, DK, -0.16, 0.34, 0.26); q.cyl(0.07, 0.07, 0.14, 0x55604a, 0.12, 0.38, -0.26, 0, 0, 0, 8); q.barrel(0.02, 0.5, ST, -0.12, 0.45, 0.26); q.cyl(0.008, 0.008, 0.9, DK, -0.7, 0.7, 0.36); p.box(0.3, 0.18, 0.28, W, 0.62, 0.34, 0.1);
      return { hull: both(P, Q), turret: both(p, q), tX: 0.12, tY: 0.74 };
    }
    return null;
  }
  const cache = new Map();
  function model(type) {
    if (!cache.has(type)) { const c = build(type, false); if (c) c.hi = ['t80', 'bmp2'].includes(type) ? build(type, true) : null; cache.set(type, c); }
    return cache.get(type);
  }
  /* aircraft: { hull, turret, rotor, tail } groups around the belly, rotors spin in gameTick */
  const airCache = new Map(), AIR = { ah1: 'US', mi24: 'SU', a10: 'US', su25: 'SU', m163: 'US', zsu23: 'SU' };
  function air(type) {
    if (!AIR[type]) return null;
    if (!airCache.has(type)) { const c = NEON_AIR.buildAirGeo(THREE, Kit, type, AIR[type], PAL); for (const g of [c.hull, c.turret, c.rotor, c.tail]) if (g && !g.attributes.aCamo) g.setAttribute('aCamo', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count), 1)); airCache.set(type, c); }
    return airCache.get(type);
  }
  /* a two-man missile team on foot: one kneels with the Dragon, one covers */
  const teams = new Map();
  function team(side, i) {
    const key = side + i % 3; if (teams.has(key)) return teams.get(key);
    const g = join([['at', 'kneel', 0.5, -0.45], ['rifle', i % 2 ? 'prone' : 'kneel', -0.35, 0.6]].map(([role, pose, x, z], k) => { const s = NEON_INF_HI.buildSoldierGeo(THREE, side, role, pose, i * 5 + k * 3 + 1), n = s.index ? s.toNonIndexed() : s; n.translate(x, 0, z); return [n, 0]; }));
    teams.set(key, g); return g;
  }
  return { model, air, team, isAir: (t) => ['ah1', 'mi24', 'a10', 'su25'].includes(t) };
})();
