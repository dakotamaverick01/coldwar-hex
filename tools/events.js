/* ============================================================
   MISSION EVENTS: things that happen during a battle, written as data on the mission (M.events, M.tasks) and played the same way
   by the page and by the balance test.

   event = { id, when, do: [actions], say, hard }          fires once, at the start of your turn
     when (all must hold): turn: n | taken: 'Place', by: 'SU' | killed: share of the Soviet force | lost: share of yours |
                           after: event id, wait: turns | done: task id | failed: task id | ifNot: event id that must not have fired
     say = the radio line you hear. hard: true = not on easy
   actions:
     { units: ['M1', ...], side, at: 'N' | 'S' | 'E' | 'W' | 'Place' | [row, col], drop }     reinforcements (drop = by helicopter, lands in the open)
     { barrage: 'Place' | [row, col] | 'front', by: 'SU' | 'US', guns, wide }      warned now, lands when your turn ends. Drive out of it.
                                                                      'front' = wherever the other side stands thickest in known places
     { weather: 'fog' | 'rain' | 'clear' }                            changes how far everyone sees; no air strikes in fog
     { strike: 'A10' }   { ammo: 'US' }   { turns: n }                one more air strike, full ammo for everyone, a longer battle
     { place: objective, owner }                                      a new objective
   task = { id, name, hexes | town, by: turn, hold, pts, tip }        side objective: reach it by that turn (any ground unit, no enemy on it),
                                                                      or with hold: still be its owner when that turn starts
   ============================================================ */
