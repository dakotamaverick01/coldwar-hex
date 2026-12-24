// Balance test of the sea battle, computer against computer. Usage: node tools/sim_naval.mjs [games] [easy|normal|hard|all] [first seed]
// Also saves and loads each tenth game half-way and checks that both copies end alike. Needs tools/terr_cache_faxebay.json (tools/dump_terrain.cjs).
import * as HX from './hex.js';
import fs from 'fs';
import assert from 'assert';
const read = (f) => fs.readFileSync(new URL(f, import.meta.url), 'utf8');
const src = [read('../neon/missions.js').replace('export const ', 'const '), ...['order_of_battle', 'events', 'landing', 'commander', 'tutorial_rules', 'naval_rules', 'game_rules', 'save_battle'].map((f) => read(`./${f}.js`))].join('\n');
const { makeNaval, MISSIONS, packBattle, unpackBattle } = new Function(src + '\nreturn { makeNaval, MISSIONS, packBattle, unpackBattle };')();
const N = +process.argv[2] || 100, which = process.argv[3] || 'all', seed0 = +process.argv[4] || 1000, terr = JSON.parse(read('./terr_cache_faxebay.json')), M = MISSIONS.find((m) => m.type === 'naval');
let seed = 1; const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
Object.assign(HX.BOARD, { hx: 105, hz: 122 });
const fresh = (d) => { const R = makeNaval(HX, new Map(terr.map((t) => [t.r + ',' + t.c, { ...t, kind: t.k }])), { random }); R.setup(M, d); return R; };
const round = (R) => { R.aiTurnHeadless('US'); if (!R.G.over) R.endSide(); if (!R.G.over) R.aiTurnHeadless('SU'); if (!R.G.over) R.endSide(); };
for (const d of which === 'all' ? ['easy', 'normal', 'hard'] : [which]) {
  const tally = {}, avg = { sunk: 0, lost: 0, turn: 0, left: 0, total: 0 }, why = {}; let win = 0;
  for (let g = 0; g < N; g++) {
    seed = seed0 + g * 7919; const R = fresh(d); let n = 0;
    while (!R.G.over && n++ < 30) {
      if (g % 10 === 0 && R.G.turn === 4 && n < 9) { const text = JSON.stringify(packBattle(R)), B = fresh(d); unpackBattle(B, JSON.parse(text)); const s = seed; let k = 0; while (!B.G.over && k++ < 30) round(B); const end = JSON.stringify(B.score()); seed = s; k = 0; while (!R.G.over && k++ < 30) round(R); assert.equal(JSON.stringify(R.score()), end, 'a loaded sea battle goes another way'); break; }
      round(R);
    }
    const s = R.score(); tally[s.gradeName] = (tally[s.gradeName] || 0) + 1; why[R.G.over] = (why[R.G.over] || 0) + 1; if (s.grade) win++; avg.sunk += s.sunk; avg.lost += s.lost; avg.turn += Math.min(R.G.turn, 12); avg.total += s.total; avg.left += R.alive('US').reduce((a, u) => a + u.ammo, 0);
    for (const u of R.G.units) assert(u.offboard || R.sea(u.r, u.c), 'a ship on land');
  }
  console.log(`${d}: won ${Math.round(win / N * 100)}% of ${N}`, JSON.stringify(tally), JSON.stringify(why), Object.entries(avg).map(([k, v]) => `${k} ${(v / N).toFixed(1)}`).join(', '));
}
