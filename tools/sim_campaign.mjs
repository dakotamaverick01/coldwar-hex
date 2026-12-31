// Plays whole campaigns computer against computer on all processor cores, with a random choice of attachments for every battle.
// Usage: node tools/sim_campaign.mjs [campaigns] [easy|normal|hard or a list] [first seed] [hof|baltic|norway] [lines]
// Prints per battle: games played, won, drawn, vehicles you start with and lose. "lines" also prints every campaign.
// FIT=0.6:1.8 : every battle with a random strength in between, then the strength that gives the wanted win rate: Normal 70% in the first battle down to 50% in the last, Easy 95 to 85, Hard 50 to 30.
// SEA=3:5 : skip the sea battle, 3 ships sunk and 5 boats left. FOE=bc=1.2,bd=1.1 : try other strengths.
import { Worker, isMainThread, parentPort, workerData } from 'worker_threads';
import os from 'os';
import * as HX from './hex.js';
import fs from 'fs';
const [N, diffs, seed0, ch, lines] = isMainThread ? [+process.argv[2] || 10, (process.argv[3] || 'normal').split(','), +process.argv[4] || 1000, process.argv[5] || 'hof', process.argv[6]] : workerData;
if (isMainThread) {
  const jobs = []; for (let g = 0; g < N; g++) for (const d of diffs) jobs.push([d, g]);
  const out = [], nw = Math.min(os.cpus().length, jobs.length); let live = nw;
  for (let i = 0; i < nw; i++) { const w = new Worker(new URL(import.meta.url), { workerData: [N, diffs, seed0, ch, lines] }); w.on('message', (o) => { if (o) { if (o.err) console.log(o.err); else out.push(o); } if (jobs.length) w.postMessage(jobs.shift()); else { w.terminate(); if (!--live) report(out); } }); }
} else { const play = make(); parentPort.on('message', (j) => { try { parentPort.postMessage(play(...j)); } catch (e) { parentPort.postMessage({ err: e.stack }); } }); parentPort.postMessage(null); }

