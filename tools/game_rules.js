/* ============================================================
   GAME RULES: unit classes, sight + dead ground, smoke, combat odds, ambush bonus, commands, enemy AI,
   missions (Hold / Capture / Destroy), difficulty, objectives, points.
   Pure logic, no drawing: the page and the node test (tools/sim.mjs) both use it.
   Ideas ported from CWG3 (sight by real height, honest odds, utility-scoring AI with honest fog), rewritten for 1985.
   Hex = 125 m. 1 world unit = 12.5 m. Heights come from the real Hof terrain (already 1.4x stretched).
   North (negative rows) is the Soviet side of the river; south (positive rows) is yours.
   ============================================================ */
function makeRules(HX, TERR, opts = {}) {
  const K = HX.hexKey;
  const T = (r, c) => TERR.get(K(r, c));
  let rnd = opts.random || Math.random;

  /* ---- unit types. at = power vs armor, sa = power vs soft targets, arm = armor (0 soft .. 3 heavy) ---- */
  const CLASSES = {
    tank:  { name: 'Tank', good: 'Kills tanks and vehicles at range', weak: 'Anti-tank missiles from cover' },
    scout: { name: 'Scout', good: 'Sees far, moves fast', weak: 'Tanks' },
    at:    { name: 'Anti-tank', good: 'Kills tanks from far away', weak: 'Cannot fire after moving' },
    inf:   { name: 'Infantry', good: 'The only unit that can capture ground', weak: 'Artillery, open ground' },
    arty:  { name: 'Artillery', good: 'Hits anything your side can see; can fire smoke', weak: 'Anything that reaches it' },
    hq:    { name: 'HQ', good: 'Units within 4 hexes shoot better and steady faster', weak: 'Being caught alone' },
    supply: { name: 'Supply', good: 'Refills ammo for units within 2 hexes', weak: 'Anything that shoots: it is unarmed' },
  };
  const TYPES = {
    // US
    M1:    { side: 'US', cls: 'tank',  label: 'M1 Abrams platoon',        n: 4, short: 'M1',   body: 'm1',      fast: true,  arm: 3, at: 5, sa: 3, range: 14, acc: 0.88, fall: 0.35, sight: 12, ammo: 6, value: 15 },
    M60:   { side: 'US', cls: 'tank',  label: 'M60A3 tank platoon',       n: 4, short: 'M60',  body: 'm60',     fast: false, arm: 2, at: 4, sa: 3, range: 13, acc: 0.82, fall: 0.40, sight: 12, ammo: 6, value: 12 },
    M3:    { side: 'US', cls: 'scout', label: 'M3 Bradley scouts', n: 4, short: 'M3', body: 'bradley', fast: true,  arm: 1, at: 3, sa: 3, range: 9,  acc: 0.75, fall: 0.45, sight: 16, ammo: 6, value: 10 },
    ITV:   { side: 'US', cls: 'at',    label: 'M901 ITV section (TOW)',   n: 2, short: 'ITV',  body: 'itv',     fast: false, arm: 1, at: 5, sa: 1, range: 18, min: 2, acc: 0.78, fall: 0.0, sight: 12, ammo: 4, value: 10, still: true, missile: true },
    INF:   { side: 'US', cls: 'inf',   label: 'Rifle platoon, M113s', n: 4, short: 'INF', body: 'm113',   fast: false, arm: 0, at: 3, sa: 3, range: 4,  acc: 0.70, fall: 0.40, sight: 10, ammo: 6, value: 10, inf: true },
    M106:  { side: 'US', cls: 'arty',  label: 'M106 mortar section', n: 2, short: 'MOR', body: 'm106',  fast: false, arm: 1, at: 2, sa: 3, range: 30, min: 3, acc: 0.42, fall: 0.0, sight: 8,  ammo: 4, value: 10, indirect: true, smoke: 2 },
    M35:   { side: 'US', cls: 'supply', label: 'M35 supply trucks', n: 2, short: 'SUP', body: 'm35', fast: true, arm: 0, at: 0, sa: 0, range: 0, acc: 0, fall: 0, sight: 8, ammo: 0, loads: 12, value: 8, truck: true },
    M577:  { side: 'US', cls: 'hq',    label: 'M577 command post', n: 1, short: 'HQ',  body: 'm577',    fast: false, arm: 1, at: 0, sa: 1, range: 3,  acc: 0.40, fall: 0.5, sight: 12, ammo: 4, value: 15, hq: true },
    // Soviet
    T72:   { side: 'SU', cls: 'tank',  label: 'T-72 tank platoon',        n: 3, short: 'T-72', body: 't72',     fast: true,  arm: 2, at: 5, sa: 3, range: 12, acc: 0.74, fall: 0.45, sight: 10, ammo: 6, value: 12 },
    T64:   { side: 'SU', cls: 'tank',  label: 'T-64 tank platoon',        n: 3, short: 'T-64', body: 't64',     fast: true,  arm: 2, at: 5, sa: 3, range: 12, acc: 0.74, fall: 0.45, sight: 10, ammo: 6, value: 12 },
    BRDM:  { side: 'SU', cls: 'scout', label: 'BRDM-2 scouts',   n: 3, short: 'BRDM', body: 'brdm',    fast: true,  arm: 0, at: 1, sa: 2, range: 6,  acc: 0.65, fall: 0.5, sight: 14, ammo: 6, value: 8, swim: true },
    ATGM:  { side: 'SU', cls: 'at',    label: '9P148 missile platoon', n: 3, short: 'ATGM', body: 'brdmat', fast: true, arm: 0, at: 5, sa: 1, range: 16, min: 2, acc: 0.66, fall: 0.0, sight: 10, ammo: 4, value: 10, still: true, swim: true, missile: true },
    BMP:   { side: 'SU', cls: 'inf',   label: 'Motor rifle platoon, BMP-1s', n: 3, short: 'BMP', body: 'bmp', fast: true, arm: 1, at: 3, sa: 3, range: 6, acc: 0.62, fall: 0.5, sight: 10, ammo: 6, value: 10, inf: true, swim: true },
    S2S1:  { side: 'SU', cls: 'arty',  label: '2S1 howitzer platoon', n: 3, short: '2S1', body: 'gun', fast: false, arm: 1, at: 2, sa: 3, range: 40, min: 4, acc: 0.40, fall: 0.0, sight: 8, ammo: 4, value: 10, indirect: true, smoke: 2 },
    URAL:  { side: 'SU', cls: 'supply', label: 'Ural-375 supply trucks', n: 2, short: 'SUP', body: 'ural', fast: true, arm: 0, at: 0, sa: 0, range: 0, acc: 0, fall: 0, sight: 8, ammo: 0, loads: 12, value: 8, truck: true },
    BMPK:  { side: 'SU', cls: 'hq',    label: 'BMP-1K command',   n: 1, short: 'HQ',   body: 'bmp',     fast: true,  arm: 1, at: 1, sa: 2, range: 4,  acc: 0.45, fall: 0.5, sight: 10, ammo: 4, value: 15, hq: true, swim: true },
  };
  /* PLATOONS (John, 21 Dec): each unit is 2-4 vehicles (n) in one hex. hp = vehicles still running, and every one of them fires.
     KP = chance that a hit knocks the vehicle out, by how far the round out-muscles the armor (index: at/sa minus armor). */
  const KP = [0.07, 0.24, 0.42, 0.56, 0.68, 0.78], KP_MISSILE = 1.35;
  const FRONT = Math.PI / 3, REAR = Math.PI * 2 / 3;      // within 60 degrees of the nose = front armor, beyond 120 = rear
  const REACTS = 2;                                        // how often a unit can shoot back or fire on overwatch in one enemy turn (missiles: once)
  const MOVE = 2, MOR_MAX = 10, CMD_RANGE = 4, SUP_RANGE = 2;
  const DIFF = { easy: { su: 0.82, name: 'Easy' }, normal: { su: 1, name: 'Normal' }, hard: { su: 1.12, name: 'Hard' } };

  /* ---- terrain helpers ---- */
  const covered = (t) => t && (t.kind === 'woods' || t.kind === 'village');
  const canopy = (t) => !t ? 0 : t.kind === 'woods' ? 1.6 : t.kind === 'village' ? 1.1 : 0;
  const EYE = 0.35, TGT = 0.25;
  const losCache = new Map(), lineCache = new Map();
  function hexLine(a, b) {
    const k = a.r + ',' + a.c + '>' + b.r + ',' + b.c;
    let l = lineCache.get(k); if (!l) { l = HX.line(a, b); lineCache.set(k, l); } return l;
  }
  function groundLos(a, b) {                 // true height line from eye to target; woods and villages in between block
    const k = a.r + ',' + a.c + '>' + b.r + ',' + b.c;
    if (losCache.has(k)) return losCache.get(k);
    const ta = T(a.r, a.c), tb = T(b.r, b.c), path = hexLine(a, b), n = path.length - 1;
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
  function smokeBlocks(a, b) {               // smoke hides everything in it and behind it (except point blank)
    if (!G.smoke.size || dist(a, b) <= 1) return false;
    for (const h of hexLine(a, b)) if (G.smoke.has(K(h.r, h.c))) return true;
    return false;
  }
  const los = (a, b) => groundLos(a, b) && !smokeBlocks(a, b);
  const dist = (a, b) => HX.hexDistance(a, b);

  /* ---- the game state ---- */
  const G = { turn: 1, maxTurn: 12, side: 'US', units: [], log: [], mem: { US: new Map(), SU: new Map() }, over: null, nextId: 0,
    objectives: [], smoke: new Map(), diff: 'normal', mission: null, role: { US: 'defend', SU: 'attack' }, exit: null, escaped: 0 };
  function addUnit(type, side, r, c, extra = {}) {
    const ty = TYPES[type];
    const u = Object.assign({ id: G.nextId++, type, ty, side, r, c, hp: ty.n, face: side === 'SU' ? Math.PI / 2 : -Math.PI / 2, react: 0, rested: false, ammo: ty.ammo, loads: ty.loads || 0, smokeLeft: ty.smoke || 0, supp: 0, mor: MOR_MAX, dug: false, moved: false, fired: false, done: false, firedTurn: 0, alive: true }, extra);
    G.units.push(u); return u;
  }
  const alive = (side) => G.units.filter((u) => u.alive && (!side || u.side === side) && !u.offboard);
  const unitAt = (r, c) => G.units.find((u) => u.alive && !u.offboard && u.r === r && u.c === c);
  const enemyOf = (s) => (s === 'US' ? 'SU' : 'US');

  /* ---- morale (Stage 2, replaces suppression): 10 = fresh. Steady 6+, Shaken 3-5 (shoots worse, moves half), Broken 0-2
     (falls back on its own at the start of its turn and cannot attack). Nothing to command: it all happens by itself. ---- */
  function morState(u) { return u.mor >= 6 ? 'steady' : u.mor >= 3 ? 'shaken' : 'broken'; }
  function shake(u, n) { if (u.alive) u.mor = Math.max(0, Math.min(MOR_MAX, u.mor - n)); }
  /* ---- HQ command range and supply reach ---- */
  function inCommand(u) { return alive(u.side).some((h) => h.ty.hq && h !== u && dist(h, u) <= CMD_RANGE); }
  function supplyFor(u) {                    // the nearest truck of u's side, with loads left, within reach (or null)
    if (u.ty.truck) return null;
    let best = null;
    for (const t of alive(u.side)) if (t.ty.truck && t.loads > 0 && dist(t, u) <= SUP_RANGE && (!best || dist(t, u) < dist(best, u))) best = t;
    return best;
  }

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
    for (const [id, m] of mem) if (!m.u.alive || m.u.offboard || G.turn - m.turn > 3) mem.delete(id);
  }

  /* ---- movement ---- */
  function stepCost(u, from, to) {
    if (!to) return Infinity;
    if (to.kind === 'river') return u.ty.swim ? MOVE : Infinity;   // amphibious vehicles swim: takes the whole move
    if (from.kind === 'river') return MOVE;                        // climbing out also takes the whole move
    if (to.kind === 'woods' || to.kind === 'village') return u.ty.inf ? 0.5 : 1;
    const road = to.kind === 'road' || to.kind === 'bridge', fromRoad = from.kind === 'road' || from.kind === 'bridge';
    const rate = u.ty.fast ? (road && fromRoad ? 5 : 3) : (road && fromRoad ? 4 : 2);
    return 1 / rate;
  }
  function reach(u) {
    const budget = morState(u) === 'shaken' ? MOVE / 2 : MOVE;
    const best = new Map(), prev = new Map(), start = K(u.r, u.c);
    best.set(start, 0);
    const open = [[0, u.r, u.c]];
    const foes = alive(enemyOf(u.side)).filter((e) => G.mem[u.side].has(e.id));
    while (open.length) {
      let bi = 0; for (let i = 1; i < open.length; i++) if (open[i][0] < open[bi][0]) bi = i;
      const [d, r, c] = open.splice(bi, 1)[0];
      if (d > best.get(K(r, c)) + 1e-9) continue;
      const from = T(r, c);
      for (const n of HX.neighbors(r, c)) {
        const to = T(n.r, n.c); if (!to) continue;
        const occ = unitAt(n.r, n.c); if (occ && occ.side !== u.side) continue;
        const nd = d + stepCost(u, from, to);
        if (nd > budget + 1e-6) continue;
        const k = K(n.r, n.c);
        if (!best.has(k) || nd < best.get(k) - 1e-9) {
          best.set(k, nd); prev.set(k, [r, c]);
          const stop = foes.some((e) => dist(e, n) <= 1);          // entering contact with a known enemy stops you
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

  /* ---- facing: a unit points where it last drove; at the end of its turn it turns toward the nearest enemy it knows about ---- */
  function angleTo(a, b) { const p = HX.hexCenter(a.r, a.c), q = HX.hexCenter(b.r, b.c); return Math.atan2(q.z - p.z, q.x - p.x); }
  function aspect(tgt, from) {                 // which armor does a shot from there hit?
    if (dist(tgt, from) === 0) return 'front';
    const d = angleTo(tgt, from) - tgt.face, a = Math.abs(Math.atan2(Math.sin(d), Math.cos(d)));
    return a <= FRONT + 0.02 ? 'front' : a <= REAR + 0.02 ? 'side' : 'rear';
  }
  function faceEnemies(side) {
    const kn = known(side);
    for (const u of alive(side)) {
      let b = null; for (const k of kn) if (!k.u.ty.truck && (!b || dist(k, u) < dist(b, u))) b = k;
      if (b && dist(b, u) > 0 && dist(b, u) <= 20) u.face = angleTo(u, b);
    }
  }

  /* ---- combat: the odds you see are the odds that are rolled ---- */
  function hqBoost(u) { return inCommand(u) ? 1.1 : 1; }
  function canAttack(u) {
    if (!u.alive || u.done || u.fired || u.ammo <= 0 || u.ty.truck || morState(u) === 'broken') return false;
    if (u.ty.still && u.moved) return false;
    if (T(u.r, u.c).kind === 'river') return false;
    return u.ty.at > 0 || u.ty.sa > 0;
  }
  function ambushOk(att, fromHex) {          // a hidden shooter that has not moved gets a better first shot
    if (fromHex || att.moved) return false;
    return !spotted(enemyOf(att.side)).has(att);
  }
  const dismounted = (u) => !!u.ty.inf && !u.moved && T(u.r, u.c).kind !== 'river';   // a squad that did not drive this turn is out on foot
  function odds(att, tgt, fromHex, reacting) {   // -> { p: hit chance per gun, k: chance a hit knocks one out, n: guns, ev: expected losses, lo, hi, side, why[] } or null
    const a = fromHex || att, d = dist(a, tgt);
    if (d > att.ty.range || d < (att.ty.min || 1)) return null;
    if (!spotted(att.side).has(tgt)) return null;
    if (!att.ty.indirect && !(d <= 1 || los(a, tgt))) return null;
    const why = [];
    let p = att.ty.acc * (1 - att.ty.fall * d / att.ty.range);
    why.push(`base ${Math.round(p * 100)}% at ${d} hexes`);
    const t = T(tgt.r, tgt.c);
    if (t.kind === 'woods') { p *= tgt.ty.inf ? 0.55 : 0.7; why.push('target in woods'); }
    if (t.kind === 'village') { p *= tgt.ty.inf ? 0.5 : 0.65; why.push('target in village'); }
    if (t.kind === 'river') { p *= 1.2; why.push('target swimming'); }
    if (tgt.dug) { p *= 0.7; why.push('target dug in'); }
    if (dismounted(tgt) && t.kind !== 'woods' && t.kind !== 'village' && !tgt.dug) { p *= 0.85; why.push('target on foot'); }
    const moved = reacting ? false : fromHex ? true : att.moved;
    if (moved) { p *= 0.75; why.push('fired after moving'); }
    if (morState(att) === 'shaken') { p *= 0.7; why.push('shooter shaken'); }
    const amb = reacting === 'return' ? false : reacting ? !spotted(enemyOf(att.side)).has(att) : ambushOk(att, fromHex);
    if (reacting) { p *= reacting === 'over' ? 0.65 : 0.8; why.push(reacting === 'return' ? 'shooting back' : 'overwatch'); }
    if (amb) { p *= 1.3; why.push('ambush: they cannot see you'); }
    const hb = hqBoost(att); if (hb > 1) { p *= hb; why.push('HQ nearby'); }
    if (att.side === 'SU') p *= DIFF[G.diff].su;
    p = Math.max(0.03, Math.min(0.95, p));
    let power = tgt.ty.arm >= 1 ? att.ty.at : att.ty.sa;
    const closeAT = !fromHex && dismounted(att) && tgt.ty.arm >= 1 && d <= 2;     // Dragon / RPG-7 teams up close
    if (closeAT) { power += 1; p = Math.min(0.95, p * 1.15); why.push(att.side === 'US' ? 'Dragon team up close' : 'RPG team up close'); }
    const side = att.ty.indirect || tgt.ty.arm < 1 ? 'front' : aspect(tgt, a);
    if (side === 'side') { power += 1; why.push('side armor'); } else if (side === 'rear') { power += 2; why.push('rear armor'); }
    const net = Math.max(0, Math.min(5, power - tgt.ty.arm));
    const k = Math.min(0.9, KP[net] * (att.ty.missile ? KP_MISSILE : 1)), n = att.hp;
    const mean = n * p * k, sd = Math.sqrt(n * p * k * (1 - p * k));
    const ev = Math.min(tgt.hp, mean), lo = Math.max(0, Math.min(tgt.hp, Math.round(mean - sd * 0.8))), hi = Math.max(lo, Math.min(tgt.hp, Math.round(mean + sd * 0.8)));
    return { p, k, n, ev, lo, hi, side, why, d, ambush: amb };
  }
  /* every running vehicle in the platoon fires once. react: undefined = ordered attack, 'return' = shooting back, 'over' = overwatch */
  function attack(att, tgt, react) {
    const o = odds(att, tgt, null, react); if (!o) return null;
    if (react) { att.react++; if (react === 'over') att.ammo--; }
    else { att.fired = true; att.done = true; att.ammo--; att.dug = false; }
    att.firedTurn = G.turn;
    const shots = []; let kills = 0, hits = 0;
    for (let i = 0; i < o.n; i++) {
      const hit = rnd() < o.p, kill = hit && kills < tgt.hp && rnd() < o.k;
      if (hit) hits++; if (kill) kills++;
      shots.push({ hit, kill });
    }
    const hit = hits > 0, before = tgt.hp;
    shake(tgt, !hit ? 1 : kills ? Math.min(5, 1 + kills * 1.5 + (kills >= before / 2 ? 1 : 0)) : 2);     // rounds close by 1, hits that bounced 2, losses more
    if (tgt.dug && !hit) tgt.mor = Math.min(MOR_MAX, tgt.mor + 0.5);   // dug-in units shrug off near misses
    tgt.hp -= kills;
    const killed = tgt.hp <= 0;
    if (killed) {
      tgt.alive = false; tgt.hp = 0;
      for (const f of alive(tgt.side)) if (dist(f, tgt) <= 2) shake(f, 2);       // watching a neighbour brew up
      if (tgt.ty.hq) { for (const f of alive(tgt.side)) shake(f, 2); G.log.push({ turn: G.turn, kind: 'hqLost', side: tgt.side }); }
    }
    const res = { att, tgt, hit, hits, shots, dmg: kills, killed, p: o.p, side: o.side, ambush: o.ambush, react };
    G.log.push({ turn: G.turn, kind: 'fire', a: att.id, t: tgt.id, hit, dmg: kills, killed, react: react || null });
    checkOver();
    return res;
  }
  /* ---- return fire and overwatch: happen by themselves, nothing to command ---- */
  function canReact(u) {
    return u.alive && !u.offboard && !u.ty.truck && !u.ty.indirect && u.ammo > 0 && (u.ty.at > 0 || u.ty.sa > 1) && u.react < (u.ty.missile ? 1 : REACTS)
      && morState(u) !== 'broken' && T(u.r, u.c).kind !== 'river' && !G.over;
  }
  function canReturn(tgt, att) {               // a surviving target that can see its attacker shoots back
    if (!canReact(tgt) || att.ty.indirect || !att.alive || !sees(tgt, att)) return false;
    const o = odds(tgt, att, null, 'return'); return !!o && o.ev >= 0.08;
  }
  function wouldReturn(att, tgt) {             // for the attack card: what the reply would look like if the target survives untouched
    const ft = att.firedTurn; att.firedTurn = G.turn;
    const o = canReact(tgt) && !att.ty.indirect && sees(tgt, att) ? odds(tgt, att, null, 'return') : null;
    att.firedTurn = ft; return o && o.ev >= 0.08 ? o : null;
  }
  const onWatch = (u) => !u.fired && !u.rested && u.alive && !u.ty.truck && !u.ty.indirect && u.ammo > 0 && (u.ty.at > 0 || u.ty.sa > 1) && morState(u) !== 'broken';
  function stepTo(u, path, i) { const h = path[i]; u.face = angleTo(path[i - 1], h); u.r = h.r; u.c = h.c; u.dug = false; }
  function watchers(mover) {                   // enemies of the mover that fire as it drives into view: they did not shoot or rest in their own turn
    const out = [];
    for (const u of alive(enemyOf(mover.side))) {
      if (u.fired || u.rested || !canReact(u) || dist(u, mover) > u.ty.range || !sees(u, mover)) continue;
      const o = odds(u, mover, null, 'over');
      if (o && o.p >= 0.3 && o.ev >= 0.3) out.push({ u, ev: o.ev });     // holds fire on poor shots
    }
    return out.sort((a, b) => b.ev - a.ev).slice(0, 2).map((x) => x.u);
  }
  /* drive a path hex by hex; at the first hex where someone has a good shot, they take it. -> the hexes where fire came in (for the page) */
  function advance(u, path, onFire) {
    let end = path.length - 1, shotAt = 0;
    for (let i = 1; i <= end; i++) {
      const h = path[i], occ = unitAt(h.r, h.c);
      if (occ && occ !== u) continue;                                   // only passing through a friend's hex
      u.face = angleTo(path[i - 1], h); u.r = h.r; u.c = h.c; u.dug = false;
      if (shotAt >= 3) continue;
      const ws = watchers(u); if (!ws.length) continue;
      const step = { i, shots: [] };
      for (const w of ws) { if (!u.alive || shotAt >= 3) break; const res = attack(w, u, 'over'); if (res) { step.shots.push(res); shotAt++; } }
      if (onFire && step.shots.length) onFire(step);
      if (!u.alive || morState(u) === 'broken') { end = i; break; }     // knocked out, or the crews lose their nerve and stop here
    }
    return end;
  }
  /* smoke: artillery and mortars carry 2 smoke missions; a screen covers 7 hexes until the end of the next turn */
  function canSmoke(u) { return !!(u.alive && u.ty.smoke && u.smokeLeft > 0 && !u.done && !u.fired && T(u.r, u.c).kind !== 'river'); }
  function smokeTargetsOk(u, h) { const d = dist(u, h); return d >= (u.ty.min || 1) && d <= u.ty.range && !!T(h.r, h.c); }
  function fireSmoke(u, h) {
    if (!canSmoke(u) || !smokeTargetsOk(u, h)) return null;
    u.smokeLeft--; u.fired = true; u.done = true; u.firedTurn = G.turn;
    const hexes = HX.hexesWithin(h.r, h.c, 1).filter((x) => T(x.r, x.c));
    for (const x of hexes) G.smoke.set(K(x.r, x.c), G.turn + 1);
    G.log.push({ turn: G.turn, kind: 'smoke', a: u.id, r: h.r, c: h.c });
    return hexes;
  }
  function moveUnit(u, r, c) {
    if (u.r !== r || u.c !== c) u.face = angleTo(u, { r, c });
    u.r = r; u.c = c; u.moved = true; u.dug = false;
    if (!canAttack(u)) u.done = true;
    if (G.exit && u.side === 'SU' && G.exit.has(K(r, c))) { u.offboard = true; u.escaped = true; u.done = true; G.escaped++; checkOver(); }
  }
  function canDig(u) { return u.alive && !u.done && !u.moved && !u.fired && !u.dug && T(u.r, u.c).kind !== 'river'; }
  function digIn(u) { if (!canDig(u)) return false; u.dug = true; u.done = true; return true; }
  function nearEnemy(u, n) { return alive(enemyOf(u.side)).some((e) => dist(e, u) <= n && G.mem[u.side].has(e.id)); }
  // Rest: steadies the unit (+4 morale); inside a truck's reach it also refills 3 ammo
  function canRest(u) { return u.alive && !u.done && !u.moved && !u.fired && !nearEnemy(u, 2) && T(u.r, u.c).kind !== 'river' && (u.mor < MOR_MAX || (u.ammo < u.ty.ammo && !!supplyFor(u))); }
  function rest(u) {
    if (!canRest(u)) return false;
    u.mor = Math.min(MOR_MAX, u.mor + 4);
    const tr = u.ammo < u.ty.ammo ? supplyFor(u) : null;
    if (tr) { u.ammo = Math.min(u.ty.ammo, u.ammo + 3); tr.loads--; }
    u.done = true; u.rested = true; return true;
  }

  /* ---- objectives and points ---- */
  function updateObjectives() {
    for (const o of G.objectives) {
      const here = o.hexes.map((h) => unitAt(h.r, h.c)).filter(Boolean);
      const us = here.some((u) => u.side === 'US'), su = here.some((u) => u.side === 'SU');
      // Infantry takes ground (John, 21 Dec): only foot soldiers can take a place; vehicles can only block the enemy from taking it
      const usInf = here.some((u) => u.side === 'US' && u.ty.inf), suInf = here.some((u) => u.side === 'SU' && u.ty.inf);
      if (usInf && !su) o.owner = 'US'; else if (suInf && !us) o.owner = 'SU';
    }
  }
  const GRADES = ['Defeat', 'Marginal victory', 'Tactical victory', 'Decisive victory'];
  function score() {
    const kills = G.units.filter((u) => u.side === 'SU' && !u.alive);
    const killPts = kills.reduce((s, u) => s + u.ty.value, 0);
    const usAll = G.units.filter((u) => u.side === 'US');
    const lost = usAll.filter((u) => !u.alive);
    const lostPts = lost.length * 10, alivePts = alive('US').length * 5;
    const held = G.objectives.filter((o) => o.owner === 'US');
    const objPts = held.reduce((s, o) => s + o.pts, 0);
    const escPts = G.escaped * 15;
    const total = objPts + killPts + alivePts - lostPts - escPts;
    let grade;
    if (G.mission && G.mission.type === 'destroy') {
      const suAll = G.units.filter((u) => u.side === 'SU').length, f = kills.length / suAll;
      grade = f >= 0.75 ? 3 : f >= 0.5 ? 2 : f >= 0.3 ? 1 : 0;
      if (G.escaped >= suAll * 0.4) grade = Math.min(grade, 1);
    } else {
      const f = G.objectives.length ? held.length / G.objectives.length : 0;
      grade = f >= 1 ? 3 : f >= 0.5 ? 2 : f > 0 ? 1 : 0;
    }
    if (alive('US').length === 0) grade = 0;
    if (grade > 0 && lost.length > usAll.length / 2) grade--;
    return { total, objPts, killPts, alivePts, lostPts, escPts, escaped: G.escaped, held: held.length, kills: kills.length, lost: lost.length, grade, gradeName: GRADES[grade] };
  }
  function checkOver() {
    if (G.over) return;
    if (alive('US').length === 0) G.over = 'US wiped out';
    else if (alive('SU').length === 0 && !G.units.some((u) => u.side === 'SU' && u.offboard && !u.escaped)) G.over = G.escaped ? 'Soviet column gone' : 'Soviet force destroyed';
  }

  /* ---- turns ---- */
  function startSide(side) {
    G.side = side;
    for (const u of G.units) if (u.side !== side) u.react = 0;      // the other side can shoot back and fire on overwatch again
    G.resupply = []; G.rallied = [];
    const kn = known(side);
    for (const u of alive(side)) {
      u.moved = false; u.fired = false; u.done = false; u.rested = false;
      const was = morState(u);
      let up = 1 + (inCommand(u) ? 1 : 0) + (u.dug ? 1 : 0) + (kn.some((k) => dist(k, u) <= 3) ? 0 : 1);
      u.mor = Math.min(MOR_MAX, u.mor + up);
      if (was === 'broken' && morState(u) !== 'broken') G.rallied.push(u);
      const tr = u.ammo < u.ty.ammo ? supplyFor(u) : null;       // automatic resupply from a nearby truck
      if (tr) { u.ammo = Math.min(u.ty.ammo, u.ammo + 2); tr.loads--; G.resupply.push(u); }
    }
    remember(side);
  }
  function endSide() {                      // returns what happened at the change of side
    remember(G.side); remember(enemyOf(G.side));
    faceEnemies(G.side);
    updateObjectives();
    const ev = [];
    if (G.side === 'SU') {
      G.turn++;
      for (const [k, until] of G.smoke) if (until < G.turn) { G.smoke.delete(k); ev.push({ kind: 'smokeGone', k }); }
      if (G.turn > G.maxTurn) G.over = G.over || 'Time';
      for (const u of G.units) if (u.offboard && !u.escaped && u.arrive <= G.turn) {     // reinforcements enter at their edge hex (or the nearest free one)
        const spot = freeNear(u.r, u.c); if (spot) { u.r = spot.r; u.c = spot.c; u.offboard = false; ev.push({ kind: 'arrive', u }); }
      }
      startSide('US');
    } else startSide('SU');
    checkOver();
    return ev;
  }
  /* broken units fall back by themselves: away from known enemies, toward their own side of the map */
  function fallBackPlan(u) {
    if (!u.alive || u.offboard || morState(u) !== 'broken' || u.done) return null;
    const kn = known(u.side), home = u.side === 'US' ? 1 : -1, rc = reach(u);
    let best = null;
    for (const [k] of rc.best) {
      const [r, c] = k.split(',').map(Number); if (T(r, c).kind === 'river' || (G.exit && G.exit.has(k))) continue;
      const near = kn.length ? Math.min(...kn.map((e) => dist(e, { r, c }))) : 10;
      const v = Math.min(near, 8) * 2 + (r - u.r) * home * 0.8 + (covered(T(r, c)) ? 1.5 : 0) - threatAt(u, { r, c }, kn) * 2;
      if (!best || v > best.v) best = { v, r, c };
    }
    if (!best || (best.r === u.r && best.c === u.c)) return null;
    return { u, r: best.r, c: best.c, path: pathTo(rc, best.r, best.c) };
  }
  function freeNear(r, c) {
    for (let n = 0; n < 6; n++) for (const h of HX.hexesWithin(r, c, n)) { const t = T(h.r, h.c); if (t && t.kind !== 'river' && !unitAt(h.r, h.c)) return h; }
    return null;
  }

  /* ---- the computer opponent (also plays your side in the automated test) ----
     Honest fog: it only uses enemies its side can see now, plus a 3-turn memory. Scores every option, picks the best.
     Attackers: scouts go first, artillery fires before the assault, smoke blinds the worst threat, the main body
     waits behind the recon until it knows where you are (or turn 3), then pushes. Defenders hold ground and cover. */
  const AIW = { kill: 1.6, progress: 6, cover: 5, exposure: 1.0, hold: 14, dig: 4 };
  function known(side) { return [...G.mem[side].values()].filter((m) => m.u.alive && !m.u.offboard).map((m) => ({ r: m.r, c: m.c, u: m.u })); }
  function expDamage(att, tgt, fromHex) {
    const o = odds(att, tgt, fromHex); if (!o) return 0;
    const ev = o.ev * 3 / tgt.ty.n;                             // on the old 3-point scale, so the weights below still fit
    const prize = tgt.ty.truck || tgt.ty.hq ? 1.5 : 1;          // trucks and command posts are worth going after
    return (ev + (o.ev >= tgt.hp * 0.6 ? Math.min(1, o.ev / tgt.hp) * o.p * tgt.ty.value * 0.15 * AIW.kill : 0) + o.p * 0.3) * prize;
  }
  function threatAt(u, h, kn) {               // how much the known enemies could hurt u standing at h
    let s = 0; const t = T(h.r, h.c);
    for (const k of kn) {
      const e = k.u; if (!e.alive || (e.ty.at === 0 && e.ty.sa <= 1)) continue;
      const d = dist(k, h); if (d > e.ty.range) continue;
      if (!e.ty.indirect && d > 1 && !los(k, h)) continue;
      let p = e.ty.acc * (1 - e.ty.fall * d / e.ty.range);
      if (t.kind === 'woods') p *= u.ty.inf ? 0.55 : 0.7; if (t.kind === 'village') p *= u.ty.inf ? 0.5 : 0.65;
      if (d > e.ty.sight * (covered(t) ? 0.45 : 1)) p *= 0.3;
      const power = u.ty.arm >= 1 ? e.ty.at : e.ty.sa, net = power - u.ty.arm;
      s += p * Math.max(0.3, net >= 3 ? 3 : net);
    }
    return s;
  }
  function goalFor(u) {
    const role = G.role[u.side];
    if (role === 'run') return { hexes: G.exitList, pts: 0 };
    if (role === 'ambush') return { hexes: G.ambushZone, pts: 0 };
    const objs = G.objectives;
    if (role === 'attack') {
      const notMine = objs.filter((o) => o.owner !== u.side);
      const list = notMine.length ? notMine : objs;
      return list.reduce((b, o) => (dist(u, o.hexes[0]) - o.pts / 40 < dist(u, b.hexes[0]) - b.pts / 40 ? o : b), list[0]);
    }
    return objs.reduce((b, o) => (dist(u, o.hexes[0]) - o.pts / 30 < dist(u, b.hexes[0]) - b.pts / 30 ? o : b), objs[0]);
  }
  function staging(u) {                        // attackers' main body waits for the recon (or turn 3)
    if (G.role[u.side] !== 'attack' || u.ty.cls === 'scout') return 0;
    if (G.turn >= 3 || known(u.side).length >= 2) return 0;
    return 7;                                    // hold about 7 hexes short of the goal
  }
  function truckValue(u, h, kn) {             // supply trucks: stay out of sight, a little behind, close to whoever needs ammo
    let v = 0; const t = T(h.r, h.c), mine = alive(u.side).filter((m) => m !== u && !m.ty.truck);
    for (const m of mine) { const d = dist(m, h); if (d <= SUP_RANGE) v += 2 + (m.ty.ammo - m.ammo) * 1.5; else v -= Math.min(d - SUP_RANGE, 6) * 0.25; }
    v -= threatAt(u, h, kn) * 12 + kn.filter((k) => dist(k, h) <= 5).length * 6;
    if (covered(t)) v += 3; if (t.kind === 'river') v -= 20;
    if (u.side === 'US' && G.mission && G.mission.usBank && h.r < 0) v -= 25;
    if (G.exit && G.role[u.side] === 'run') v -= Math.min(...G.exitList.map((g) => dist(g, h))) * 3;
    return v;
  }
  function posValue(u, h, kn, goal) {
    if (u.ty.truck) return truckValue(u, h, kn);
    const t = T(h.r, h.c), role = G.role[u.side]; let v = 0;
    if (u.ammo <= 2 && u.ty.ammo) for (const tr of alive(u.side)) if (tr.ty.truck && tr.loads > 0 && dist(tr, h) <= SUP_RANGE) { v += 6; break; }
    if (alive(u.side).some((x) => x.ty.hq && x !== u && dist(x, h) <= CMD_RANGE)) v += 1;
    const dg = Math.min(...goal.hexes.map((g) => dist(g, h)));
    if (role === 'attack' || role === 'run') {
      const hold = staging(u);
      v -= Math.max(dg, hold) * AIW.progress * (role === 'run' ? 1.6 : 1) * (u.ty.cls === 'arty' ? 0.15 : u.ty.cls === 'at' ? 0.6 : 1);
    } else v -= Math.max(0, dg - (u.ty.cls === 'scout' ? 6 : u.ty.cls === 'arty' ? 8 : u.ty.inf ? 0 : 3)) * AIW.progress * 0.8;
    if (role !== 'run' && goal.hexes.some((g) => g.r === h.r && g.c === h.c)) v += AIW.hold * (u.ty.inf ? (role === 'attack' ? 2.5 : 1.5) : role === 'attack' ? 0.3 : 1);   // attacking vehicles leave the objective hexes free for the infantry
    if (covered(t)) v += AIW.cover * (u.ty.inf ? 1.6 : 0.8) * (role === 'run' ? 0.2 : 1);
    if (t.kind === 'river') v -= 8;
    if (u.side === 'US' && G.mission && G.mission.usBank && h.r < 0) v -= 25;    // defenders stay on their own bank
    const careful = role === 'attack' ? 0.6 : role === 'run' ? 0.25 : 2.2;
    v -= threatAt(u, h, kn) * AIW.exposure * (u.ty.value / 10) * careful;
    if (u.ty.cls === 'arty' || u.ty.hq) v -= kn.filter((k) => dist(k, h) <= 4).length * 6;
    if (role !== 'attack' && role !== 'run' && u.ty.cls !== 'arty') for (const k of kn) if (dist(k, h) <= u.ty.range && los(h, k)) v += 1.5;
    if (G.smoke.has(K(h.r, h.c)) && role === 'attack') v += 2;
    return v;
  }
  function bestShot(u, fromHex) {
    let best = null;
    for (const e of spotted(u.side)) { const v = expDamage(u, e, fromHex); if (v > 0 && (!best || v > best.v)) best = { t: e, v }; }
    return best;
  }
  function smokePlan(u) {                      // attackers: blind the known enemy that covers the most of our units
    if (!canSmoke(u) || G.role[u.side] !== 'attack') return null;
    const kn = known(u.side), mine = alive(u.side);
    let best = null;
    for (const k of kn) {
      if (!smokeTargetsOk(u, k) || G.smoke.has(K(k.r, k.c))) continue;
      const covers = mine.filter((m) => dist(m, k) <= k.u.ty.range && los(k, m)).length;
      if (covers >= 3 && (!best || covers > best.n)) best = { h: { r: k.r, c: k.c }, n: covers };
    }
    return best;
  }
  function planUnit(u) {                       // -> list of actions [{kind:'move', path}, {kind:'fire', t}] or [{kind:'dig'}]...
    if (u.done || morState(u) === 'broken') return [];     // broken units only fall back (fallBacks), nothing else
    const kn = known(u.side), goal = goalFor(u);
    if (u.ty.indirect) {
      const s = bestShot(u), sm = smokePlan(u);
      if (sm && (!s || s.v < 0.9)) return [{ kind: 'smoke', r: sm.h.r, c: sm.h.c }];
      if (s) return [{ kind: 'fire', t: s.t }];
    }
    const here = { r: u.r, c: u.c };
    const stay = posValue(u, here, kn, goal);
    const opts = [];
    if (canAttack(u)) { const s = bestShot(u); if (s) opts.push({ v: stay + s.v * 10, acts: [{ kind: 'fire', t: s.t }] }); }
    const rc = reach(u);
    for (const [k] of rc.best) {
      const [r, c] = k.split(',').map(Number), h = { r, c };
      let v = posValue(u, h, kn, goal), acts = [{ kind: 'move', r, c, path: pathTo(rc, r, c) }];
      const exits = G.exit && G.exit.has(k);
      if (!u.ty.still && T(r, c).kind !== 'river' && !exits) {
        let shot = null;
        for (const e of spotted(u.side)) { const ev = expDamage(u, e, h); if (ev > 0 && (!shot || ev > shot.v)) shot = { t: e, v: ev }; }
        if (shot) { v += shot.v * 10; acts = acts.concat([{ kind: 'fire', t: shot.t }]); }
      }
      if (exits && u.side === 'SU') v += 60;
      opts.push({ v, acts });
    }
    const quiet = !nearEnemy(u, 2), role = G.role[u.side];
    if (canRest(u) && (u.mor <= 6 || (u.ammo <= 2 && supplyFor(u)))) opts.push({ v: stay + 8 + (MOR_MAX - u.mor) * 1.5, acts: [{ kind: 'rest' }] });
    if (canDig(u)) opts.push({ v: stay + (role === 'attack' || role === 'run' ? AIW.dig * 0.3 : AIW.dig) * (quiet ? 1 : 0.6), acts: [{ kind: 'dig' }] });
    opts.push({ v: stay, acts: [] });
    opts.sort((a, b) => b.v - a.v);
    return opts[0].acts;
  }
  const AI_ORDER = { scout: 0, arty: 1, tank: 2, inf: 3, at: 4, hq: 5, supply: 6 };
  function aiUnits(side) { return alive(side).sort((a, b) => AI_ORDER[a.ty.cls] - AI_ORDER[b.ty.cls]); }

  /* run one AI side-turn headless (for the node test); the page runs the same plan step by step with animation */
  function fallBacks(side) { return aiUnits(side).map(fallBackPlan).filter(Boolean); }
  function applyFallBack(fb) { moveUnit(fb.u, fb.r, fb.c); fb.u.done = true; fb.u.dug = false; }
  function aiTurnHeadless(side) {
    for (const fb of fallBacks(side)) applyFallBack(fb);
    for (const u of aiUnits(side)) {
      if (!u.alive || u.offboard || G.over) continue;
      remember(side);
      for (const a of planUnit(u)) {
        if (!u.alive || u.offboard) break;
        if (a.kind === 'move') {
          const end = advance(u, a.path); if (!u.alive) break;
          const h = a.path[end]; moveUnit(u, h.r, h.c); if (end < a.path.length - 1) u.done = true;
        } else if (a.kind === 'fire') { if (a.t.alive && !a.t.offboard) { attack(u, a.t); if (canReturn(a.t, u)) attack(a.t, u, 'return'); } }
        else if (a.kind === 'smoke') fireSmoke(u, a);
        else if (a.kind === 'dig') digIn(u);
        else if (a.kind === 'rest') rest(u);
        remember(side);
      }
    }
  }

  return { G, CLASSES, TYPES, MOVE, MOR_MAX, CMD_RANGE, SUP_RANGE, morState, dismounted, inCommand, supplyFor, fallBackPlan, fallBacks, applyFallBack, DIFF, T, K, los, dist, sees, spotted, remember, reach, pathTo, odds, attack, aspect, angleTo, canReturn, wouldReturn, onWatch, stepTo, watchers, advance, moveUnit, canAttack, canDig, digIn, canRest, rest,
    canSmoke, smokeTargetsOk, fireSmoke, addUnit, alive, unitAt, updateObjectives, score, startSide, endSide, planUnit, aiUnits, aiTurnHeadless, enemyOf, covered,
    groundLos, setRandom: (f) => { rnd = f; } };
}

/* ============================================================
   MISSIONS (data). Each lists forces, objectives and roles. setupMission places everything on the map.
   Soviet entries are [type, wave]: wave 0 = already in place, 1 = enters at the start, n = arrives on turn n.
   ============================================================ */
const MISSIONS = [
  { id: 1, type: 'hold', title: 'Hold the Saale crossing', short: 'Hold',
    brief: 'Soviet recon has been seen north of the river. Hold the bridge, the village and the hill road (outlined and labelled on the map) for 12 turns.',
    roles: { US: 'defend', SU: 'attack' }, usBank: true, owner: 'US',
    objectives: ['bridge', 'village', 'hill'],
    us: [['M577', 'Black 6'], ['M1', 'Red 1'], ['M60', 'Red 2'], ['M60', 'Red 3'], ['M60', 'Red 4'], ['M3', 'White 1'], ['M3', 'White 2'], ['M3', 'White 3'], ['ITV', 'Blue 1'], ['ITV', 'Blue 2'], ['INF', 'Rifles 1'], ['INF', 'Rifles 2'], ['M106', 'Mortar 1'], ['M35', 'Trains 1']],
    su: [['BRDM', 1], ['BRDM', 1], ['T72', 1], ['T72', 1], ['T72', 1], ['T72', 1], ['BMP', 1], ['BMP', 1], ['BMP', 1], ['BMPK', 1], ['S2S1', 1], ['URAL', 1],
      ['T64', 5], ['T64', 5], ['T64', 5], ['BMP', 5], ['BMP', 5], ['ATGM', 5], ['ATGM', 5], ['URAL', 5], ['T72', 5], ['BMP', 5], ['BMP', 5], ['BMP', 7]],
    easyDrop: 3, hardAdd: [['T64', 7], ['T64', 7], ['BMP', 7]] },
  { id: 2, type: 'capture', title: 'Retake the village', short: 'Capture',
    brief: 'A Soviet forward detachment crossed in the night and holds the bridge and the village. Drive them out and hold both at the end. Their main body arrives on turn 6.',
    roles: { US: 'attack', SU: 'defend' }, owner: 'SU',
    objectives: ['bridge', 'village'],
    us: [['M577', 'Black 6'], ['M1', 'Red 1'], ['M1', 'Red 2'], ['M60', 'Red 3'], ['M60', 'Red 4'], ['M3', 'White 1'], ['M3', 'White 2'], ['ITV', 'Blue 1'], ['ITV', 'Blue 2'], ['INF', 'Rifles 1'], ['INF', 'Rifles 2'], ['INF', 'Rifles 3'], ['M106', 'Mortar 1'], ['M35', 'Trains 1']],
    su: [['T72', 0], ['T72', 0], ['T72', 0], ['BMP', 0], ['BMP', 0], ['BMP', 0], ['ATGM', 0], ['ATGM', 0], ['BRDM', 0], ['S2S1', 0], ['URAL', 0],
      ['T64', 6], ['T64', 6], ['T64', 6], ['BMP', 6], ['BMP', 6], ['BMP', 6], ['URAL', 6]],
    easyDrop: 3, hardAdd: [['T64', 4], ['T64', 4], ['BMP', 4]] },
  { id: 3, type: 'destroy', title: 'Ambush on the Hof road', short: 'Destroy',
    brief: 'A Soviet column is coming down the road from the border, over the bridge and south. You start hidden and dug in. Knock out as many as you can before they drive off the south edge.',
    roles: { US: 'ambush', SU: 'run' }, usBank: false, owner: 'US',
    objectives: [],
    us: [['M577', 'Black 6'], ['M1', 'Red 1'], ['M60', 'Red 2'], ['ITV', 'Blue 1'], ['ITV', 'Blue 2'], ['M3', 'White 1'], ['INF', 'Rifles 1'], ['M106', 'Mortar 1'], ['M35', 'Trains 1']],
    su: [['BRDM', 1], ['T72', 1], ['T72', 1], ['BMP', 1], ['BMP', 1], ['BMPK', 1], ['T72', 1], ['BMP', 1],
      ['T64', 3], ['T64', 3], ['BMP', 3], ['BMP', 3], ['ATGM', 3], ['URAL', 3], ['BMP', 4], ['URAL', 4]],
    easyDrop: 3, hardAdd: [['T64', 5], ['T64', 5], ['BMP', 5]] },
];
function setupMission(R, M, HX, diff = 'normal', rand = Math.random) {
  const { G, T } = R;
  G.mission = M; G.diff = diff; G.role = Object.assign({}, M.roles);
  const hexes = R_TERR_VALUES(R);
  const bridge = hexes.find((t) => t.kind === 'bridge');
  const village = hexes.filter((t) => t.kind === 'village' && t.r > 0);
  const hill = hexes.filter((t) => t.r >= 6 && t.r <= 11 && Math.abs(t.c - bridge.c) <= 6 && t.kind !== 'river').sort((a, b) => b.y - a.y)[0];
  const ring = (t) => [t, ...HX.neighbors(t.r, t.c).map((n) => T(n.r, n.c)).filter((x) => x && x.kind !== 'river')];
  const OBJ = {
    bridge: { name: 'Bridge', hexes: [bridge], pts: 150 },
    village: { name: 'Village', hexes: village, pts: 100 },
    hill: { name: 'Hill road', hexes: ring(hill), pts: 75 },
  };
  // an objective is a name from OBJ, or { name, hexes: [[r,c],...], pts } (missions 4-6); unknown or river hexes are dropped
  const objOf = (k) => typeof k === 'string' ? OBJ[k] : { name: k.name, pts: k.pts, hexes: k.hexes.map(([r, c]) => T(r, c)).filter((t) => t && t.kind !== 'river') };
  G.objectives = M.objectives.map(objOf).filter((o) => o.hexes.length).map((o) => ({ name: o.name, hexes: o.hexes.map((t) => ({ r: t.r, c: t.c })), pts: o.pts, owner: M.owner }));
  const used = new Set();
  const pick = (filter, score) => {
    const c = hexes.filter((t) => t.kind !== 'river' && !used.has(t.r + ',' + t.c) && filter(t));
    c.sort((a, b) => score(b) - score(a)); const t = c[0]; used.add(t.r + ',' + t.c); return t;
  };
  const near = (t, r0, c0) => -Math.hypot(t.r - r0, t.c - c0);
  const j = () => rand() * 0.3;
  const B = bridge;
  let su = M.su.slice();
  if (diff === 'easy') su = su.slice(0, su.length - (M.easyDrop || 0));
  if (diff === 'hard') su = su.concat(M.hardAdd || []);
  const edge = hexes.filter((t) => t.r <= -18 && t.kind !== 'river').sort((a, b) => Math.abs(a.c - 2) - Math.abs(b.c - 2));
  let ei = 0;
  const edgeNext = () => edge[ei++ % edge.length];

  if (M.type === 'hold') {
    for (const [type, call] of M.us) {
      const cls = R.TYPES[type].cls, own = (t) => t.r >= 2 && t.r <= 16;
      const t = cls === 'tank' ? pick(own, (t) => t.y * 0.8 + near(t, 6, B.c) * 0.9 + (t.kind === 'woods' ? 1.5 : 0) + j())
        : cls === 'scout' ? pick(own, (t) => near(t, 3, B.c) + (R.covered(t) ? 1 : 0) + j())
        : cls === 'at' ? pick(own, (t) => t.y * 0.9 + near(t, 8, B.c) * 0.7 + (t.kind === 'woods' ? 2 : 0) + j())
        : cls === 'inf' ? pick(own, (t) => (t.kind === 'village' ? 10 : 0) + near(t, 2, B.c))
        : cls === 'arty' ? pick(own, (t) => near(t, 14, B.c) + (t.kind === 'woods' ? 1 : 0))
        : pick(own, (t) => near(t, 10, B.c) + (t.kind === 'woods' ? 2 : 0));
      R.addUnit(type, 'US', t.r, t.c, { call });
    }
    for (const [type, wave] of su) {
      const t = edgeNext(); used.add(t.r + ',' + t.c);
      R.addUnit(type, 'SU', t.r, t.c, wave > 1 ? { offboard: true, arrive: wave, call: R.TYPES[type].short } : { call: R.TYPES[type].short });
    }
  } else if (M.type === 'capture') {
    for (const [type, call] of M.us) {
      const cls = R.TYPES[type].cls, own = (t) => t.r >= 13;
      const t = pick(own, (t) => near(t, cls === 'arty' ? 19 : cls === 'hq' ? 17 : 14, B.c - 2) + (R.covered(t) ? 0.5 : 0) + j() * 6);
      R.addUnit(type, 'US', t.r, t.c, { call });
    }
    // the detachment: infantry in the village and on the bridge, tanks and missiles watching the southern approach
    for (const [type, wave] of su) {
      if (wave > 1) { const e = edgeNext(); R.addUnit(type, 'SU', e.r, e.c, { offboard: true, arrive: wave, call: R.TYPES[type].short }); continue; }
      const cls = R.TYPES[type].cls, own = (t) => t.r >= 0 && t.r <= 7 && Math.abs(t.c - B.c) <= 7;
      const t = cls === 'inf' ? pick(own, (t) => (t.kind === 'village' ? 10 : 0) + (t.kind === 'bridge' ? 8 : 0) + near(t, 2, B.c))
        : cls === 'tank' ? pick(own, (t) => near(t, 3, B.c) * 0.6 + t.y * 0.4 + (R.covered(t) ? 2 : 0) + j())
        : cls === 'at' ? pick(own, (t) => near(t, 4, B.c) * 0.5 + (t.kind === 'woods' ? 3 : 0) + j())
        : pick(own, (t) => near(t, 6, B.c) + (R.covered(t) ? 1 : 0) + j());
      R.addUnit(type, 'SU', t.r, t.c, { call: R.TYPES[type].short, dug: cls !== 'scout' });
    }
  } else if (M.type === 'destroy') {
    const exitList = hexes.filter((t) => t.r >= 19);
    G.exitList = exitList.map((t) => ({ r: t.r, c: t.c }));
    G.exit = new Set(exitList.map((t) => t.r + ',' + t.c));
    const road = hexes.filter((t) => t.kind === 'road' || t.kind === 'bridge');
    const midRoad = road.filter((x) => x.r >= -6 && x.r <= 12);
    G.ambushZone = midRoad.map((t) => ({ r: t.r, c: t.c }));
    for (const [type, call] of M.us) {
      const cls = R.TYPES[type].cls;
      const want = cls === 'at' ? 7 : cls === 'tank' ? 4 : cls === 'scout' ? 3 : cls === 'arty' ? 11 : 8;
      const t = pick((t) => t.r >= -6 && t.r <= 14, (t) => {
        const dRoad = Math.min(...midRoad.map((x) => R.dist(x, t)));
        return -Math.abs(dRoad - want) * 2 + (t.kind === 'woods' ? 3 : 0) + t.y * 0.3 + j() * 4;
      });
      R.addUnit(type, 'US', t.r, t.c, { call, dug: true });
    }
    const roadN = road.filter((t) => t.r <= -12).sort((a, b) => a.r - b.r);
    let i = 0;
    for (const [type, wave] of su) {
      if (wave > 1) { R.addUnit(type, 'SU', roadN[0].r, roadN[0].c, { offboard: true, arrive: wave, call: R.TYPES[type].short }); continue; }
      const t = i < roadN.length ? roadN[i] : pick((t) => t.r <= -13, (t) => -Math.abs(t.c - 2) + j()); i++;
      used.add(t.r + ',' + t.c);
      R.addUnit(type, 'SU', t.r, t.c, { call: R.TYPES[type].short });
    }
  }
  // platoon names: 1st Tanks, 2nd Tanks, 1st Scouts ...
  const cnt = {}, NAME = { tank: 'Tanks', scout: 'Scouts', at: 'TOWs', inf: 'Rifles', arty: 'Mortars', supply: 'Trucks', hq: 'HQ' }, TH = ['', '1st ', '2nd ', '3rd ', '4th ', '5th ', '6th '];
  const tot = {}; for (const u of G.units) if (u.side === 'US') tot[u.ty.cls] = (tot[u.ty.cls] || 0) + 1;
  for (const u of G.units) if (u.side === 'US') { const c = u.ty.cls; cnt[c] = (cnt[c] || 0) + 1; u.call = (tot[c] > 1 ? TH[cnt[c]] || cnt[c] + 'th ' : '') + NAME[c]; }
  R.startSide('US');
}
function R_TERR_VALUES(R) { const out = []; for (let r = -25; r <= 25; r++) for (let c = -20; c <= 20; c++) { const t = R.T(r, c); if (t) out.push(t); } return out; }
if (typeof NEON_MISSIONS !== 'undefined') MISSIONS.push(...NEON_MISSIONS);   // missions 4-6, designed by Neon (neon/missions.js)
const MISSION_1 = MISSIONS[0];
