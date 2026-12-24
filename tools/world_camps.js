/* ============================================================
   FIELD CAMPS AND CIVILIANS (Neon's pieces, neon/field.js: metres, facing +z)
   One command post and supply point behind each side's lines, and cars that fled south and stand on the verge.
   Placed once per map from the ground alone, so a camp gives nothing away about where platoons are.
   Solid pieces go in STREET_SOLIDS, so vehicles drive around them. Everything of one group is one mesh.
   ============================================================ */
const CAMPS = [];      // { side, x, z }: for the pictures and the checks
{
  const FK = new Map(), field = (name) => { let g = FK.get(name); if (!g) { g = NEON_FIELD.buildFieldGeo(THREE, name); if (g.index) g = g.toNonIndexed(); const c = g.attributes.color.array; for (let i = 0; i < c.length; i += 3) { const m = c[i] * 0.3 + c[i + 1] * 0.55 + c[i + 2] * 0.15; for (let k = 0; k < 3; k++) c[i + k] = (m + (c[i + k] - m) * 0.75) * 0.92; } FK.set(name, g); } return g; };
  const mat = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }));
  const tcell = new Map(), tk = (x, z) => Math.floor(x / 4) * 1000 + Math.floor(z / 4); for (const r of [...lodRefs.spruce, ...lodRefs.broad]) { const k = tk(r.x, r.z); if (!tcell.has(k)) tcell.set(k, []); tcell.get(k).push(r); }
  const treeNear = (x, z, d) => { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const r of tcell.get(tk(x + i * 4, z + j * 4)) || []) if (Math.hypot(r.x - x, r.z - z) < d) return true; return false; };
  const roadIn = (x, z, r) => { if (roadDistAt(x, z) < 0.75) return true; for (let q = 0.8; q <= r; q += 0.8) for (let i = 0; i < 8; i++) if (roadDistAt(x + Math.cos(i * 0.785) * q, z + Math.sin(i * 0.785) * q) < 0.75) return true; return false; };      // roadDistAt only knows the first unit beside a road
  const free = (x, z, r) => !treeNear(x, z, r + 0.25) && !nearLot(x, z, r) && !roadIn(x, z, r) && riverDist(x, z) > 2.4 + r && !(PONDS.length && pondAt(x, z, r + 0.5)) && !(MAPJ.rail.length && railDist(x, z) < r + 0.5) && !nearBridge(x, z, 3) && !(MAPJ.yards || []).some((q) => Math.hypot(q[2] - x, q[3] - z) < 1.7 + r) && !STREET_SOLIDS.some((q) => Math.hypot(q.x - x, q.z - z) < q.r + r + 0.15);
  /* one camp: name, metres to the right, metres forward, turn, room it needs in metres (0 = can be driven over) */
  const US = [['command_tent', 0, 0, 0, 5], ['gp_tent', -17, 1, 0.1, 5], ['aid_station', 18, 2, -0.1, 5], ['ambulance_us', 27, 5, 0.5, 4], ['antenna_mast', -7, -11, 0, 1.5], ['fuel_point', 16, -20, 0.2, 5], ['ammo_point', -18, -20, -0.15, 5], ['water_trailer', -1, -21, 1.2, 2.5]];
  const SU = [['staff_tent', 0, 0, 0, 5], ['staff_tent', -17, 1, 0.1, 5], ['radio_van', 16, 2, -0.25, 4], ['antenna_mast_su', 7, -11, 0, 1.5], ['field_kitchen', -15, -18, 0.6, 3.5], ['fuel_truck_su', 17, -19, 1.35, 4], ['ammo_stack_su', 0, -21, 0.1, 3], ['latrine', -29, -14, 0.8, 1.5]];
  /* engineer parks: vehicles drawn as large as the platoons' own (about 3.6 times life size), a folded bridge rides on its carrier */
  const USE = [['cev', 9, 0, 0.12, 4.2], ['avlb', 0, 0, 0, 4.6], ['avlb_folded', 0, 0, 0, 0], ['pontoon_truck_us', -10, -1, -0.08, 4.4], ['pontoon_truck_us', -10, -13, -0.02, 4.4], ['line_charge', 8, -11, 0.5, 2.2]];
  const SUE = [['imr', 9, 0, 0.12, 4.2], ['mtu20', 0, 0, 0, 5], ['mtu20_folded', 0, 0, 0, 0], ['minelayer_su', 9, -13, 0.05, 4.4], ['pontoon_truck_su', -10, -1, -0.08, 4.4], ['pontoon_truck_su', -10, -13, 0.04, 4.4]];
  const camp = (list, side, SC, want, kind = '') => {      // side +1 = your rear (south edge), -1 = theirs (north edge); want: how far out, 1 = the edge
    const K = SC / MPU;
    let best = null; const face = side > 0 ? Math.PI : 0, cs = Math.cos(face), sn = Math.sin(face);
    for (let z = BOARD.hz - 8; z > BOARD.hz * 0.52; z -= 2.5) for (let x = -BOARD.hx + 12; x < BOARD.hx - 12; x += 2.5) {
      const Z = z * side; if (slopeAt(x, Z) > 0.22) continue;
      const cost = Math.abs(x) * 0.05 + Math.abs(z - BOARD.hz * want) * 0.05 + (roadIn(x, Z, 7) ? 0 : 2); if (best && cost >= best.cost) continue;
      const put = list.map(([name, a, b, turn, room]) => ({ name, x: x + (a * cs + b * sn) * K, z: Z + (-a * sn + b * cs) * K, yaw: face + turn, r: room * K }));
      if (put.every((p) => !p.r || free(p.x, p.z, p.r)) && !CAMPS.some((q) => Math.hypot(q.x - x, q.z - Z) < 9)) best = { cost, x, z: Z, put };
    }
    if (!best) return; const S = pieceSink();
    for (const p of best.put) { S.put(field(p.name), p.x, height(p.x, p.z), p.z, p.yaw, SC); if (p.r) STREET_SOLIDS.push({ x: p.x, z: p.z, r: p.r * 0.85 }); }
    S.mesh(mat); CAMPS.push({ side: (side > 0 ? 'US' : 'SU') + kind, x: best.x, z: best.z });
  };
  camp(US, 1, 2.4, 0.78); camp(SU, -1, 2.4, 0.78); camp(USE, 1, 3.6, 0.95, 'eng'); camp(SUE, -1, 3.6, 0.95, 'eng');
  /* civilians: short columns pulled over on the right-hand verge of a main road, all pointing south, away from the border */
  const S = pieceSink(), COL = NORWAY ? [['loaded_car', 'loaded_van', 'loaded_car', 'cart'], ['loaded_van', 'loaded_car', 'suitcases']] : [['police_van', 'loaded_car', 'coach', 'loaded_car', 'loaded_van', 'cart', 'loaded_car'], ['fire_engine', 'loaded_van', 'loaded_car', 'tractor_trailer', 'loaded_car', 'suitcases']], used = []; const LEN = { coach: 1.35, fire_engine: 1.15, tractor_trailer: 1.3, cart: 0.5, suitcases: 0.35 };
  for (const names of COL) {
    let best = null;
    for (const l0 of MAPJ.main) {      // walk back along the road from every few points, longest vehicle room first come first served
      const l = l0[l0.length - 1][1] < l0[0][1] ? [...l0].reverse() : l0, cum = [0]; for (let i = 1; i < l.length; i++) cum.push(cum[i - 1] + Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1])); const tot = cum[cum.length - 1];
      const at = (s) => { let i = 1; while (i < l.length - 1 && cum[i] < s) i++; const L = cum[i] - cum[i - 1] || 1e-6, t = (s - cum[i - 1]) / L; return [mix(l[i - 1][0], l[i][0], t), mix(l[i - 1][1], l[i][1], t), (l[i][0] - l[i - 1][0]) / L, (l[i][1] - l[i - 1][1]) / L]; };
      for (let head = 7.5; head < tot; head += 2.5) { const [hx, hz, , dz] = at(head); if (dz < 0.35 || Math.abs(hx) > BOARD.hx - 8 || Math.abs(hz) > BOARD.hz - 10 || used.some((q) => Math.hypot(q[0] - hx, q[1] - hz) < 30)) continue;
        const got = []; let s = head; for (const n of names) { const need = LEN[n] || 0.8; s -= need / 2; if (s < 0.3) break; const [px, pz, ux, uz] = at(s), x = px - uz * 0.78, z = pz + ux * 0.78; if (uz > 0.1 && !treeNear(x, z, 0.35) && !nearLot(x, z, 0.1) && roadDistAt(x, z) > 0.6 && riverDist(x, z) > 2 && !nearBridge(x, z, 2)) got.push([n, x, z, Math.atan2(ux, uz)]); s -= need / 2 + 0.12; }
        const cost = -got.length * 6 + Math.abs(hz) * 0.06 + Math.abs(hx) * 0.04; if (got.length > 2 && (!best || cost < best.cost)) best = { cost, got, x: hx, z: hz }; } }
    if (!best) continue; used.push([best.x, best.z]);
    best.got.forEach(([n, x, z, yaw], i) => { S.put(field(n), x, height(x, z), z, yaw + (hash2(i, Math.round(x)) - 0.5) * 0.12, 1.35); if (n !== 'suitcases') STREET_SOLIDS.push({ x, z, r: 0.24 }); }); CAMPS.push({ side: 'civ', x: best.x, z: best.z, n: best.got.length });
  }
  S.mesh(mat);
  /* mines, wire and roadblocks: scenery until the engineer rules exist. They stand beside the roads and in open ground, vehicles drive around
     them, no road is closed. Yours in the south face north, theirs in the north face south. [name, metres across, metres toward the enemy, turn, room] */
  const OB = 2.4, OK = OB / MPU, obstacles = [], far = (x, z, d) => obstacles.every((q) => Math.hypot(q[0] - x, q[1] - z) > d) && CAMPS.every((q) => Math.hypot(q.x - x, q.z - z) > 11);
  const wallNear = (x, z) => MAPJ.border.length > 0 && nBord.dist(x, z) < 3.2;
  const lay = (best, tag) => { if (!best) return; const M = pieceSink();
    for (const p of best.put) { M.put(field(p.name), p.x, height(p.x, p.z), p.z, p.yaw, OB); if (p.r) STREET_SOLIDS.push({ x: p.x, z: p.z, r: p.r }); }
    M.mesh(mat); obstacles.push([best.x, best.z]); CAMPS.push({ side: tag, x: best.x, z: best.z }); };
  const MINES = [['mine_patch', -6, 0, 0, 4.6], ['mine_patch', 6, 1, 1.6, 4.6], ['mine_sign', -6, -7, 0, 0.8], ['mine_sign', 6, -7, 0, 0.8], ['wire_coil', -6, 8.5, 0.05, 1.6], ['wire_coil', 6, 8.8, -0.05, 1.6]];
  const POST = [['foxhole_cover', 0, 0, 0, 1.6], ['sandbag_arc', -7, 1, 0.25, 1.8], ['sandbag_arc', 7, 1, -0.25, 1.8], ['foxhole_cover', -9, -8, 0.15, 1.6], ['foxhole_cover', 8, -9, -0.1, 1.6], ['wire_coil', -6.5, 9, 0.08, 1.6], ['wire_coil', 6.5, 9, -0.08, 1.6]];
  const field2 = (list, side, wx, wz, gap, tag) => {      // in open ground, as near as it goes to wx, wz (shares of the half board)
    const face = side > 0 ? Math.PI : 0, cs = Math.cos(face), sn = Math.sin(face); let best = null;
    for (let z = -BOARD.hz + 10; z < BOARD.hz - 10; z += 2.5) for (let x = -BOARD.hx + 10; x < BOARD.hx - 10; x += 2.5) {
      const cost = Math.abs(x - wx * BOARD.hx) * 0.6 + Math.abs(z - wz * BOARD.hz); if (cost > 34 || best && cost >= best.cost || slopeAt(x, z) > 0.2 || !far(x, z, gap)) continue;
      const put = list.map(([name, a, b, turn, room]) => ({ name, x: x + (a * cs + b * sn) * OK, z: z + (-a * sn + b * cs) * OK, yaw: face + turn, r: room * OK }));
      if (put.every((p) => free(p.x, p.z, p.r) && !wallNear(p.x, p.z))) best = { cost, x, z, put };
    }
    lay(best, tag); };
  /* a roadblock with the lane left open: metres to the right of the road's middle, metres along it */
  const GATE = { steel: [['beam_barrier', -6.4, 0, 0, 2.6], ['beam_barrier', 6.4, 0, 0, 2.6], ['dragon_steel', -5.2, 4, 0.4, 0.9], ['dragon_steel', 5.4, 4.4, 1.3, 0.9], ['sandbag_arc', 6.6, -5, 0, 1.8], ['lane_marker', -4.4, -4, 0, 0.3], ['lane_marker', 4.4, -4, 0, 0.3]],
    trees: [['abatis', -9.2, 0, 0, 4.6], ['abatis', 9.4, 3, 0.2, 4.6], ['sandbag_arc', 6.4, -6, 0, 1.8], ['log_crib', -6.2, -6, 0, 2.2]] };
  const gate = (side, wz) => {
    let best = null;
    for (const l of MAPJ.main) for (let i = 1; i < l.length; i++) {
      let ux = l[i][0] - l[i - 1][0], uz = l[i][1] - l[i - 1][1]; const L = Math.hypot(ux, uz) || 1, x = (l[i][0] + l[i - 1][0]) / 2, z = (l[i][1] + l[i - 1][1]) / 2; ux /= L; uz /= L; if (uz * side > 0) { ux = -ux; uz = -uz; }      // forward = toward the enemy
      if (Math.abs(uz) < 0.4 || Math.abs(x) > BOARD.hx - 8 || Math.abs(z) > BOARD.hz - 10 || !far(x, z, 12) || slopeAt(x, z) > 0.2 || wallNear(x, z) || nearBridge(x, z, 5)) continue;
      const kind = treeNear(x, z, 3.2) ? 'trees' : 'steel', cost = Math.abs(z - wz * BOARD.hz) + Math.abs(x) * 0.25; if (cost > 45 || best && cost >= best.cost) continue;
      const yaw = Math.atan2(ux, uz), put = GATE[kind].map(([name, a, b, turn, room]) => ({ name, x: x + (a * uz + b * ux) * OK, z: z + (-a * ux + b * uz) * OK, yaw: yaw + turn, r: room * OK }));
      if (put.every((p) => !treeNear(p.x, p.z, p.r * 0.7) && !nearLot(p.x, p.z, p.r) && roadDistAt(p.x, p.z) > p.r + 0.3 && riverDist(p.x, p.z) > 1.4 + p.r && !(MAPJ.rail.length && railDist(p.x, p.z) < p.r + 0.5) && !STREET_SOLIDS.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < q.r + p.r))) best = { cost, x, z, put };
    }
    lay(best, 'gate'); };
  gate(1, 0.34); gate(-1, -0.34); gate(1, 0.02);
  field2(MINES, 1, -0.45, 0.12, 14, 'mines'); field2(MINES, 1, 0.4, 0.16, 14, 'mines'); field2(MINES, -1, 0.05, -0.3, 14, 'mines');
  field2(POST, 1, 0.15, 0.4, 13, 'post'); field2(POST, -1, -0.2, -0.45, 13, 'post');
}
