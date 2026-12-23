/* ============================================================
   SHIPS ON SCREEN: landing ships, hovercraft and the missile boat; the signs over the beaches. The rules are in tools/landing.js.
   A ship is one model whatever its hull points. Models: neon/coast.js, made into meshes by coastMesh (tools/world_coast.js).
   ============================================================ */
const SHIPS = {      // size: drawn larger than life like the houses. half: from the middle to the bow, in map units. up: where a round hits, and how high the badge floats
  LST: { hull: 'landing_ship', size: 2.5, half: 7.4, wake: [17, 2.2], up: 1.5, tall: 5.6 },
  HOV: { hull: 'hovercraft_su', size: 2.6, half: 3.2, wake: [11, 3], up: 1.1, tall: 3.8 },
};
const SHIP_ICON = '<path d="M23.5 24.5H44.5L41 30H27Z M31 24V18H37V24" fill="none" stroke="#121614" stroke-width="2.2" stroke-linejoin="round"/>';
const shipGeo = new Map(); let shipChar = null;
function shipMesh(name, size) {
  const k = name + size; if (!shipGeo.has(k)) { const m = coastMesh([[name, 0, 0, 0, size, 0]]); scene.remove(m); shipGeo.set(k, m.geometry); }
  const m = new THREE.Mesh(shipGeo.get(k), coastMat); m.castShadow = m.receiveShadow = true; return m;
}
/* called by makeVis: v.mem gets one stand-in per hull point, so rounds have places to land */
function makeShip(v) {
  const s = SHIPS[v.u.type]; v.body.rotation.order = 'YXZ'; v.ship = { s, hull: shipMesh(s.hull, s.size), door: null, wake: wakeMesh(...s.wake), move: null, sink: 0, bob: v.u.id * 1.7 };
  v.body.add(v.ship.hull, v.ship.wake);
  for (let i = 0; i < v.u.hp; i++) v.mem.push({ i, g: new THREE.Group(), hull: { userData: {} }, turret: null, ox: 0, oz: ((i + 0.5) / v.u.ty.n - 0.5) * s.half * 1.3, yaw: Math.PI / 2, kick: 0, jx: 0, jz: 0 });
}
/* where a ship lies: in the middle of its hex, or with the bow on the sand */
function shipSpot(u) {
  const c = spotOf(u.r, u.c); if (u.state === 'sea') return { x: c.x, z: c.z };
  const s = SHIPS[u.type]; let x = c.x; for (const v of vis.values()) if (v.ship && v.wreck && !v.ship.gone && v.u !== u && Math.abs(v.x - x) < 5) x += v.x > x ? -5.5 : 5.5;      // beside a wreck, not through it
  const z = shoreZ(x) - s.half - (u.due > G.turn && u.state === 'beach' && S.phase !== 'player' ? 4 : u.due > G.turn ? 4 : 0); return { x, z: Math.max(c.z - 9, Math.min(c.z + 9, z)) };
}
function placeShip(v) {
  const q = v.ship, u = v.u, tm = U.uTime.value; v.group.position.set(v.x, 0, v.z); v.berm.visible = false;
  const sea = u.state === 'sea' || !!q.move, run = q.move ? 1 : u.state === 'sea' ? 0.55 : 0, sw = v.wreck ? 0 : sea ? 1 : 0.25;
  v.body.position.set(0, Math.sin(tm * 0.9 + q.bob) * 0.05 * sw - q.sink * 2.4, 0); v.body.rotation.set(Math.sin(tm * 0.7 + q.bob) * 0.012 * sw - q.sink * 0.22, Math.PI / 2 - v.yaw, Math.sin(tm * 0.55 + q.bob * 2) * 0.03 * sw + q.sink * 0.35);
  q.wake.visible = !v.wreck && run > 0; if (q.move && q.move.back) q.wake.visible = false;
  const open = !v.wreck && !q.move && (u.state === 'empty' || (u.state === 'beach' && u.due <= G.turn)) && u.type === 'LST'; if (open && !q.door) { q.door = shipMesh('landing_ship_door', q.s.size); v.body.add(q.door); } if (q.door) q.door.visible = open;
}
function shipTo(v, x, z, secs, back) { return new Promise((done) => { v.ship.move = { x0: v.x, z0: v.z, x, z, t: 0, secs, back, done }; }); }
function tickShips(dt) {
  tickSinking(dt);
  for (const v of vis.values()) {
    if (!v.ship) continue; const q = v.ship, m = q.move;
    if (m) {
      m.t = Math.min(1, m.t + dt * spd() / m.secs); const k = m.back ? m.t * m.t : m.t * (2 - m.t); v.x = m.x0 + (m.x - m.x0) * k; v.z = m.z0 + (m.z - m.z0) * k;
      if (m.t >= 1) { q.move = null; m.done(); }
    }
    if (v.wreck && !q.gone && q.at !== undefined && v.u.state === 'sea') { const t = U.uTime.value - q.at; if (t > 9) q.sink = Math.min(1, (t - 9) / 14); if (q.sink >= 1) { q.gone = true; q.hull.visible = false; } }      // out at sea a wreck goes under, on the beach it stays
    if (v.group.visible && !q.gone) placeShip(v);
  }
  for (const v of vis.values()) if (v.swimWake) { const t = terrAt(v.u.r, v.u.c), on = v.group.visible && v.u.alive && t && t.sea && !v.wreck; for (const w of v.swimWake) w.m.visible = on && v.mem.includes(w.q) && w.q.g.visible && cam.dist < 110; }
}
const sinking = [];                          // carriers hit on the way in
function tickSinking(dt) {
  for (let i = sinking.length - 1; i >= 0; i--) { const s = sinking[i]; s.t += dt * spd(); const k = Math.max(0, (s.t - 3) / 6); if (k > 0.35 && s.fire) { s.fire.stop(); s.fire = null; } s.g.position.y = s.y - k * k * 1.5; s.g.rotation.z -= dt * 0.05 * k; if (k >= 1) { scene.remove(s.g); sinking.splice(i, 1); } }
}
/* carriers that swim ashore draw a small wake */
function swimWakes(v) {
  if (!SEA || v.ship || v.air) return; const t = terrAt(v.u.r, v.u.c); if (!t || !t.sea) return;
  if (!v.swimWake) v.swimWake = v.mem.map((q) => { const m = wakeMesh(2.6, 0.9); m.position.set(-1.5, 0.45, 0); m.rotation.y = Math.PI / 2; const g = new THREE.Group(); g.add(m); q.g.add(g); return { m, q }; });
}
/* a hull point is lost: fire on deck */
function shipHurt(v, m, quiet) {
  const i = v.mem.indexOf(m); if (i < 0) return; v.mem.splice(i, 1); if (quiet || !v.group.visible) return;
  const live = emitters.filter((e) => e.kind === 'wreck'); if (live.length > 9) live[0].until = 0;
  emitters.push({ kind: 'wreck', v, fire: NFX.burn({ x: v.x + m.ox, y: v.ship.s.up + 0.4, z: v.z + m.oz }), until: U.uTime.value + 40 });
}
function sinkShip(v, quiet) {
  const q = v.ship; v.wreck = true; v.sp.visible = false; q.wake.visible = false; if (q.door) q.door.visible = false; if (q.move) { q.move.done(); q.move = null; }
  while (v.mem.length) shipHurt(v, v.mem[0], true);
  if (quiet && v.u.state === 'sea') { q.gone = true; q.hull.visible = false; return; }
  if (!quiet && v.group.visible) for (const f of [-0.5, 0.05, 0.55]) { const p = { x: v.x, y: q.s.up, z: v.z + f * q.s.half }; NFX.setScale(1); NFX.impact(p, 'kill'); emitters.push({ kind: 'wreck', v, fire: NFX.burn(p), until: U.uTime.value + (v.u.state === 'sea' ? 13 : 60) }); }
  if (v.u.type === 'LST') { v.body.remove(q.hull); q.hull = shipMesh('landing_ship_wreck', q.s.size); v.body.add(q.hull); }
  else { if (!shipChar) { shipChar = coastMat.clone(); shipChar.onBeforeCompile = coastMat.onBeforeCompile; shipChar.color.set(0x37322d); } q.hull.material = shipChar; q.sink = 0.12; }
  q.at = U.uTime.value; placeShip(v);
}
const aboardText = (u) => { const l = R.LAND.load(u); return l.length ? l.map((x) => x.ty.label).filter((t, i, a) => a.indexOf(t) === i).map((t) => { const n = l.filter((x) => x.ty.label === t).length; return n > 1 ? `${n} platoons of ${t}` : t; }).join(', ') : ''; };
const whenText = (k) => (k <= 0 ? 'when you end this turn' : k === 1 ? 'next turn' : `in ${k} turns`);
const shipText = (u) => u.state === 'empty' ? 'Empty. It leaves on their next turn.' : `<b>Aboard:</b> ${aboardText(u)}. Lands ${whenText(u.due - G.turn)}.`;

