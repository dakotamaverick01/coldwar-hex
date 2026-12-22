// Records a computer-played battle, or films a recording, on a virtual clock (slow test machines still see true timing).
// node film_shoot.cjs record <mission> <out.json> [seed]
// node film_shoot.cjs film <rec.json> <out dir> [fps=24] [every Nth frame=1] [scenes, e.g. 0,2 = only these picks, e24 = event 24, t = with title and closing, or just title or closing] [pixel ratio=1]
// Needs: python3 -m http.server 8123 in the repo folder. Film mode also writes sound.json: every sound with its time, loudness and side.
const { chromium } = require('playwright'); const fs = require('fs');
(async () => {
  const [mode, src, out, a = '', b = '1', scenes = '', ratio = '1'] = process.argv.slice(2), film = mode === 'film', data = film ? JSON.parse(fs.readFileSync(src)) : null, m = film ? data.m : src;
  const br = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await br.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: +ratio, isMobile: true, hasTouch: true });
  p.on('pageerror', (e) => console.log('ERR', e.message, (e.stack || '').split('\n')[1])); p.on('console', (x) => { if (x.type() === 'error') console.log('C', x.text().slice(0, 400)); });
  await p.addInitScript((seed) => {
    const rNow = performance.now.bind(performance), rTO = window.setTimeout.bind(window), rRAF = window.requestAnimationFrame.bind(window), rCT = window.clearTimeout.bind(window);
    if (seed) { let s = seed; Math.random = () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
    let on = false, T = 0, id = 1e6, timers = [], rafs = []; window.__skip = false; window.__snd = [];
    performance.now = () => (on ? T : rNow());
    window.setTimeout = (f, ms = 0, ...a) => { if (!on) return rTO(f, ms, ...a); timers.push({ id: ++id, t: T + ms, f: () => f(...a) }); return id; };
    window.clearTimeout = (i) => { timers = timers.filter((x) => x.id !== i); rCT(i); };
    window.requestAnimationFrame = (f) => { if (!on) return rRAF(f); rafs.push(f); return ++id; };
    window.__virtual = () => { T = rNow(); on = true; };
    window.__tick = async (n, ms) => { for (let i = 0; i < n; i++) { T += ms; const due = timers.filter((x) => x.t <= T).sort((x, y) => x.t - y.t); timers = timers.filter((x) => x.t > T); for (const d of due) { d.f(); await 0; } const q = rafs; rafs = []; for (const f of q) f(T); await new Promise((r) => rTO(r, 0)); } return T; };
  }, film ? 7 : +a || 0);
  await p.route('**/mission-bridge.html*', async (r) => {
    const x = await r.fetch(); let t = await x.text(); const rp = (k, v) => { if (!t.includes(k)) throw Error('hook ' + k); t = t.replace(k, v); };
    rp('  renderer.setRenderTarget(rtScene);\n  renderer.render(scene, camera);', '  if (window.__skip) return;\n  renderer.setRenderTarget(rtScene);\n  renderer.render(scene, camera);');
    rp("    if (!ctx || !on || !buf[name] || ctx.state !== 'running') return;\n", "    { const y = height(x, z), d = camera.position.distanceTo(p.set(x, y, z)); p.project(camera); window.__snd.push({ t: performance.now() + Math.min(300, d / 0.7), n: name, v: vol / (1 + Math.pow(d / 70, 1.5)), r: rate, f: Math.max(700, 16000 * Math.exp(-d / 95)), p: Math.max(-0.8, Math.min(0.8, p.x * 0.7)) }); return; }\n");
    rp("      if (!ctx || !on || ctx.state !== 'running') return; const t = ctx.currentTime, b =", "      window.__snd.push({ t: performance.now() + 150, n: 'r_' + k + (1 + Math.floor(Math.random() * RADIO[k])), v: 0.55, r: 1, f: 16000, p: 0 }); return; const t = ctx.currentTime, b =");
    rp("      if (!ctx) return; let near = 0, rotor = 0;", "      let near = 0, rotor = 0;");
    rp("birds: (1 - U.uRainy.value) * 0.28 }, t = ctx.currentTime;", "birds: (1 - U.uRainy.value) * 0.28 }; window.__loop = w; return; const t = ctx.currentTime;");
    r.fulfill({ response: x, body: t });
  });
  await p.goto(`http://localhost:8123/mission-bridge.html?m=${m}&pr=${ratio}` + (film ? '' : '&auto=1&cine=0&speed=8'), { timeout: 90000 });
  await p.waitForFunction(() => window.__lt && window.__lt.game && window.__lt.game.G && window.__lt.stats().frames > 1, null, { timeout: 90000 });
  await p.evaluate(() => { window.__virtual(); window.__skip = true; }); await p.waitForTimeout(400);
  if (!film) {
    for (let t = 0; t < 4000; t += 2) { const o = await p.evaluate(async () => { await window.__tick(40, 50); return window.__lt.game.S.phase === 'over'; }); if (o) break; }
    const d = await p.evaluate(() => { const F = window.__lt.film; return { d: F.data, pick: F.pick(5).map((e) => [F.data.events.indexOf(e), e.turn, e.kind, F.headline(e), e.a && e.a.type, e.b.type, e.react, e.dmg, e.killed, e.back && e.back.dmg, F.worth(e, 1).toFixed(1)].join(' ')) }; });
    fs.writeFileSync(out, JSON.stringify(d.d)); console.log(d.d.events.length, 'events', d.d.losses.length, 'losses', JSON.stringify(d.d.end)); console.log(d.pick.join('\n'));
  } else {
    fs.mkdirSync(out, { recursive: true }); const fps = +a || 24, every = +b; let n = 0, saved = 0, loops = [], cuts = '';
    await p.evaluate(([d, s]) => { const F = window.__lt.film; F.load(d); const all = F.pick(5); window.__filmDone = false; window.__t0 = performance.now(); window.__snd.length = 0; const ev = s && s.split(',').map((i) => (i[0] === 'e' ? d.events[+i.slice(1)] : i === 't' ? null : all[+i])); F.play(s === 'title' || s === 'closing' ? [] : ev ? ev.filter(Boolean) : null, s === 'title' || s === 'closing' ? s : !!ev && !s.includes('t')); }, [data, scenes]);
    const t0 = Date.now(); for (;;) {
      const see = n % every === 0, o = await p.evaluate(async ([see, ms]) => { window.__skip = true; if (ms > 25) await window.__tick(1, ms / 2); window.__skip = !see; await window.__tick(1, ms > 25 ? ms / 2 : ms); return { done: window.__filmDone, l: window.__loop }; }, [see, 1000 / fps]); if (o.done || n > fps * 200) break;
      loops.push(o.l); if (see) { await p.screenshot({ path: `${out}/f${String(saved++).padStart(5, '0')}.jpg`, type: 'jpeg', quality: 92 }); } n++; if (n % 240 === 0) console.log(n, 'frames', Math.round((Date.now() - t0) / 1000), 's');
    }
    fs.writeFileSync(out + '/sound.json', JSON.stringify({ fps, n, loops, snd: await p.evaluate(() => window.__snd.map((s) => ({ ...s, t: (s.t - window.__t0) / 1000 }))) })); console.log('done', n, 'frames', (n / fps).toFixed(1), 's, took', Math.round((Date.now() - t0) / 1000));
  }
  await br.close();
})();
