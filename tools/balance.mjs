// Balance table: plays missions computer against computer on all processor cores at once.
// Usage: node tools/balance.mjs [games] [missions: all or 1,7,12] [easy|normal|hard or a list] [forces: suggested | mix | tests, or M1:6,INF:3]
//   mix   = the core force plus a different sensible pick of attachments each game (what a player might do). The normal way to balance.
//   tests = the core force with the free points spent on one kind of thing only, one line each: shows whether one answer beats all others.
// win = marginal victory or better. A draw counts as neither. see = share of games with an enemy in sight on turn 1; fight = the average first turn with a shot at an enemy
// in reach of your guns at the start of your turn; hq = share of your platoons that start inside the command range.
import { Worker, isMainThread, parentPort, workerData } from 'worker_threads';
import os from 'os';
import * as HX from './hex.js';
import fs from 'fs';
const rd = (f) => fs.readFileSync(new URL(f, import.meta.url), 'utf8');
const src = rd('../neon/missions.js').replace('export const ', 'const ') + '\n' + ['order_of_battle', 'events', 'landing', 'commander', 'tutorial_rules', 'game_rules'].map((f) => rd(`./${f}.js`)).join('\n');
const X = new Function('HX', src + '\nreturn { makeRules, MISSIONS, setupMission, coreOf, freeOf, priceOf };')(HX);
/* ways to spend the free points. The computer buys down the list, over and over, until nothing fits. At most three strikes */
const SWAP = { DK: { M1: 'CENT', M60: 'CENT', M3: 'M41', ITV: 'TOW', DRAG: 'TOW', M2: 'INF', AH1: 'INF', A10: 'BOAT', COPP: 'CLUS', RAAM: 'ENG', M163: 'M106' }, NO: { M1: 'NLEO', M60: 'M60M', M3: 'NM116', ITV: 'TOW', DRAG: 'TOW', M2: 'MAR', A10: 'F16', COPP: 'CLUS', RAAM: 'ENG', M163: 'AH1' } };
const TESTS = { tanks: ['M1', 'M60'], infantry: ['INF', 'M2'], missiles: ['ITV', 'DRAG'], guns: ['CLUS', 'COPP', 'M106'], air: ['AH1', 'A10', 'M163'], mines: ['ENG', 'RAAM', 'DRAG'], allround: ['M1', 'INF', 'CLUS', 'ENG', 'ITV', 'COPP', 'M60'] };
function spend(R, M, list) {
  const core = X.coreOf(M), sw = SWAP[M.nation] || {}, want = list.map((t) => sw[t] || t), out = []; let left = X.freeOf(R, M), n = 0, i = 0, miss = 0, strikes = 0;
  while (miss < want.length * 2 && n < 40) { const t = want[i++ % want.length], c = X.priceOf(R, t); if (c > left || (R.STRIKES[t] && strikes >= 3)) { miss++; continue; } miss = 0; n++; left -= c; if (R.STRIKES[t]) strikes++; out.push(t); }
  if (left >= 8) for (const t of [sw.M60 || 'M60', 'INF']) while (X.priceOf(R, t) <= left) { out.push(t); left -= X.priceOf(R, t); }
  return core.concat(out);
}
function mixPick(R, M, rand) { const l = Object.values(TESTS).slice(0, 6).flat(); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return spend(R, M, l); }
const terr = {}, terrOf = (m) => terr[m || ''] ||= JSON.parse(rd(m ? `./terr_cache_${m}.json` : './terr_cache.json'));

