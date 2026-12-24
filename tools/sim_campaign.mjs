// Plays whole campaigns computer against computer. Usage: node tools/sim_campaign.mjs [campaigns] [easy|normal|hard] [first seed] [hof|baltic|norway]
import * as HX from './hex.js';
import fs from 'fs';
const rd = (f) => fs.readFileSync(new URL(f, import.meta.url), 'utf8');
const src = rd('../neon/missions.js').replace('export const ', 'const ') + '\n' + rd('./order_of_battle.js') + rd('./events.js') + '\n' + rd('./landing.js') + '\n' + rd('./commander.js') + '\n' + rd('./tutorial_rules.js') + rd('./naval_rules.js') + rd('./game_rules.js') + '\n' + rd('./campaign_rules.js');
const { makeRules, makeNaval, setupMission, CAMPAIGN } = new Function('HX', src + '\nreturn { makeRules, makeNaval, setupMission, CAMPAIGN };')(HX);
const N = +process.argv[2] || 10, diff = process.argv[3] || 'normal', seed0 = +process.argv[4] || 1000, ch = process.argv[5] || 'hof', SEA = process.env.SEA && process.env.SEA.split(':').map(Number);      // SEA=3:5 : skip the sea battle, 3 ships sunk and 5 boats left
for (const x of (process.env.FOE || '').split(',').filter(Boolean)) { const [id, f] = x.split('='); CAMPAIGN.BATTLES[id].foe = +f; }      // FOE=bc=1.2,bd=1.1 : try other strengths
let seed = 1; const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const terr = {}, terrOf = (m) => terr[m || ''] ||= JSON.parse(rd(m ? `./terr_cache_${m}.json` : './terr_cache.json'));
for (let g = 0; g < N; g++) {
  seed = seed0 + g * 7919; const C = CAMPAIGN.fresh(diff, ch), line = [];
  while (C.at) {
    const M = CAMPAIGN.missionOf(C); Object.assign(HX.BOARD, { hx: 160, hz: 177 }); if (M.map) { const b = JSON.parse(rd(`../data/maps/${M.map}.json`)).board; if (b) Object.assign(HX.BOARD, { hx: b[0], hz: b[1] }); }
    const TERR = new Map(terrOf(M.map).map((t) => [t.r + ',' + t.c, { ...t, kind: t.k, woods: t.k === 'woods', forest: t.f }]));
    const sea = CAMPAIGN.atSea(C), R = (sea ? makeNaval : makeRules)(HX, TERR, { random: rand }); if (sea) R.setup(M, diff); else { setupMission(R, M, HX, diff, rand, CAMPAIGN.force(C)); CAMPAIGN.man(C, R.G); }
    if (sea && SEA) { const l = R.G.units.filter((u) => u.type === 'LS'), b = R.alive('US'); l.slice(0, SEA[0]).forEach((u) => { u.alive = false; }); b.slice(SEA[1]).forEach((u) => { u.alive = false; }); R.G.over = 'Time'; }
    const v0 = C.p.reduce((s, p) => s + p.n, 0); let guard = 0;
    while (!R.G.over && guard++ < 40) { R.aiTurnHeadless('US'); R.endSide(); if (R.G.over) break; R.aiTurnHeadless('SU'); R.endSide(); }
    const L = CAMPAIGN.settle(C, R.G, R.score()), left = C.p.reduce((s, p) => s + p.n, 0);
    // repair the most valuable platoons first
    for (;;) { const c = C.p.map((p, i) => [p, i]).filter(([p]) => p.n < CAMPAIGN.full(p) && CAMPAIGN.fixCost(p) <= C.pts).sort((x, y) => (y[0].ty === 'INF') - (x[0].ty === 'INF') || CAMPAIGN.TY[y[0].ty].cost - CAMPAIGN.TY[x[0].ty].cost)[0]; if (!c || !CAMPAIGN.fix(C, c[1])) break; }
    line.push(`${L.id}${L.win ? '+' : '-'} ${v0}>${left} ${L.sea ? `sunk ${L.sunk} boats ${L.boats}` : `k${L.kills}${L.id === 'nc' ? ` esc ${C.no.esc}` : ''}${C.sea ? ` ferries ${R.G.units.filter((u) => u.ty.ferry && !u.alive).length}/${R.G.units.filter((u) => u.ty.ferry).length}` : ''}`} top${Math.max(...C.p.map((p) => p.r ? p.r.k : 0))}`);
  }
  console.log(`wins ${C.done.filter((d) => d[1]).length}  ${line.join(' | ')}  platoons ${C.p.filter((p) => p.n).length}/${C.p.length} ranks ${[0, 1, 2, 3].map((l) => C.p.filter((p) => p.n && CAMPAIGN.level(p.xp) === l).length).join('/')}`);
}
