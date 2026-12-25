/* ============================================================
   MINES, ROADBLOCKS AND HOWITZER SALVOS ON THE MAP (25 Dec 2026). The rules are in tools/game_rules.js (G.mines, trip, strike, mineShells).
   Your own fields are drawn from the start, theirs once somebody has found them. Everything here is rebuilt from G.mines, so a saved battle needs nothing extra.
   ============================================================ */
const mineVis = new Map();      // hex key -> { key, m: the mesh, tag }
const MINE_COL = { US: [0.3, 0.62, 1, 0.85], SU: [0.95, 0.12, 0.06, 0.95] };
const mineShown = (m) => m.side === 'US' || m.known;
/* the road through a hex, as a direction to close it: from one road neighbour to the other */
function roadAcross(r, c) { const o = HX.hexCenter(r, c), n = HX.neighbors(r, c).map((h) => [terrAt(h.r, h.c), HX.hexCenter(h.r, h.c)]).filter(([t]) => t && (t.kind === 'road' || t.kind === 'bridge' || t.auto)).map(([, p]) => p); if (!n.length) return 0; const a = n[0], b = n.length > 1 ? n[n.length - 1] : o; return Math.atan2(a.x - b.x, a.z - b.z); }
function buildObstacle(k, m) {
  const [r, c] = k.split(',').map(Number), p = HX.hexCenter(r, c), S = pieceSink(), SC = 2.4, K = SC / MPU, face = (m.side === 'US' ? Math.PI : 0), put = (name, a, b, turn, yaw, big = 1) => { const x = p.x + (a * Math.cos(yaw) + b * Math.sin(yaw)) * K, z = p.z + (-a * Math.sin(yaw) + b * Math.cos(yaw)) * K; S.put(fieldPiece(name), x, standY(x, z), z, yaw + turn, SC * big); };
  if (m.block) { const y = roadAcross(r, c), t = terrAt(r, c), w = t && (t.kind === 'woods' || t.forest); for (const q of w ? [['abatis', -3.4, 0, 0], ['abatis', 3.6, 2.6, 0.2], ['log_crib', 0, -4.5, 0]] : [['beam_barrier', -3, 0, 0], ['beam_barrier', 3, 0, 0], ['dragon_steel', -4.6, 4, 0.4], ['dragon_steel', 0, 4.4, 1.1], ['dragon_steel', 4.6, 4, 0.8], ['wire_coil', 0, -4, 0.05]]) put(...q, y); }
  else { put('mine_patch', -5, -2, 0, face, 2.2); put('mine_patch', 6, -4, 1.6, face, 2.2); for (const a of [-9, 9]) put('mine_sign', a, 9, 0, face, 1.7); }      // the mines are drawn larger than life, or nobody would see them
  return { key: m.side + m.block, m: S.mesh(fieldMat) };
}
function refreshMines() {
  if (!G || !G.mines) return; let ch = false;
  for (const [k, v] of mineVis) { const m = G.mines.get(k); if (!m || !mineShown(m) || v.key !== m.side + m.block) { dropMine(k, v); ch = true; } }
  for (const [k, m] of G.mines) if (mineShown(m) && !mineVis.has(k)) { const v = buildObstacle(k, m); if (m.side !== 'US') { const [r, c] = k.split(',').map(Number); spotTag('mine', k, m.block ? 'Roadblock' : 'Mines', [{ r, c }], '#f3b0a4'); } mineVis.set(k, v); ch = true; }
  if (ch) refreshHighlights();
}
function dropMine(k, v) { if (v.m) { scene.remove(v.m); v.m.geometry.dispose(); } dropTags((t) => t.kind === 'mine' && t.id === k); mineVis.delete(k); }
function clearMines() { for (const [k, v] of mineVis) dropMine(k, v); }
const mineHexes = () => (G.mines ? [...G.mines].filter(([, m]) => mineShown(m)).map(([k, m]) => { const [r, c] = k.split(',').map(Number); return { r, c, col: MINE_COL[m.side], ring: true }; }) : []);
/* a platoon has just driven into mines or a roadblock (b = what R.trip said) */
async function showTrip(u, b) {
  const v = V(u), y = standY(v.x, v.z), seen = u.side === 'US' || b.dmg || seenUS.has(u); if (!seen) return;
  if (!b.block) {
    for (let i = 0; i < Math.max(1, b.dmg); i++) { const m = v.mem[i % Math.max(1, v.mem.length)] || { ox: 0, oz: 0 }, p = new THREE.Vector3(v.x + m.ox, y + 0.4, v.z + m.oz); NFX.setScale(0.75); NFX.impact(p, b.dmg ? 'kill' : 'miss'); NFX.setScale(1); onImpact(p, { killed: !!b.dmg, hit: false }, v, false); SND.boom(b.dmg ? 'kill' : 'miss', p.x, p.z); await wait(160); }
    takeOut(v, b.dmg, b.killed);
    floatText(v.x, y + 3.6, v.z, b.killed ? 'Platoon destroyed' : b.dmg ? `Mines: ${b.dmg} lost` : 'Mines: no loss', b.killed ? 'kill' : b.dmg ? 'hit' : 'miss');
  } else floatText(v.x, y + 3.6, v.z, 'Roadblock', 'hit');
  if (u.side === 'US') { banner(b.block ? 'Roadblock' : 'Minefield', b.killed ? `${u.call} is gone` : b.block ? `${u.call} pushes it aside. No more moves this turn.` : `${u.call} stops here this turn`, 2600); if (b.killed) lastWords(u); else if (b.dmg) SND.radio('lost', u); }
  refreshBadge(v); await wait(b.dmg ? 1100 : 600);
}

