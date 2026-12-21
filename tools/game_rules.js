/* ============================================================
   GAME RULES (Stage 1): unit classes, sight + dead ground, combat odds, commands, enemy AI, objectives, points.
   Pure logic, no drawing: the page and the node test (tools/sim.mjs) both use it.
   Ideas ported from CWG3 (sight by real height, honest odds, utility-scoring AI with honest fog), rewritten for 1985.
   Hex = 125 m. 1 world unit = 12.5 m. Heights come from the real Hof terrain (already 1.4x stretched).
   ============================================================ */
function makeRules(HX, TERR, opts = {}) {
  const K = HX.hexKey;
  const T = (r, c) => TERR.get(K(r, c));
  let rnd = opts.random || Math.random;

  /* ---- unit types. at = power vs armour, sa = power vs soft targets, arm = armour (0 soft .. 3 heavy) ---- */
  const CLASSES = {
    tank:  { name: 'Tank', good: 'Kills tanks and vehicles at range', weak: 'Anti-tank missiles from cover' },
    scout: { name: 'Scout', good: 'Sees far, moves fast', weak: 'Tanks' },
    at:    { name: 'Anti-tank', good: 'Kills tanks from far away', weak: 'Artillery and close fights; cannot fire after moving' },
    inf:   { name: 'Infantry', good: 'Holds woods and villages', weak: 'Artillery, open ground' },
    arty:  { name: 'Artillery', good: 'Hits anything your side can see', weak: 'Anything that reaches it' },
    hq:    { name: 'HQ', good: 'Units within 4 hexes shoot better', weak: 'Being caught alone' },
  };
  const TYPES = {
    // US
    M1:    { side: 'US', cls: 'tank',  label: 'M1 Abrams',        short: 'M1',   body: 'tank',    fast: true,  arm: 3, at: 5, sa: 3, range: 14, acc: 0.88, fall: 0.35, sight: 12, ammo: 6, value: 15 },
    M60:   { side: 'US', cls: 'tank',  label: 'M60A3 tank',       short: 'M60',  body: 'tank',    fast: false, arm: 2, at: 4, sa: 3, range: 13, acc: 0.82, fall: 0.40, sight: 12, ammo: 6, value: 12 },
    M3:    { side: 'US', cls: 'scout', label: 'M3 Bradley (scout)', short: 'M3', body: 'bradley', fast: true,  arm: 1, at: 3, sa: 3, range: 9,  acc: 0.75, fall: 0.45, sight: 16, ammo: 6, value: 10 },
    ITV:   { side: 'US', cls: 'at',    label: 'M901 ITV (TOW)',   short: 'ITV',  body: 'itv',     fast: false, arm: 1, at: 5, sa: 1, range: 18, min: 2, acc: 0.78, fall: 0.0, sight: 12, ammo: 4, value: 10, still: true },
    INF:   { side: 'US', cls: 'inf',   label: 'Rifle squad + M113', short: 'INF', body: 'm113',   fast: false, arm: 0, at: 3, sa: 3, range: 4,  acc: 0.70, fall: 0.40, sight: 10, ammo: 6, value: 10, inf: true },
    M106:  { side: 'US', cls: 'arty',  label: 'M106 mortar carrier', short: 'MOR', body: 'm113',  fast: false, arm: 1, at: 2, sa: 3, range: 30, min: 3, acc: 0.42, fall: 0.0, sight: 8,  ammo: 4, value: 10, indirect: true },
    M577:  { side: 'US', cls: 'hq',    label: 'M577 command post', short: 'HQ',  body: 'm577',    fast: false, arm: 1, at: 0, sa: 1, range: 3,  acc: 0.40, fall: 0.5, sight: 12, ammo: 4, value: 15, hq: true },
    // Soviet
    T72:   { side: 'SU', cls: 'tank',  label: 'T-72 tank',        short: 'T-72', body: 'tank',    fast: true,  arm: 2, at: 5, sa: 3, range: 12, acc: 0.74, fall: 0.45, sight: 10, ammo: 6, value: 12 },
    T64:   { side: 'SU', cls: 'tank',  label: 'T-64 tank',        short: 'T-64', body: 'tank',    fast: true,  arm: 2, at: 5, sa: 3, range: 12, acc: 0.74, fall: 0.45, sight: 10, ammo: 6, value: 12 },
    BRDM:  { side: 'SU', cls: 'scout', label: 'BRDM-2 (scout)',   short: 'BRDM', body: 'brdm',    fast: true,  arm: 0, at: 1, sa: 2, range: 6,  acc: 0.65, fall: 0.5, sight: 14, ammo: 6, value: 8, swim: true },
    ATGM:  { side: 'SU', cls: 'at',    label: '9P148 missile carrier', short: 'ATGM', body: 'brdmat', fast: true, arm: 0, at: 5, sa: 1, range: 16, min: 2, acc: 0.66, fall: 0.0, sight: 10, ammo: 4, value: 10, still: true, swim: true },
    BMP:   { side: 'SU', cls: 'inf',   label: 'Motor rifle squad + BMP-1', short: 'BMP', body: 'bmp', fast: true, arm: 1, at: 3, sa: 3, range: 6, acc: 0.62, fall: 0.5, sight: 10, ammo: 6, value: 10, inf: true, swim: true },
    S2S1:  { side: 'SU', cls: 'arty',  label: '2S1 self-propelled gun', short: '2S1', body: 'gun', fast: false, arm: 1, at: 2, sa: 3, range: 40, min: 4, acc: 0.40, fall: 0.0, sight: 8, ammo: 4, value: 10, indirect: true },
    BMPK:  { side: 'SU', cls: 'hq',    label: 'BMP-1K command',   short: 'HQ',   body: 'bmp',     fast: true,  arm: 1, at: 1, sa: 2, range: 4,  acc: 0.45, fall: 0.5, sight: 10, ammo: 4, value: 15, hq: true, swim: true },
  };
  const HP = 3, MOVE = 2;

  /* ---- terrain helpers ---- */
  const covered = (t) => t && (t.kind === 'woods' || t.kind === 'village');
  const canopy = (t) => !t ? 0 : t.kind === 'woods' ? 1.6 : t.kind === 'village' ? 1.1 : 0;
  const EYE = 0.35, TGT = 0.25;
  const losCache = new Map();
  function los(a, b) {                       // a, b: {r, c}. True height line from eye to target; woods and villages in between block.
    const k = a.r + ',' + a.c + '>' + b.r + ',' + b.c;
    if (losCache.has(k)) return losCache.get(k);
    const ta = T(a.r, a.c), tb = T(b.r, b.c), path = HX.line(a, b), n = path.length - 1;
    let ok = true;
    const ya = ta.y + EYE, yb = tb.y + TGT;
    for (let i = 1; i < n; i++) {
      const t = T(path[i].r, path[i].c); if (!t) continue;
      const f = i / n, lineY = ya + (yb - ya) * f;
      if (t.y + canopy(t) > lineY) { ok = false; break; }
    }
    losCache.set(k, ok); losCache.set(b.r + ',' + b.c + '>' + a.r + ',' + a.c, ok);
    return ok;
  }
  const dist = (a, b) => HX.hexDistance(a, b);

  /* ---- the game state ---- */
  const G = { turn: 1, maxTurn: 12, side: 'US', units: [], log: [], mem: { US: new Map(), SU: new Map() }, over: null, nextId: 0, objectives: [] };
  function addUnit(type, side, r, c, extra = {}) {
    const ty = TYPES[type];
    const u = Object.assign({ id: G.nextId++, type, ty, side, r, c, hp: HP, ammo: ty.ammo, supp: 0, dug: false, moved: false, fired: false, done: false, firedTurn: 0, alive: true, mp: MOVE }, extra);
    G.units.push(u); return u;
  }
  const alive = (side) => G.units.filter((u) => u.alive && (!side || u.side === side) && !u.offboard);
  const unitAt = (r, c) => G.units.find((u) => u.alive && !u.offboard && u.r === r && u.c === c);
  const enemyOf = (s) => (s === 'US' ? 'SU' : 'US');

  /* ---- spotting: can this unit see that one? ---- */
  function spotRange(viewer, tgt) {
    const t = T(tgt.r, tgt.c);
    let s = viewer.ty.sight;
    if (covered(t)) s *= 0.45;
    if (tgt.dug) s *= 0.6;
    if (tgt.firedTurn === G.turn) s = Math.max(s, viewer.ty.sight * 0.8);   // muzzle flash gives you away
    if (t.kind === 'river') s = viewer.ty.sight;
    return Math.max(1, s);
  }
  function sees(viewer, tgt) {
    const d = dist(viewer, tgt);
    if (d <= 1) return true;
    if (d > spotRange(viewer, tgt)) return false;
    return los(viewer, tgt);
  }
  function spotted(side) {                    // enemy units this side can see now
    const mine = alive(side), out = new Set();
    for (const e of alive(enemyOf(side))) if (mine.some((m) => sees(m, e))) out.add(e);
    return out;
  }
  function remember(side) {                   // keep a short memory (3 turns) of where enemies were last seen
    const mem = G.mem[side];
    for (const e of spotted(side)) mem.set(e.id, { r: e.r, c: e.c, turn: G.turn, u: e });
    for (const [id, m] of mem) if (!m.u.alive || G.turn - m.turn > 3) mem.delete(id);
  }

  /* ---- movement ---- */
  function stepCost(u, from, to) {
    if (!to) return Infinity;
    if (to.kind === 'river') return u.ty.swim ? MOVE : Infinity;   // amphibious vehicles swim: takes the whole move
    if (from.kind === 'river') return MOVE;                        // climbing out also takes the whole move
    if (to.woods || to.kind === 'woods' || to.kind === 'village') return u.ty.inf ? 0.5 : 1;
    const road = to.kind === 'road' || to.kind === 'bridge', fromRoad = from.kind === 'road' || from.kind === 'bridge';
    const rate = u.ty.fast ? (road && fromRoad ? 5 : 3) : (road && fromRoad ? 4 : 2);
    return 1 / rate;
  }
  function reach(u) {
    const budget = u.supp >= 1 ? MOVE / 2 : MOVE;
    const best = new Map(), prev = new Map(), start = K(u.r, u.c);
    best.set(start, 0);
    const open = [[0, u.r, u.c]];
    while (open.length) {
      let bi = 0; for (let i = 1; i < open.length; i++) if (open[i][0] < open[bi][0]) bi = i;
      const [d, r, c] = open.splice(bi, 1)[0];
      if (d > best.get(K(r, c)) + 1e-9) continue;
      const from = T(r, c);
      for (const n of HX.neighbors(r, c)) {
        const to = T(n.r, n.c); if (!to) continue;
        const occ = unitAt(n.r, n.c); if (occ && occ.side !== u.side) continue;
        // no moving through enemy contact: entering a hex next to an enemy stops you (zone of control)
        const nd = d + stepCost(u, from, to);
        if (nd > budget + 1e-6) continue;
        const k = K(n.r, n.c);
        if (!best.has(k) || nd < best.get(k) - 1e-9) {
          best.set(k, nd); prev.set(k, [r, c]);
          const stop = alive(enemyOf(u.side)).some((e) => dist(e, n) <= 1 && G.mem[u.side].has(e.id));
          if (!stop && to.kind !== 'river') open.push([nd, n.r, n.c]);
        }
      }
    }
    best.delete(start);
    for (const k of [...best.keys()]) { const [r, c] = k.split(',').map(Number); if (unitAt(r, c)) best.delete(k); }   // can pass friends, not stop on them
    return { best, prev };
  }
  function pathTo(rc, r, c) {
    const out = [{ r, c }]; let k = K(r, c);
    while (rc.prev.has(k)) { const p = rc.prev.get(k); out.unshift({ r: p[0], c: p[1] }); k = K(p[0], p[1]); }
    return out;
  }

  /* ---- combat: the odds you see are the odds that are rolled ---- */
  function hqBoost(u) { return alive(u.side).some((h) => h.ty.hq && h !== u && dist(h, u) <= 4) ? 1.1 : 1; }
  function canAttack(u) {
    if (!u.alive || u.done || u.fired || u.ammo <= 0) return false;
    if (u.ty.still && u.moved) return false;
    if (T(u.r, u.c).kind === 'river') return false;
    return u.ty.at > 0 || u.ty.sa > 0;
  }
  function odds(att, tgt, fromHex) {           // -> { p, dmg, why[] } or null when the shot is impossible
    const a = fromHex || att, d = dist(a, tgt);
    if (d > att.ty.range || d < (att.ty.min || 1)) return null;
    const side = spotted(att.side);
    if (!side.has(tgt)) return null;
    if (!att.ty.indirect && !(d <= 1 || los(a, tgt))) return null;
    const why = [];
    let p = att.ty.acc * (1 - att.ty.fall * d / att.ty.range);
    why.push(`base ${Math.round(p * 100)}% at ${d} hexes`);
    const t = T(tgt.r, tgt.c);
    if (t.kind === 'woods') { const m = tgt.ty.inf ? 0.55 : 0.7; p *= m; why.push('target in woods'); }
    if (t.kind === 'village') { const m = tgt.ty.inf ? 0.5 : 0.65; p *= m; why.push('target in village'); }
    if (t.kind === 'river') { p *= 1.2; why.push('target swimming'); }
    if (tgt.dug) { p *= 0.7; why.push('target dug in'); }
    const moved = fromHex ? true : att.moved;
    if (moved) { p *= 0.75; why.push('fired after moving'); }
    if (att.supp >= 1) { p *= 0.7; why.push('shooter suppressed'); }
    const hb = hqBoost(att); if (hb > 1) { p *= hb; why.push('HQ nearby'); }
    p = Math.max(0.03, Math.min(0.95, p));
    const power = tgt.ty.arm >= 1 ? att.ty.at : att.ty.sa;
    const net = power - tgt.ty.arm;
    const dmg = net >= 3 ? 3 : net === 2 ? 2 : net === 1 ? 1 : 0;
    return { p, dmg, why, d };
  }
  function attack(att, tgt) {                  // rolls the dice -> result
    const o = odds(att, tgt); if (!o) return null;
    att.fired = true; att.done = true; att.ammo--; att.firedTurn = G.turn; att.dug = false;
    const hit = rnd() < o.p;
    let dmg = 0;
    if (hit) { dmg = o.dmg; if (dmg > 0 && rnd() < 0.2) dmg = Math.min(3, dmg + 1); tgt.supp += 1; }
    else tgt.supp += 0.5;
    tgt.hp -= dmg;
    const killed = tgt.hp <= 0;
    if (killed) { tgt.alive = false; tgt.hp = 0; }
    const res = { att, tgt, hit, dmg, killed, p: o.p };
    G.log.push({ turn: G.turn, kind: 'fire', a: att.id, t: tgt.id, hit, dmg, killed });
    checkOver();
    return res;
  }
  function moveUnit(u, r, c) {
    u.r = r; u.c = c; u.moved = true; u.dug = false;
    if (!canAttack(u)) u.done = true;
  }
  function canDig(u) { return u.alive && !u.done && !u.moved && !u.fired && !u.dug && T(u.r, u.c).kind !== 'river'; }
  function digIn(u) { if (!canDig(u)) return false; u.dug = true; u.done = true; return true; }
  function nearEnemy(u, n) { return alive(enemyOf(u.side)).some((e) => dist(e, u) <= n && G.mem[u.side].has(e.id)); }
  function canRest(u) { return u.alive && !u.done && !u.moved && !u.fired && !nearEnemy(u, 2) && T(u.r, u.c).kind !== 'river' && (u.supp > 0 || u.ammo < u.ty.ammo); }
  function rest(u) { if (!canRest(u)) return false; u.supp = 0; u.ammo = Math.min(u.ty.ammo, u.ammo + 3); u.done = true; return true; }

  /* ---- objectives and points ---- */
  function setObjectives(list) { G.objectives = list.map((o) => Object.assign({ owner: 'US' }, o)); }
  function updateObjectives() {
    for (const o of G.objectives) {
      const here = o.hexes.map((h) => unitAt(h.r, h.c)).filter(Boolean);
      const us = here.some((u) => u.side === 'US'), su = here.some((u) => u.side === 'SU');
      if (us && !su) o.owner = 'US'; else if (su && !us) o.owner = 'SU';
    }
  }
  function score() {
    const held = G.objectives.filter((o) => o.owner === 'US');
    const objPts = held.reduce((s, o) => s + o.pts, 0);
    const kills = G.units.filter((u) => u.side === 'SU' && !u.alive && !u.offboard);
    const killPts = kills.reduce((s, u) => s + u.ty.value, 0);
    const lost = G.units.filter((u) => u.side === 'US' && !u.alive);
    const lostPts = lost.length * 10;
    const alivePts = alive('US').length * 5;
    const total = objPts + killPts + alivePts - lostPts;
    let grade = held.length === G.objectives.length ? 3 : held.length >= 2 ? 2 : held.length === 1 ? 1 : 0;
    if (alive('US').length === 0) grade = 0;
    if (grade > 0 && lost.length > G.units.filter((u) => u.side === 'US').length / 2) grade--;
    const names = ['Defeat', 'Marginal victory', 'Tactical victory', 'Decisive victory'];
    return { total, objPts, killPts, alivePts, lostPts, held: held.length, kills: kills.length, lost: lost.length, grade, gradeName: names[grade] };
  }
  function checkOver() {
    if (G.over) return;
    if (alive('US').length === 0) G.over = 'US wiped out';
    else if (alive('SU').length === 0 && !G.units.some((u) => u.side === 'SU' && u.offboard)) G.over = 'Soviet force destroyed';
  }

  /* ---- turns ---- */
  function startSide(side) {
    G.side = side;
    for (const u of alive(side)) {
      u.moved = false; u.fired = false; u.done = false;
      u.supp = Math.max(0, u.supp - 1); if (u.supp < 0.5) u.supp = 0;
    }
    remember(side);
  }
  function endSide() {                      // returns what happened at the change of side
    remember(G.side); remember(enemyOf(G.side));
    updateObjectives();
    const ev = [];
    if (G.side === 'SU') {
      G.turn++;
      if (G.turn > G.maxTurn) G.over = G.over || 'Time';
      for (const u of G.units) if (u.offboard && u.arrive <= G.turn) {     // reinforcements enter at their edge hex (or the nearest free one)
        const spot = freeNear(u.r, u.c); if (spot) { u.r = spot.r; u.c = spot.c; u.offboard = false; ev.push({ kind: 'arrive', u }); }
      }
      startSide('US');
    } else startSide('SU');
    checkOver();
    return ev;
  }
  function freeNear(r, c) {
    for (let n = 0; n < 6; n++) for (const h of HX.hexesWithin(r, c, n)) { const t = T(h.r, h.c); if (t && t.kind !== 'river' && !unitAt(h.r, h.c)) return h; }
    return null;
  }

  /* ---- the computer opponent (also plays your side in the automated test) ----
     Honest fog: it only uses enemies its side can see now, plus a 3-turn memory. Scores every option, picks the best. */
  const AIW = { kill: 1.6, progress: 6, cover: 5, exposure: 1.0, hold: 14, dig: 4 };
  function known(side) { return [...G.mem[side].values()].filter((m) => m.u.alive).map((m) => ({ r: m.r, c: m.c, u: m.u, seen: spotted(side).has(m.u) })); }
  function expDamage(att, tgt, fromHex) {
    const o = odds(att, tgt, fromHex); if (!o) return 0;
    const ev = o.p * o.dmg;
    return ev + (o.dmg >= tgt.hp ? o.p * tgt.ty.value * 0.15 * AIW.kill : 0) + o.p * 0.3;   // + small value for suppression
  }
  function threatAt(u, h, kn) {               // how much the known enemies could hurt u standing at h
    let s = 0; const t = T(h.r, h.c);
    for (const k of kn) {
      const e = k.u; if (!e.alive || (e.ty.at === 0 && e.ty.sa <= 1)) continue;
      const d = dist(k, h); if (d > e.ty.range) continue;
      if (!e.ty.indirect && d > 1 && !los(k, h)) continue;
      let p = e.ty.acc * (1 - e.ty.fall * d / e.ty.range);
      if (t.kind === 'woods') p *= u.ty.inf ? 0.55 : 0.7; if (t.kind === 'village') p *= u.ty.inf ? 0.5 : 0.65;
      if (d > e.ty.sight * (covered(t) ? 0.45 : 1)) p *= 0.3;                 // hard to spot there
      const power = u.ty.arm >= 1 ? e.ty.at : e.ty.sa, net = power - u.ty.arm;
      s += p * Math.max(0.3, net >= 3 ? 3 : net);
    }
    return s;
  }
  function goalFor(u) {                       // the objective this unit works toward
    const objs = G.objectives;
    if (u.side === 'SU') {
      const notMine = objs.filter((o) => o.owner !== 'SU');
      const list = notMine.length ? notMine : objs;
      return list.reduce((b, o) => (dist(u, o.hexes[0]) < dist(u, b.hexes[0]) ? o : b), list[0]);
    }
    // defender: the objective nearest to it, weighted by points
    return objs.reduce((b, o) => (dist(u, o.hexes[0]) - o.pts / 30 < dist(u, b.hexes[0]) - b.pts / 30 ? o : b), objs[0]);
  }
  function posValue(u, h, kn, goal) {
    const t = T(h.r, h.c); let v = 0;
    const dg = Math.min(...goal.hexes.map((g) => dist(g, h)));
    if (u.side === 'SU') v -= dg * AIW.progress * (u.ty.cls === 'arty' ? 0.15 : u.ty.cls === 'at' ? 0.6 : 1);
    else v -= Math.max(0, dg - (u.ty.cls === 'scout' ? 6 : u.ty.cls === 'arty' ? 8 : u.ty.inf ? 0 : 3)) * AIW.progress * 0.8;
    if (goal.hexes.some((g) => g.r === h.r && g.c === h.c)) v += AIW.hold * (u.ty.inf ? 1.5 : 1);
    if (covered(t)) v += AIW.cover * (u.ty.inf ? 1.6 : 0.8);
    if (t.kind === 'river') v -= 8;
    if (u.side === 'US' && h.r < 0) v -= 25;                          // defenders stay on their own bank
    v -= threatAt(u, h, kn) * AIW.exposure * (u.ty.value / 10) * (u.side === 'SU' ? 0.6 : 2.2);
    if (u.ty.cls === 'arty' || u.ty.hq) v -= kn.filter((k) => dist(k, h) <= 4).length * 6;
    // a firing position: can it see the ground the enemy will come over?
    if (u.side === 'US' && u.ty.cls !== 'arty') for (const k of kn) if (dist(k, h) <= u.ty.range && los(h, k)) v += 1.5;
    return v;
  }
  function bestShot(u, fromHex) {
    let best = null;
    for (const e of spotted(u.side)) { const v = expDamage(u, e, fromHex); if (v > 0 && (!best || v > best.v)) best = { t: e, v }; }
    return best;
  }
  function planUnit(u) {                       // -> list of actions [{kind:'move', path}, {kind:'fire', t}] or [{kind:'dig'}]...
    const kn = known(u.side), goal = goalFor(u);
    const here = { r: u.r, c: u.c };
    const stay = posValue(u, here, kn, goal);
    const opts = [];
    if (canAttack(u)) { const s = bestShot(u); if (s) opts.push({ v: stay + s.v * 10, acts: [{ kind: 'fire', t: s.t }] }); }
    if (u.ty.indirect) { const s = bestShot(u); if (s) return [{ kind: 'fire', t: s.t }]; }
    const rc = reach(u);
    for (const [k] of rc.best) {
      const [r, c] = k.split(',').map(Number), h = { r, c };
      let v = posValue(u, h, kn, goal), acts = [{ kind: 'move', r, c, path: pathTo(rc, r, c) }];
      if (!u.ty.still && T(r, c).kind !== 'river') {
        let shot = null;
        for (const e of spotted(u.side)) { const ev = expDamage(u, e, h); if (ev > 0 && (!shot || ev > shot.v)) shot = { t: e, v: ev }; }
        if (shot) { v += shot.v * 10; acts = acts.concat([{ kind: 'fire', t: shot.t }]); }
      }
      opts.push({ v, acts });
    }
    const quiet = !nearEnemy(u, 2);
    if (canRest(u) && (u.supp >= 1 || u.ammo <= 2)) opts.push({ v: stay + 8 + u.supp * 4, acts: [{ kind: 'rest' }] });
    if (canDig(u)) opts.push({ v: stay + (u.side === 'US' ? AIW.dig : AIW.dig * 0.3) * (quiet ? 1 : 0.6), acts: [{ kind: 'dig' }] });
    opts.push({ v: stay, acts: [] });
    opts.sort((a, b) => b.v - a.v);
    return opts[0].acts;
  }
  const AI_ORDER = { scout: 0, tank: 1, inf: 2, at: 3, hq: 4, arty: 5 };
  function aiUnits(side) { return alive(side).sort((a, b) => AI_ORDER[a.ty.cls] - AI_ORDER[b.ty.cls]); }

  /* run one AI side-turn headless (for the node test); the page runs the same plan step by step with animation */
  function aiTurnHeadless(side) {
    for (const u of aiUnits(side)) {
      if (!u.alive || G.over) continue;
      remember(side);
      for (const a of planUnit(u)) {
        if (a.kind === 'move') moveUnit(u, a.r, a.c);
        else if (a.kind === 'fire') { if (a.t.alive) attack(u, a.t); }
        else if (a.kind === 'dig') digIn(u);
        else if (a.kind === 'rest') rest(u);
        remember(side);
      }
    }
  }

  return { G, CLASSES, TYPES, HP, MOVE, T, K, los, dist, sees, spotted, remember, reach, pathTo, odds, attack, moveUnit, canAttack, canDig, digIn, canRest, rest,
    addUnit, alive, unitAt, setObjectives, updateObjectives, score, startSide, endSide, planUnit, aiUnits, aiTurnHeadless, enemyOf, covered, setRandom: (f) => { rnd = f; } };
}

