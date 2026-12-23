/* ============================================================
   THE SEA BATTLE: the rules of mission 23 (Danish missile boats against a landing fleet). Used by the page and by the balance test
   (tools/sim_naval.mjs); the drawing is in tools/naval_show.js. A sea battle has its own small rule book instead of tools/game_rules.js,
   but it answers to the same names (G, alive, spotted, reach, score ...), so the map, the unit signs and the autosave work unchanged.

   One hex = 2 km, one turn = 10 minutes. Each turn a boat may move once and attack once, in any order, and switch its radar freely.
   SEEING. Radar on: sees 10 hexes, and the whole fleet sees that boat. Radar off: sees 3 hexes. Land blocks both.
     A quiet boat is found at 3 to 6 hexes in open water, but beside a coast only by a ship right next to it.
     Firing or using the radar shows you to everyone until your next turn (u.lit). The same goes for them.
   MISSILES. They reach the whole board, but only a ship that somebody on your side sees. Every ship can shoot down some missiles per turn (u.def),
     and a frigate helps ships within 3 hexes. What is used up stays used up until the turn ends, so several boats at one target get through. A ship that shoots at missiles is seen.
   ============================================================ */
const NAVAL = { escort: 3, coastHit: 0.5, quiet: 3, radar: 10, win: 3, clear: 5 };
const NAVAL_TYPES = {
  /* move: hexes. n: hull points. ammo: missiles. reach: of the missiles, in hexes. see: finds a quiet boat at this range. def: missiles it can shoot at per turn. stop: chance to shoot one down.
     hit: chance per missile that gets through. hard: chance that a hit counts double. gun: range of its guns */
  MB: { label: 'Missile boat', short: 'BOAT', n: 2, move: 5, ammo: 8, reach: 99, def: 1, stop: 0.5, hit: 0.7, hard: 0.3, pts: 40, size: 0.62 },
  LS: { label: 'Landing ship', short: 'LAND', n: 3, move: 2, ammo: 0, see: 3, def: 2, stop: 0.6, pts: 100, size: 1 },
  FRG: { label: 'Frigate', short: 'FRIG', n: 4, move: 3, ammo: 0, see: 6, def: 4, stop: 0.6, gun: 4, gunHit: 0.4, pts: 60, size: 1 },
  OSA: { label: 'Missile boat', short: 'OSA', n: 2, move: 5, ammo: 4, reach: 20, see: 5, def: 1, stop: 0.5, hit: 0.7, hard: 0.6, pts: 30, size: 0.75 },
};
for (const t of Object.values(NAVAL_TYPES)) Object.assign(t, { ship: true, naval: true, cls: 'ship' });
const NAVAL_STRIKE = { TOR: { short: 'Tornado', label: 'Tornado strike', ship: true, n: 4, hit: 0.75, hard: 0.4 } };

