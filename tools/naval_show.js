/* ============================================================
   THE SEA BATTLE ON SCREEN (mission 23). The rules are in tools/naval_rules.js. The page's own functions (hud, onTap, command ...) hand over to
   the nav... functions here when G.mission.type is 'naval'; the map, camera, unit signs, effects, menus and autosave are the ones every battle uses.
   Ships: neon/warships.js (Soviet and Polish) and neon/coast.js through shipMesh and makeShip (tools/ship_show.js), drawn far larger than life: a boat fills its 2 km hex.
   ============================================================ */
const naval = () => !!(G && G.mission && G.mission.type === 'naval');
Object.assign(SHIPS, {
  MB: { hull: 'patrol_boat', size: 2.4, half: 4.4, wake: [7.2, 1.15], up: 1.1, tall: 3.4, beam: 0.75, deep: 1.7 },
  LS: { hull: 'landing_ship', other: 'polnocny', wreck: 'polnocny_wreck', size: 1.6, half: 4.7, wake: [8.4, 1.3], up: 1.1, tall: 3.7, beam: 0.8, deep: 2.2 },
  FRG: { hull: 'krivak', wreck: 'krivak_wreck', size: 1.05, half: 5.1, wake: [8.6, 1.1], up: 1.0, tall: 3.8, beam: 0.6, deep: 2.6 },
  OSA: { hull: 'osa_boat', wreck: 'osa_boat_wreck', size: 2.5, half: 3.9, wake: [6.6, 1.15], up: 1.0, tall: 3.6, beam: 0.7, deep: 2.2 },
});
const navFar = (a, b) => `${R.dist(a, b) * 2} km`;
const navName = (u) => (u.side === 'US' ? u.call : u.ty.label);

/* ---- the lines of the hexes on the water: the ordinary grid is drawn on the ground only ---- */
let navGrid = null;
function navLines() {
  if (navGrid) return; const P = [], RAD = 10 / Math.sqrt(3), seen = new Set();
  for (const h of HX.boardHexes()) for (let i = 0; i < 6; i++) {
    const c = HX.hexCenter(h.r, h.c), a = (i + 0.5) * Math.PI / 3, b = (i + 1.5) * Math.PI / 3, p = [c.x + Math.cos(a) * RAD, c.z + Math.sin(a) * RAD], q = [c.x + Math.cos(b) * RAD, c.z + Math.sin(b) * RAD], mx = (p[0] + q[0]) / 2, mz = (p[1] + q[1]) / 2, k = Math.round(mx * 4) + ',' + Math.round(mz * 4);
    if (seen.has(k) || height(mx, mz) > 0.02) continue; seen.add(k); P.push(p[0], 0.12, p[1], q[0], 0.12, q[1]);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  navGrid = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xe8efe8, transparent: true, opacity: 0, depthWrite: false })); navGrid.renderOrder = 3.3; navGrid.frustumCulled = false; scene.add(navGrid);
}

