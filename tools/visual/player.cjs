// Plays a battle through the buttons, as a person would, and reads out the lesson cards. Needs a server on port 8123 like playthrough.cjs.
// node tools/visual/player.cjs <out> <query, e.g. m=7&camp=fight> <max turns> [browser store as JSON] [campaign battle id]
const { chromium } = require('playwright'); const fs = require('fs');
(async () => {
  const [out, q, maxT = '12', st = '{}', camp = ''] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
  const src = fs.readFileSync(__dirname + '/playthrough.cjs', 'utf8'), init = src.match(/await p\.addInitScript\(\(\) => \{([\s\S]*?)\n  \}\);/)[1];
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  p.on('pageerror', (e) => console.log('ERR', e.message)); p.on('console', (x) => { if (x.type() === 'error') console.log('C', x.text().slice(0, 200)); });
  await p.addInitScript(`(() => {${init}})()`);
  await p.route('**/mission-bridge.html*', async (r) => { const x = await r.fetch(), t = await x.text(), k = '  renderer.setRenderTarget(rtScene);\n  renderer.render(scene, camera);'; r.fulfill({ response: x, body: t.replace(k, '  if (window.__skip) return;\n' + k) }); });
  await p.goto('http://localhost:8123/index.html' + (camp ? '?camp=1' : '')); await p.waitForTimeout(1500);
  await p.evaluate((s) => { for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v); }, JSON.parse(st));
  if (camp) await p.evaluate((at) => { const C = JSON.parse(localStorage.getItem('af-campaign')); C.at = at; localStorage.setItem('af-campaign', JSON.stringify(C)); }, camp);
  console.log('lessons', await p.evaluate(() => localStorage.getItem('af-lessons')));
  await p.goto('http://localhost:8123/mission-bridge.html?pr=1&' + q); await p.waitForFunction(() => window.__lt && window.__lt.game && window.__lt.game.G && window.__lt.stats().frames > 1, null, { timeout: 60000 });
  await p.evaluate(() => { window.__virtual(); window.__skip = true; }); let n = 0;
  const tick = (k) => p.evaluate((k) => window.__tick(k, 33), k);
  const cap = async (tag) => { await p.evaluate(async () => { window.__skip = false; await window.__tick(1, 1); window.__skip = true; }); await p.screenshot({ path: `${out}/${String(n++).padStart(3, '0')}_${tag}.jpg`, type: 'jpeg', quality: 80 }); };
  const card = () => p.evaluate(() => { const e = document.getElementById('gLes'); return e.style.display === 'none' ? null : [window.__lt.game.G.turn, ...e.innerText.split('\n').filter(Boolean)].join(' | '); });
  const press = (sel) => p.evaluate((t) => { const x = [...document.querySelectorAll('#gLes button')].find((e) => e.textContent === t); if (x) x.click(); return !!x; }, sel);
  await tick(60); await p.evaluate(() => { const s = [...document.querySelectorAll('#gPlace button')].find((e) => e.textContent === 'Start'); if (s) s.click(); });
  await tick(30); await p.evaluate(() => { const m = document.querySelector('#gModal .alt'); if (m) m.click(); });
  const over = () => p.evaluate(() => window.__lt.game.S.phase === 'over' || !!window.__result);
  while (!(await over())) {
    for (let i = 0; i < 1500; i++) { if (await p.evaluate(() => { const g = window.__lt.game; return g.S.phase === 'player' && !g.S.busy || g.S.phase === 'over' || !!window.__result; })) break; await tick(10); if (i % 40 === 39) await cap('enemy'); }
    if (await over()) break; const turn = await p.evaluate(() => window.__lt.game.G.turn); if (turn > +maxT) break;
    let c = null; for (let i = 0; i < 14 && !(c = await card()); i++) await tick(10);
    if (c) { console.log(c); await tick(30); await cap('card' + turn); if (await press('Show me')) { await tick(30); console.log('  ', await card()); await cap('rest' + turn); await p.evaluate(() => document.querySelector('#gCard [data-c=rest]').click()); await tick(20); console.log('  ', await card()); await cap('rested' + turn); await press('Go on'); } else await press('Got it'); if (await card()) console.log('STILL OPEN'); } else { console.log(turn, '(no card)'); await cap('turn' + turn); }
    const ids = await p.evaluate(() => window.__lt.game.R.aiUnits('US').map((u) => u.id));
    for (const id of ids) {
      const plan = await p.evaluate((id) => { const g = window.__lt.game, u = g.G.units.find((x) => x.id === id); if (!u.alive || u.offboard || u.done || g.G.over) return []; g.select(u); return g.R.planUnit(u).map((a) => ({ kind: a.kind, r: a.r, c: a.c, t: a.t && a.t.id })); }, id);
      for (const a of plan) {
        await p.evaluate(([id, a]) => { const g = window.__lt.game, u = g.G.units.find((x) => x.id === id); if (!u.alive || u.done || g.G.over) return; if (g.S.sel !== u) g.select(u);
          if (a.kind === 'move') { if (!g.S.reach || !g.S.reach.best.has(a.r + ',' + a.c)) return; g.S.target = { r: a.r, c: a.c, path: g.R.pathTo(g.S.reach, a.r, a.c) }; g.command('move'); }
          else if (a.kind === 'fire') { const t = g.G.units.find((x) => x.id === a.t), o = t.alive && g.R.canAttack(u) && g.R.odds(u, t); if (!o) return; g.S.mode = 'attack'; g.S.aim = { t, o }; g.command('attack'); }
          else if (a.kind === 'dig') g.command('dig'); else if (a.kind === 'rest') g.command('rest'); }, [id, a]);
        for (let i = 0; i < 400; i++) { await tick(4); if (!(await p.evaluate(() => window.__lt.game.S.busy))) break; }
      }
    }
    await p.evaluate(() => { const g = window.__lt.game; if (g.S.phase === 'player') document.getElementById('gEnd').click(); }); await tick(10);
  }
  await tick(60); await cap('end'); console.log('done', JSON.stringify(await p.evaluate(() => [window.__result, localStorage.getItem('af-learned'), window.__lt.game.G.lesN]))); await b.close();
})();
