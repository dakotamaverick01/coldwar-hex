// Plays whole wars (tools/war_rules.js), computer against computer in the battles, on all processor cores.
// Usage: node tools/sim_war.mjs [wars] [easy|normal|hard or a list] [first seed] [quick]
// quick: your battles are rolled too (60% wins), thousands of wars in seconds, to check the calendar, the points and the endings.
import { Worker, isMainThread, parentPort, workerData } from 'worker_threads';
import os from 'os'; import fs from 'fs'; import * as HX from './hex.js';
const [N, diffs, seed0, quick] = isMainThread ? [+process.argv[2] || 4, (process.argv[3] || 'normal').split(','), +process.argv[4] || 1000, process.argv[5] === 'quick'] : workerData;
const rd = (f) => fs.readFileSync(new URL(f, import.meta.url), 'utf8');
if (isMainThread) {
  const jobs = [], out = []; for (let g = 0; g < N; g++) for (const d of diffs) jobs.push([d, g]);
  if (quick) { const play = make(); for (const j of jobs) out.push(play(...j)); report(out); }
  else { const nw = Math.min(os.cpus().length, jobs.length); let live = nw; for (let i = 0; i < nw; i++) { const w = new Worker(new URL(import.meta.url), { workerData: [N, diffs, seed0, quick] }); w.on('message', (o) => { if (o) { if (o.err) console.log(o.err); else out.push(o); } if (jobs.length) w.postMessage(jobs.shift()); else { w.terminate(); if (!--live) report(out); } }); } }
} else { const play = make(); parentPort.on('message', (j) => { try { parentPort.postMessage(play(...j)); } catch (e) { parentPort.postMessage({ err: e.stack }); } }); parentPort.postMessage(null); }
function report(out) {
  const av = (l, f) => (l.reduce((s, x) => s + f(x), 0) / (l.length || 1));
  for (const d of diffs) {
    const a = out.filter((o) => o.diff === d), all = a.flatMap((o) => o.log); if (!a.length) continue; const by = {}; for (const l of all) (by[l.id] ||= []).push(l);
    console.log(`\n${d}, ${a.length} wars. You won ${(av(all.filter((l) => l.you), (l) => +l.win) * 100).toFixed(0)}%, officers ${(av(all.filter((l) => !l.you), (l) => +l.win) * 100).toFixed(0)}%. Places held ${av(a, (o) => o.held).toFixed(1)} (${a.map((o) => o.held).sort((x, y) => x - y).filter((_, i) => i % Math.ceil(a.length / 20) === 0).join(' ')}). Endings ${JSON.stringify(a.reduce((s, o) => ((s[o.end] = (s[o.end] || 0) + 1), s), {}))}`);
    console.log('repair points left by day', [2, 4, 6, 8, 10, 12, 13].map((r) => av(a, (o) => o.pts[r] || 0).toFixed(0)).join(' '), '| vehicles running', ['hof', 'baltic', 'norway'].map((c) => c + ' ' + [2, 5, 8, 11, 13].map((r) => (av(a, (o) => o.fit[r][c]) * 100).toFixed(0)).join('/')).join(', '), '| offers', av(a, (o) => o.offers).toFixed(1));
    if (!quick) for (const [id, l] of Object.entries(by).sort((x, y) => x[1][0].r - y[1][0].r)) { const y = l.filter((x) => x.you); if (y.length) console.log(id.padEnd(4), 'day', y[0].day, 'yours', String(y.length).padStart(2), `won ${(av(y, (x) => +x.win) * 100).toFixed(0)}%`.padEnd(9), 'foe', av(y, (x) => x.foe).toFixed(2), 'lost', av(y, (x) => x.hit).toFixed(0), 'broken', (av(y, (x) => x.part) * 100).toFixed(0) + '%'); }
    if (!quick) for (const o of a) console.log(o.held, o.end, o.log.map((l) => (l.you ? '*' : '') + l.id + (l.draw ? '=' : l.win ? '+' : '-')).join(' '));
  }
}
function make() {
  const src = rd('../neon/missions.js').replace('export const ', 'const ') + '\n' + ['order_of_battle', 'landing', 'commander', 'tutorial_rules', 'events', 'naval_rules', 'game_rules', 'campaign_rules', 'war_rules'].map((f) => rd(`./${f}.js`)).join('\n');
  const { makeRules, makeNaval, setupMission, CAMPAIGN, WAR, priceOf } = new Function('HX', src + '\nreturn { makeRules, makeNaval, setupMission, CAMPAIGN, WAR, priceOf };')(HX), P = makeRules(HX, new Map());
  const SHOP = { hof: ['M1', 'M60', 'INF', 'M2', 'ITV', 'DRAG', 'CLUS', 'COPP', 'AH1', 'A10', 'ENG', 'M106'], baltic: ['CENT', 'INF', 'TOW', 'CLUS', 'ENG', 'M106'], norway: ['NLEO', 'M60M', 'INF', 'MAR', 'TOW', 'CLUS', 'ENG', 'F16'] };
  const terr = {}, terrOf = (m) => terr[m || ''] ||= JSON.parse(rd(m ? `./terr_cache_${m}.json` : './terr_cache.json'));
  const battle = (C, diff, rand) => {
    const sea = CAMPAIGN.atSea(C), ids = []; let left = CAMPAIGN.loanPts(C);
    if (!sea) for (let i = 0; i < 40 && left > 4; i++) { const l = SHOP[C.ch || 'hof'], t = l[Math.floor(rand() * l.length)], c = priceOf(P, t); if (c <= left && !(P.STRIKES[t] && ids.filter((x) => P.STRIKES[x]).length > 1)) { ids.push(t); left -= c; } }
    C.loan = { at: C.at, ids }; const M = CAMPAIGN.missionOf(C); Object.assign(HX.BOARD, { hx: 160, hz: 177 }); if (M.map) { const b = JSON.parse(rd(`../data/maps/${M.map}.json`)).board; if (b) Object.assign(HX.BOARD, { hx: b[0], hz: b[1] }); }
    const TERR = new Map(terrOf(M.map).map((t) => [t.r + ',' + t.c, { ...t, kind: t.k, woods: t.k === 'woods', forest: t.f }])), R = (sea ? makeNaval : makeRules)(HX, TERR, { random: rand });
    if (sea) R.setup(M, diff); else { setupMission(R, M, HX, diff, rand, CAMPAIGN.force(C)); CAMPAIGN.man(C, R.G); }
    let n = 0; while (!R.G.over && n++ < 40) { R.aiTurnHeadless('US'); R.endSide(); if (R.G.over) break; R.aiTurnHeadless('SU'); R.endSide(); }
    return { L: CAMPAIGN.settle(C, R.G, R.score()), foe: M.foe ? M.foe[1] : 1 };
  };
  const roll = (C, rand) => {                // quick: your battle by dice, a bit better than an officer
    const id = C.at, win = rand() < 0.6, sea = CAMPAIGN.atSea(C); let hit = 0; if (sea) { C.sea.sunk = win ? [0, 2, 4, 5, 7] : [1]; C.sea.boats = win ? 5 : 2; C.sea.names = []; }
    else for (const i of CAMPAIGN.picked(C)) { const p = C.p[i]; let ko = 0; for (let k = 0; k < p.n; k++) if (rand() < (win ? 0.3 : 0.45)) ko++; hit += ko; p.n -= win ? Math.floor(ko / 2) : ko; p.xp += 2; }
    if (id === 'nc') C.no.esc = win ? 1 : 5; C.pts += win ? 45 : 15; C.done.push([id, win, '']); C.last = { id, win, hit, part: win ? 0.6 : 0.4 }; CAMPAIGN.next(C, win); C.last.nx = C.nx; return { L: C.last, foe: 1 };
  };
  return (diff, g) => {
    let seed = seed0 + g * 7919; const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647); for (let i = 0; i < 5; i++) rand();
    const W = WAR.fresh(diff, rand), log = [], pts = {}, fit = {}; let offers = 0, rounds = 0;
    while (W.r < WAR.LAST) {
      if (!W.today.length) throw Error('nothing to do on day ' + W.r); offers += W.today.length; rounds++;
      const o = W.today.map((x) => [x.must ? WAR.odds(W, x) : 5, rand(), x]).sort((a, b) => a[0] - b[0] || a[1] - b[1])[0][2], C = WAR.choose(W, o.id); C.pts = W.pts;
      const oth = WAR.others(W); if (oth.length && W.pts > 45) { WAR.sendHelp(W, oth[0].id); C.pts = W.pts; }
      const B = quick ? roll(C, rand) : battle(C, diff, rand); WAR.settled(W, C, B.L); Object.assign(W.log[W.log.length - 1], { foe: B.foe, hit: B.L.hit || 0, part: B.L.part || 0 }); WAR.night(W, rand); if (W.ask) WAR.answer(W, Math.floor(rand() * WAR.ASK[W.ask].opts.length));
      for (;;) { const c = Object.values(W.c).flatMap((C) => C.p.map((p, i) => [p, i, C])).filter(([p]) => !p.away && p.n < CAMPAIGN.full(p) && CAMPAIGN.fixCost(p) <= W.pts).sort((x, y) => (y[2].p.length > 0) - (x[2].p.length > 0) || CAMPAIGN.fit(x[2]) - CAMPAIGN.fit(y[2]))[0]; if (!c) break; c[2].pts = W.pts; if (!CAMPAIGN.fix(c[2], c[1])) break; W.pts = c[2].pts; }
      pts[W.r] = W.pts; fit[W.r] = Object.fromEntries(Object.entries(W.c).map(([k, C]) => [k, CAMPAIGN.fit(C)])); JSON.parse(JSON.stringify(W)); WAR.dawn(W, rand);
    }
    return { diff, log: W.log.map((l) => ({ ...l, day: WAR.dayOf(l.r) })), held: WAR.heldOf(W)[0], end: WAR.ending(W), pts, fit, offers: offers / rounds };
  };
}
