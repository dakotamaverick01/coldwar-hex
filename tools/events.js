/* ============================================================
   MISSION EVENTS: things that happen during a battle, written as data on the mission (M.events, M.tasks) and played the same way
   by the page and by the balance test.

   event = { id, when, do: [actions], say, hard, ask }          fires once, at the start of your turn
     when (all must hold): turn: n (or later) | before: n | taken: 'Place', by: 'SU' | killed: share of the Soviet force | lost: share of yours |
                           after: event id, wait: turns | done: task id | failed: task id | ifNot: event id that must not have fired
                           chose: ['event id', n]: your answer to its question | notChose: the same, not given | held: 'Place' yours, no enemy on it (unheld: the opposite) |
                           clear: [[r, c], ...] no Soviet ground platoon within one hex | near: the opposite | home: 'call' that platoon of M.extra is where it has to go | away: 'call' alive and still on its way | lostUnit: 'call' destroyed | gone: 'call' left the map | here: 'call' alive and on the map |
                           on: 'flag' | off: 'flag' | is a flag set by { flag }
     say = the radio line you hear. hard: true = not on easy
   actions:
     { units: ['M1', ...], side, at: 'N' | 'S' | 'E' | 'W' | 'Place' | [row, col], drop }     reinforcements (drop = by helicopter, lands in the open)
     { barrage: 'Place' | [row, col] | 'front', by: 'SU' | 'US', guns, wide }      warned now, lands when your turn ends. Drive out of it.
                                                                      'front' = wherever the other side stands thickest in known places
                                                                      by US: the guns pick the thickest group near that place themselves, and wait when there is none. fixed: true = exactly there
     { weather: 'fog' | 'rain' | 'snow' | 'clear' }                          changes how far everyone sees; no air strikes in fog or snow (`grounded`)
     { strike: 'A10' }   { ammo: 'US' }   { turns: n }                one more air strike, full ammo for everyone, a longer battle
     { place: objective, owner }                                      a new objective
     { drop: 'Place', pts, name }                                     that objective is given up; still yours = pts as a side objective
     { blow: [[r, c], ...] }   { burn: 'Place', keep: n }             a bridge falls: river from now on. Houses burn: smoke hides everything there
                                                                      burn: [[r, c], ...] = open ground burns: smoke on exactly these hexes (not on yours), nobody drives through, black for the rest of the battle (G.burnt)
     { out: n | 'half', katrin: true }   { train: 'in' | 'out' | 'back' }      people brought out; the train, for the picture
     { task: {...} }   { pin: 'call', until: turn }                   a new side objective (as in M.tasks); that platoon does not move before that turn
     { spot: [r, c], within: n, turns: n }                            you see every enemy near that place for so many turns
     { units: [...], name: 'call' }                                   the first of them carries this name, for lostUnit and gone
     { fall: [[r, c], ...], jam: [[r, c], ...] }                      a cliff comes down: nothing on wheels or tracks passes these hexes again; the column piles up at jam
     { back: [r, c] }                                                 the column turns round and leaves the map at this place
     { stay: true }   { leave: 'call', way: [[r, c], ...], sub: 'words' }      Soviet waves that have not arrived turn back (they count as gone); that platoon leaves you
     { story: 'name', at, hp, pin, dig }                              a platoon of M.extra marked `wait` comes into play
     { span: [[r, c], ...] }   { quit: 'band' }                       a pontoon bridge over that river hex; the Soviet platoons of that band go home. On { units }: band, calm: n = they neither move nor fire until turn n is over, stay = they never move, shown: n
     { rail: 'pass' | 'stop' | 'go' | 'back' }                        a train on the map's railway: runs through, comes in and stops, leaves again (back = the way it came). Way and place: RAILWAY in tools/hof_now.js
     { gap: [[r, c], ...] }   { walk: [[r, c], [r, c]] }              the border wall is open there; a crowd walks from one hex to the other
     { truce: n }   { more: n }                                       nobody fires and the Soviets stand still for n more turns after this one; at least n more turns are left. A task can have turns: n instead of by. On { story }: hold: n
     { halt: n, at: [r, c], within: n }                               every Soviet ground platoon near that place stands still for n turns, and you see them
     { send: 'Place', n: 4 }                                          the nearest Soviet platoons turn to that place. On { units }: send: 'Place' or chase: 'call'
     { view: [r, c], far: n }                                         the camera looks at this place from that far (nothing else happens)
     { flag: 'name' }   { last: n }                                   remember something; the battle ends after n more turns (0 = at once)
   ask = { title, text, options: [{ label, note, say, ai, do }] }     a question on the event: the battle waits for your answer. ai = how often the computer picks it in tests
   M.people = { all, beds, name }: the battle is about getting them out, see score() in tools/game_rules.js. M.blown = bridges that are gone from the start
   task = { id, name, hexes | town, by: turn, hold, pts, win, lose, get | save }  side objective: reach it by that turn (any ground unit, no enemy on it),
                                                                      get = the reward in a few words: a bonus, it never counts toward winning. save = the people waiting there: not a bonus
                                                                      or with hold: still be its owner when that turn starts. must: true = not a bonus: lose it and the battle is a marginal victory at best
     at: 'near <call>' = open ground 4 to 6 hexes from that platoon
   ============================================================ */
