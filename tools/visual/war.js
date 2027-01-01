/* ============================================================
   WAR (1 Jan 2027): the close-up impacts (hits.js, volume.js) in every fight.
   warAim: where a round really ends up. warLand: what it does there. warKill: how this kind of vehicle dies, from where the round got in.
   warEnd: when the film is over the vehicle becomes an ordinary burnt wreck (charMem), which is saved and joined with the others.
   Water, aircraft, ships and far-away fights keep the effects of pyro.js.
   ============================================================ */
const WARFX = { fires: [], t: 0, owed: null }, warNear = (x, z, d = 46) => Math.hypot(camera.position.x - x, camera.position.z - z) < d;
const warReady = () => PY.on && volReady, warRoom = (n = 5) => VOLS.filter((v) => !v.loop && v.t < v.life * 0.7).length < n;
const warWet = (x, z) => waterAt(x, z) > height(x, z) - 0.05 || SEA && height(x, z) < SEAY + 0.1;
/* how a kind of vehicle dies. auto: shells in a ring under the crew, the turret flies. tank: shells in racks, mostly a fire, the turret is only lifted. vent: M1, its shells burn off through panels in the turret roof.
   car: thin armor, burns out from inside. shells: carries little but ammunition. truck, tanker: as you would expect */
const WAR_CLASS = { t72: 'auto', t64: 'auto', t80: 'auto', m1: 'vent', t55: 'tank', t62: 'tank', m60: 'tank', leo1: 'tank', cent: 'tank', m41: 'tank', nm116: 'tank', challenger: 'tank', chieftain: 'tank', m35: 'truck', ural: 'truck', bedford_mk: 'truck', bv206: 'truck', zu23: 'truck', fuel: 'tanker', bm21: 'shells', gun: 'shells', coach: 'truck', m109: 'shells', m106: 'shells', fv432_mortar: 'shells' };
const warClass = (u) => WAR_CLASS[u.ty.body] || (u.ty.truck || u.ty.civ ? 'truck' : u.ty.cls === 'tank' ? 'tank' : 'car');
const warBox = new WeakMap(), _wb = new THREE.Box3();
function warSize(m) { const g = (m.hull.userData.lod || {}).hull || m.hull.geometry; let s = warBox.get(g); if (!s) { _wb.setFromBufferAttribute(g.attributes.position); s = { L: Math.min(1.3, Math.max(0.6, (_wb.max.x - _wb.min.x) / 2.6)), W: Math.min(1.25, Math.max(0.6, (_wb.max.z - _wb.min.z) / 1.3)), H: Math.min(1.9, Math.max(0.8, _wb.max.y / 0.62)) }; warBox.set(g, s); } return s; }

