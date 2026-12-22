/* ============================================================
   Aircraft and foot teams, joined and marked for the paint shader. Ground vehicles: tools/vehicles/.
   ============================================================ */
const NEWV = (() => {
  function join(parts) {                       // [[geometry, camo 0|2 or null = keep its own], ...] -> one geometry
    const gs = parts.filter((p) => p[0]).map(([g, camo]) => { const n = g.index ? g.toNonIndexed() : g; const c = camo === null && n.attributes.aCamo ? n.attributes.aCamo.array : new Float32Array(n.attributes.position.count).fill(camo || 0); return { n, c }; });
    const out = new THREE.BufferGeometry();
    for (const k of ['position', 'normal', 'color']) { const F = new Float32Array(gs.reduce((s, q) => s + q.n.attributes[k].array.length, 0)); let o = 0; for (const q of gs) { F.set(q.n.attributes[k].array, o); o += q.n.attributes[k].array.length; } out.setAttribute(k, new THREE.BufferAttribute(F, 3)); }
    const C = new Float32Array(gs.reduce((s, q) => s + q.c.length, 0)); let o = 0; for (const q of gs) { C.set(q.c, o); o += q.c.length; } out.setAttribute('aCamo', new THREE.BufferAttribute(C, 1));
    return out;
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
  return { air, team, isAir: (t) => ['ah1', 'mi24', 'a10', 'su25'].includes(t) };
})();
