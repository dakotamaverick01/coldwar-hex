/* ============================================================
   THE SOVIET COMMANDER: one mind over the whole Soviet side. tools/game_rules.js moves each platoon; this file decides what
   the platoons are for. It thinks once, at the start of every Soviet turn, and works on any map without extra data.
   Honest fog: it only knows what its platoons have seen (its notebook), never where hidden US units are.

   Attack  : picks a main attack and a feint from up to three places to cross, masses the first echelon out of sight, fires
             artillery first, then goes over together. Later echelons go where it is working. If the main attack bleeds
             without gaining ground it moves the weight somewhere else. Lost ground is counterattacked.
   Defend  : garrisons the places, keeps tanks back as a reserve, sends the reserve and the main body at the place that fell.
   Column  : tanks turn on the ambush to pin it while the soft vehicles take the way out with the fewest known guns.
   Easy    : makes one plain plan and sticks to it. Normal and hard: feint, reserve, change of plan. Hard reacts sooner.

   G.plan.log = [{ turn, side, kind, text, r, c, heard }]: every decision in plain words. heard = a line the player's radio
   operators pick up as it happens; text is shown after the battle.
   ============================================================ */
function makeCommander(X) {
  const { G, T, K, HX, dist, alive, known, goalDist, covered, rnd } = X, SIDE = 'SU';
  const mean = (a) => a.reduce((s, x) => s + x, 0) / (a.length || 1);
  const fighting = (u) => u.alive && !u.offboard && !u.ty.truck && !u.ty.hq && !u.ty.air && !u.ty.ship && u.ty.cls !== 'arty' && u.ty.cls !== 'aa';
  const isInf = (u) => !!u.ty.inf, swims = (u) => !!(u.ty.swim || u.ty.air);
  const value = (u) => u.ty.value * u.hp / u.ty.n;
  const ground = (r, c) => { const t = T(r, c); return t && t.kind !== 'river' ? t : null; };
  const called = (o) => o.hexes.some((h) => (T(h.r, h.c) || {}).town === o.name) ? o.name : 'the ' + o.name[0].toLowerCase() + o.name.slice(1);     // Moos, but the bridge
  const P = () => G.plan;
  function note(kind, text, at, heard) { const e = { turn: G.turn, side: SIDE, kind, text, r: at ? at.r : 0, c: at ? at.c : 0, heard: heard || '' }; P().log.push(e); P().fresh.push(e); }

  /* ---- what it knows ---- */
  function readReports() { for (const k of known(SIDE)) P().book.set(k.u.id, { r: k.r, c: k.c, turn: G.turn, u: k.u }); for (const [id, b] of P().book) if (!b.u.alive || G.turn - b.turn > 6) P().book.delete(id); }
  function gunsNear(h, n) { let s = 0; for (const b of P().book.values()) if (!b.u.ty.truck && dist(b, h) <= n) s += value(b.u) * (G.turn - b.turn > 2 ? 0.5 : 1); return s; }

  /* ---- where it can cross: one place per third of the map ---- */
  function findAxes() {
    if (G.landing) return G.landing.beaches.map((b) => ({ name: b.name, via: { r: b.land[0], c: b.land[1] }, gate: null, base: b.name === G.landing.main ? 40 : 0, dryOk: true, beach: true }));      // from the sea: the fleet has already chosen its beaches (tools/landing.js)
    const objs = G.objectives, C = Math.round(mean(objs.flatMap((o) => o.hexes.map((h) => h.c)))), top = Math.min(...objs.flatMap((o) => o.hexes.map((h) => h.r)));
    const tank = { ty: {}, type: 'T72' }, swimmer = { ty: { swim: true, inf: true }, type: 'BMP' }, all = { hexes: objs.flatMap((o) => o.hexes) }, out = [];
    for (const [name, lo, hi] of [['west', -13, -5], ['center', -4, 4], ['east', 5, 13]]) {
      let best = null;
      for (let c = C + lo; c <= C + hi; c++) for (let r = top - 6; r <= top + 8; r++) {
        const t = ground(r, c); if (!t) continue;
        const wet = HX.neighbors(r, c).some((n) => { const x = T(n.r, n.c); return x && n.r < r && (x.kind === 'river' || x.kind === 'ford' || x.kind === 'bridge'); });
        if (!wet) continue;
        let w = 0, q = r - 1; for (; q > r - 7; q--) { const x = T(q, c); if (x && x.kind === 'river') w++; else if (w) break; }     // how wide the water is
        if (w > 3) continue;
        const d = goalDist(swimmer, t, all); if (d >= 40) continue;
        const v = -d - w * 2.5 + (covered(t) ? 1 : 0);
        if (!best || v > best.v) best = { v, r, c };
      }
      if (!best) { let r = top - 1; while (r < top + 6 && !ground(r, C + (lo + hi) / 2 | 0)) r++; best = { v: -12, r, c: C + (lo + hi) / 2 | 0 }; if (!ground(best.r, best.c)) continue; }
      const dry = []; for (let r = top - 8; r <= top + 8; r++) for (let c = C + lo; c <= C + hi; c++) { const t = T(r, c); if (t && (t.kind === 'bridge' || t.kind === 'ford')) dry.push({ r, c, bridge: t.kind === 'bridge' }); }
      const gate = dry.length ? dry.sort((a, b) => dist(a, best) - dist(b, best))[0] : null;
      out.push({ name, via: { r: best.r, c: best.c }, gate, base: best.v, dryOk: !!gate || goalDist(tank, best, all) < 25 && !HX.neighbors(best.r, best.c).some((n) => (T(n.r, n.c) || {}).kind === 'river') });
    }
    return out;
  }
  const place = (ax) => ax.beach ? `on the ${ax.name[0].toLowerCase() + ax.name.slice(1)}` : ax.gate && ax.gate.bridge ? 'at the bridge' : ax.gate ? `at the ${ax.name === 'center' ? 'middle' : ax.name + 'ern'} ford` : ax.name === 'center' ? 'in the middle' : `in the ${ax.name}`;
  function rate(ax) { return ax.base * 0.3 + (ax.dryOk ? 1.5 : 0) - gunsNear(ax.via, 6) * 0.16 - (ax.spent || 0) * 0.5; }

  /* ---- the plan ---- */
  function open() {
    G.plan = { log: [], fresh: [], book: new Map(), job: new Map(), role: G.role[SIDE], smart: G.diff !== 'easy', phase: 'approach', start: new Map(), hits: 0 };
    const p = P(); for (const o of G.objectives) p.start.set(o.name, o.owner);
    if (p.role === 'attack') {
      p.axes = findAxes(); if (!p.axes.length) { p.role = 'none'; return; }
      const order = G.landing ? [...p.axes].sort((a, b) => (b.name === G.landing.main) - (a.name === G.landing.main) || (a.name === G.landing.side) - (b.name === G.landing.side)) : p.axes.map((a) => ({ a, v: rate(a) + (p.smart ? rnd() * 7 : a.dryOk ? 9 : 0) })).sort((x, y) => y.v - x.v).map((x) => x.a);
      if (G.testMain) order.sort((x, y) => (y.name === G.testMain) - (x.name === G.testMain));
      p.main = order[0]; p.feint = p.smart && order.length > 1 ? order[order.length - 1] : null;
      note('plan', `Main ${p.main.beach ? 'landing' : 'attack'} ${place(p.main)}${p.feint ? `, ${p.main.beach ? `and a smaller one ${place(p.feint)}` : `with a feint ${place(p.feint)} to pull you the wrong way`}` : ''}.`, p.main.via);
    } else if (p.role === 'defend') note('plan', `Garrison ${G.objectives.map(called).join(' and ')}, tanks back as a reserve.`, G.objectives[0].hexes[0]);
    else note('plan', 'Get the column through. Tanks fight off any ambush, trucks keep driving.', null);
  }
  function giveJobs() {
    const p = P(); let sc = 0;
    for (const u of alive(SIDE)) {
      if (p.job.has(u.id)) continue;
      const late = G.turn > 2 || u.arrive > 1; let job;
      if (p.role === 'attack') {
        if (u.ty.cls === 'scout') job = { k: 'scout', ax: p.axes[sc++ % p.axes.length] };
        else if (!fighting(u)) job = { k: 'support' };
        else if (p.feint && !late && p.nFeint !== 2 && isInf(u) && !p.main.beach) { p.nFeint = (p.nFeint || 0) + 1; job = { k: 'feint', ax: p.feint }; }
        else job = { k: late ? 'second' : 'main', ax: p.main };
      } else if (p.role === 'defend') job = !fighting(u) ? { k: 'support' } : late ? { k: 'body' } : u.ty.cls === 'tank' && p.smart && (p.nRes = (p.nRes || 0) + 1) % 2 ? { k: 'reserve' } : { k: 'garrison' };
      else job = { k: fighting(u) ? 'guard' : 'soft' };
      p.job.set(u.id, job);
    }
  }
  const jobs = (k) => alive(SIDE).filter((u) => (P().job.get(u.id) || {}).k === k);
  const across = (u, ax) => { const open = G.objectives.filter((o) => o.owner !== SIDE), g = { hexes: (open.length ? open : G.objectives).flatMap((o) => o.hexes) }; return dist(u, ax.via) <= 2 || goalDist(u, u, g) <= goalDist(u, ax.via, g) + 0.5; };

  function thinkAttack() {
    const p = P(), first = jobs('main'), n = first.length, near = first.filter((u) => dist(u, p.main.via) <= 9 || across(u, p.main)).length;
    if (p.phase === 'approach' && (near >= n * 0.6 || G.turn >= 5 || p.main.beach)) {
      p.phase = 'assault'; p.assaultTurn = G.turn; p.force0 = first.reduce((s, u) => s + value(u), 0);
      if (!p.main.beach) note('assault', `The first echelon goes over ${place(p.main)}.`, p.main.via, 'Heavy Soviet radio traffic. They are about to attack.');
    }
    if (p.phase === 'assault' && p.smart && !p.main.beach) {                       // is it working?
      const now = jobs('main').concat(jobs('second').filter((u) => p.job.get(u.id).ax === p.main)), over = now.filter((u) => across(u, p.main)).length;
      const taken = G.objectives.filter((o) => o.owner === SIDE).length, left = first.reduce((s, u) => s + value(u), 0) / (p.force0 || 1);
      const bad = left < (G.diff === 'hard' ? 0.6 : 0.42) && over < 3 && taken === 0, late = G.turn - p.assaultTurn >= 2;
      if (bad && late && !p.shifted && G.turn <= G.maxTurn - 4) {
        p.main.spent = 12; const next = p.axes.filter((a) => a !== p.main).sort((a, b) => rate(b) - rate(a))[0];
        if (next) {
          const old = p.main; p.main = next; p.shifted = true;
          for (const u of alive(SIDE)) { const j = p.job.get(u.id); if (j && j.ax === old && (j.k === 'second' || j.k === 'main') && !across(u, old)) j.ax = next; if (j && j.k === 'feint') { j.k = 'second'; j.ax = next; } }
          note('shift', `The attack ${place(old)} stalled, so the weight moved: new main attack ${place(next)}.`, next.via, `They are shifting their attack ${place(next)}.`);
        }
      }
    }
    if (p.phase === 'assault' && G.turn - p.assaultTurn >= 2 && !p.feintIn) { p.feintIn = true; for (const u of jobs('feint')) { p.job.get(u.id).k = 'second'; } }
    const late = jobs('second').length;
    if (late >= 3 && !p.toldSecond && p.phase === 'assault' && G.turn > p.assaultTurn && !p.shifted) { p.toldSecond = true; if (!p.main.beach) note('second', `The second echelon follows ${place(p.main)}, behind the first.`, p.main.via, 'A second wave is being called forward.'); }
    share();
    for (const o of G.objectives) {                              // ground it had and lost
      const was = p.last && p.last.get(o.name); if (was === SIDE && o.owner !== SIDE) note('counter', `Counterattack to take back ${called(o)}.`, o.hexes[0], `Orders to retake ${called(o)}.`);
    }
  }
  /* who goes for which place: every place still to be won gets infantry, the easy and valuable ones first */
  function share() {
    const p = P(), open = G.objectives.filter((o) => o.owner !== SIDE); p.target = new Map();
    const want = (open.length ? open : G.objectives).map((o) => ({ o, n: 0, v: o.pts / 25 - gunsNear(o.hexes[0], 3) * 0.05 }));
    const us = alive(SIDE).filter((u) => { const j = p.job.get(u.id); return j && (j.k === 'main' || j.k === 'second'); });
    for (const inf of [true, false]) {
      for (const w of want) w.n = 0;
      for (const u of us.filter((u) => isInf(u) === inf).sort((a, b) => a.id - b.id)) {
        const w = want.reduce((b, x) => { const s = x.v - goalDist(u, u, { hexes: x.o.hexes }) * 0.35 - x.n * 2.2; return !b || s > b.s ? { s, x } : b; }, null).x;
        w.n++; p.target.set(u.id, w.o);
      }
    }
    if (!open.length) return;
  }
  function thinkDefend() {
    const p = P(), lost = G.objectives.filter((o) => o.owner !== SIDE);
    const threat = G.objectives.map((o) => ({ o, g: gunsNear(o.hexes[0], 5) })).sort((a, b) => b.g - a.g)[0];
    const body = jobs('body'), res = jobs('reserve');
    let goal = null;
    if (lost.length) goal = lost.map((o) => ({ o, v: o.pts - gunsNear(o.hexes[0], 3) * 1.2 })).sort((a, b) => b.v - a.v)[0].o;
    else if (threat && threat.g > (G.diff === 'hard' ? 15 : 25)) goal = threat.o;
    if (goal && goal !== p.goal && p.smart) {
      if (lost.length && res.length + body.length) note('counter', `${body.length ? 'The main body' : 'The tank reserve'} counterattacks to take back ${called(goal)}.`, goal.hexes[0], `Orders to retake ${called(goal)}.`);
      else if (res.length && !p.toldRes) { p.toldRes = true; note('reserve', `The tank reserve moves up to cover ${called(goal)}.`, goal.hexes[0], 'Their tank reserve is moving.'); }
    }
    p.goal = goal;
  }
  function thinkRun() {
    const p = P(), foes = [...p.book.values()].filter((b) => !b.u.ty.truck && !b.u.ty.air);
    p.pin = null;
    if (foes.length >= 2 && p.smart) {
      const mid = { r: mean(foes.map((f) => f.r)), c: mean(foes.map((f) => f.c)) }; p.pin = foes.slice().sort((a, b) => Math.hypot(a.r - mid.r, a.c - mid.c) - Math.hypot(b.r - mid.r, b.c - mid.c))[0];
      if (!p.toldPin) { p.toldPin = true; note('pin', 'Ambush. Half the tanks turned to pin it down while the rest kept driving.', p.pin, 'Their tanks are ordered to turn on you.'); }
    }
    const lanes = [-12, -6, 0, 6, 12].map((c) => { const hx = G.exitList.filter((h) => Math.abs(h.c - c) <= 3); return hx.length ? { c, hx, g: foes.reduce((s, f) => s + value(f.u) * Math.max(0, 9 - Math.abs(f.c - c)) / 9, 0) } : null; }).filter(Boolean);
    lanes.sort((a, b) => a.g + Math.abs(a.c - (p.lane ?? 0)) * 0.8 - b.g - Math.abs(b.c - (p.lane ?? 0)) * 0.8);
    const best = lanes[0]; if (best && !G.mission.steep && p.smart && foes.length >= 2) { if (p.lane !== undefined && best.c !== p.lane) note('detour', `The column left its road and headed for the ${best.c < 0 ? 'west' : best.c > 0 ? 'east' : 'middle'} to get around your guns.`, best.hx[0], 'The column is looking for a way around.'); p.lane = best.c; p.exits = best.hx; }
  }

  /* called once at the start of the Soviet turn -> the decisions made this turn */
  function think() {
    if (!G.plan) open();
    const p = P(); if (G.turn > 1) p.fresh = [];
    if (p.role !== 'attack' && p.role !== 'defend' && p.role !== 'run') return [];
    readReports(); giveJobs();
    if (p.role === 'attack') thinkAttack(); else if (p.role === 'defend') thinkDefend(); else thinkRun();
    p.last = new Map(G.objectives.map((o) => [o.name, o.owner]));
    return p.fresh;
  }
  /* what this platoon is for right now -> { hexes, hold } (hold = stay this many hexes short) or null for its own judgment */
  function order(u) {
    const p = P(); if (!p || u.side !== SIDE) return null;
    const j = p.job.get(u.id); if (!j) return null;
    if (p.role === 'attack') {
      if (j.k === 'support') return p.phase === 'approach' ? { hexes: [p.main.via], hold: 9 } : null;
      const ax = j.ax;
      if (j.k === 'scout') return { hexes: [ax.via], hold: p.phase === 'approach' ? 4 : 2 };
      if (j.k === 'feint') return { hexes: [ax.via], hold: 3 };
      const o = p.target && p.target.get(u.id), wait = p.phase === 'approach' ? 5 : 0;
      if (!wait && (!swims(u) || across(u, ax))) return o ? { hexes: o.hexes, hold: 0 } : null;     // tanks take the dry way by themselves
      return { hexes: [swims(u) || !ax.gate ? ax.via : ax.gate], hold: wait };
    }
    if (p.role === 'defend') return p.goal && (j.k === 'body' || j.k === 'reserve') ? { hexes: p.goal.hexes, hold: 0, charge: p.goal.owner !== SIDE } : null;
    if (j.k === 'guard' && p.pin && u.ty.cls === 'tank' && u.id % 2) return { hexes: [{ r: p.pin.r, c: p.pin.c }], hold: 2, pin: true };
    return p.exits ? { hexes: p.exits, hold: 0 } : null;
  }
  /* worth shooting at first: whatever stands in the way of the main attack, or has already been hit */
  function focus(e) {
    const p = P(); if (!p || !p.smart) return 1;
    let m = e.hp < e.ty.n ? 1.15 : 1;
    if (p.role === 'attack' && dist(e, p.main.via) <= 6) m *= 1.2;
    return m;
  }
  return { think, order, focus };
}