/* ---- where the round ends up ---- */
function warAim(b, m, sh, pa, pb, kind, res, cine) {
  if (!warReady() || b.air || b.ship || !m.g || !(cine || warNear(pb.x, pb.z, 34)) || warWet(pb.x, pb.z)) return null;
  const arc = kind === 'mortar' || kind === 'howitzer', small = kind === 'autocannon' || kind === 'mg', foot = b.u.ty.foot;
  if (sh.hit && foot) { if (arc) return null; pb.y = standY(pb.x, pb.z) + 0.1; return { way: 'men', small }; }
  if (sh.hit) {
    if (!m.hull.userData.lod) return null; if (arc && !sh.kill) return { way: 'near', m };
    const from = arc ? new THREE.Vector3(pb.x + pyR(-5, 5), pb.y + 22, pb.z + pyR(-5, 5)) : pa.clone(); let way = arc ? 'top' : { front: 'front', side: 'side', flank: 'side', rear: 'rear' }[res.side];
    m.g.updateWorldMatrix(true, true); const S0 = hitPoint(m, from, 0.3, 0), x = warLocalX(m, S0.d), seen = x > 0.72 ? 'rear' : x < -0.72 ? 'front' : 'side'; if (!arc && (!way || Math.abs(x) < 0.45 && way !== 'side' || x > 0.3 && way === 'front' || x < -0.3 && way === 'rear')) way = seen;      // the picture and the words under it must agree
    const s = warSize(m), S = hitPoint(m, from, (arc ? 0.5 : 0.30) * s.H, arc ? 0 : way === 'rear' ? -0.85 * s.L : way === 'front' ? 0.6 * s.L : pyR(-0.35, 0.3) * s.L); pb.copy(S.p); if (sh.kill || !small) dmgMat(m); return { way, m, from, S, small, arc };
  }
  if (arc) return null;
  const dx = pb.x - pa.x, dz = pb.z - pa.z, L = Math.hypot(dx, dz) || 1, ux = dx / L, uz = dz / L, x0 = pb.x, z0 = pb.z, clear = (x, z) => b.mem.every((q) => Math.hypot(b.x + q.ox - x, b.z + q.oz - z) > 1.7) && !warWet(x, z) && (!onDeck(x, z));
  if (!small && Math.random() < 0.5) { const T = pyTreesAt(x0 - ux, z0 - uz, 5).map(([, r]) => r).filter((r) => !r.snap && Math.hypot(r.x - pa.x, r.z - pa.z) > 8 && clear(r.x, r.z)); if (T.length) { const r = T[Math.floor(Math.random() * Math.min(4, T.length))]; pb.set(r.x, height(r.x, r.z) + 0.72, r.z); return { way: 'tree', r, d: new THREE.Vector3(ux, 0, uz) }; } }
  for (let i = 0; i < 9; i++) { const q = Math.random(), a = q < 0.5 ? pyR(-3.6, -2.0) : q < 0.8 ? pyR(-1, 1) : pyR(2.4, 4.5), s = q < 0.5 ? pyR(-1.6, 1.6) : q < 0.8 ? (Math.random() < 0.5 ? -1 : 1) * pyR(2, 3.4) : pyR(-1.5, 1.5), x = x0 + ux * a - uz * s, z = z0 + uz * a + ux * s; if (!clear(x, z)) continue;
    pb.set(x, standY(x, z) + 0.1, z); const l = small ? -1 : warLot(x, z, 0.5); if (l >= 0) { pb.y += 0.5; return { way: 'house', l, d: new THREE.Vector3(ux, 0, uz) }; } return { way: 'ground', small, d: new THREE.Vector3(ux, 0, uz) }; }
  return null;
}
const warLocalX = (m, d) => { const e = m.g.matrixWorld.elements, l = Math.hypot(e[0], e[1], e[2]); return (d.x * e[0] + d.y * e[1] + d.z * e[2]) / l; };
function warLot(x, z, reach) { let b = -1, bd = reach; for (let i = 0; i < TOWN_LOTS.length; i++) { const l = TOWN_LOTS[i], dx = x - l.x, dz = z - l.z; if (dx * dx + dz * dz > 25 || l.hurt > 1) continue; const c = Math.cos(l.yaw), s = Math.sin(l.yaw), d = Math.hypot(Math.max(0, Math.abs(dx * c - dz * s) - l.o.L * MU / 2), Math.max(0, Math.abs(dx * s + dz * c) - l.o.B * MU / 2)); if (d < bd) { bd = d; b = i; } } return b; }