function play({ id, diff, force, g, seed0 }) {
  const M = X.MISSIONS.find((m) => m.id === id), board = M.map ? JSON.parse(rd(`../data/maps/${M.map}.json`)).board : null;
  Object.assign(HX.BOARD, { hx: (board || [160, 177])[0], hz: (board || [160, 177])[1] });
  let seed = seed0 + g * 7919; const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647); for (let i = 0; i < 5; i++) rand();
  const R = X.makeRules(HX, new Map(terrOf(M.map).map((t) => [t.r + ',' + t.c, { ...t, kind: t.k, woods: t.k === 'woods', forest: t.f }])), { random: rand });
  const list = force === 'suggested' ? null : force === 'mix' ? mixPick(R, M, rand) : TESTS[force] ? spend(R, M, TESTS[force]) : force.split(',').flatMap((x) => { const [t, n] = x.split(':'); return Array(+n || 1).fill(t); });
  X.setupMission(R, M, HX, diff, rand, list);
  const G = R.G, o = { id, diff, force, see: R.spotted('US').size > 0 ? 1 : 0, fight: 0, t: {} }, mine = R.alive('US').filter((u) => !u.ty.hq && !u.ty.air); o.hq = mine.filter((u) => R.inCommand(u)).length / mine.length; o.nUS = R.alive('US').length;
  let guard = 0;
  while (!G.over && guard++ < 40) {
    if (!o.fight) { const see = R.spotted('US'); if (R.alive('US').some((u) => R.canAttack(u) && [...see].some((e) => { const p = R.odds(u, e); return p && p.ev >= 0.15; }))) o.fight = G.turn; }
    R.aiTurnHeadless('US'); R.endSide(); if (G.over) break; R.aiTurnHeadless('SU'); R.endSide();
  }
  const s = R.score(); o.res = s.draw ? 'draw' : s.grade > 0 ? 'win' : 'loss'; o.grade = s.grade; o.pts = s.total; o.lost = s.lost / G.units.filter((u) => u.side === 'US').length; o.kills = s.kills / G.units.filter((u) => u.side === 'SU').length; o.held = s.held; o.fight ||= G.turn;
  for (const u of G.units) { const x = o.t[u.type] ||= [0, 0, 0]; x[0]++; x[1] += u.kc || 0; if (!u.alive) x[2]++; }      // per type: platoons, vehicles knocked out, platoons lost
  return o;
}
if (!isMainThread) { parentPort.on('message', (job) => { try { parentPort.postMessage(play(job)); } catch (e) { parentPort.postMessage({ ...job, err: e.stack }); } }); parentPort.postMessage(null); }
else {
  const N = +process.argv[2] || 40, ids = (process.argv[3] || 'all') === 'all' ? X.MISSIONS.filter((m) => m.type !== 'naval' && m.type !== 'tutorial').map((m) => m.id) : process.argv[3].split(',').map(Number);
  const diffs = (process.argv[4] || 'normal').split(','), arg = process.argv[5] || 'suggested', forces = arg === 'tests' ? Object.keys(TESTS) : arg.includes(':') ? [arg] : arg.split(','), seed0 = +process.env.SEED || 1000;
  const jobs = []; for (let g = 0; g < N; g++) for (const id of ids) for (const diff of diffs) for (const force of forces) jobs.push({ id, diff, force, g, seed0 });
  const out = [], t0 = Date.now(), nw = Math.min(os.cpus().length, jobs.length); let next = 0, live = nw;
  for (let i = 0; i < nw; i++) { const w = new Worker(new URL(import.meta.url)); w.on('message', (o) => { if (o) { if (o.err) { console.log(o.id, o.force, o.g, o.err); } else out.push(o); } if (next < jobs.length) w.postMessage(jobs[next++]); else { w.terminate(); if (!--live) report(); } }); }
  function report() {
    const avg = (a, f) => a.reduce((s, x) => s + f(x), 0) / (a.length || 1), pc = (x) => String(Math.round(x * 100)).padStart(4) + '%';
    for (const force of forces) for (const diff of diffs) {
      console.log(`\n${force} ${diff}, ${N} games each\nmission            win draw loss | lost  killed | see  fight   hq  platoons`); let all = 0;
      for (const id of ids) { const M = X.MISSIONS.find((m) => m.id === id), a = out.filter((o) => o.id === id && o.diff === diff && o.force === force), n = (r) => a.filter((o) => o.res === r).length / a.length; all += n('win');
        console.log(`${String(id).padStart(2)} ${(M.short + ' ' + (M.map || 'saale')).padEnd(15)}${pc(n('win'))}${pc(n('draw'))}${pc(n('loss'))} |${pc(avg(a, (o) => o.lost))}  ${pc(avg(a, (o) => o.kills))} |${pc(avg(a, (o) => o.see))}  ${avg(a, (o) => o.fight).toFixed(1)}  ${pc(avg(a, (o) => o.hq))}  ${avg(a, (o) => o.nUS).toFixed(0)}`); }
      console.log(`average win ${pc(all / ids.length)}`);
      if (process.env.TYPES) { const t = {}; for (const o of out.filter((o) => o.diff === diff && o.force === force)) for (const [k, v] of Object.entries(o.t)) { const x = t[k] ||= [0, 0, 0]; v.forEach((y, i) => (x[i] += y)); } console.log(Object.entries(t).sort((a, b) => b[1][1] / b[1][0] - a[1][1] / a[1][0]).map(([k, v]) => `${k} ${(v[1] / v[0]).toFixed(1)} kills, ${Math.round(v[2] / v[0] * 100)}% lost`).join(' | ')); }
    }
    console.log(`${out.length} games in ${((Date.now() - t0) / 1000).toFixed(0)}s`);
  }
}
