/* ============================================================
   MISSION EVENTS ON SCREEN: plays what tools/events.js reports: radio lines, reinforcements, artillery, weather, side objectives.
   ============================================================ */
let skyLook = null, skyRun = 0;
const SKY = {                                  // what each kind of weather adds to the mission's own look
  fog:  (k) => ({ fogDens: Math.max(k.fogDens, 0.0052), hA: Math.max(k.hA, 0.012), hB: 0.35, hH: Math.max(k.hH, 1), sunI: k.sunI * 0.35, hemiI: k.hemiI * 1.12, bloom: k.bloom * 0.6, cover: Math.max(k.cover || 0, 0.25), cloud: 0 }),
  rain: (k) => ({ fogDens: Math.max(k.fogDens, 0.0016), hA: Math.min(Math.max(k.hA, 0.0012), 0.0016), sunI: k.sunI * 0.3, hemiI: k.hemiI * 1.15, cover: Math.max(k.cover || 0, 0.38), rain: 1, cloud: 0, wind: 1.7, fogCol: [0.50, 0.56, 0.61], horizon: [0.54, 0.59, 0.64], zenith: [0.33, 0.38, 0.45] }),
  snow: (k) => ({ fogDens: Math.max(k.fogDens, 0.0034), hA: Math.max(k.hA, 0.004), sunI: k.sunI * 0.3, hemiI: k.hemiI * 1.15, bloom: k.bloom * 0.7, cover: Math.max(k.cover || 0, 0.34), snow: 1, cloud: 0, wind: 1.3, fogCol: [0.66, 0.70, 0.75], horizon: [0.68, 0.72, 0.77], zenith: [0.52, 0.57, 0.64], ...(k.snowSky || {}) }),
  clear: () => ({ rain: 0 }),
};
function skyTo(name, secs = 5) {               // the weather rolls in over a few seconds
  if (!skyLook || skyLook.id !== G.mission.id) skyLook = { id: G.mission.id, k: JSON.parse(JSON.stringify({ cover: 0, rain: 0, snow: 0, cloud: 0.4, ...cur })) };
  const base = skyLook.k, to = { ...base, ...SKY[name](base) }, from = JSON.parse(JSON.stringify({ ...base, ...cur, cover: U.uCover.value, rain: U.uRainy.value, snow: post.uniforms.uSnow ? post.uniforms.uSnow.value : 0, cloud: U.uCloud.value })), run = ++skyRun, t0 = performance.now();
  const step = () => {
    if (run !== skyRun) return; const f = secs ? Math.min(1, (performance.now() - t0) / 1000 / secs) : 1, e = f * f * (3 - 2 * f);
    for (const q of ['fogDens', 'hA', 'hB', 'hH', 'sunI', 'hemiI', 'bloom', 'wind', 'cover', 'rain', 'snow', 'cloud']) if (typeof to[q] === 'number' && typeof from[q] === 'number') cur[q] = from[q] + (to[q] - from[q]) * e;
    for (const q of ['fogCol', 'horizon', 'zenith']) cur[q] = from[q].map((v, i) => v + (to[q][i] - v) * e);
    U.uCloud.value = cur.cloud; U.uCover.value = cur.cover; U.uRainy.value = cur.rain; post.uniforms.uRain.value = cur.rain; if (post.uniforms.uSnow) post.uniforms.uSnow.value = cur.snow || 0;
    if (f < 1) setTimeout(step, 40);
  };
  step();
}
const spotTags = [];                           // signs for side objectives and shells on the way
function spotTag(kind, key, text, hexes, bg) {
  let x = 0, z = 0; for (const h of hexes) { const c = spotOf(h.r, h.c); x += c.x; z += c.z; } x /= hexes.length; z /= hexes.length;
  const el = document.createElement('div'); el.className = 'objTag'; el.textContent = text; el.style.background = bg; el.style.color = '#1d1a12'; document.body.appendChild(el);
  const t = { o: { owner: null, name: text }, el, p: new THREE.Vector3(x, standY(x, z) + 1, z), key: null, kind, id: key }; objTags.push(t); spotTags.push(t);
}
function dropTags(f) { for (let i = spotTags.length - 1; i >= 0; i--) if (f(spotTags[i])) { spotTags[i].el.remove(); const j = objTags.indexOf(spotTags[i]); if (j >= 0) objTags.splice(j, 1); spotTags.splice(i, 1); } }
function startEvents() {                       // called by startGame, after makeObjTags
  spotTags.length = 0; skyLook = null; skyRun++; S.barr = null;
  for (const t of G.tasks) if (t.state === 'open') spotTag('task', t.id, taskTag(t), t.hexes, '#ffe08a');
  if (G.sky !== 'clear') skyTo(G.sky, 0);
  for (const u of G.units) if (u.extra && u.alive && !R.isHome(u)) spotTag('who', u, u.name.replace(/^The /, ''), [u], '#ffe08a');
}
const barrTag = (b) => spotTag('barr', 0, b.by === 'US' ? 'Our artillery' : 'Incoming', [{ r: b.r + 2, c: b.c }], b.by === 'US' ? '#9fcbff' : '#ff9a8c');
const eventHexes = () => [...tutHexes(), ...nowHexes(),                     // drawn by refreshHighlights
  ...(G && G.mission && tutLeave() ? G.exitList.filter((h) => h.r <= G.mission.exitRow).map((h) => ({ r: h.r, c: h.c, col: [0.25, 0.85, 0.4, 0.2], flat: 1 })) : []),      // the way out
  ...(G.tasks || []).filter((t) => t.state === 'open').flatMap((t) => t.hexes.map((h) => ({ r: h.r, c: h.c, col: [1, 0.85, 0.35, 0.9], ring: true }))),
  ...(G.barrages || []).filter((b) => b.by === 'SU').flatMap((b) => b.hexes.map((h) => ({ r: h.r, c: h.c, col: [1, 0.12, 0.05, 0.27] }))),
  ...(G.barrages || []).filter((b) => b.by === 'US').flatMap((b) => b.hexes.map((h) => ({ r: h.r, c: h.c, col: [0.35, 0.65, 1, 0.26] }))),
];
/* Escape missions: how many must get out, the orders before turn 1, and a short look at the way */
const outUnits = () => G.units.filter((u) => u.side === 'US' && !u.ty.air && !u.late), outNeed = () => Math.ceil(outUnits().length / 2);
let tourRun = 0;
canvas.addEventListener('pointerdown', () => { if (tourRun) { tourRun = 0; gBanner.style.opacity = 0; } });      // a touch ends the look around
async function showWay() {
  const run = tourRun = performance.now(), mine = R.alive('US').filter((u) => !u.ty.air), gate = objTags.find((t) => t.pin), at = (l) => { let x = 0, z = 0; for (const h of l) { const p = spotOf(h.r, h.c); x += p.x; z += p.z; } return [x / l.length, z / l.length]; };
  const stop = async (x, z, dist, t, sub) => { if (run !== tourRun) return; flyTo({ tx: x, tz: z, dist, yaw: 1.62, pitchOff: 0.06 }, 1.5); while (camAnim && run === tourRun) await wait(80); if (run !== tourRun) return; banner(t, sub, 2300); await wait(2700); };
  const o = G.objectives[0], [mx, mz] = at(mine), [bx, bz] = at(o.hexes);
  await stop(mx, mz + 10, 125, 'You are here', 'Follow the green trail south');
  await stop(bx, bz, 95, o.name, 'Fast. The two fords take a whole move.');
  await stop(gate.p.x, gate.p.z - 14, 110, 'The way out', 'Drive onto the green area and the unit is safe');
  if (run === tourRun) { flyTo({ tx: mx, tz: mz + 10, dist: 125, yaw: 1.62, pitchOff: 0.06 }, 1.5); tourRun = 0; }
}
function orders() {                            // shown when an escape or a landing starts
  if (G.landing && !AUTO) { landingOrders(); return; }
  if (G.mission.type !== 'breakout' || AUTO) return;
  const mine = R.alive('US').filter((u) => !u.ty.air), w = R.wayOut(mine.find((u) => u.ty.hq) || mine[0]); S.way = w && w.path; refreshHighlights();
  const t = G.tasks.find((x) => x.state === 'open');
  const m = modal(`<h2>Get out</h2>
    <p><b>1.</b> Drive south down the autobahn.</p>
    <p><b>2.</b> Cross the Saale by the bridge or a ford.</p>
    <p><b>3.</b> Drive onto the green area. That unit is out and safe.</p>
    <p><b>To win:</b> ${outNeed()} of ${outUnits().length} units out by turn ${G.maxTurn}.</p>
    ${t ? `<p><b>Bonus:</b> ${t.name} by turn ${t.by}. ${t.win}</p>` : ''}<button class="go">Show me the way</button><button class="go alt">Start</button>`);
  m.querySelector('.go').addEventListener('click', () => { m.remove(); showWay(); }); m.querySelector('.alt').addEventListener('click', () => m.remove());
}
function wayText(u) {                          // on the unit card
  if (!tutLeave() || u.side !== 'US' || u.ty.air) return '';
  const w = R.wayOut(u), left = G.maxTurn - G.turn + (u.moved ? 0 : 1); if (!w) return '';
  return w.turns > left ? `<span class="bad">Way out: ${w.turns} turns, ${left} left</span>` : `Way out: ${w.turns} turn${w.turns === 1 ? '' : 's'}`;
}
const wayHexes = (u) => {                    // the trail: from where this unit's move ends to the green area
  let p = (u ? (R.wayOut(u) || {}).path : S.way) || []; if (u && S.reach) p = p.slice(1 + p.reduce((m, h, i) => (S.reach.best.has(h.r + ',' + h.c) ? i : m), 0));
  return p.filter((h) => !G.exit.has(h.r + ',' + h.c)).map((h) => ({ r: h.r, c: h.c, col: [0.25, 0.85, 0.4, 0.12], flat: 1 }));
};
const taskTag = (t) => (t.must ? (t.hold ? 'Hold: ' : 'Reach: ') : t.save ? 'Rescue: ' : 'Bonus: ') + t.name;
const taskName = (t) => (t.must ? `${t.hold ? 'Hold' : 'Reach'} ${t.name}` : t.save ? `Rescue: ${t.name}` : `Bonus: ${t.hold ? 'hold ' : ''}${t.name}`);      // a bonus never counts toward winning, and says so everywhere
const taskHud = () => (G.tasks || []).filter((t) => t.state === 'open').map((t) => `<div><i style="background:#ffe08a"></i>${taskName(t)} ${t.hold ? 'to' : 'by'} turn ${t.by}</div>`).join('');
async function playEvents(ev) {
  for (const e of ev) if (e.kind === 'barrage') for (const h of e.hits) holdHit(V(h.u));
  const slow = (ms) => wait(AUTO ? Math.min(ms, 1200) : ms);
  for (const e of ev) {
    if (G.over && e.kind !== 'barrage' && !NOW[G.mission.id]) return;
    if (e.kind === 'newtask') { spotTag('task', e.t.id, taskTag(e.t), e.t.hexes, '#ffe08a'); refreshHighlights(); hud(); if (e.t.must) { const h = e.t.hexes[0], p = spotOf(h.r, h.c); camGoal = null; flyTo({ tx: p.x, tz: p.z + 4, dist: 90, yaw: cam.yaw }, 1.2); banner('New goal', e.t.hold ? `Hold the ${e.t.name.toLowerCase().replace(/^the /, '')} until turn ${e.t.by}.` : `Reach the ${e.t.name.toLowerCase()} by turn ${e.t.by}.`, 3400); await slow(3000); } }
    else if (e.kind === 'spot') { refreshFog(); refreshHighlights(); }
    else if (e.kind === 'radio') { SND.radio('note', e.from === 'Scouts' ? 'scout1' : 'bn'); banner(e.from || 'Radio', e.text, 5600, faceOf(e.from, /cellar|jumping|platform|waited|cannot/.test(e.text))); await slow(e.text.length > 90 ? 4600 : 3400); }
    else if (e.kind === 'task') { dropTags((t) => t.kind === 'task' && t.id === e.t.id); refreshHighlights(); banner(e.t.state === 'done' ? `${e.t.name}: done` : e.t.save || e.t.must ? `${e.t.name}: ${e.t.must ? 'lost' : 'failed'}` : 'Bonus missed', e.t.state === 'done' ? e.t.win || '' : e.t.lose || (e.t.save ? '' : `${e.t.name}. You can still win.`), 3000); if (e.t.state === 'done') SND.radio('taken'); await slow(2200); }
    else if (e.kind === 'weather') { skyTo(e.to); refreshFog(); banner({ fog: 'Fog', rain: 'Rain', snow: 'Snowfall', clear: 'The weather clears' }[e.to], { fog: 'Everyone sees half as far. No air strikes.', rain: 'Everyone sees a little less.', snow: 'Everyone sees a third less.' + (G.strikes.US.length + G.strikes.SU.length ? ' Planes cannot find targets: no air strikes.' : ''), clear: 'Sight is back to normal' }[e.to], 3200); await slow(2600); }
    else if (e.kind === 'strikes') { const y = R.STRIKES[G.strikes.US[0]] || R.STRIKES.A10; banner(`${y.short} ready`, y.ship ? 'One more strike on a ship' : 'One more air strike', 2400); hud(); await slow(1600); }
    else if (e.kind === 'ammo') { for (const v of vis.values()) refreshBadge(v); banner('Ammo delivered', 'All units resupplied', 2400); await slow(1600); }
    else if (e.kind === 'turns') { banner('More time', `The battle now runs to turn ${G.maxTurn}`, 3000); hud(); await slow(2000); }
    else if (e.kind === 'place') { const h = e.o.hexes, m = h[h.length >> 1], p = spotOf(m.r, m.c); newObjTag(e.o); refreshHighlights(); hud(); glideTo(p.x, p.z); fordTags(); tutLeave() ? banner('Cross here', e.o.name, 3200) : banner('New goal', `Hold: ${e.o.name}`, 3200); await slow(2600); }
    else if (e.kind === 'ask') {
      if (e.id === 'shapes') heathShapes(true);
      if (e.ask.at === 'train') { S.quiet = 2; stationView(0.9, 7.5); await slow(900); }
      if (e.ask.at === 'rail') { railView(1); await slow(900); }
      const h = e.ask.at === 'train' || e.ask.at === 'rail' ? null : typeof e.ask.at === 'string' ? G.units.find((u) => u.name === e.ask.at) : e.ask.at && { r: e.ask.at[0], c: e.ask.at[1] }; if (h) { const p = spotOf(h.r, h.c); camGoal = null; flyTo(e.id === 'shapes' ? { tx: p.x, tz: p.z + 25, dist: 46, yaw: 1.6, pitchOff: 0 } : { tx: p.x, tz: p.z + 9, dist: 92, yaw: cam.yaw }, 1); await slow(900); }
      if (e.ask.sign && h) spotTag('ask', 0, e.ask.sign, [h], '#ffe08a');
      const i = await askSheet(e.from, e.ask); dropTags((t) => t.kind === 'ask'); S.quiet = false; hud(); if (e.id === 'shapes') heathShapes(false); await playEvents(R.EV.answer(e.id, i)); }
    else if (e.kind === 'blow') { await showBlow(e); refreshFog(); refreshHighlights(); hud(); banner('Bridge down', 'Tanks cannot cross here any more', 2600); await slow(2000); }
    else if (e.kind === 'span') { showBridges(); const [r, c] = e.at[0], p = spotOf(r, c); camGoal = null; flyTo({ tx: p.x, tz: p.z + 1, dist: 17, yaw: 0.5 }, 1.1); refreshHighlights(); await slow(3000); }
    else if (e.kind === 'rail') await railRun(e.to);
    else if (e.kind === 'gap') { const p = spotOf(...e.at[0]); camGoal = null; flyTo({ tx: p.x, tz: p.z, dist: 15, yaw: 0.35 }, 1); await slow(1500); openWall(e.at); refreshHighlights(); await slow(1800); }
    else if (e.kind === 'truce') { hud(); banner('Truce', `Nobody fires until turn ${e.to + 1}`, 3200); await slow(2600); }
    else if (e.kind === 'walk') await walkOut(e.way);
    else if (e.kind === 'quit') { const l = e.units.filter((u) => vis.get(u.id)); if (l[0]) { const p = spotOf(l[0].r, l[0].c); glideTo(p.x, p.z); banner('They turn around', `${e.units.length} platoons leave the battle`, 3000); await slow(1600); await Promise.all(l.map((u) => { const way = []; for (let i = 0; i < 5; i++) if (R.T(u.r - i, u.c - (i >> 1))) way.push({ r: u.r - i, c: u.c - (i >> 1) }); const v = V(u); v.forceShow = true; v.group.visible = true; return animateMove(u, way, true).then(() => { v.forceShow = false; }); })); } refreshFog(); refreshHighlights(); hud(); }
    else if (e.kind === 'fall') { await showFall(e); refreshFog(); refreshHighlights(); hud(); banner('Road closed', 'Nothing on wheels gets past the rocks', 2800); await slow(2200); }
    else if (e.kind === 'story') { const u = e.u; makeVis(u); const v = V(u), p = spotOf(u.r, u.c); v.x = p.x; v.z = p.z; placeVis(v); refreshBadge(v); spotTag('who', u, u.name.replace(/^The /, ''), [u], '#ffe08a'); refreshFog(); refreshHighlights(); hud(); camGoal = null; flyTo({ tx: p.x, tz: p.z + 4, dist: 62, yaw: cam.yaw }, 1); await slow(1900); }
    else if (e.kind === 'left') {
      dropTags((t) => t.kind === 'who' && t.id === e.u); const v = V(e.u);
      if (e.way && v) { glideTo(v.x, v.z); banner(e.u.name, e.sub, 2600); v.forceShow = true; v.group.visible = true; await animateMove(e.u, e.way.map(([r, c]) => ({ r, c })), true); v.forceShow = false; }      // you see them drive off
      refreshFog(); refreshHighlights(); hud(); if (!e.way) { banner(`${e.u.name} leaves`, /platoon/.test(e.u.name) ? 'They drive home' : 'He goes home alone', 2600); await slow(2000); }
    }
    else if (e.kind === 'view') { refreshFog(); const p = spotOf(e.at[0], e.at[1]); camGoal = null; flyTo({ tx: p.x, tz: p.z + e.far / 9, dist: e.far, yaw: 1.62, pitchOff: 0 }, 2.2); await slow(4200); }
    else if (e.kind === 'burn' && e.open) await showFieldFire(e);
    else if (e.kind === 'burn') { const m = e.hexes[0], p = spotOf(m.r, m.c); camGoal = null; flyTo({ tx: p.x + 3, tz: p.z + 4, dist: 44, yaw: 1.75, pitchOff: 0 }, 1); await slow(1000); setBlaze(e.hexes); refreshSmokeVis(); refreshFog(); SND.boom('kill', p.x, p.z); await slow(2600); }
    else if (e.kind === 'drop') { const i = objTags.findIndex((t) => t.o === e.o); if (i >= 0) { objTags[i].el.remove(); objTags.splice(i, 1); } refreshHighlights(); hud(); if (!tutLeave()) { banner('New goal', `${e.o.name} no longer counts.`, 3000); await slow(2200); } }
    else if (e.kind === 'train') { if (e.to !== 'in' && !TRAIN.cars.some((c) => c.m.parent)) await trainRun('in'); if (e.to !== 'in') crowdShow(); await trainRun(e.to === 'in' ? 'in' : 'out'); }
    else if (e.kind === 'out') { hud(); crowdShow(); banner(`${G.people.out} people out`, G.people.out >= G.people.all ? 'Everybody' : `of ${G.people.all}`, 2600); await slow(2200); }
    else if (e.kind === 'last') { hud(); banner(e.n === 1 ? 'One more turn' : `${e.n} more turns`, 'Hold the main station', 2600); await slow(2000); }
    else if (e.kind === 'warn') {
      const us = e.b.by === 'US', p = spotOf(e.b.r, e.b.c); barrTag(e.b); refreshHighlights();
      if (us || R.alive('US').some((u) => HX.hexDistance(u, e.b) <= 6)) glideTo(p.x, p.z); banner(us ? 'Fire mission' : 'Incoming artillery', us ? 'Our guns hit the blue area when you end the turn' : 'Shells hit the red area when you end the turn. Move out.', 4600); await slow(3200);
    } else if (e.kind === 'reinforce') {
      for (const u of e.units) { let v = vis.get(u.id); if (!v) { makeVis(u); v = V(u); } const p = spotOf(u.r, u.c); v.x = p.x; v.z = p.z; placeVis(v); refreshBadge(v); }
      refreshFog();
      if (e.side === 'US') { const p = spotOf(e.r, e.c); glideTo(p.x, p.z); banner('Reinforcements', countOf(e.units), 3200); SND.radio('arrive', 'bn'); await slow(2600); }
      else if (e.units[0].name && e.units[0].name === e.units[0].call) { const u = e.units[0], p = spotOf(u.r, u.c); spotTag('who', u, u.name, [u], '#ff9a8c'); refreshHighlights(); camGoal = null; flyTo({ tx: p.x, tz: p.z + 6, dist: 85, yaw: cam.yaw }, 1.1); await slow(2400); }
      else if (e.drop) { SND.gun('jet', 0, 0, 0.4); banner('Paratroopers', e.where ? `They landed ${e.where}` : FOE() + ' troops landed behind you', 3200); const seen = e.units.find((u) => seenUS.has(u)); if (seen) { const p = spotOf(seen.r, seen.c); glideTo(p.x, p.z); } await slow(2600); }
    } else if (e.kind === 'barrage') await showBarrage(e);
  }
  hud(); refreshHighlights();
}
const countOf = (us) => { const n = new Map(); for (const u of us) n.set(u.ty.label, (n.get(u.ty.label) || 0) + 1); return [...n].map(([l, k]) => (k > 1 ? `${k} × ${l}` : l)).join(', '); };
async function showBarrage(e) {
  const b = e.b, p = spotOf(b.r, b.c), near = b.by === 'US' || e.hits.length || R.alive('US').some((u) => HX.hexDistance(u, b) <= 8);
  dropTags((t) => t.kind === 'barr'); refreshHighlights(); if (near) glideTo(p.x, p.z); if (near) banner(b.by === 'US' ? 'Our artillery' : FOE() + ' artillery', '', 1800);
  const dead = []; for (const h of e.hits) { const v = V(h.u); if (h.dmg) dead.push([v, h.dmg, h]); }
  if (near) await wait(500);
  const n = 22 + b.guns * 8;
  for (let i = 0; i < n; i++) {
    const h = b.hexes[Math.floor(Math.random() * b.hexes.length)], c = spotOf(h.r, h.c), x = c.x + (Math.random() - 0.5) * 8, z = c.z + (Math.random() - 0.5) * 8, q = new THREE.Vector3(x, Math.max(standY(x, z), waterAt(x, z)) + 0.2, z);
    if (near) { NFX.setScale(0.8); NFX.impact(q, 'hit'); NFX.setScale(1); onImpact(q, { killed: false, hit: false }, null, false); if (i % 2 === 0) SND.boom('miss', x, z); await wait(60 + Math.random() * 70); }
  }
  for (const [v, k, h] of dead) {
    for (let i = 0; i < k; i++) { const m = v.mem[Math.floor(Math.random() * v.mem.length)]; if (!m) break; if (v.group.visible) { const x = v.x + m.ox, z = v.z + m.oz; NFX.impact(new THREE.Vector3(x, standY(x, z) + 0.6, z), 'kill'); SND.boom('kill', x, z); } loseVehicle(v, m); }
    holdHit(v, false); if (h.killed) makeWreck(v);
    if (h.u.side === 'US' || seenUS.has(h.u)) floatText(v.x, standY(v.x, v.z) + 3.6, v.z, h.killed ? 'Platoon destroyed' : `${k} knocked out`, h.killed ? 'kill' : 'hit');
  }
  for (const h of e.hits) holdHit(V(h.u), false); for (const v of vis.values()) refreshBadge(v); refreshFog(); hud(); if (near) await wait(1500);
}