/* ---- what it does there. Gives back true when the vehicle is gone: loseVehicle() then goes on with warKill ---- */
function warLand(W, b, sh, pb, cine, last) {
  U.uGnd.value.set(pb.x, height(pb.x, pb.z), pb.z); NFX.setScale(1); const boom = (r, k) => SND.boom(r, pb.x, pb.z, k);
  if (W.way === 'tree') { boom('miss'); if (!W.r.down) hitTree(W.r, W.d); else hitGround(pb, W.d, { stays: 1 }); return; }
  if (W.way === 'ground') { boom('miss'); hitGround(pb, W.d, { small: W.small }); return; }
  if (W.way === 'men') { boom(W.small ? 'hit' : 'miss'); const d = new THREE.Vector3(pb.x - camera.position.x, 0, pb.z - camera.position.z); hitGround(pb, d, { stays: 1, small: W.small, k: 0.75 }); if (!W.small) { pyLight(pb.x, pb.y + 0.6, pb.z, 9, 0.22); NFX.parts.star({ x: pb.x, y: pb.y + 0.3, z: pb.z }, 1.0, 2.4, 0.06, 7); } return; }
  if (W.way === 'near') { boom('hit'); const p = { x: pb.x + pyR(-1, 1), y: pb.y, z: pb.z + 1.1 }; PY.k = 0.6; pyBang(p, 'miss'); crater(p.x, p.z, 0.7, 1); rock(W.m, pyR(-1, 1), pyR(-1, 1), 1.0, 0, b); return; }
  if (W.way === 'house') { boom('miss'); const l = TOWN_LOTS[W.l]; spray(pb, W.d.clone().negate(), 30, 0.8, 3, 12, 0.6); NFX.parts.star(pb, 0.9, 2.2, 0.06, 7); pyLight(pb.x, pb.y + 0.5, pb.z, 10, 0.25); FXS.shake = 0.35; if ((l.hurt || Math.random() < 0.45) && RUIN.n < 80) pyShellHouse(W.l, pb); else { hitTown(pb.x, pb.z, 1.2, false); pySkirt(pb.x, pb.z, 1.2, 9, PY_BRICK, 0.5, 3); vol('dirt', pb.x, pb.y - 0.5, pb.z, { yaw: Math.atan2(-W.d.z, -W.d.x), k: 0.85, life: 3.2, heat: 0, er: 0.6, a: 0.8, c: [0.09, 0.07, 0.055], c2: [0.19, 0.165, 0.14] }); for (let i = 0; i < 40; i++) { const v = pyR(1, 7), a = Math.atan2(-W.d.z, -W.d.x) + pyR(-1, 1), s = pyR(0.04, 0.13); pyPiece(pb.x, pb.y, pb.z, Math.cos(a) * v, pyR(1, 6), Math.sin(a) * v, [s, s * 0.7, s * 1.3], [0x8a3f26, 0x9a8c78, 0x7a3a26][i % 3]); } } return; }
  if (sh.kill) { boom('hit'); if (cine && last) FXS.dofGoal = 0.85; return true; }
  boom('hit'); if (W.small) { const S = W.S, r = offArmour(S); spray(S.p, r, 16, 0.4, 6, 18, 0.4, 0.07); NFX.parts.star(S.p, 0.6, 1.5, 0.06, 5); pyLight(S.p.x + S.n.x * 0.5, S.p.y + 0.2, S.p.z + S.n.z * 0.5, 4, 0.14); rock(W.m, S.d.x, S.d.z, 0.35, 0, b); FXS.shake = Math.max(FXS.shake, 0.12); return; }
  hitArmour(W.m, W.from, { S: W.S, live: b });
}

