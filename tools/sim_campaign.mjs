// Plays whole campaigns computer against computer. Usage: node tools/sim_campaign.mjs [campaigns] [easy|normal|hard] [first seed]
import * as HX from './hex.js';
import fs from 'fs';
const rd = (f) => fs.readFileSync(new URL(f, import.meta.url), 'utf8');
const src = rd('../neon/missions.js').replace('export const ', 'const ') + '\n' + rd('./order_of_battle.js') + rd('./events.js') + '\n' + rd('./landing.js') + '\n' + rd('./commander.js') + rd('./game_rules.js') + '\n' + rd('./campaign_rules.js');
const { makeRules, setupMission, CAMPAIGN } = new Function('HX', src + '\nreturn { makeRules, setupMission, CAMPAIGN };')(HX);
const N = +process.argv[2] || 10, diff = process.argv[3] || 'normal', seed0 = +process.argv[4] || 1000;
let seed = 1; const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const terr = {}, terrOf = (m) => terr[m || ''] ||= JSON.parse(rd(m ? `./terr_cache_${m}.json` : './terr_cache.json'));
for (let g = 0; g < N; g++) {
  seed = seed0 + g * 7919; const C = CAMPAIGN.fresh(diff), line = [];
  while (C.at) {
    const M = CAMPAIGN.missionOf(C), TERR = new Map(terrOf(M.map).map((t) => [t.r + ',' + t.c, { ...t, kind: t.k, woods: t.k === 'woods', forest: t.f }]));
    const R = makeRules(HX, TERR, { random: rand }); setupMission(R, M, HX, diff, rand, CAMPAIGN.force(C)); CAMPAIGN.man(C, R.G);
    const v0 = C.p.reduce((s, p) => s + p.n, 0); let guard = 0;
    while (!R.G.over && guard++ < 40) { R.aiTurnHeadless('US'); R.endSide(); if (R.G.over) break; R.aiTurnHeadless('SU'); R.endSide(); }
    const L = CAMPAIGN.settle(C, R.G, R.score()), left = C.p.reduce((s, p) => s + p.n, 0);
    // repair the most valuable platoons first
    for (;;) { const c = C.p.map((p, i) => [p, i]).filter(([p]) => p.n < CAMPAIGN.full(p) && CAMPAIGN.fixCost(p) <= C.pts).sort((x, y) => (y[0].ty === 'INF') - (x[0].ty === 'INF') || CAMPAIGN.TY[y[0].ty].cost - CAMPAIGN.TY[x[0].ty].cost)[0]; if (!c || !CAMPAIGN.fix(C, c[1])) break; }
    line.push(`${L.id}${L.win ? '+' : '-'} ${v0}>${left} k${L.kills} top${Math.max(...C.p.map((p) => p.r ? p.r.k : 0))}`);
  }
  console.log(`wins ${C.done.filter((d) => d[1]).length}  ${line.join(' | ')}  platoons ${C.p.filter((p) => p.n).length}/17 ranks ${[0, 1, 2, 3].map((l) => C.p.filter((p) => p.n && CAMPAIGN.level(p.xp) === l).length).join('/')}`);
}
