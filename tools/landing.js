/* ============================================================
   LANDINGS FROM THE SEA: the rules. Used by the page and by the balance test; the drawing is in tools/ship_show.js.
   Only the enemy uses the sea. A mission with M.landing = { beaches, waves } gets a fleet:
     beach = { name, at: [row, col] of the water hex a ship runs up to, land: [row, col] just behind it, steel: true = obstacles }
     wave  = { turn, beach: 'main' | 'side' | beach name, ship: 'LST' | 'HOV', load: [unit types], skip: 'easy', only: 'hard' }
   Which beach is the main one changes from battle to battle; a beach marked minor is never main or side, only waves that name it land there. A ship is a unit (type LST or HOV) and its load is units with aboard = ship id.
   Ships sail SAIL rows a turn at the start of the Soviet turn. turn = the Soviet turn in which the load goes ashore.
   Steel obstacles hold a ship in front of the beach for one turn. When a ship sinks, everyone aboard is lost with it.
   ferry = { obj, dock, land, load, cost, first, every }: first = the Soviet turn the first one unloads, every = turns between ferries (2); a car ferry (type FERRY) that needs the harbor. While the Soviets hold obj and the quay stands, one comes
     into sight, unloads at the quay a turn later and sails; the next one follows. If they lose the harbor it turns back. The player may blow up the
     quay (cut: true = it is gone from the start) while a platoon of theirs stands in the harbor: no ferry any more, but obj is worth cost points less.
   ashore = [row, col]: the Soviets already hold a beachhead there; platoons with wave 1 start around it, on land.
   wrecks = [columns]: burnt-out landing ships from the day before, scenery only.
   Whoever has just come ashore (from a ship, or swimming) is wet: until its own next turn it cannot shoot and no ground covers it.
   ============================================================ */
