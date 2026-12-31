/* ============================================================
   THE SALANG ROAD (31 Dec): what stands on a map with nation "AF" (data/maps/salang.json, made by tools/mapmaker/make_mountain_map.py).
   Pieces: neon/salang.js, metres, facing +z. Until a piece is there, the plain ones in AF_OWN stand in for it, under the same names.
   Houses use the cells of world_norway.js (near and far mesh, damage, mending). Rocks stand on the hexes named in the map file.
   ============================================================ */
/* the color of bare mountains: pale scree and dust on the slopes, darker rock where it is steep, green only where water reaches the terraces */
const GREENS = (MAPJ.green || []).map((P) => { const xs = P.map((p) => p[0]), zs = P.map((p) => p[1]); return { P, x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) }; });
const greenAt = (x, z) => { for (const g of GREENS) if (x > g.x0 && x < g.x1 && z > g.z0 && z < g.z1 && inPoly(g.P, x, z)) return 1; return 0; };
const ARIDC = { dust: new THREE.Color(0x8f7d64), scree: new THREE.Color(0x7d6d5a), rock: new THREE.Color(0x4a423c), pale: new THREE.Color(0xa79a86), terrace: new THREE.Color(0x6f7a3c), dry: new THREE.Color(0x9a8a52) };
function aridGround(c, kind, wet, k, x, z, h, slope, fa, d) {
  const g = greenAt(x, z) * (1 - smooth(0.45, 0.7, slope)), n = fbm(x * 0.03 + 5, z * 0.03 - 9), q = vnoise(x * 0.16, z * 0.16);
  c.copy(ARIDC.dust).lerp(ARIDC.scree, smooth(0.35, 0.65, n)).lerp(ARIDC.rock, smooth(0.42, 0.86, slope + (q - 0.5) * 0.5 + (n - 0.5) * 0.3) * 0.9).lerp(ARIDC.pale, smooth(55, 95, h + (n - 0.5) * 30) * 0.6);
  const cv = (height(x - 3, z) + height(x + 3, z) + height(x, z - 3) + height(x, z + 3)) / 4 - h, st = smooth(0.18, 0.4, slope);      // ribs stick out: bare dark rock. Gullies: pale rubble at the bottom, dry thorn bushes beside it
  c.lerp(ARIDC.rock, smooth(0.12, 0.7, -cv) * st * 0.8).lerp(ARIDC.pale, smooth(0.25, 0.9, cv) * st * 0.55);
  if (g) c.lerp(q > 0.55 ? ARIDC.dry : ARIDC.terrace, 0.85 * g);
  const v = lotAmount(x, z); if (v) c.lerp(ARIDC.dust, v * 0.6);
  kind[k * 4] = 0.55 * g * (1 - fa); kind[k * 4 + 1] = 0; kind[k * 4 + 2] = fa * 0.6; kind[k * 4 + 3] = 0; wet[k] = Math.max(0, 1 - smooth(0.8, 2.2, streamDist(x, z))) * 0.5;
}
//@@END_GROUND@@
function afMake() {      // a small kit: flat-colored quads, vertices never shared
  const P = [], N = [], C = [], c = new THREE.Color(), a = new THREE.Vector3(), b = new THREE.Vector3();
  const tri = (p, q, r, col, k = 1) => { a.set(q[0] - p[0], q[1] - p[1], q[2] - p[2]); b.set(r[0] - p[0], r[1] - p[1], r[2] - p[2]); a.cross(b).normalize(); c.setHex(col); for (const v of [p, q, r]) { P.push(...v); N.push(a.x, a.y, a.z); C.push(c.r * k, c.g * k, c.b * k); } };
  const quad = (p, q, r, s, col, k) => { tri(p, q, r, col, k); tri(p, r, s, col, k); };
  const box = (x, y, z, w, h, d, col, t = 1, k = 1) => { const X = w / 2, Z = d / 2, U = X * t, V = Z * t, B = [[x - X, y, z + Z], [x + X, y, z + Z], [x + X, y, z - Z], [x - X, y, z - Z]], T = [[x - U, y + h, z + V], [x + U, y + h, z + V], [x + U, y + h, z - V], [x - U, y + h, z - V]]; for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; quad(B[i], B[j], T[j], T[i], col, k); } quad(T[0], T[1], T[2], T[3], col, k * 1.06); };
  const done = () => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return g; };
  return { tri, quad, box, done };
}
/* 1 January: farm compounds instead of boxes. A house is blocks of mud brick at different heights, a yard behind a wall, beams, a wooden porch, fodder drying on the flat roof.
   Metres, front to +z, the ground at y 0, the foundation reaches 4 m into the slope. far = the same outline without the small parts. */