/* ---- howitzer salvos: Copperhead (three shells, one after another), cluster shells (bursts high up, then a carpet of small ones), mine shells ---- */
const fallFrom = (p, side) => new THREE.Vector3(p.x + (Math.random() - 0.5) * 8, p.y + 46, p.z + (side === 'US' ? 34 : -34));
async function doSalvo(side, tgt, id) {
  const b = V(tgt); S.busy = true; S.air = false; S.airAim = null; b.forceShow = true; refreshFog();
  const res = R.strike(side, tgt, id); if (!res) { S.busy = false; b.forceShow = false; return null; }
  holdHit(b); for (const s of res.splash) holdHit(V(s.tgt)); hud();
  const y = R.STRIKES[res.strike], n0 = b.mem.length, sm = Math.min(2, spd()); banner(y.label, 'On the way', 1500); if (side === 'US') SND.radio('inbound', 'bn');
  let save = null;
  if (cinema) { save = { yaw: cam.yaw, pitchOff: cam.pitchOff, dist: cam.dist, tx: cam.tx, tz: cam.tz }; camGoal = null; FXS.cine = true; FXS.focus = b; b.sp.visible = false; flyTo({ tx: b.x, tz: b.z, dist: y.area ? 46 : 34, lift: 3, pitchOff: 0.3, yaw: clearYaw(b.x, b.z, 38, battleYaw({ x: b.x, z: b.z + (side === 'US' ? 90 : -90) }, b), [0.42, -0.42, 0.6, -0.6]) }, 0.8 / sm); } else glideTo(b.x, b.z);
  for (let i = 0; i < 3; i++) { SND.gun('howitzer', b.x, b.z + (side === 'US' ? 90 : -90), 0.5); await wait(260); } await wait(500);
  const ground = (x, z) => new THREE.Vector3(x, Math.max(standY(x, z), waterAt(x, z)) + 0.3, z);
  if (y.area) {
    let left = res.dmg; const spots = [b, ...res.splash.map((s) => V(s.tgt))], lost = new Map(res.splash.map((s) => [V(s.tgt), s.dmg]));
    for (let i = 0; i < 6; i++) puff(b.x + (Math.random() - 0.5) * 14, standY(b.x, b.z) + 13 + Math.random() * 4, b.z + (Math.random() - 0.5) * 14, { color: 0x4a4844, size: 1.1, life: 1.5, grow: 1.5, rise: 0, op: 0.8, must: true }); SND.boom('miss', b.x, b.z); await wait(520);
    for (let i = 0; i < 46; i++) {
      const v = i % 3 ? null : spots[(i / 3) % spots.length], q = Math.random() * 6.28, d = Math.sqrt(Math.random()) * 13, m = v && v.mem.length ? v.mem[Math.floor(Math.random() * v.mem.length)] : null, p = m ? ground(v.x + m.ox + (Math.random() - 0.5), v.z + m.oz + (Math.random() - 0.5)) : ground(b.x + Math.cos(q) * d, b.z + Math.sin(q) * d);
      const kill = m && (v === b ? left > 0 : (lost.get(v) || 0) > 0); if (kill) { if (v === b) left--; else lost.set(v, lost.get(v) - 1); loseVehicle(v, m); }
      NFX.setScale(kill ? 0.55 : 0.28); NFX.impact(p, kill ? 'kill' : 'miss'); NFX.setScale(1); if (kill || i % 6 === 0) { SND.boom(kill ? 'kill' : 'miss', p.x, p.z); onImpact(p, { killed: kill, hit: false }, v, false); } await wait(34);
    }
    takeOut(b, left, res.killed); for (const s of res.splash) { const v = V(s.tgt); takeOut(v, lost.get(v) || 0, s.killed); if (s.dmg && v.group.visible) floatText(v.x, standY(v.x, v.z) + 3.4, v.z, `${s.dmg} knocked out`, 'hit'); }
  } else {
    let alive = b.mem.slice(); const all = alive.slice(), last = res.shots.map((s) => s.kill).lastIndexOf(true);
    for (let i = 0; i < res.shots.length; i++) {
      const sh = res.shots[i], from = sh.kill ? alive : all, m = from[Math.floor(Math.random() * from.length)] || { ox: 0, oz: 0 }; if (sh.kill) alive = alive.filter((q) => q !== m);
      const far = sh.hit ? 0 : 4 + Math.random() * 3, a = Math.random() * 6.28, p = ground(b.x + m.ox + Math.cos(a) * far, b.z + m.oz + Math.sin(a) * far); if (sh.hit) p.y += 0.7; await shot(fallFrom(p, side), p, 'howitzer', side);
      NFX.setScale(sh.kill ? 0.62 : 0.7); NFX.impact(p, sh.kill ? 'kill' : sh.hit ? 'hit' : 'miss'); NFX.setScale(1); onImpact(p, { killed: sh.kill, hit: sh.hit }, b, !!save && i === last); SND.boom(sh.kill ? 'kill' : sh.hit ? 'hit' : 'miss', p.x, p.z); if (sh.kill) loseVehicle(b, m); else if (sh.hit) b.shake = 0.35; await wait(380);
    }
    if (res.killed) makeWreck(b);
  }
  holdHit(b, false); everSeen.add(tgt.id); for (const s of res.splash) holdHit(V(s.tgt), false);
  floatText(b.x, standY(b.x, b.z) + 3.6, b.z, res.killed ? 'Platoon destroyed' : res.dmg ? `${res.dmg} of ${n0} knocked out` : 'Missed', res.killed ? 'kill' : res.dmg ? 'hit' : 'miss'); await wait(res.dmg ? 1900 : 1200);
  b.forceShow = false; b.sp.visible = !b.wreck; FXS.dofGoal = 0; FXS.cine = false; for (const v of vis.values()) refreshBadge(v); refreshFog();
  if (save) { camGoal = null; flyTo(save, 0.9 / sm); await wait(500); }
  S.busy = false; return res;
}
async function doMineShells(side, h) {
  S.busy = true; const hexes = R.mineShells(side, h); S.air = false; S.airAim = S.mineAim = null; if (!hexes) { S.busy = false; return; } hud();
  if (side === 'US') { const c = spotOf(h.r, h.c); glideTo(c.x, c.z); banner('Mine shells', 'On the way', 1500); SND.radio('inbound', 'bn'); await wait(900);
    for (const x of hexes) { const p = HX.hexCenter(x.r, x.c), q = new THREE.Vector3(p.x, standY(p.x, p.z) + 9, p.z); puff(q.x, q.y, q.z, { color: 0x4a4844, size: 1.3, life: 1.6, grow: 1.5, rise: 0, op: 0.8, must: true }); SND.boom('miss', p.x, p.z); await wait(140); for (let i = 0; i < 5; i++) puff(p.x + (Math.random() - 0.5) * 8, standY(p.x, p.z) + 0.3, p.z + (Math.random() - 0.5) * 8, { color: 0x8a7458, size: 0.8, life: 1.2, grow: 1.2, rise: 0.4, op: 0.6 }); }
  }
  refreshMines(); refreshHighlights(); if (side === 'US') { const c = spotOf(h.r, h.c); floatText(c.x, standY(c.x, c.z) + 5, c.z, 'Minefield laid', 'miss'); await wait(900); }
  S.busy = false;
}

