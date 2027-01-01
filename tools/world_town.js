/* ============================================================
   TOWNS (22 Dec). The building shapes are Neon's (neon/town.js, street pieces neon/town_props.js); this file decides what stands where.
   townKinds()   which building goes on which lot, by place, size and side of the border
   townShell()   walls and roof of one lot, merged into the map's building meshes
   TOWN_NEAR     gutters, sills, balconies: only on the houses closest to the camera, in one small mesh with a fixed place per house
   hitTown()     a shell lands by a house: damaged first, burnt out the next time (Neon's buildDamaged); picture only, the rules don't change
   TOWN_CELLS    hedges, walls, garden and street pieces, one mesh per 24 units, built when the camera first comes near
   ============================================================ */
const eastSide = (x, z) => { let odd = false; for (const l of MAPJ.border.length && !Array.isArray(MAPJ.border[0][0]) ? [MAPJ.border] : MAPJ.border) for (let i = 1; i < l.length; i++) { const [ax, az] = l[i - 1], [bx, bz] = l[i]; if ((ax <= x) !== (bx <= x) && az + (bz - az) * (x - ax) / (bx - ax) > z) odd = !odd; } return odd; };      // East Germany lies north of the border on all our maps
function townKit(x, z, y, yaw) {      // what neon/town.js draws with: metres in, faces out (same as in neon/town_lab.html)
  const P = bFrame(x, z, y, yaw), p = (a) => P(a[0], a[1], a[2]);
  const K = { THREE, lin, BT, BF, P,
    tri: (a, b, c, ua, ub, uc, col, m, tim) => bTri(p(a), p(b), p(c), ua, ub, uc, col, m, tim),
    quad: (a, b, c, d, ua, ub, uc, ud, col, m, tim) => bQuad(p(a), p(b), p(c), p(d), ua, ub, uc, ud, col, m, tim),
    walls: (L, B, y0, y1, type, fl, fe, col, tim, sb = y0, ox = 0, oz = 0) => bWalls((a, b, c) => P(a + ox, b, c + oz), L, B, y0, y1, type, fl, fe, col, tim, sb),
    box: (cx, y0, cz, sx, sy, sz, type, col, tim) => { K.walls(sx, sz, y0, y0 + sy, type, 0, 0, col, tim, y0, cx, cz); const X = sx / 2, Z = sz / 2, t = y0 + sy; K.quad([cx - X, t, cz + Z], [cx + X, t, cz + Z], [cx + X, t, cz - Z], [cx - X, t, cz - Z], [0, 0], [sx, 0], [sx, sz], [0, sz], col, [type, sx, 0, 0], tim); } };
  return K;
}
const lotRand = (lot) => (k) => hash2(Math.round(lot.seed * 9973) + k * 17, k * 31 + 7);
/* ---- what stands where ---- */
const TOWN_OF = MAPJ.towns.map((t) => ({ x: t.x, z: t.z, n: 0 }));
(function townKinds() {
  const own = lots.filter((l) => l.L && (l.kind === 'house' || l.kind === 'barn' || l.kind === 'shed' || l.kind === 'church'));
  for (const l of own) { let b = null, bd = 48; for (const t of TOWN_OF) { const d = Math.hypot(l.x - t.x, l.z - t.z); if (d < bd) { bd = d; b = t; } } l.town = b; l.td = bd; if (b) b.n++; l.east = eastSide(l.x, l.z); }
  for (const l of own) {
    const r = lotRand(l)(30), A = l.L * l.B, big = l.town && l.town.n > 220, near = builtUp(l.x, l.z);
    if (l.as) { l.tk = l.as; if (l.as !== 'cityrow') l.mark = 1; }
    else if (l.kind === 'church' || l.kind === 'shed') l.tk = l.kind;
    else if (CITY && l.td < 42) l.tk = A > 700 && l.B > 18 ? (r < 0.35 && l.td < 26 ? 'store70s' : r < 0.7 ? 'school' : 'works') : l.L > 30 && l.B < 17 ? (r < 0.45 ? 'flats60s' : 'block') : A > 330 ? (r < 0.4 ? 'school' : r < 0.6 ? 'works' : 'block') : A > 150 && l.L / l.B < 1.5 && l.B > 11 && r < 0.5 ? 'cornerhouse' : r < (l.td < 24 ? 0.8 : 0.45) ? 'townhouse' : 'villa';
    else if (l.kind === 'barn') l.tk = A > 330 ? (l.east ? 'lpg' : big && near > 4 ? 'works' : 'barn') : 'barn';
    else if (A > 400) l.tk = l.B < 16 && l.L > 24 ? (big ? 'block' : l.east ? 'lpg' : 'farmhouse') : big ? (r < 0.6 ? 'works' : 'school') : 'barn';
    else if (big && l.td < 15) l.tk = r < 0.78 ? 'townhouse' : r < 0.88 ? 'inn' : 'villa';
    else if (big) l.tk = A > 230 ? (r < 0.45 ? 'block' : r < 0.75 ? 'townhouse' : 'villa') : r < 0.55 ? 'settler' : r < 0.80 ? 'townhouse' : 'villa';
    else l.tk = A > 125 ? (r < 0.75 ? 'farmhouse' : 'townhouse') : r < 0.65 ? 'settler' : r < 0.85 ? 'farmhouse' : 'townhouse';
    if (l.tk === 'block' && (l.L < 18 || l.B > 17)) l.tk = 'townhouse';
  }
  for (const l of own) if (l.tk === 'church' && own.some((m) => m.kind === 'church' && m !== l && m.area > l.area && Math.hypot(m.x - l.x, m.z - l.z) < 6)) l.tk = 'townhouse';      // a parish hall beside the church, not a second tower
  if (!CITY) for (const t of TOWN_OF) { let n = 0; for (const l of own) if (l.town === t && l.tk === 'works' && ++n > 5) l.tk = l.kind === 'barn' ? 'barn' : l.L > 24 && l.B < 16 ? 'block' : 'school'; }
  const pick = (t, kind, ok, score) => { let b = null, bs = 1e9; for (const l of own) { if (l.town !== t || l.mark || l.kind === 'church' || l.kind === 'shed' || !ok(l, l.L * l.B)) continue; const s = score(l); if (s < bs) { bs = s; b = l; } } if (b) { b.tk = kind; b.mark = 1; } };
  for (const t of TOWN_OF) {      // one of each landmark, on a lot of about the right size
    if (CITY) { pick(t, 'fire', (l, A) => A > 90 && A < 240 && l.L / l.B < 2.4 && l.td > 3, (l) => l.td); continue; }
    if (t.n > 220) { pick(t, 'townhall', (l, A) => A > 170 && A < 420 && l.L / l.B < 2.2, (l) => l.td); pick(t, 'school', (l, A) => A > 260 && l.L > 20 && l.L < 45 && l.td > 6, (l) => l.td); }
    if (t.n > 60 && MAPJ.rail.length) pick(t, 'station', (l, A) => A > 130 && l.L > 15 && l.L < 40 && l.L / l.B > 1.4 && railDist(l.x, l.z) < 1.95, (l) => l.td);
    if (t.n > 60) pick(t, 'fire', (l, A) => A > 90 && A < 240 && l.L / l.B < 2.4 && l.td > 3, (l) => l.td);
    if (t.n > 60) pick(t, 'filling_station', (l, A) => !l.east && A > 80 && A < 220 && l.L / l.B < 2.2 && l.td > 6 && roadDistAt(l.x, l.z) < 1.4, (l) => l.td);
    if (t.n > 5) pick(t, 'silo', (l, A) => A > 30 && A < 130 && l.td > 2 && own.some((m) => m !== l && (m.tk === 'lpg' || m.tk === 'barn') && Math.hypot(m.x - l.x, m.z - l.z) < 5), (l) => l.L * l.B);
    if (t.n > 12) pick(t, 'inn', (l, A) => A > 120 && A < 300, (l) => l.td + roadDistAt(l.x, l.z) * 3);
  }
  for (const l of own) if (l.as && l.as !== 'cityrow') l.fy = l.yaw; else {      // the street side is the long side with the road, or the freer side
    const s = Math.sin(l.yaw), c = Math.cos(l.yaw), at = (q) => { let m = 0; for (const k of [0.5, 0.9]) { const d = l.B / 2 / MPU + k, x = l.x + s * d * q, z = l.z + c * d * q; m += Math.min(1, roadDistAt(x, z)) * 2 - Math.min(1, houseGap(x, z, l)); } return m; };
    l.fy = at(1) <= at(-1) ? l.yaw : l.yaw + Math.PI;
  }
})();
const TOWN_LOTS = [];      // everything drawn with a town shape, for the close-up extras
function townShell(x, z, yaw, L, B, kind, seed, east) {
  const P0 = bFrame(x, z, 0, yaw), base = groundBase(P0, L / 2, B / 2, REAL_MAP ? 0.6 : 0.3), low = groundBase(P0, L / 2, B / 2), r = lotRand({ seed });
  const o = { kind, L, B, r, east }, l = { x, z, y: base, yaw, o };
  l.low = low; l.v0 = BLD.pos.length / 3; NEON_TOWN.buildShell(townKit(x, z, base, yaw), o); l.v1 = BLD.pos.length / 3; if ((base - low) / MU > 1.7) { const K = townKit(x, z, low, yaw); K.walls(L, B, -0.6, (base - low) / MU, BT.STONE, 0, 0, lin(0x8f887a), lin(0x3a2c22)); }      // steep ground: the plinth goes all the way down
  TOWN_LOTS.push(l); return l;
}
/* ---- gutters, sills, balconies: the houses closest to the camera ---- */
const BLD_TAKE = () => { const o = { ...BLD }; for (const k in BLD) BLD[k] = []; return o; };
const BLD_GEO = (B) => { const g = new THREE.BufferGeometry(); for (const [n, k, s] of [['position', 'pos', 3], ['normal', 'nor', 3], ['color', 'col', 3], ['aBUv', 'uv', 2], ['aBMat', 'mat', 4], ['aTimber', 'tim', 3]]) g.setAttribute(n, new THREE.Float32BufferAttribute(B[k], s)); return g; };
const TOWN_NEAR = { N: 20, cap: 450 * 3, slot: [], mesh: null, at: new THREE.Vector3(1e9, 0, 0), want: [] };
const TOWN_CELLS = { S: 24, map: new Map(), at: new THREE.Vector3(1e9, 0, 0), show: [] };
function townTick() {      // once per picture; does at most one small piece of work
  const T = TOWN_NEAR, C = TOWN_CELLS, p = camera.position; if (!TOWN_LOTS.length) return; if (NORWAY || AFGHAN || HEATH) return norTick();
  if (!T.mesh) { const n = T.N * T.cap, g = BLD_GEO({ pos: new Float32Array(n * 3), nor: new Float32Array(n * 3), col: new Float32Array(n * 3), uv: new Float32Array(n * 2), mat: new Float32Array(n * 4), tim: new Float32Array(n * 3) }); T.mesh = new THREE.Mesh(g, BMAT); T.mesh.frustumCulled = false; T.mesh.castShadow = false; T.mesh.receiveShadow = true; T.slot = new Array(T.N).fill(null); scene.add(T.mesh); }
  if (T.at.distanceToSquared(p) > 1) {
    T.at.copy(p); camera.getWorldDirection(_v1); const fx = _v1.x, fz = _v1.z, near = [];
    for (const l of TOWN_LOTS) { if (l.hurt) continue; const dx = l.x - p.x, dz = l.z - p.z, dy = l.y - p.y, d = dx * dx + dz * dz + dy * dy; if (d < 340 && dx * fx + dz * fz > -1.5) near.push([d, l]); }
    T.want = near.sort((a, b) => a[0] - b[0]).slice(0, T.N).map((q) => q[1]); T.mesh.visible = T.want.length > 0;
  }
  const miss = T.mesh.visible && T.want.find((l) => !T.slot.includes(l));
  if (miss) {
    const i = T.slot.findIndex((l) => !l || !T.want.includes(l)); if (i >= 0) { T.slot[i] = miss; NEON_TOWN.buildExtras(townKit(miss.x, miss.z, miss.y, miss.yaw), miss.o); const B = BLD_TAKE(), g = T.mesh.geometry;
      for (const [n, k, s] of [['position', 'pos', 3], ['normal', 'nor', 3], ['color', 'col', 3], ['aBUv', 'uv', 2], ['aBMat', 'mat', 4], ['aTimber', 'tim', 3]]) { const a = g.attributes[n], o = i * T.cap * s, w = T.cap * s; a.array.fill(0, o, o + w); a.array.set(B[k].length > w ? B[k].slice(0, w) : B[k], o); a.addUpdateRange(o, w); a.needsUpdate = true; } }
    return;
  }
  if (C.at.distanceToSquared(p) > 4) {
    C.at.copy(p); const q = []; for (const [k, c] of C.map) { const d = Math.hypot(c.x - p.x, c.z - p.z, c.y - p.y); if (d < 46) q.push([d, k]); else if (c.mesh) c.mesh.visible = false; }
    C.show = q.sort((a, b) => a[0] - b[0]).map((a) => a[1]);
  }
  for (const k of C.show) { const c = C.map.get(k); if (!c.mesh) { gardenCell(c); return; } c.mesh.visible = true; }
}
/* ---- battle damage ---- */
const RUIN = { per: 10, cap: (CITY ? 340 : 260) * 3, sets: [], n: 0, tick: 0 }, B_ATTR = [['position', 'pos', 3], ['normal', 'nor', 3], ['color', 'col', 3], ['aBUv', 'uv', 2], ['aBMat', 'mat', 4], ['aTimber', 'tim', 3]];
function ruinHouse(i, level) {      // swaps one house for its damaged shape: the old corners are folded away inside the map's mesh, the new shape gets a fixed place in a small extra mesh
  const l = TOWN_LOTS[i]; if (!l || !l.mesh || (l.hurt || 0) >= level) return false;
  if (l.no) { l.hurt = level; RUIN.n++; RUIN.tick++; norHurt(l, level); return true; }
  const A = l.mesh.geometry.attributes.position, a0 = l.v0 * 3, a1 = l.v1 * 3;
  if (!l.hurt) { l.keep = A.array.slice(a0, a1); for (let k = a0; k < a1; k += 3) { A.array[k] = l.x; A.array[k + 1] = l.y; A.array[k + 2] = l.z; } A.addUpdateRange(a0, a1 - a0); A.needsUpdate = true; l.slot = RUIN.n++; }
  l.hurt = level; TOWN_NEAR.at.set(1e9, 0, 0); RUIN.tick++;
  const si = Math.floor(l.slot / RUIN.per), n = RUIN.per * RUIN.cap;
  if (!RUIN.sets[si]) { const Z = {}; for (const [, k, s] of B_ATTR) Z[k] = new Float32Array(n * s); const m = new THREE.Mesh(BLD_GEO(Z), BMAT); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; scene.add(m); RUIN.sets[si] = m; }
  const held = BLD_TAKE(); NEON_TOWN.buildDamaged(townKit(l.x, l.z, l.y, l.yaw), l.o, level); const B = BLD_TAKE(), g = RUIN.sets[si].geometry; Object.assign(BLD, held);
  for (const [name, k, s] of B_ATTR) { const a = g.attributes[name], o = (l.slot % RUIN.per) * RUIN.cap * s, w = RUIN.cap * s; a.array.fill(0, o, o + w); a.array.set(B[k].length > w ? B[k].slice(0, w) : B[k], o); a.addUpdateRange(o, w); a.needsUpdate = true; }
  const q = TOWN_NEAR.slot.indexOf(l); if (q >= 0) { const a = TOWN_NEAR.mesh.geometry.attributes.position, w = TOWN_NEAR.cap * 3; a.array.fill(0, q * w, q * w + w); a.addUpdateRange(q * w, w); a.needsUpdate = true; TOWN_NEAR.slot[q] = null; }
  return true;
}
function hitTown(x, z, reach, hard) {      // the house nearest to where the shell went off, if one is within reach -> what the fire and dust need, or null
  let b = -1, bd = reach; for (let i = 0; i < TOWN_LOTS.length; i++) { const l = TOWN_LOTS[i], dx = x - l.x, dz = z - l.z; if (dx * dx + dz * dz > 25 || l.hurt > 1) continue; const c = Math.cos(l.yaw), s = Math.sin(l.yaw), d = Math.hypot(Math.max(0, Math.abs(dx * c - dz * s) - l.o.L * MU / 2), Math.max(0, Math.abs(dx * s + dz * c) - l.o.B * MU / 2)); if (d < bd) { bd = d; b = i; } }
  if (b < 0) return null; const l = TOWN_LOTS[b], level = l.hurt || hard ? 2 : 1; if (RUIN.n >= 80 && !l.hurt) return null; ruinHouse(b, level); return { x: l.x, y: l.y, z: l.z, r: Math.min(l.o.L, l.o.B) * MU / 2, level };
}
const ruinList = () => TOWN_LOTS.flatMap((l, i) => (l.hurt ? [[i, l.hurt]] : []));      // for the save
function mendTown() {      // a new battle starts with whole houses
  for (const l of TOWN_LOTS) if (l.hurt && l.no) { l.hurt = 0; norHurt(l, 0); }
  for (const l of TOWN_LOTS) if (l.hurt) { const A = l.mesh.geometry.attributes.position; A.array.set(l.keep, l.v0 * 3); A.addUpdateRange(l.v0 * 3, l.keep.length); A.needsUpdate = true; l.hurt = 0; l.keep = null; }
  for (const m of RUIN.sets) { scene.remove(m); m.geometry.dispose(); } RUIN.sets.length = 0; RUIN.n = 0; RUIN.tick++; TOWN_NEAR.at.set(1e9, 0, 0);
}
/* ---- gardens and street pieces ---- */
const PROP_GEO = new Map();
function putProp(name, x, z, yaw, sc = 1, y = null) {      // a street piece into the current building mesh, plain paint (type 28)
  let g = PROP_GEO.get(name); if (!g) { g = NEON_TOWN_PROPS.buildTownPropGeo(THREE, name); g = g.index ? g.toNonIndexed() : g; PROP_GEO.set(name, g); }
  const p = g.attributes.position.array, n = g.attributes.normal.array, c = g.attributes.color.array, cs = Math.cos(yaw), sn = Math.sin(yaw), k = sc * MU, y0 = y ?? height(x, z) - 0.01;
  for (let i = 0; i < p.length; i += 3) { BLD.pos.push(x + (p[i] * cs + p[i + 2] * sn) * k, y0 + p[i + 1] * k, z + (-p[i] * sn + p[i + 2] * cs) * k); BLD.nor.push(n[i] * cs + n[i + 2] * sn, n[i + 1], -n[i] * sn + n[i + 2] * cs); BLD.col.push(c[i], c[i + 1], c[i + 2]); BLD.uv.push(p[i], p[i + 1]); BLD.mat.push(28, 4, 0, 0); BLD.tim.push(0.1, 0.1, 0.1); }
}
function runPiece(a, b, h, w, type, col, tim) {      // a hedge, wall or board fence from a to b that follows the ground: 6 triangles however long it is
  const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz), nx = -dz / len * w * MU / 2, nz = dx / len * w * MU / 2, ya = height(a[0], a[1]), yb = height(b[0], b[1]), m = len / MU, V = (q, y, s) => new THREE.Vector3(q[0] + nx * s, y, q[1] + nz * s), H = h * MU, D = 0.05;
  bQuad(V(a, ya - D, 1), V(b, yb - D, 1), V(b, yb + H, 1), V(a, ya + H, 1), [0, 0], [m, 0], [m, h], [0, h], col, [type, m, 0, 0], tim); bQuad(V(b, yb - D, -1), V(a, ya - D, -1), V(a, ya + H, -1), V(b, yb + H, -1), [0, 0], [m, 0], [m, h], [0, h], col, [type, m, 0, 0], tim);
  bQuad(V(a, ya + H, 1), V(b, yb + H, 1), V(b, yb + H, -1), V(a, ya + H, -1), [0, 0], [m, 0], [m, w], [0, w], col, [type === 24 ? 28 : type, m, 0, 0], tim);
}
const freeSpot = (x, z, me, gap, road) => houseGap(x, z, me) > gap && roadDistAt(x, z) > road && !(riverDist(x, z) < 1.2) && railDist(x, z) > 0.8 && borderDist(x, z) > 0.9 && !(PONDS.length && pondAt(x, z, 0.3)) && streamDist(x, z) > 0.35;
const HEDGE = [lin(0x3d4a22), lin(0x4a5226), lin(0x5c4a24)], GWALL = lin(0x6f6a5e), BOARD_C = [lin(0x5c4632), lin(0x6e6253), lin(0x4c5a44)];
function gardenCell(c) {
  for (const l of c.lots) {
    const r = lotRand(l), hx = l.L / 2 / MPU, hz = l.B / 2 / MPU, s = Math.sin(l.fy), cs = Math.cos(l.fy), W = (a, b) => [l.x + a * cs + b * s, l.z - a * s + b * cs], sd = 0.24 + r(40) * 0.22, bk = 0.5 + r(41) * 0.5, fr = 0.22 + r(42) * 0.12;
    if (['settler', 'villa', 'farmhouse', 'townhouse', 'inn'].includes(l.tk) && !(l.town && l.town.n > 220 && l.td < 9)) {
      const kind = r(43), draw = (a, b) => { const p = W(...a), q = W(...b), n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 0.7)); let from = null;      // walk along the side, keep the free stretches
        for (let i = 0; i <= n; i++) { const t = i / n, m = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t], ok = freeSpot(m[0], m[1], l, 0.12, 0.44); if (ok && !from) from = m; const end = !ok || i === n; if (end && from) { const e = ok ? m : [p[0] + (q[0] - p[0]) * (i - 1) / n, p[1] + (q[1] - p[1]) * (i - 1) / n]; if (Math.hypot(e[0] - from[0], e[1] - from[1]) > 0.3) {
          if (kind < 0.40) runPiece(from, e, 1.1 + r(44) * 0.5, 0.8, 30, HEDGE[Math.floor(r(45) * 3)], GWALL); else if (kind < 0.55) runPiece(from, e, 0.9, 0.3, BT.STONE, GWALL, GWALL); else runPiece(from, e, 1.1, 0.12, 31, BOARD_C[Math.floor(r(45) * 3)], GWALL); } from = null; } } };
      const X = hx + sd, F = hz + fr, K = -hz - bk; draw([-X, K], [X, K]); draw([-X, K], [-X, F]); draw([X, K], [X, F]); if (r(46) < 0.7) { draw([-X, F], [-0.16, F]); draw([0.16, F], [X, F]); }
      const put = (name, a, b, yaw, sc) => { const [x, z] = W(a, b); if (freeSpot(x, z, l, 0.1, 0.5)) putProp(name, x, z, l.fy + yaw, sc); }, n = -hz - bk * 0.55, A = ['veg_bed', 'bean_poles', 'laundry', 'greenhouse', 'veg_bed', 'woodpile', 'coal_heap'];
      put(A[Math.floor(r(50) * 5)], -hx * 0.5, n, 0, 1.15); if (r(51) < 0.6) put(A[Math.floor(r(52) * 7)], hx * 0.6, n, 0.1, 1.15); if (r(53) < 0.3) put('bench', hx * 0.5, hz + 0.07, 0, 1.2);
    } else if (l.tk === 'barn' && r(43) < 0.5) { const [x, z] = W(hx * 0.6, hz + 0.16); if (freeSpot(x, z, l, 0.05, 0.4)) putProp('woodpile', x, z, l.fy, 1.3); }
  }
  for (const q of c.props) putProp(q.name, q.x, q.z, q.yaw, q.sc);
  c.mesh = new THREE.Mesh(BLD_GEO(BLD_TAKE()), BMAT); c.mesh.castShadow = c.mesh.receiveShadow = true; scene.add(c.mesh);
}
/* street pieces are placed once for the whole map, because vehicles drive around the solid ones (STREET_SOLIDS) */
function planTown() {
  const S = TOWN_CELLS.S, cell = (x, z) => { const i = Math.floor(x / S), j = Math.floor(z / S), k = i * 1000 + j; let c = TOWN_CELLS.map.get(k); if (!c) TOWN_CELLS.map.set(k, (c = { x: (i + 0.5) * S, z: (j + 0.5) * S, y: height((i + 0.5) * S, (j + 0.5) * S), lots: [], props: [], mesh: null })); return c; };
  for (const l of lots) if (l.tk) cell(l.x, l.z).lots.push(l);
  const yards = MAPJ.yards || [], clear = (x, z) => !yards.some((y) => Math.abs(y[2] - x) < 1.9 && Math.abs(y[3] - z) < 1.9);
  const add = (name, x, z, yaw, sc, solid) => { cell(x, z).props.push({ name, x, z, yaw, sc }); if (solid) STREET_SOLIDS.push({ x, z, r: solid }); };
  const byRoad = (x0, z0, reach, rd, gap) => { for (let k = 0; k < 60; k++) { const a = k * 2.4, q = 0.3 + reach * Math.sqrt(k / 60), x = x0 + Math.cos(a) * q, z = z0 + Math.sin(a) * q, d = roadDistAt(x, z); if (Math.abs(d - rd) < 0.07 && freeSpot(x, z, null, gap, 0.5) && clear(x, z) && !STREET_SOLIDS.some((s) => Math.hypot(s.x - x, s.z - z) < 1)) { let b = 0, bd = 9; for (let i = 0; i < 12; i++) { const y = i * Math.PI / 6, e = roadDistAt(x + Math.sin(y) * 0.4, z + Math.cos(y) * 0.4); if (e < bd) { bd = e; b = y; } } return [x, z, b]; } } return null; };
  const put = (name, x, z, reach, rd, gap, sc, solid) => { const p = byRoad(x, z, reach, rd, gap); if (p) add(name, p[0], p[1], p[2], sc, solid); };
  for (const t of TOWN_OF) {
    if (t.n < 8) continue; const big = t.n > 220, near = lots.filter((l) => l.town === t && l.tk !== 'shed'), ch = near.find((l) => l.kind === 'church') || t;
    put('war_memorial', ch.x, ch.z, 5, 0.85, 0.2, 1.3, 0.12); put('well', t.x, t.z, 6, 0.85, 0.2, 1.3, 0.16); put('bus_stop', t.x, t.z, 9, 0.75, 0.18, 1.2, 0.2); if (!near[0]?.east) put('phone_box', t.x, t.z, 7, 0.75, 0.12, 1.3, 0.08);
    if (big) for (let k = 0; k < 4; k++) put('ad_column', t.x + (k - 1.5) * 6, t.z + (k % 2 ? 5 : -5), 6, 0.78, 0.12, 1.3, 0.1);
    let cars = 0; for (const l of near) { const r = lotRand(l); if (r(60) < (big ? 0.13 : 0.16) && cars < (big ? 60 : 10)) { const hx = l.L / 2 / MPU + 0.24, s = Math.sin(l.fy), c = Math.cos(l.fy), x = l.x + hx * c, z = l.z - hx * s; if (freeSpot(x, z, null, 0.13, 0.72) && clear(x, z)) { cars++; const farm = l.tk === 'farmhouse' || l.tk === 'lpg'; add(farm && r(61) < 0.5 ? 'tractor' : l.east ? 'car_east' : 'car_west', x, z, l.fy + (r(62) - 0.5) * 0.3, 1.35, 0.22); } }
      if (r(63) < 0.22) { const s = Math.sin(l.fy), c = Math.cos(l.fy), d = l.B / 2 / MPU + 0.12, a = (r(64) - 0.5) * l.L / MPU, x = l.x + a * c + d * s, z = l.z - a * s + d * c, e = roadDistAt(x, z); if (e < 0.95 && e > 0.6 && freeSpot(x, z, null, 0.06, 0.6)) add('street_lamp', x, z, l.fy, 1.1, 0); } }
  }
}
/* our own two paints for the garden borders: 30 clipped hedge, 31 picket fence */
const GLSL_GARDEN = /* glsl */`if (t > 29.5) { c = diffuseColor.rgb; float lf = lt_noise(w * 5.0 + vWPos.xz * 9.0);
    if (t < 30.5) { c *= 0.55 + 0.75 * lf; c = mix(c, c * vec3(1.7, 1.05, 0.5), smoothstep(0.62, 0.9, nz) * 0.6); }
    else { float pk = abs(fract(w.x / 0.16) - 0.5) * 2.0, gp = smoothstep(0.62, 0.70, pk) * step(0.05, min(abs(w.y - 0.3), abs(w.y - 0.85))); c *= 0.85 + 0.3 * lt_hash(vec2(floor(w.x / 0.16), 2.0)); c = mix(c, vec3(0.045, 0.055, 0.022), gp * 0.85 * det); c = mix(c, mix(c, vec3(0.045, 0.055, 0.022), 0.3), 1.0 - det); } }`;
