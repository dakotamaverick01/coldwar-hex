/* ============================================================
   THE SALANG ROAD (31 Dec): what stands on a map with nation "AF" (data/maps/salang.json, made by tools/mapmaker/make_mountain_map.py).
   Pieces: neon/salang.js, metres, facing +z. Until a piece is there, the plain ones in AF_OWN stand in for it, under the same names.
   Houses use the cells of world_norway.js (near and far mesh, damage, mending). Rocks stand on the hexes named in the map file.
   ============================================================ */
/* the color of bare mountains: pale scree and dust on the slopes, darker rock where it is steep, green only where water reaches the terraces */
const GREENS = (MAPJ.green || []).map((P) => { const xs = P.map((p) => p[0]), zs = P.map((p) => p[1]); return { P, x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) }; });
const greenAt = (x, z) => { for (const g of GREENS) if (x > g.x0 && x < g.x1 && z > g.z0 && z < g.z1 && inPoly(g.P, x, z)) return 1; return 0; };
const ARIDC = { dust: new THREE.Color(0x978469), scree: new THREE.Color(0x857661), rock: new THREE.Color(0x554d46), pale: new THREE.Color(0xa79a86), terrace: new THREE.Color(0x6f7a3c), dry: new THREE.Color(0x9a8a52) };
function aridGround(c, kind, wet, k, x, z, h, slope, fa, d) {
  const g = greenAt(x, z) * (1 - smooth(0.45, 0.7, slope)), n = fbm(x * 0.03 + 5, z * 0.03 - 9), q = vnoise(x * 0.16, z * 0.16);
  c.copy(ARIDC.dust).lerp(ARIDC.scree, smooth(0.35, 0.65, n)).lerp(ARIDC.rock, smooth(0.42, 0.86, slope + (q - 0.5) * 0.5 + (n - 0.5) * 0.3) * 0.9).lerp(ARIDC.pale, smooth(55, 95, h + (n - 0.5) * 30) * 0.6);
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
const AF_OWN = (() => {
  const MUD = 0xb39a78, MUD2 = 0xa58a68, STONE = 0x81776a, DARK = 0x2c241d, WOOD = 0x5d4630, ROOF = 0x9a8464;
  const house = (w, d, h, col, far) => { const K = afMake(); K.box(0, -4, 0, w + 0.3, 4.6, d + 0.3, STONE); K.box(0, 0.6, 0, w, h - 0.6, d, col, 0.97); K.box(0, h, 0, w + 0.7, 0.3, d + 0.7, ROOF); if (!far) { K.box(w * 0.2, 0.6, d / 2, 1.1, 2, 0.15, WOOD); for (const x of [-w * 0.32, -w * 0.08]) for (let y = 1.6; y < h - 1; y += 2.8) K.box(x, y, d / 2 - 0.02, 0.8, 0.9, 0.14, DARK); for (let x = -w / 2 + 0.6; x < w / 2; x += 1.3) K.box(x, h - 0.28, d / 2 + 0.2, 0.16, 0.16, 0.7, WOOD); K.box(-w * 0.25, h + 0.3, -d * 0.2, 2.2, 0.6, 1.2, 0x7c6a4a, 0.8); } return K; };
  const crag = (seed, far) => {      // a lump of layered rock, sunk into the slope; the layers lean the same way on all of them
    const K = afMake(), g = new THREE.IcosahedronGeometry(1, far ? 0 : 1).toNonIndexed(), p = g.attributes.position, R = (x, y, z, k) => hash2(Math.round(x * 50) + seed * 31 + k * 7, Math.round(y * 50) * 3 + Math.round(z * 50) * 5), V = [];
    for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const k = 0.72 + 0.5 * R(x, y, z, 0), st = Math.round((y * k + x * 0.25) * 3) / 3; V.push([(x * k * 1.25 + (R(x, y, z, 2) - 0.5) * 0.2) * 6, (y * k * 0.55 + (st - x * 0.25) * 0.4) * 5.5 + 0.6, z * k * 5 - Math.max(0, y) * 1.4]); }
    for (let i = 0; i < V.length; i += 3) { const y = (V[i][1] + V[i + 1][1] + V[i + 2][1]) / 3, h = R(V[i][0], V[i][1], V[i][2], 5); K.tri(V[i], V[i + 1], V[i + 2], [0x8d7a62, 0x7f6e5a, 0x9a8870, 0x766755][Math.floor(h * 4)], 0.62 + 0.42 * Math.max(0, Math.min(1, (y + 0.5) / 4))); }
    return K; };
  const o = { house_af_a: (f) => house(9, 6, 3.3, MUD, f), house_af_b: (f) => house(8, 7, 6.2, MUD2, f), house_af_c: (f) => { const K = house(10, 5, 3.4, MUD, f); K.box(3, -4, 5, 4, 7, 5, MUD2); K.box(3, 3, 5, 4.6, 0.3, 5.6, ROOF); return K; }, tower_house_af: (f) => house(7, 7, 9, MUD2, f), crag_a: (f) => crag(0, f), crag_b: (f) => crag(1, f), crag_c: (f) => crag(2, f),
    gallery_12: () => { const K = afMake(), C = 0x8f8b80; K.box(-4.5, -2, 0, 0.8, 7.6, 12, C); for (const z of [-4.5, -1.5, 1.5, 4.5]) K.box(4.3, -2, z, 0.7, 7.2, 0.8, C); K.quad([-6, 6.4, 6], [5.4, 5.2, 6], [5.4, 5.2, -6], [-6, 6.4, -6], C, 1.1); K.quad([-6, 5.6, 6], [5.4, 4.4, 6], [5.4, 5.2, 6], [-6, 6.4, 6], C); K.quad([5.4, 4.4, -6], [-6, 5.6, -6], [-6, 6.4, -6], [5.4, 5.2, -6], C); K.quad([5.4, 4.4, 6], [5.4, 4.4, -6], [5.4, 5.2, -6], [5.4, 5.2, 6], C); return K; } };
  return o;
})();
function afPiece(name) {
  if (NEON_SALANG && NEON_SALANG.SALANG_LIMITS[name.replace(/_far$/, '')]) return NEON_SALANG.buildSalangGeo(THREE, name);
  const far = /_far$/.test(name), f = AF_OWN[name.replace(/_far$/, '')]; if (!f) { console.warn('no piece ' + name); return new THREE.BoxGeometry(1, 1, 1).toNonIndexed(); } return f(far).done();
}
if (AFGHAN) {
  NOR.mat = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }));
  const own = lots.filter((l) => l.L && !l.gone), down = (x, z) => { const e = 2.5; return Math.atan2(height(x - e, z) - height(x + e, z), height(x, z - e) - height(x, z + e)); };      // the way the slope falls
  const byRoad = [...own].sort((a, b) => a.td - b.td); let mosque = null;
  for (const l of own) { const r = lotRand(l)(30), A = l.L * l.B; l.no = r < 0.08 ? 'tower_house_af' : A > 130 ? 'house_af_c' : r < 0.55 ? 'house_af_a' : 'house_af_b'; }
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
  for (const S of cells.values()) { const M = S.mesh(NOR.mat); if (M) { M.name = 'crags'; M.castShadow = true; } }
}