const AF_OWN = (() => {
  const MUDS = [0xa88e6c, 0x98805f, 0xb59d7b, 0x8c765a], STONE = 0x6e6459, DARK = 0x1f1914, WOOD = 0x553f2b, FODDER = 0x8a7a3e, STRAW = 0xb39a55;
  const kit = (seed, far) => {
    const K = afMake(), r = (i) => hash2(seed * 13 + i * 7, seed * 5 + i * 3), M = MUDS[seed % 4], M2 = MUDS[(seed + 1) % 4];
    /* a block with walls that lean in a little, darker and damp near the ground, a rim around the flat roof */
    const block = (x, z, w, d, h, col = M) => { const y0 = 0.7; K.box(x, -4, z, w + 0.25, 4 + y0, d + 0.25, STONE, 1, 0.9); K.box(x, y0, z, w, 1.0, d, col, 0.99, 0.80); K.box(x, y0 + 1.0, z, w * 0.99, h - y0 - 1.0, d * 0.99, col, 0.97);
      K.box(x, h, z, w + 0.5, 0.34, d + 0.5, 0x7d6a50, 1, 0.92); K.box(x, h + 0.34, z, w - 0.2, 0.04, d - 0.2, 0x9c8767); if (!far) for (let q = x - w / 2 + 0.5; q < x + w / 2; q += 1.15) K.box(q, h - 0.26, z + d / 2 + 0.12, 0.17, 0.17, 0.75, WOOD); };
    const hole = (x, y, z, w = 0.9, h = 1.1) => { K.box(x, y, z, w, h, 0.12, DARK); if (!far) { K.box(x, y + h, z + 0.03, w + 0.5, 0.18, 0.16, WOOD); K.box(x, y - 0.12, z + 0.03, w + 0.3, 0.12, 0.2, WOOD); } };
    const sideHole = (x, y, z, w = 0.9, h = 1.1) => K.box(x, y, z, 0.12, h, w, DARK);
    const door = (x, z, y = 0.7) => { K.box(x, y, z, 1.2, 2.1, 0.14, 0x4b382a); if (!far) K.box(x, y + 2.1, z + 0.03, 1.7, 0.2, 0.18, WOOD); };
    const wall = (x, z, w, d, h = 2.1) => { K.box(x, -4, z, w, 4 + h, d, M2, 0.98, 0.9); K.box(x, h, z, w + 0.18, 0.18, d + 0.18, 0x7d6a50); };
    const heap = (x, y, z, w, d, h, col) => K.box(x, y, z, w, h, d, col, 0.45);
    const ladder = (x, y, z, h) => { if (far) return; for (const q of [-0.3, 0.3]) K.quad([x + q - 0.05, y, z + 1.1], [x + q + 0.05, y, z + 1.1], [x + q + 0.05, y + h, z], [x + q - 0.05, y + h, z], WOOD); for (let q = 0.5; q < h; q += 0.5) K.box(x, y + q, z + 1.1 - 1.1 * q / h, 0.6, 0.07, 0.07, WOOD); };
    return { K, r, M, M2, block, hole, sideHole, door, wall, heap, ladder }; };
  const yard = (o, x0, x1, z0, z1, gate) => { const { wall } = o, w = x1 - x0; wall(x0, (z0 + z1) / 2, 0.45, z1 - z0); wall(x1, (z0 + z1) / 2, 0.45, z1 - z0); const a = gate - 1, b = gate + 1; wall((x0 + a) / 2, z1, a - x0, 0.45); wall((b + x1) / 2, z1, x1 - b, 0.45); };
  const H = {
    house_af_a: (o) => { o.block(-1.2, -2.2, 7.6, 4.6, 3.5); o.block(3.7, -0.8, 3.0, 6.4, 3.0, o.M2); o.door(-0.6, 0.12); for (const x of [-4, -2.4, 1.3]) o.hole(x, 1.5, 0.12); o.hole(3.7, 1.3, 2.42); o.sideHole(-5.02, 1.6, -2.4); yard(o, -5.0, 5.2, 0, 5.4, -1.5); o.heap(-2.4, 3.86, -2.6, 2.6, 2.2, 0.9, FODDER); o.ladder(1.7, 0.6, 0.1, 3.1); o.heap(3.4, 3.36, -2.0, 1.4, 1.4, 0.5, STRAW); },
    house_af_b: (o) => { o.block(0, -1.4, 7.2, 5.4, 6.3); o.block(-4.6, -0.6, 2.8, 4.6, 3.2, o.M2); o.block(1.6, 2.2, 3.8, 2.4, 3.3, o.M2); o.door(-1.6, 1.32); for (const x of [-2.6, -0.4, 2.2]) o.hole(x, 4.1, 1.32, 1.0, 1.2); o.hole(2.2, 1.4, 3.42); o.sideHole(3.62, 4.1, -1.5); o.sideHole(-3.62, 4.3, -1.5); o.heap(1.6, 3.66, 2.1, 2.2, 1.3, 0.6, FODDER); o.heap(-1.2, 6.66, -2, 2.4, 1.6, 0.7, STRAW); },
    house_af_c: (o) => { o.block(0, -2.8, 9.4, 4.0, 5.8); o.block(0, 1.2, 10.4, 4.2, 3.1, o.M2); for (const x of [-3.4, -1.2, 1.2, 3.4]) o.hole(x, 4.0, -0.78, 0.9, 1.1); o.door(0.4, 3.32); for (const x of [-3.8, -1.9, 2.6, 4.2]) o.hole(x, 1.4, 3.32); for (const x of [-4.4, -1.5, 1.5, 4.4]) o.K.box(x, 3.4, 1.6, 0.18, 2.2, 0.18, WOOD); o.K.box(0, 5.6, 0.4, 9.6, 0.2, 2.8, 0x74604a); o.heap(-3.2, 3.46, 2.3, 2.2, 1.2, 0.5, FODDER); o.ladder(4.6, 0.6, 3.3, 2.7); },
    house_af_d: (o) => { o.block(-2.6, -1.4, 4.4, 5.6, 3.3); o.block(2.4, -2.6, 5.0, 3.4, 4.4, o.M2); o.door(2.2, -0.88); o.hole(4.0, 2.4, -0.88); o.hole(-2.6, 1.5, 1.42, 1.0); o.sideHole(-4.82, 1.6, -1); yard(o, -0.4, 5.0, -0.9, 3.4, 3.4); o.heap(-2.8, 3.66, -1.6, 2.4, 2.6, 1.0, STRAW); if (o.K) o.heap(1.0, 0, 2.2, 1.5, 1.2, 1.3, 0x5d4b30); },
    tower_house_af: (o) => { const K = o.K; K.box(0, -4, 0, 6.4, 5, 6.4, STONE); K.box(0, 1, 0, 6.1, 8.2, 6.1, o.M, 0.86); K.box(0, 9.2, 0, 5.9, 0.4, 5.9, 0x7d6a50); K.box(0, 9.6, 0, 5.2, 1.0, 5.2, o.M2, 0.97); for (const x of [-1.5, 0, 1.5]) for (const y of [4.4, 7.2]) o.hole(x, y, 2.92 - (y - 1) * 0.052, 0.45, 0.8); o.sideHole(2.86, 4.4, 0, 0.5, 0.8); o.sideHole(-2.86, 4.4, 0, 0.5, 0.8); o.door(-0.2, 3.02, 1.0); o.block(5.0, -0.6, 3.8, 4.4, 3.2, o.M2); o.hole(5.0, 1.4, 1.62); } };
  /* rock: the same dark layers as the slope, the layers lean one way everywhere */
  const RK = [0x62554a, 0x564b40, 0x6d6051, 0x4d433a];
  const crag = (seed, far) => {
    const K = afMake(), g = new THREE.IcosahedronGeometry(1, far ? 0 : 1).toNonIndexed(), p = g.attributes.position, R = (x, y, z, k) => hash2(Math.round(x * 50) + seed * 31 + k * 7, Math.round(y * 50) * 3 + Math.round(z * 50) * 5), V = [];
    for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const k = 0.72 + 0.5 * R(x, y, z, 0), st = Math.round((y * k + x * 0.25) * 3) / 3; V.push([(x * k * 1.25 + (R(x, y, z, 2) - 0.5) * 0.2) * 6, (y * k * 0.55 + (st - x * 0.25) * 0.4) * 5.5 + 0.6, z * k * 5 - Math.max(0, y) * 1.4]); }
    for (let i = 0; i < V.length; i += 3) { const y = (V[i][1] + V[i + 1][1] + V[i + 2][1]) / 3, h = R(V[i][0], V[i][1], V[i][2], 5); K.tri(V[i], V[i + 1], V[i + 2], RK[Math.floor(h * 4)], 0.6 + 0.42 * Math.max(0, Math.min(1, (y + 0.5) / 4))); }
    return K; };
  /* bare rock along the back of a spur: 44 m long, up to 6 m high, blocky, steeper on one side (+z), its foot under the rubble */
  const ledge = (seed) => {
    const K = afMake(), n = 9, L = 44, R = (i, k) => hash2(seed * 97 + i * 13, k * 29 + seed * 3), V = [];
    for (let i = 0; i <= n; i++) { const u = i / n, e = Math.sin(Math.PI * u) ** 0.6, H = 0.4 + 5.6 * e * (0.35 + 0.8 * R(i, 1)), x = (u - 0.5) * L + (R(i, 2) - 0.5) * 3, o = (R(i, 3) - 0.5) * 5, w = 0.4 + 0.6 * e, sk = (y) => x + y * 0.5;
      V.push([[sk(-10), -10, 10 * w + o], [sk(H * 0.45), H * 0.45, 4.6 * w + o + (R(i, 4) - 0.5) * 2], [sk(H * 0.55), H * 0.55, 3 * w + o], [sk(H), H, 1.6 * w + o + (R(i, 5) - 0.5) * 1.6], [sk(H * 0.8), H * 0.8, -2.4 * w + o + (R(i, 6) - 0.5) * 2], [sk(-10), -10, -11 * w + o]]); }
    for (let i = 0; i < n; i++) for (let k = 0; k < 5; k++) { const a = V[i][k], b = V[i + 1][k], c = V[i + 1][k + 1], d = V[i][k + 1], col = k === 4 ? 0x5f5242 : RK[Math.floor(R(i, 10 + k) * 4)], q = [0.86, 1.04, 0.92, 1.12, 0.94][k]; if (R(i, 20 + k) < 0.5) { K.tri(a, b, c, col, q); K.tri(a, c, d, col, q * 0.9); } else { K.tri(a, b, d, col, q * 0.94); K.tri(b, c, d, col, q); } }
    return K; };
  const o = { crag_a: (f) => crag(0, f), crag_b: (f) => crag(1, f), crag_c: (f) => crag(2, f), ledge_a: () => ledge(1), ledge_b: () => ledge(2), ledge_c: () => ledge(3),
    fieldwall: () => { const K = afMake(); for (let i = 0; i < 4; i++) K.box(-4.5 + i * 3, -1.5, (hash2(i, 4) - 0.5) * 0.5, 3.1, 2.5 + hash2(i, 9) * 0.5, 1.0, [0x7b6f60, 0x6d6255][i & 1], 0.9); return K; },
    gallery_12: () => { const K = afMake(), C = 0x8f8b80; K.box(-4.5, -2, 0, 0.8, 7.6, 12, C); for (const z of [-4.5, -1.5, 1.5, 4.5]) K.box(4.3, -2, z, 0.7, 7.2, 0.8, C); K.quad([-6, 6.4, 6], [5.4, 5.2, 6], [5.4, 5.2, -6], [-6, 6.4, -6], C, 1.1); K.quad([-6, 5.6, 6], [5.4, 4.4, 6], [5.4, 5.2, 6], [-6, 6.4, 6], C); K.quad([5.4, 4.4, -6], [-6, 5.6, -6], [-6, 6.4, -6], [5.4, 5.2, -6], C); K.quad([5.4, 4.4, 6], [5.4, 4.4, -6], [5.4, 5.2, -6], [5.4, 5.2, 6], C); return K; } };
  let k = 0; for (const n of Object.keys(H)) { const s = k++; o[n] = (f) => { const q = kit(s, f); H[n](q); return q.K; }; if (n !== 'tower_house_af') o[n + '2'] = (f) => { const q = kit(s + 2, f); H[n](q); return q.K; }; }
  return o;
})();
function afPiece(name) {
  if (NEON_SALANG && NEON_SALANG.SALANG_LIMITS[name.replace(/_far$/, '').replace(/2$/, '')]) return NEON_SALANG.buildSalangGeo(THREE, name.replace(/2(_far)?$/, '$1'));
  const far = /_far$/.test(name), f = AF_OWN[name.replace(/_far$/, '')]; if (!f) { console.warn('no piece ' + name); return new THREE.BoxGeometry(1, 1, 1).toNonIndexed(); } return f(far).done();
}
if (AFGHAN) {
  NOR.mat = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }));
  const own = lots.filter((l) => l.L && !l.gone), down = (x, z) => { const e = 2.5; return Math.atan2(height(x - e, z) - height(x + e, z), height(x, z - e) - height(x, z + e)); };      // the way the slope falls
  const byRoad = [...own].sort((a, b) => a.td - b.td); let mosque = null;
  for (const l of own) { const r = lotRand(l)(30), A = l.L * l.B; l.no = r < 0.07 ? 'tower_house_af' : (A > 130 || r < 0.22 ? 'house_af_c' : r < 0.5 ? 'house_af_a' : r < 0.76 ? 'house_af_d' : 'house_af_b') + (lotRand(l)(31) < 0.5 ? '2' : ''); NOR_FAR[l.no] = 1; }
  for (const l of own) {      // like Neon's brief: the front looks down the slope, the foundation reaches 4 m into it
    const b = norPiece(l.no).boundingBox, s = Math.max(0.9, Math.min(1.35, Math.sqrt(l.L * l.B / 62))) * 1.15; l.fy = down(l.x, l.z); const P0 = bFrame(l.x, l.z, 0, l.fy), w = 8, d = 6.5, y = Math.max(height(l.x, l.z) - 0.05, groundBase(P0, w * s / 2, d * s / 2, 0) + 0.02);
    const e = { x: l.x, z: l.z, y, yaw: l.fy, no: l.no, s, mesh: true, o: { kind: l.no, L: w * s, B: d * s, east: false } }; TOWN_LOTS.push(e);
    const ck = Math.floor(l.x / NOR.S) * 100 + Math.floor(l.z / NOR.S); let c = NOR.cells.get(ck); if (!c) NOR.cells.set(ck, c = { x: (Math.floor(l.x / NOR.S) + 0.5) * NOR.S, z: (Math.floor(l.z / NOR.S) + 0.5) * NOR.S, list: [], near: null, far: null }); c.list.push(e); e.cell = c;
    { const q = bFrame(l.x, l.z, y, l.fy)(0, b.max.y * s, 0); l.top = q.y === undefined ? q[1] : q.y; }
    if (lotRand(l)(8) < 0.25) houses.push({ chimTop: bFrame(l.x, l.z, y, l.fy)(1, b.max.y * s, 0) });
  }
  for (const c of NOR.cells.values()) c.far = norCell(c, true);
  /* crags on the hexes that give cover: three or four around the middle, so a platoon lies between them */
  const cells = new Map(); for (const [r, c] of MAPJ.rocks || []) { const x0 = c * 10 + (r & 1) * 5, z0 = r * 8.660254, ck = Math.floor(x0 / 80) + ',' + Math.floor(z0 / 80); if (!cells.has(ck)) cells.set(ck, pieceSink()); const S = cells.get(ck), h = (i) => hash2(r * 41 + i, c * 17 + i * 3), n = 3 + Math.floor(h(1) * 2.4);
    const at = (name, i, a, q, k) => { const x = x0 + Math.cos(a) * q, z = z0 + Math.sin(a) * q; if (roadDistAt(x, z) < 1 || nearLot(x, z, 0.8) || streamDist(x, z) < 1.5) return; S.put(norPiece(name), x, height(x, z) - 0.12, z, down(x, z) + (h(i + 30) - 0.5) * 0.9, k); };
    const a0 = h(2) * 6.28; at(['crag_a', 'crag_b', 'crag_c'][Math.floor(h(20) * 3)], 0, a0, 2.6 + h(9) * 1.2, 1.5 + h(40) * 0.9); if (h(5) < 0.45) at(['crag_c', 'crag_a', 'crag_b'][Math.floor(h(20) * 3)], 1, a0 + 2 + h(6) * 2, 3 + h(10), 1.1 + h(41) * 0.7);
    for (let i = 2; i < 3 + n; i++) at('crag_b_far', i, h(i + 3) * 6.28, 1.6 + h(i + 9) * 2.9, 0.28 + h(i + 40) * 0.45); }
  /* ribs of bare rock where the ground bulges out of a steep slope: they turn the smooth slopes into a mountain. The layers all run the same way. Never in the middle of a hex, where platoons stand */
  const byRd = (x, z) => { for (const q of [0, 1.5, 3]) for (let a = 0; a < 6; a++) if (roadDistAt(x + Math.cos(a * 1.047) * q, z + Math.sin(a * 1.047) * q) < 1) return true; return false; };
  let ribs = 0; for (let i = 0; i < 9000 && ribs < 300; i++) { const x = (hash2(i, 71) - 0.5) * 336, z = (hash2(i, 83) - 0.5) * 372, sl = slopeAt(x, z); if (sl < 0.3 || sl > 1.1) continue;
    const e = 4, y = height(x, z), cv = (height(x - e, z) + height(x + e, z) + height(x, z - e) + height(x, z + e)) / 4 - y; if (cv > -0.45 || byRd(x, z) || streamDist(x, z) < 4 || nearLot(x, z, 3)) continue;
    let mid = 99; for (let r = Math.floor(z / 8.660254); r <= Math.ceil(z / 8.660254); r++) { const o = (r & 1) * 5, cx = Math.round((x - o) / 10) * 10 + o; mid = Math.min(mid, Math.hypot(cx - x, r * 8.660254 - z)); } if (mid < 3.6) continue; const k = 0.9 + hash2(i, 5) * 0.9; let ux = 1, uz = 0, bend = 1e9; for (let a = 0; a < 8; a++) { const q = a * 0.3927, dx = Math.cos(q) * 3.5, dz = Math.sin(q) * 3.5, b = Math.abs(height(x + dx, z + dz) + height(x - dx, z - dz) - 2 * y); if (b < bend) { bend = b; ux = dx / 3.5; uz = dz / 3.5; } }
    if (bend > 0.9) continue; const yaw = Math.atan2(-uz, ux) + (hash2(i, 7) < 0.5 ? Math.PI : 0);      // along the back of the spur
    const ck = 'R' + Math.floor(x / 80) + ',' + Math.floor(z / 80); if (!cells.has(ck)) cells.set(ck, pieceSink()); const ex = Math.cos(yaw) * 1.4 * k, ez = -Math.sin(yaw) * 1.4 * k, lean = (height(x + ex, z + ez) - height(x - ex, z - ez)) / (2.8 * k);
    if (Math.abs(lean) > 0.85) continue; cells.get(ck).put(norPiece(['ledge_a', 'ledge_b', 'ledge_c'][i % 3]), x, y - 0.1, z, yaw, k, 0.9 + hash2(i, 9) * 0.5, lean); ribs++; }
  NOR.info = { ribs };
  /* low stone walls around the terraced fields */
  { const S = pieceSink(); cells.set('walls', S); for (const P of MAPJ.green || []) for (let i = 0, acc = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L; for (let t = 0; t < L; t += 0.96) { const x = a[0] + ux * t, z = a[1] + uz * t; if (hash2(Math.round(x), Math.round(z)) < 0.25 || Math.abs(x) > 172 || Math.abs(z) > 186 || roadDistAt(x, z) < 0.9 || streamDist(x, z) < 1 || nearLot(x, z, 0.5)) continue; S.put(norPiece('fieldwall'), x, height(x, z), z, Math.atan2(-uz, ux), 1, 1, (height(x + ux * 0.5, z + uz * 0.5) - height(x - ux * 0.5, z - uz * 0.5))); } } }
  for (const S of cells.values()) { const M = S.mesh(NOR.mat); if (M) { M.name = 'crags'; M.castShadow = true; } }
}
