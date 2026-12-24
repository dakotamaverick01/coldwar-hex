/* ============================================================
   THE TUTORIAL, rules part (the owner, 24 Dec): mission 28, "The last quiet morning", the hour before the autobahn bridge.
   Four platoons at Mödlareuth, one lesson per turn, no Soviet commander: both sides follow this script up to turn 4, then the computer plays on as usual.
     1  peace. The scouts drive to the marked hex and see what stands across the fence.
     2  peace. The rifle platoon digs in.
     3  peace until you end the turn. Then the T-72s break the fence, and the missile carrier fires by itself.
     4  the tanks drive to a hex from which they hit the side of a T-72, and fire.
     5  more tanks than four platoons can stop. Everybody drives onto the green hexes.
   Until turn 5 only the platoon in the lesson can be given orders; the others stand and keep watch.
   All state is plain data on G.tut, so tools/save_battle.js can carry it. What you see on the screen: tools/tutorial_show.js.
   ============================================================ */
const TUTORIAL = 28;
function makeTutorial({ G, T, K, hexes, alive, known, reach, pathTo, odds, angleTo }) {
  const S = () => G.mission.tut, one = (type) => G.units.find((u) => u.side === 'US' && u.type === type), at = (u, h) => u.r === h[0] && u.c === h[1];
  const pupil = () => one({ 1: 'M3', 2: 'INF', 4: 'M1' }[G.turn]);      // the platoon in this turn's lesson; turn 3: nobody, turn 5: everybody
  function setup() {
    const M = S(); G.tut = { sure: { over: 1, side: 1 } }; G.peace = true; G.noPlan = true;
    G.exitSide = 'US'; G.exitList = []; G.exit = null;
    lesson();
  }
  function lesson() {                          // at the start of your turn
    if (G.turn === 5 && !G.exit) { G.exitList = [...hexes()].filter((t) => t.r >= G.mission.exitRow && t.bank === 'US' && t.kind !== 'river' && !t.fence).map((t) => ({ r: t.r, c: t.c })); G.exit = new Set(G.exitList.map((h) => K(h.r, h.c))); }
    if (G.turn >= 5) return;
    const p = pupil(); for (const u of alive('US')) if (u !== p) u.done = true;
    if (G.turn === 4) for (const e of alive('SU')) if (T(e.r, e.c).fence) e.react = 9;      // still caught in the wire: they do not shoot back this once
  }
  /* the hexes the lesson allows, taken from everything the platoon could reach */
  function limit(u, best) {
    if (u.side !== 'US' || G.turn > 4 || G.turn === 3) return;
    const ok = G.turn === 1 ? (r, c) => r === S().look[0] && c === S().look[1] : G.turn === 4 ? (r, c) => sideShot(u, { r, c }) : () => false;
    for (const k of [...best.keys()]) { const [r, c] = k.split(',').map(Number); if (!ok(r, c)) best.delete(k); }
  }
  function sideShot(u, h) {                    // the best shot from there is a good one, into the side of a tank in the wire
    return known('US').some((k) => { if (k.u.ty.cls !== 'tank' || !T(k.r, k.c).fence) return false; const o = odds(u, k.u, h); return !!o && o.side !== 'front' && o.ev >= 1; });
  }
  const barred = (u, e) => u.side === 'US' && G.turn === 4 && u.type === 'M1' && !(e.ty.cls === 'tank' && T(e.r, e.c).fence);      // turn 4: the tanks shoot at a tank in the wire, nothing else
  /* the lesson must work on the day: the first missile on overwatch and the first shot into a side knock out at least one tank */
  function sure(att, res) {
    const w = G.tut.sure; if (att.side !== 'US') return false;
    if (res === 'over' && att.type === 'ITV' && w.over) { w.over = 0; return true; }
    if (!res && att.type === 'M1' && w.side) { w.side = 0; return true; }
    return false;
  }
  const go = (u, r, c) => { const rc = reach(u); return rc.best.has(K(r, c)) ? [{ kind: 'move', r, c, path: pathTo(rc, r, c) }] : []; };
  /* both sides' orders for one platoon, or null: the normal computer decides (from turn 5) */
  function plan(u) {
    if (u.side === 'US') {
      if (G.turn > 4) return null; if (u !== pupil() || u.done) return [];
      if (G.turn === 1) return go(u, ...S().look); if (G.turn === 2) return [{ kind: 'dig' }];
      const foes = known('US').map((k) => k.u), shot = (h) => foes.map((e) => ({ e, o: odds(u, e, h) })).filter((x) => x.o).sort((a, b) => b.o.ev - a.o.ev)[0]; let b = null;
      for (const k of reach(u).best.keys()) { const [r, c] = k.split(',').map(Number), s = shot({ r, c }); if (s && (!b || s.o.ev > b.s.o.ev)) b = { r, c, s }; }
      return b ? [...go(u, b.r, b.c), { kind: 'fire', t: b.s.e }] : [];
    }
    if (G.turn > 4) return null;
    const i = G.units.filter((x) => x.side === 'SU').indexOf(u), to = (S().su[i][G.turn] || null);
    if (to && !at(u, to)) return go(u, ...to);
    if (G.turn === 4 && S().su[i].fire) return null;
    return [];
  }
  /* the change of side. Called by endSide */
  function turn() {
    if (G.side === 'US' && G.turn === 3) G.peace = false;
    const itv = one('ITV'); if (G.side === 'SU' && G.turn === 3 && itv.alive) for (const e of alive('SU')) if (T(e.r, e.c).fence) e.face = angleTo(e, itv);      // front armor toward the missile carrier, so the side is open
  }
  return { setup, lesson, limit, barred, sure, plan, turn, pupil, on: () => !!G.tut };
}