/* ---- signs over the beaches: how many ships, and when ---- */
const beachTags = [];
function startBeaches() {                      // called by startGame
  beachTags.length = 0; for (const s of sinking) { if (s.fire) s.fire.stop(); scene.remove(s.g); } sinking.length = 0; if (boat) { scene.remove(boat); boat = null; } if (!G.landing) return;
  for (const b of G.landing.beaches) { spotTag('beach', b.name, b.name, [{ r: b.at[0], c: b.at[1] }], '#e8e2d0'); const t = spotTags[spotTags.length - 1]; t.p.y = 0.6; beachTags.push({ t, b }); }
  if (G.strikes.US.includes('BOAT') || (G.mission.events || []).some((e) => (e.do || []).some((a) => a.strike === 'BOAT'))) { boat = shipMesh('patrol_boat', 2.2); boat.position.set(84, 0, -41); boat.rotation.y = 2.2; scene.add(boat); }
  updateBeaches();
}
let boat = null;
const beachNext = (b) => { const l = G.units.filter((u) => u.ty.ship && u.alive && !u.escaped && u.state !== 'empty' && u.beach === b.name && u.due >= G.turn), due = Math.min(...l.map((u) => u.due)); return l.length ? { due, n: l.filter((u) => u.due === due).length } : null; };
function updateBeaches() {                     // called by hud()
  if (!G || !G.landing) return;
  for (const { t, b } of beachTags) {
    const x = beachNext(b), k = x ? x.due - G.turn : 0; t.el.style.visibility = x ? 'visible' : 'hidden'; if (!x) continue;
    t.el.textContent = `${b.name}: ${x.n} ship${x.n > 1 ? 's' : ''} ${k <= 0 ? 'this turn' : k === 1 ? 'next turn' : `in ${k} turns`}`; t.el.style.setProperty('--oc', k <= 0 ? '#ff4a33' : k === 1 ? '#ffb04a' : '#e8e2d0');
  }
}
const beachHexes = () => (G && G.landing ? G.landing.beaches.filter((b) => { const x = beachNext(b); return x && x.due <= G.turn; }).map((b) => ({ r: b.land[0], c: b.land[1], col: [1, 0.35, 0.2, 0.95], ring: true })) : []);