/* ---- the kill ---- */
function warKill(v, m, W) {
  const c = warClass(v.u), z = warSize(m), n = Math.floor(Math.random() * 6), way = W.way === 'top' ? 'side' : W.way, o = { S: W.S, v: n, size: z, boom: (r) => SND.boom(r, W.S.p.x, W.S.p.z), calm: !FXS.cine, air: W.arc };
  const D = { auto: { side: killAmmo, front: killCrew, rear: killFuel, toss: 1 }, tank: { side: killAmmo, front: killCrew, rear: killFuel, toss: n === 3, small: n !== 3 }, vent: { side: n % 3 ? killVent : killCrew, front: n % 2 ? killVent : killCrew, rear: killFuel },
    shells: { side: killAmmo, front: killAmmo, rear: killAmmo, toss: n % 2 }, car: { side: killBrew, front: n % 3 ? killBrew : killCrew, rear: killBrew, toss: n % 3 === 0 }, truck: { side: killTruck, front: killTruck, rear: killTruck }, tanker: { side: killTruck, front: killTruck, rear: killTruck } }[c];
  hitKill(m, W.from, { ...o, way, run: D[way], toss: !!D.toss, small: D.small || c === 'shells' && !D.toss, tanker: c === 'tanker', hush: c === 'vent' || c === 'car' });
  const f = { id: v.u.id, i: m.i, p: m.g.position.toArray(), q: m.g.rotation.toArray().slice(0, 3) }; fallen.push(f); m.war = { v, f }; wrecks.push({ m, t: U.uTime.value + 14 }); pyLater(6, () => { if (m.dmg) { m.dmg.max = 1; m.dmg.slow = 2; } });      // in the end all of it is black
  const live = emitters.filter((e) => e.kind === 'wreck'); if (live.length > 9) live[0].until = 0; emitters.push({ kind: 'wreck', v, fire: { stop() { if (m.fire) m.fire.stop(); m.cold = 1; } }, until: U.uTime.value + 75 }); if (v.berm.visible) v.bermKey = '';
}
/* the film is over: from here on an ordinary burnt wreck */
function warEnd(m) {
  const { v, f } = m.war; m.war = null; const i = HT.rock.findIndex((r) => r.m === m); if (i >= 0) HT.rock.splice(i, 1); const t = m.turret; let pose = null, lost = m.lost;
  if (lost) { m.g.attach(lost); const k = HT.debris.findIndex((d) => d.m === lost); if (k >= 0) HT.debris.splice(k, 1); pose = [lost.position.clone(), lost.quaternion.clone()]; m.lost = null; } else if (t) pose = [t.position.clone(), t.quaternion.clone()];
  charMem(m, v.u, !!lost); if (m.turret && pose) { m.turret.position.copy(pose[0]); m.turret.quaternion.copy(pose[1]); }
  f.p = m.g.position.toArray(); f.q = m.g.rotation.toArray().slice(0, 3); if (lost) warTurret(m, f, lost);
}
function warTurret(m, f, t) { const q = m.g.worldToLocal(t.getWorldPosition(new THREE.Vector3())), up = new THREE.Vector3(0, 1, 0).applyQuaternion(t.getWorldQuaternion(new THREE.Quaternion())), e = new THREE.Vector3(1, 0, 0).applyQuaternion(t.getWorldQuaternion(new THREE.Quaternion())); f.t = [q.x, q.z, Math.atan2(-e.z, e.x) + m.g.rotation.y * -1, up.y > 0 ? 1 : 0].map((n) => Math.round(n * 100) / 100); }
function dmgDrop(m) { const D = m.dmg; if (!D) return; m.dmg = null; const i = HT.dmg.indexOf(m); if (i >= 0) HT.dmg.splice(i, 1); D.gh.dispose(); if (D.gt) D.gt.dispose(); D.hull.dispose(); if (D.turret) D.turret.dispose(); }
/* near the camera a hit vehicle shows its scars, far away the plain shape */
function dmgLod(m, near, s) { const D = m.dmg; m.hull.geometry = near ? D.gh : s.hull; m.hull.material = near ? D.hull : UMV; if (m.turret) { m.turret.geometry = near ? D.gt : s.turret; m.turret.material = near ? D.turret : UMV; } }