const WEATHER = { snow: { see: 0.65, name: 'Snow', grounded: 'the snow' }, fog: { see: 0.55, name: 'Fog', grounded: 'the fog' }, rain: { see: 0.8, name: 'Rain' }, clear: { see: 1, name: 'Clear' } };
function makeEvents(X) {
  const { G, T, K, HX, dist, alive, addUnit, freeNear, takeLoss, shake, covered, checkOver, rnd } = X;
  const M = () => G.mission || {}, other = (s) => (s === 'US' ? 'SU' : 'US');
  const unitAs = (name) => G.units.find((u) => u.name === name && u.alive && !u.offboard);
  const hexesOf = (name) => { const o = G.objectives.find((o) => o.name === name) || G.tasks.find((t) => t.name === name); return o ? o.hexes : null; };
  function setup(objOf) {                    // called once by setupMission
    G.fired = new Map(); G.asks = []; G.chose = {}; G.flags = {}; G.blown = []; G.spans = []; G.gaps = []; G.truce = 0; G.rail = M().rail || ''; G.fallen = null; G.burnt = null; for (const t of X.all()) { delete t.fall; delete t.fire; } mendBridges(); for (const [r, c] of M().blown || []) cut(r, c); G.people = M().people ? { ...M().people, out: 0, katrin: false, train: '' } : null; G.barrages = []; G.objOf = objOf; G.sky = WEATHER[M().sky] ? M().sky : 'clear';
    G.tasks = (M().tasks || []).map((t) => ({ ...t, hexes: objOf(t).hexes.map((h) => ({ r: h.r, c: h.c })), state: 'open' }));
  }
  /* a bridge that is gone is river. The ground is shared by every battle on the page, so a new battle puts the bridges back first */
  function cut(r, c) { const t = T(r, c); if (!t || t.kind !== 'bridge') return; t.was = t.kind; t.kind = 'river'; if (!G.blown.includes(K(r, c))) G.blown.push(K(r, c)); X.newRoads(); }
  function mendBridges() { let n = 0; for (const t of X.all()) if (t.wasFence) { t.fence = 1; delete t.wasFence; } for (const t of X.all()) if (t.was) { t.kind = t.was; delete t.was; n++; } if (n) X.newRoads(); }
  /* a pontoon bridge: a river hex that can be crossed from now on */
  function span(r, c) { const t = T(r, c); if (!t || t.kind !== 'river') return; t.was ||= 'river'; t.kind = 'bridge'; }
  const gap = (r, c) => { const t = T(r, c); if (t && t.fence) { t.wasFence = 1; t.fence = 0; } };      // the border wall is open there
  /* a cliff on the road (mountain battles) */
  function rocks(l) { for (const [r, c] of l) { const t = T(r, c); if (t) t.fall = 1; } X.newRoads(); }
  function lit() { for (const k of G.burnt || []) { const [r, c] = k.split(',').map(Number), t = T(r, c); if (t) { if (G.smoke.has(k)) t.fire = 1; else delete t.fire; } } X.newRoads(); }      // burning heath: nobody drives through it
  function newExit(at) { G.exitList = [...X.all()].filter((t) => t.kind !== 'river' && dist(t, { r: at[0], c: at[1] }) <= 1).map((t) => ({ r: t.r, c: t.c })); G.exit = new Set(G.exitList.map((t) => K(t.r, t.c))); }
  function recut() { G.flags ||= {}; G.chose ||= {}; G.asks ||= []; for (const t of X.all()) { delete t.fall; delete t.fire; } lit(); if (G.fallen) { rocks(G.fallen.hexes); if (G.fallen.back) newExit(G.fallen.back); } mendBridges(); for (const k of G.blown || []) { const [r, c] = k.split(',').map(Number), t = T(r, c); if (t && t.kind === 'bridge') { t.was = t.kind; t.kind = 'river'; } } for (const k of G.gaps ||= []) gap(...k.split(',').map(Number)); for (const k of G.spans ||= []) span(...k.split(',').map(Number)); X.newRoads(); }      // after loading a saved battle
  const ground = (side) => alive(side).filter((u) => !u.ty.air), close = (l) => ground('SU').some((u) => l.some(([r, c]) => dist(u, { r, c }) <= 1));
  function mine(name) { const o = G.objectives.find((o) => o.name === name); return !!o && o.owner === 'US' && !o.hexes.some((h) => { const u = X.unitAt(h.r, h.c); return u && u.side === 'SU' && !u.ty.air; }); }
  /* the crest that looks down on most of our platoons, near them but not on top of them: where helicopters put paratroopers down in the mountains */
  function overUs() {
    const us = ground('US').filter((u) => !u.offboard); let best = null;
    for (const t of X.all()) {
      if (t.kind === 'river' || t.road || X.unitAt(t.r, t.c)) continue; const near = us.map((u) => dist(u, t)); if (!near.length || Math.min(...near) < 2) continue;
      const s = us.filter((u, i) => near[i] <= 5 && t.y > T(u.r, u.c).y + 2).length * 3 + t.y * 0.05 - Math.min(...near) * 0.5; if (!best || s > best.s) best = { s, r: t.r, c: t.c };
    }
    return best;
  }
  function edge(at) {                         // a spot on the edge of the board, or at a named place
    if (Array.isArray(at)) return { r: at[0], c: at[1] };
    if (at === 'above us') return overUs();
    if (typeof at === 'string' && at.startsWith('near ')) { const u = unitAs(at.slice(5)); if (!u) return edge('N'); let b = null; for (const t of X.all()) { const d = dist(t, u); if (d < 4 || d > 6 || t.kind !== 'open') continue; const s = -alive('US').filter((m) => dist(m, t) <= 3).length * 3 + rnd(); if (!b || s > b.s) b = { s, r: t.r, c: t.c }; } return b || edge('N'); }
    const h = hexesOf(at); if (h) return h[0];
    let best = null; const v = { N: (t) => -t.r, S: (t) => t.r, W: (t) => -t.c, E: (t) => t.c }[at] || ((t) => t.r), off = at === 'N' || at === 'S' ? (t) => Math.abs(t.c) : (t) => Math.abs(t.r - 2);
    for (const t of X.all()) { if (t.kind === 'river') continue; const s = v(t) * 3 - off(t) * 0.5 + (t.road ? 1.5 : 0); if (!best || s > best.s) best = { s, r: t.r, c: t.c }; }
    return best;
  }
  function met(w) {
    const share = (s) => { const a = G.units.filter((u) => u.side === s); return a.filter((u) => !u.alive).length / (a.length || 1); };
    if (w.turn && G.turn < w.turn || w.before && G.turn >= w.before) return false;
    if (w.taken && !G.objectives.some((o) => o.name === w.taken && o.owner === (w.by || 'US'))) return false;
    if (w.killed && share('SU') < w.killed) return false;
    if (w.lost && share('US') < w.lost) return false;
    if (w.after && !(G.fired.has(w.after) && G.turn >= G.fired.get(w.after) + (w.wait ?? 1))) return false;
    if (w.ifNot && [].concat(w.ifNot).some((x) => G.fired.has(x))) return false;
    if (w.chose && G.chose[w.chose[0]] !== w.chose[1]) return false;
    if (w.notChose && G.chose[w.notChose[0]] === w.notChose[1]) return false;
    if (w.held && !mine(w.held) || w.unheld && mine(w.unheld)) return false;
    if (w.clear && close(w.clear) || w.near && !close(w.near)) return false;
    if (w.shut && !(G.fallen && G.turn >= G.fallen.turn + w.shut)) return false;      // so many turns after the cliff came down
    if (w.lostUnit && !G.units.some((u) => u.name === w.lostUnit && !u.alive)) return false;
    if (w.on && !G.flags[w.on] || w.off && G.flags[w.off]) return false;
    if (w.home && !G.units.some((u) => u.name === w.home && u.alive && X.isHome(u))) return false;
    if (w.away && !G.units.some((u) => u.name === w.away && u.alive && !X.isHome(u))) return false;
    if (w.here && !G.units.some((u) => u.name === w.here && u.alive && !u.escaped)) return false;
    if (w.gone && !G.units.some((u) => u.name === w.gone && u.escaped)) return false;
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
      for (const type of a.units) { const h = freeNear(at.r, at.c); if (!h) continue; const u = addUnit(type, side, h.r, h.c, { late: true }); if (a.band) Object.assign(u, { band: a.band }); if (a.calm) { u.calm = a.calm; u.pin = a.calm + 1; } if (a.stay) u.pin = 99; if (a.shown) u.shown = a.shown; if (a.chase) u.chase = a.chase; if (a.send) u.mark = hexesOf(a.send); got.push(u); }
      if (typeof OOB !== 'undefined') OOB.nameLate(G.units, got); if (a.name && got[0]) Object.assign(got[0], { name: a.name, call: a.name, unit: '' });
      if (got.length) ev.push({ kind: 'reinforce', side, units: got, drop: !!a.drop, where: a.where, r: at.r, c: at.c });
    } else if (a.barrage) {
      const by = a.by || 'SU', at = a.barrage === 'front' ? front(by) : edge(a.barrage); if (!at || !T(at.r, at.c)) return;
      const b = { by, r: at.r, c: at.c, hexes: HX.hexesWithin(at.r, at.c, a.wide || 2).filter((h) => T(h.r, h.c)), guns: a.guns || 1, turn: G.turn }; G.barrages.push(b); ev.push({ kind: 'warn', b });
    } else if (a.weather) { G.sky = a.weather; ev.push({ kind: 'weather', to: a.weather }); }
    else if (a.strike) { G.strikes[a.side || 'US'].push(a.strike); ev.push({ kind: 'strikes' }); }
    else if (a.view) ev.push({ kind: 'view', at: a.view, far: a.far });
    else if (a.ammo) { for (const u of alive(a.ammo)) u.ammo = u.ty.ammo; ev.push({ kind: 'ammo', side: a.ammo }); }
    else if (a.turns && !a.spot) { G.maxTurn += a.turns; ev.push({ kind: 'turns', n: a.turns }); }
    else if (a.place) { const o = G.objOf(a.place), n = { name: o.name, hexes: o.hexes.map((t) => ({ r: t.r, c: t.c })), pts: o.pts, owner: a.owner || 'SU' }; if (n.hexes.length) { G.objectives.push(n); ev.push({ kind: 'place', o: n }); } }
    else if (a.drop) { const i = G.objectives.findIndex((o) => o.name === a.drop); if (i < 0) return; const [o] = G.objectives.splice(i, 1), kept = o.owner === 'US'; if (kept && a.pts) G.tasks.push({ id: 'kept-' + i, name: a.name || o.name, hexes: o.hexes, pts: a.pts, state: 'done' }); ev.push({ kind: 'drop', o, kept }); }
    else if (a.blow) { const off = a.blow.map(([r, c]) => X.unitAt(r, c)).filter((u) => u && !u.ty.air); for (const [r, c] of a.blow) cut(r, c); for (const u of off) { const h = freeNear(u.r, u.c); if (h) { u.r = h.r; u.c = h.c; } } ev.push({ kind: 'blow', at: a.blow, off }); }      // whoever stands on it gets off first
    else if (Array.isArray(a.burn)) { const l = a.burn.filter(([r, c]) => { const t = T(r, c), u = X.unitAt(r, c); return t && t.kind !== 'river' && t.kind !== 'village' && !(u && u.side === 'US' && !u.ty.air); }).map(([r, c]) => ({ r, c })); for (const h of l) { G.smoke.set(K(h.r, h.c), G.turn + (a.keep || 3)); (G.burnt = G.burnt || []).push(K(h.r, h.c)); } lit(); ev.push({ kind: 'burn', hexes: l, all: l, open: true }); }
    else if (a.burn) { const o = hexesOf(a.burn) || [], hx = new Map(); for (const h of o) for (const n of HX.hexesWithin(h.r, h.c, 1)) if (T(n.r, n.c)) hx.set(K(n.r, n.c), n); for (const k of hx.keys()) G.smoke.set(k, G.turn + (a.keep || 3)); ev.push({ kind: 'burn', hexes: o, all: [...hx.values()] }); }
    else if (a.train) { G.people.train = a.train; ev.push({ kind: 'train', to: a.train }); }
    else if (a.out !== undefined) { const n = a.out === 'half' ? (G.chose.train ? 165 : 70) : a.out; G.people.out += n; if (a.katrin) G.people.katrin = true; ev.push({ kind: 'out', n }); }
    else if (a.flag) G.flags[a.flag] = true;
    else if (a.fall) { G.fallen = { turn: G.turn, hexes: a.fall, jam: a.jam.map(([r, c]) => ({ r, c })) }; rocks(a.fall); const hit = []; for (const [r, c] of a.fall) { const u = X.unitAt(r, c); if (u && !u.ty.air) { takeLoss(u, u.hp, true); hit.push(u); } } ev.push({ kind: 'fall', at: a.fall, hit }); checkOver(); }
    else if (a.back) { if (G.fallen) { G.fallen.back = a.back; newExit(a.back); X.newRoads(); } }
    else if (a.stay) { for (const u of G.units) if (u.offboard && !u.escaped && u.side === 'SU' && u.arrive) { u.escaped = true; G.escaped++; } }
    else if (a.story) { const x = (M().extra || []).find((q) => q.name === a.story), at = edge(a.at || x.at), h = freeNear(at.r, at.c); if (h && !G.units.some((u) => u.name === x.name)) { const u = addUnit(x.type, 'US', h.r, h.c, { late: true, extra: true }); Object.assign(u, { name: x.name, call: x.name, unit: x.unit }); if (a.hp) u.hp = u.hp0 = a.hp; if (a.pin) u.pin = a.pin; if (a.hold) u.pin = G.turn + a.hold; if (a.dig) u.dug = true; ev.push({ kind: 'story', u }); } }
    else if (a.leave) { const u = G.units.find((x) => x.name === a.leave && x.alive); if (u) { u.offboard = u.escaped = u.left = true; ev.push({ kind: 'left', u, way: a.way, sub: a.sub }); } }
    else if (a.task) { const t = { ...a.task, by: a.task.by || G.turn + a.task.turns, hexes: G.objOf(a.task).hexes.map((h) => ({ r: h.r, c: h.c })), state: 'open' }; G.tasks.push(t); ev.push({ kind: 'newtask', t }); }
    else if (a.pin) { const u = G.units.find((x) => x.name === a.pin && x.alive); if (u) { u.pin = a.until; if (a.dig) u.dug = true; } }
    else if (a.span) { for (const [r, c] of a.span) if (!G.spans.includes(K(r, c))) { G.spans.push(K(r, c)); span(r, c); } X.newRoads(); ev.push({ kind: 'span', at: a.span }); }
    else if (a.gap) { const was = G.gaps.length; for (const [r, c] of a.gap) if (!G.gaps.includes(K(r, c))) { G.gaps.push(K(r, c)); gap(r, c); } if (G.gaps.length > was) { X.newRoads(); ev.push({ kind: 'gap', at: a.gap }); } }
    else if (a.truce !== undefined) { G.truce = G.turn + a.truce; for (const u of alive('SU')) u.pin = Math.max(u.pin || 0, G.truce + 1); ev.push({ kind: 'truce', to: G.truce }); }
    else if (a.more) { if (G.maxTurn < G.turn + a.more) { G.maxTurn = G.turn + a.more; ev.push({ kind: 'turns', n: a.more }); } }
    else if (a.walk) ev.push({ kind: 'walk', way: a.walk });
    else if (a.rail) { G.rail = a.rail === 'stop' ? 'stop' : ''; ev.push({ kind: 'rail', to: a.rail }); }
    else if (a.quit) { const l = G.units.filter((u) => u.side === 'SU' && u.alive && !u.offboard && u.band === a.quit); for (const u of l) u.offboard = u.escaped = u.left = true; ev.push({ kind: 'quit', units: l }); }
    else if (a.halt) { for (const u of ground('SU')) if (dist(u, { r: a.at[0], c: a.at[1] }) <= a.within && !(a.but || []).includes(u.name)) { u.pin = G.turn + a.halt; u.shown = Math.max(u.shown || 0, G.turn); } ev.push({ kind: 'spot' }); }
    else if (a.send) { const to = hexesOf(a.send); if (to) { const l = ground('SU').filter((u) => !u.offboard && !u.ty.truck && !u.ty.hq && !u.chase && u.ty.cls !== 'aa').sort((p, q) => dist(p, to[0]) - dist(q, to[0])).slice(a.skip || 0, (a.skip || 0) + a.n); for (const u of l) u.mark = to; } }
    else if (a.spot) { for (const u of alive('SU')) if (dist(u, { r: a.spot[0], c: a.spot[1] }) <= a.within) u.shown = G.turn + (a.turns || 1) - 1; ev.push({ kind: 'spot' }); }
    else if (a.last !== undefined) { if (a.last) { G.maxTurn = G.turn + a.last; ev.push({ kind: 'last', n: a.last }); } else G.over = G.people && G.people.out ? 'Done' : 'No train'; }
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
      if (e.ask) { G.asks.push(e.id); ev.push({ kind: 'ask', id: e.id, from: e.from, ask: e.ask }); }      // last, so the train is there before you are asked about it
    }
  }
  /* your answer to a question. -> what happens now, for playEvents */
  function answer(id, i) {
    const n = G.asks.indexOf(id), e = (M().events || []).find((x) => x.id === id), o = e && e.ask.options[i], ev = []; if (n < 0 || !o) return ev;
    G.asks.splice(n, 1); G.chose[id] = i; if (o.say) ev.push({ kind: 'radio', text: o.say, from: o.from || e.from || '' }); for (const a of o.do || []) act(a, ev); return ev;
  }
  function autoAnswer() { while (G.asks && G.asks.length) { const id = G.asks[0], l = M().events.find((x) => x.id === id).ask.options, w = l.map((o) => o.ai ?? 1); let x = rnd() * w.reduce((a, b) => a + b, 0), i = 0; while (i < l.length - 1 && (x -= w[i]) >= 0) i++; answer(id, i); } }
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
  /* what the war should remember of this battle, one flat list of names and values. Read it after the battle: R.EV.memo(). Also kept as G.memo */
  function memo() {
    const G = X.G, F = G.fired || new Map(), c = G.chose || {}, f = G.flags || {}, u = (n) => G.units.find((x) => x.name === n), owner = (n) => (G.objectives.find((o) => o.name === n) || {}).owner === 'US', id = G.mission.id, pick = (k, names) => (c[k] === undefined ? '' : names[c[k]]);
    const home = (n) => !!u(n) && u(n).alive && X.isHome(u(n));
    const m = id === 2 ? { shelled: c.cellar === 1, katrin: !u('Katrin') ? 'left behind' : home('Katrin') ? 'saved' : u('Katrin').alive ? 'in danger' : 'lost', patientsOut: home('Katrin') ? u('Katrin').hp * 6 : 0, bridgeHeld: owner('Bridge') }
      : id === 7 ? { bridgeHeld: owner('Bridge'), refugeesOut: u('The buses') && u('The buses').escaped ? u('The buses').hp * 40 + (f.walkers ? 40 : 0) : 0, waited: c.walk === 0, leopards: pick('leo', ['bridge', 'town']) }
      : id === 8 ? { anna: f.annaout ? 'left' : F.has('saved') ? 'saved' : F.has('taken') ? 'captured' : c.anna === 1 ? 'tower' : '', radioTruck: F.has('gotspy') ? 'destroyed' : F.has('lostspy') ? 'escaped' : '' }
      : id === 1 ? { oldRegiment: f.talked ? 'went home' : f.shelled ? 'shelled' : 'fought', wendt: !u('Wendt') ? 'stayed' : home('Wendt') ? 'alive' : u('Wendt').alive ? 'in danger' : 'dead', pontoon: (G.spans || []).length ? 'built' : f.stopped ? 'stopped' : '' }
      : id === 10 ? { lastTrain: c.track === 0 ? (f.safe ? 'out' : 'taken') : c.track === 1 ? 'left behind' : '', katrin: f.safe ? 'saved' : u('Katrin') && !u('Katrin').alive ? 'lost' : 'in danger', patientsOut: c.track === 0 ? (f.safe ? 90 : 0) : home('Katrin') ? u('Katrin').hp * 6 : 0 }
      : id === 11 ? { train: f.safe ? 'saved' : G.tasks.some((t) => t.id === 'yard' && t.state === 'failed') ? 'taken north' : f.reached ? 'reached' : '', trackCut: !!f.cut, katrin: f.safe ? 'saved' : 'lost' }
      : id === 13 || id === 14 ? { tapes: f.sent ? 'out' : 'lost', keller: !u('Keller') ? '' : home('Keller') ? 'saved' : u('Keller').alive ? 'in danger' : 'dead', fullPower: !!f.loud }
      : id === 12 ? { people: f.free ? 400 : 0, wallOpened: !!f.gap, wendt: !u('Wendt') ? 'stayed' : u('Wendt').alive ? 'alive' : 'dead' }
      : id === 15 ? { truce: !!f.truce, busesOut: u('The buses') && u('The buses').escaped ? u('The buses').hp * 40 : 0 }
      : id === 16 ? { church: f.shelled ? 'shelled' : f.saved ? 'saved' : 'too late', commandPost: f.cp ? 'destroyed' : u('Command post') ? 'escaped' : '' }
      : id === 9 ? { falseOrder: c.false === 0, wendt: home('Wendt') ? 'safe' : u('Wendt') && u('Wendt').alive ? 'in danger' : 'lost', camp: !G.tasks.some((t) => t.id === 'camp') ? '' : G.tasks.some((t) => t.id === 'camp' && t.state === 'failed') ? 'lost' : 'safe' }
      : id === 17 ? { ruiz: c.ruiz === 0 ? (u('Ruiz') && u('Ruiz').escaped ? 'stayed, home' : 'stayed, lost') : u('Ruiz') && u('Ruiz').escaped ? 'home' : 'lost', woundedOut: u('The ambulances') && u('The ambulances').escaped ? u('The ambulances').hp * 8 : 0, bridgeDown: F.has('down') }
      : id === 18 ? { peopleOut: G.people.out, katrin: !!G.people.katrin, train: pick('train', ['beds', 'others', 'both']), bridgeBlown: G.blown.includes('-7,0'), boone: u('Boone') && u('Boone').alive ? 'alive' : 'lost', map: F.has('map') ? 'in time' : F.has('maplate') ? 'late' : 'lost' }
      : id === 30 ? { bridge: f.down ? 'blown' : owner('Bridge') ? 'taken' : 'theirs', buses: c.bus === 0 ? 'let over' : c.bus === 1 ? 'pushed' : '', akhmetov: u('Akhmetov') && u('Akhmetov').alive ? 'alive' : 'dead', hofRoad: owner('Road to Hof') }
      : id === 32 ? { peopleOut: G.people.out, train: c.train === 0 ? 'let through' : c.train === 1 ? 'shelled' : '', pontoon: c.pontoon === 0 ? 'town hall' : 'church', station: owner('Main station'), akhmetov: u('Akhmetov') && u('Akhmetov').alive ? 'alive' : 'dead' }
      : id === 33 ? { tapes: G.tasks.some((t) => t.id === 'tapes' && t.state === 'done') ? 'taken' : 'burned', keller: f.mercy ? 'wounded let go' : f.asked ? 'questioned' : '', falseOrder: !!f.lie, beketov: u('Beketov') && u('Beketov').alive ? 'alive' : 'dead' }
      : id === 34 ? { brandt: f.home ? 'sent home' : f.gaveup ? 'gave up' : f.stay ? 'stayed' : 'lost', fuel: f.tanks ? 'tanks' : f.air ? 'aircraft' : '', town: owner('Münchberg') }
      : id === 29 ? { fuelBurned: X.fuel().burned, fuelAll: X.fuel().all, cliff: !!f.cliff, village: f.saved ? 'saved' : c.village === 1 ? 'left' : c.village === 0 ? 'lost' : '', yusuf: !u('Yusuf') ? '' : u('Yusuf').left ? 'gone' : u('Yusuf').alive ? 'alive' : 'dead' }
      : id === 31 ? { shapes: pick('shapes', ['fired', 'waited', 'flare']), rennie: !u('Rennie') ? '' : u('Rennie').left ? 'walked out' : u('Rennie').alive ? 'alive' : 'lost', heath: c.heath === 0 ? 'burned' : '', wulfsberg: f.wulf ? 'kept' : 'lost', bockheber: owner('Bockheber woods'), baker: u('Baker') && u('Baker').alive ? 'alive' : 'lost' } : {};
    return G.memo = m;
  }
  return { memo, setup, turn, land, danger, see, answer, autoAnswer, recut };
}
/* What happens in each battle. The format is at the top of this file. Places are real, the events are invented. */
const SALANG_FALL = [[15, 11], [15, 10], [15, 12]];      // the last bend of the Salang road, under the cliff
const RUD_BRIDGE = [[2, -1], [2, -2], [3, -3], [4, -3]];      // the autobahn bridge on the turned map
const HOF_N = [[-7, 0], [-4, 0]];      // St. Michael’s bridge and the small bridge beside it
const CAMP = [[15, -5], [15, -4], [14, -4], [14, -5]];      // Konradsreuth, the refugee camp of battle 9
const HEATH_FIRE = [-5, -4, -3].flatMap((r) => Array.from({ length: 13 }, (_, i) => [r, i - 8])).filter(([r, c]) => !(r === -5 && (c < -6 || c > 2)));      // the band of heather between Wulfsberg and the tank crossing
const MISSION_EVENTS = {
  1: { tasks: [{ id: 'east', name: 'North wood', hexes: [[-10, 3], [-9, 3], [-9, 4]], by: 5, pts: 40, win: 'An A-10 is yours.', get: 'an A-10 strike' }],
    events: [
      { id: 'guns', when: { turn: 3 }, from: 'Scouts', say: 'Guns firing to the north. Shells are coming down on the village.', do: [{ barrage: 'Village', by: 'SU' }] },
      { id: 'air', when: { done: 'east' }, from: 'Battalion', say: 'Good view from that wood. We are sending you an A-10.', do: [{ strike: 'A10' }] },
      { id: 'old', when: { turn: 3 }, from: 'Colonel Wendt', do: [{ units: ['T55', 'T55', 'T55', 'T55'], side: 'SU', at: [-6, -9], band: 'old', calm: 6, shown: 6 }], ask: { at: [-6, -9], sign: 'East German tanks', title: 'My old regiment', text: 'Those T-55s in the west are East German. I led them for six years. They wait for orders.',
        options: [{ label: 'Go and talk to them', note: 'He drives over the bridge to them. They may go home. They may shoot him.', ai: 1, say: 'If I am not back, look after Katrin.', do: [{ story: 'Wendt', at: [1, -1] }] },
          { label: 'Shell them', note: 'Our guns hit them while they stand still.', ai: 1, say: 'I know their names, Captain. Do it.', do: [{ flag: 'shelled' }, { barrage: [-6, -9], by: 'US', fixed: true, guns: 2.5 }] }] } },
      { id: 'talked', when: { home: 'Wendt' }, from: 'Colonel Wendt', say: 'They are going home. Not one of them fired at me.', do: [{ quit: 'old' }, { flag: 'talked' }] },
      { id: 'nowendt', when: { lostUnit: 'Wendt' }, from: 'Scouts', say: 'Wendt’s car is burning. The T-55s are starting their engines.' },
      { id: 'leo', when: { turn: 5 }, from: 'Battalion', say: 'Four West German Leopard platoons are coming up from the south.', do: [{ units: ['LEO', 'LEO', 'LEO', 'LEO'], at: 'S' }] },
      { id: 'trucks', when: { turn: 6 }, from: 'Scouts', say: 'Bridge trucks at the river, west of the village! They need three turns. You get an A-10 for them.', do: [{ strike: 'A10' }, { units: ['PMP'], side: 'SU', at: [-2, -10], name: 'Bridge trucks', stay: true, shown: 8 }, { units: ['BMP', 'T72'], side: 'SU', at: [-3, -10], stay: true }] },
      { id: 'notrucks', when: { lostUnit: 'Bridge trucks', turn: 7, ifNot: 'span' }, from: 'Scouts', say: 'The bridge trucks are burning. They stay on their side.', do: [{ flag: 'stopped' }] },
      { id: 'span', when: { turn: 9, here: 'Bridge trucks' }, from: 'Scouts', say: 'Their bridge is finished. Tanks are crossing west of the village!', do: [{ span: [[-1, -11]] }, { place: { name: 'Pontoon bridge', hexes: [[0, -11], [0, -10], [0, -12]], pts: 100 }, owner: 'SU' }, { units: ['T72', 'T72', 'BMP'], side: 'SU', at: [-3, -12], send: 'Village' }] },
      { id: 'guns2', when: { turn: 7 }, from: 'Scouts', say: 'Their guns have found you. Move out of the red area.', do: [{ barrage: 'front', by: 'SU', guns: 2, wide: 3 }] },
    ] },
  2: { tasks: [{ id: 'ford', name: 'West wood', hexes: [[5, -7], [5, -6], [5, -5]], by: 5, pts: 40, win: 'An A-10 is yours.', get: 'an A-10 strike' }],
    events: [
      { id: 'cellar', when: { turn: 2 }, from: 'Katrin Wendt', ask: { at: [2, 0], sign: 'Katrin', worry: 1, title: 'Katrin is in the village', text: 'She is in a cellar there with eighteen patients. Our guns are ready to fire on the village.',
        options: [{ label: 'Hold fire', note: 'The patients are safe. Katrin tells our guns where the missiles are.', ai: 1, say: 'Thank you. I see missiles west of the road.', do: [{ spot: [3, 0], within: 5, turns: 4 }, { barrage: [5, -3], by: 'US', fixed: true, guns: 2 }] },
          { label: 'Shell the village', note: 'It breaks their defense. It may hit the cellar.', ai: 1, say: 'Then we go down to the lowest room.', do: [{ flag: 'shelled' }, { barrage: 'Village', by: 'US', fixed: true, guns: 1 }] }] } },
      { id: 'air', when: { done: 'ford' }, from: 'Battalion', say: 'Good view from that wood. An A-10 is on the way.', do: [{ strike: 'A10' }] },
      { id: 'eyes', when: { turn: 3, chose: ['cellar', 0] }, from: 'Katrin Wendt', say: 'Tanks on the hill east of the village. Fire there.', do: [{ barrage: [4, 2], by: 'US', fixed: true, guns: 2 }] },
      { id: 'eyes2', when: { turn: 4, chose: ['cellar', 0], ifNot: 'out' }, from: 'Battalion', say: 'Good work by that nurse. Two more Abrams platoons are yours.', do: [{ spot: [2, 0], within: 5, turns: 4 }, { units: ['M1', 'M1'], at: 'S' }] },
      { id: 'out', when: { taken: 'Village', off: 'shelled' }, from: 'Katrin Wendt', say: 'All eighteen are alive. We need to get out of here.', do: [{ flag: 'found' }, { story: 'Katrin', at: 'Village' }, { barrage: 'Village', by: 'SU' }] },
      { id: 'out2', when: { taken: 'Village', on: 'shelled' }, from: 'Katrin Wendt', say: 'The house came down on us. Twelve are alive.', do: [{ flag: 'found' }, { story: 'Katrin', at: 'Village', hp: 2 }, { barrage: 'Village', by: 'SU' }] },
      { id: 'home', when: { home: 'Katrin' }, from: 'Katrin Wendt', say: 'We made it. Now hold that bridge.' },
      { id: 'dead', when: { lostUnit: 'Katrin' }, from: 'Operations', say: 'We lost the ambulances.' },
      { id: 'brad', when: { turn: 4 }, from: 'Battalion', say: 'Three Bradley platoons are joining you from the south.', do: [{ units: ['M2', 'M2', 'M2'], at: 'S' }] },
      { id: 'wave', when: { turn: 6 }, from: 'Scouts', say: 'New Soviet tanks on the road from the north.' },
      { id: 'back', when: { taken: 'Bridge' }, from: 'Scouts', say: 'T-80s are coming too. Dig in at the bridge.', do: [{ units: ['T80', 'BMP2'], side: 'SU', at: 'N' }] },
      { id: 'rain', when: { turn: 8 }, from: 'Battalion', say: 'Rain is coming in from the west. You will not see as far.', do: [{ weather: 'rain' }] },
    ] },
  3: { tasks: [{ id: 'cork', name: 'South road', hexes: [[7, -2], [8, -2], [9, -2]], by: 7, hold: true, pts: 40, win: 'An A-10 is yours.', get: 'an A-10 strike' }],
    events: [
      { id: 'mines', when: { turn: 2 }, from: 'Artillery', say: 'Our guns are laid on the bridge. Shells land when you end the turn.', do: [{ barrage: 'Bridge', by: 'US' }] },
      { id: 'gun', when: { killed: 0.3 }, from: 'Scouts', say: 'The column has called for gunships.', do: [{ units: ['MI24'], side: 'SU', at: 'N' }] },
      { id: 'air', when: { done: 'cork' }, from: 'Battalion', say: 'The south road held. An A-10 is on the way.', do: [{ strike: 'A10' }] },
      { id: 'late', when: { lost: 0.4 }, from: 'Battalion', say: 'We are sending you a Bradley platoon.', do: [{ units: ['M2'], at: 'S' }] },
    ] },
  4: { tasks: [{ id: 'road', name: 'Forward wood', hexes: [[-9, -11], [-9, -12], [-10, -11]], by: 5, pts: 40, win: 'Our guns fire on their column.', get: 'artillery fire on their column' }],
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
  6: { tasks: [{ id: 'cork', name: 'South road', hexes: [[7, -2], [8, -2], [9, -2]], by: 6, hold: true, pts: 40, win: 'An A-10 is yours.', get: 'an A-10 strike' }],
    events: [
      { id: 'air', when: { done: 'cork' }, from: 'Battalion', say: 'The south road held. An A-10 is on the way.', do: [{ strike: 'A10' }] },
      { id: 'para', when: { killed: 0.3 }, hard: true, from: 'Scouts', say: 'Paratroopers are landing beside the road to clear a way for the trucks.', do: [{ units: ['VDV', 'VDV'], side: 'SU', at: [4, 3], drop: true }] },
      { id: 'fog', when: { turn: 9 }, from: 'Battalion', say: 'Evening fog is coming up from the river. No air strikes in fog.', do: [{ weather: 'fog' }] },
    ] },
  /* The Salang road (31 Dec). Everything that happens here is invented. Turn 2: the cliff. Turn 3: Hinds. Turn 5: the second half of the fuel. Turn 6: Yusuf's village. */
  29: { events: [
      ...[2, 4, 5, 6, 7].map((n, i, a) => ({ id: 'cliff' + (i || ''), when: { turn: n, before: 11, off: 'cliff', home: 'Yusuf', ...(i ? { chose: ['cliff' + (i > 1 ? i - 1 : ''), 1] } : {}) }, from: 'Yusuf', ask: { at: [15, 11], sign: 'The last bend', title: 'Bring down the cliff?', text: n < 4 ? 'Half of the fuel is in the valley. The rest is still up at the tunnel.' : 'All of the fuel is in the valley now.',
        options: [{ label: 'Now', note: n < 4 ? 'Four fuel columns are stuck, four turn back. You must burn all four.' : 'The road is shut. They are all stuck in the valley.', ai: n < 4 ? 1 : 6, say: 'God is great. Get down!', do: [{ fall: SALANG_FALL, jam: [[12, 11], [11, 10], [13, 11]] }, { flag: 'cliff' }, ...(n < 4 ? [{ flag: 'half' }, { stay: true }] : [])] },
          { label: 'Wait', note: n < 4 ? 'All eight drive into the trap. Some may get past this bend.' : 'Trucks can still get past this bend.', ai: 1, say: 'I wait. My hand is on it.' }] } })),
      { id: 'wirelost', when: { turn: 2, lostUnit: 'Yusuf', off: 'cliff' }, from: 'Captain Cole', say: 'Yusuf is dead. Nobody can set off the charge. Stop them with what we have.', do: [{ flag: 'nowire' }] },
      { id: 'hind', when: { turn: 3 }, from: 'Stinger team A', say: 'Hinds! Two of them. Only the Stingers can stop them. Everyone else, stay in the rocks.', do: [{ units: ['MI24'], side: 'SU', at: [-13, 1] }] },
      { id: 'second', when: { turn: 4, off: 'half' }, from: 'Captain Cole', say: 'Here comes the second half: four more fuel columns.' },
      { id: 'ridge', when: { turn: 5 }, from: 'Captain Cole', say: 'Paratroopers on the ridge above us! Now they shoot down on us. Turn around and push them off.', do: [{ units: ['VDV', 'VDV'], side: 'SU', at: 'above us', drop: true, where: 'above our own positions' }] },
      { id: 'village', when: { turn: 7, here: 'Yusuf' }, from: 'Yusuf', do: [{ units: ['VDV', 'VDV'], side: 'SU', at: [2, 9], drop: true, where: 'above Yusuf’s village' }], ask: { at: [6, 9], sign: 'Yusuf’s village', title: 'My school is down there', text: 'Paratroopers are landing above my village. Sixty people hide in the school.',
        options: [{ label: 'We get them out', note: 'Put a platoon into the village by turn 10.', ai: 2, say: 'I will not forget this, Captain.', do: [{ task: { id: 'school', name: 'Yusuf’s village', hexes: [[6, 8], [6, 9], [6, 10]], by: 10, pts: 60, win: 'Sixty people climb out over the ridge.', save: 'the villagers', lose: 'Nobody came. The village is burning.' } }] },
          { label: 'The fuel comes first', note: 'Yusuf goes alone. You lose him and his men.', ai: 1, say: 'Then I go without you.', do: [{ leave: 'Yusuf' }] }] } },
      { id: 'saved', when: { done: 'school' }, from: 'Yusuf', say: 'They are out, all sixty. Now finish it.', do: [{ flag: 'saved' }] },
      { id: 'burned', when: { failed: 'school' }, from: 'Yusuf', say: 'My school is burning.', do: [{ burn: 'Yusuf’s village', keep: 4 }] },
      { id: 'turnback', when: { shut: 4 }, from: 'Captain Cole', say: 'They are turning around! They run for the tunnel. Burn them before they get out.', do: [{ back: [-14, -15] }] },
      { id: 'jets', when: { turn: 8 }, hard: true, from: 'Captain Cole', say: 'They found us. Artillery is coming down on the thickest group. Move out of the red area.', do: [{ barrage: 'front', by: 'SU', guns: 1 }] },
    ] },
  /* The first three battles of the campaign, in the style of the city of Hof (31 Dec). Marta Vogel, Anna Reiter, Hale, Ruiz and everything that happens are invented; the places are real. */
  7: { tasks: [{ id: 'north', name: 'Sachsenvorwerk', town: 'Sachsenvorwerk', by: 7, hold: true, pts: 50, win: 'An A-10 is yours.', get: 'an A-10 strike' }],
    events: [
      { id: 'walk', when: { turn: 2, before: 4, away: 'The buses' }, from: 'Marta Vogel', ask: { at: 'The buses', title: 'Wait for them?', text: 'Forty people are coming down the road on foot. Soviet tanks are close.',
        options: [{ label: 'Wait one turn', note: 'The buses stand still. Forty more people get on.', ai: 1, say: 'Thank you. We’ll be quick.', do: [{ flag: 'walkers' }, { pin: 'The buses', until: 3 }] },
          { label: 'Drive on', note: 'The buses can move now. The forty stay behind.', ai: 1, say: 'God forgive us. Driving.' }] } },
      { id: 'guns', when: { turn: 3 }, from: 'Scouts', say: 'Rockets are coming for Sachsenvorwerk. Move out of the red area.', do: [{ barrage: 'Sachsenvorwerk', by: 'SU' }] },
      { id: 'fire', when: { turn: 4 }, from: 'Operations', say: 'Sachsenvorwerk is burning. Only M1s see through the smoke.', do: [{ burn: 'Sachsenvorwerk', keep: 3 }] },
      { id: 'safe', when: { home: 'The buses' }, from: 'Marta Vogel', say: 'We are over! Thank you.', do: [{ flag: 'clear' }] },
      { id: 'lostbus', when: { lostUnit: 'The buses' }, from: 'Operations', say: 'We lost the buses.' },
      { id: 'air', when: { done: 'north' }, from: 'Battalion', say: 'Sachsenvorwerk held. An A-10 is on the way.', do: [{ strike: 'A10' }] },
      { id: 'para', when: { turn: 5 }, hard: true, from: 'Trains', say: 'Helicopters behind you. Paratroopers are landing near Moos.', do: [{ units: ['VDV', 'VDV'], side: 'SU', at: [9, 3], drop: true }] },
      { id: 'leo', when: { turn: 6 }, from: 'Battalion', ask: { at: [6, -2], sign: 'Leopards', title: 'Where do the Leopards go?', text: 'Two West German tank platoons are here.',
        options: [{ label: 'The bridge', note: 'Most of their tanks are there.', ai: 1, say: 'Leopards to the bridge.', do: [{ units: ['LEO', 'LEO'], at: [3, 1] }] },
          { label: 'Rudolphstein', note: 'The west ford is next to it. Few of us guard it.', ai: 1, say: 'Leopards to Rudolphstein.', do: [{ units: ['LEO', 'LEO'], at: [6, -5] }] }] } },
      { id: 'ford', when: { turn: 7 }, from: 'Scouts', say: 'They are crossing at the west ford! Forget Moos. Hold the ford.', do: [{ drop: 'Moos', pts: 40, name: 'Moos held' }, { place: { name: 'West ford', hexes: [[4, -5], [4, -4], [3, -6]], pts: 100 }, owner: 'US' }, { units: ['BMP2', 'BTR', 'BTR'], side: 'SU', at: [0, -8] }] },
      { id: 'guns2', when: { turn: 9 }, hard: true, from: 'Scouts', say: 'They are shelling our tanks. Move out of the red area.', do: [{ barrage: 'front', by: 'SU' }] },
    ] },
  8: { events: [
      { id: 'anna', when: { turn: 2 }, from: 'Anna Reiter', ask: { at: [1, 4], sign: 'Tower', title: 'Anna is still in the tower', text: 'She runs the control tower. She can see the whole convoy, and they will find her.',
        options: [{ label: 'Get out now', note: 'She is safe. You lose her eyes.', ai: 1, say: 'Leaving. Good luck.', do: [{ flag: 'annaout' }] },
          { label: 'Stay and guide our guns', note: 'We shell the convoy on turns 2 and 4. Reach the tower by turn 5, or they take her.', ai: 2, say: 'I see them all. Fire when I say.', do: [{ spot: [-8, 5], within: 16, turns: 2 }, { barrage: 'front', by: 'US', guns: 1.5 }, { task: { id: 'tower', name: 'Tower', hexes: [[1, 4], [1, 5], [0, 5]], by: 5, pts: 60, win: 'Anna is safe with you.', save: 'Anna', lose: 'They have taken Anna.' } }] }] } },
      { id: 'guns4', when: { turn: 4, chose: ['anna', 1], ifNot: 'taken' }, from: 'Anna Reiter', say: 'Second group on the runway. Fire now.', do: [{ spot: [-4, 6], within: 16, turns: 2 }, { barrage: 'front', by: 'US', guns: 1.5 }] },
      { id: 'fire', when: { turn: 3, chose: ['anna', 0] }, from: 'Artillery', say: 'We fire at the first group we see.', do: [{ barrage: [0, 8], by: 'US' }] },
      { id: 'saved', when: { done: 'tower' }, from: 'Anna Reiter', say: 'I’m in your truck. I got you an A-10.', do: [{ strike: 'A10' }] },
      { id: 'taken', when: { failed: 'tower' }, from: 'Operations', say: 'The tower is burning. They have Anna.', do: [{ burn: 'Tower', keep: 3 }] },
      { id: 'spy', when: { turn: 4 }, from: 'Scouts', say: 'A truck full of antennas is coming in. That’s how they hear us. Get that one.', do: [{ units: ['SPY', 'BMP2'], side: 'SU', at: [-17, 0], name: 'Listening truck' }, { flag: 'spy' }] },
      { id: 'gotspy', when: { lostUnit: 'Listening truck' }, from: 'Operations', say: 'Listening truck destroyed. They are deaf now.' },
      { id: 'lostspy', when: { gone: 'Listening truck' }, from: 'Operations', say: 'The listening truck got away.' },
      { id: 'late', when: { lost: 0.3 }, from: 'Battalion', say: 'We are sending you two Bradley platoons.', do: [{ units: ['M2', 'M2'], at: [18, 4] }] },
    ] },
  9: { tasks: [{ id: 'tower', name: 'Tower', hexes: [[1, 4], [1, 5], [0, 5]], by: 7, hold: true, pts: 40, win: 'An A-10 is yours.', get: 'an A-10 strike' }],
    events: [
      { id: 'false', when: { turn: 2 }, from: 'Colonel Wendt', ask: { at: [-17, 1], sign: 'Second group comes here', title: 'Give them a false order?', text: 'I know their radio codes. I can stop their second group in the open. Then they will know I am here.',
        options: [{ label: 'Send it', note: 'The second group stops for two turns. Then they hunt Wendt.', ai: 1, say: 'I need three turns on the radio. Cover me.', do: [{ story: 'Wendt', pin: 5 }, { flag: 'false' }] },
          { label: 'Too risky', note: 'Wendt stays safe. He tells our guns where they are.', ai: 1, say: 'Then I listen. The first group is close together.', do: [{ story: 'Wendt', at: [13, -3] }, { spot: [-6, 6], within: 18, turns: 3 }, { barrage: 'front', by: 'US', guns: 2 }] }] } },
      { id: 'guns', when: { turn: 3 }, from: 'Scouts', say: 'They are shelling our tanks. Move out of the red area.', do: [{ barrage: 'front', by: 'SU' }] },
      { id: 'stop', when: { turn: 5, on: 'false', here: 'Wendt' }, from: 'Colonel Wendt', say: 'Second group, stop and wait. They believe it! Fire.', do: [{ halt: 2, at: [-10, 6], within: 11 }, { barrage: [-10, 6], by: 'US', guns: 2 }] },
      { id: 'listen', when: { turn: 4, chose: ['false', 1] }, from: 'Colonel Wendt', say: 'The second group is on the road now. Fire.', do: [{ spot: [-8, 6], within: 18, turns: 2 }, { barrage: 'front', by: 'US', guns: 2 }] },
      { id: 'hunt', when: { after: 'stop', here: 'Wendt' }, from: 'Colonel Wendt', say: 'They know it was me. Paratroopers are coming for me.', do: [{ units: ['VDV', 'VDV'], side: 'SU', at: 'near Wendt', drop: true, chase: 'Wendt', where: 'close to Wendt' }] },
      { id: 'camp', when: { turn: 7 }, from: 'Scouts', say: 'Part of the column turns west, to Konradsreuth! The refugee camp is there.', do: [{ task: { id: 'camp', name: 'Refugee camp', hexes: CAMP, by: 12, hold: true, must: true, pts: 80, win: 'The camp is safe.', lose: 'They are in the camp.' } }, { units: ['BTR', 'T55'], side: 'SU', at: [1, -13], send: 'Refugee camp', where: 'west of the airfield' }, { send: 'Refugee camp', n: 2 }] },
      { id: 'air', when: { done: 'tower' }, from: 'Control tower', say: 'We are still here. An A-10 is on the way.', do: [{ strike: 'A10' }] },
      { id: 'gun', when: { killed: 0.35 }, from: 'Scouts', say: 'The column has called for gunships.', do: [{ units: ['MI24'], side: 'SU', at: 'N' }] },
      { id: 'late', when: { lost: 0.2 }, from: 'Battalion', say: 'Two Bradley platoons are coming up from Konradsreuth.', do: [{ units: ['M2', 'M2'], at: [15, -1] }] },
    ] },
  10: { tasks: [{ id: 'yard', name: 'Rail yard', hexes: [[-1, 7], [-1, 8], [0, 9]], by: 6, hold: true, pts: 50, win: 'An A-10 is yours.', get: 'an A-10 strike' }],
    events: [
      { id: 'one', when: { turn: 2 }, from: 'Katrin Wendt', say: 'First train coming through. Hospital beds, all of them.', do: [{ rail: 'pass' }] },
      { id: 'guns', when: { turn: 3 }, from: 'Scouts', say: 'Shells are on the way to the old town.', do: [{ barrage: 'Old town', by: 'SU' }] },
      { id: 'fire', when: { turn: 4 }, from: 'Scouts', say: 'The old town is burning.', do: [{ burn: 'Old town', keep: 3 }] },
      { id: 'two', when: { turn: 4 }, from: 'Katrin Wendt', say: 'Second train coming through. I am on the last one.', do: [{ rail: 'pass' }] },
      { id: 'para', when: { turn: 4 }, hard: true, from: 'Trains', say: 'Helicopters behind us. Paratroopers are landing in the wood.', do: [{ units: ['VDV', 'VDV'], side: 'SU', at: [9, 4], drop: true }] },
      { id: 'air', when: { done: 'yard' }, from: 'Battalion', say: 'The rail yard held. An A-10 is on the way.', do: [{ strike: 'A10' }] },
      { id: 'leo', when: { turn: 6 }, from: 'Battalion', say: 'Four West German Leopard platoons are coming up from the south.', do: [{ units: ['LEO', 'LEO', 'LEO', 'LEO'], at: [8, 2] }] },
      { id: 'track', when: { turn: 6 }, from: 'Katrin Wendt', do: [{ rail: 'stop' }], ask: { at: 'rail', worry: 1, title: 'The last train is stuck', text: 'A shell hit the track in front of us. I have ninety patients on board.',
        options: [{ label: 'Repair the track', note: 'It takes three turns. Keep the enemy out of the rail yard.', ai: 1, say: 'Then we stay on the train. Please be quick.', do: [{ task: { id: 'track', name: 'Last train', hexes: [[-1, 7], [-1, 8], [0, 9]], by: 9, hold: true, must: true, pts: 80, win: 'The track is repaired.', lose: 'They have the train.' } }] },
          { label: 'Leave by road', note: 'Katrin drives south with eighteen patients. The others stay behind.', ai: 1, say: 'I have to choose eighteen of them. God help me.', do: [{ flag: 'road' }, { story: 'Katrin', at: [0, 8] }, { units: ['VDV'], side: 'SU', at: [8, 7], drop: true, where: 'beside the road south' }] }] } },
      { id: 'three', when: { done: 'track' }, from: 'Katrin Wendt', say: 'We are moving! All ninety of us. Thank you.', do: [{ rail: 'go' }, { flag: 'safe' }] },
      { id: 'taken', when: { failed: 'track' }, from: 'Katrin Wendt', say: 'They are on the train. I am staying with my patients.' },
      { id: 'out', when: { home: 'Katrin' }, from: 'Katrin Wendt', say: 'We are out. Eighteen of ninety.', do: [{ flag: 'safe' }] },
      { id: 'lost', when: { lostUnit: 'Katrin' }, from: 'Trains', say: 'We have lost the ambulances.' },
    ] },
  11: { sky: 'fog',
    events: [
      { id: 'prep', when: { turn: 2 }, from: 'Artillery', say: 'We are firing on the main bridge before you go in.', do: [{ barrage: 'Main bridge', by: 'US' }] },
      { id: 'engine', when: { turn: 3 }, from: 'Katrin Wendt', ask: { at: 'rail', worry: 1, title: 'They are taking the train', text: 'They have coupled an engine to us. They will pull us north, all ninety patients.',
        options: [{ label: 'Break the track', note: 'Our guns hit the rails now. You have until turn 9. Splinters will hit the train.', ai: 1, say: 'Everybody down on the floor!', do: [{ flag: 'cut' }, { barrage: [-3, 0], by: 'US', fixed: true, guns: 1.5 }, { task: { id: 'yard', name: 'Rail yard', hexes: [[-1, 7], [-1, 8], [0, 9]], by: 9, must: true, pts: 80, win: 'Katrin is safe with you.', lose: 'They have taken the patients away.' } }] },
          { label: 'Get there first', note: 'Reach the rail yard by turn 7, or the train is gone.', ai: 1, say: 'Then hurry. Please.', do: [{ task: { id: 'yard', name: 'Rail yard', hexes: [[-1, 7], [-1, 8], [0, 9]], by: 7, must: true, pts: 80, win: 'Katrin is safe with you.', lose: 'The train is gone.' } }] }] } },
      { id: 'sun', when: { turn: 4 }, from: 'Battalion', say: 'The fog is lifting. Planes can fly.', do: [{ weather: 'clear' }] },
      { id: 'saved', when: { done: 'yard' }, from: 'Katrin Wendt', say: 'You are here! We can leave in two turns. Keep them away from the track.', do: [{ ammo: 'US' }, { flag: 'reached' }, { units: ['T64', 'BMP'], side: 'SU', at: [-10, 3], send: 'Rail yard', where: 'to the north' }] },
      { id: 'leaves', when: { after: 'saved', wait: 2 }, from: 'Katrin Wendt', say: 'We are moving south. Thank you, all of you.', do: [{ rail: 'go' }, { flag: 'safe' }] },
      { id: 'gone', when: { failed: 'yard' }, from: 'Katrin Wendt', say: 'They are pulling us north. Tell my father.', do: [{ rail: 'back' }] },
      { id: 'back', when: { taken: 'Old town' }, from: 'Scouts', say: 'T-64s are coming down from Hof to take the old town back.', do: [{ units: ['T64', 'T64'], side: 'SU', at: 'N' }] },
      { id: 'brad', when: { turn: 6 }, from: 'Battalion', say: 'Two Bradley platoons are joining you from the south.', do: [{ units: ['M2', 'M2'], at: 'S' }] },
    ] },
  12: { sky: 'rain', events: [
      { id: 'wall', when: { turn: 2 }, from: 'Colonel Wendt', do: [], ask: { at: [4, -1], sign: 'Weak spot', title: 'Let me go first', text: 'I helped build this wall. By the mill it is thin, and there are no mines. I can open it for you.',
        options: [{ label: 'Go ahead', note: 'He drives to the wall alone. Once he is there, your platoons drive straight through.', ai: 1, say: 'I put it up. I would like to be the one.', do: [{ story: 'Wendt' }] },
          { label: 'Stay with us', note: 'Our guns shell their positions now. Each platoon needs a whole turn to break the wall.', ai: 1, say: 'As you wish. Mind the people in the cellars.', do: [{ barrage: 'Mödlareuth', by: 'US', guns: 2 }] }] } },
      { id: 'open', when: { home: 'Wendt' }, from: 'Colonel Wendt', say: 'It is open. Nineteen years it stood, and it took two minutes. Drive!', do: [{ gap: [[4, -1], [4, -2], [5, -2]] }, { spot: [3, 0], within: 6, turns: 3 }, { flag: 'gap' }] },
      { id: 'nowendt', when: { lostUnit: 'Wendt' }, from: 'Scouts', say: 'Wendt’s car is burning in front of the wall.' },
      { id: 'prep', when: { turn: 3 }, from: 'Artillery', say: 'We are firing on Mödlareuth before you go in.', do: [{ barrage: 'Mödlareuth', by: 'US' }] },
      { id: 'brad', when: { turn: 5 }, from: 'Battalion', say: 'Two Bradley platoons are joining you from the south.', do: [{ units: ['M2', 'M2'], at: 'S' }] },
      { id: 'people', when: { taken: 'Mödlareuth' }, from: 'Colonel Wendt', say: 'They are coming up from the cellars. Four hundred people. Hold the village until they are through the wall.', do: [{ more: 4 }, { drop: 'Juchhöh', pts: 75 }, { task: { id: 'people', name: 'Way out', hexes: [[2, -1], [2, 0], [3, 0], [4, 0], [4, 1]], turns: 3, hold: true, must: true, pts: 100, win: 'All four hundred are through.', lose: 'They have closed the gap.' } }, { units: ['T64', 'BMP2'], side: 'SU', at: [-6, 3], send: 'Mödlareuth' }] },
      { id: 'back', when: { after: 'people' }, from: 'Scouts', say: 'They have the range of Mödlareuth. Shells are coming.', do: [{ barrage: 'Mödlareuth', by: 'SU' }] },
      { id: 'dry', when: { turn: 8 }, from: 'Battalion', say: 'The rain is over. An A-10 can fly.', do: [{ weather: 'clear' }, { strike: 'A10' }] },
      { id: 'free', when: { done: 'people' }, from: 'Colonel Wendt', say: 'Look at them. Some are carrying their front doors.', do: [{ flag: 'free' }, { gap: [[4, -1]] }, { walk: [[2, -1], [5, -2]] }] },
    ] },
  13: { sky: 'fog', events: [
      { id: 'tapes', when: { turn: 2 }, from: 'Sergeant Keller', ask: { at: [-3, -4], sign: 'Listening post', title: 'How do we send it?', text: 'We have six hours of Soviet orders on tape. The attack was planned in spring. Our radio can send it two ways.',
        options: [{ label: 'Full power', note: 'Done on turn 4. Their guns will find the tower.', ai: 1, say: 'Then get your heads down.', do: [{ flag: 'loud' }] },
          { label: 'Low power', note: 'They won’t find us so fast. But it takes until turn 8.', ai: 1, say: 'Slowly, then. Hope the mast stands.', do: [{ flag: 'quiet' }] }] } },
      { id: 'near', when: { turn: 2 }, from: 'Listening post', say: 'Engines in the fog, close to the ski lift.', do: [] },
      { id: 'guns', when: { turn: 3, on: 'loud' }, from: 'Sergeant Keller', say: 'They have found us. The tower is the target.', do: [{ barrage: 'Listening post', by: 'SU', guns: 1.3 }] },
      { id: 'para', when: { turn: 4 }, hard: true, from: 'Trains', say: 'Helicopters south of the hill. Paratroopers are landing.', do: [{ units: ['VDV', 'VDV'], side: 'SU', at: [1, 2], drop: true }] },
      { id: 'sent', when: { turn: 4, on: 'loud', held: 'Listening post' }, from: 'Sergeant Keller', say: 'It is out. The whole world has it! Now get me off this hill.', do: [{ flag: 'sent' }, { story: 'Keller' }] },
      { id: 'mast', when: { turn: 4, on: 'quiet' }, from: 'Sergeant Keller', say: 'The mast is down! Half of it is still on the tapes. I will carry them down the hill.', do: [{ burn: 'Listening post', keep: 2 }, { flag: 'tapes' }, { story: 'Keller' }] },
      { id: 'lostpost', when: { turn: 4, on: 'loud', off: 'sent' }, from: 'Sergeant Keller', say: 'They are in the tower. I am taking the tapes down the hill.', do: [{ flag: 'tapes' }, { story: 'Keller' }] },
      { id: 'down', when: { home: 'Keller', on: 'tapes' }, from: 'Sergeant Keller', say: 'The tapes are safe. Everyone will hear them tonight.', do: [{ flag: 'sent' }] },
      { id: 'nokeller', when: { lostUnit: 'Keller' }, from: 'Trains', say: 'Keller’s carrier is burning.' },
      { id: 'sun', when: { turn: 5 }, from: 'Listening post', say: 'The fog is lifting. An A-10 can fly.', do: [{ weather: 'clear' }, { strike: 'A10' }] },
      { id: 'guns2', when: { turn: 6 }, from: 'Scouts', say: 'Now they can see the hill. Move out of the red area.', do: [{ barrage: 'front', by: 'SU', guns: 2, wide: 3 }] },
      { id: 'brad', when: { turn: 6 }, from: 'Battalion', say: 'Two Bradley platoons are coming up the forest road.', do: [{ units: ['M2', 'M2'], at: [13, 6] }] },
    ] },
  14: { events: [
      { id: 'prep', when: { turn: 2 }, from: 'Artillery', say: 'We may not hit the tower. We are firing on the ski lift.', do: [{ barrage: 'Ski lift', by: 'US' }] },
      { id: 'tapes', when: { taken: 'Listening post' }, from: 'Sergeant Keller', do: [{ more: 5 }], ask: { at: [-3, -4], sign: 'Listening post', title: 'The tapes are still here', text: 'Nineteen boxes, six hours of Soviet orders. Paratroopers are on their way.',
        options: [{ label: 'Take all of them', note: 'Loading takes two turns. Then Keller drives down the hill.', ai: 1, say: 'Hold them off. We are carrying as fast as we can.', do: [{ flag: 'tapes' }, { story: 'Keller', hold: 2 }] },
          { label: 'Only the last hour', note: 'Keller leaves now. One hour proves less than six.', ai: 1, say: 'The rest will burn. Driving.', do: [{ flag: 'tapes' }, { flag: 'few' }, { story: 'Keller' }] }] } },
      { id: 'para', when: { after: 'tapes' }, from: 'Listening post', say: 'Paratroopers are landing west of the tower.', do: [{ units: ['VDV', 'VDV'], side: 'SU', at: [-6, -9], drop: true, where: 'west of the tower' }, { units: ['VDV'], side: 'SU', at: [2, 0], drop: true, where: 'beside the road down' }] },
      { id: 'dark', when: { turn: 6 }, from: 'Battalion', say: 'Fog is coming up the hill. No air strikes in fog.', do: [{ weather: 'fog' }] },
      { id: 'down', when: { home: 'Keller' }, from: 'Sergeant Keller', say: 'We are down. The tapes are safe.', do: [{ flag: 'sent' }] },
      { id: 'nokeller', when: { lostUnit: 'Keller' }, from: 'Trains', say: 'Keller’s carrier is burning. The tapes were on it.' },
    ] },
  15: { tasks: [{ id: 'fwd', name: 'Laubersreuth', town: 'Laubersreuth', by: 5, hold: true, pts: 60, win: 'Two A-10s are yours.', get: 'two A-10 strikes' }],
    events: [
      { id: 'hour', when: { turn: 2 }, from: 'General Sorokin', ask: { at: [3, 2], sign: 'Marta’s buses', worry: 1, title: 'Ten minutes, Captain', text: 'There are children in the buses at Münchberg. I hold my fire for ten minutes. Hold yours, and let them go.',
        options: [{ label: 'Take the truce', note: 'Nobody fires for two turns. The buses get away. You both bring up a tank platoon.', ai: 1, say: 'You have my word, Captain. It is still worth something.', do: [{ truce: 1 }, { story: 'The buses' }, { flag: 'truce' }, { units: ['T80'], side: 'SU', at: [-22, -2] }, { units: ['M1'], at: [20, 0] }] },
          { label: 'Refuse', note: 'Our guns hit his tanks first. The buses drive under fire.', ai: 1, say: 'Then I am sorry for the children.', do: [{ story: 'The buses' }, { flag: 'refused' }, { barrage: 'front', by: 'US', guns: 2 }, { barrage: 'Münchberg', by: 'SU' }] }] } },
      { id: 'over', when: { turn: 4, on: 'truce' }, from: 'General Sorokin', say: 'The ten minutes are over. I am sorry about what comes now.', do: [{ barrage: 'Autobahn exit', by: 'SU', wide: 3 }] },
      { id: 'guns', when: { turn: 4, on: 'refused' }, from: 'Scouts', say: 'Rockets are coming. The target is the autobahn exit.', do: [{ barrage: 'Autobahn exit', by: 'SU', wide: 3 }] },
      { id: 'safe', when: { home: 'The buses' }, from: 'Marta Vogel', say: 'We are through. Every seat is full. Thank you.', do: [{ flag: 'safe' }] },
      { id: 'lostbus', when: { lostUnit: 'The buses' }, from: 'Trains', say: 'We lost the buses.' },
      { id: 'air', when: { done: 'fwd' }, from: 'Battalion', say: 'Laubersreuth held them up. Two A-10s are on the way.', do: [{ strike: 'A10' }, { strike: 'A10' }] },
      { id: 'leo', when: { turn: 5 }, from: 'Brigade', say: 'A West German Leopard company is coming up the autobahn.', do: [{ units: ['LEO', 'LEO', 'LEO'], at: [23, -17] }] },
      { id: 'para', when: { turn: 7 }, hard: true, from: 'Trains', say: 'Helicopters over Straas. Paratroopers are landing.', do: [{ units: ['VDV', 'VDV', 'VDV'], side: 'SU', at: [13, -9], drop: true }] },
      { id: 'rain', when: { turn: 8 }, from: 'Battalion', say: 'Rain is coming in from the west. You will not see as far.', do: [{ weather: 'rain' }] },
      { id: 'round', when: { turn: 9 }, from: 'Scouts', say: 'They are driving around Münchberg. Forget the autobahn exit. Hold the road south.', do: [{ drop: 'Autobahn exit', pts: 60, name: 'Autobahn exit held' }, { place: { name: 'Road south', hexes: [[9, 0], [10, 0], [10, -1]], pts: 125 }, owner: 'US' }, { units: ['BTR', 'BTR', 'T80'], side: 'SU', at: [1, -14], send: 'Road south' }] },
      { id: 'brad', when: { turn: 9 }, from: 'Brigade', say: 'Three Bradley platoons are coming up from the south.', do: [{ units: ['M2', 'M2', 'M2'], at: [23, 4] }] },
      { id: 'guns2', when: { turn: 11 }, from: 'Scouts', say: 'They are shelling Münchberg. Move out of the red area.', do: [{ barrage: 'Münchberg', by: 'SU', wide: 3 }] },
      { id: 'dry', when: { turn: 12 }, from: 'Battalion', say: 'The rain is over. An A-10 can fly.', do: [{ weather: 'clear' }, { strike: 'A10' }] },
    ] },
  16: { tasks: [{ id: 'west', name: 'Straas', town: 'Straas', by: 5, pts: 60, win: 'Leopards come up the autobahn.', get: 'Leopard tanks' }],
    events: [
      { id: 'church', when: { turn: 2 }, from: 'Scouts', ask: { at: [4, 1], sign: 'Church', title: 'They watch us from the church', text: 'Soviet spotters sit in the church tower. Their guns hit whatever moves. Pastor Lindner hides thirty people below.',
        options: [{ label: 'Shell the church', note: 'The spotters are gone now. Some of the people will die.', ai: 1, say: 'Firing on the church. God forgive us.', do: [{ flag: 'shelled' }, { barrage: [4, 1], by: 'US', fixed: true, guns: 1.5 }] },
          { label: 'Storm the church', note: 'Be there by turn 10. Until then their guns keep hitting you.', ai: 1, say: 'Understood. Infantry goes for the church.', do: [{ flag: 'spotters' }, { task: { id: 'church', name: 'Church', hexes: [[4, 1], [5, 1], [4, 2]], by: 10, pts: 60, win: 'Pastor Lindner and his people are safe.', save: 'the people in the church', lose: 'Nobody came for them.' } }] }] } },
      { id: 'burnt', when: { after: 'church', on: 'shelled' }, from: 'Scouts', say: 'The tower is down. The church is burning.', do: [{ burn: 'Münchberg', keep: 3 }] },
      { id: 'eyes', when: { turn: 3, on: 'spotters', off: 'clear' }, from: 'Scouts', say: 'They see us from the tower. Move out of the red area.', do: [{ barrage: 'front', by: 'SU' }] },
      { id: 'eyes3', when: { turn: 9, on: 'spotters', off: 'clear' }, from: 'Scouts', say: 'They still have the tower. Move out of the red area.', do: [{ barrage: 'front', by: 'SU' }] },
      { id: 'people', when: { done: 'church' }, from: 'Pastor Lindner', say: 'All thirty of us. The men upstairs gave up. We have their map, with every tank on it.', do: [{ flag: 'clear' }, { flag: 'saved' }, { spot: [4, 2], within: 8, turns: 4 }, { barrage: 'Münchberg', by: 'US', wide: 3 }, { strike: 'A10' }] },
      { id: 'late', when: { failed: 'church' }, from: 'Scouts', say: 'The church is on fire. They did it themselves.', do: [{ flag: 'clear' }] },
      { id: 'cp', when: { turn: 9 }, from: 'Battalion', say: 'General Sorokin’s command post is north of Schlegel! Destroy it before it leaves on turn 15.', do: [{ units: ['BMPK'], side: 'SU', at: [-13, 6], name: 'Command post', band: 'cp', stay: true, shown: 15 }, { units: ['T80'], side: 'SU', at: [-12, 5], stay: true }] },
      { id: 'gotcp', when: { lostUnit: 'Command post' }, from: 'Battalion', say: 'Their command post is gone. Their radio is silent.', do: [{ flag: 'cp' }] },
      { id: 'lostcp', when: { turn: 15, here: 'Command post' }, from: 'Scouts', say: 'Their command post has driven off north.', do: [{ quit: 'cp' }] },
      { id: 'leo', when: { done: 'west' }, from: 'Brigade', say: 'The autobahn is open. A West German Leopard company is on its way.', do: [{ units: ['LEO', 'LEO', 'LEO', 'LEO'], at: [23, -17] }] },
      { id: 'back', when: { taken: 'Münchberg' }, from: 'Scouts', say: 'T-80s are coming from the north to take the town back.', do: [{ units: ['T80', 'T80', 'BMP2', 'BMP2'], side: 'SU', at: [-23, 6] }] },
      { id: 'guns', when: { turn: 7 }, from: 'Scouts', say: 'They are shelling our tanks. Move out of the red area.', do: [{ barrage: 'front', by: 'SU', wide: 3 }] },
      { id: 'brad', when: { turn: 8 }, from: 'Brigade', say: 'Three Bradley platoons are joining you from the south.', do: [{ units: ['M2', 'M2', 'M2'], at: [23, 4] }] },
      { id: 'air', when: { taken: 'Autobahn exit' }, from: 'Battalion', say: 'You have the exit. An A-10 is on the way.', do: [{ strike: 'A10' }] },
      { id: 'para', when: { turn: 10 }, hard: true, from: 'Trains', say: 'Paratroopers are landing south of Münchberg.', do: [{ units: ['VDV', 'VDV', 'VDV'], side: 'SU', at: [15, 4], drop: true }] },
    ] },
  17: { tasks: [{ id: 'moos', name: 'Moos', town: 'Moos', by: 6, pts: 40, win: 'Leopards come to meet you.', get: 'Leopard tanks' }],
    events: [
      { id: 'ruiz', when: { turn: 2, here: 'Ruiz' }, from: 'Ruiz', ask: { at: 'Ruiz', title: 'Who holds them back?', text: 'Sergeant Ruiz offers to guard this end of the bridge with his tanks.',
        options: [{ label: 'Ruiz stays', note: 'He cannot move until turn 5. Our guns fire around him on turns 2 to 4.', ai: 1, say: 'Go. I’ll catch up.', do: [{ flag: 'ruiz' }, { pin: 'Ruiz', until: 5, dig: true }, { barrage: 'front', by: 'US', guns: 1.3 }] },
          { label: 'Everyone drives', note: 'Ruiz comes along. No covering fire.', ai: 1, say: 'Understood. Right behind you.' }] } },
      { id: 'cover', when: { turn: 3, on: 'ruiz' }, from: 'Artillery', say: 'Covering Ruiz. Shells land when you end the turn.', do: [{ barrage: 'front', by: 'US', guns: 1.3 }] },
      { id: 'cover2', when: { turn: 4, on: 'ruiz' }, from: 'Artillery', say: 'Last salvo for Ruiz.', do: [{ barrage: 'front', by: 'US', guns: 1.3 }] },
      { id: 'free', when: { turn: 5, on: 'ruiz', here: 'Ruiz' }, from: 'Ruiz', say: 'That’s all we can do. Coming now.' },
      { id: 'para', when: { turn: 3 }, hard: true, from: 'Scouts', say: 'Paratroopers are landing south of the bridge.', do: [{ units: ['VDV', 'VDV', 'VDV'], side: 'SU', at: [5, 5], drop: true }] },
      { id: 'leo', when: { done: 'moos' }, from: 'Battalion', say: 'Two West German Leopard platoons are holding the way out for you.', do: [{ units: ['LEO', 'LEO'], at: [8, -1] }] },
      { id: 'warn', when: { turn: 4 }, from: 'Engineers', say: 'They are aiming rockets at the bridge. It falls after turn 6. Cross before that.', do: [{ flag: 'warn' }] },
      { id: 'guns', when: { turn: 6 }, from: 'Scouts', say: 'Rockets on the bridge! Get off it.', do: [{ barrage: 'Autobahn bridge', by: 'SU' }] },
      { id: 'down', when: { turn: 7 }, from: 'Engineers', say: 'The bridge is down. Whoever is still north must use a ford.', do: [{ blow: [[-4, 3], [-3, 2], [-2, 1], [-2, 2]] }, { place: { name: 'West ford', hexes: [[3, -5], [4, -5], [2, -5]], pts: 75 }, owner: 'SU' }, { drop: 'Autobahn bridge' }] },
      { id: 'hale', when: { home: 'The ambulances' }, from: 'Medic Hale', say: 'All my wounded are across. Thank you.' },
      { id: 'halelost', when: { lostUnit: 'The ambulances' }, from: 'Operations', say: 'We lost the ambulances.' },
    ] },
  /* The same bridge with you on the Soviet side (31 Dec). The bridge falls on turn 5, or on turn 6 if you let the refugees over first: the Americans wait for them too */
  30: { events: [
      { id: 'bus', when: { turn: 2 }, from: 'Lieutenant Akhmetov', ask: { at: 'Refugee buses', title: 'Buses on the bridge', text: 'Three buses full of refugees are stuck there. Nobody gets past them.',
        options: [{ label: 'Let them over', note: 'The bridge is free next turn. The Americans won’t blow it up with their buses on it.', ai: 2, say: 'Holding. There are children at the windows, Major.', do: [{ flag: 'waited' }] },
          { label: 'Clear the road', note: 'The bridge is free now. The engineers have no reason to wait any more.', ai: 1, say: 'Everyone out, quickly! Pushing the buses aside.', do: [{ leave: 'Refugee buses', way: [[3, -3], [4, -3], [5, -3], [5, -2]], sub: 'Off the road' }, { flag: 'pushed' }] }] } },
      { id: 'over', when: { turn: 3, on: 'waited' }, from: 'Lieutenant Akhmetov', say: 'The buses are across. Bridge is free. They need until turn 6 to blow it up.', do: [{ leave: 'Refugee buses', way: [[3, -3], [2, -2], [1, -1], [0, 0], [-1, 0], [-2, 0], [-3, 0]], sub: 'Over the bridge' }] },
      { id: 'hurry', when: { turn: 3, on: 'pushed' }, from: 'Lieutenant Akhmetov', say: 'I can see their engineers. The bridge goes up on turn 5!' },
      { id: 'guns', when: { turn: 3 }, from: 'Artillery', ask: { at: [-2, 1], sign: 'Our guns', title: 'Where do the guns fire?', text: 'One big salvo. It lands when you end the turn.',
        options: [{ label: 'Rudolphstein', note: 'Their infantry is in the houses.', ai: 1, say: 'Rudolphstein. Firing.', do: [{ barrage: 'Rudolphstein', by: 'US', fixed: true, guns: 2, wide: 2 }] },
          { label: 'Their thickest group', note: 'The most Americans you have found so far.', ai: 1, say: 'Firing at what you can see.', do: [{ barrage: 'front', by: 'US', guns: 2, wide: 2 }] }] } },
      { id: 'taken', when: { held: 'Bridge' }, from: 'Lieutenant Akhmetov', say: 'The wires are cut. The bridge is ours!', do: [{ flag: 'safe' }] },
      { id: 'boom', when: { turn: 5, on: 'pushed', off: 'safe' }, from: 'Lieutenant Akhmetov', say: 'They blew it up! BMPs can swim. Tanks need the ford at Sparnberg.', do: [{ blow: RUD_BRIDGE }, { drop: 'Bridge' }, { place: { name: 'Sparnberg ford', hexes: [[-3, 4], [-3, 5], [-2, 4]], pts: 125 } }, { flag: 'down' }] },
      { id: 'boom2', when: { turn: 6, on: 'waited', off: 'safe' }, from: 'Lieutenant Akhmetov', say: 'They blew it up! BMPs can swim. Tanks need the ford at Sparnberg.', do: [{ blow: RUD_BRIDGE }, { drop: 'Bridge' }, { place: { name: 'Sparnberg ford', hexes: [[-3, 4], [-3, 5], [-2, 4]], pts: 125 } }, { flag: 'down' }] },
      { id: 'second', when: { turn: 4 }, from: 'General Sorokin', ask: { at: [3, 0], sign: 'The river', title: 'Where does the second wave go?', text: 'Two T-80 platoons and two of BMP-2s are here.',
        options: [{ label: 'Up the autobahn', note: 'The fastest way, if the bridge still stands.', ai: 1, say: 'Up the autobahn. Do not stop.', do: [{ units: ['T80', 'T80', 'BMP2', 'BMP2'], at: [12, -7] }] },
          { label: 'To the Sparnberg ford', note: 'Slower, but nobody can blow up a ford. It comes out at Rudolphstein.', ai: 1, say: 'To the ford at Sparnberg.', do: [{ units: ['T80', 'T80', 'BMP2', 'BMP2'], at: [5, 6] }] }] } },
      { id: 'orders', when: { turn: 7 }, from: 'General Sorokin', say: 'Forget Moos. I want the autobahn behind it. That is the road to Hof.', do: [{ drop: 'Moos', pts: 40, name: 'Moos taken' }, { place: { name: 'Road to Hof', hexes: [[-11, 6], [-10, 4], [-12, 7]], pts: 100 } }] },
      { id: 'guns2', when: { turn: 8 }, hard: true, from: 'Scouts', say: 'American guns are firing at us. Move out of the red area.', do: [{ barrage: 'front', by: 'SU' }] },
      { id: 'akh', when: { lostUnit: 'Akhmetov' }, from: 'Operations', say: 'Lieutenant Akhmetov does not answer any more.' },
    ] },
  /* Hof from the north: where the pontoon bridge goes, what happens to the train, new orders when the town hall burns */
  32: { events: [
      { id: 'pontoon', when: { turn: 2 }, from: 'Engineers', ask: { at: [5, 2], dist: 130, sign: 'The river', title: 'Where do we build?', text: 'St. Michael’s goes up on turn 4. We can lay one floating bridge. It is ready next turn.',
        options: [{ label: 'Beside the town hall', note: 'The short way in. American infantry sits right there.', ai: 1, say: 'At the town hall. Keep their heads down.', do: [{ flag: 'near' }] },
          { label: 'At St. Mary’s', note: 'Longer, but it comes out behind the town hall.', ai: 1, say: 'At St. Mary’s. We start now.', do: [{ flag: 'far' }] }] } },
      { id: 'laid', when: { turn: 3, on: 'near' }, from: 'Engineers', say: 'The bridge at the town hall is ready.', do: [{ span: [[8, 4]] }] },
      { id: 'laid2', when: { turn: 3, on: 'far' }, from: 'Engineers', say: 'The bridge at St. Mary’s is ready.', do: [{ span: [[2, 1]] }] },
      { id: 'train', when: { turn: 3 }, from: 'Captain Orlova', ask: { at: 'train', worry: 1, title: 'The train', text: 'Four hundred people are on that platform, sixty of them from the hospital. Their train comes on turn 5. Can you let it through?',
        options: [{ label: 'Let it through', note: 'They get out on turn 6. The train also brings two platoons of American infantry.', ai: 1, say: 'Thank you, Major. I will remember that.', do: [{ flag: 'open' }] },
          { label: 'Shell the track', note: 'No Americans arrive. Nobody gets out.', ai: 1, say: 'Then they stay in the cellars. So do I, when we get there.', do: [{ flag: 'shut' }] }] } },
      { id: 'boom', when: { turn: 4 }, from: 'Engineers', say: 'They blew up St. Michael’s. Use our bridge now.', do: [{ blow: [[7, -1]] }] },
      { id: 'wave', when: { turn: 4 }, from: 'General Sorokin', say: 'Two platoons of T-64s and two of infantry are yours. Use them.', do: [{ units: ['T64', 'T64', 'BMP', 'BMP'], at: [13, -3] }] },
      { id: 'trainin', when: { turn: 5, on: 'open' }, from: 'Captain Orlova', say: 'The train is in. So are the Americans it brought.', do: [{ train: 'in' }, { units: ['INF', 'INF'], side: 'SU', at: 'Main station' }] },
      { id: 'trainout', when: { turn: 6, on: 'open' }, from: 'Captain Orlova', say: 'They are all on board. It is leaving.', do: [{ train: 'out' }, { out: 400 }] },
      { id: 'fire', when: { turn: 6 }, from: 'Lieutenant Akhmetov', say: 'The town hall is burning. You can’t see across the square.', do: [{ burn: 'Town hall', keep: 3 }] },
      { id: 'orders', when: { turn: 7 }, from: 'General Sorokin', say: 'Forget the town hall. Close the bridge behind the church, and they can’t get out.', do: [{ drop: 'Town hall', pts: 60, name: 'Town hall taken' }, { place: { name: 'Lower bridge', hexes: [[-2, -1], [-2, -2], [-2, 0]], pts: 100 } }] },
      { id: 'cellar', when: { taken: 'Main station', on: 'shut' }, from: 'Captain Orlova', say: 'I am in the cellar with them. Sixty patients and four blankets.' },
      { id: 'guns', when: { turn: 9 }, hard: true, from: 'Scouts', say: 'American guns are firing at us. Move out of the red area.', do: [{ barrage: 'front', by: 'SU' }] },
      { id: 'akh', when: { lostUnit: 'Akhmetov' }, from: 'Operations', say: 'Lieutenant Akhmetov does not answer any more.' },
    ] },
  /* The Kornberg from the north: they hear every word you say, a deadline for the tapes, what happens to Keller */
  33: { sky: 'fog', tasks: [{ id: 'tapes', name: 'Tapes', hexes: [[3, 3], [3, 4], [2, 4]], by: 6, pts: 60, win: 'The tapes are ours.', get: 'the tapes' }],
    events: [
      { id: 'radio', when: { turn: 2 }, from: 'Lieutenant Beketov', ask: { at: [3, 3], sign: 'Listening tower', title: 'They hear every word', text: 'A woman in that tower just called me by my first name. She listens to our radio. We can use that.',
        options: [{ label: 'Give a false order', note: 'We say we attack the ski lift. Three platoons leave the tower for it.', ai: 1, say: 'All units, ski lift! Ski lift! She is writing it down.', do: [{ flag: 'lie' }, { send: 'Ski lift', n: 3 }] },
          { label: 'Radio silence', note: 'My men creep close. You see everyone around the tower for three turns.', ai: 1, say: 'Radios off. Watch for my flashlight.', do: [{ flag: 'quiet' }, { spot: [3, 3], within: 5, turns: 3 }] }] } },
      { id: 'clear', when: { turn: 5 }, from: 'Beketov', say: 'The fog is lifting. They can see us now, and we can see them.', do: [{ weather: 'clear' }] },
      { id: 'keller', when: { done: 'tapes' }, from: 'Lieutenant Beketov', ask: { at: [3, 3], sign: 'Listening tower', title: 'The voice from the radio', text: 'Sergeant Keller still has her headphones on. She says: let my four wounded go down the hill, and I go with you.',
        options: [{ label: 'Let the wounded go', note: 'Nobody fires for one turn.', ai: 1, say: 'Go. Slowly, with the lights on.', do: [{ flag: 'mercy' }, { truce: 1 }] },
          { label: 'Question her first', note: 'She tells you where every platoon is. You see them all for three turns.', ai: 1, say: 'She talks. She does not look at me.', do: [{ flag: 'asked' }, { spot: [0, 0], within: 30, turns: 3 }] }] } },
      { id: 'burnt', when: { failed: 'tapes' }, from: 'Beketov', say: 'Smoke from the tower. They burned the tapes.', do: [{ burn: 'Listening tower', keep: 2 }] },
      { id: 'orders', when: { turn: 7 }, from: 'General Sorokin', say: 'Forget the ski lift. Their tanks come up the forest road. Close it.', do: [{ drop: 'Ski lift', pts: 40, name: 'Ski lift taken' }, { place: { name: 'Forest road', hexes: [[-1, -6], [-2, -6], [0, -5]], pts: 75 } }] },
      { id: 'guns', when: { turn: 8 }, hard: true, from: 'Beketov', say: 'They shell their own tower! Get away from it.', do: [{ barrage: 'Listening tower', by: 'SU' }] },
      { id: 'bek', when: { lostUnit: 'Beketov' }, from: 'Operations', say: 'Lieutenant Beketov does not answer any more.' },
    ] },
  /* Muenchberg from the north: one column of fuel, an East German company that wants to go home, a smaller line to hold */
  34: { events: [
      { id: 'fuel', when: { turn: 2 }, from: 'General Sorokin', ask: { at: [14, 4], sign: 'Fuel trucks', title: 'Who gets the fuel?', text: 'One fuel column got through. After this one there is nothing.',
        options: [{ label: 'The T-80s', note: 'Three platoons reach the town from the north on turn 3.', ai: 1, say: 'Fill the tanks. All the way.', do: [{ flag: 'tanks' }] },
          { label: 'The aircraft', note: 'One Hind platoon next turn and two Su-25 strikes now.', ai: 1, say: 'The pilots thank you. They had no fuel since yesterday.', do: [{ flag: 'air' }, { strike: 'SU25' }, { strike: 'SU25' }] }] } },
      { id: 'tanks', when: { turn: 3, on: 'tanks' }, from: 'Lieutenant Akhmetov', say: 'Full tanks! Where do you want us?', do: [{ units: ['T80', 'T80', 'T80'], at: [6, 2], name: 'Akhmetov' }] },
      { id: 'hinds', when: { turn: 3, on: 'air' }, from: 'Operations', say: 'The Hinds are in the air.', do: [{ units: ['MI24'], at: [8, 2] }] },
      { id: 'brandt', when: { turn: 4, here: 'Brandt' }, from: 'Captain Brandt', ask: { at: 'Brandt', worry: 1, title: 'We want to go home', text: 'My men come from Plauen, Major. That is forty kilometers from here. They ask me what we are still doing in this town.',
        options: [{ label: 'Go home', note: 'Both T-55 platoons leave. The Americans let them drive off: nobody fires this turn or the next.', ai: 1, say: 'Thank you. I will tell them who said it.', do: [{ flag: 'home' }, { truce: 1 }, { leave: 'Brandt', way: [[-10, -3], [-6, -2], [-2, 0], [2, 0]], sub: 'Going home' }, { leave: 'Brandt’s 2nd platoon' }] },
          { label: 'You stay', note: 'They keep fighting. He does not say for how long.', ai: 1, say: 'Yes, Major.', do: [{ flag: 'stay' }] }] } },
      { id: 'flags', when: { turn: 8, on: 'stay', here: 'Brandt' }, from: 'Operations', say: 'White sheets on Brandt’s tanks. They have stopped fighting.', do: [{ leave: 'Brandt', sub: 'Gave up' }, { leave: 'Brandt’s 2nd platoon' }, { flag: 'gaveup' }] },
      { id: 'second', when: { turn: 5 }, from: 'Scouts', say: 'The second wave. Abrams and Bradleys.' },
      { id: 'orders', when: { turn: 7 }, from: 'General Sorokin', say: 'Give up Schlegel. Keep the road behind you open, or nobody goes home.', do: [{ drop: 'Schlegel', pts: 40, name: 'Schlegel held to turn 7' }, { place: { name: 'Road home', hexes: [[12, 4], [13, 4], [11, 4]], pts: 75 }, owner: 'US' }] },
      { id: 'flank', when: { turn: 8 }, from: 'Scouts', say: 'American tanks from the right! They want the autobahn.', do: [{ units: ['M1', 'M2'], side: 'SU', at: [1, 15], send: 'Autobahn exit' }, { view: [1, 14], far: 90 }] },
      { id: 'guns', when: { turn: 9 }, hard: true, from: 'Scouts', say: 'American guns are firing at us. Move out of the red area.', do: [{ barrage: 'front', by: 'SU' }] },
      { id: 'akh', when: { lostUnit: 'Akhmetov' }, from: 'Operations', say: 'Lieutenant Akhmetov does not answer any more.' },
    ] },
  /* The battle where things happen (31 Dec): the last bridge, a prisoner's map, the burning town hall, a train. The people and the battle are invented, the places are real.
     Two bridges further west were blown in the night, so tanks need St. Michael's bridge, the small one beside it or the one at St. Mary's Church. */
  18: { events: [
      { id: 'bridge', when: { turn: 2, clear: HOF_N, off: 'lost' }, from: 'Engineers', ask: { at: [-7, 0], title: 'Blow the bridge?', text: 'It stops their tanks here. But Boone is still across.',
        options: [{ label: 'Blow it now', note: 'Boone must go around, by St. Mary’s Church.', ai: 1, say: 'Bridge down. You get an A-10 strike.', do: [{ blow: HOF_N }, { strike: 'A10' }] },
          { label: 'Wait for Boone', note: 'Drive him over now. Blow it next turn, if no tank gets there first.', ai: 1, say: 'One turn. Get him across.' }] } },
      { id: 'bridge2', when: { turn: 3, chose: ['bridge', 1], clear: HOF_N, off: 'lost' }, from: 'Engineers', ask: { at: [-7, 0], title: 'Blow the bridge?', text: 'Last chance. Their tanks are close.',
        options: [{ label: 'Blow it now', note: 'Nobody crosses here any more.', ai: 5, say: 'Bridge down. You get an A-10 strike.', do: [{ blow: HOF_N }, { strike: 'A10' }] },
          { label: 'Leave it standing', note: 'You can cross. So can they.', ai: 1, say: 'It stays up.' }] } },
      { id: 'cut', when: { turn: 2, near: HOF_N, ifNot: 'bridge' }, from: 'Engineers', say: 'They reached the bridge. We can’t blow it now.', do: [{ flag: 'lost' }] },
      { id: 'cut2', when: { turn: 3, near: HOF_N, chose: ['bridge', 1], ifNot: 'bridge2' }, from: 'Engineers', say: 'They reached the bridge. We can’t blow it now.', do: [{ flag: 'lost' }] },
      { id: 'guns', when: { turn: 3 }, from: 'Scouts', say: 'Shells are coming for the town hall.', do: [{ barrage: 'Town hall', by: 'SU' }] },
      { id: 'map', when: { turn: 2, before: 7, home: 'Boone' }, from: 'Boone', ask: { at: 'Boone', title: 'Boone’s map', text: 'Our artillery can hit one target.',
        options: [{ label: 'Rocket launchers', note: 'Or they hit St. Mary’s Church on turn 7.', ai: 1, say: 'Launchers destroyed.', do: [{ flag: 'launchers' }] },
          { label: 'Second wave of tanks', note: 'Only half of it arrives.', ai: 1, say: 'Good hits. Stay off the church square on turn 7.', do: [{ flag: 'road' }] }] } },
      { id: 'maplate', when: { turn: 7, home: 'Boone', ifNot: 'map' }, from: 'Boone', say: 'The map is late, but it helps. We’re shelling their second wave.', do: [{ flag: 'road' }] },
      { id: 'boonelost', when: { turn: 2, lostUnit: 'Boone', ifNot: ['map', 'maplate'] }, from: 'Operations', say: 'We lost Boone and the map.' },
      { id: 'para', when: { turn: 5 }, hard: true, from: 'Katrin', say: 'Helicopters over the rail yard! Soldiers are jumping out!', do: [{ units: ['VDV', 'VDV', 'VDV'], side: 'SU', at: [10, 4], drop: true }] },
      { id: 'caught', when: { taken: 'Main station', by: 'SU', off: 'train' }, from: 'Katrin', say: 'They are on the platform! We are in the cellar. Please take it back.' },
      { id: 'fire', when: { turn: 5 }, from: 'Operations', say: 'The town hall is burning. Only M1s see through the smoke.', do: [{ burn: 'Town hall', keep: 4 }] },
      { id: 'orders', when: { turn: 6 }, from: 'Battalion', say: 'Forget the town hall. The train comes on turn 10. Hold the station.', do: [{ drop: 'Town hall', pts: 60, name: 'Town hall held to the end' }, { units: ['M2', 'M2'], at: 'S' }] },
      { id: 'guns2', when: { turn: 7, off: 'launchers' }, from: 'Scouts', say: 'Rockets on St. Mary’s Church. Get off the square.', do: [{ barrage: 'St. Mary’s Church', by: 'SU', guns: 2, wide: 3 }] },
      { id: 'swim', when: { turn: 8 }, from: 'Scouts', say: 'Infantry across from the station. They swim over next turn.', do: [{ units: ['BMP2', 'BMP2', 'BMP2', 'BMP2', 'BMP', 'BMP'], side: 'SU', at: [7, 8] }] },
      { id: 'signal', when: { turn: 10, before: 12, unheld: 'Main station', off: 'train' }, from: 'Battalion', say: 'The train waits outside. Clear the station by turn 11.' },
      { id: 'train', when: { turn: 10, before: 12, held: 'Main station' }, from: 'Katrin', do: [{ train: 'in' }, { flag: 'train' }], ask: { at: 'train', title: 'Who goes first?', text: 'There is no room for the beds and everyone else. The train can come back once.',
        options: [{ label: 'The beds', note: 'Hold this turn. 140 get out, Katrin too.', ai: 1, say: 'Beds first. Keep the platform clear.' },
          { label: 'Everyone else', note: 'Hold this turn. 330 get out. Katrin stays with the beds.', ai: 1, say: 'I understand. I stay with my patients.' },
          { label: 'Both, in two trips', note: 'Hold 3 turns. All 400 get out. More tanks come.', ai: 2, say: 'We wait for the second train. Please be right.', do: [{ last: 3 }] }] } },
      { id: 'beds', when: { after: 'train', chose: ['train', 0], held: 'Main station' }, from: 'Katrin', say: 'All sixty are on board. Thank you, Captain.', do: [{ train: 'out' }, { out: 140, katrin: true }, { last: 0 }] },
      { id: 'fill', when: { after: 'train', chose: ['train', 1], held: 'Main station' }, from: 'Katrin', say: 'It is rolling. Go now, Captain.', do: [{ train: 'out' }, { out: 330 }, { last: 0 }] },
      { id: 'first', when: { after: 'train', chose: ['train', 2], held: 'Main station' }, from: 'Katrin', say: 'The first train is out. Seventy of us are left.', do: [{ train: 'out' }, { out: 330 }] },
      { id: 'half', when: { after: 'train', ifNot: ['beds', 'fill', 'first'] }, from: 'Battalion', say: 'They reached the platform. The train left half empty.', do: [{ train: 'out' }, { flag: 'half' }, { out: 'half' }, { last: 0 }] },
      { id: 'wave', when: { after: 'first', wait: 0, off: 'road' }, from: 'Scouts', say: 'Second wave: T-80s from the north, a lot of them.', do: [{ units: ['T80', 'BMP2'], side: 'SU', at: 'N' }] },
      { id: 'wave2', when: { after: 'first', wait: 0, on: 'road' }, from: 'Scouts', say: 'Second wave, what your guns left of it.', do: [{ units: ['T80', 'BMP2'], side: 'SU', at: 'N' }] },
      { id: 'second', when: { after: 'train', wait: 3, chose: ['train', 2], held: 'Main station' }, from: 'Katrin', say: 'We are all on board!', do: [{ train: 'back' }, { out: 70, katrin: true }, { last: 0 }] },
      { id: 'nosecond', when: { after: 'train', wait: 3, chose: ['train', 2], ifNot: 'second' }, from: 'Battalion', say: 'Soviets on the platform. The second train turned back.', do: [{ last: 0 }] },
      { id: 'notrain', when: { turn: 12, off: 'train' }, from: 'Battalion', say: 'The train turned back empty.', do: [{ last: 0 }] },
    ] },
  19: { events: [
      { id: 'prep', when: { turn: 2 }, from: 'Artillery', say: 'We are firing on the main station before you go in.', do: [{ barrage: 'Main station', by: 'US' }] },
      { id: 'train', when: { taken: 'Main station' }, from: 'Trains', say: 'We are unloading at the station. Everyone has full ammo.', do: [{ ammo: 'US' }] },
      { id: 'brad', when: { turn: 4 }, from: 'Battalion', say: 'Two Bradley platoons are joining you from the south.', do: [{ units: ['M2', 'M2'], at: 'S' }] },
      { id: 'rain', when: { turn: 6 }, from: 'Battalion', say: 'Rain is coming in. You will not see as far.', do: [{ weather: 'rain' }] },
      { id: 'back', when: { taken: 'St. Mary’s Church' }, from: 'Scouts', say: 'T-64s are coming down from the river to take the church back.', do: [{ units: ['T64', 'T64'], side: 'SU', at: 'N' }] },
    ] },
  20: { tasks: [{ id: 'west', name: 'West road', hexes: [[-6, -8], [-6, -9], [-5, -8]], by: 6, hold: true, pts: 50, win: 'Another missile boat is yours.', get: 'a missile boat' }],
    events: [
      { id: 'guns', when: { turn: 2 }, from: 'Scouts', say: 'Their ships are shelling the harbor. Get out of the red area.', do: [{ barrage: 'Harbor', by: 'SU' }] },
      { id: 'mortar', when: { turn: 4 }, from: 'Artillery', say: 'Our howitzers have the range. They fire where they stand thickest.', do: [{ barrage: 'front', by: 'US' }] },
      { id: 'cent', when: { turn: 6 }, from: 'Brigade', say: 'Two Centurion platoons are coming up from the south.', do: [{ units: ['CENT', 'CENT'], at: 'S' }] },
      { id: 'boat', when: { done: 'west' }, from: 'Navy', say: 'You kept the west road. Missile boat Sehested is ready to fire for you.', do: [{ strike: 'BOAT' }] },
      { id: 'para', when: { turn: 7 }, hard: true, from: 'Trains', say: 'Helicopters behind us. Paratroopers are landing south of the station.', do: [{ units: ['VDV', 'VDV'], side: 'SU', at: [7, 6], drop: true }] },
    ] },
  21: { tasks: [{ id: 'road', name: 'Beach road', hexes: [[-3, 1], [-2, 1], [-2, 2]], by: 5, hold: true, pts: 50, win: 'A rifle platoon and a TOW team join you.', get: 'a rifle platoon and a TOW team' }],
    events: [
      { id: 'guns', when: { turn: 3 }, from: 'Scouts', say: 'Their guns are ranging on the harbor. Get out of the red area.', do: [{ barrage: 'Harbor', by: 'SU' }] },
      { id: 'point', when: { turn: 4 }, hard: true, from: 'Harbor office', say: 'Helicopters over the lighthouse. Paratroopers are landing behind the harbor.', do: [{ units: ['VDV', 'VDV'], side: 'SU', at: [-4, 6], drop: true }] },
      { id: 'help', when: { done: 'road' }, from: 'Brigade', say: 'The beach road is ours. A rifle platoon and a TOW team are with you.', do: [{ units: ['INF', 'TOW'], at: 'S' }] },
      { id: 'mortar', when: { turn: 6 }, from: 'Artillery', say: 'Our howitzers have the range. They fire where they stand thickest.', do: [{ barrage: 'front', by: 'US' }] },
      { id: 'cent', when: { turn: 8 }, from: 'Brigade', say: 'Two Centurion platoons are coming up from the south.', do: [{ units: ['CENT', 'CENT'], at: 'S' }] },
    ] },
  22: { tasks: [{ id: 'rail', name: 'Station', hexes: [[2, 5], [3, 4], [2, 4]], by: 5, pts: 50, win: 'Another missile boat is yours.', get: 'a missile boat' }],
    events: [
      { id: 'prep', when: { turn: 2 }, from: 'Artillery', say: 'We are firing on the town before you go in.', do: [{ barrage: 'Town', by: 'US' }] },
      { id: 'boat', when: { done: 'rail' }, from: 'Navy', say: 'You have the station. Missile boat Sehested is ready to fire for you.', do: [{ strike: 'BOAT' }] },
      { id: 'guns', when: { taken: 'Town' }, from: 'Scouts', say: 'Their ships have the range of the town. Shells are coming.', do: [{ barrage: 'Town', by: 'SU' }] },
      { id: 'cent', when: { turn: 6 }, from: 'Brigade', say: 'A Centurion platoon and a rifle platoon are coming up from the south.', do: [{ units: ['CENT', 'INF'], at: 'S' }] },
      { id: 'para', when: { turn: 6 }, hard: true, from: 'Trains', say: 'Helicopters behind us. Paratroopers are landing south of the station.', do: [{ units: ['VDV', 'VDV'], side: 'SU', at: [7, 6], drop: true }] },
      { id: 'rain', when: { turn: 9 }, from: 'Brigade', say: 'Rain is coming in from the sea. You will not see as far.', do: [{ weather: 'rain' }] },
    ] },
  24: { tasks: [{ id: 'coast', name: 'Coast road', hexes: [[-12, -3], [-11, -2], [-11, -3]], by: 5, hold: true, pts: 50, win: 'Two more Cobra gunships join you.', get: 'two Cobra gunships' }],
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
  25: { tasks: [{ id: 'fuel', name: 'Aircraft shelters', hexes: [[8, 6], [7, 6], [8, 5]], by: 5, pts: 50, win: 'Another F-16 strike is yours.', get: 'an F-16 strike' }],
    events: [
      { id: 'prep', when: { turn: 2 }, from: 'Artillery', say: 'We are firing on the south end of the runway before you go in.', do: [{ barrage: 'Runway', by: 'US' }] },
      { id: 'air', when: { done: 'fuel' }, from: 'Air force', say: 'Good. Our people are out of the shelters. One more F-16 is on its way from Bodø.', do: [{ strike: 'F16' }] },
      { id: 'drop', when: { turn: 5 }, from: 'Scouts', say: 'Transport planes over the lakes. More paratroopers are landing north of the terminal.', do: [{ units: ['VDV', 'VDV', 'BMD'], side: 'SU', at: [-9, 0], drop: true }] },
      { id: 'help', when: { turn: 6 }, from: 'Brigade', say: 'Two more platoons are coming up the road from the south.', do: [{ units: ['NLEO', 'INF'], at: 'S' }] },
      { id: 'mar', when: { taken: 'Runway' }, from: 'Marines', say: 'We see your flares on the runway. The first plane is coming in. Keep their heads down.', do: [{ units: ['MAR', 'MAR'], at: 'Runway', drop: true }] },
      { id: 'drop2', when: { turn: 8 }, hard: true, from: 'Scouts', say: 'Another drop, east of the junction.', do: [{ units: ['VDV', 'BMD'], side: 'SU', at: [-4, 11], drop: true }] },
    ] },
  26: { tasks: [{ id: 'bridge', name: 'River bridge', hexes: [[-8, 4], [-9, 5], [-8, 5]], by: 6, hold: true, pts: 50, win: 'Another F-16 strike is yours.', get: 'an F-16 strike' }],
    events: [
      { id: 'mortar', when: { turn: 3 }, from: 'Artillery', say: 'Our howitzers have the shore road. They fire where the column is thickest.', do: [{ barrage: 'front', by: 'US' }] },
      { id: 'west', when: { turn: 3 }, from: 'Scouts', say: 'A second column on the west side of the fjord. It will come out at Oteren.', do: [{ units: ['T55N', 'T55N', 'MTLB', 'MTLB'], side: 'SU', at: [-20, 3] }] },
      { id: 'air', when: { done: 'bridge' }, from: 'Air force', say: 'The bridge held them up. An F-16 is on its way.', do: [{ strike: 'F16' }] },
      { id: 'slide', when: { turn: 6 }, from: 'Engineers', say: 'We are bringing the snow down on the road north of the bridge. Stay clear.', do: [{ barrage: [-12, 11], by: 'US', guns: 2, fixed: true }] },
      { id: 'snow', when: { turn: 7 }, from: 'Brigade', say: 'Snow is coming down the valley. You will not see as far, and nor will they.', do: [{ weather: 'snow' }] },
      { id: 'clear', when: { turn: 10 }, from: 'Brigade', say: 'The snow is letting up.', do: [{ weather: 'clear' }] },
    ] },
  27: { sky: 'snow', tasks: [{ id: 'north', name: 'North road', hexes: [[-10, -7], [-10, -6], [-11, -6]], by: 5, hold: true, pts: 50, win: 'Two Cobra gunships join you.', get: 'two Cobra gunships' }],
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
  /* Tanks on the heath (31 Dec): Lüneburg Heath in the fog, British Army of the Rhine. The training ground is real, the battle and the people are invented. */
  31: { sky: 'fog', events: [
      { id: 'engine', when: { turn: 2, before: 3, home: 'Baker' }, from: 'Corporal Baker', say: 'Three tanks ahead. One engine is coughing.' },
      { id: 'shapes', when: { turn: 2 }, from: 'Corporal Baker', ask: { at: [-12, -1], sign: 'Three tanks', title: 'Shapes in the fog', text: 'Three tanks are coming straight at us. They don’t answer the radio.',
        options: [{ label: 'Fire', note: 'Our tanks are ready. We hit first.', ai: 1, say: 'CEASE FIRE! They are ours! That is Major Rennie!', do: [{ flag: 'met' }, { story: 'Rennie', dig: true, at: [-2, 1], hp: 2 }] },
          { label: 'Hold fire', note: 'Let them come closer. If they are Soviet, they shoot first.', ai: 1, say: 'Chieftains! It is Major Rennie. And something is right behind him.', do: [{ flag: 'met' }, { story: 'Rennie', dig: true, at: [-2, 1] }, { units: ['T64'], side: 'SU', at: [-18, -1] }] },
          { label: 'Fire a green flare', note: 'Our signal for “friend”. Everyone in the fog will see it.', ai: 1, say: 'Green flare back! It is Major Rennie. Now their guns know where we are.', do: [{ flag: 'met' }, { story: 'Rennie', dig: true, at: [-2, 1] }, { barrage: 'front', by: 'SU', fixed: true, guns: 1 }] }] } },
      { id: 'lift', when: { turn: 3 }, from: 'Major Rennie', say: 'The fog is lifting. That is what followed me home.', do: [{ weather: 'clear' }, { spot: [-12, 0], within: 13, turns: 1 }, { view: [-9, 0], far: 190 }] },
      { id: 'heath', when: { turn: 4 }, from: 'Sergeant Pike', ask: { at: [-4, -2], sign: 'Dry heather', title: 'Burn the heath?', text: 'My engineers can light the heather in front of the crossing. It burns for three turns.',
        options: [{ label: 'Burn it', note: 'Nobody drives through the fire. Only your Challengers see through the smoke. Wulfsberg is cut off.', ai: 1, say: 'Lit. Look at it go.', do: [{ burn: HEATH_FIRE, keep: 2 }] },
          { label: 'Leave it', note: 'Your missiles and Chieftains keep a clear view. So do they.', ai: 1, say: 'Leaving it. I liked this heath.' }] } },
      { id: 'rockets', when: { turn: 5 }, from: 'Scouts', say: 'Rockets! They land on Wulfsberg when you end the turn. Get off that hill.', do: [{ barrage: 'Wulfsberg', by: 'SU', guns: 2 }] },
      { id: 'kept', when: { turn: 6, held: 'Wulfsberg' }, do: [{ flag: 'wulf' }] },
      { id: 'orders', when: { turn: 6 }, from: 'Brigade', say: 'Tanks in Tütsberg, on your right. Leave Wulfsberg. Hold Bockheber woods behind you.', do: [{ drop: 'Wulfsberg', pts: 50, name: 'Wulfsberg held until turn 6' }, { place: { name: 'Bockheber woods', hexes: [[6, 7], [7, 7], [7, 8]], pts: 100 }, owner: 'US' }, { units: ['T80', 'T80', 'BMP2', 'BMP2'], side: 'SU', at: [-2, 16] }, { view: [-3, 12], far: 120 }] },
      { id: 'stuck', when: { turn: 7, here: 'Rennie' }, from: 'Major Rennie', ask: { at: 'Rennie', title: 'Rennie’s engines won’t start', text: 'Chieftain engines. His tanks are stuck here.',
        options: [{ label: 'Leave the tanks', note: 'Rennie walks back and returns with six fresh Chieftains on turn 10.', ai: 1, say: 'Never liked this one anyway. Blow it up. We walk.', do: [{ leave: 'Rennie', way: [[2, -2], [6, 0]], sub: 'Walking back' }] },
          { label: 'Stay and fight', note: 'They can’t move until turn 9, but the guns work.', ai: 1, say: 'The guns still work. Send them to me.', do: [{ pin: 'Rennie', until: 9 }] }] } },
      { id: 'east2', when: { turn: 8 }, hard: true, from: 'Scouts', say: 'More tanks from Tütsberg.', do: [{ units: ['T64', 'BMP'], side: 'SU', at: [-2, 16] }] },
      { id: 'back', when: { turn: 10, gone: 'Rennie' }, from: 'Major Rennie', say: 'Six new tanks, and these ones start. Where do you want us?', do: [{ units: ['CHIEF', 'CHIEF'], at: [11, 0] }] },
      { id: 'dutch', when: { turn: 10 }, from: 'Brigade', say: 'The Dutch are here. Two Leopard platoons, a day early. Hold on.', do: [{ units: ['DLEO', 'DLEO'], at: [11, 4] }] },
      { id: 'dead', when: { lostUnit: 'Rennie' }, from: 'Brigade', say: 'Major Rennie does not answer any more.' },
      { id: 'bdead', when: { lostUnit: 'Baker' }, from: 'Brigade', say: 'We lost Corporal Baker.' },
    ] },
};