/* ---- ships ---- */
const navSpots = new Map();
/* where a ship lies in its hex: in the middle, or beside a coast at the point with the most water around it */
function navSpot(r, c) {
  const k = HXK(r, c); if (navSpots.has(k)) return navSpots.get(k); const m = HX.hexCenter(r, c); let best = null;
  for (const [d, n] of [[0, 1], [1.4, 6], [2.8, 12]]) for (let i = 0; i < n; i++) { const x = m.x + Math.cos(i / n * 6.283) * d, z = m.z + Math.sin(i / n * 6.283) * d; let dry = 0; for (let q = 0; q < 12; q++) for (const f of [2.4, 4.6]) if (height(x + Math.cos(q / 12 * 6.283) * f, z + Math.sin(q / 12 * 6.283) * f) > -0.05) dry++; const s = dry + d * 0.6; if (!best || s < best.s) best = { s, x, z }; }
  navSpots.set(k, best); return best;
}
function placeNaval(v) {
  const q = v.ship, u = v.u, s = q.s, tm = U.uTime.value, run = q.run ? q.pace || 0 : 0, c = Math.cos(v.yaw), n = Math.sin(v.yaw), deck = u.ty.n;
  v.mem.forEach((m) => { const f = ((m.i + 0.5) / deck - 0.5) * s.half * 1.3; m.ox = c * f; m.oz = n * f; });
  v.group.position.set(v.x, 0, v.z); v.berm.visible = false;
  v.body.position.set(0, Math.sin(tm * 0.9 + q.bob) * 0.05 - q.sink * s.deep, 0);
  v.body.rotation.set(Math.sin(tm * 0.7 + q.bob) * 0.012 - run * 0.03 * (u.ty.move > 3 ? 1 : 0.2) - q.sink * 0.3, Math.PI / 2 - v.yaw, Math.sin(tm * 0.55 + q.bob * 2) * 0.03 + (q.lean || 0) + q.sink * 0.45);
  q.wake.visible = !v.wreck && run > 0.04; if (q.wake.visible) q.wake.scale.set(0.6 + 0.4 * run, 1, Math.max(0.12, run));
  if (u.lit && u.radar && u.side === 'US' && !v.wreck) { if (!q.sweep) { q.sweep = new THREE.Mesh(new THREE.RingGeometry(0.965, 1, 72, 1, 0, 1.3).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x9fdcff, transparent: true, opacity: 0.55, depthWrite: false, toneMapped: false })); q.sweep.renderOrder = 5; v.group.add(q.sweep); } q.sweep.visible = !FXS.cine; q.sweep.position.y = 0.2; q.sweep.scale.setScalar(5.2); q.sweep.rotation.y = -tm * 2.2; } else if (q.sweep) q.sweep.visible = false;
}
/* sail along a list of hexes in one smooth curve -> promise */
function navSail(v, path, quickly) {
  return new Promise((done) => {
    const P = [{ x: v.x, z: v.z }, ...path.slice(1).map((h) => navSpot(h.r, h.c))], pts = []; for (const e of v.ship.fires || []) e.until = 0; v.ship.fires = [];
    for (let i = 0; i + 1 < P.length; i++) { const p0 = P[i - 1] || P[i], p1 = P[i], p2 = P[i + 1], p3 = P[i + 2] || p2; for (let k = 0; k < 10; k++) { const t = k / 10, a = t * t, b = a * t, f = (x) => 0.5 * (2 * p1[x] + (p2[x] - p0[x]) * t + (2 * p0[x] - 5 * p1[x] + 4 * p2[x] - p3[x]) * a + (3 * p1[x] - p0[x] - 3 * p2[x] + p3[x]) * b); pts.push({ x: f('x'), z: f('z') }); } }
    pts.push(P[P.length - 1]); let L = 0; const at = [0]; for (let i = 1; i < pts.length; i++) at.push(L += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z));
    if (L < 0.5) { done(); return; } v.ship.run = { pts, at, L, d: 0, i: 0, v: 0, top: (v.u.ty.move > 3 ? 17 : 9) * (quickly ? 1.5 : 1), done };
  });
}
function navFrame(dt) {                        // once per picture
  if (navGrid) { const far = Math.max(0, Math.min(1, (cam.dist - 45) / 40)), want = FXS.cine ? 0 : 0.3 * far; navGrid.material.opacity += (want - navGrid.material.opacity) * Math.min(1, dt * 6); navGrid.visible = navGrid.material.opacity > 0.01; }
  for (const v of vis.values()) if (v.ship && v.u.alive && v.u.hp < v.u.ty.n && !v.held && v.group.visible && Math.random() < dt * 4) puff(v.x - Math.cos(v.yaw) * v.ship.s.half * 0.3, 1.6, v.z - Math.sin(v.yaw) * v.ship.s.half * 0.3, { color: 0x3a3835, size: 1.1, life: 2.6, grow: 1.7, rise: 1.0, op: 0.55, drift: 0.5 });      // a damaged ship trails smoke
}
function navTick(v, dt) {                      // called by tickShips for every ship of a sea battle
  const q = v.ship, m = q.run; if (!m) { q.lean = (q.lean || 0) * Math.exp(-dt * 2); return; }
  const left = m.L - m.d; m.v = Math.min(m.top, m.v + m.top * 0.9 * dt * spd(), Math.sqrt(2 * m.top * 0.55 * Math.max(0.05, left)) + 0.6); m.d = Math.min(m.L, m.d + m.v * dt * spd()); q.pace = Math.min(1, m.v / m.top);
  while (m.i < m.pts.length - 2 && m.at[m.i + 1] < m.d) m.i++;
  const a = m.pts[m.i], b = m.pts[m.i + 1], k = (m.d - m.at[m.i]) / Math.max(1e-4, m.at[m.i + 1] - m.at[m.i]), want = Math.atan2(b.z - a.z, b.x - a.x), d = Math.atan2(Math.sin(want - v.yaw), Math.cos(want - v.yaw));
  v.x = a.x + (b.x - a.x) * k; v.z = a.z + (b.z - a.z) * k; const turn = d * Math.min(1, dt * 3.4 * spd()); v.yaw += turn; q.lean = (q.lean || 0) + (Math.max(-0.16, Math.min(0.16, d * 0.35)) - (q.lean || 0)) * Math.min(1, dt * 3);
  if (camGoal && v.forceShow) camGoal = { x: v.x, z: v.z };
  if (m.d >= m.L - 0.02) { q.run = null; q.pace = 0; v.u.face = v.yaw; m.done(); }
}

