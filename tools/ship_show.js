/* ============================================================
   SHIPS ON SCREEN: landing ships, hovercraft and the missile boat; the signs over the beaches. The rules are in tools/landing.js.
   A ship is one model whatever its hull points. Models: neon/coast.js, made into meshes by coastMesh (tools/world_coast.js).
   ============================================================ */
const SHIPS = {      // size: drawn larger than life like the houses. half: from the middle to the bow, in map units. up: where a round hits, and how high the badge floats
  LST: { hull: 'landing_ship', size: 2.5, half: 7.4, wake: [17, 2.2], up: 1.5, tall: 5.6 },
  HOV: { hull: 'hovercraft_su', size: 2.6, half: 3.2, wake: [11, 3], up: 1.1, tall: 3.8 },
  FERRY: { hull: 'ferry', size: 1.9, half: 9, wake: [20, 3.2], up: 2, tall: 7 },
};
const SHIP_ICON = '<path d="M23.5 24.5H44.5L41 30H27Z M31 24V18H37V24" fill="none" stroke="#121614" stroke-width="2.2" stroke-linejoin="round"/>';
const shipGeo = new Map(); let shipChar = null;
function shipMesh(name, size) {
  const k = name + size; if (!shipGeo.has(k)) { const m = coastMesh([[name, 0, 0, 0, size, 0]]); scene.remove(m); shipGeo.set(k, m.geometry); }
  const m = new THREE.Mesh(shipGeo.get(k), coastMat); m.castShadow = m.receiveShadow = true; return m;
}
const bow = (v, d) => (v.u.ty.ferry || v.u.ty.naval ? { x: v.x + Math.cos(v.yaw) * d, z: v.z + Math.sin(v.yaw) * d } : { x: v.x, z: v.z + d });      // a point on the ship, d in front of its middle
/* called by makeVis: v.mem gets one stand-in per hull point, so rounds have places to land */
function makeShip(v) {
  const s = SHIPS[v.u.type]; v.body.rotation.order = 'YXZ'; v.ship = { s, hull: shipMesh(s.other && v.u.id % 2 ? s.other : s.hull, s.size), door: null, wake: wakeMesh(...s.wake), move: null, sink: 0, bob: v.u.id * 1.7 };
  v.body.add(v.ship.hull, v.ship.wake);
  for (let i = 0; i < v.u.hp; i++) v.mem.push({ i, g: new THREE.Group(), hull: { userData: {} }, turret: null, ox: 0, oz: ((i + 0.5) / v.u.ty.n - 0.5) * s.half * 1.3, yaw: Math.PI / 2, kick: 0, jx: 0, jz: 0 });
}
/* where a ship lies: in the middle of its hex, or with the bow on the sand */
function shipSpot(u) {
  const c = spotOf(u.r, u.c); if (u.state === 'sea') return { x: c.x, z: c.z }; if (u.ty.ferry) return { x: FERRY_AT.x + FERRY_AT.ox * 11.4, z: FERRY_AT.z + FERRY_AT.oz * 11.4 };
  const s = SHIPS[u.type]; let x = c.x; for (const v of vis.values()) if (v.ship && v.wreck && !v.ship.gone && v.u !== u && Math.abs(v.x - x) < 5) x += v.x > x ? -5.5 : 5.5;      // beside a wreck, not through it
  const z = shoreZ(x) - s.half - (u.due > G.turn && u.state === 'beach' && S.phase !== 'player' ? 4 : u.due > G.turn ? 4 : 0); return { x, z: Math.max(c.z - 9, Math.min(c.z + 9, z)) };
}
function placeShip(v) {
  if (v.u.ty.naval) { placeNaval(v); return; }
  const q = v.ship, u = v.u, tm = U.uTime.value; if (u.ty.ferry) { if (!q.move) v.yaw = u.state === 'sea' ? Math.PI / 2 : Math.atan2(FERRY_AT.oz, FERRY_AT.ox); v.mem.forEach((m) => { const p = bow(v, ((m.i + 0.5) / u.ty.n - 0.5) * q.s.half * 1.3); m.ox = p.x - v.x; m.oz = p.z - v.z; }); } v.group.position.set(v.x, 0, v.z); v.berm.visible = false;
  const sea = u.state === 'sea' || !!q.move, run = q.move ? 1 : u.state === 'sea' ? 0.55 : 0, sw = v.wreck ? 0 : sea ? 1 : 0.25;
  v.body.position.set(0, Math.sin(tm * 0.9 + q.bob) * 0.05 * sw - q.sink * 2.4, 0); v.body.rotation.set(Math.sin(tm * 0.7 + q.bob) * 0.012 * sw - q.sink * 0.22, Math.PI / 2 - v.yaw, Math.sin(tm * 0.55 + q.bob * 2) * 0.03 * sw + q.sink * 0.35);
  q.wake.visible = !v.wreck && run > 0; if (q.move && q.move.back) q.wake.visible = false;
  const open = !v.wreck && !q.move && (u.state === 'empty' || (u.state === 'beach' && u.due <= G.turn)) && u.type === 'LST'; if (open && !q.door) { q.door = shipMesh('landing_ship_door', q.s.size); v.body.add(q.door); } if (q.door) q.door.visible = open;
}
function shipTo(v, x, z, secs, back, yaw) { return new Promise((done) => { v.ship.move = { x0: v.x, z0: v.z, x, z, t: 0, secs, back, done, y0: v.yaw, yaw }; }); }
function tickShips(dt) {
  if (naval()) navFrame(dt);
  tickSinking(dt);
  for (const v of vis.values()) {
    if (!v.ship) continue; const q = v.ship, m = q.move; if (v.u.ty.naval) navTick(v, dt);
    if (m) {
      m.t = Math.min(1, m.t + dt * spd() / m.secs); const k = m.back ? m.t * m.t : m.t * (2 - m.t); v.x = m.x0 + (m.x - m.x0) * k; v.z = m.z0 + (m.z - m.z0) * k; if (m.yaw !== undefined) v.yaw = m.y0 + (m.yaw - m.y0) * Math.min(1, Math.max(0, k * 1.6 - 0.6));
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
  if (!quiet && v.group.visible) for (const f of [-0.5, 0.05, 0.55]) { const p = { y: q.s.wreck ? 0.35 : q.s.up, ...bow(v, f * q.s.half) }; NFX.setScale(1); NFX.impact(p, 'kill'); emitters.push({ kind: 'wreck', v, fire: NFX.burn(p), until: U.uTime.value + (v.u.state === 'sea' ? 13 : 60) }); }
  const wreck = v.u.type === 'LST' ? 'landing_ship_wreck' : q.s.wreck;
  if (wreck) { v.body.remove(q.hull); q.hull = shipMesh(wreck, q.s.size); v.body.add(q.hull); if (q.s.wreck) q.sink = 0.05; }
  else { if (!shipChar) { shipChar = coastMat.clone(); shipChar.onBeforeCompile = coastMat.onBeforeCompile; shipChar.color.set(0x37322d); } q.hull.material = shipChar; q.sink = 0.12; }
  q.at = U.uTime.value; placeShip(v);
}
const aboardText = (u) => { const l = R.LAND.load(u); return l.length ? l.map((x) => x.ty.label).filter((t, i, a) => a.indexOf(t) === i).map((t) => { const n = l.filter((x) => x.ty.label === t).length; return n > 1 ? `${n} platoons of ${t}` : t; }).join(', ') : ''; };
const whenText = (k) => (k <= 0 ? 'when you end this turn' : k === 1 ? 'next turn' : `in ${k} turns`);
const shipText = (u) => u.state === 'empty' ? 'Empty. It leaves on their next turn.' : `<b>Aboard:</b> ${aboardText(u)}. Lands ${whenText(u.due - G.turn)}.`;

/* ---- signs over the beaches: how many ships, and when ---- */
const beachTags = [];
function startBeaches() {                      // called by startGame
  beachTags.length = 0; for (const s of sinking) { if (s.fire) s.fire.stop(); scene.remove(s.g); } sinking.length = 0; if (boat) { scene.remove(boat); boat = null; } if (berth) { scene.remove(berth.ok, berth.bad); berth = null; } for (const w of oldWrecks) scene.remove(w); oldWrecks.length = 0; if (!G.landing) return;
  for (const c of G.mission.landing.wrecks || []) { const x = spotOf(-5, c).x + 3, m = shipMesh('landing_ship_wreck', 2.5); m.position.set(x, -0.35, shoreZ(x) - 5.4); m.rotation.set(0.03, 0.22, 0.06); scene.add(m); oldWrecks.push(m); }
  if (G.landing.ferry) { berth = berthMeshes(); scene.add(berth.ok, berth.bad); showBerth(); spotTag('beach', 'ferry', 'Ferry', [{ r: G.landing.ferry.land[0], c: G.landing.ferry.land[1] }], '#e8e2d0'); const t = spotTags[spotTags.length - 1]; t.p.set(FERRY_AT.x, 1.2, FERRY_AT.z); beachTags.push({ t, ferry: true }); }
  for (const b of G.landing.beaches) { spotTag('beach', b.name, b.name, [{ r: b.at[0], c: b.at[1] }], '#e8e2d0'); const t = spotTags[spotTags.length - 1]; t.p.y = 0.6; beachTags.push({ t, b }); }
  if (G.strikes.US.includes('BOAT') || (G.mission.events || []).some((e) => (e.do || []).some((a) => a.strike === 'BOAT'))) { boat = shipMesh('patrol_boat', 2.2); if (G.landing.ferry) { boat.position.set(99, 0, -20); boat.rotation.y = 2.7; } else { boat.position.set(84, 0, -41); boat.rotation.y = 2.2; } scene.add(boat); }
  updateBeaches();
}
let boat = null, berth = null; const oldWrecks = [];
function showBerth() { const cut = G.landing.ferry.cut; berth.ok.visible = !cut; berth.bad.visible = cut; }
const beachNext = (b) => { const l = G.units.filter((u) => u.ty.ship && u.alive && !u.escaped && u.state !== 'empty' && u.beach === b.name && u.due >= G.turn), due = Math.min(...l.map((u) => u.due)); return l.length ? { due, n: l.filter((u) => u.due === due).length } : null; };
function updateBeaches() {                     // called by hud()
  gQuay.style.display = 'none'; if (!G || !G.landing) return;
  gQuay.style.display = S.phase === 'player' && R.LAND.canBlow() ? 'block' : 'none'; gQuay.disabled = S.busy; gQuay.style.top = `calc(env(safe-area-inset-top,0px) + ${G.strikes.US.length ? 164 : 112}px)`;
  for (const { t, b, ferry } of beachTags) {
    if (ferry) {
      const f = G.units.find((u) => u.ty.ferry && u.alive && !u.escaped && u.state !== 'empty'), k = f ? f.due - G.turn : R.LAND.quayOpen() ? G.landing.ferry.next + 1 - G.turn : -1; t.el.style.visibility = f || (k >= 0 && G.turn + k <= G.maxTurn) ? 'visible' : 'hidden';
      t.el.textContent = `Ferry: 3 tank platoons ${k <= 0 ? 'this turn' : k === 1 ? 'next turn' : `in ${k} turns`}`; t.el.style.setProperty('--oc', k <= 0 ? '#ff4a33' : '#ffb04a'); continue;
    }
    const x = beachNext(b), k = x ? x.due - G.turn : 0; t.el.style.visibility = x ? 'visible' : 'hidden'; if (!x) continue;
    t.el.textContent = `${b.name}: ${x.n} ship${x.n > 1 ? 's' : ''} ${k <= 0 ? 'this turn' : k === 1 ? 'next turn' : `in ${k} turns`}`; t.el.style.setProperty('--oc', k <= 0 ? '#ff4a33' : k === 1 ? '#ffb04a' : '#e8e2d0');
  }
}
const beachHexes = () => (G && G.landing ? G.landing.beaches.filter((b) => { const x = beachNext(b); return x && x.due <= G.turn; }).map((b) => ({ r: b.land[0], c: b.land[1], col: [1, 0.35, 0.2, 0.95], ring: true })) : []);

/* ---- the fleet's part of the Soviet turn ---- */
async function playFleet() {
  if (!G.landing) return; const old = new Map(G.units.filter((u) => u.ty.ship).map((u) => [u.id, { x: V(u).x, z: V(u).z }])), ev = R.LAND.sail(); for (const u of G.units) if (!vis.has(u.id)) makeVis(u); for (const e of ev) if (e.kind === 'land') for (const u of e.units) V(u).below = true; refreshFog(); if (!ev.length) return;
  const go = [], seen = []; let near = null, ferry = false, turned = false;
  for (const e of ev) {
    const v = V(e.u); if (e.kind === 'leave') { v.group.visible = old.has(e.u.id) && everSeen.has(e.u.id); if (e.back && v.group.visible) { floatText(v.x, 6, v.z, 'Turning back', 'amb'); turned = true; } if (v.group.visible) go.push((e.u.ty.ferry ? shipTo(v, v.x + 34, v.z - 34, 4, false, -0.8) : shipTo(v, v.x, v.z - 46, 3.4, true)).then(() => { v.group.visible = false; })); continue; }
    if (e.kind !== 'sail' && e.kind !== 'beach') continue;
    const to = shipSpot(e.u), was = e.fresh || e.from.r < -13 ? { x: to.x, z: to.z - 26 } : old.get(e.u.id); v.x = was.x; v.z = was.z; v.wreck || placeShip(v);
    if (!v.group.visible) { v.x = to.x; v.z = to.z; continue; } everSeen.add(e.u.id); seen.push([v, to]); if (e.u.ty.ferry && e.fresh) { ferry = true; near = to; } if (!ferry && (e.kind === 'beach' || !near)) near = to;
    go.push(shipTo(v, to.x, to.z, e.u.ty.ferry && e.kind === 'beach' ? 3.8 : e.kind === 'beach' ? 2.6 : 3, false, e.u.ty.ferry && e.kind === 'beach' ? Math.atan2(FERRY_AT.oz, FERRY_AT.ox) : undefined));
  }
  if (near) { glideTo(near.x, near.z - 3); if (ferry) { banner('Ferry', 'It brings 3 tank platoons to the harbor next turn', 3200); } else if (seen.length) banner('Landing ships', `${seen.length} in sight`, 2200); SND.gun('jet', near.x, near.z, 0.25); }
  if (go.length) await Promise.race([Promise.all(go), wait(4200)]); if (ferry || turned) await wait(900);
  for (const v of vis.values()) if (v.ship && !v.wreck && !v.u.offboard) { if (v.ship.move) { v.ship.move.done(); v.ship.move = null; } const p = shipSpot(v.u); v.x = p.x; v.z = p.z; placeShip(v); }
  for (const e of ev) if (e.kind === 'beach' && e.held && V(e.u).group.visible) { const v = V(e.u); floatText(v.x, 4, v.z, 'Held by the obstacles', 'amb'); }
  for (const e of ev.filter((e) => e.kind === 'land')) {
    const s = V(e.u), b = e.u.beach; refreshFog(); const show = e.units.some((u) => seenUS.has(u)) || s.group.visible;
    if (show) { glideTo(s.x, s.z - 2); banner(e.u.ty.ferry ? 'The ferry unloads' : `Landing: ${b}`, countOf(e.units), 2400); }
    await Promise.all(e.units.map(async (u, i) => {
      const v = V(u); if (i && show) await wait(1500); v.below = false; const fy = e.u.ty.ferry, dx = fy ? -FERRY_AT.ox : 0, dz = fy ? -FERRY_AT.oz : 1; if (fy) { v.x = FERRY_AT.x + FERRY_AT.ox * 1.9; v.z = FERRY_AT.z + FERRY_AT.oz * 1.9; } else { v.x = s.x + (i - 0.5) * 0.5; v.z = s.z + s.ship.s.half + 0.3; } v.yaw = v.fYaw = u.face = Math.atan2(dz, dx); v.halt = true; v.mem.forEach((m, k) => { m.ox = -dx * k * 1.6; m.oz = -dz * k * 1.6; m.yaw = v.yaw; }); v.bermKey = '';
      if (!show) { v.halt = false; const p = spotOf(u.r, u.c); v.x = p.x; v.z = p.z; placeVis(v); refreshBadge(v); return; }
      v.group.visible = v.forceShow = true; placeVis(v); await animateMove(u, [{ r: e.u.r, c: e.u.c }, { r: u.r, c: u.c }]); v.forceShow = false; if (V(u) === v) refreshBadge(v);
    }));
    await wait(show ? 500 : 0);
  }
  camGoal = null; refreshFog(); for (const v of vis.values()) refreshBadge(v); updateBeaches();
}
/* two missiles from the boat outside the harbor */
async function doBoatStrike(side, tgt) {
  const b = V(tgt), sm = Math.min(2, spd()); S.busy = true; S.air = false; S.airAim = null; b.forceShow = true; refreshFog(); const res = R.strike(side, tgt); holdHit(b); hud();
  const save = cinema ? { yaw: cam.yaw, pitchOff: cam.pitchOff, dist: cam.dist, tx: cam.tx, tz: cam.tz } : null, from = boat ? boat.position : { x: 84, z: -41 };
  if (!save) banner('Harpoon missiles', `At the ${tgt.ty.label.toLowerCase()}`, 1800); else lvSay('Missile boat ' + ((G.mission.boats || [])[G.strikes.US.length] || 'Sehested'), 'Harpoon \u00b7 ' + lvFar(from, b), 'US'); SND.radio('inbound', 'bn');
  if (save) { camGoal = null; FXS.cine = true; FXS.focus = b; b.sp.visible = false; flyTo({ tx: from.x, tz: from.z, dist: 30, lift: 1.5, pitchOff: 0.05, yaw: battleYaw(from, b) + 0.5 }, 0.8 / sm); await wait(1100); } else glideTo(b.x, b.z);
  const fly = res.shots.map(async (sh, i) => {
    await wait(i * 650); const pa = new THREE.Vector3(from.x + (i - 0.5) * 0.6, 1.6, from.z), m = b.mem[i % Math.max(1, b.mem.length)] || { oz: 0 }, pb = new THREE.Vector3(b.x + (sh.hit ? 0 : (i ? 1 : -1) * 4), sh.hit ? b.ship.s.up : 0.2, b.z + m.oz + (sh.hit ? 0 : 5));
    NFX.muzzle(pa, { x: 0, y: 0.7, z: -0.7 }, 'missile'); SND.gun('missile', pa.x, pa.z); const fl = shot(pa, pb, 'missile', side);
    if (!i && save) { await wait(420); lvTarget(b); flyTo({ tx: b.x, tz: b.z, dist: 34, lift: 1, pitchOff: 0.06, yaw: battleYaw(from, b) + 0.35 }, 0.5 / sm); }
    await fl; NFX.setScale(1); NFX.impact(pb, sh.hit ? 'kill' : 'miss'); SND.boom(sh.hit ? 'kill' : 'miss', pb.x, pb.z); if (sh.hit) onImpact(pb, { killed: sh.kill, hit: true }, b, false); return sh;
  });
  await Promise.all(fly); holdHit(b, false); everSeen.add(tgt.id); while (b.mem.length > tgt.hp) shipHurt(b, b.mem[0]); if (res.killed) makeWreck(b);
  floatText(b.x, 4.5, b.z, shipWord(tgt, res), res.killed ? 'kill' : res.dmg ? 'hit' : 'miss'); await wait(res.killed ? 2600 : 1500);
  lvOff(); b.forceShow = false; b.sp.visible = !b.wreck; FXS.dofGoal = 0; FXS.cine = false; for (const v of vis.values()) refreshBadge(v); refreshFog(); if (save) { camGoal = null; flyTo(save, 0.9 / sm); await wait(500); }
  S.busy = false; return res;
}
const shipWord = (u, res) => res.killed ? `Sunk${u.drowned ? `, ${u.drowned} platoon${u.drowned > 1 ? 's' : ''} lost` : ''}` : res.dmg ? `Hit, hull ${u.hp} of ${u.ty.n}` : res.hit || res.hits ? 'Hit, still afloat' : 'Missed';
/* ---- blowing up the quay ---- */
const gQuay = document.createElement('button'); gQuay.id = 'gQuay'; gQuay.textContent = 'Blow up the quay'; document.body.append(gQuay);
{ const s = document.createElement('style'); s.textContent = '#gQuay { z-index:2; position:fixed; left:12px; min-height:44px; padding:0 14px; border-radius:3px; border:2px solid var(--af-olive-dk); background:var(--af-paper-hi); color:var(--af-ink); font:800 14px/1 -apple-system,system-ui,sans-serif; display:none; } #gQuay:disabled { opacity:.55; } body.lvc #gQuay { visibility:hidden; }'; document.head.append(s); }
gQuay.addEventListener('click', () => {
  if (S.phase !== 'player' || S.busy || !R.LAND.canBlow()) return; const F = G.landing.ferry, o = G.objectives.find((x) => x.name === F.obj);
  const m = modal(`<h2>Blow up the quay?</h2><p>No ferry can land after this, even if they take the harbor.</p><p>The harbor is then worth <b>${o.pts - F.cost} points</b> instead of ${o.pts}.</p><p>You cannot undo it.</p><button class="go">Blow it up</button><button class="go alt">Keep the quay</button>`);
  m.querySelector('.alt').addEventListener('click', () => m.remove()); m.querySelector('.go').addEventListener('click', () => { m.remove(); doBlow(); });
});
async function doBlow() {
  if (!R.LAND.blow()) return; S.busy = true; S.undo = null; select(null); hud(); const A = FERRY_AT, at = (o, s) => ({ x: A.x + A.ox * o + A.oz * s, z: A.z + A.oz * o - A.ox * s });
  camGoal = null; flyTo({ tx: A.x, tz: A.z, dist: 34, yaw: 0.9, pitchOff: 0.1 }, 1.1); await wait(1500);
  for (const [i, [o, s]] of [[1.6, 0.4], [0.2, -1], [-1.2, 1.2], [0.8, 0]].entries()) { const p = at(o, s); NFX.setScale(1.5); NFX.impact(new THREE.Vector3(p.x, 0.4, p.z), 'kill'); NFX.setScale(1); SND.boom('kill', p.x, p.z); if (i === 1 || i === 2) { const q = at(-1.6 - i * 0.6, s * 1.4); crater(q.x, q.z, 2.2, 2); } if (i === 1) showBerth(); FXS.shake = 0.5; await wait(260); }
  const p = at(0, 0); emitters.push({ kind: 'wreck', fire: NFX.burn(new THREE.Vector3(p.x, 0.3, p.z)), until: U.uTime.value + 45 });
  for (const v of vis.values()) refreshBadge(v); banner('The quay is gone', 'No ferry can land here now', 3000); hud(); await wait(2200); S.busy = false; hud(); saveBattle();
}
/* the battle camera and the orders before turn 1 */
const boatLine = () => (G.strikes.US.length > 1 ? `Your missile boats have ${G.strikes.US.length} strikes, each on one ship in sight.` : 'The missile boat strikes one ship in sight.');
function landingOrders() {
  if (G.role.US === 'attack') {
    const F = G.landing.ferry, t = G.tasks.find((x) => x.state === 'open'), m = modal(`<h2>Push them back into the sea</h2>
    <p><b>1.</b> Only infantry can take the harbor, the town and the beach houses.</p>
    ${F.cut ? '<p><b>2.</b> The quay is gone, so no ferry can bring them tanks. Landing ships still reach the beach.</p>' : `<p><b>2.</b> A ferry with 3 tank platoons unloads on turn ${F.first}, and then every ${F.every} turns. Take the harbor and no ferry can land.</p>`}
    ${G.strikes.US.length ? `<p><b>3.</b> ${boatLine()}${F.cut ? '' : ' The ferry is the best target.'}</p>` : ''}
    ${t ? `<p><b>${t.name}</b> (yellow), take it by turn ${t.by}: ${t.win}</p>` : ''}<button class="go">Start</button>`);
    m.querySelector('.go').addEventListener('click', () => m.remove()); return;
  }
  if (G.landing.ferry) {
    const F = G.landing.ferry, t = G.tasks.find((x) => x.state === 'open'), o = G.objectives.find((x) => x.name === F.obj), m = modal(`<h2>They want the harbor</h2>
    <p><b>1.</b> If they take the harbor, a ferry brings 3 tank platoons every two turns.</p>
    <p><b>2.</b> You see each ferry one turn before it lands. Sink it, or take the harbor back and it turns away.</p>
    <p><b>3.</b> With a platoon in the harbor you can blow up the quay. Then no ferry can land, but the harbor is worth ${o.pts - F.cost} points instead of ${o.pts}.</p>
    ${G.strikes.US.length ? `<p><b>4.</b> ${boatLine()}</p>` : ''}
    ${t ? `<p><b>${t.name}</b> (yellow), hold to turn ${t.by}: ${t.win}</p>` : ''}<button class="go">Start</button>`);
    m.querySelector('.go').addEventListener('click', () => m.remove()); return;
  }
  const t = G.tasks.find((x) => x.state === 'open'), m = modal(`<h2>They come by sea</h2>
    <p><b>1.</b> A sign over each beach shows how many ships land, and when.</p>
    <p><b>2.</b> Sink a ship and everyone aboard is lost with it. Tanks and TOW teams do it best.</p>
    <p><b>3.</b> A platoon that has just landed cannot shoot until its next turn. Hit it then.</p>
    ${G.strikes.US.length ? `<p><b>4.</b> ${boatLine()}</p>` : ''}
    ${t ? `<p><b>${t.name}</b> (yellow), hold to turn ${t.by}: ${t.win}</p>` : ''}<button class="go">Start</button>`);
  m.querySelector('.go').addEventListener('click', () => m.remove());
}
