/* ============================================================
   LANDINGS FROM THE SEA: the rules. Used by the page and by the balance test; the drawing is in tools/ship_show.js.
   Only the enemy uses the sea. A mission with M.landing = { beaches, waves } gets a fleet:
     beach = { name, at: [row, col] of the water hex a ship runs up to, land: [row, col] just behind it, steel: true = obstacles }
     wave  = { turn, beach: 'main' | 'side' | beach name, ship: 'LST' | 'HOV', load: [unit types], skip: 'easy', only: 'hard' }
   Which beach is the main one changes from battle to battle; a beach marked minor is never main or side, only waves that name it land there. A ship is a unit (type LST or HOV) and its load is units with aboard = ship id.
   Ships sail SAIL rows a turn at the start of the Soviet turn. turn = the Soviet turn in which the load goes ashore.
   Steel obstacles hold a ship in front of the beach for one turn. When a ship sinks, everyone aboard is lost with it.
   Whoever has just come ashore (from a ship, or swimming) is wet: until its own next turn it cannot shoot and no ground covers it.
   ============================================================ */
function makeLanding(X) {
  const { G, T, HX, dist, addUnit, unitAt, checkOver, rnd } = X, SAIL = 3;
  const seaAt = (r, c) => { const t = T(r, c); return !!t && t.kind === 'river'; };
  const load = (s) => G.units.filter((u) => u.aboard === s.id && u.alive);
  const ships = () => G.units.filter((u) => u.ty.ship && u.alive && !u.offboard);
  const beachOf = (s) => G.landing.beaches.find((b) => b.name === s.beach);
  /* free water at or next to a place, never behind the ship's beach */
  function water(r, c, me) { for (let n = 0; n < 5; n++) for (const h of HX.hexesWithin(r, c, n)) { const o = unitAt(h.r, h.c); if (seaAt(h.r, h.c) && (!o || o === me)) return { r: h.r, c: h.c }; } return null; }
  /* where a ship is when it still has k turns to sail */
  const lane = (b, k) => ({ r: b.at[0] - SAIL * k, c: b.at[1] });
  function setup(M, diff) {
    const B = M.landing.beaches.map((b) => ({ ...b })), pick = B.filter((b) => !b.minor), main = pick[Math.floor(rnd() * pick.length)], side = pick.filter((b) => b !== main).sort((p, q) => dist({ r: q.at[0], c: q.at[1] }, { r: main.at[0], c: main.at[1] }) - dist({ r: p.at[0], c: p.at[1] }, { r: main.at[0], c: main.at[1] }))[0];
    G.landing = { beaches: B, main: main.name, side: side.name };
    const n = new Map();
    for (const w of M.landing.waves) {
      if (w.skip === diff || (w.only && w.only !== diff)) continue;
      const b = w.beach === 'main' ? main : w.beach === 'side' ? side : B.find((x) => x.name === w.beach), hov = w.ship === 'HOV', key = b.name + w.turn, i = n.get(key) || 0; n.set(key, i + 1);
      const lanes = [0, 1, -1, 2, -2], at = [b.at[0], b.at[1] + lanes[i % 5]], land = water(at[0], at[1]) || { r: at[0], c: at[1] };
      const s = addUnit(w.ship || 'LST', 'SU', land.r, land.c, { offboard: true, beach: b.name, slot: [land.r, land.c], due: w.turn, hold: b.steel && !hov ? 1 : 0, state: 'sea' });
      for (const t of w.load) addUnit(t, 'SU', land.r, land.c, { offboard: true, aboard: s.id });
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
    return ev;
  }
  /* the nearest free land to a ship's ramp: at most two hexes away, so a beach that is full of your units keeps the ship waiting */
  function shore(s) {
    const b = beachOf(s), out = HX.hexesWithin(s.r, s.c, 2).filter((h) => { const t = T(h.r, h.c); return t && t.kind !== 'river' && !unitAt(h.r, h.c); });
    out.sort((p, q) => dist(p, s) - dist(q, s) || dist(p, { r: b.land[0], c: b.land[1] }) - dist(q, { r: b.land[0], c: b.land[1] })); return out[0] || null;
  }
  function sink(s) { const lost = load(s); for (const u of lost) { u.alive = false; u.hp = 0; } s.drowned = lost.length; checkOver(); return lost; }
  return { setup, sail, sink, load, eta, ships, beachOf, seaAt };
}