/* ---- marked hexes ---- */
const NAV_COL = { move: [0.97, 0.97, 0.93, 0.42], hide: [0.35, 0.95, 0.55, 0.55] };
function navHexes() {
  const list = [], u = S.sel, seen = seenUS;
  for (const [id, m] of G.mem.US) { const e = G.units.find((x) => x.id === id); if (e && e.alive && !e.offboard && !seen.has(e) && G.turn - m.turn <= 2) list.push({ r: m.r, c: m.c, col: [1, 0.4, 0.3, 0.5], ring: true }); }      // seen lately, now out of sight
  if (S.phase !== 'player') return list;
  if (S.air) { for (const e of seen) if (R.strikeOdds('US', e)) list.push({ r: e.r, c: e.c, col: S.airAim === e ? [1, 0.25, 0.15, 0.9] : [1, 0.55, 0.1, 0.6] }); return list; }
  if (!u) return list;
  if (u.side === 'US') {
    if (S.mode === 'move' && S.reach) for (const k of S.reach.best.keys()) { const [r, c] = k.split(',').map(Number); list.push({ r, c, col: R.coast({ r, c }) ? NAV_COL.hide : NAV_COL.move }); }
    const t = S.target; if (t) for (const p of t.path.slice(1)) list.push({ r: p.r, c: p.c, col: p === t.path[t.path.length - 1] ? [0.25, 0.9, 0.35, 0.95] : [0.95, 0.95, 0.95, 0.55] });
    if (R.canAttack(u)) for (const e of seen) if (R.odds(u, e)) list.push({ r: e.r, c: e.c, col: S.aim && S.aim.t === e ? [1, 0.25, 0.15, 0.9] : [1, 0.3, 0.2, 0.55] });
    const at = t || u; for (const h of HX.hexRing(at.r, at.c, R.eyes(u))) if (R.sea(h.r, h.c)) list.push({ r: h.r, c: h.c, col: [0.45, 0.8, 1, 0.3], flat: true });      // how far it sees
  } else if (u.type === 'FRG') for (const h of HX.hexRing(u.r, u.c, NAVAL.escort)) if (R.sea(h.r, h.c)) list.push({ r: h.r, c: h.c, col: [1, 0.55, 0.3, 0.35], flat: true });
  list.push({ r: u.r, c: u.c, col: [0.9, 0.55, 0.05, 0.7] }); return list;
}
function navLook(u) {
  const list = []; for (const h of HX.hexesWithin(u.r, u.c, R.eyes(u))) { if (!R.sea(h.r, h.c) || R.dist(u, h) === 0) continue; list.push({ r: h.r, c: h.c, col: R.los(u, h) ? [1, 0.95, 0.6, 0.2] : [0.02, 0.03, 0.06, 0.55], flat: true }); }
  list.push({ r: u.r, c: u.c, col: [0.9, 0.55, 0.05, 0.8] }); return list;
}

