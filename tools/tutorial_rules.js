/* ============================================================
   THE TUTORIAL, rules part (rebuilt 31 Dec): mission 28, "The last quiet morning". One scripted battle of four turns at the crossroads of Mödlareuth.
     1  peace. The scouts find BMPs behind the fence, the infantry digs in. Soviet turn: T-72s break through, the missile carrier fires on overwatch.
     2  the tanks drive to the side of the T-72s (which fire on overwatch and miss), fire, and are shot at in return. Soviet turn: the infantry is hit, BMPs take the crossroads.
     3  the infantry rests, the truck drives to the missile carrier, the command post. Soviet turn: the last T-72 drives on into the last missile.
     4  the tanks destroy the BMPs, the infantry takes the crossroads back.
   Both sides follow the script in MISSIONS (tools/game_rules.js), and fix() decides every shot, so each lesson works every time. What may be tapped, and all words: tools/tutorial_show.js.
   The state is plain data on G.tut.
   ============================================================ */
const TUTORIAL = 28;
function makeTutorial({ G, reach, pathTo, K, line, alive }) {
  const S = () => G.mission.tut, one = (type, side = 'US') => G.units.find((u) => u.side === side && u.type === type);
  function setup() { G.tut = { met: 0 }; G.peace = true; G.noPlan = true; one('ITV').ammo = 2; }
  function lesson() {                          // at the start of your turn: what the last turn did to them, exactly
    if (G.turn === 3) one('INF').mor = 5; if (G.turn === 2 || G.turn === 3) one('ITV').ammo = 1;
  }
  const RULE = {                               // turn, who fires, at whom, how -> [vehicles knocked out, do the others hit]
    '1 ITV T72 over': [1, 1], '2 T72 M1 over': [0, 0], '2 M1 T72 fire': [1, 1], '2 T72 M1 return': [0, 0], '2 T72 INF fire': [1, 1], '2 INF BMP over': [1, 1], '3 ITV T72 over': [1, 1], '4 M1 BMP fire': [3, 1],
  };
  const rule = (a, t, react) => RULE[[G.turn, a.type, t.type, react || 'fire'].join(' ')];
  const fix = (a, t, react) => rule(a, t, react) || null;
  const reacts = (a, t, react) => !!rule(a, t, react) && !(a.type === 'T72' && react === 'over' && a.react > 0) && !(a.side === 'US' && t.type === 'T72' && t.r < 3);      // overwatch and return fire only where the script wants them; the missile waits until the tanks are through the fence
  const way = (u, stops) => { const p = [{ r: u.r, c: u.c }]; for (const [r, c] of stops) p.push(...line(p[p.length - 1], { r, c }).slice(1)); return [{ kind: 'move', r: p[p.length - 1].r, c: p[p.length - 1].c, path: p }]; };
  const go = (u, [r, c]) => { const rc = reach(u); return rc.best.has(K(r, c)) ? [{ kind: 'move', r, c, path: pathTo(rc, r, c) }] : []; };
  /* both sides' orders for one platoon */
  function plan(u) {
    const M = S();
    if (u.side === 'SU') { const x = M.su[G.units.filter((q) => q.side === 'SU').indexOf(u)], w = x && x[G.turn]; return w === 'fire' ? [{ kind: 'fire', t: one('INF') }] : w ? way(u, w) : []; }
    const g = (M.go[G.turn] || {})[u.type], foe = one(G.turn === 2 ? 'T72' : 'BMP', 'SU'), out = g ? go(u, g) : [];
    if (u.type === 'INF' && G.turn === 1) return [{ kind: 'dig' }]; if (u.type === 'INF' && G.turn === 3) return [{ kind: 'rest' }];
    if (u.type === 'M1' && (G.turn === 2 || G.turn === 4) && foe.alive) out.push({ kind: 'fire', t: foe }); return out;
  }
  function turn() { if (G.side === 'US' && G.turn === 1) G.peace = false; }      // called by endSide
  return { setup, lesson, fix, reacts, plan, turn, one, on: () => !!G.tut };
}