/* ---- the fleet's part of the Soviet turn ---- */
async function playFleet() {
  if (!G.landing) return; const old = new Map(G.units.filter((u) => u.ty.ship).map((u) => [u.id, { x: V(u).x, z: V(u).z }])), ev = R.LAND.sail(); for (const e of ev) if (e.kind === 'land') for (const u of e.units) V(u).below = true; refreshFog(); if (!ev.length) return;
  const go = [], seen = []; let near = null;
  for (const e of ev) {
    const v = V(e.u); if (e.kind === 'leave') { v.group.visible = old.has(e.u.id) && everSeen.has(e.u.id); if (v.group.visible) go.push(shipTo(v, v.x, v.z - 46, 3.4, true).then(() => { v.group.visible = false; })); continue; }
    if (e.kind !== 'sail' && e.kind !== 'beach') continue;
    const to = shipSpot(e.u), was = e.fresh || e.from.r < -13 ? { x: to.x, z: to.z - 26 } : old.get(e.u.id); v.x = was.x; v.z = was.z; v.wreck || placeShip(v);
    if (!v.group.visible) { v.x = to.x; v.z = to.z; continue; } everSeen.add(e.u.id); seen.push([v, to]); if (e.kind === 'beach' || !near) near = to;
    go.push(shipTo(v, to.x, to.z, e.kind === 'beach' ? 2.6 : 3));
  }
  if (near) { glideTo(near.x, near.z - 3); if (seen.length) banner('Landing ships', `${seen.length} in sight`, 2200); SND.gun('jet', near.x, near.z, 0.25); }
  if (go.length) await Promise.race([Promise.all(go), wait(4200)]);
  for (const v of vis.values()) if (v.ship && !v.wreck && !v.u.offboard) { if (v.ship.move) { v.ship.move.done(); v.ship.move = null; } const p = shipSpot(v.u); v.x = p.x; v.z = p.z; placeShip(v); }
  for (const e of ev) if (e.kind === 'beach' && e.held && V(e.u).group.visible) { const v = V(e.u); floatText(v.x, 4, v.z, 'Held by the obstacles', 'amb'); }
  for (const e of ev.filter((e) => e.kind === 'land')) {
    const s = V(e.u), b = e.u.beach; refreshFog(); const show = e.units.some((u) => seenUS.has(u)) || s.group.visible;
    if (show) { glideTo(s.x, s.z - 2); banner(`Landing: ${b}`, countOf(e.units), 2400); }
    await Promise.all(e.units.map(async (u, i) => {
      const v = V(u); if (i && show) await wait(1500); v.below = false; v.x = s.x + (i - 0.5) * 0.5; v.z = s.z + s.ship.s.half + 0.3; v.yaw = v.fYaw = u.face = Math.PI / 2; v.halt = true; v.mem.forEach((m, k) => { m.ox = 0; m.oz = -k * 1.6; m.yaw = Math.PI / 2; }); v.bermKey = '';
      if (!show) { v.halt = false; const p = spotOf(u.r, u.c); v.x = p.x; v.z = p.z; placeVis(v); refreshBadge(v); return; }
      v.group.visible = v.forceShow = true; placeVis(v); await animateMove(u, [{ r: e.u.r, c: e.u.c }, { r: u.r, c: u.c }]); v.forceShow = false; if (V(u) === v) refreshBadge(v);
    }));
    await wait(show ? 500 : 0);
  }
  camGoal = null; refreshFog(); for (const v of vis.values()) refreshBadge(v); updateBeaches();
}
/* two missiles from the boat outside the harbor */
async function doBoatStrike(side, tgt) {
  const b = V(tgt), sm = Math.min(2, spd()); S.busy = true; S.air = false; S.airAim = null; b.forceShow = true; refreshFog(); const res = R.strike(side, tgt); hud();
  const save = cinema ? { yaw: cam.yaw, pitchOff: cam.pitchOff, dist: cam.dist, tx: cam.tx, tz: cam.tz } : null, from = boat ? boat.position : { x: 84, z: -41 };
  if (!save) banner('Harpoon missiles', `At the ${tgt.ty.label.toLowerCase()}`, 1800); else lvSay('Missile boat Sehested', 'Harpoon \u00b7 ' + lvFar(from, b)); SND.radio('inbound', 'bn');
  if (save) { camGoal = null; FXS.cine = true; FXS.focus = b; b.sp.visible = false; flyTo({ tx: from.x, tz: from.z, dist: 30, lift: 1.5, pitchOff: 0.05, yaw: battleYaw(from, b) + 0.5 }, 0.8 / sm); await wait(1100); } else glideTo(b.x, b.z);
  const fly = res.shots.map(async (sh, i) => {
    await wait(i * 650); const pa = new THREE.Vector3(from.x + (i - 0.5) * 0.6, 1.6, from.z), m = b.mem[i % Math.max(1, b.mem.length)] || { oz: 0 }, pb = new THREE.Vector3(b.x + (sh.hit ? 0 : (i ? 1 : -1) * 4), sh.hit ? b.ship.s.up : 0.2, b.z + m.oz + (sh.hit ? 0 : 5));
    NFX.muzzle(pa, { x: 0, y: 0.7, z: -0.7 }, 'missile'); SND.gun('missile', pa.x, pa.z); const fl = shot(pa, pb, 'missile', side);
    if (!i && save) { await wait(420); lvTarget(b); flyTo({ tx: b.x, tz: b.z, dist: 34, lift: 1, pitchOff: 0.06, yaw: battleYaw(from, b) + 0.35 }, 0.5 / sm); }
    await fl; NFX.setScale(1); NFX.impact(pb, sh.hit ? 'kill' : 'miss'); SND.boom(sh.hit ? 'kill' : 'miss', pb.x, pb.z); if (sh.hit) onImpact(pb, { killed: sh.kill, hit: true }, b, false); return sh;
  });
  await Promise.all(fly); everSeen.add(tgt.id); while (b.mem.length > tgt.hp) shipHurt(b, b.mem[0]); if (res.killed) makeWreck(b);
  floatText(b.x, 4.5, b.z, shipWord(tgt, res), res.killed ? 'kill' : res.dmg ? 'hit' : 'miss'); await wait(res.killed ? 2600 : 1500);
  lvOff(); b.forceShow = false; b.sp.visible = !b.wreck; FXS.dofGoal = 0; FXS.cine = false; for (const v of vis.values()) refreshBadge(v); refreshFog(); if (save) { camGoal = null; flyTo(save, 0.9 / sm); await wait(500); }
  S.busy = false; return res;
}
const shipWord = (u, res) => res.killed ? `Sunk${u.drowned ? `, ${u.drowned} platoon${u.drowned > 1 ? 's' : ''} lost` : ''}` : res.dmg ? `Hit, hull ${u.hp} of ${u.ty.n}` : res.hit || res.hits ? 'Hit, still afloat' : 'Missed';
/* the battle camera and the orders before turn 1 */
function landingOrders() {
  const t = G.tasks.find((x) => x.state === 'open'), m = modal(`<h2>They come by sea</h2>
    <p><b>1.</b> A sign over each beach shows how many ships land, and when.</p>
    <p><b>2.</b> Sink a ship and everyone aboard is lost with it. Tanks and TOW teams do it best.</p>
    <p><b>3.</b> A platoon that has just landed cannot shoot until its next turn. Hit it then.</p>
    <p><b>4.</b> The missile boat strikes one ship in sight.</p>
    ${t ? `<p><b>${t.name}</b> (yellow), hold to turn ${t.by}: ${t.win}</p>` : ''}<button class="go">Start</button>`);
  m.querySelector('.go').addEventListener('click', () => m.remove());
}
