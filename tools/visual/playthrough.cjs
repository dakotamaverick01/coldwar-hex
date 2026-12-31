// Automated playthrough with a virtual clock, so slow test machines still see true timing.
// Q='&pick=012&d=easy' adds to the address (pick = the answers to the questions), EVENTS=1 takes a picture of every event.
// node playthrough.js <out dir> <mission> <seconds between frames> <max virtual seconds> [campaign battle id, see BATTLES in tools/campaign_rules.js] [what else the saved campaign holds, as JSON]
const { chromium } = require('playwright'); const fs = require('fs');
(async () => {
  const [out, m = '1', every = '5', max = '400', camp = '', more = '{}'] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  let errs = 0; p.on('pageerror', (e) => { errs++; console.log('ERR', e.message); }); p.on('console', (x) => { if (x.type() === 'error') { errs++; console.log('C', x.text().slice(0, 300)); } });
  await p.addInitScript(() => {
    const rNow = performance.now.bind(performance), rTO = window.setTimeout.bind(window), rRAF = window.requestAnimationFrame.bind(window), rCT = window.clearTimeout.bind(window);
    let on = false, T = 0, id = 1e6, timers = [], rafs = []; window.__skip = false;
    performance.now = () => (on ? T : rNow());
    window.setTimeout = (f, ms = 0, ...a) => { if (!on) return rTO(f, ms, ...a); timers.push({ id: ++id, t: T + ms, f: () => f(...a) }); return id; };
    window.clearTimeout = (i) => { timers = timers.filter((x) => x.id !== i); rCT(i); };
    window.requestAnimationFrame = (f) => { if (!on) return rRAF(f); rafs.push(f); return ++id; };
    window.__virtual = () => { T = rNow(); on = true; };
    window.__tick = async (n, ms) => { for (let i = 0; i < n; i++) { T += ms; const due = timers.filter((x) => x.t <= T).sort((x, y) => x.t - y.t); timers = timers.filter((x) => x.t > T); for (const d of due) { d.f(); await 0; } const q = rafs; rafs = []; for (const f of q) f(T); await new Promise((r) => rTO(r, 0)); } return T; };
  });
  await p.route('**/mission-bridge.html*', async (r) => { const x = await r.fetch(), t = await x.text(), k = '  renderer.setRenderTarget(rtScene);\n  renderer.render(scene, camera);'; if (!t.includes(k)) throw Error('hook'); r.fulfill({ response: x, body: t.replace(k, '  if (window.__skip) return;\n' + k) }); });
  if (camp) {      // a fresh campaign, moved on to this battle
    const ch = /^b[a-d]$/.test(camp) ? 'baltic' : /^n[a-d]$/.test(camp) ? 'norway' : 'hof', key = ch === 'hof' ? 'af-campaign' : 'af-campaign-' + ch;
    await p.goto('http://localhost:8123/data/places.json'); await p.evaluate((ch) => localStorage.setItem('af-chapter', ch), ch); await p.goto('http://localhost:8123/index.html?camp=1', { timeout: 60000 }); await p.waitForFunction((k) => localStorage.getItem(k), key, { timeout: 60000 });
    await p.evaluate(([at, key, more]) => { const C = Object.assign(JSON.parse(localStorage.getItem(key)), { at }, JSON.parse(more)); localStorage.setItem(key, JSON.stringify(C)); }, [camp, key, more]);
  }
  await p.goto(`http://localhost:8123/mission-bridge.html?m=${m}&auto=1&pr=1${process.env.Q || ''}${camp ? '&camp=fight' : ''}`, { timeout: 60000 });
  await p.waitForFunction(() => window.__lt && window.__lt.game && window.__lt.game.G && window.__lt.stats().frames > 1, null, { timeout: 60000 });
  await p.evaluate(() => { window.__virtual(); window.__skip = true; }); await p.waitForTimeout(400);
  let t = 0, last = 0, slow = 0, n = 0, dense = [], kills = 0; const cap = async (tag) => { await p.evaluate(async () => { window.__skip = false; await window.__tick(1, 1); window.__skip = true; }); await p.screenshot({ path: `${out}/${String(n++).padStart(3, '0')}_${tag}_${t.toFixed(1)}.jpg`, type: 'jpeg', quality: 85 }); };
  while (t < +max) {
    const s = await p.evaluate(async () => { await window.__tick(6, 33); const L = window.__lt; return { slow: L.fxs.slowUntil, dist: L.cam.dist, over: L.game.S.phase === 'over' || !!window.__result, turn: L.game.G.turn, ask: !!document.getElementById('gAsk'), say: (document.getElementById('gBanner') || { style: {} }).style.opacity === '1' ? document.getElementById('gBanner').textContent : '' }; }); t += 0.2;
    if (process.env.EVENTS) { const k = s.ask ? 'ask' : /^(Engineers|Boone|Katrin|Operations|Battalion|Scouts|Bridge down|New goal|\d+ people|\d+ more|One more)/.test(s.say) ? s.say : ''; if (k && k !== cap.k) { console.log(n, t.toFixed(1), 'turn', s.turn, k); dense.push(t + 0.9); dense.sort((a, b) => a - b); } cap.k = k; }      // a picture of everything that happens
    if (s.slow !== slow) { slow = s.slow; if (kills++ < 3) dense = [0, 0.4, 0.8, 1.4, 2.0, 2.6].map((d) => t + d); }
    if (dense.length && t >= dense[0] - 0.01) { dense.shift(); await cap('kill' + kills); }
    else if (t - last >= +every) { last = t; await cap('t' + s.turn); }
    if (s.over) { await cap('end'); break; }
  }
  if (!camp && process.env.EVENTS) { await p.evaluate(() => window.__tick(120, 33)); await cap('result'); console.log(await p.evaluate(() => document.querySelector('.scr.end .paper').innerText.slice(0, 900))); }
  if (camp) { await p.evaluate(() => window.__tick(120, 33)); await cap('result'); console.log(await p.evaluate(() => { const C = JSON.parse(localStorage.getItem(((k) => (k && k !== 'hof' ? 'af-campaign-' + k : 'af-campaign'))(localStorage.getItem('af-chapter')))); return JSON.stringify({ at: C.at, done: C.done, sea: C.sea, no: C.no, last: { ...C.last, plan: 0 }, pts: C.pts, p: C.p.map((q) => q.ty + q.n + '/' + q.xp).join(' ') }); })); }
  console.log('mission', m, 'virtual seconds', Math.round(t), 'frames', n, 'kills', kills, 'errors', errs); await b.close();
})();