/* ---- more ways to die (the T-72's three are in hits.js) ---- */
function killVent(K) {      // M1: the shells sit behind a steel door, panels in the roof blow off and the fire goes straight up. The turret stays
  const { m, S, D, q, yaw, side, k, at } = K, t = m.turret, back = t ? new THREE.Vector3(-0.62, 0.42, 0).applyMatrix4(t.matrixWorld) : at(-0.6, 0.9, 0), T = 2.0 + 0.3 * (K.v % 3); D.max = 0.34; D.slow = 1.6; D.u.uSrc.value.set(-0.75, 0.85, 0);
  pyLater(0.16, () => { K.boom('hit'); vol('jet', back.x, back.y - 0.45 * k * 0.8, back.z, { yaw, k: k * 0.8, mir: side, life: T + 0.6, heat: 1.4, er: 0.5, out: 0.3 }); D.char = 1; if (t) tear(m, t, new THREE.Vector3(-0.6, 0.4, 0), 0.55, 4, new THREE.Vector3(0, 1, 0), 1.6, 0.7); pyLight(back.x, back.y + 1.2, back.z, 10, T, { fire: 1, pow: 0.3 }); rock(m, S.d.x, S.d.z, 0.7, 0); FXS.shake = 0.35; });
  for (let s = 0.2; s < T; s += 0.15) pyLater(s, () => { spray(back, new THREE.Vector3(0, 1, 0), 6, 0.25, 8, 18, 0.55, 0.09); FXS.shake = Math.max(FXS.shake, 0.1); }); if (t) pyLater(1.2, () => droop(m, 0.05));
  pyLater(T, () => { m.fire = burnHull(m, side, { x: -0.5 * K.L, k: 0.7, up: 0.35 * k }); });
}
function killBrew(K) {      // thin armor: everything inside goes at once, doors and hatches burst open, then it burns out
  const { m, S, D, q, yaw, side, k, v, at } = K, c = Math.cos(yaw), s = Math.sin(yaw), up = new THREE.Vector3(0, 1, 0), back = new THREE.Vector3(-c, 0.3, -s); D.slow = 0.8; D.u.uSrc.value.set(v % 2 ? -0.5 : 0.3, 0.4, 0);
  pyLater(0.10, () => { K.boom('kill'); D.char = 1; vol('fuel', q.x - c * 0.15 * k, q.y + 0.1, q.z - s * 0.15 * k, { yaw: yaw + (v - 2.5) * 0.25, k: k * (0.78 + 0.05 * (v % 3)), mir: v % 2 ? 1 : -1, life: 3.8, heat: 1.15, er: 0.45, out: 0.35 }); const e = at(0, 0.8, 0); NFX.parts.star(e, 1.4, 4, 0.07, 8); pyLight(q.x, q.y + 1.5, q.z, 14, 1.1, { pow: 1.4 }); FXS.shake = Math.max(FXS.shake, K.calm ? 0.2 : 0.5); K.slow(260); pySkirt(q.x, q.z, 1.8, 9, PY_DUST, 0.42, 2.4); spray(e, up, 40, 0.9, 5, 18, 0.8);
    tear(m, m.hull, new THREE.Vector3(-1.1 * K.L, 0.5, 0), 0.6, 4, back, 1.5, 1.2); tear(m, m.hull, new THREE.Vector3(0.2, 0.75, 0), 0.7, 5, up, 1.5, 0.9); tear(m, m.hull, new THREE.Vector3(0, 0.25, 0.6 * side), 0.8, 3, new THREE.Vector3(S.n.x, 0.2, S.n.z), 1.1);
    if (K.toss) tossTop(K, 7 + v * 0.6, 1.7); rock(m, S.d.x, S.d.z, -0.6, 0.1); });
  if (!K.toss && m.turret) pyLater(0.5, () => droop(m, 0.09)); pyLater(1.4, () => { m.fire = burnHull(m, side, { k: 0.95 }); });
}
function killTruck(K) {      // no armor at all: the engine and the cab go, the load burns. A fuel truck goes up as one big rolling fire
  const { m, S, D, q, yaw, side, k, v, at } = K, c = Math.cos(yaw), s = Math.sin(yaw), up = new THREE.Vector3(0, 1, 0), big = K.tanker, x = big ? -0.2 : 0.55; D.slow = 0.6; D.u.uSrc.value.set(x, 0.5, 0);
  const go = (kk, dx) => vol('fuel', q.x + c * dx * k, q.y, q.z + s * dx * k, { yaw: yaw + pyR(-0.6, 0.6), k: k * kk, mir: v % 2 ? 1 : -1, life: big ? 4.8 : 3.2, heat: 1.2, er: 0.45, out: 0.35 });
  pyLater(0.06, () => { K.boom('kill'); D.char = 1; go(big ? 1.45 : 0.7, x); const e = at(x, 0.7, 0); NFX.parts.star(e, 1.3, big ? 6 : 3.4, 0.07, 8); pyLight(e.x, e.y + 1, e.z, big ? 20 : 11, big ? 1.8 : 0.9, { pow: 1.3 }); if (big) pyWave(q.x, q.y + 0.8, q.z, 0.8, 13); FXS.shake = Math.max(FXS.shake, K.calm ? 0.2 : big ? 0.7 : 0.4); K.slow(big ? 400 : 200); pySkirt(q.x, q.z, big ? 2.8 : 1.5, 9, PY_DUST, 0.42, 2.4);
    tear(m, m.hull, new THREE.Vector3(0.9, 0.5, 0), 0.7, 5, up, 1.5, 1.2); tear(m, m.hull, new THREE.Vector3(-0.4, 0.6, 0), 0.9, 4, new THREE.Vector3(-S.d.x * 0.3, 0.7, -S.d.z * 0.3), 1.4, 1.2); rock(m, S.d.x, S.d.z, 1.1, 0.25); });
  for (let i = 0; i < (big ? 12 : 3); i++) pyLater(0.1 + i * 0.02, () => { const a = pyR(0, 6.28), w = pyR(2, big ? 8 : 5); pyPiece(q.x, q.y + 0.7, q.z, Math.cos(a) * w, pyR(3, 8), Math.sin(a) * w, [0.05, 0.04, 0.06], 0x3a1606, { smoke: 0.7 }); });
  pyLater(1.2, () => { m.fire = burnHull(m, side, { k: big ? 1.15 : 0.85, x: 0.1 }); });
}
function tossTop(K, hi, far) { const { m, S, k, side } = K, t = m.turret; if (!t) return; scene.attach(t); const a = Math.atan2(S.n.z, S.n.x) + pyR(-0.9, 0.9); _wb.setFromBufferAttribute(t.geometry.attributes.position); const w = _wb.getSize(new THREE.Vector3()); bodyOf(t, [Math.min(0.5, w.x / 2) * k, Math.max(0.08, w.y / 2) * k, Math.min(0.5, w.z / 2) * k], new THREE.Vector3(Math.cos(a) * far, hi, Math.sin(a) * far), new THREE.Vector3(pyR(-2, 2), pyR(-2, 2), 4 * side), { turret: m, smoke: 1.0, g: 12 }); m.lost = t; }