function makeLanding(X) {
  const { G, T, HX, dist, addUnit, unitAt, checkOver, rnd } = X, SAIL = 3;
  const seaAt = (r, c) => { const t = T(r, c); return !!t && t.kind === 'river'; };
  const load = (s) => G.units.filter((u) => u.aboard === s.id && u.alive);
  const ships = () => G.units.filter((u) => u.ty.ship && u.alive && !u.offboard);
  const beachOf = (s) => (s.beach === 'Harbor quay' ? { name: s.beach, at: G.landing.ferry.dock, land: G.landing.ferry.land } : G.landing.beaches.find((b) => b.name === s.beach));
  /* free water at or next to a place, never behind the ship's beach */
  function water(r, c, me) { for (let n = 0; n < 5; n++) for (const h of HX.hexesWithin(r, c, n)) { const o = unitAt(h.r, h.c); if (seaAt(h.r, h.c) && (!o || o === me)) return { r: h.r, c: h.c }; } return null; }
  /* where a ship is when it still has k turns to sail */
  const lane = (b, k) => ({ r: b.at[0] - SAIL * k, c: b.at[1] });
  function setup(M, diff) {
    const B = M.landing.beaches.map((b) => ({ ...b })), pick = B.filter((b) => !b.minor), main = pick[Math.floor(rnd() * pick.length)], side = pick.filter((b) => b !== main).sort((p, q) => dist({ r: q.at[0], c: q.at[1] }, { r: main.at[0], c: main.at[1] }) - dist({ r: p.at[0], c: p.at[1] }, { r: main.at[0], c: main.at[1] }))[0];
    G.landing = { beaches: B, main: main.name, side: side.name };
    if (M.landing.ferry) G.landing.ferry = { ...M.landing.ferry, cut: false, next: (M.landing.ferry.first || 1) - 1 };
    if (M.landing.ferry && M.landing.ferry.cut) { G.landing.ferry.cut = true; harbor().pts -= G.landing.ferry.cost; }      // the campaign: the quay was blown up in the battle before
    const n = new Map(), k = foeOf(M, diff); let due = 0;      // k: how much each ship carries, 1 = as written
    for (const w of M.landing.waves) {
      if (w.skip === diff || (w.only && w.only !== diff)) continue;
      const b = w.beach === 'main' ? main : w.beach === 'side' ? side : B.find((x) => x.name === w.beach), hov = w.ship === 'HOV', key = b.name + w.turn, i = n.get(key) || 0; n.set(key, i + 1);
      const lanes = [0, 1, -1, 2, -2], at = [b.at[0], b.at[1] + lanes[i % 5]], land = water(at[0], at[1]) || { r: at[0], c: at[1] };
      const s = addUnit(w.ship || 'LST', 'SU', land.r, land.c, { offboard: true, beach: b.name, slot: [land.r, land.c], due: w.turn, hold: b.steel && !hov ? 1 : 0, state: 'sea' });
      due += w.load.length * k; const m = Math.max(1, Math.min(w.load.length + 2, Math.round(due))); due -= m;
      for (const t of Array.from({ length: m }, (_, i) => w.load[i % w.load.length])) addUnit(t, 'SU', land.r, land.c, { offboard: true, aboard: s.id });
      place(s, true);
    }
  }
  /* turns left before the load goes ashore, counted from the Soviet turn that comes next */
  const eta = (s) => Math.max(0, s.due - G.turn);
  function place(s, first) {                   // puts a ship on the board at the start, if it is due soon
    const k = s.due - G.turn + (first ? 1 : 0) - s.hold, h = k > 0 ? lane({ at: s.slot }, k) : null, top = Math.min(...HX.boardHexes().map((q) => q.r));
    if (!h || h.r < top) return; const w = water(h.r, h.c, s); if (w) { s.r = w.r; s.c = w.c; s.offboard = false; }
  }
  /* the fleet's part of the Soviet turn -> what happened, for the page: sail | beach (held by the obstacles) | land | wait | leave */
  function sail() {
    const ev = []; if (!G.landing) return ev; const top = Math.min(...HX.boardHexes().map((q) => q.r));
    for (const s of G.units.filter((u) => u.ty.ship && u.alive && !u.escaped)) {
      if (s.state === 'sea' && s.ty.ferry && !quayOpen()) { s.offboard = s.escaped = true; for (const u of load(s)) u.escaped = true; G.landing.ferry.next = G.turn + 1; ev.push({ kind: 'leave', u: s, back: true }); continue; }
      if (s.state === 'empty') { s.offboard = s.escaped = true; ev.push({ kind: 'leave', u: s }); continue; }
      const k = s.due - s.hold - G.turn;       // sailing turns left after this one
      if (k > 0) {
        const h = lane({ at: s.slot }, k); if (h.r < top) continue; const w = water(h.r, h.c, s); if (!w) continue;
        const from = s.offboard ? { r: w.r - 2, c: w.c } : { r: s.r, c: s.c }, fresh = s.offboard; s.r = w.r; s.c = w.c; s.offboard = false; ev.push({ kind: 'sail', u: s, from, fresh }); continue;
      }
      if (s.state === 'sea') { const from = { r: s.r, c: s.c }, w = water(s.slot[0], s.slot[1], s); if (w) { s.r = w.r; s.c = w.c; } s.offboard = false; s.state = 'beach'; ev.push({ kind: 'beach', u: s, from, held: s.due > G.turn }); }
      if (s.due > G.turn) continue;
      const out = []; for (const u of load(s)) { const h = shore(s); if (!h) break; Object.assign(u, { r: h.r, c: h.c, offboard: false, aboard: undefined, wet: true, done: true, moved: true, fired: true, face: Math.PI / 2 }); out.push(u); }
      if (out.length) ev.push({ kind: 'land', u: s, units: out }); if (!load(s).length) s.state = 'empty'; else ev.push({ kind: 'wait', u: s });
    }
    ferry(ev); return ev;
  }
  /* ---- the harbor: a ferry with a tank company, as long as they hold it and the quay stands ---- */
  const harbor = () => G.objectives.find((o) => o.name === G.landing.ferry.obj);
  const quayOpen = () => { const F = G.landing && G.landing.ferry; return !!F && !F.cut && harbor().owner === 'SU'; };
  function ferry(ev) {
    const F = G.landing.ferry; if (!F || !quayOpen() || G.turn < F.next || G.turn >= G.maxTurn || G.units.some((u) => u.ty.ferry && u.alive && !u.escaped)) return;
    const at = lane({ at: F.dock }, 1), w = water(at.r, at.c); if (!w) return;
    const s = addUnit('FERRY', 'SU', w.r, w.c, { beach: 'Harbor quay', slot: F.dock.slice(), due: G.turn + 1, hold: 0, state: 'sea', late: true }), on = F.load.map((t) => addUnit(t, 'SU', w.r, w.c, { offboard: true, aboard: s.id, late: true }));
    if (typeof OOB !== 'undefined') OOB.nameLate(G.units, [s, ...on]);
    F.next = G.turn + (F.every || 2); ev.push({ kind: 'sail', u: s, from: { r: w.r - 2, c: w.c }, fresh: true, ferry: true });
  }
  /* your platoons standing in the harbor: any of them can set off the charges */
  const canBlow = () => { const F = G.landing && G.landing.ferry; return !!F && !F.cut && !G.over && harbor().hexes.some((h) => { const u = unitAt(h.r, h.c); return u && u.side === 'US' && !u.ty.air; }); };
  function blow() { if (!canBlow()) return false; const F = G.landing.ferry, o = harbor(); F.cut = true; o.pts -= F.cost; G.log.push({ turn: G.turn, kind: 'quay' }); return true; }
  /* the computer in your place: blows the quay when more of them than of yours stand close to the harbor */
  function blowPlan() { if (!canBlow()) return false; const near = (side) => G.units.filter((u) => u.alive && !u.offboard && u.side === side && !u.ty.air && !u.ty.truck && !u.ty.ship && harbor().hexes.some((h) => dist(u, h) <= 3)).reduce((s, u) => s + u.ty.value * u.hp / u.ty.n, 0); return near('SU') > near('US') * 1.1; }
  /* the nearest free land to a ship's ramp: at most two hexes away, so a beach that is full of your units keeps the ship waiting */
  function shore(s) {
    const b = beachOf(s), out = HX.hexesWithin(s.r, s.c, 2).filter((h) => { const t = T(h.r, h.c); return t && t.kind !== 'river' && !unitAt(h.r, h.c); });
    out.sort((p, q) => dist(p, s) - dist(q, s) || dist(p, { r: b.land[0], c: b.land[1] }) - dist(q, { r: b.land[0], c: b.land[1] })); return out[0] || null;
  }
  function sink(s) { const lost = load(s); for (const u of lost) { u.alive = false; u.hp = 0; } s.drowned = lost.length; checkOver(); return lost; }
  return { setup, sail, sink, load, quayOpen, canBlow, blow, blowPlan, eta, ships, beachOf, seaAt };
}