/* ---- the panel and the card ---- */
for (const [c, t, before] of [['radar', 'Radar on', 'smoke'], ['fire2', 'Fire 2', 'smoke'], ['fire4', 'Fire 4', 'smoke']]) { const b = document.createElement('button'); b.dataset.c = c; b.textContent = t; b.style.display = 'none'; cCmds.insertBefore(b, cBtn[before]); cBtn[c] = b; b.addEventListener('click', (e) => { e.stopPropagation(); command(c); }); }
const pct = (x) => `${Math.round(Math.max(x > 0 ? 1 : 0, Math.min(99, x * 100)))}%`;
const navGuard = (o) => (o.stops ? `Ships in sight can shoot at ${o.stops} missile${o.stops > 1 ? 's' : ''}${o.by.length ? ', a frigate helps' : ''}.` : 'Nothing in sight can shoot them down.');
function navButtons(has, can, on, go) { let any = false; for (const [c, b] of Object.entries(cBtn)) { b.style.display = has.includes(c) ? '' : 'none'; b.disabled = !can[c]; b.classList.toggle('on', on === c && !!can[c]); b.classList.toggle('go', go.includes(c)); if (has.includes(c) && can[c]) any = true; } cCmds.style.display = any ? '' : 'none'; }
function navHud() {
  const s = R.sunk(), mine = R.alive('US'), u = S.sel, ready = S.phase === 'player' && !S.busy ? mine.filter(canAct).length : 0;
  gTurn.innerHTML = `Turn ${Math.min(G.turn, G.maxTurn)}/${G.maxTurn}<small>${clock()}${S.phase === 'enemy' ? ' · Soviet turn' : ''}</small>`;
  gObj.innerHTML = `<div>Sunk ${s} of ${s + R.left() + G.landed} · ${s < NAVAL.win ? `need ${NAVAL.win}` : campRun ? 'battle won' : 'landing stopped'}</div><div>Your boats ${mine.length}</div>`; updateBeaches();
  gEnd.disabled = S.phase !== 'player' || S.busy; gUndo.style.display = S.undo && S.phase === 'player' && !S.busy ? 'block' : 'none';
  gNext.style.display = S.phase === 'player' ? 'block' : 'none'; if (!S.busy) gNext.textContent = ready ? `Next ▸ ${ready}` : 'All done';
  gAir.style.display = S.phase === 'player' && G.strikes.US.length ? 'block' : 'none'; gAir.classList.toggle('on', !!S.air); gAir.disabled = S.busy; gAir.textContent = S.air ? 'Cancel Tornado' : 'Tornado';
  if (S.phase !== 'player' || (!u && !S.air)) { gCard.style.display = 'none'; return; }
  cBtn.move.textContent = 'Move'; cBtn.attack.textContent = 'Attack';
  if (S.air) {
    const t = S.airAim, o = t && R.strikeOdds('US', t); cNm.innerHTML = '<b>Tornado</b>German Navy, one strike'; cSt.innerHTML = o ? '' : 'Pick an orange ship'; setCard(['Four missiles at one ship. Best after your boats have used up its defense.']);
    navButtons(o ? ['attack'] : [], { attack: true }, '', ['attack']); cBtn.attack.textContent = 'Strike'; cL3.innerHTML = o ? `<b>${t.ty.label}</b> · sinks it ${pct(o.sink)}, hits ${pct(o.dmg)}<br>${navGuard(o)}` : ''; return;
  }
  const own = u.side === 'US', chips = [], chip = (c, t, why) => chips.push({ c, t, why });
  if (u.hp < u.ty.n) chip('r', 'Damaged', 'half speed');
  if (own) { if (R.shown(u)) chip('r', 'Seen', u.lit ? 'radar or missiles gave it away until your next turn' : 'an enemy ship is close enough'); else chip('g', R.coast(u) ? 'Hidden' : 'Not seen', R.coast(u) ? 'beside the coast only a ship right next to it finds it' : 'in open water they find it at 6 to 12 km'); if (u.radar) chip('y', 'Radar on', 'sees 20 km, and everyone sees this boat'); if (u.done) chip('', 'Done'); }
  cNm.innerHTML = own ? `<b>${u.call}</b>${u.unit}, missile boat` : `<b>${u.ty.label}</b>${u.unit}`;
  cSt.innerHTML = (own || u.type === 'OSA' ? `<span${u.ammo < 2 ? ' class="low"' : ''}>Missiles ${u.ammo}/${u.ty.ammo}</span>` : '') + (own ? '' : `<span>Hull ${u.hp}/${u.ty.n}</span>`) + chips.map((x) => `<span class="ch ${x.c}">${x.t}</span>`).join('');
  setCard([...chips.filter((x) => x.why).map((x) => `<b>${x.t}:</b> ${x.why}.`), own ? 'Missiles reach the whole bay, at any ship one of your boats sees.' : '', own ? 'Beside the coast, missiles hit it half as often.' : u.type === 'FRG' ? 'Its guns reach 8 km.' : '']);
  let l3 = '';
  if (!own) l3 = u.type === 'LS' ? `Lands in about ${Math.max(1, Math.ceil((R.way(u) - 1) / R.speed(u)))} turns.` : u.type === 'FRG' ? 'Helps shoot down missiles for ships within 6 km (orange ring).' : `Missiles reach 40 km. ${u.ammo ? '' : 'It has none left.'}`;
  if (!own) navButtons([], {}, '', []);
  else if (S.aim) {
    const t = S.aim.t, a = R.odds(u, t, Math.min(4, u.ammo)), b = u.ammo > 2 ? R.odds(u, t, 2) : null, L = (o) => `${o.n} missiles: sink ${pct(o.sink)}, hit ${pct(o.dmg)}`;
    l3 = `<b>${t.ty.label}</b>, hull ${t.hp}/${t.ty.n}, ${navFar(u, t)}<br>${b ? L(b) + '<br>' : ''}${L(a)}<br>${navGuard(a)}`; navButtons(b ? ['fire2', 'fire4'] : ['fire4'], { fire2: 1, fire4: 1 }, '', ['fire2', 'fire4']); cBtn.fire4.textContent = `Fire ${a.n}`;
  } else {
    const foes = [...seenUS].some((e) => R.odds(u, e)), can = { move: !u.moved, attack: R.canAttack(u) && foes, radar: true }; navButtons(['move', 'attack', 'radar'], can, S.mode, S.target ? ['move'] : []); cBtn.radar.textContent = u.radar ? 'Radar off' : 'Radar on';
    if (S.target) { cBtn.move.textContent = 'Go'; l3 = R.coast(S.target) ? 'Beside the coast: hidden there with the radar off.' : 'Open water.'; }
    else if (S.mode === 'attack' && can.attack) l3 = 'Pick a red ship.'; else if (!foes && R.canAttack(u)) l3 = u.radar ? 'No ship in sight. They come from the top of the map.' : 'No ship in sight. One boat with its radar on sees for all.'; else if (!u.ammo) l3 = 'No missiles left. It can still see for the others.';
  }
  cL3.innerHTML = l3;
}

