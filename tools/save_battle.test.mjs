// Saves a battle, loads it into a fresh game and plays both to the end with the same dice: they must finish exactly alike.
// Usage: node tools/save_battle.test.mjs [mission id or all]
import * as HX from './hex.js';
import fs from 'fs';
import assert from 'assert';
const read = (f) => fs.readFileSync(new URL(f, import.meta.url), 'utf8');
const src = [read('../neon/missions.js').replace('export const ', 'const '), ...['order_of_battle', 'events', 'landing', 'commander', 'tutorial_rules', 'game_rules', 'save_battle'].map((f) => read(`./${f}.js`))].join('\n');
/* Two shortcuts in the rules keep whichever answer was asked for first (sight from a to b also serves b to a; one driving distance serves fast and slow vehicles).
   They are not part of the battle and a loaded game starts them afresh, which can tip a close call. Here both games work every answer out, so only the save is tested. */
const exact = (s) => { for (const [a, b] of [["if (!la && !lb) losCache.set(b.r", "if (false) losCache.set(b.r"], ["key = kind + goal.hexes", "key = kind + !!u.ty.fast + !!u.ty.inf + goal.hexes"]]) { assert(s.includes(a), 'rules changed, update this test: ' + a); s = s.replace(a, b); } return s; };
const { makeRules, MISSIONS, setupMission, packBattle, unpackBattle } = new Function(exact(src) + '\nreturn { makeRules, MISSIONS, setupMission, packBattle, unpackBattle };')();
let seed = 1; const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const which = process.argv[2] || 'all'; let checks = 0;

function rulesFor(M) {
  const board = M.map ? JSON.parse(read(`../data/maps/${M.map}.json`)).board || [160, 177] : [160, 177]; Object.assign(HX.BOARD, { hx: board[0], hz: board[1] });
  const terr = JSON.parse(read(M.map ? `./terr_cache_${M.map}.json` : './terr_cache.json'));
  return makeRules(HX, new Map(terr.map((t) => [t.r + ',' + t.c, { ...t, kind: t.k, woods: t.k === 'woods', forest: t.f }])), { random: rand });
}
/* what the battle looks like, read straight from the game and not through the saver */
const look = (R) => { const G = R.G; return JSON.stringify({ units: G.units.map(({ ty, ...u }) => [ty.label, u]), turn: [G.turn, G.maxTurn, G.side, G.over, G.nextId, G.escaped], obj: G.objectives, tasks: G.tasks, smoke: [...G.smoke], sky: G.sky, barr: G.barrages,
  strikes: [G.strikes, G.struck], fired: [...G.fired], mem: ['US', 'SU'].map((s) => [...G.mem[s]].map(([k, m]) => [k, m.r, m.c, m.turn, m.u.id])), exit: G.exit && [...G.exit].length, log: G.log, plan: G.plan && [G.plan.log, G.plan.phase, [...G.plan.job].map(([k, j]) => [k, j.k, j.ax && j.ax.name])], score: R.score() }); };
const round = (R) => { R.aiTurnHeadless('US'); R.endSide(); if (R.G.over) return; R.aiTurnHeadless('SU'); R.endSide(); };
const playOut = (R) => { let n = 0; while (!R.G.over && n++ < 40) round(R); return look(R); };
/* the first few US platoons act, the rest still have to: the state in the middle of a player's turn */
function halfTurn(R) {
  for (const u of R.aiUnits('US').slice(0, 6)) for (const a of R.planUnit(u)) {
    if (!u.alive || u.offboard) break;
    if (a.kind === 'move') { const h = a.path[R.advance(u, a.path)]; if (u.alive) R.moveUnit(u, h.r, h.c); }
    else if (a.kind === 'fire' && a.t.alive) R.attack(u, a.t); else if (a.kind === 'smoke') R.fireSmoke(u, a); else if (a.kind === 'dig') R.digIn(u); else if (a.kind === 'rest') R.rest(u);
  }
}
for (const M of MISSIONS.filter((m) => m.type !== 'naval').filter((m) => which === 'all' || String(m.id) === which)) for (const [diff, stop] of [['normal', 3], ['hard', 7]]) {
  seed = 4000 + M.id * 31 + stop; const A = rulesFor(M); setupMission(A, M, HX, diff, rand);
  while (!A.G.over && A.G.turn < stop) round(A);
  if (A.G.over) continue;
  halfTurn(A);
  const text = JSON.stringify(packBattle(A)), B = rulesFor(M);
  setupMission(B, M, HX, diff, rand); unpackBattle(B, JSON.parse(text));
  assert.equal(look(B), look(A), `mission ${M.id}: the loaded battle is not the saved one`);
  assert.equal(JSON.stringify(packBattle(B)), text, `mission ${M.id}: loading and saving again changed the battle`);
  assert(B.G.units.every((u) => u.ty === B.TYPES[u.type]), 'units use the unit table of the new game');
  const at = seed = 777 + M.id, endA = playOut(A); seed = at; const endB = playOut(B);
  assert.equal(endB, endA, `mission ${M.id} ${diff}: the loaded battle went another way`);
  checks++; console.log(`mission ${M.id} ${diff}, saved in turn ${stop}: ${(text.length / 1024).toFixed(0)} KB, same ending (${A.score().gradeName}, turn ${A.G.turn})`);
}
assert(checks > 0); console.log(`ok, ${checks} battles`);
