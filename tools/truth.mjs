// Truth check of the first turn: do the opening cards tell what is really there, and does everybody start with an HQ and a truck in reach?
// Usage: node tools/truth.mjs [starts per mission] [mission id or all] [easy|normal|hard]      prints one block per mission, problems marked with !!
import * as HX from './hex.js'; import fs from 'fs';
const sim = fs.readFileSync(new URL('./sim.mjs', import.meta.url), 'utf8').split('\n'), line = (k) => sim.find((l) => l.startsWith(k)).replaceAll('import.meta.url', 'U');
const load = new Function('fs', 'U', [line('const neon'), line('const src'), line('const { makeRules')].join('\n') + '\nreturn { makeRules, MISSIONS, setupMission };'), { makeRules, MISSIONS, setupMission } = load(fs, import.meta.url);
const N = +process.argv[2] || 8, which = process.argv[3] || 'all', diff = process.argv[4] || 'normal'; let seed = 1; const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const KIND = [[/missile/i, (u) => u.ty.cls === 'at'], [/tank/i, (u) => u.ty.cls === 'tank'], [/BMP|infantry|paratroop/i, (u) => u.ty.inf || u.ty.foot], [/truck|convoy|fuel/i, (u) => u.ty.truck || u.ty.body === 'truck' || u.ty.civ]], pc = (x, n) => Math.round(x / n * 100) + '%';
for (const M of MISSIONS.filter((m) => m.type !== 'naval' && !m.tut && (which === 'all' || which.split(',').includes(String(m.id))))) {
  const b = M.map ? JSON.parse(fs.readFileSync(new URL(`../data/maps/${M.map}.json`, import.meta.url))).board : [160, 177]; Object.assign(HX.BOARD, { hx: (b || [160, 177])[0], hz: (b || [160, 177])[1] });
  const terr = JSON.parse(fs.readFileSync(new URL(M.map ? `./terr_cache_${M.map}.json` : './terr_cache.json', import.meta.url))), T = { n: 0, hq: 0, sup: 0, shot: 0, best: 0, seen: 0, by: {}, signs: {} };
  for (let g = 0; g < N; g++) {
    seed = 1000 + g * 7919; const R = makeRules(HX, new Map(terr.map((t) => [t.r + ',' + t.c, { ...t, kind: t.k, woods: t.k === 'woods', forest: t.f }])), { random: rand }); setupMission(R, M, HX, diff, rand, null);
    const us = R.alive('US').filter((u) => !u.ty.air && !u.offboard), seen = [...R.spotted('US')].filter((e) => e.alive), men = us.filter((u) => !u.ty.hq && !u.ty.civ && !u.ty.truck);
    T.n += men.length; T.hq += men.filter((u) => !R.inCommand(u)).length; T.sup += men.filter((u) => u.ty.ammo && !R.supplyFor(u)).length; T.seen += seen.length; let best = 0, k = 0;
    for (const u of R.alive('US')) { const p = Math.max(0, ...seen.map((e) => (R.canAttack(u) && R.odds(u, e) || { p: 0 }).p)); if (p >= 0.15) k++; if (p > best) best = p; } T.best += best; if (k) T.shot++; for (const e of seen) T.by[e.ty.short] = (T.by[e.ty.short] || 0) + 1;
    for (const q of M.hello || []) for (const [t, r, c, red] of q.signs || []) { if (!red || typeof q.at !== 'object') continue; const f = KIND.find((x) => x[0].test(t)), near = (l) => l.some((e) => typeof r === 'string' ? e.ty.cls === r : (!f || f[1](e)) && R.dist(e, { r, c }) <= 2), s = T.signs[t + ` (${r},${c})`] ||= [0, 0]; if (near(seen)) s[0]++; if (near(R.alive('SU'))) s[1]++; }
  }
  console.log(`\n== ${M.id} ${M.title} (${M.type}${M.nation ? ', ' + M.nation : ''})  without HQ ${pc(T.hq, T.n)}${T.hq / T.n > 0.2 ? ' !!' : ''}, without truck ${pc(T.sup, T.n)}${T.sup / T.n > 0.35 ? ' !!' : ''} of ${(T.n / N).toFixed(0)}; enemies seen ${(T.seen / N).toFixed(1)} ${Object.entries(T.by).map(([a, n]) => a + ' ' + (n / N).toFixed(1)).join(', ')}; starts with a shot ${T.shot}/${N}, best ${pc(T.best, N)}`);
  for (const q of M.hello || []) console.log(`   [${q.title}] ${q.text}`); for (const [t, [s, a]] of Object.entries(T.signs)) console.log(`   sign "${t}": there ${a}/${N}, known to you ${s}/${N}${s < N ? ' !!' : ''}`);
}
