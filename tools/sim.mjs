// Headless balance test: plays each mission computer-vs-computer many times.
// Usage: node tools/sim.mjs [games] [mission id or all] [easy|normal|hard] [force, e.g. M1:6,INF:3,A10:1] [first seed]
// Needs tools/terr_cache.json, and terr_cache_<map>.json for missions on other maps (made by tools/dump_terrain.cjs).
import * as HX from './hex.js';
import fs from 'fs';
const neon = fs.readFileSync(new URL('../neon/missions.js', import.meta.url), 'utf8').replace('export const ', 'const ');
const src = neon + '\n' + fs.readFileSync(new URL('./order_of_battle.js', import.meta.url), 'utf8') + '\n' + fs.readFileSync(new URL('./events.js', import.meta.url), 'utf8') + '\n' + fs.readFileSync(new URL('./landing.js', import.meta.url), 'utf8') + '\n' + fs.readFileSync(new URL('./commander.js', import.meta.url), 'utf8') + '\n' + fs.readFileSync(new URL('./tutorial_rules.js', import.meta.url), 'utf8') + fs.readFileSync(new URL('./game_rules.js', import.meta.url), 'utf8');
const { makeRules, MISSIONS, setupMission } = new Function(src + '\nreturn { makeRules, MISSIONS, setupMission };')();
const terrOf = (map) => JSON.parse(fs.readFileSync(new URL(map ? `./terr_cache_${map}.json` : './terr_cache.json', import.meta.url)));
const N = +process.argv[2] || 100, which = process.argv[3] || 'all', diff = process.argv[4] || 'normal';
const force = process.argv[5] ? process.argv[5].split(',').flatMap((x) => { const [t, n] = x.split(':'); return Array(+n || 1).fill(t); }) : null, seed0 = +process.argv[6] || 1000;   // e.g. M1:6,INF:3 and a different first seed
let seed = 1; const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
for (const M of MISSIONS.filter((m) => m.type !== 'naval').filter((m) => which === 'all' || String(m.id) === which)) {
  const terr0 = M.map ? JSON.parse(fs.readFileSync(new URL(`../data/maps/${M.map}.json`, import.meta.url))).board : null; Object.assign(HX.BOARD, { hx: (terr0 || [160, 177])[0], hz: (terr0 || [160, 177])[1] });      // maps come in different sizes
  const terr = terrOf(M.map), tally = {}, scores = [], usLost = [], suLost = [], esc = [];
  const t0 = Date.now();
  let nSU = 0;
  for (let g = 0; g < N; g++) {
    seed = seed0 + g * 7919;
    const TERR = new Map(terr.map((t) => [t.r + ',' + t.c, { ...t, kind: t.k, woods: t.k === 'woods', forest: t.f }]));
    const R = makeRules(HX, TERR, { random: rand });
    setupMission(R, M, HX, diff, rand, force);
    nSU = R.G.units.filter((u) => u.side === 'SU').length;
    R.G.noPlan = !!process.env.NOPLAN;      // NOPLAN=1: the enemy without its commander, to compare
    if (process.env.MAIN) R.G.testMain = process.env.MAIN;      // MAIN=west|center|east: force the main attack there
    if (process.env.NOBLOW) R.G.noBlow = true;      // NOBLOW=1: the computer never blows up the quay (mission 21)
    let guard = 0;
    while (!R.G.over && guard++ < 40) { R.aiTurnHeadless('US'); R.endSide(); if (R.G.over) break; R.aiTurnHeadless('SU'); R.endSide(); }
    if (process.env.QUAY) { const L = R.G.log.filter((e) => e.kind === 'quay'); console.log(`game ${g}: harbor ${R.G.objectives[0].owner}, quay blown ${L.length ? 'turn ' + L[0].turn : 'no'}, ferries ${R.G.units.filter((u) => u.ty.ferry).map((u) => (u.alive ? 'landed' : 'sunk') + ' ' + u.due).join(', ') || 'none'}`); }
    if (process.env.FUEL) { const F = R.fuel(); console.log(`game ${g}: burned ${F.burned}, away ${F.gone}, cliff ${JSON.stringify(R.G.chose)}, flags ${Object.keys(R.G.flags)}, turn ${R.G.turn} ${R.G.over}, our dead ${R.alive('US').length}/19 left`); }      // FUEL=1: the Salang road
    const s = R.score(); if (process.env.PLANS) console.log(`game ${g}: ${s.gradeName}, held ${s.held}\n` + R.G.plan.log.map((e) => `   turn ${e.turn} ${e.kind}: ${e.text}`).join('\n'));
    tally[s.gradeName] = (tally[s.gradeName] || 0) + 1; scores.push(s.total); usLost.push(s.lost); suLost.push(s.kills); esc.push(s.escaped);
  }
  const avg = (a) => (a.reduce((x, y) => x + y, 0) / a.length).toFixed(1);
  const win = N - (tally.Defeat || 0);
  console.log(`M${M.id} ${M.short} ${diff}: games ${N}, US wins ${Math.round(win / N * 100)}%`, JSON.stringify(tally), `avg pts ${avg(scores)}, US lost ${avg(usLost)}/${M.us.length}, SU lost ${avg(suLost)}/${nSU}, escaped ${avg(esc)}, ${((Date.now() - t0) / 1000).toFixed(0)}s`);
}