const CURVE = { easy: [0.95, 0.85], normal: [0.7, 0.5], hard: [0.5, 0.3] }, LAST = ch === 'hof' ? 8 : 4, FIT = process.env.FIT && process.env.FIT.split(':').map(Number);
const want = (diff, n) => CURVE[diff][0] + (CURVE[diff][1] - CURVE[diff][0]) * (n - 1) / (LAST - 1);
function fit(a, target) {                    // logistic curve through the games, a draw counts as half a win
  let b0 = 0, b1 = 0; const y = (l) => (l.draw ? 0.5 : +l.win); for (let it = 0; it < 4000; it++) { let g0 = 0, g1 = 0; for (const l of a) { const x = l.k - 1, p = 1 / (1 + Math.exp(-b0 - b1 * x)); g0 += y(l) - p; g1 += (y(l) - p) * x; } b0 += g0 / a.length; b1 += (g1 / a.length - b1 * 0.0008) * 8; }
  return [b1 < -0.2 ? 1 + (Math.log(target / (1 - target)) - b0) / b1 : NaN, b1];
}
function report(out) {
  if (FIT) for (const d of diffs) { const by = {}; for (const o of out) if (o.diff === d) for (const l of o.line) (by[l.id] ||= []).push(l); for (const [id, l] of Object.entries(by).sort()) { const t = want(d, l[0].n), [k, b] = fit(l, t); console.log(`${id} ${d} n${l.length} want ${(t * 100).toFixed(0)}% foe ${k.toFixed(2)} slope ${b.toFixed(1)}`); } }
  for (const d of diffs) {
    const a = out.filter((o) => o.diff === d), by = {}; for (const o of a) for (const l of o.line) (by[l.id] ||= []).push(l);
    console.log(`\n${ch} ${d}, ${a.length} campaigns, ${(a.reduce((s, o) => s + o.wins, 0) / a.length).toFixed(1)} battles won\nbattle   n   won draw | vehicles  lost | killed | wanted`);
    const av = (l, f) => l.reduce((s, x) => s + f(x), 0) / l.length;
    for (const [id, l] of Object.entries(by).sort((x, y) => x[1][0].n - y[1][0].n || (x[0] > y[0] ? 1 : -1))) console.log(`${l[0].n} ${id.padEnd(3)} ${String(l.length).padStart(4)} ${(av(l, (x) => +(x.win && !x.draw)) * 100).toFixed(0).padStart(4)}% ${(av(l, (x) => +x.draw) * 100).toFixed(0).padStart(3)}% | ${av(l, (x) => x.v0).toFixed(0).padStart(6)} ${av(l, (x) => x.hit).toFixed(0).padStart(7)} | ${av(l, (x) => x.kills).toFixed(0).padStart(6)} | ${(want(d, l[0].n) * 100).toFixed(0)}%`);
    if (lines) for (const o of a) console.log(o.line.map((l) => `${l.id}${l.draw ? '=' : l.win ? '+' : '-'} ${l.v0}-${l.hit} k${l.kills}`).join(' | '), 'ranks', o.ranks);
  }
}
function make() {
  const rd = (f) => fs.readFileSync(new URL(f, import.meta.url), 'utf8');
  const src = rd('../neon/missions.js').replace('export const ', 'const ') + '\n' + rd('./order_of_battle.js') + rd('./events.js') + '\n' + rd('./landing.js') + '\n' + rd('./commander.js') + '\n' + rd('./tutorial_rules.js') + rd('./naval_rules.js') + rd('./game_rules.js') + '\n' + rd('./campaign_rules.js');
  const { makeRules, makeNaval, setupMission, CAMPAIGN, priceOf } = new Function('HX', src + '\nreturn { makeRules, makeNaval, setupMission, CAMPAIGN, priceOf };')(HX), P = makeRules(HX, new Map());
  const SHOP = { hof: ['M1', 'M60', 'INF', 'M2', 'ITV', 'DRAG', 'CLUS', 'COPP', 'RAAM', 'AH1', 'A10', 'ENG', 'M106'], baltic: ['CENT', 'INF', 'TOW', 'CLUS', 'ENG', 'M106'], norway: ['NLEO', 'M60M', 'INF', 'MAR', 'TOW', 'CLUS', 'ENG', 'F16'] }[ch];
  const SEA = process.env.SEA && process.env.SEA.split(':').map(Number);
  for (const x of (process.env.FOE || '').split(',').filter(Boolean)) { const [id, f] = x.split('='); CAMPAIGN.BATTLES[id].foe = +f; }
  const terr = {}, terrOf = (m) => terr[m || ''] ||= JSON.parse(rd(m ? `./terr_cache_${m}.json` : './terr_cache.json'));
  return (diff, g) => {
    let seed = seed0 + g * 7919; const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647); for (let i = 0; i < 5; i++) rand();
    const C = CAMPAIGN.fresh(diff, ch), line = [];
    while (C.at) {
      const id = C.at, sea = CAMPAIGN.atSea(C); let left = CAMPAIGN.loanPts(C); const ids = [];
      for (let i = 0; i < 40 && left > 4; i++) { const t = SHOP[Math.floor(rand() * SHOP.length)], c = priceOf(P, t); if (c <= left && !(P.STRIKES[t] && ids.filter((x) => P.STRIKES[x]).length > 1)) { ids.push(t); left -= c; } }
      C.loan = { at: id, ids };
      const FK = FIT && FIT[0] + (FIT[1] - FIT[0]) * rand(); if (FIT) CAMPAIGN.BATTLES[id].foe = FK;
      const M = CAMPAIGN.missionOf(C); Object.assign(HX.BOARD, { hx: 160, hz: 177 }); if (M.map) { const b = JSON.parse(rd(`../data/maps/${M.map}.json`)).board; if (b) Object.assign(HX.BOARD, { hx: b[0], hz: b[1] }); }
      const TERR = new Map(terrOf(M.map).map((t) => [t.r + ',' + t.c, { ...t, kind: t.k, woods: t.k === 'woods', forest: t.f }])), R = (sea ? makeNaval : makeRules)(HX, TERR, { random: rand });
      if (sea) R.setup(M, diff); else { setupMission(R, M, HX, diff, rand, CAMPAIGN.force(C)); CAMPAIGN.man(C, R.G); }
      if (sea && SEA) { const l = R.G.units.filter((u) => u.type === 'LS'), b = R.alive('US'); l.slice(0, SEA[0]).forEach((u) => { u.alive = false; }); b.slice(SEA[1]).forEach((u) => { u.alive = false; }); R.G.over = 'Time'; }
      const v0 = C.p.reduce((s, p) => s + p.n, 0); let guard = 0;
      while (!R.G.over && guard++ < 40) { R.aiTurnHeadless('US'); R.endSide(); if (R.G.over) break; R.aiTurnHeadless('SU'); R.endSide(); }
      const L = CAMPAIGN.settle(C, R.G, R.score());
      for (;;) { const c = C.p.map((p, i) => [p, i]).filter(([p]) => p.n < CAMPAIGN.full(p) && CAMPAIGN.fixCost(p) <= C.pts).sort((x, y) => (y[0].ty === 'INF') - (x[0].ty === 'INF') || CAMPAIGN.TY[y[0].ty].cost - CAMPAIGN.TY[x[0].ty].cost)[0]; if (!c || !CAMPAIGN.fix(C, c[1])) break; }      // repairs: the most valuable platoons first
      line.push({ id, k: FK, n: CAMPAIGN.BATTLES[id].n, win: L.win, draw: !!L.draw, v0, hit: L.hit || 0, kills: L.kills || L.sunk || 0 });
    }
    return { diff, line, wins: C.done.filter((d) => d[1]).length, ranks: [0, 1, 2, 3].map((l) => C.p.filter((p) => p.n && CAMPAIGN.level(p.xp) === l).length).join('/') };
  };
}