/* ---- Mission 1 "Hold the Saale crossing": forces and objectives (data, not code paths) ---- */
const MISSION_1 = {
  title: 'Hold the Saale crossing',
  brief: 'Soviet recon has been seen north of the river. Hold the bridge, the village and the hill road (outlined and labelled on the map) for 12 turns. Points for every place you hold at the end, every enemy knocked out and every unit you keep.',
  us: [
    ['M577', 'Black 6'], ['M1', 'Red 1'], ['M60', 'Red 2'], ['M60', 'Red 3'], ['M60', 'Red 4'],
    ['M3', 'White 1'], ['M3', 'White 2'], ['M3', 'White 3'], ['ITV', 'Blue 1'], ['ITV', 'Blue 2'], ['INF', 'Rifles 1'], ['M106', 'Mortar 1'],
  ],
  // wave 1 on the board at turn 1, wave 2 arrives on turn 5 (all enter at the far edge)
  su: [
    ['BRDM', 1], ['BRDM', 1], ['T72', 1], ['T72', 1], ['T72', 1], ['T72', 1], ['BMP', 1], ['BMP', 1], ['BMP', 1], ['BMPK', 1], ['S2S1', 1],
    ['T64', 5], ['T64', 5], ['T64', 5], ['BMP', 5], ['BMP', 5], ['ATGM', 5], ['ATGM', 5],
  ],
};
function setupMission(R, M, HX) {
  const { G, T } = R;
  const hexes = [];
  for (const t of R_TERR_VALUES(R)) hexes.push(t);
  const bridge = hexes.find((t) => t.kind === 'bridge');
  const village = hexes.filter((t) => t.kind === 'village' && t.r > 0);
  const hill = hexes.filter((t) => t.r >= 6 && t.r <= 11 && Math.abs(t.c - bridge.c) <= 6 && t.kind !== 'river').sort((a, b) => b.y - a.y)[0];
  const ring = (t) => [t, ...HX.neighbors(t.r, t.c).map((n) => T(n.r, n.c)).filter((x) => x && x.kind !== 'river')];
  R.setObjectives([
    { name: 'Bridge', hexes: [bridge].map((t) => ({ r: t.r, c: t.c })), pts: 150 },
    { name: 'Village', hexes: village.map((t) => ({ r: t.r, c: t.c })), pts: 100 },
    { name: 'Hill road', hexes: ring(hill).map((t) => ({ r: t.r, c: t.c })), pts: 75 },
  ]);
  // US start: spread on your bank by class (tanks and missiles on high ground facing the river, scouts forward, guns back)
  const used = new Set();
  const pick = (score) => {
    const c = hexes.filter((t) => t.r >= 2 && t.r <= 16 && t.kind !== 'river' && !used.has(t.r + ',' + t.c));
    c.sort((a, b) => score(b) - score(a)); const t = c[0]; used.add(t.r + ',' + t.c); return t;
  };
  const near = (t, r0, c0) => -Math.hypot(t.r - r0, t.c - c0);
  for (const [type, call] of M.us) {
    const cls = R.TYPES[type].cls;
    const t = cls === 'tank' ? pick((t) => t.y * 0.8 + near(t, 6, bridge.c) * 0.9 + (t.kind === 'woods' ? 1.5 : 0) + Math.random() * 0.3)
      : cls === 'scout' ? pick((t) => near(t, 3, bridge.c) + (t.kind === 'woods' || t.kind === 'village' ? 1 : 0) + Math.random() * 0.3)
      : cls === 'at' ? pick((t) => t.y * 0.9 + near(t, 8, bridge.c) * 0.7 + (t.kind === 'woods' ? 2 : 0) + Math.random() * 0.3)
      : cls === 'inf' ? pick((t) => (t.kind === 'village' ? 10 : 0) + near(t, 2, bridge.c))
      : cls === 'arty' ? pick((t) => near(t, 14, bridge.c) + (t.kind === 'woods' ? 1 : 0))
      : pick((t) => near(t, 10, bridge.c) + (t.kind === 'woods' ? 2 : 0));
    R.addUnit(type, 'US', t.r, t.c, { call });
  }
  // Soviet entry: along the far edge around the road
  const edge = hexes.filter((t) => t.r <= -18 && t.kind !== 'river').sort((a, b) => Math.abs(a.c - 2) - Math.abs(b.c - 2));
  let i = 0;
  for (const [type, wave] of M.su) {
    const t = edge[i++ % edge.length];
    R.addUnit(type, 'SU', t.r, t.c, wave > 1 ? { offboard: true, arrive: wave, call: R.TYPES[type].short } : { call: R.TYPES[type].short });
  }
  R.startSide('US');
}
function R_TERR_VALUES(R) { const out = []; for (let r = -25; r <= 25; r++) for (let c = -20; c <= 20; c++) { const t = R.T(r, c); if (t) out.push(t); } return out; }
if (typeof module !== 'undefined') module.exports = { makeRules, MISSION_1, setupMission };
