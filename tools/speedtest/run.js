/* SPEED TEST: plays set scenes by itself and measures every frame. Loaded at the end of the test copy made by tools/make_speedtest.py; never part of the game.
   Part 1 is the Saale valley (mission 1), part 2 the city of Hof (mission 18). Each part starts with a tap: Safari holds an embedded page
   to 30 pictures a second, and silent, until it is touched. The run survives the page load between the parts in sessionStorage. */
{
  const T = window.__st, L = window.__lt, g = L.game, raf = window.requestAnimationFrame.bind(window), sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));
  const PARTS = [{ m: 1, name: 'Saale valley' }, { m: 18, name: 'Hof' }];
  const run = T.load() || { id: 'r' + Date.now().toString(36), at: new Date().toISOString(), part: 0, scenes: [], loads: [], caps: [], notes: [] };
  const part = run.part, last = part === PARTS.length - 1;
  if (run.doing) { run.notes.push('page restarted by itself during: ' + run.doing); run.doing = ''; }
  run.loads.push({ m: PARTS[part].m, ms: Math.round(performance.now()) });
  run.dev = { ua: navigator.userAgent, w: innerWidth, h: innerHeight, dpr: devicePixelRatio, cores: navigator.hardwareConcurrency || 0, build: T.build };

  /* ---- where the results go: the page's own database, which Claude reads ---- */
  let db = null; const ready = (async () => { try { db = window.claude && window.claude.use ? await window.claude.use('db') : null; } catch (e) {} })();
  const send = async () => { T.save(run); await Promise.race([ready, sleep(12000)]); if (!db) return false; for (let i = 0; i < 3; i++) { try { await db.doc('runs/' + run.id).set(JSON.parse(JSON.stringify(run))); return true; } catch (e) { run.sendError = String(e && e.message || e).slice(0, 200); await sleep(1500); } } return false; };

  /* ---- screen ---- */
  const css = document.createElement('style'); css.textContent = `#st{position:fixed;inset:0;z-index:9999;touch-action:none;font:17px/1.4 -apple-system,system-ui,sans-serif;color:#23261f}
#st .card{position:absolute;left:16px;right:16px;bottom:calc(env(safe-area-inset-bottom) + 28px);max-width:420px;margin:0 auto;background:#f3ead0;border-radius:6px;padding:20px}
#st h1{font-size:24px;line-height:1.15;margin:0 0 8px}#st p{margin:0 0 14px}#st button{display:block;width:100%;min-height:52px;border:0;border-radius:4px;background:#3d4a2c;color:#fff;font:700 18px/1 inherit;font-family:inherit}
#st button.two{background:none;color:#3d4a2c;border:2px solid #3d4a2c;margin-top:10px}#st textarea{width:100%;height:70px;font-size:16px;margin-bottom:10px}
#st .pill{position:absolute;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom) + 18px);background:rgba(18,24,20,.85);color:#f3ead0;font-size:15px;padding:8px 14px;border-radius:4px;white-space:nowrap}`;
  document.head.append(css); const box = document.createElement('div'); box.id = 'st'; document.body.append(box);
  box.style.setProperty('opacity', '1', 'important'); box.style.setProperty('pointer-events', 'auto', 'important');      // the battle camera hides everything else on the page: without this the last card stayed hidden when the test ended in a close-up
  for (const e of ['pointerdown', 'pointermove', 'touchstart', 'wheel']) box.addEventListener(e, (x) => x.stopPropagation());      // touches never move the game's camera
  const card = (title, text, btn) => new Promise((ok) => { box.innerHTML = '<div class="card"><h1></h1><p></p><button id="stGo"></button></div>'; box.querySelector('h1').textContent = title; box.querySelector('p').textContent = text; const b = box.querySelector('button'); b.textContent = btn; b.onclick = ok; });
  const pill = (t) => { box.innerHTML = '<div class="pill"></div>'; box.firstChild.textContent = t; };

  /* ---- measuring ---- */
  let rec = null, hid = false; document.addEventListener('visibilitychange', () => { if (document.hidden) hid = true; });
  T.tick = (t, a, b) => { if (rec) { if (rec.t0) { rec.ms.push(t - rec.t0); rec.cpu.push(b - a); } rec.t0 = t; rec.cine += g.S && L.fxs.cine ? 1 : 0; const s = L.stats(); rec.calls = Math.max(rec.calls, s.calls); rec.tris = Math.max(rec.tris, s.tris); const q = T.q.get(); rec.pr = Math.min(rec.pr, q[0]); rec.trees = Math.min(rec.trees, q[1]); rec.more.push([...(T.more ? T.more() : []), Math.round(q[0] * 100), Math.round(b - a)]); } };
  const pick = (a, p) => a.length ? a[Math.min(a.length - 1, Math.floor(a.length * p))] : 0, r1 = (v) => Math.round(v * 10) / 10, sum = (a) => a.reduce((x, y) => x + y, 0);
  function sum1(R, name) {
    const what = []; const s = [...R.ms].sort((a, b) => a - b), c = [...R.cpu].sort((a, b) => a - b), total = sum(R.ms), sec = []; let n = 0, t = 0, mx = [];
    R.ms.forEach((m, i) => { n++; t += m; (R.more[i] || []).forEach((v, k) => { mx[k] = Math.max(mx[k] || 0, v); }); if (t >= 1000) { sec.push(Math.round(n * 1000 / t)); what.push(mx.join(' ')); n = 0; t = 0; mx = []; } });      // what: per second the most clouds, smoke pictures, close-up film, sharpness of the clouds x100, sharpness x100, script ms
    return { name, secs: r1(total / 1000), fps: r1(R.ms.length * 1000 / total), slowestSecond: sec.length ? Math.min(...sec) : 0, p50: r1(pick(s, 0.5)), p95: r1(pick(s, 0.95)), p99: r1(pick(s, 0.99)), worst: r1(s[s.length - 1] || 0), over34: s.filter((m) => m > 35).length, over50: s.filter((m) => m > 51).length, frames: s.length,
      cpu50: r1(pick(c, 0.5)), cpu95: r1(pick(c, 0.95)), calls: R.calls, tris: R.tris, sharp: R.pr, trees: r1(R.trees * 100), cine: r1(R.cine / Math.max(1, s.length)), wrecks: [...g.vis.values()].filter((v) => v.wreck).length, perSecond: sec, what, at: Math.round((Date.now() - run.t0) / 1000) };
  }
  const COST = window.__cost, SHORT = COST || T.short, total = COST ? 3 : SHORT ? 2 : 10;      // the cost version (tools/speedtest/cost.js): only the two battles, and what each part of a close-up costs

  async function scene(name, secs, setup) {
    run.doing = name; pill(`${run.scenes.length + (COST && part ? 2 : 1)} of ${total} · ${name}`); T.save(run);
    for (let tries = 0; ; tries++) {
      hid = false; T.q.reset(); if (tries === 0 || !setup.once) setup(); await sleep(setup.once ? 300 : 1500);        // the jump to a new view is not part of the reading
      T.q.reset(1); rec = { ms: [], cpu: [], t0: 0, calls: 0, tris: 0, cine: 0, more: [], pr: 9, trees: 9 }; await sleep(secs * 1000); const R = rec; rec = null;
      if (hid && tries < 2) { run.notes.push('left the page during: ' + name); while (document.hidden) await sleep(300); continue; }
      run.scenes.push({ part: PARTS[part].name, ...sum1(R, name) }); break;
    }
    run.doing = '';
  }
  const fly = (from, to, secs) => { L.flyTo(from, 0.01); setTimeout(() => L.flyTo(to, secs + 3), 250); };
  const view = (v, secs, turn = 0.7, dx = 0, dz = 0) => () => fly({ pitchOff: 0, ...v }, { pitchOff: 0, ...v, yaw: v.yaw + turn, tx: v.tx + dx, tz: v.tz + dz }, secs);

  /* ---- set pieces ---- */
  function gather() {                        // both sides face to face around the middle, so markers pile up and the fight starts at once
    const all = [...g.vis.values()].filter((v) => !v.u.offboard && !v.u.late && !v.u.ty.ship && !v.u.ty.air), us = all.filter((v) => v.u.side === 'US'), su = all.filter((v) => v.u.side === 'SU').slice(0, 24), h0 = g.hex.pointToHex(L.BX, L.BZ), free = [];
    for (let r = h0.r - 9; r <= h0.r + 9; r++) for (let c = h0.c - 9; c <= h0.c + 9; c++) { const t = g.terrAt(r, c); if (t && t.kind !== 'river') { const p = g.hex.hexCenter(r, c); free.push({ r, c, x: p.x, z: p.z, d: Math.hypot(p.x - L.BX, p.z - L.BZ) }); } }
    free.sort((a, b) => a.d - b.d); const mz = sum(us.map((v) => v.z)) / Math.max(1, us.length) > L.BZ ? 1 : -1, near = free.filter((f) => (f.z - L.BZ) * mz > 0), far = free.filter((f) => (f.z - L.BZ) * mz <= 0);
    const put = (v, f) => { if (!f) return; v.u.r = f.r; v.u.c = f.c; v.x = f.x; v.z = f.z; v.bermKey = ''; v.halt = v.easing = false; L.stage.placeVis(v); };
    us.forEach((v, i) => put(v, near[Math.floor(i * 1.3)])); su.forEach((v, i) => put(v, far[Math.floor(i * 1.3)]));
    g.R.remember('US'); for (const v of all) g.everSeen.add(v.u.id); g.refreshFog();
  }
  function burn() {                          // every second platoon in the picture is lost
    const all = [...g.vis.values()].filter((v) => !v.wreck && !v.u.offboard && !v.u.late && !v.u.ty.ship && !v.u.ty.air && !v.u.ty.foot && v.mem.length);
    all.forEach((v, i) => { if (i % 2) { v.u.alive = false; v.u.hp = 0; L.stage.makeWreck(v, true); } }); g.refreshFog();
  }
  const fight = () => { L.flyTo({ tx: L.BX, tz: L.BZ, dist: 90, pitchOff: 0 }, 0.6); T.fight(); }; fight.once = true;

  async function cost() {                    // the battle stops, one close-up stays on, and one part of the picture at a time is left out
    const { V, scan, stage } = COST, names = Object.keys(V), secs = 1.2; let ms = null, was = 0; const tick = T.tick; T.hold = true; pill('Next: what costs the most'); await sleep(4000);
    T.tick = (t) => { if (ms && was) ms.push(t - was); was = t; };
    const time = async (n) => { await sleep(350); ms = []; was = 0; await sleep(n * 1000); const s = ms.sort((a, b) => a - b); ms = null; const k = s.slice(Math.floor(s.length * 0.1), Math.ceil(s.length * 0.9)); return sum(k) / Math.max(1, k.length); };
    T.q.reset(); stage(); T.sh = true; T.n = 0; T.rep = 1; await sleep(3000); scan(); const one = await time(secs); T.rep = Math.max(2, Math.min(5, Math.ceil(45 / one))); run.cost = { one: r1(one), rep: T.rep, rows: [] }; let base = await time(secs), n = 0;
    for (const order of [names, [...names].reverse()]) for (const k of order) {      // twice, the second time backwards; the whole picture is timed between every two parts, so a phone getting warmer does not count against one of them
      pill(`3 of 3 · stutter is normal here · ${++n}/${names.length * 2}`); const back = V[k](), v = await time(secs); back(); const after = await time(secs * 0.6); run.cost.rows.push({ part: k, ms: r1(v / T.rep), all: r1((base + after) / 2 / T.rep) }); base = after;
    }
    T.rep = 0; T.tick = tick;
  }
  async function go() {
    let lock = null; try { lock = await navigator.wakeLock.request('screen'); } catch (e) {}      // keeps the screen on where the phone allows it
    if (!run.t0) run.t0 = Date.now(); run.wake = !!lock;
    pill('Checking the screen'); L.pause(); await sleep(200);
    run.caps.push(await new Promise((ok) => { const a = []; const f = (t) => { a.push(t); if (a.length < 50) raf(f); else ok(Math.round(49000 / (a[49] - a[0]))); }; raf(f); }));      // what the screen allows with nothing to draw: 30 means Low Power Mode
    L.resume(); const X = L.BX, Z = L.BZ, wide = { dist: 150, tx: X, tz: Z + 10, yaw: 1.75 };
    if (SHORT) {
      gather(); await scene(part ? 'City battle' : 'Valley battle', part ? 20 : 24, fight);
      if (COST && !part) { run.doing = 'cost'; await cost(); run.doing = ''; }
    } else if (part === 0) {
      await scene('Valley, wide', 7, view(wide, 7));
      await scene('Bridge, close', 7, view({ ...L.VIEWS.low, pitchOff: -0.08 }, 7, 0.9));
      gather(); await scene('Valley battle', 24, fight);
    } else {
      await scene('City, wide', 7, view(wide, 7));
      await scene('Whole city', 7, view({ ...wide, dist: 240 }, 7));
      await scene('City, close', 8, view({ dist: 16, tx: X, tz: Z, yaw: 1.05, pitchOff: -0.05 }, 8, 0.8, 14, 10));
      gather(); const mid = { dist: 62, tx: X, tz: Z, yaw: 1.75 };
      await scene('City, all units', 7, view(mid, 7, 0.4));
      burn(); await scene('City, burning wrecks', 7, view(mid, 7, 0.4));
      await scene('City, wide again', 7, view(wide, 7));
      await scene('City battle', 20, fight);
    }
    try { if (!SHORT) run.sound = g && window.__lt.snd ? { ...(run.sound || {}), ['part' + (part + 1)]: T.music() } : null; } catch (e) {}
    if (!last) { run.part++; pill('Saving'); await send(); T.save(run); T.next(PARTS[run.part].m); return; }
    run.done = true; run.took = Math.round((Date.now() - run.t0) / 1000); L.pause(); pill('Sending the results'); const ok = await send(); T.clear();
    const bad = run.scenes.filter((s) => s.slowestSecond < 29).length;
    box.innerHTML = '<div class="card"><h1></h1><p></p></div>'; const c = box.firstChild; c.querySelector('h1').textContent = ok ? 'Done. Claude has the results.' : 'Done. One more tap.';
    c.querySelector('p').textContent = (bad ? `${bad} of ${run.scenes.length} scenes fell below 29 pictures a second.` : `All ${run.scenes.length} scenes stayed at 30 pictures a second or better.`) + (ok ? '' : ' The results could not be sent. Copy them and paste them to Claude.');
    if (!ok) { const b = document.createElement('button'); b.textContent = 'Copy the results'; b.onclick = async () => { const t = JSON.stringify(run); try { await navigator.clipboard.writeText(t); b.textContent = 'Copied'; } catch (e) { const a = document.createElement('textarea'); a.value = t; c.insertBefore(a, b); a.select(); } }; c.append(b); }
    const again = document.createElement('button'); again.className = ok ? '' : 'two'; again.textContent = 'Run again on the warm phone'; again.onclick = () => T.next(PARTS[0].m); c.append(again);
    window.__stDone = run;
  }
  T.fail = (e) => { if (run.done) return; run.notes.push('error: ' + String(e).slice(0, 300)); send(); };
  window.addEventListener('error', (e) => T.fail(e.message)); window.addEventListener('unhandledrejection', (e) => T.fail(e.reason && e.reason.stack || e.reason));
  (part ? card('Halfway', SHORT ? 'Hof is next, half a minute.' : 'Hof is next, about one minute.', 'Go on') : card('Speed test', (COST ? 'Takes about two minutes and' : SHORT ? 'Takes about one minute and' : 'Takes about two minutes and') + ' plays by itself, with one more tap halfway. If the screen dims, tap it. Taps do not disturb the test.', 'Start')).then(go).catch((e) => { T.fail(e && e.stack || e); });
}