/* ---- your orders ---- */
/* stand back far enough to have a boat and the ships in sight in one picture */
function navFrameAll(u) {
  const l = [...seenUS].map(V), v = u ? V(u) : null; if (!l.length) return; if (v) l.push(v); const xs = l.map((q) => q.x), zs = l.map((q) => q.z), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
  camGoal = null; flyTo({ tx: (x0 + x1) / 2, tz: (z0 + z1) / 2 - 2, dist: Math.max(150, Math.min(400, Math.max((x1 - x0 + 26) * 3.3, (z1 - z0 + 40) * 2.4))), yaw: 1.72, pitchOff: 0 }, 0.8);
}
function navCommand(c) {
  if (S.air) { if (c === 'attack' && S.airAim) navStrike(S.airAim).then(() => { select(null); afterAction(); }); return; }
  const u = S.sel; if (!u || u.side !== 'US') return;
  if (c === 'move' && S.target) { navMove(u, S.target.path); return; }
  if (c === 'fire2' || c === 'fire4') { if (S.aim) navShoot(u, S.aim.t, c === 'fire2' ? 2 : 4); return; }
  S.target = S.aim = null;
  if (c === 'move') { S.mode = 'move'; S.reach = R.reach(u); }
  else if (c === 'attack') { S.mode = 'attack'; const v = [...seenUS].map(V).some((q) => { const p = new THREE.Vector3(q.x, 1, q.z).project(camera); return Math.abs(p.x) < 0.95 && p.y < 0.75 && p.y > -0.35; }); if (!v) navFrameAll(u); }
  else if (c === 'radar') { const n = seenUS.size; R.setRadar(u, !u.radar); S.undo = null; SND.gun('mg', V(u).x, V(u).z, 0); refreshFog(); if (u.radar) { const m = seenUS.size - n; banner(m > 0 ? `${m} new in sight` : 'Nothing new in sight', `The fleet now sees ${u.call}`, 1700); if (m > 0) navFrameAll(u); } saveBattle(); }
  refreshHighlights(); hud();
}
async function navMove(u, path) {
  const v = V(u), n = seenUS.size, snap = { u, x: v.x, z: v.z, yaw: v.yaw, fYaw: v.yaw, snap: { r: u.r, c: u.c, moved: u.moved, done: u.done, face: u.face } };
  S.busy = true; S.target = null; setHighlights([]); hud(); R.move(u, path); await navSail(v, path); refreshFog(); v.felled = [];
  const more = seenUS.size > n; S.undo = more ? null : snap; if (more) banner('Ship in sight', 'This move stands');
  S.busy = false; S.reach = null; select(u.done ? null : u); if (S.sel) S.mode = 'attack'; afterAction();
}
async function navShoot(u, t, n) { S.aim = null; S.undo = null; setHighlights([]); await navFire(u, t, n); select(u.alive && !u.done ? u : null); afterAction(); }
async function navTap(sx, sy) {
  const u = S.sel, mine = u && u.side === 'US';
  if (S.air) { const q = tapMeans(sx, sy, [], (e) => e.side === 'SU' && !!R.strikeOdds('US', e), S.airAim), hit = q && q.unit; if (hit && hit.side === 'SU' && R.strikeOdds('US', hit)) { if (S.airAim === hit) { navCommand('attack'); return; } S.airAim = hit; } else { S.air = false; S.airAim = null; } refreshHighlights(); hud(); return; }
  const q = tapMeans(sx, sy, mine && S.mode === 'move' ? litHexes() : [], () => true, S.aim ? S.aim.t : S.target), hit = q && q.unit;
  if (hit && hit.side === 'SU' && mine && R.odds(u, hit)) { if (S.aim && S.aim.t === hit) { navShoot(u, hit, 4); return; } const z = R.odds(u, hit); S.aim = { t: hit, o: { p: z.dmg, side: 'Fire ' + z.n, hi: 1 } }; S.target = null; S.mode = 'attack'; refreshHighlights(); hud(); return; }
  if (hit) { select(hit === u ? null : hit); return; }
  if (q && q.hex) { const h = q.hex, t = S.target; if (t && t.r === h.r && t.c === h.c) { navMove(u, t.path); return; } S.target = { r: h.r, c: h.c, path: R.pathTo(S.reach, h.r, h.c) }; S.aim = null; refreshHighlights(); hud(); return; }
  select(null);
}