function makeNaval(HX, TERR, { random = Math.random } = {}) {
  const K = (r, c) => r + ',' + c, T = (r, c) => TERR.get(K(r, c)), dist = HX.hexDistance, rnd = random, other = (s) => (s === 'US' ? 'SU' : 'US');
  const G = { units: [], turn: 1, maxTurn: 12, side: 'US', over: null, diff: 'normal', nextId: 1, mission: null, objectives: [], tasks: [], barrages: [], smoke: new Map(), sky: 'clear', strikes: { US: [], SU: [] }, struck: { US: 0, SU: 0 }, mem: { US: new Map(), SU: new Map() }, landed: 0, log: [], noted: 0 };
  const sea = (r, c) => { const t = T(r, c); return !!(t && t.sea); };
  const alive = (side) => G.units.filter((u) => u.side === side && u.alive && !u.offboard);
  const unitAt = (r, c) => G.units.find((u) => u.alive && !u.offboard && u.r === r && u.c === c) || null;
  const coast = (h) => { const t = T(h.r, h.c); if (!t) return false; if (t.shore === undefined) t.shore = HX.neighbors(h.r, h.c).some((n) => { const q = T(n.r, n.c); return q && !q.sea; }); return t.shore; };
  /* land in the way? */
  const losMem = new Map();
  function los(a, b) {
    const k = a.r < b.r || (a.r === b.r && a.c < b.c) ? K(a.r, a.c) + '|' + K(b.r, b.c) : K(b.r, b.c) + '|' + K(a.r, a.c); let v = losMem.get(k);
    if (v === undefined) { const l = HX.line(a, b); v = true; for (let i = 1; i < l.length - 1; i++) { const t = T(l[i].r, l[i].c); if (t && !t.sea) { v = false; break; } } losMem.set(k, v); }
    return v;
  }
  const eyes = (a, radar = a.radar) => (radar ? NAVAL.radar : NAVAL.quiet);
  /* does ship a see ship b? at: where a stands, radar: on or off, to try things out */
  function sees(a, b, at = a, radar = a.radar) {
    if (b.lit) return true; const d = dist(at, b);
    const far = a.side === 'US' ? eyes(a, radar) : coast(b) ? 1 : a.ty.see;
    return d <= far && los(at, b);
  }
  const spotted = (side) => { const mine = alive(side); return new Set(alive(other(side)).filter((e) => mine.some((u) => sees(u, e)))); };
  function remember(side) { for (const e of spotted(side)) G.mem[side].set(e.id, { r: e.r, c: e.c, turn: G.turn }); }
  /* is one of your boats seen, as far as you can know? */
  const shown = (u) => u.lit || [...spotted('US')].some((e) => sees(e, u));

  /* ---- setting up ---- */
  function add(type, side, r, c, o = {}) {
    const ty = NAVAL_TYPES[type], h = freeSea(r, c), u = { id: G.nextId++, side, type, ty, r: h.r, c: h.c, hp: ty.n, ammo: ty.ammo, def: ty.def, face: side === 'US' ? -Math.PI / 2 : Math.PI / 2, state: 'sea', alive: true, offboard: false, radar: false, lit: false, moved: false, fired: false, done: false, firedTurn: 0, ...o };
    G.units.push(u); return u;
  }
  function freeSea(r, c) { for (let n = 0; n < 5; n++) { const l = HX.hexRing(r, c, n).filter((h) => sea(h.r, h.c) && !unitAt(h.r, h.c) && way(h) < 90).sort((a, b) => way(a) - way(b)); if (n === 0 && sea(r, c) && !unitAt(r, c)) return { r, c }; if (l.length) return l[0]; } return { r, c }; }
  let field = null;
  function way(h) {                           // hexes by sea from here to the landing beach
    if (!field) { field = new Map(); const at = G.mission.naval.beach, q = [...TERR.values()].filter((t) => t.sea).sort((a, b) => dist(a, { r: at[0], c: at[1] }) - dist(b, { r: at[0], c: at[1] })).slice(0, 1); field.set(K(q[0].r, q[0].c), 0); while (q.length) { const t = q.shift(), d = field.get(K(t.r, t.c)); for (const n of HX.neighbors(t.r, t.c)) if (sea(n.r, n.c) && !field.has(K(n.r, n.c))) { field.set(K(n.r, n.c), d + 1); q.push(T(n.r, n.c)); } } }
    return field.get(K(h.r, h.c)) ?? 99;
  }
  function setup(M, diff = 'normal') {
    const N = M.naval, f = N.fleet[diff]; Object.assign(G, { mission: M, diff, maxTurn: M.turns }); field = null;
    N.boats.forEach(([r, c, name, no]) => add('MB', 'US', r, c, { call: name, unit: no }));
    N.ships.forEach(([r, c], i) => add('LS', 'SU', r, c, { call: `Ship ${i + 1}`, unit: 'Baltic Fleet' }));
    f.frigates.forEach(([r, c], i) => add('FRG', 'SU', r, c, { call: `Frigate ${i + 1}`, unit: 'Baltic Fleet', slot: i }));
    f.osas.forEach(([r, c], i) => add('OSA', 'SU', r, c, { call: `Osa ${i + 1}`, unit: 'Baltic Fleet', slot: i }));
    G.strikes.US = ['TOR']; G.skill = f.skill || 1; remember('US'); remember('SU');
  }

  /* ---- moving ---- */
  const speed = (u) => (u.hp < u.ty.n ? Math.max(1, Math.ceil(u.ty.move / 2)) : u.ty.move);
  function reach(u, max = speed(u)) {
    const best = new Map(), prev = new Map([[K(u.r, u.c), null]]); let edge = [{ r: u.r, c: u.c }];
    for (let d = 1; d <= max; d++) { const nx = []; for (const h of edge) for (const n of HX.neighbors(h.r, h.c)) { const k = K(n.r, n.c); if (prev.has(k) || !sea(n.r, n.c)) continue; const o = unitAt(n.r, n.c); if (o && o.side !== u.side) continue; prev.set(k, h); nx.push({ r: n.r, c: n.c }); if (!o) best.set(k, d); } edge = nx; }
    return { best, prev };
  }
  function pathTo(rc, r, c) { const p = []; let h = { r, c }; while (h) { p.unshift({ r: h.r, c: h.c }); h = rc.prev.get(K(h.r, h.c)); } return p; }
  const settle = (u) => { u.done = u.moved && (u.fired || !u.ammo); };
  /* sails the path; a ship that becomes seen on the way is seen, nothing stops it */
  function move(u, path) {
    const a = path[path.length - 2] || u, b = path[path.length - 1], p = HX.hexCenter(a.r, a.c), q = HX.hexCenter(b.r, b.c); if (path.length > 1) u.face = Math.atan2(q.z - p.z, q.x - p.x);
    u.r = b.r; u.c = b.c; u.moved = true; settle(u); remember('US'); remember('SU');
    if (u.type === 'LS' && way(u) <= 1) { u.offboard = u.escaped = true; G.landed++; }
  }
  function setRadar(u, on) { u.radar = on; if (on) u.lit = true; remember('US'); remember('SU'); }

  /* ---- missiles ---- */
  const guards = (t, known) => [t, ...alive(t.side).filter((e) => e !== t && e.type === 'FRG' && dist(e, t) <= NAVAL.escort && (!known || known.has(e)))].filter((e) => e.def > 0);
  const hitChance = (w, t) => Math.min(0.95, w.hit * (coast(t) ? NAVAL.coastHit : 1));
  const stopChance = (g) => Math.min(0.9, g.ty.stop * (g.side === 'SU' ? G.skill : 1));
  const canAttack = (u) => u.alive && !u.fired && u.ammo > 0;
  /* what n missiles would do: { p: chance per missile that gets through, sink, dmg: chance of any damage, stops: missiles they can shoot at } */
  function chances(w, t, n, known) {
    const g = guards(t, known), stops = []; for (const e of g) for (let i = 0; i < e.def; i++) stops.push(stopChance(e));
    const p = hitChance(w, t); let hp = new Array(t.hp + 1).fill(0); hp[t.hp] = 1;
    for (let i = 0; i < n; i++) { const q = p * (1 - (stops[i] || 0)), nx = new Array(t.hp + 1).fill(0); hp.forEach((x, h) => { if (!x) return; if (!h) { nx[0] += x; return; } nx[h] += x * (1 - q); nx[Math.max(0, h - 1)] += x * q * (1 - w.hard); nx[Math.max(0, h - 2)] += x * q * w.hard; }); hp = nx; }
    return { p, sink: hp[0], dmg: 1 - hp[t.hp], stops: stops.length, by: g.filter((e) => e !== t), n };
  }
  function odds(u, t, n = Math.min(4, u.ammo)) { return !canAttack(u) || !t.alive || t.offboard || dist(u, t) > u.ty.reach || !spotted(u.side).has(t) ? null : chances(u.ty, t, n, u.side === 'US' ? spotted('US') : null); }
  function hurt(t, d) { t.hp = Math.max(0, t.hp - d); if (!t.hp) { t.alive = false; t.radar = false; } }
  function salvo(w, t, n) {
    const shots = []; let dmg = 0;
    for (let i = 0; i < n; i++) {
      const g = guards(t)[0]; if (g) { g.def--; g.lit = true; if (rnd() < stopChance(g)) { shots.push({ stop: g, hit: false }); continue; } }
      if (rnd() < hitChance(w, t)) { const d = rnd() < w.hard ? 2 : 1; if (t.hp > 0) { dmg += Math.min(d, t.hp); hurt(t, d); } shots.push({ hit: true, kill: !t.hp }); } else shots.push({ hit: false });
    }
    return { shots, dmg, hits: shots.filter((s) => s.hit).length, stopped: shots.filter((s) => s.stop).length, killed: !t.alive };
  }
  function attack(u, t, n = 4) {
    if (!odds(u, t)) return null; n = Math.min(n, u.ammo); u.ammo -= n; u.fired = true; u.firedTurn = G.turn; u.lit = true; settle(u);
    const res = salvo(u.ty, t, n); G.log.push({ kind: 'fire', turn: G.turn, by: u.id, at: t.id, n, dmg: res.dmg }); remember('US'); remember('SU'); check(); return res;
  }
  function gunfire(u, t) { u.fired = true; const shots = [0, 1].map(() => ({ hit: t.hp > 0 && rnd() < u.ty.gunHit * (coast(t) ? 0.6 : 1) && (hurt(t, 1), true) })), dmg = shots.filter((s) => s.hit).length; check(); return { shots, dmg, hits: dmg, killed: !t.alive, guns: true }; }
  function strikeOdds(side, t) { const w = NAVAL_STRIKE[G.strikes[side][0]]; return w && t.alive && !t.offboard && spotted(side).has(t) ? chances(w, t, w.n, spotted(side)) : null; }
  function strike(side, t) { const w = NAVAL_STRIKE[G.strikes[side].shift()]; G.struck[side] = G.turn; const res = salvo(w, t, w.n); G.log.push({ kind: 'strike', turn: G.turn, at: t.id, dmg: res.dmg }); check(); return res; }

  /* ---- turns and the end ---- */
  const sunk = () => G.units.filter((u) => u.type === 'LS' && !u.alive).length, left = () => alive('SU').filter((u) => u.type === 'LS').length;
  function check() {
    if (G.over) return; const mine = alive('US');
    if (sunk() >= NAVAL.clear) G.over = 'Fleet turns back'; else if (!mine.length) G.over = 'US wiped out'; else if (!left()) G.over = 'Time';
    else if (!G.strikes.US.length && !mine.some((u) => u.ammo > 0)) G.over = 'No missiles';
  }
  function endSide() {                        // the other side's turn begins. Theirs is a fresh turn; what they did in their last one is no longer seen
    const was = G.side; G.side = other(was); if (G.side === 'US') G.turn++;
    for (const u of G.units) { u.def = u.ty.def; if (u.side === G.side) { u.moved = u.fired = u.done = u.asked = false; u.lit = u.radar; } }
    if (G.turn > G.maxTurn && !G.over) G.over = 'Time'; check(); remember('US'); remember('SU'); return [];
  }
  function score() {
    const L = sunk(), lost = G.units.filter((u) => u.side === 'US' && !u.alive).length, kills = G.units.filter((u) => u.side === 'SU' && !u.alive), grade = L < NAVAL.win ? 0 : L < NAVAL.win + 1 ? 1 : L < NAVAL.clear ? 2 : 3;
    const pts = (t) => kills.filter((u) => u.type === t).length * NAVAL_TYPES[t].pts, landPts = pts('LS'), escPts = pts('FRG') + pts('OSA'), alivePts = alive('US').length * 20, lostPts = lost * NAVAL_TYPES.MB.pts;
    return { grade, gradeName: ['Defeat', 'Marginal victory', 'Tactical victory', 'Decisive victory'][grade], sunk: L, landed: G.units.filter((u) => u.type === 'LS').length - L, lost, kills: kills.length, held: 0, escaped: 0, landPts, escPts, alivePts, lostPts, total: landPts + escPts + alivePts - lostPts };
  }

  /* ---- the computer's moves, one at a time: nextAction(side) -> { kind: 'radar' | 'move' | 'fire' | 'gun' | 'strike', u, ... } or null when the side is done; act(a) carries it out ---- */
  const nearLast = (h, turns = 2) => [...G.mem.SU].filter(([id, m]) => G.turn - m.turn <= turns && G.units.some((u) => u.id === id && u.alive)).map(([, m]) => ({ ...m, d: dist(h, m) })).sort((a, b) => a.d - b.d)[0] || null;
  function bestHex(u, val) { const rc = reach(u); let b = { v: val({ r: u.r, c: u.c }), h: null }; for (const k of rc.best.keys()) { const [r, c] = k.split(',').map(Number), v = val({ r, c }); if (v > b.v + 1e-6) b = { v, h: { r, c } }; } return b.h ? { kind: 'move', u, r: b.h.r, c: b.h.c, path: pathTo(rc, b.h.r, b.h.c) } : null; }
  function aimed(u) {                        // the Soviet boat's best target: easy to hit, and not already full of missiles this turn
    const l = [...spotted('SU')].filter((t) => dist(u, t) <= u.ty.reach).map((t) => { const o = chances(u.ty, t, Math.min(2, u.ammo)); return { t, v: o.sink + 0.4 * o.dmg + (t.ammo ? 0.1 : 0) }; }).sort((a, b) => b.v - a.v)[0];
    return l && (l.v > 0.16 || G.turn > 8) ? l.t : null;
  }
  function suAction() {
    const all = alive('SU'), ships = all.filter((u) => u.type === 'LS');
    for (const u of all) if (u.type === 'OSA' && canAttack(u)) { const t = aimed(u); if (t) return { kind: 'fire', u, t, n: 2 }; }
    for (const u of all) if (u.type === 'FRG' && !u.fired) { const t = [...spotted('SU')].filter((e) => dist(u, e) <= u.ty.gun && los(u, e)).sort((a, b) => a.hp - b.hp)[0]; if (t) return { kind: 'gun', u, t }; }
    for (const u of [...all].sort((a, b) => way(a) - way(b))) {
      if (u.asked) continue; u.asked = true; let a = null;
      if (u.type === 'LS') a = bestHex(u, (h) => -way(h) - 0.02 * Math.abs(h.c - u.c));
      else if (u.type === 'FRG') {            // stay in the middle of the ships that are left, a little ahead
        const mine = ships.filter((s, i) => i % Math.max(1, all.filter((e) => e.type === 'FRG').length) === u.slot % Math.max(1, all.filter((e) => e.type === 'FRG').length)), g = mine.length ? mine : ships;
        a = bestHex(u, (h) => -g.reduce((s, e) => s + Math.max(0, dist(h, e) - 1), 0) / (g.length || 1) - way(h) * 0.05);
      } else {                                // hunters: go where a boat was last seen, else search along the coasts ahead of the ships
        const m = nearLast(u, 3), front = ships.length ? Math.min(...ships.map(way)) : 10, wing = G.mission.naval.hunt[u.slot % 2];
        a = m && G.diff !== 'easy' ? bestHex(u, (h) => -Math.abs(dist(h, m) - (u.ammo ? 4 : 2)) - (coast(h) ? 0.2 : 0)) : bestHex(u, (h) => { const w = wing.reduce((b, q) => Math.min(b, dist(h, { r: q[0], c: q[1] }) + Math.abs(way({ r: q[0], c: q[1] }) - (front - 3)) * 1.2), 99); return -w; });
      }
      if (a) return a;
    }
    return null;
  }
  /* the Danish side played by the computer: for the balance test and the automated playthrough */
  const theirs = () => { const s = spotted('US'); return [...s]; }, ships = () => theirs().filter((e) => e.type === 'LS');
  function usAction() {
    const mine = alive('US'), armed = mine.filter((u) => u.ammo > 0), seen = theirs(), ls = ships(), can = armed.filter(canAttack);
    if (!armed.length && !G.strikes.US.length) return null;
    if (!ls.length && can.length && !mine.some((u) => u.lit)) {            // one boat looks with its radar, preferably a damaged or empty one
      const l = mine.map((u) => ({ u, n: alive('SU').filter((e) => e.type === 'LS' && sees(u, e, u, true)).length, v: (u.ammo ? 0 : 1) + (coast(u) ? 0.6 : 0) })).filter((x) => x.n).sort((a, b) => b.v + b.n * 0.3 - a.v - a.n * 0.3)[0]; if (l) return { kind: 'radar', u: l.u, on: true };
    }
    const enough = can.length >= Math.min(3, armed.length) || G.turn > 6;
    if (ls.length && can.length && enough && can.length > (G.aiKeep || 0)) {
      const plan = ls.map((t) => { const o = chances(NAVAL_TYPES.MB, t, 4 * Math.min(3, can.length), null); return { t, v: o.sink - o.stops * 0.03 + (t.hp < t.ty.n ? 0.4 : 0) }; }).sort((a, b) => b.v - a.v)[0];
      if (plan.v > 0.3) { const o = chances(NAVAL_TYPES.MB, plan.t, 4, null); if (o.stops <= 1 && G.strikes.US.length && G.turn > 3 && can.length < 3) return { kind: 'strike', t: plan.t }; const u = can.sort((a, b) => b.lit - a.lit || b.ammo - a.ammo)[0]; return { kind: 'fire', u, t: plan.t, n: chances(NAVAL_TYPES.MB, plan.t, 2, null).sink > 0.7 ? 2 : 4 }; }
    }
    if (ls.length && !can.length && G.strikes.US.length && G.turn > 3) return { kind: 'strike', t: ls.sort((a, b) => a.hp - b.hp)[0] };
    for (const u of mine) {
      if (u.asked || u.moved) continue; u.asked = true; if (u.radar) return { kind: 'radar', u, on: false };
    }
    for (const u of mine) {
      if (u.moved || u.asked === 2) continue; u.asked = 2; const foes = [...G.mem.US].filter(([id, m]) => G.turn - m.turn <= 2 && G.units.some((e) => e.id === id && e.alive && !e.offboard)).map(([id, m]) => ({ ...m, ls: G.units.find((e) => e.id === id).type === 'LS' }));
      const front = foes.filter((f) => f.ls), goal = front.length ? front : [{ r: Math.min(8, -10 + G.turn * 2), c: 0 }];
      const a = bestHex(u, (h) => { const d = Math.min(...goal.map((g) => dist(h, g))), danger = foes.filter((f) => !f.ls).reduce((s, f) => s + (dist(h, f) <= 2 ? 3 : 0), 0); return (coast(h) ? 4 : 0) - Math.abs(d - 7) * 0.45 - danger - mine.filter((m) => m !== u && dist(m, h) <= 1).length * 0.4; });
      if (a) return a;
    }
    return null;
  }
  const nextAction = (side) => (G.over ? null : side === 'US' ? usAction() : suAction());
  function act(a) {
    if (a.kind === 'radar') return setRadar(a.u, a.on); if (a.kind === 'move') return move(a.u, a.path); if (a.kind === 'fire') return attack(a.u, a.t, a.n); if (a.kind === 'gun') return gunfire(a.u, a.t); if (a.kind === 'strike') return strike('US', a.t);
  }
  function aiTurnHeadless(side) { let n = 0, a; while (n++ < 200 && (a = nextAction(side))) act(a); }

  return { G, T, K, HX, TYPES: NAVAL_TYPES, STRIKES: NAVAL_STRIKE, CLASSES: { ship: { name: 'Ship', good: '', weak: '' } }, dist, alive, unitAt, sea, coast, los, losU: (u, a, b) => los(a, b), sees, eyes, spotted, remember, shown, setup, speed, reach, pathTo, move, setRadar, canAttack, odds, chances, guards, attack, gunfire, strikeOdds, strike, endSide, score, sunk, left, way, nextAction, act, aiTurnHeadless, morState: () => 'steady', updateObjectives() {} };
}