/* ---- picking a strike: the button on the left opens a card with every kind you have, then you pick the target ---- */
const strikeKinds = () => [...new Set(G.strikes.US)];
const strikeUses = (id) => !!R.STRIKES[id].lay || [...seenUS].some((e) => R.strikeOdds('US', e, id));
function strikeWhy(id) {
  const y = R.STRIKES[id], w = (R.WEATHER || {})[G.sky];
  if (!y.gun && w && w.grounded) return `No ${y.ship ? 'strikes' : 'planes'} in ${w.grounded}`;
  if (y.laser) return w && w.see < 1 ? 'The laser needs clear weather' : 'None of your platoons sees a vehicle';
  return y.ship ? 'No ship in sight' : 'No target in sight';
}
function openStrikes() { const k = strikeKinds(); select(null); S.air = true; S.airAim = S.mineAim = null; S.strike = k.includes(S.strike) && strikeUses(S.strike) ? S.strike : k.find(strikeUses) || k[0]; refreshHighlights(); hud(); }
function pickStrike(id) { S.strike = id; S.airAim = S.mineAim = null; refreshHighlights(); hud(); }
const strikePicks = () => { const k = strikeKinds(); return k.length < 2 ? '' : `<div class="kinds">${k.map((id) => { const n = G.strikes.US.filter((s) => s === id).length; return `<button data-k="${id}" class="${S.strike === id ? 'on' : ''}">${R.STRIKES[id].short}${n > 1 ? ' ×' + n : ''}</button>`; }).join('')}</div>`; };