/* ---- missiles ---- */
const navCam = () => ({ yaw: cam.yaw, pitchOff: cam.pitchOff, dist: cam.dist, tx: cam.tx, tz: cam.tz });
/* one volley in the air. from(i) = where missile i starts, side = who fires; res = what the rules say */
async function navVolley(res, b, from, side, save) {
  const sm = Math.min(2, spd()), t = b.u; let turned = false; const base = b.mem.slice();
  await Promise.all(res.shots.map(async (sh, i) => {
    await wait(i * 420); const pa = from(i), dx = b.x - pa.x, dz = b.z - pa.z, L = Math.hypot(dx, dz) || 1, m = base[i % Math.max(1, base.length)] || { ox: 0, oz: 0 }, g = sh.stop && V(sh.stop), k = 1 - (9 + (i % 3) * 3.5) / L;
    const pb = sh.stop ? new THREE.Vector3(pa.x + dx * k - dz / L * (i % 2 ? 2 : -2), 2.4 + (i % 3) * 0.5, pa.z + dz * k + dx / L * (i % 2 ? 2 : -2)) : sh.hit ? new THREE.Vector3(b.x + m.ox, b.ship.s.up, b.z + m.oz) : new THREE.Vector3(b.x - dz / L * (i % 2 ? 5 : -5) + dx / L * 3, 0.15, b.z + dx / L * (i % 2 ? 5 : -5) + dz / L * 3), secs = Math.max(1.5, Math.min(2.8, L / 48));
    NFX.muzzle(pa, { x: dx / L * 0.75, y: 0.65, z: dz / L * 0.75 }, 'missile'); SND.gun('missile', pa.x, pa.z); const fly = NFX.tracer(pa, pb, 'missile', side, secs / spd());
    if (save && !turned) { turned = true; (async () => { await wait(Math.max(300, secs * 1000 - 1250)); lvSay(navName(t), t.unit || '', t.side); b.sp.visible = false; flyTo({ tx: b.x, tz: b.z, dist: 31, lift: 1.2, pitchOff: 0.07, yaw: clearYaw(b.x, b.z, 31, battleYaw(pa, b), [0.5, -0.5, 0.85, -0.85]) }, 0.5 / sm); })(); }
    if (g && g.group.visible) (async () => { await wait(secs * 1000 - 620); for (let q = 0; q < 7; q++) { const o = new THREE.Vector3(g.x, g.ship.s.up + 0.6, g.z), e = pb.clone(); e.x += (Math.random() - 0.5) * 2.4; e.y += (Math.random() - 0.5) * 1.6; e.z += (Math.random() - 0.5) * 2.4; if (q % 3 === 0) SND.gun('aa', g.x, g.z, 0.6); NFX.tracer(o, e, 'autocannon', t.side, 0.22 / spd()); await wait(75); } })();
    await fly;
    if (sh.stop) { NFX.setScale(0.55); NFX.impact(pb, 'hit'); NFX.setScale(1); SND.boom('hit', pb.x, pb.z); floatText(pb.x, pb.y + 0.6, pb.z, 'Shot down', 'miss'); }
    else if (sh.hit) { NFX.setScale(sh.kill ? 1 : 0.8); NFX.impact(pb, sh.kill ? 'kill' : 'hit'); NFX.setScale(1); SND.boom('kill', pb.x, pb.z); onImpact(pb, { killed: !!sh.kill, hit: true }, b, !!save && !!sh.kill); if (b.mem.length > 1 || sh.kill) navHurt(b, b.mem[0], sh.kill); if (sh.kill) { holdHit(b, false); if (!b.wreck) makeWreck(b); } }
    else { NFX.setScale(0.8); NFX.impact(pb, 'miss'); NFX.setScale(1); SND.boom('miss', pb.x, pb.z); }
  }));
  holdHit(b, false); while (t.alive && b.mem.length > t.hp) navHurt(b, b.mem[0]);
}
function navHurt(v, m, last) { if (!m) return; shipHurt(v, m, !!last); if (!last) { const e = emitters[emitters.length - 1]; if (e && e.kind === 'wreck' && e.v === v) (v.ship.fires = v.ship.fires || []).push(e); } }
const navWord = (res) => (res.killed ? 'Sunk' : res.dmg ? `${res.dmg} hit${res.dmg > 1 ? 's' : ''}, still afloat` : res.stopped && res.stopped === res.shots.length ? 'All shot down' : 'Missed');
function navAfter(a, b, save, sm) { lvOff(); for (const v of [a, b]) if (v) { v.forceShow = false; v.sp.visible = !v.wreck; } FXS.dofGoal = 0; FXS.cine = false; for (const v of vis.values()) refreshBadge(v); refreshFog(); if (save) { camGoal = null; flyTo(save, 0.9 / sm); } }
async function navFire(u, t, n) {
  if (!R.odds(u, t)) return null; const a = V(u), b = V(t), sm = Math.min(2, spd()); S.busy = true; a.forceShow = b.forceShow = true;
  let show = cinema; if (S.phase === 'enemy' && show) { if (cineLeft > 0) cineLeft--; else show = false; } quick = !show;
  hud(); const res = R.attack(u, t, n); holdHit(b); const save = show ? navCam() : null, want = Math.atan2(b.z - a.z, b.x - a.x); refreshFog();
  if (save) { camGoal = null; FXS.cine = true; FXS.focus = b; a.sp.visible = false; lvSay(navName(u), `${u.side === 'US' ? 'Harpoon' : 'P-15 Termit'} · ${navFar(u, t)}`, u.side); flyTo({ tx: a.x, tz: a.z, dist: 27, lift: 1.2, pitchOff: 0.06, yaw: clearYaw(a.x, a.z, 27, battleYaw(a, b), [0.62, -0.62, 0.95, -0.95]) }, 0.8 / sm); await wait(1000); } else { glideTo(a.x, a.z); await wait(500); glideTo(b.x, b.z); }
  const c = Math.cos(a.yaw), s = Math.sin(a.yaw), from = (i) => new THREE.Vector3(a.x - c * a.ship.s.half * 0.35 + s * (i % 2 ? 0.45 : -0.45), a.ship.s.up + 0.5, a.z - s * a.ship.s.half * 0.35 - c * (i % 2 ? 0.45 : -0.45));
  await navVolley(res, b, from, u.side, save); everSeen.add(t.id); floatText(b.x, 4.8, b.z, navWord(res), res.killed ? 'kill' : res.dmg ? 'hit' : 'miss');
  await wait(save ? (res.killed ? 2600 : res.dmg ? 1700 : 1100) : 700); navAfter(a, b, save, sm); if (save) await wait(450);
  await navNews(t, res); S.busy = false; quick = false; return res;
}
async function navNews(t, res) {
  if (!res.killed) return; const s = R.sunk();
  if (t.side === 'US') { banner(`${t.call} is lost`, '', 2200); await wait(900); } else if (t.type === 'LS') { banner(`Landing ship sunk: ${s}`, s === NAVAL.win ? (campRun ? 'Enough to win. Every further one is missing at the beach too.' : 'The landing can no longer succeed. Five make them turn back.') : s < NAVAL.win ? `${NAVAL.win - s} more to ${campRun ? 'win' : 'stop the landing'}` : '', s === NAVAL.win ? 3600 : 2200); await wait(s === NAVAL.win ? 1600 : 700); }
}
async function navGuns(u, t) {                // the frigate's guns
  const a = V(u), b = V(t); S.busy = true; a.forceShow = b.forceShow = true; const res = R.gunfire(u, t); holdHit(b); refreshFog(); glideTo(b.x, b.z); await wait(500);
  for (let i = 0; i < 6; i++) { const sh = res.shots[i % 2], hit = sh.hit && i >= 4 - (i % 2 ? 0 : 0), e = new THREE.Vector3(b.x + (hit ? 0 : (Math.random() - 0.5) * 7), hit ? b.ship.s.up : 0.15, b.z + (hit ? 0 : (Math.random() - 0.5) * 7)), o = new THREE.Vector3(a.x + Math.cos(a.yaw) * 2.6, a.ship.s.up + 0.4, a.z + Math.sin(a.yaw) * 2.6); if (i % 2 === 0) SND.gun('tank', a.x, a.z, 0.8); NFX.tracer(o, e, 'tank', 'SU', 0.45 / spd()).then(() => { NFX.setScale(0.6); NFX.impact(e, hit ? 'hit' : 'miss'); NFX.setScale(1); SND.boom(hit ? 'hit' : 'miss', e.x, e.z); }); await wait(190); }
  await wait(500); holdHit(b, false); while (t.alive && b.mem.length > t.hp) navHurt(b, b.mem[0]); if (res.killed) makeWreck(b); floatText(b.x, 4.8, b.z, res.killed ? 'Sunk' : res.dmg ? 'Hit by gunfire' : 'Gunfire missed', res.killed ? 'kill' : res.dmg ? 'hit' : 'miss'); await wait(900); navAfter(a, b, null, 1); await navNews(t, res); S.busy = false;
}
/* the German Navy's Tornado: in low from the south, two missiles off each wing, and away */
let torGeo = null;
async function navStrike(t) {
  if (!R.strikeOdds('US', t)) return; const b = V(t), sm = Math.min(2, spd()), save = cinema ? navCam() : null; S.busy = true; S.undo = null; S.air = false; S.airAim = null; setHighlights([]); b.forceShow = true; hud(); const res = R.strike('US', t); holdHit(b); refreshFog();
  if (!torGeo) torGeo = shipMesh('tornado', 3.4).geometry; const g = new THREE.Group(), h = new THREE.Mesh(torGeo, coastMat); h.rotation.y = Math.PI / 2; h.castShadow = true; g.rotation.order = 'YXZ'; g.add(h); scene.add(g);
  const sx = b.x + (b.x > 0 ? -1 : 1) * 34, sz = b.z + 104, dx = b.x - sx, dz = b.z - sz, D = Math.hypot(dx, dz), stop = D - 52, j = jet = { g, x: sx, z: sz, ux: dx / D, uz: dz / D, d: 0, L: stop, gy: -5.5, v: 46, broken: true, bank: 0, calm: true }, at = async (d) => { while (jet === j && j.d < d) await new Promise((r) => setTimeout(r, 16)); };
  SND.radio('inbound', 'bn'); SND.gun('jet', b.x, b.z); const rel = { x: sx + j.ux * (stop - 18), z: sz + j.uz * (stop - 18) };
  if (save) { camGoal = null; FXS.cine = true; FXS.focus = b; b.sp.visible = false; lvSay('Tornado', 'Marineflieger · 4 Kormoran', 'US'); flyTo({ tx: rel.x, tz: rel.z, dist: 27, lift: 3.4, pitchOff: 0.0, yaw: battleYaw(rel, b) + 0.55 }, 0.7 / sm); } else { banner('Tornado inbound', '', 1600); glideTo(b.x, b.z); }
  await at(stop - 20); await navVolley(res, b, (i) => { const p = j.g.position; return new THREE.Vector3(p.x - j.uz * (i % 2 ? 1.2 : -1.2), Math.max(1.4, p.y - 0.5), p.z + j.ux * (i % 2 ? 1.2 : -1.2)); }, 'US', save);
  everSeen.add(t.id); floatText(b.x, 4.8, b.z, navWord(res), res.killed ? 'kill' : res.dmg ? 'hit' : 'miss'); await wait(res.killed ? 2600 : 1500); navAfter(null, b, save, sm); if (save) await wait(450); await navNews(t, res); S.busy = false;
}

