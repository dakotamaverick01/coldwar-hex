/* ============================================================
   HOF'S SQUARES AND YARDS (Neon's pieces, neon/streets.js: metres, facing +z). City maps only (CITY).
   The bare paving between the houses gets parking lots, market stalls, small parks, yards, a filling station, allotments, buses and trucks.
   Placed once from the ground alone. Nothing solid stands where a platoon stops (MAPJ.yards): there only the painted ground of a parking lot or a lawn is drawn.
   One mesh per 60 units, with Neon's simple shapes when the camera is far away. Trees are the game's own broad trees.
   ============================================================ */
const SQUARES = [];      // { name, x, z, yaw, s }: for the checks
if (CITY && !params.has('nosq')) {
  const mat = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }), { detail: 'wall' }), GEO = new Map(), yards = MAPJ.yards || [], trees = [], CELL = 60, cells = new Map();
  const geo = (name, v, flat) => { const k = name + v + (flat ? 'f' : ''); let g = GEO.get(k); if (g) return g; g = NEON_STREETS.buildStreetGeo(THREE, name, v); if (g.index) g = g.toNonIndexed(); const A = g.attributes, P = A.position.array, N = A.normal.array, C = A.color.array, o = { position: [], normal: [], color: [] };
    for (let i = 0; i < P.length; i += 9) { if (flat && Math.max(P[i + 1], P[i + 4], P[i + 7]) > 0.3) continue; for (let j = i; j < i + 9; j += 3) { const m = C[j] * 0.3 + C[j + 1] * 0.55 + C[j + 2] * 0.15; for (let q = 0; q < 3; q++) { o.position.push(P[j + q]); o.normal.push(N[j + q]); o.color.push((m + (C[j + q] - m) * 0.85) * 0.95); } } }
    GEO.set(k, o); return o; };
  const lay = (S, o, x, z, yaw, s) => { const c = Math.cos(yaw), n = Math.sin(yaw), k = s / MPU, P = o.position, N = o.normal;      // every corner stands on the ground as it is drawn
    for (let i = 0; i < P.length; i += 3) { const px = x + (P[i] * c + P[i + 2] * n) * k, pz = z + (-P[i] * n + P[i + 2] * c) * k; S.p.push(px, drawnY(px, pz) + 0.022 + P[i + 1] * k, pz); S.n.push(N[i] * c + N[i + 2] * n, N[i + 1], -N[i] * n + N[i + 2] * c); S.c.push(o.color[i], o.color[i + 1], o.color[i + 2]); } };
  const put = (name, x, z, yaw, s, v = 0, flat = false) => { const ck = Math.floor(x / CELL) + ',' + Math.floor(z / CELL); let c = cells.get(ck); if (!c) cells.set(ck, (c = { near: { p: [], n: [], c: [] }, far: { p: [], n: [], c: [] } })); lay(c.near, geo(name, v, flat), x, z, yaw, s); lay(c.far, NEON_STREETS.STREET_LIMITS[name + '_far'] && !flat ? geo(name + '_far', v) : geo(name, v, flat), x, z, yaw, s); SQUARES.push({ name, x, z, yaw, s, flat }); };
  const world = (x, z, yaw, s, a, b) => [x + (a * Math.cos(yaw) + b * Math.sin(yaw)) * s / MPU, z + (-a * Math.sin(yaw) + b * Math.cos(yaw)) * s / MPU];
  const TC = new Map(), tk = (x, z) => Math.floor(x / 4) * 1000 + Math.floor(z / 4); for (const r of lodRefs.spruce.concat(lodRefs.broad)) { const k = tk(r.x, r.z); if (!TC.has(k)) TC.set(k, []); TC.get(k).push(r); }
  const treeNear = (x, z, d) => { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const r of TC.get(tk(x + i * 4, z + j * 4)) || []) if (Math.hypot(r.x - x, r.z - z) < d) return true; return false; };
  const dry = (x, z) => riverDist(x, z) > 1.5 && streamDist(x, z) > 0.5 && railDist(x, z) > 0.9 && !(PONDS.length && pondAt(x, z, 0.5)) && !nearBridge(x, z, 2);
  /* room for w by d metres: no house, road, track, tree or street piece in it, and far enough from where a platoon stops */
  const room = (x, z, yaw, s, w, d, keep) => {
    const R = Math.hypot(w, d) / 2 * s / MPU; for (const y of yards) { const ex = y[2] - x, ez = y[3] - z; if (Math.hypot(ex, ez) < R + keep) { const c = Math.cos(yaw), n = Math.sin(yaw), a = Math.abs(ex * c - ez * n) - w / 2 * s / MPU, b = Math.abs(ex * n + ez * c) - d / 2 * s / MPU; if (Math.hypot(Math.max(a, 0), Math.max(b, 0)) < keep) return false; } }
    for (const q of STREET_SOLIDS) if (Math.hypot(q.x - x, q.z - z) < R + q.r + 0.05) return false; for (const q of SQUARES) { const [qw, qd] = NEON_STREETS.STREET_SIZE[q.name]; if (Math.hypot(q.x - x, q.z - z) < (Math.max(w, d) * s + Math.max(qw, qd) * q.s) / 2 / MPU + 0.15) return false; }
    const n = Math.max(2, Math.ceil(w * s / 4)), m = Math.max(2, Math.ceil(d * s / 4)); let lo = 1e9, hi = -1e9;
    for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const [px, pz] = world(x, z, yaw, s, (i / n - 0.5) * w, (j / m - 0.5) * d); if (houseGap(px, pz, null) < 0.07 || roadDistAt(px, pz) < 0.5 || !dry(px, pz) || treeNear(px, pz, 0.2)) return false; const h = height(px, pz); lo = Math.min(lo, h); hi = Math.max(hi, h); }
    return (hi - lo) / (2 * R) < 0.16; };
  const nearYaw = (x, z) => { let b = 0, bd = 9; for (const l of lotsAt(x, z)) { const d = Math.hypot(l.x - x, l.z - z); if (d < bd) { bd = d; b = l.yaw; } } return b; };
  const solid = (name, x, z, yaw, s, r = 1) => { for (const [a, b, q] of NEON_STREETS.STREET_SOLID[name] || []) { const [px, pz] = world(x, z, yaw, s, a, b); STREET_SOLIDS.push({ x: px, z: pz, r: q * s / MPU * r }); } };
  const tree = (x, z) => { if (!treeNear(x, z, 0.5) && houseGap(x, z, null) > 0.12 && roadDistAt(x, z) > 0.5) trees.push([x, height(x, z), z]); };
  const TREES = { park_square_24: [[-7.2, -7.2], [7.2, -7.2], [-7.2, 7.2], [7.2, 7.2]], parking_24: [[-10.2, -5.6], [10.2, 5.6]], fountain_square_14: [[-5.6, -5.6], [5.6, 5.6], [-5.6, 5.6]] };
  /* the big pieces: how many, how large, and how well a place suits them */
  const mid = TOWN_OF[0] || { x: 0, z: 0 }, LIST = [['parking_24', 26, 1.2], ['park_square_24', 16, 1.15], ['market_16', 4, 1.25], ['fountain_square_14', 3, 1.2], ['yard_works_24', 6, 1.15], ['yard_back_20', 10, 1.1], ['coal_yard_20', 3, 1.15], ['fuel_station_18', 4, 1.2], ['playground_12', 7, 1.25], ['allotment_20', 8, 1.15]], left = new Map(LIST.map((q) => [q[0], q[1]]));
  const spots = []; for (let z = -BOARD.hz + 4; z < BOARD.hz - 4; z += 0.9) for (let x = -BOARD.hx + 4; x < BOARD.hx - 4; x += 0.9) if (cityAt(x, z) > 0.55 && houseGap(x, z, null) > 0.5 && roadDistAt(x, z) > 0.9) spots.push([x, z, hash2(Math.round(x * 7), Math.round(z * 11))]);
  spots.sort((a, b) => a[2] - b[2]);
  const keepOf = (n) => (n === 'yard_back_20' || n === 'coal_yard_20' || n === 'fountain_square_14' || n === 'yard_works_24' ? 2.4 : 1.9);
  for (const [x, z, h] of spots) {
    const d = Math.hypot(x - mid.x, z - mid.z), yaw = nearYaw(x, z); let n = 0; for (const q of SQUARES) if (Math.hypot(q.x - x, q.z - z) < 7) n++; if (n > 1) continue;
    const want = LIST.filter(([name]) => left.get(name) > 0 && (name === 'market_16' || name === 'fountain_square_14' ? d < 45 : name === 'allotment_20' || name === 'coal_yard_20' || name === 'yard_works_24' ? d > 28 : true) && (name !== 'fuel_station_18' || roadDistAt(x, z) < 1.8)); if (!want.length) continue;
    const i0 = Math.floor(hash2(Math.round(z * 5), Math.round(x * 3)) * want.length);
    for (let k = 0; k < want.length; k++) { const [name, , s] = want[(i0 + k) % want.length], [w, dd] = NEON_STREETS.STREET_SIZE[name], t = [0, 1].map((q) => yaw + q * Math.PI / 2).find((y) => room(x, z, y, s, w, dd, keepOf(name))); if (t === undefined) continue;
      left.set(name, left.get(name) - 1); put(name, x, z, t, s, Math.floor(h * 97) % 3); if (!TREES[name]) solid(name, x, z, t, s, 0.9); else if (name === 'fountain_square_14') STREET_SOLIDS.push({ x, z, r: 2.1 * s / MPU }); for (const [a, b] of TREES[name] || []) tree(...world(x, z, t, s, a, b)); break; }
  }
  /* where platoons stop: only the painted ground of a parking lot, or a lawn with its paths */
  for (const [r, c, x, z] of yards) { const h = hash2(r * 13 + 5, c * 7 + 3); if (h > 0.55 || cityAt(x, z) < 0.55 || Math.abs(x) > BOARD.hx || Math.abs(z) > BOARD.hz) continue; const name = h < 0.33 ? 'parking_24' : 'park_square_24', [w, d] = NEON_STREETS.STREET_SIZE[name], yaw = nearYaw(x, z); for (const s of [1.5, 1.15]) { const t = [0, 1].map((q) => yaw + q * Math.PI / 2).find((y) => room(x, z, y, s, w, d, -9)); if (t !== undefined) { put(name, x, z, t, s, 0, true); break; } } }
  /* vehicles and small things at the side of the street */
  const SMALL = [['bus_city', 7, 1.2], ['truck_coal', 6, 1.2], ['van_delivery', 14, 1.25], ['taxi_row', 3, 1.2], ['kiosk_news', 6, 1.3], ['skip_rubble', 5, 1.3], ['bike_rack', 8, 1.3], ['planter_concrete', 12, 1.4]], small = new Map(SMALL.map((q) => [q[0], q[1]]));
  for (const [x, z, h] of spots) { const rd = roadDistAt(x, z); if (rd > 1.25) continue; const open = SMALL.filter((q) => small.get(q[0]) > 0); if (!open.length) break; const [name, , s] = open[Math.floor(hash2(Math.round(x * 3), Math.round(z * 9)) * open.length)], [w, d] = NEON_STREETS.STREET_SIZE[name]; if (SQUARES.some((q) => Math.hypot(q.x - x, q.z - z) < 3)) continue;
    let b = 0, bd = 9; for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283, q = roadDistAt(x + Math.cos(a) * 0.4, z + Math.sin(a) * 0.4); if (q < bd) { bd = q; b = a; } } const yaw = Math.PI / 2 - b + (w < d ? Math.PI / 2 : 0); if (!room(x, z, yaw, s, w, d, 1.7)) continue; small.set(name, small.get(name) - 1); put(name, x, z, yaw, s, Math.floor(h * 89) % 3); solid(name, x, z, yaw, s, 0.7); }
  const mesh = (S) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(S.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(S.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(S.c, 3)); const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; m.name = 'squares'; return m; };
  for (const [k, c] of cells) { const [i, j] = k.split(',').map(Number), L = new THREE.LOD(), cx = (i + 0.5) * CELL, cz = (j + 0.5) * CELL, cy = height(cx, cz); for (const [q, d] of [[c.near, 0], [c.far, 95]]) { const m = mesh(q); m.position.set(-cx, -cy, -cz); L.addLevel(m, d, 0.05); } L.position.set(cx, cy, cz); scene.add(L); }
  if (trees.length) chunked(broadFar, trees, [lin(0xb5651d), lin(0xc98a2b), lin(0xd4a73c), lin(0x6f7a2c)], [0.85, 1.15], 'broad').forEach((m) => scene.add(m));
}
