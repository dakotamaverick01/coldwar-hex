// Headless balance test: plays Mission 1 computer-vs-computer many times. Usage: node tools/sim.mjs [games]
// Needs tools/terr_cache.json (hex terrain dumped from the page: see tools/shoot_game.cjs).
import * as HX from './hex.js';
import fs from 'fs';
const src = fs.readFileSync(new URL('./game_rules.js', import.meta.url), 'utf8');
const { makeRules, MISSION_1, setupMission } = new Function(src + '\nreturn { makeRules, MISSION_1, setupMission };')();
const terr = JSON.parse(fs.readFileSync(new URL('./terr_cache.json', import.meta.url)));
const N = +process.argv[2] || 40;
let seed = 1; const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const tally = {}, scores = [], lens = [], usLost = [], suLost = [];
const t0 = Date.now();
for (let g = 0; g < N; g++) {
  seed = 1000 + g * 7919;
  const TERR = new Map(terr.map((t) => [t.r + ',' + t.c, { ...t, kind: t.k, woods: t.k === 'woods', forest: t.f }]));
  const R = makeRules(HX, TERR, { random: rand });
  const mr = Math.random; Math.random = rand; setupMission(R, MISSION_1, HX); Math.random = mr;
  let guard = 0;
  while (!R.G.over && guard++ < 40) { R.aiTurnHeadless('US'); R.endSide(); if (R.G.over) break; R.aiTurnHeadless('SU'); R.endSide(); }
  const s = R.score();
  tally[s.gradeName] = (tally[s.gradeName] || 0) + 1; scores.push(s.total); lens.push(R.G.turn); usLost.push(s.lost); suLost.push(s.kills);
  if (g < 3) console.log('game', g, R.G.over, 'turn', R.G.turn, s, R.G.objectives.map((o) => o.name + ':' + o.owner).join(' '));
}
const avg = (a) => (a.reduce((x, y) => x + y, 0) / a.length).toFixed(1);
console.log('games', N, 'grades', JSON.stringify(tally), 'avg score', avg(scores), 'US lost', avg(usLost), '/12  SU lost', avg(suLost), '/18  secs', ((Date.now() - t0) / 1000).toFixed(1));
