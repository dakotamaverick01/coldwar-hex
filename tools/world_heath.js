
/* ============================================================
   THE HEATH (31 Dec): what stands on a map with "heath": 1 (data/maps/heath.json, made by tools/mapmaker/make_map.py heath).
   Farmhouses, sheepfolds and junipers: neon/elbe.js, metres, facing +z. Houses use the cells of world_norway.js (near and far mesh, damage, mending).
   The ground itself (heather, moor grass, sand, tank tracks) is painted in tools/visual/heath.py; heathAt(x, z) says where the heath is.
   ============================================================ */
if (HEATH) {
  NOR.mat = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }));
  const own = lots.filter((l) => l.L && !l.gone);
  own.push({ x: 3, z: 52, L: 20, B: 9, kind: 'fold', td: 0, yaw: 0.5 }, { x: -62, z: 106, L: 20, B: 9, kind: 'fold', td: 0, yaw: 1.2 });      // two lonely sheepfolds on the open heath: ours, there are many like them
  for (const l of own) {
    const A = l.L * l.B, r = lotRand(l)(30); l.no = l.kind === 'fold' || A < 130 ? 'sheepfold' : l.kind === 'barn' || r < 0.6 ? 'farmhouse_heath' : 'farmhouse_brick'; if (l.fy === undefined) l.fy = l.yaw;
    const b = norPiece(l.no).boundingBox, w = b.max.x - b.min.x, d = b.max.z - b.min.z, s = Math.max(0.85, Math.min(1.3, Math.sqrt(A / (w * d)))) * 1.1, P0 = bFrame(l.x, l.z, 0, l.fy), y = groundBase(P0, w * s / 2, d * s / 2, 0.1);
    const e = { x: l.x, z: l.z, y, yaw: l.fy, no: l.no, s, mesh: true, o: { kind: l.no, L: w * s, B: d * s, east: false } }; TOWN_LOTS.push(e);
    const ck = Math.floor(l.x / NOR.S) * 100 + Math.floor(l.z / NOR.S); let c = NOR.cells.get(ck); if (!c) NOR.cells.set(ck, c = { x: (Math.floor(l.x / NOR.S) + 0.5) * NOR.S, z: (Math.floor(l.z / NOR.S) + 0.5) * NOR.S, list: [], near: null, far: null }); c.list.push(e); e.cell = c;
    { const q = bFrame(l.x, l.z, y, l.fy)(0, b.max.y * s, 0); l.top = q.y === undefined ? q[1] : q.y; }
    if (l.no !== 'sheepfold' && lotRand(l)(8) < 0.4) houses.push({ chimTop: bFrame(l.x, l.z, y, l.fy)(1, b.max.y * s * 0.95, 0) });
  }
  for (const c of NOR.cells.values()) c.far = norCell(c, true);
  /* junipers stand in loose groups; none on tracks or on the middle of a hex, where platoons drive */
  norPiece('juniper').scale(1.75, 1, 1.75);      // Neon's juniper is a thin spindle; from above it has to read as a bush
  const cells = new Map(); for (let i = 0; i < 5200; i++) {
    const x = (hash2(i, 311) - 0.5) * 396, z = (hash2(i, 733) - 0.5) * 436, g = vnoise(x * 0.05 + 40, z * 0.05 - 12); if (g < 0.60 || hash2(i, 91) > (g - 0.56) * 4.4) continue;
    if (heathAt(x, z) < 0.6 || forestAmount(x, z) > 0.25 || roadDistAt(x, z) < 0.8 || nearLot(x, z, 1) || streamDist(x, z) < 0.8) continue;
    const ck = Math.floor(x / 80) + ',' + Math.floor(z / 80); if (!cells.has(ck)) cells.set(ck, pieceSink()); cells.get(ck).put(norPiece('juniper'), x, height(x, z) - 0.02, z, hash2(i, 7) * 6.28, 1.35 + hash2(i, 17) * 1.5); }
  for (const S of cells.values()) { const M = S.mesh(NOR.mat); if (M) { M.name = 'junipers'; M.castShadow = true; } }
  { const S = pieceSink(); for (const [x, z, yaw] of [[22, -47, 0.7], [70, 148, 2.2], [150, -14, 1.2]]) S.put(norPiece('beehive_shelter'), x, height(x, z) - 0.02, z, yaw, 1.4); const M = S.mesh(NOR.mat); if (M) M.name = 'beehives'; }
}
