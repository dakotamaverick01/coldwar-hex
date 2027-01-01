/* ============================================================
   ARCTIC NORWAY (23 Dec): what stands on a map with nation "NO" (data/maps/skibotn.json, made by tools/mapmaker/make_fjord_map.py).
   Pieces: neon/norway.js, metres, facing +z. Real lots from the map file, with Norwegian timber houses instead of Franconian ones.
   Every 32-unit cell has a far mesh (30 triangles a house) and a near one, built when the camera first comes close.
   The houses are entered in TOWN_LOTS, so shell damage, saving and mending work as in the other towns (ruinHouse asks norHurt).
   Also here: boats and drying racks by the fjord, snow poles along the main roads, ice on the lakes.
   ============================================================ */
const NG = new Map(), norPiece = (name) => { let g = NG.get(name); if (!g) { g = HEATH ? NEON_ELBE.buildElbeGeo(THREE, name) : AFGHAN ? afPiece(name) : NEON_AIRFIELD.AIRFIELD_LIMITS[name] ? NEON_AIRFIELD.buildAirfieldGeo(THREE, name) : NEON_NORWAY.buildNorwayGeo(THREE, name); if (g.index) g = g.toNonIndexed(); g.computeBoundingBox(); const c = g.attributes.color.array; for (let i = 0; i < c.length; i++) c[i] *= 0.92; NG.set(name, g); } return g; };
const NOR = { S: 32, cells: new Map(), mat: null, at: new THREE.Vector3(1e9, 0, 0), want: [] };
const NOR_FAR = { house_no_a: 1, house_no_b: 1, house_no_c: 1, farm_barn_no: 1, church_no: 1, barracks_no: 1, garage_army: 1, house_af_a: 1, house_af_b: 1, house_af_c: 1, tower_house_af: 1, mosque_village: 1, teahouse_road: 1, farmhouse_heath: 1, farmhouse_brick: 1, windmill: 1, church_brick: 1 };
const AIR_LOT = { hangar_large: 1, terminal_small: 1, fire_station_field: 1, barracks_no: 1, garage_army: 1 };
/* what stands on the two airfields (pieces in neon/airfield.js): [piece, x, z, turn, size]. Aircraft and trucks are drawn larger than the buildings, as the tanks are. They move to the nearest corner between hexes, so no platoon ever stands in them */
const AIRBASE = {
  evenes: [['an12_parked', 23, -9, 1.7, 1.45], ['an12_parked', 26, 9, 1.4, 1.45], ['an12_parked_wreck', 8, -34, 2.6, 1.45], ['fuel_truck', 33, 6, 0.4, 2.1], ['radar_mobile', 14, -52, 0.8, 2.0], ['ops_bunker', 37, 28, 2.4, 1.1], ['fuel_truck', 54, 86, 1.2, 2.1], ['ammo_bunker', 73, 100, 2.2, 1.2], ['ammo_bunker', 64, 104, 2.6, 1.2], ['gate_guard', 64, 22, 1.6, 1.5], ['runway_crater', 11, 24, 0, 1.4], ['runway_crater', 12, 62, 1, 1.2], ['revetment', 52, 92, 0.5, 1.4], ['revetment', 45, 72, 2.2, 1.4]],
  bardufoss: [['c130_parked', -66, -36, 2.9, 1.45], ['c130_parked', -12, -33, 0.4, 1.45], ['uh1_parked', -80, 20, 0.6, 2.0], ['uh1_parked', -72, 14, 0.8, 2.0], ['uh1_parked', -66, 26, 0.5, 2.0], ['f16_parked', 18, -24, 0.3, 1.8], ['f16_parked', 26, -22, 0.3, 1.8], ['fuel_truck', -46, -36, 1.4, 2.1], ['fire_truck_field', 2, -28, 0.4, 2.1], ['revetment', 66, 52, 0.4, 1.4], ['revetment', 76, 58, 0.4, 1.4], ['radar_mobile', 38, -22, 0.9, 2.0], ['ops_bunker', -30, -52, 0.4, 1.1], ['ammo_bunker', 92, 46, 3.6, 1.2], ['ammo_bunker', 100, 40, 3.6, 1.2], ['gate_guard', -28, -62, 0.2, 1.5], ['c130_parked_wreck', 46, 24, 1.9, 1.45], ['runway_crater', 32, -4, 0, 1.4], ['runway_crater', -36, -10, 1, 1.4]],
};
if (NORWAY) {
  NOR.mat = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 }));
  const own = lots.filter((l) => l.L && !l.gone), base = MAPJ.runway && AIRBASE[MAP_ID] ? RUNWAY[0] : null, field = (l) => (base ? Math.min(...base.map((p) => Math.hypot(p[0] - l.x, p[1] - l.z))) : 999), wet = (x, z) => height(x, z) < 0.04, shore = (l) => { for (const r of [1.5, 3, 4.5]) for (let a = 0; a < 6.28; a += 0.52) if (wet(l.x + Math.cos(a) * r, l.z + Math.sin(a) * r)) return [r, Math.cos(a), Math.sin(a)]; return null; };
  const pier = MAPJ.harbor.flatMap((h) => h[1].flat()), toPier = (l) => Math.min(999, ...pier.map((p) => Math.hypot(p[0] - l.x, p[1] - l.z))), used = new Set();
  const pickOne = (kind, ok, score) => { let b = null, bs = 1e9; for (const l of own) { if (used.has(l) || !ok(l, l.L * l.B)) continue; const s = score(l); if (s < bs) { bs = s; b = l; } } if (b) { b.no = kind; used.add(b); } };
  /* the airfield's own buildings: the big halls turn their doors to the runway, the longest one by the apron is the terminal, and large sheds nearby belong to the army */
  if (base) {
    const halls = own.filter((l) => l.kind === 'hangar').sort((a, b) => b.L * b.B - a.L * a.B), term = halls.filter((l) => l.L > 60).sort((a, b) => field(a) - field(b))[0];
    for (const l of halls) { if (l.fy === undefined) l.fy = l.yaw; l.no = l === term ? 'terminal_small' : l === halls.find((h) => h !== term && h.L < 42 && field(h) < 60) ? 'fire_station_field' : 'hangar_large'; used.add(l); const p = base.reduce((a, q) => (Math.hypot(q[0] - l.x, q[1] - l.z) < Math.hypot(a[0] - l.x, a[1] - l.z) ? q : a)); if (Math.sin(l.fy) * (p[0] - l.x) + Math.cos(l.fy) * (p[1] - l.z) < 0) l.fy += Math.PI; }
    for (const l of own) if (!l.no && l.kind !== 'church' && l.L * l.B > 260 && field(l) < (MAP_ID === 'bardufoss' ? 75 : 45)) { l.no = lotRand(l)(12) < 0.6 ? 'barracks_no' : 'garage_army'; used.add(l); }
  }
  for (const l of own) if (l.kind === 'church') { l.no = 'church_no'; used.add(l); }
  pickOne('fish_plant', (l, A) => A > 150 && toPier(l) < 14, (l) => toPier(l) - l.L * l.B * 0.01); pickOne('school_no', (l, A) => A > 220, (l) => l.td - l.L * 0.2); pickOne('shop_no', (l, A) => A > 130 && roadDistAt(l.x, l.z) < 1.6, (l) => l.td); pickOne('shop_no', (l, A) => A > 110 && l.z > 0, (l) => Math.hypot(l.x - 78, l.z - 30));
  for (const l of own) {
    if (l.no) continue; const A = l.L * l.B, r = lotRand(l)(30), sh = shore(l);
    if (sh && !MAPJ.inland && sh[0] < 4 && A < 190 && l.kind !== 'church') { l.no = r < 0.55 ? 'rorbu' : 'boathouse'; l.fy = Math.atan2(sh[1], sh[2]); }      // on the waterline: front toward the fjord
    else l.no = l.kind === 'barn' || A > 260 ? 'farm_barn_no' : A < 52 ? 'cabin' : r < 0.36 ? 'house_no_a' : r < 0.68 ? 'house_no_b' : 'house_no_c';
  }
  for (const l of own) {
    const b = norPiece(l.no).boundingBox, w = b.max.x - b.min.x, d = Math.min(b.max.z - b.min.z, w * 1.4), s = l.no === 'church_no' ? 1.15 : Math.max(0.8, Math.min(1.3, Math.sqrt(l.L * l.B / (w * d)))), P0 = bFrame(l.x, l.z, 0, l.fy), y = groundBase(P0, w * s / 2, d * s / 2, 0.45);
    const e = { x: l.x, z: l.z, y, yaw: l.fy, no: l.no, s, mesh: true, o: { kind: l.no, L: w * s, B: d * s, east: false } }; TOWN_LOTS.push(e);
    const ck = Math.floor(l.x / NOR.S) * 100 + Math.floor(l.z / NOR.S); let c = NOR.cells.get(ck); if (!c) NOR.cells.set(ck, c = { x: (Math.floor(l.x / NOR.S) + 0.5) * NOR.S, z: (Math.floor(l.z / NOR.S) + 0.5) * NOR.S, list: [], near: null, far: null }); c.list.push(e); e.cell = c;
    { const q = bFrame(l.x, l.z, y, l.fy)(0, b.max.y * s, 0); l.top = q.y === undefined ? q[1] : q.y; }      // how high the house reaches: the battle camera looks over it
    if (/house|farm_barn|cabin/.test(l.no) && lotRand(l)(8) < 0.34) houses.push({ chimTop: bFrame(l.x, l.z, y, l.fy)(1, b.max.y * s * 0.95, 0) });
  }
  for (const c of NOR.cells.values()) c.far = norCell(c, true);
  /* by the fjord and on the roads */
  const S = pieceSink(), put = (n, x, z, yaw, s = 1, y) => S.put(norPiece(n), x, y === undefined ? height(x, z) - 0.02 : y, z, yaw, s);
  for (const l of MAPJ.main) { let acc = 0, side = 1; for (let i = 1; i < l.length; i++) { const dx = l[i][0] - l[i - 1][0], dz = l[i][1] - l[i - 1][1], L = Math.hypot(dx, dz) || 1; for (let t = 0; t < L; t += 0.5) { acc += 0.5; if (acc < 4) continue; acc = 0; side = -side; const x = l[i - 1][0] + dx * t / L - dz / L * 0.62 * side, z = l[i - 1][1] + dz * t / L + dx / L * 0.62 * side; if (Math.abs(x) > 198 || Math.abs(z) > 216 || nearLot(x, z, 0.1) || nearBridge(x, z, 0.8) || roadDistAt(x, z) < 0.45) continue; put('road_marker', x, z, hash2(Math.round(x), Math.round(z)) * 0.3, 1.5); } } }      // tall poles that show the road when the snow is deep
  let racks = 0; if (SEA && !MAPJ.inland) for (let z = -150; z < 40 && racks < 22; z += 3.5) for (let x = -150; x < 60; x += 1) { if (!wet(x, z) || wet(x + 1.5, z)) continue; const q = x + 3.2, h = hash2(Math.round(x * 3), Math.round(z * 3)); if (h < 0.55 || nearLot(q, z, 0.7) || roadDistAt(q, z) < 0.9 || slopeAt(q, z) > 0.35 || forestAmount(q, z) > 0.3 || height(q, z) < 0.12) continue; put('fish_rack', q, z, Math.PI / 2 + (h - 0.5) * 0.4, 1.5); racks++; }      // racks where cod hangs to dry
  const quay = pier.reduce((a, p) => (p[0] < a[0] ? p : a), pier[0] || [-120, -170]), sea = (n, dx, dz, yaw, s) => { const x = quay[0] + dx, z = quay[1] + dz; let ok = true; for (let a = 0; a < 6.28; a += 0.8) if (height(x + Math.cos(a) * 1.4 * s, z + Math.sin(a) * 1.4 * s) > -0.05) ok = false; if (ok) put(n, x, z, yaw, s, 0); return ok; };
  if (pier.length) { sea('trawler', -2.6, 4.5, 0.15, 1.25); sea('trawler', -5.5, -4.5, 0.5, 1.25); sea('trawler', -16, 14, 2.4, 1.25); sea('ferry_fjord', -22, -8, 1.9, 1.3); sea('coastal_steamer', -48, 24, 0.6, 1.3); }
  { const n = own.filter((l) => l.no === 'rorbu' || l.no === 'boathouse').length; NOR.info = { lots: own.length, rorbu: n, racks }; }
  const taken = []; if (base) for (const [n, x0, z0, yaw, s] of AIRBASE[MAP_ID]) {      // the nearest corner between three hexes that is free
    const b = norPiece(n).boundingBox, r = Math.max(b.max.x - b.min.x, b.max.z - b.min.z) / 2 / MPU * s; let best = null, bd = 1e9; const r0 = Math.round(z0 / 8.660254);
    for (let j = r0 - 3; j <= r0 + 3; j++) for (let c = -17; c <= 17; c++) for (const [ox, oz] of [[0, 5.7735], [5, 2.8868]]) { const x = c * 10 + (j & 1) * 5 + ox, z = j * 8.660254 + oz, d = Math.hypot(x - x0, z - z0); if (d > 22 || d >= bd || nearLot(x, z, r * 0.6) || roadDistAt(x, z) < Math.min(1.0, r * 0.5) || height(x, z) < 0.05 && !MAPJ.inland || taken.some((q) => Math.hypot(q[0] - x, q[1] - z) < q[2] + r) || (!/crater/.test(n) && base.some((p) => Math.hypot(p[0] - x, p[1] - z) < 1.7 + r * 0.7))) continue; best = [x, z]; bd = d; }
    if (!best) { console.warn('airfield: no room for ' + n); continue; } taken.push([...best, r]); put(n, best[0], best[1], yaw, s, height(best[0], best[1]) + (/crater/.test(n) ? 0.03 : 0.09));
  }
  let blk = 0; for (let i = 0; i < 4000 && blk < 150; i++) { const x = (hash2(i, 11) - 0.5) * 380, z = (hash2(i, 23) - 0.5) * 420, sl = slopeAt(x, z); if (sl < 0.45 || height(x, z) < 0.3 || roadDistAt(x, z) < 0.98 || nearLot(x, z, 1)) continue; put('boulder_group', x, z, i, 1.2 + hash2(i, 5) * 1.4); blk++; }
  const M = S.mesh(NOR.mat); if (M) M.name = 'norway';
}
if (WINTER && PONDS.length) {      // lake ice: a flat grey-blue sheet, snow blown over most of it
  const pos = [], idx = [], nor = []; for (const p of PONDS) { const o = pos.length / 3; for (const { x, y: z } of p.S) { pos.push(x, p.y + 0.03, z); nor.push(0, 1, 0); } for (const f of THREE.ShapeUtils.triangulateShape(p.S, [])) idx.push(o + f[0], o + f[2], o + f[1]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx);
  const m = new THREE.Mesh(g, patch(new THREE.MeshStandardMaterial({ color: 0x5f7780, roughness: 0.35, side: THREE.DoubleSide }), { ice: true })); m.receiveShadow = true; scene.add(m);
}
function norCell(c, far) {      // all houses of one cell in one mesh; every house remembers its corners, so it can be damaged
  const S = pieceSink(); for (const e of c.list) { const n = far && NOR_FAR[e.no] ? e.no + '_far' : e.no; (e.v = e.v || {})[far ? 'far' : 'near'] = S.put(norPiece(n), e.x, e.y, e.z, e.yaw, e.s); }
  const m = S.mesh(NOR.mat); c[far ? 'far' : 'near'] = m; m.userData.keep = m.geometry.attributes.position.array.slice(); m.userData.keepC = m.geometry.attributes.color.array.slice(); if (!far) m.castShadow = false; for (const e of c.list) if (e.hurt) norHurt(e, e.hurt); return m;
}
function norHurt(e, level) {      // 1 = roof and walls broken open, 2 = burnt down to the stumps, 0 = whole again
  for (const k of ['far', 'near']) { const m = e.cell[k]; if (!m) continue; const p = m.geometry.attributes.position, c = m.geometry.attributes.color, [a, b] = e.v[k], P = m.userData.keep, C = m.userData.keepC, top = e.o.L * 0.62 / MPU;
    for (let i = a; i < b; i++) { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], n = hash2(Math.round(x * 9), Math.round(z * 9)), lim = e.y + top * (level > 1 ? 0.10 + 0.45 * n : 0.55 + 0.75 * n), q = level ? (level > 1 ? 0.10 + 0.10 * n : 0.45 + 0.3 * n) : 1; p.setY(i, level ? Math.min(y, lim) : y); c.setXYZ(i, C[i * 3] * q, C[i * 3 + 1] * q, C[i * 3 + 2] * q); }
    p.addUpdateRange(a * 3, (b - a) * 3); c.addUpdateRange(a * 3, (b - a) * 3); p.needsUpdate = c.needsUpdate = true; }
}
function norTick() {      // once per picture: which cells show their near houses; builds at most one a frame
  const p = camera.position; if (NOR.at.distanceToSquared(p) > 4) { NOR.at.copy(p); NOR.want = []; for (const c of NOR.cells.values()) { const d = Math.hypot(c.x - p.x, c.z - p.z, p.y * 0.8), on = d < 62; if (on) NOR.want.push([d, c]); else if (c.near) { c.near.visible = false; c.far.visible = true; } } NOR.want.sort((a, b) => a[0] - b[0]); }
  for (const [, c] of NOR.want) { if (!c.near) { norCell(c, false); c.near.visible = false; return; } if (!c.near.visible) { c.near.visible = true; c.far.visible = false; } }
}