/* ---- turns ---- */
async function navSide(side) {                 // the computer plays one side; ships that only sail do so together
  let a, n = 0, sail = [], cam0 = false; const all = async () => { if (sail.length) await Promise.all(sail); sail = []; for (const v of vis.values()) if (v.ship) v.forceShow = false; refreshFog(); };
  while (n++ < 200 && !G.over && (a = R.nextAction(side))) {
    if (a.kind === 'move') {
      const u = a.u, v = V(u), was = side === 'US' || seenUS.has(u); R.act(a); const now = side === 'US' || R.spotted('US').has(a.u);
      if (was || now) { if (!cam0 || side === 'US') { cam0 = true; if (side === 'US' || a.u.type === 'LS' || a.u.type === 'OSA') glideTo(v.x, v.z); } v.forceShow = v.group.visible = true; sail.push(navSail(v, a.path, side === 'SU').then(() => { if (u.offboard) { v.group.visible = v.forceShow = false; } })); if (side === 'US') await all(); else await wait(140); }
      else { const p = navSpot(a.u.r, a.u.c); v.x = p.x; v.z = p.z; v.yaw = a.u.face; placeShip(v); }
      if (a.u.offboard && side === 'SU') banner('A landing ship is ashore', `${G.landed} landed`, 1800); continue;
    }
    await all(); if (a.kind === 'fire') await navFire(a.u, a.t, a.n); else if (a.kind === 'gun') await navGuns(a.u, a.t); else if (a.kind === 'strike') await navStrike(a.t); else if (a.kind === 'radar') { R.act(a); refreshFog(); if (a.on) { glideTo(V(a.u).x, V(a.u).z); banner(`${a.u.call}: radar on`, `${seenUS.size} ships in sight`, 1400); await wait(1500); } }
    refreshHighlights(); hud();
  }
  await all(); refreshHighlights();
}
async function navEndTurn() {
  const back = navCam(); S.phase = 'enemy'; S.air = false; S.airAim = null; cineLeft = 2; S.undo = null; select(null); hud(); fastButton(true);
  R.endSide(); if (G.over) return finish(); banner('Soviet turn'); await wait(800); await navSide('SU'); if (G.over) return finish();
  R.endSide(); refreshFog(); for (const v of vis.values()) refreshBadge(v); if (G.over) return finish(); fastButton(false);
  banner(`Turn ${G.turn}`, G.turn === G.maxTurn ? 'Last turn' : ''); S.phase = 'player'; camGoal = null; flyTo(back, 0.8); hud(); refreshHighlights(); saveBattle();
  if (AUTO) { await wait(700); await navSide('US'); if (G.over) return finish(); navEndTurn(); }
}
function navFinish() {
  const s = R.score(), why = { Time: 'The rest of the fleet has landed', 'US wiped out': 'All your boats are lost', 'No missiles': 'No missiles left', 'Fleet turns back': 'The fleet turns back' }[G.over] || '';
  dropSave(campRun ? 'camp' : 'single'); pageUrl(campRun ? { camp: 1, m: G.mission.id } : { m: G.mission.id, menu: 1 }); if (campRun) { SND.radio(s.grade > 0 ? 'win' : 'lose', 'bn'); window.__result = { over: G.over, mission: G.mission.id, grade: s.grade }; campFinish(s); return; }
  window.__result = Object.assign({ over: G.over, turn: G.turn, mission: G.mission.id, diff: G.diff }, s); noteBest(G.mission.id, s.grade); SND.radio(s.grade > 0 ? 'win' : 'lose', 'bn');
  const rows = [[`Landing ships sunk (${s.sunk})`, '+' + s.landPts], ['Warships sunk', '+' + s.escPts], ['Boats surviving', '+' + s.alivePts], [`Boats lost (${s.lost})`, '−' + s.lostPts]];
  endScreen({ sea: true, win: s.grade > 0, sub: s.grade > 0 ? s.gradeName : why, text: s.grade > 0 ? (G.over === 'Fleet turns back' ? 'The fleet turns back.' : 'Too few ships are left. The landing fails.') : 'The landing goes ahead.', nums: [[s.sunk, 'landing ships sunk'], [s.lost, 'of your boats lost'], [s.landed, G.over === 'Fleet turns back' ? 'turned back' : 'landing ships got through']], rows, total: String(s.total).replace('-', '−'), plan: [] });
}
function navStart(saved) {                     // called by startGame once the ships are on the map
  navLines(); for (const v of vis.values()) { const p = navSpot(v.u.r, v.u.c); v.x = p.x; v.z = p.z; v.yaw = v.u.face; placeShip(v); while (v.u.alive && v.mem.length > v.u.hp) v.mem.shift(); }
}
function navOrders() {
  if (AUTO) return; const m = modal(`<h2>Stop the landing fleet</h2>
    <p><b>1.</b> ${campRun ? 'Sink 3 of the 9 landing ships in 12 turns to win. Each ship you sink is missing at the beach tomorrow, and boats that survive help you there. After 5 the fleet breaks off.' : 'Sink 3 of the 9 landing ships in 12 turns. Sink 5 and the fleet turns back.'}</p>
    <p><b>2.</b> Turn on the radar of one boat to find them. Hammer is closest. All your boats can then fire, but the fleet sees that boat.</p>
    <p><b>3.</b> Fire several boats at the same ship in one turn. It shoots down the first missiles, then the rest get through.</p>
    <p><b>4.</b> A boat that has fired is seen. Move it beside the coast (green): missiles hit it half as often there.</p><button class="go">Start</button>`);
  m.querySelector('.go').addEventListener('click', () => m.remove());
}
const navHow = () => `<p>Tap a boat, then a hex or a ship. Tap again to confirm.</p><h2>Hex colors</h2>${[['#f7f7ed', 'Move'], ['#59f28c', 'Move, hidden beside the coast'], ['#e8452f', 'Attack'], ['#73ccff', 'How far the boat sees']].map((k) => `<div class="key"><i style="background:${k[0]}"></i>${k[1]}</div>`).join('')}<h2>In battle</h2><p><b>Radar on</b> sees 20 km, off 6 km. A boat with its radar on is seen by the whole fleet.</p><p><b>All boats share</b> what one boat sees.</p><p><b>Firing</b> shows the boat to the fleet until your next turn. It can still move.</p><p><b>Every ship</b> can shoot at a few missiles each turn. Frigates help ships within 6 km, even from out of sight. Fire several boats at one ship.</p><p><b>Red rings</b> show where a ship was last seen.</p><p><b>Press and hold</b> a boat to see its view.</p>`;
