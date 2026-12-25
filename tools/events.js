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
                                                                      by US: the guns pick the thickest group near that place themselves, and wait when there is none. fixed: true = exactly there
     { weather: 'fog' | 'rain' | 'snow' | 'clear' }                          changes how far everyone sees; no air strikes in fog or snow (`grounded`)
     { strike: 'A10' }   { ammo: 'US' }   { turns: n }                one more air strike, full ammo for everyone, a longer battle
     { place: objective, owner }                                      a new objective
   task = { id, name, hexes | town, by: turn, hold, pts, tip }        side objective: reach it by that turn (any ground unit, no enemy on it),
                                                                      or with hold: still be its owner when that turn starts
   ============================================================ */
const WEATHER = { snow: { see: 0.65, name: 'Snow', grounded: 'the snow' }, fog: { see: 0.55, name: 'Fog', grounded: 'the fog' }, rain: { see: 0.8, name: 'Rain' }, clear: { see: 1, name: 'Clear' } };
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
  /* Where our own guns fire. They look for the spot that catches the most enemies they know of, best of all on dry land, clear of our own platoons,
     and near the named place when it is worth it. -> { r, c, n, near } or null when there is nothing worth a salvo (the owner, 24 Dec: "a concentration of units") */
  function aimAt(a, least) {
    const kn = X.known('US').filter((k) => !k.u.ty.air), us = alive('US').filter((u) => !u.ty.air && !u.offboard), wide = a.wide || 2, home = a.barrage === 'front' ? null : edge(a.barrage), seen = new Set(); let best = null;
    for (const k of kn) for (const h of HX.hexesWithin(k.r, k.c, wide)) {
      const key = h.r + ',' + h.c, t = T(h.r, h.c); if (!t || seen.has(key)) continue; seen.add(key);
      const n = kn.filter((q) => dist(q, h) <= wide).length, own = us.filter((q) => dist(q, h) <= wide).length, off = home ? dist(home, h) : 0; if (n < least || own) continue;
      const s = n + kn.filter((q) => dist(q, h) <= 1).length * 0.2 - (t.kind === 'river' ? 0.7 : 0) - Math.min(1.5, off * 0.12); if (!best || s > best.s) best = { s, n, r: h.r, c: h.c, near: !home || off <= wide + 1 };
    }
    return best;
  }
  const ourGuns = (a) => a.barrage && a.by === 'US' && !a.fixed;
  function fire(a, at, ev) { const b = { by: 'US', r: at.r, c: at.c, hexes: HX.hexesWithin(at.r, at.c, a.wide || 2).filter((h) => T(h.r, h.c)), guns: a.guns || 1, turn: G.turn }; G.barrages.push(b); ev.push({ kind: 'warn', b }); }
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
    for (const w of (G.guns || []).slice()) { const at = aimAt(w.a, 1); if (!at) continue; G.guns.splice(G.guns.indexOf(w), 1); ev.push({ kind: 'radio', text: 'Our guns have a target now. Shells land when you end the turn.', from: 'Artillery' }); fire(w.a, at, ev); }      // guns that held their fire
    for (const e of M().events || []) {
      if (G.fired.has(e.id) || (e.hard && G.diff === 'easy') || !met(e.when)) continue;
      G.fired.set(e.id, G.turn); const g = (e.do || []).find(ourGuns), at = g && aimAt(g, 2), say = !g || at && at.near ? e.say : at ? 'A group of them stands in the open. Our guns are firing there.' : 'Our guns are ready, but they see nothing worth a salvo. They will fire as soon as you spot a target.';
      if (say) ev.push({ kind: 'radio', text: say, from: g && !(at && at.near) ? 'Artillery' : e.from || '' });
      for (const a of e.do || []) if (a !== g) act(a, ev); else if (at) fire(a, at, ev); else (G.guns = G.guns || []).push({ a: { ...a } });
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
/* What happens in each battle. The format is at the top of this file. Places are real, the events are invented. */
const MISSION_EVENTS = {
  1: { tasks: [{ id: 'east', name: 'North wood', hexes: [[-10, 3], [-9, 3], [-9, 4]], by: 5, pts: 40, win: 'An A-10 is yours.' }],
    events: [
      { id: 'guns', when: { turn: 3 }, from: 'Scouts', say: 'Guns firing to the north. Shells are coming down on the village.', do: [{ barrage: 'Village', by: 'SU' }] },
      { id: 'air', when: { done: 'east' }, from: 'Battalion', say: 'Good view from that wood. We are sending you an A-10.', do: [{ strike: 'A10' }] },
      { id: 'leo', when: { turn: 5 }, from: 'Battalion', say: 'Four West German Leopard platoons are coming up from the south.', do: [{ units: ['LEO', 'LEO', 'LEO', 'LEO'], at: 'S' }] },
      { id: 'guns2', when: { turn: 7 }, from: 'Scouts', say: 'Their guns have found you. Move out of the red area.', do: [{ barrage: 'front', by: 'SU', guns: 2, wide: 3 }] },
    ] },
  2: { tasks: [{ id: 'ford', name: 'West wood', hexes: [[5, -7], [5, -6], [5, -5]], by: 3, pts: 40, win: 'Our guns fire on the village.' }],
    events: [
      { id: 'fire', when: { done: 'ford' }, from: 'Artillery', say: 'We can see the village from your wood. Firing now.', do: [{ barrage: 'Village', by: 'US' }] },
      { id: 'sm', when: { taken: 'Village' }, from: 'Scouts', say: 'They have the range of the village. Shells are coming.', do: [{ barrage: 'Village', by: 'SU' }] },
      { id: 'brad', when: { turn: 5 }, from: 'Battalion', say: 'Two Bradley platoons are joining you from the south.', do: [{ units: ['M2', 'M2'], at: 'S' }] },
      { id: 'back', when: { taken: 'Bridge' }, from: 'Scouts', say: 'T-80s are coming from the north to take the bridge back.', do: [{ units: ['T80', 'T80', 'BMP2', 'BMP2'], side: 'SU', at: 'N' }] },
      { id: 'rain', when: { turn: 8 }, from: 'Battalion', say: 'Rain is coming in from the west. You will not see as far.', do: [{ weather: 'rain' }] },
    ] },
  3: { tasks: [{ id: 'cork', name: 'South road', hexes: [[7, -2], [8, -2], [9, -2]], by: 7, hold: true, pts: 40, win: 'An A-10 is yours.' }],
    events: [
      { id: 'mines', when: { turn: 2 }, from: 'Artillery', say: 'Our guns are laid on the bridge. Shells land when you end the turn.', do: [{ barrage: 'Bridge', by: 'US' }] },
      { id: 'gun', when: { killed: 0.3 }, from: 'Scouts', say: 'The column has called for gunships.', do: [{ units: ['MI24'], side: 'SU', at: 'N' }] },
      { id: 'air', when: { done: 'cork' }, from: 'Battalion', say: 'The south road held. An A-10 is on the way.', do: [{ strike: 'A10' }] },
      { id: 'late', when: { lost: 0.4 }, from: 'Battalion', say: 'We are sending you a Bradley platoon.', do: [{ units: ['M2'], at: 'S' }] },
    ] },
  4: { tasks: [{ id: 'road', name: 'Forward wood', hexes: [[-9, -11], [-9, -12], [-10, -11]], by: 5, pts: 40, win: 'Our guns fire on their column.' }],
    events: [
      { id: 'guns', when: { turn: 3 }, from: 'Scouts', say: 'Rocket launchers are firing. The south road is the target.', do: [{ barrage: 'South road', by: 'SU' }] },
      { id: 'cb', when: { done: 'road' }, from: 'Artillery', say: 'We see their column from there. Firing now.', do: [{ barrage: 'front', by: 'US', guns: 1.3 }] },
      { id: 'leo', when: { turn: 5 }, from: 'Battalion', say: 'Four West German Leopard platoons are coming up from the south.', do: [{ units: ['LEO', 'LEO', 'LEO', 'LEO'], at: 'S' }] },
    ] },
  5: { events: [
      { id: 'prep', when: { turn: 2 }, from: 'Artillery', say: 'We are firing on the village before you go in.', do: [{ barrage: 'Village', by: 'US' }] },
      { id: 'para', when: { taken: 'Bridge' }, hard: true, from: 'Scouts', say: 'Paratroopers are landing on the south bank, and T-80s are coming from the north.', do: [{ units: ['T80', 'T80', 'T80', 'BMP2'], side: 'SU', at: 'N' }, { units: ['VDV', 'VDV'], side: 'SU', at: [3, 5], drop: true }] },
      { id: 'brad', when: { turn: 6 }, from: 'Battalion', say: 'Two Bradley platoons are joining you from the south.', do: [{ units: ['M2', 'M2'], at: 'S' }] },
      { id: 'dry', when: { turn: 7 }, from: 'Battalion', say: 'The rain is over. An A-10 can fly.', do: [{ weather: 'clear' }, { strike: 'A10' }] },
    ], sky: 'rain' },
  6: { tasks: [{ id: 'cork', name: 'South road', hexes: [[7, -2], [8, -2], [9, -2]], by: 6, hold: true, pts: 40, win: 'An A-10 is yours.' }],
    events: [
      { id: 'air', when: { done: 'cork' }, from: 'Battalion', say: 'The south road held. An A-10 is on the way.', do: [{ strike: 'A10' }] },
      { id: 'para', when: { killed: 0.3 }, hard: true, from: 'Scouts', say: 'Paratroopers are landing beside the road to clear a way for the trucks.', do: [{ units: ['VDV', 'VDV'], side: 'SU', at: [4, 3], drop: true }] },
      { id: 'fog', when: { turn: 9 }, from: 'Battalion', say: 'Evening fog is coming up from the river. No air strikes in fog.', do: [{ weather: 'fog' }] },
    ] },
  7: { tasks: [{ id: 'north', name: 'Sachsenvorwerk', town: 'Sachsenvorwerk', by: 7, hold: true, pts: 50, win: 'An A-10 is yours.' }],
    events: [
      { id: 'guns', when: { turn: 3 }, from: 'Scouts', say: 'Rockets are coming. The target is Rudolphstein.', do: [{ barrage: 'Rudolphstein', by: 'SU' }] },
      { id: 'air', when: { done: 'north' }, from: 'Battalion', say: 'Sachsenvorwerk held. An A-10 is on the way.', do: [{ strike: 'A10' }] },
      { id: 'para', when: { turn: 5 }, hard: true, from: 'Trains', say: 'Helicopters over the autobahn behind you. Paratroopers are landing near Moos.', do: [{ units: ['VDV', 'VDV'], side: 'SU', at: [9, 3], drop: true }] },
      { id: 'leo', when: { turn: 6 }, from: 'Battalion', say: 'Two West German Leopard platoons are coming up the autobahn.', do: [{ units: ['LEO', 'LEO'], at: 'S' }] },
      { id: 'guns2', when: { turn: 9 }, hard: true, from: 'Scouts', say: 'They are shelling our tanks. Move out of the red area.', do: [{ barrage: 'front', by: 'SU' }] },
    ] },
  8: { tasks: [{ id: 'tower', name: 'Tower', hexes: [[1, 4], [1, 5], [0, 5]], by: 4, pts: 40, win: 'An A-10 is yours.' }],
    events: [
      { id: 'air', when: { done: 'tower' }, from: 'Control tower', say: 'We have our radio back. An A-10 is on the way.', do: [{ strike: 'A10' }] },
      { id: 'fire', when: { turn: 3 }, from: 'Artillery', say: 'Our guns are laid on the village of Pirk. Shells land when you end the turn.', do: [{ barrage: [0, 8], by: 'US' }] },
      { id: 'late', when: { lost: 0.3 }, from: 'Battalion', say: 'We are sending you two Bradley platoons.', do: [{ units: ['M2', 'M2'], at: [18, 4] }] },
    ] },
  9: { tasks: [{ id: 'tower', name: 'Tower', hexes: [[1, 4], [1, 5], [0, 5]], by: 7, hold: true, pts: 40, win: 'An A-10 is yours.' }],
    events: [
      { id: 'guns', when: { turn: 3 }, from: 'Scouts', say: 'They are shelling our tanks. Move out of the red area.', do: [{ barrage: 'front', by: 'SU' }] },
      { id: 'air', when: { done: 'tower' }, from: 'Control tower', say: 'We are still here. An A-10 is on the way.', do: [{ strike: 'A10' }] },
      { id: 'gun', when: { killed: 0.35 }, from: 'Scouts', say: 'The column has called for gunships.', do: [{ units: ['MI24'], side: 'SU', at: 'N' }] },
      { id: 'late', when: { lost: 0.2 }, from: 'Battalion', say: 'We are sending you two Bradley platoons.', do: [{ units: ['M2', 'M2'], at: [18, 4] }] },
    ] },
  10: { tasks: [{ id: 'yard', name: 'Rail yard', hexes: [[-1, 7], [-1, 8], [0, 9]], by: 6, hold: true, pts: 50, win: 'An A-10 is yours.' }],
    events: [
      { id: 'guns', when: { turn: 3 }, from: 'Scouts', say: 'Shells are on the way to the old town.', do: [{ barrage: 'Old town', by: 'SU' }] },
      { id: 'para', when: { turn: 4 }, hard: true, from: 'Trains', say: 'Helicopters behind us. Paratroopers are landing in the wood.', do: [{ units: ['VDV', 'VDV'], side: 'SU', at: [9, 4], drop: true }] },
      { id: 'leo', when: { turn: 6 }, from: 'Battalion', say: 'Three West German Leopard platoons are coming up from the south.', do: [{ units: ['LEO', 'LEO', 'LEO'], at: 'S' }] },
      { id: 'air', when: { done: 'yard' }, from: 'Battalion', say: 'The rail yard held. An A-10 is on the way.', do: [{ strike: 'A10' }] },
    ] },
  11: { sky: 'fog', tasks: [{ id: 'yard', name: 'Rail yard', hexes: [[-1, 7], [-1, 8], [0, 9]], by: 5, pts: 50, win: 'Full ammo for everyone.' }],
    events: [
      { id: 'prep', when: { turn: 2 }, from: 'Artillery', say: 'We are firing on the main bridge before you go in.', do: [{ barrage: 'Main bridge', by: 'US' }] },
      { id: 'sun', when: { turn: 4 }, from: 'Battalion', say: 'The fog is lifting. Planes can fly.', do: [{ weather: 'clear' }] },
      { id: 'train', when: { done: 'yard' }, from: 'Trains', say: 'We are unloading at the rail yard. Everyone has full ammo.', do: [{ ammo: 'US' }] },
      { id: 'back', when: { taken: 'Old town' }, from: 'Scouts', say: 'T-64s are coming down from Hof to take the old town back.', do: [{ units: ['T64', 'T64'], side: 'SU', at: 'N' }] },
      { id: 'brad', when: { turn: 6 }, from: 'Battalion', say: 'Two Bradley platoons are joining you from the south.', do: [{ units: ['M2', 'M2'], at: 'S' }] },
    ] },
  12: { sky: 'rain', events: [
      { id: 'prep', when: { turn: 2 }, from: 'Artillery', say: 'We are firing on Mödlareuth before you go in.', do: [{ barrage: 'Mödlareuth', by: 'US' }] },
      { id: 'back', when: { taken: 'Mödlareuth' }, from: 'Scouts', say: 'They have the range of Mödlareuth. Shells are coming.', do: [{ barrage: 'Mödlareuth', by: 'SU' }] },
      { id: 'brad', when: { turn: 5 }, from: 'Battalion', say: 'Two Bradley platoons are joining you from the south.', do: [{ units: ['M2', 'M2'], at: 'S' }] },
      { id: 'dry', when: { turn: 8 }, from: 'Battalion', say: 'The rain is over. An A-10 can fly.', do: [{ weather: 'clear' }, { strike: 'A10' }] },
    ] },
  13: { sky: 'fog', events: [
      { id: 'near', when: { turn: 2 }, from: 'Listening post', say: 'Engines in the fog, close to the ski lift.', do: [] },
      { id: 'guns', when: { turn: 3 }, from: 'Listening post', say: 'We hear their gunners. The tower is the target.', do: [{ barrage: 'Listening post', by: 'SU' }] },
      { id: 'para', when: { turn: 4 }, hard: true, from: 'Trains', say: 'Helicopters south of the hill. Paratroopers are landing.', do: [{ units: ['VDV', 'VDV'], side: 'SU', at: [6, -3], drop: true }] },
      { id: 'sun', when: { turn: 5 }, from: 'Listening post', say: 'The fog is lifting. An A-10 can fly.', do: [{ weather: 'clear' }, { strike: 'A10' }] },
      { id: 'guns2', when: { turn: 5 }, from: 'Listening post', say: 'Now they can see the hill, and their guns are firing again. Move out of the red area.', do: [{ barrage: 'front', by: 'SU', guns: 2, wide: 3 }] },
      { id: 'brad', when: { turn: 6 }, from: 'Battalion', say: 'Two Bradley platoons are coming up the forest road.', do: [{ units: ['M2', 'M2'], at: [13, 6] }] },
    ] },
  14: { events: [
      { id: 'prep', when: { turn: 2 }, from: 'Artillery', say: 'We may not hit the tower. We are firing on the ski lift.', do: [{ barrage: 'Ski lift', by: 'US' }] },
      { id: 'para', when: { taken: 'Listening post' }, from: 'Listening post', say: 'Paratroopers are landing west of the tower.', do: [{ units: ['VDV', 'VDV'], side: 'SU', at: [-6, -9], drop: true }] },
      { id: 'dark', when: { turn: 6 }, from: 'Battalion', say: 'Fog is coming up the hill. No air strikes in fog.', do: [{ weather: 'fog' }] },
    ] },
  15: { tasks: [{ id: 'fwd', name: 'Laubersreuth', town: 'Laubersreuth', by: 5, hold: true, pts: 60, win: 'Two A-10s are yours.' }],
    events: [
      { id: 'guns', when: { turn: 3 }, from: 'Scouts', say: 'Rockets are coming. The target is the autobahn exit.', do: [{ barrage: 'Autobahn exit', by: 'SU', wide: 3 }] },
      { id: 'air', when: { done: 'fwd' }, from: 'Battalion', say: 'Laubersreuth held them up. Two A-10s are on the way.', do: [{ strike: 'A10' }, { strike: 'A10' }] },
      { id: 'leo', when: { turn: 5 }, from: 'Brigade', say: 'A West German Leopard company is coming up the autobahn.', do: [{ units: ['LEO', 'LEO', 'LEO'], at: [23, -17] }] },
      { id: 'para', when: { turn: 7 }, hard: true, from: 'Trains', say: 'Helicopters over Straas. Paratroopers are landing.', do: [{ units: ['VDV', 'VDV', 'VDV'], side: 'SU', at: [13, -9], drop: true }] },
      { id: 'rain', when: { turn: 8 }, from: 'Battalion', say: 'Rain is coming in from the west. You will not see as far.', do: [{ weather: 'rain' }] },
      { id: 'brad', when: { turn: 9 }, from: 'Brigade', say: 'Three Bradley platoons are coming up from the south.', do: [{ units: ['M2', 'M2', 'M2'], at: [23, 4] }] },
      { id: 'guns2', when: { turn: 11 }, from: 'Scouts', say: 'They are shelling Münchberg. Move out of the red area.', do: [{ barrage: 'Münchberg', by: 'SU', wide: 3 }] },
      { id: 'dry', when: { turn: 12 }, from: 'Battalion', say: 'The rain is over. An A-10 can fly.', do: [{ weather: 'clear' }, { strike: 'A10' }] },
    ] },
  16: { tasks: [{ id: 'west', name: 'Straas', town: 'Straas', by: 5, pts: 60, win: 'Leopards come up the autobahn.' }],
    events: [
      { id: 'prep', when: { turn: 2 }, from: 'Artillery', say: 'We are firing on Münchberg before you go in.', do: [{ barrage: 'Münchberg', by: 'US', wide: 3 }] },
      { id: 'leo', when: { done: 'west' }, from: 'Brigade', say: 'The autobahn is open. A West German Leopard company is on its way.', do: [{ units: ['LEO', 'LEO', 'LEO', 'LEO'], at: [23, -17] }] },
      { id: 'back', when: { taken: 'Münchberg' }, from: 'Scouts', say: 'T-80s are coming from the north to take the town back.', do: [{ units: ['T80', 'T80', 'BMP2', 'BMP2'], side: 'SU', at: [-23, 6] }] },
      { id: 'guns', when: { turn: 7 }, from: 'Scouts', say: 'They are shelling our tanks. Move out of the red area.', do: [{ barrage: 'front', by: 'SU', wide: 3 }] },
      { id: 'brad', when: { turn: 8 }, from: 'Brigade', say: 'Three Bradley platoons are joining you from the south.', do: [{ units: ['M2', 'M2', 'M2'], at: [23, 4] }] },
      { id: 'air', when: { taken: 'Autobahn exit' }, from: 'Battalion', say: 'You have the exit. An A-10 is on the way.', do: [{ strike: 'A10' }] },
      { id: 'para', when: { turn: 10 }, hard: true, from: 'Trains', say: 'Paratroopers are landing south of Münchberg.', do: [{ units: ['VDV', 'VDV', 'VDV'], side: 'SU', at: [15, 4], drop: true }] },
    ] },
  17: { tasks: [{ id: 'moos', name: 'Moos', town: 'Moos', by: 5, pts: 40, win: 'Leopards come to meet you.' }],
    events: [
      { id: 'para', when: { turn: 3 }, hard: true, from: 'Scouts', say: 'Paratroopers are landing at the south end of the bridge.', do: [{ units: ['VDV', 'VDV', 'VDV'], side: 'SU', at: [2, 2], drop: true }] },
      { id: 'cover', when: { turn: 4 }, from: 'Artillery', say: 'We are covering you. Shells land behind you when you end the turn.', do: [{ barrage: 'front', by: 'US' }] },
      { id: 'leo', when: { done: 'moos' }, from: 'Battalion', say: 'Two West German Leopard platoons are holding the way out for you.', do: [{ units: ['LEO', 'LEO'], at: [8, -1] }] },
      { id: 'guns', when: { turn: 6 }, from: 'Scouts', say: 'They are shelling the bridge. Get off it.', do: [{ barrage: 'Autobahn bridge', by: 'SU' }] },
    ] },
  18: { tasks: [{ id: 'bridge', name: 'St. Michael’s bridge', hexes: [[-7, 0], [-7, -1], [-6, 0]], by: 4, hold: true, pts: 50, win: 'An A-10 is yours.' }],
    events: [
      { id: 'guns', when: { turn: 3 }, from: 'Scouts', say: 'They have the range of the town hall. Shells are coming.', do: [{ barrage: 'Town hall', by: 'SU' }] },
      { id: 'air', when: { done: 'bridge' }, from: 'Battalion', say: 'The bridge held them up. An A-10 is on the way.', do: [{ strike: 'A10' }] },
      { id: 'para', when: { turn: 5 }, hard: true, from: 'Trains', say: 'Helicopters over the rail yard. Paratroopers are landing.', do: [{ units: ['VDV', 'VDV'], side: 'SU', at: [10, 4], drop: true }] },
      { id: 'brad', when: { turn: 6 }, from: 'Battalion', say: 'Two Bradley platoons are coming in from the south.', do: [{ units: ['M2', 'M2'], at: 'S' }] },
      { id: 'guns2', when: { turn: 7 }, from: 'Scouts', say: 'Rockets on St. Mary’s Church. Get off the square.', do: [{ barrage: 'St. Mary’s Church', by: 'SU', guns: 2, wide: 3 }] },
    ] },
  19: { events: [
      { id: 'prep', when: { turn: 2 }, from: 'Artillery', say: 'We are firing on the main station before you go in.', do: [{ barrage: 'Main station', by: 'US' }] },
      { id: 'train', when: { taken: 'Main station' }, from: 'Trains', say: 'We are unloading at the station. Everyone has full ammo.', do: [{ ammo: 'US' }] },
      { id: 'brad', when: { turn: 4 }, from: 'Battalion', say: 'Two Bradley platoons are joining you from the south.', do: [{ units: ['M2', 'M2'], at: 'S' }] },
      { id: 'rain', when: { turn: 6 }, from: 'Battalion', say: 'Rain is coming in. You will not see as far.', do: [{ weather: 'rain' }] },
      { id: 'back', when: { taken: 'St. Mary’s Church' }, from: 'Scouts', say: 'T-64s are coming down from the river to take the church back.', do: [{ units: ['T64', 'T64'], side: 'SU', at: 'N' }] },
    ] },
  20: { tasks: [{ id: 'west', name: 'West road', hexes: [[-6, -8], [-6, -9], [-5, -8]], by: 6, hold: true, pts: 50, win: 'Another missile boat is yours.' }],
    events: [
      { id: 'guns', when: { turn: 2 }, from: 'Scouts', say: 'Their ships are shelling the harbor. Get out of the red area.', do: [{ barrage: 'Harbor', by: 'SU' }] },
      { id: 'mortar', when: { turn: 4 }, from: 'Artillery', say: 'Our howitzers have the range. They fire where they stand thickest.', do: [{ barrage: 'front', by: 'US' }] },
      { id: 'cent', when: { turn: 6 }, from: 'Brigade', say: 'Two Centurion platoons are coming up from the south.', do: [{ units: ['CENT', 'CENT'], at: 'S' }] },
      { id: 'boat', when: { done: 'west' }, from: 'Navy', say: 'You kept the west road. Missile boat Sehested is ready to fire for you.', do: [{ strike: 'BOAT' }] },
      { id: 'para', when: { turn: 7 }, hard: true, from: 'Trains', say: 'Helicopters behind us. Paratroopers are landing south of the station.', do: [{ units: ['VDV', 'VDV'], side: 'SU', at: [7, 6], drop: true }] },
    ] },
  21: { tasks: [{ id: 'road', name: 'Beach road', hexes: [[-3, 1], [-2, 1], [-2, 2]], by: 5, hold: true, pts: 50, win: 'A rifle platoon and a TOW team join you.' }],
    events: [
      { id: 'guns', when: { turn: 3 }, from: 'Scouts', say: 'Their guns are ranging on the harbor. Get out of the red area.', do: [{ barrage: 'Harbor', by: 'SU' }] },
      { id: 'point', when: { turn: 4 }, hard: true, from: 'Harbor office', say: 'Helicopters over the lighthouse. Paratroopers are landing behind the harbor.', do: [{ units: ['VDV', 'VDV'], side: 'SU', at: [-4, 6], drop: true }] },
      { id: 'help', when: { done: 'road' }, from: 'Brigade', say: 'The beach road is ours. A rifle platoon and a TOW team are with you.', do: [{ units: ['INF', 'TOW'], at: 'S' }] },
      { id: 'mortar', when: { turn: 6 }, from: 'Artillery', say: 'Our howitzers have the range. They fire where they stand thickest.', do: [{ barrage: 'front', by: 'US' }] },
      { id: 'cent', when: { turn: 8 }, from: 'Brigade', say: 'Two Centurion platoons are coming up from the south.', do: [{ units: ['CENT', 'CENT'], at: 'S' }] },
    ] },
  22: { tasks: [{ id: 'rail', name: 'Station', hexes: [[2, 5], [3, 4], [2, 4]], by: 5, pts: 50, win: 'Another missile boat is yours.' }],
    events: [
      { id: 'prep', when: { turn: 2 }, from: 'Artillery', say: 'We are firing on the town before you go in.', do: [{ barrage: 'Town', by: 'US' }] },
      { id: 'boat', when: { done: 'rail' }, from: 'Navy', say: 'You have the station. Missile boat Sehested is ready to fire for you.', do: [{ strike: 'BOAT' }] },
      { id: 'guns', when: { taken: 'Town' }, from: 'Scouts', say: 'Their ships have the range of the town. Shells are coming.', do: [{ barrage: 'Town', by: 'SU' }] },
      { id: 'cent', when: { turn: 6 }, from: 'Brigade', say: 'A Centurion platoon and a rifle platoon are coming up from the south.', do: [{ units: ['CENT', 'INF'], at: 'S' }] },
      { id: 'para', when: { turn: 6 }, hard: true, from: 'Trains', say: 'Helicopters behind us. Paratroopers are landing south of the station.', do: [{ units: ['VDV', 'VDV'], side: 'SU', at: [7, 6], drop: true }] },
      { id: 'rain', when: { turn: 9 }, from: 'Brigade', say: 'Rain is coming in from the sea. You will not see as far.', do: [{ weather: 'rain' }] },
    ] },
  24: { tasks: [{ id: 'coast', name: 'Coast road', hexes: [[-12, -3], [-11, -2], [-11, -3]], by: 5, hold: true, pts: 50, win: 'Two more Cobra gunships join you.' }],
    events: [
      { id: 'guns', when: { turn: 2 }, from: 'Scouts', say: 'Their guns are ranging on the village. Get out of the red area.', do: [{ barrage: 'Skibotn village', by: 'SU' }] },
      { id: 'mortar', when: { turn: 3 }, from: 'Artillery', say: 'Our howitzers in the valley have the range. They fire where they stand thickest.', do: [{ barrage: 'front', by: 'US' }] },
      { id: 'finland', when: { turn: 4 }, from: 'Border guards', say: 'Tanks on the road from Finland. They will be behind you, coming up from the south east.', do: [{ units: ['T72', 'T72', 'T72', 'MTLB', 'BMP'], side: 'SU', at: [19, 9] }] },
      { id: 'air', when: { turn: 5 }, from: 'Marines', say: 'Marine helicopters coming in low over the junction. Two rifle platoons on the ground.', do: [{ units: ['MAR', 'MAR'], at: [6, 4], drop: true }] },
      { id: 'cobra', when: { done: 'coast' }, from: 'Marines', say: 'You kept the coast road. Two Cobras are with you.', do: [{ units: ['AH1'], at: 'Road junction' }] },
      { id: 'snow', when: { turn: 6 }, from: 'Brigade', say: 'Snow is coming in from the fjord. You will not see as far, and nor will they.', do: [{ weather: 'snow' }] },
      { id: 'guns2', when: { turn: 6 }, from: 'Scouts', say: 'Rocket trucks are firing. Move out of the red area.', do: [{ barrage: 'front', by: 'SU', guns: 2, wide: 3 }] },
      { id: 'tanks', when: { turn: 7 }, from: 'Marines', say: 'Marine tanks are crossing the bridge. Two platoons of M60s.', do: [{ units: ['M60M', 'M60M'], at: [17, -2] }] },
      { id: 'finland2', when: { turn: 8 }, hard: true, from: 'Scouts', say: 'More of them on the road from Finland.', do: [{ units: ['T72', 'BMP', 'MTLB'], side: 'SU', at: [19, 9] }] },
      { id: 'clear', when: { turn: 10 }, from: 'Brigade', say: 'The snow is letting up.', do: [{ weather: 'clear' }, { barrage: 'front', by: 'US' }] },
    ] },
  25: { tasks: [{ id: 'fuel', name: 'Aircraft shelters', hexes: [[8, 6], [7, 6], [8, 5]], by: 5, pts: 50, win: 'Another F-16 strike is yours.' }],
    events: [
      { id: 'prep', when: { turn: 2 }, from: 'Artillery', say: 'We are firing on the south end of the runway before you go in.', do: [{ barrage: 'Runway', by: 'US' }] },
      { id: 'air', when: { done: 'fuel' }, from: 'Air force', say: 'Good. Our people are out of the shelters. One more F-16 is on its way from Bodø.', do: [{ strike: 'F16' }] },
      { id: 'drop', when: { turn: 5 }, from: 'Scouts', say: 'Transport planes over the lakes. More paratroopers are landing north of the terminal.', do: [{ units: ['VDV', 'VDV', 'BMD'], side: 'SU', at: [-9, 0], drop: true }] },
      { id: 'help', when: { turn: 6 }, from: 'Brigade', say: 'Two more platoons are coming up the road from the south.', do: [{ units: ['NLEO', 'INF'], at: 'S' }] },
      { id: 'mar', when: { taken: 'Runway' }, from: 'Marines', say: 'We see your flares on the runway. The first plane is coming in. Keep their heads down.', do: [{ units: ['MAR', 'MAR'], at: 'Runway', drop: true }] },
      { id: 'drop2', when: { turn: 8 }, hard: true, from: 'Scouts', say: 'Another drop, east of the junction.', do: [{ units: ['VDV', 'BMD'], side: 'SU', at: [-4, 11], drop: true }] },
    ] },
  26: { tasks: [{ id: 'bridge', name: 'River bridge', hexes: [[-8, 4], [-9, 5], [-8, 5]], by: 6, hold: true, pts: 50, win: 'Another F-16 strike is yours.' }],
    events: [
      { id: 'mortar', when: { turn: 3 }, from: 'Artillery', say: 'Our howitzers have the shore road. They fire where the column is thickest.', do: [{ barrage: 'front', by: 'US' }] },
      { id: 'west', when: { turn: 3 }, from: 'Scouts', say: 'A second column on the west side of the fjord. It will come out at Oteren.', do: [{ units: ['T55N', 'T55N', 'MTLB', 'MTLB'], side: 'SU', at: [-20, 3] }] },
      { id: 'air', when: { done: 'bridge' }, from: 'Air force', say: 'The bridge held them up. An F-16 is on its way.', do: [{ strike: 'F16' }] },
      { id: 'slide', when: { turn: 6 }, from: 'Engineers', say: 'We are bringing the snow down on the road north of the bridge. Stay clear.', do: [{ barrage: [-12, 11], by: 'US', guns: 2, fixed: true }] },
      { id: 'snow', when: { turn: 7 }, from: 'Brigade', say: 'Snow is coming down the valley. You will not see as far, and nor will they.', do: [{ weather: 'snow' }] },
      { id: 'clear', when: { turn: 10 }, from: 'Brigade', say: 'The snow is letting up.', do: [{ weather: 'clear' }] },
    ] },
  27: { sky: 'snow', tasks: [{ id: 'north', name: 'North road', hexes: [[-10, -7], [-10, -6], [-11, -6]], by: 5, hold: true, pts: 50, win: 'Two Cobra gunships join you.' }],
    events: [
      { id: 'guns', when: { turn: 2 }, from: 'Scouts', say: 'Their guns are ranging on the crossroads. Get out of the red area.', do: [{ barrage: 'Crossroads', by: 'SU' }] },
      { id: 'cobra', when: { done: 'north' }, from: 'Marines', say: 'You kept the north road. Two Cobras are with you.', do: [{ units: ['AH1'], at: 'Airfield' }] },
      { id: 'mortar', when: { turn: 4 }, from: 'Artillery', say: 'Our howitzers in the south have the range. They fire where they stand thickest.', do: [{ barrage: 'front', by: 'US' }] },
      { id: 'mar', when: { turn: 5 }, from: 'Marines', say: 'Two more rifle platoons are off the plane and on the runway.', do: [{ units: ['MAR', 'MAR'], at: [2, 3], drop: true }] },
      { id: 'clear', when: { turn: 7 }, from: 'Air force', say: 'The clouds are breaking. We can fly again. So can they.', do: [{ weather: 'clear' }, { strike: 'F16' }] },
      { id: 'para', when: { turn: 8 }, from: 'Control tower', say: 'Parachutes over the south road. They are landing behind you.', do: [{ units: ['VDV', 'VDV', 'BMD'], side: 'SU', at: [11, -6], drop: true }] },
      { id: 'guns2', when: { turn: 9 }, from: 'Scouts', say: 'Rockets are coming. The target is the airfield.', do: [{ barrage: 'Airfield', by: 'SU', wide: 3 }] },
      { id: 'tanks', when: { turn: 10 }, from: 'Marines', say: 'Two platoons of M60s are coming up the south road.', do: [{ units: ['M60M', 'M60M'], at: [16, -10] }] },
      { id: 'para2', when: { turn: 10 }, hard: true, from: 'Control tower', say: 'More parachutes, east of the runway.', do: [{ units: ['VDV', 'VDV'], side: 'SU', at: [2, 10], drop: true }] },
    ] },
};