/* ---- fires: the two nearest to the camera burn in real 3D, the others as pictures, so a field full of wrecks costs no more than before ---- */
function warFire(x, y, z, o) {
  const F = { x, y, z, o, on: true, vol: null, spr: null, t: 0, e: { x, y, z, acc: 0.3, K: 0.8 * (o.k || 1), on: true, t: 2, low: 1.5, l: pyLight(x, y + 1.3, z, 3.0 * (o.k || 1), 1e9, { fire: 1 }) } }; PY.fires.push(F.e); WARFX.fires.push(F); warPick(F, WARFX.fires.filter((q) => q.vol).length < 2 && warNear(x, z, 30));
  F.stop = () => { if (!F.on) return; F.on = false; if (F.vol) F.vol.stop(); if (F.spr) F.spr.die = 1; F.e.on = false; F.e.l.life = F.e.l.age + 1.5; const i = WARFX.fires.indexOf(F); if (i >= 0) WARFX.fires.splice(i, 1); }; return F;
}
function warPick(F, real) {
  if (real && !F.vol && volReady) { if (F.spr) { F.spr.die = 1; F.spr = null; } const o = F.o; F.vol = vol('burn', F.x, F.y + (o.up || 0), F.z, { yaw: o.yaw, k: o.size, mir: o.side || 1, loop: 12, in: F.t > 1 ? 0.4 : 1.6, heat: 1.12, er: 0.45 }); }
  else if (!real && !F.spr) { if (F.vol) { F.vol.stop(); F.vol = null; } const k = 0.7 * (F.o.k || 1); F.spr = pySprite('fire', F.x, F.y + 0.25, F.z, { s0: 2.0 * k, s1: 3.3 * k, asp: 1.5, life: 1e9, grow: F.t > 1 ? 0.2 : 1.6, loop: 15, f0: pyR(0, 35), heat: 1.35, a: 0.95, lean: 0.10 }); }
}
/* the paint of a damaged vehicle is made ready quietly at the start of a battle, so the first hit does not make the film stutter */
function warWarm() { const v = [...vis.values()].find((q) => q.mem && q.mem[0] && q.mem[0].hull.userData.lod); if (!v) return; const s = v.mem[0].hull, f = { hull: new THREE.Mesh(s.geometry, s.material), turret: null }; f.hull.castShadow = f.hull.receiveShadow = true; dmgMat(f); HT.dmg.splice(HT.dmg.indexOf(f), 1); const t = renderer.getRenderTarget(); renderer.setRenderTarget(rtScene); renderer.compile(f.hull, camera, scene); renderer.setRenderTarget(t); f.dmg.gh.dispose(); WARFX.warm = f.dmg.hull; }
function warTick(dt) {
  if (!WARFX.warm && volReady && (WARFX.wt = (WARFX.wt || 0) + dt) > 1.5) { WARFX.wt = -5; warWarm(); }
  for (const F of WARFX.fires) F.t += dt; if ((WARFX.t -= dt) < 0) { WARFX.t = 0.35; const c = camera.position, L = WARFX.fires.map((F) => [Math.hypot(F.x - c.x, F.y - c.y, F.z - c.z) * (F.vol ? 0.85 : 1), F]).sort((a, b) => a[0] - b[0]); L.forEach(([d, F], i) => warPick(F, i < (volScale > 0.36 ? 2 : 1) && d < 30)); }
  for (let i = HT.debris.length - 1; i >= 0; i--) { const b = HT.debris[i]; if (b.rest <= 0.4) continue; if (b.turret && b.turret.war && !b.noted) { b.noted = 1; warTurret(b.turret, b.turret.war.f, b.m); } if (b.own && (b.old = (b.old || 0) + dt) > 40) { scene.remove(b.m); b.m.geometry.dispose(); HT.debris.splice(i, 1); } }
}
/* bombs, rockets, mines and shells call NFX.impact(p, 'kill') and then loseVehicle(): in a film the big bang is left to the vehicle */
function warOwe(p) { if (!warReady() || !FXS.cine || !warRoom(4)) return false; const b = [...vis.values()].some((v) => !v.air && !v.ship && !v.u.ty.foot && v.mem.some((m) => m.hull.userData.lod && Math.hypot(v.x + m.ox - p.x, v.z + m.oz - p.z) < 1.7)); if (!b || warWet(p.x, p.z)) return false; const o = WARFX.owed = { k: PY.k, p: { x: p.x, y: p.y, z: p.z } }; setTimeout(() => { if (WARFX.owed === o) { WARFX.owed = null; PY.k = o.k; pyBang(o.p, 'kill', true); } }, 0); return true; }
function warFromAbove(m) { m.g.updateWorldMatrix(true, true); const p = m.g.getWorldPosition(new THREE.Vector3()), from = new THREE.Vector3(p.x + pyR(-9, 9), p.y + 22, p.z + pyR(-9, 9)); return { way: 'top', m, from, S: hitPoint(m, from, 0.5, pyR(-0.4, 0.4)), arc: 1 }; }
/* keep it smooth: when pictures come late while fire is on the screen, look through it at fewer points */
const warPace = { ms: 30, last: 0, t: 0 };
function warSpeed() { const n = performance.now(), d = n - warPace.last; warPace.last = n; if (d > 250) return; warPace.ms += (d - warPace.ms) * 0.06; if (n - warPace.t < 900) return; if (warPace.ms > 38 && volScale > 0.3) { volScale = Math.max(0.3, volScale - 0.1); warPace.t = n; } else if (warPace.ms < 34.5 && volScale < 0.5 && n - warPace.t > 9000) { volScale = Math.min(0.5, volScale + 0.1); warPace.t = n; } }