const WEATHER = { fog: { see: 0.55, name: 'Fog' }, rain: { see: 0.8, name: 'Rain' }, clear: { see: 1, name: 'Clear' } };
function makeEvents(X) {
  const { G, T, K, HX, dist, alive, addUnit, freeNear, takeLoss, shake, covered, checkOver, rnd } = X;
  const M = () => G.mission || {}, other = (s) => (s === 'US' ? 'SU' : 'US');
  const hexesOf = (name) => { const o = G.objectives.find((o) => o.name === name) || G.tasks.find((t) => t.name === name); return o ? o.hexes : null; };
  function setup(objOf) {                    // called once by setupMission
    G.fired = new Map(); G.barrages = []; G.objOf = objOf; G.sky = WEATHER[M().sky] ? M().sky : 'clear';
    G.tasks = (M().tasks || []).map((t) => ({ ...t, hexes: objOf(t).hexes.map((h) => ({ r: h.r, c: h.c })), state: 'open' }));
  }
  function edge(at) {                         // a spot on the edge of the board, or at a named place
    if (Array.isArray(at)) return { r: at[0], c: at[1] };
    const h = hexesOf(at); if (h) return h[0];
    let best = null; const v = { N: (t) => -t.r, S: (t) => t.r, W: (t) => -t.c, E: (t) => t.c }[at] || ((t) => t.r), off = at === 'N' || at === 'S' ? (t) => Math.abs(t.c) : (t) => Math.abs(t.r - 2);
    for (const t of X.all()) { if (t.kind === 'river') continue; const s = v(t) * 3 - off(t) * 0.5 + (t.road ? 1.5 : 0); if (!best || s > best.s) best = { s, r: t.r, c: t.c }; }
    return best;
  }
  function met(w) {
    const share = (s) => { const a = G.units.filter((u) => u.side === s); return a.filter((u) => !u.alive).length / (a.length || 1); };
    if (w.turn && G.turn < w.turn) return false;
    if (w.taken && !G.objectives.some((o) => o.name === w.taken && o.owner === (w.by || 'US'))) return false;
    if (w.killed && share('SU') < w.killed) return false;
    if (w.lost && share('US') < w.lost) return false;
    if (w.after && !(G.fired.has(w.after) && G.turn >= G.fired.get(w.after) + (w.wait || 1))) return false;
    if (w.ifNot && G.fired.has(w.ifNot)) return false;
    for (const [k, s] of [['done', 'done'], ['failed', 'failed']]) if (w[k] && !G.tasks.some((t) => t.id === w[k] && t.state === s)) return false;
    return true;
  }
  function front(by) {                        // the middle of the thickest group of enemies the shooting side knows of
    const kn = X.known(by); let best = null;
    for (const k of kn) { if (k.u.ty.air) continue; const n = kn.filter((q) => dist(q, k) <= 2).length; if (!best || n > best.n) best = { n, r: k.r, c: k.c }; }
    return best;
  }
  function act(a, ev) {
    if (a.units) {
      const side = a.side || 'US', at = edge(a.at || (side === 'US' ? 'S' : 'N')), got = [];
      for (const type of a.units) { const h = freeNear(at.r, at.c); if (!h) continue; const u = addUnit(type, side, h.r, h.c, { late: true }); got.push(u); }
      if (typeof OOB !== 'undefined') OOB.nameLate(G.units, got);
      if (got.length) ev.push({ kind: 'reinforce', side, units: got, drop: !!a.drop, r: at.r, c: at.c });
    } else if (a.barrage) {
      const by = a.by || 'SU', at = a.barrage === 'front' ? front(by) : edge(a.barrage); if (!at || !T(at.r, at.c)) return;
      const b = { by, r: at.r, c: at.c, hexes: HX.hexesWithin(at.r, at.c, a.wide || 2).filter((h) => T(h.r, h.c)), guns: a.guns || 1, turn: G.turn }; G.barrages.push(b); ev.push({ kind: 'warn', b });
    } else if (a.weather) { G.sky = a.weather; ev.push({ kind: 'weather', to: a.weather }); }
    else if (a.strike) { G.strikes[a.side || 'US'].push(a.strike); ev.push({ kind: 'strikes' }); }
    else if (a.ammo) { for (const u of alive(a.ammo)) u.ammo = u.ty.ammo; ev.push({ kind: 'ammo', side: a.ammo }); }
    else if (a.turns) { G.maxTurn += a.turns; ev.push({ kind: 'turns', n: a.turns }); }
    else if (a.place) { const o = G.objOf(a.place), n = { name: o.name, hexes: o.hexes.map((t) => ({ r: t.r, c: t.c })), pts: o.pts, owner: a.owner || 'SU' }; if (n.hexes.length) { G.objectives.push(n); ev.push({ kind: 'place', o: n }); } }
  }
  function tasks(ev) {
    for (const t of G.tasks) {
      if (t.state !== 'open') continue;
      const here = t.hexes.map((h) => X.unitAt(h.r, h.c)).filter((u) => u && !u.ty.air), us = here.some((u) => u.side === 'US'), su = here.some((u) => u.side === 'SU');
      if (t.hold) { if (su && !us) t.state = 'failed'; else if (G.turn >= t.by) t.state = 'done'; }
      else if (us && !su) t.state = 'done'; else if (G.turn > t.by) t.state = 'failed';
      if (t.state !== 'open') ev.push({ kind: 'task', t });
    }
  }
  function turn(ev) {                         // start of your turn
    if (!G.fired || G.over) return;
    tasks(ev);
    for (const e of M().events || []) {
      if (G.fired.has(e.id) || (e.hard && G.diff === 'easy') || !met(e.when)) continue;
      G.fired.set(e.id, G.turn); if (e.say) ev.push({ kind: 'radio', text: e.say, from: e.from || '' });
      for (const a of e.do || []) act(a, ev);
    }
  }
  function land(ev) {                         // end of your turn: the shells arrive, on whoever is still there
    if (!G.barrages) return;
    for (const b of G.barrages) {
      const hits = [];
      for (const u of G.units) {
        if (!u.alive || u.offboard || u.ty.air || !b.hexes.some((h) => h.r === u.r && h.c === u.c)) continue;
        const t = T(u.r, u.c), p = Math.max(0.05, 0.34 - u.ty.arm * 0.07) * b.guns * (u.dug ? 0.5 : 1) * (covered(t) ? 0.75 : 1); let dmg = 0;
        for (let i = 0; i < u.hp; i++) if (rnd() < p) dmg++;
        const killed = takeLoss(u, dmg, true); shake(u, u.dug ? 2 : 3.5); hits.push({ u, dmg, killed });
      }
      ev.push({ kind: 'barrage', b, hits });
    }
    G.barrages = []; checkOver();
  }
  const danger = (side, h) => (G.barrages || []).some((b) => b.by !== side && side === 'US' && b.hexes.some((x) => x.r === h.r && x.c === h.c));
  const see = () => (WEATHER[G.sky] || WEATHER.clear).see;
  return { setup, turn, land, danger, see };
}
