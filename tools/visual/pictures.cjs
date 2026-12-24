// Menu and campaign pictures, all shot in the game itself. The shot list is tools/visual/pictures.json.
//   python3 -m http.server 8123 &          (in the repo folder)
//   node tools/visual/pictures.cjs <out folder> [names, comma separated, or all] [scale, 0.4 for a quick look]
// One shot: { m: mission, w, h: size in CSS pixels, eye: [x, height above ground, z], look: [x, height, z], tilt: degrees further down (lifts the subject above the text), fov, put: [[side, type, x, z, yaw, height, [[dx, dz, turn] per vehicle, the rest hidden]]], wreck: how many of the put entries, from the last, are burning wrecks, breach: [[x, z]], props: [[name in neon/yard.js, x, z, yaw]] }
// Written as PNG at twice that size; then: cwebp -q 82 for assets/menu (780 x 1688), 720 x 480 jpg for assets/campaign.
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const [, , out, want = 'all', scale = '1', file] = process.argv, S = +scale, ALL = JSON.parse(fs.readFileSync(file || path.join(__dirname, 'pictures.json'), 'utf8'));
(async () => {
  fs.mkdirSync(out, { recursive: true }); const names = Object.keys(ALL).filter((n) => want === 'all' || want.split(',').includes(n)), by = {};
  for (const n of names) (by[ALL[n].m] = by[ALL[n].m] || []).push(n);
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (const m of Object.keys(by)) {
    const p = await b.newPage({ viewport: { width: 72, height: 48 }, deviceScaleFactor: 2 }); p.on('pageerror', (e) => console.log('ERR', m, e.message)); p.on('console', (e) => { if (e.text().startsWith('PIC') || e.text().startsWith('airfield')) console.log(e.text()); });
    await p.route('**/mission-bridge.html*', async (r) => { const x = await r.fetch(), t = await x.text(), hook = '  renderer.setRenderTarget(rtScene);\n  renderer.render(scene, camera);'; if (!t.includes(hook)) throw Error('render line moved');
      r.fulfill({ response: x, body: t.replace(hook, '  if (window.__cam) window.__cam();\n' + hook).replace('function tickOutlines() {', 'function tickOutlines() { if (window.__cam) { for (const s of outSets.values()) s.mask.visible = s.line.visible = false; return; }').replace('window.__lt = { U,', 'window.__sc = scene; window.__T = THREE; window.__c = camera; window.__lt = { U,').replace('window.__lt.game = {', 'window.__mat = UMV; window.__breach = typeof breachFence !== "undefined" ? breachFence : null; window.__lt.game = {') }); });
    await p.goto(`http://localhost:8123/mission-bridge.html?pr=2&d=normal&m=${m}`, { timeout: 60000 });
    await p.waitForFunction(() => window.__lt && __lt.pause && __lt.game && __lt.game.vis.size && __lt.stats().frames > 1, null, { timeout: 90000 });
    await p.addStyleTag({ content: 'body *:not(canvas):not(:has(canvas)){visibility:hidden!important}' });
    await p.evaluate(() => { const L = __lt; L.pause(); L.setGrid(false); window.__step = async (n) => { L.resume(); const f = L.stats().frames; while (L.stats().frames < f + n) await new Promise((r) => requestAnimationFrame(r)); L.pause(); };
      __sc.traverse((o) => { if (o.renderOrder === 5 || o.renderOrder === 2 || o.renderOrder === 6) Object.defineProperty(o, 'visible', { configurable: true, get: () => false, set() {} }); }); });
    for (const n of by[m]) { const c = ALL[n];
      await p.setViewportSize({ width: Math.round(c.w / 6), height: Math.round(c.h / 6) });
      await p.evaluate(async (c) => { const L = __lt, g = L.game, Y = (q) => [q[0], L.standY(q[0], q[2]) + q[1], q[2]], e = Y(c.eye), k = Y(c.look), F = c.fov || 35;
        for (const [x, z] of c.breach || []) __breach(x, z);
        const used = new Set(), set = [];
        for (const [side, ty, x, z, yaw, up, at] of c.put || []) { let v = [...g.vis.values()].find((v) => v.u.side === side && v.u.type === ty && !used.has(v) && !v.wreck); if (!v) { console.log('PIC no ' + side + ' ' + ty); continue; } used.add(v); set.push([v, x, z, yaw, up, at]); }
        for (const v of g.vis.values()) if (!used.has(v)) v.group.position.y = -999;
        if (c.props) { const Y0 = await import('/neon/yard.js'), T3 = window.__T, mat = window.__mat; for (const [name, x, z, yaw] of c.props) { const o = new T3.Mesh(Y0.buildYardGeo(T3, name), mat); { const q = o.geometry.attributes.color.array; for (let i = 0; i < q.length; i += 3) { const g = (q[i] + q[i + 1] + q[i + 2]) / 3; for (let j = 0; j < 3; j++) q[i + j] = (q[i + j] * 0.75 + g * 0.25) * 0.6; } } o.scale.setScalar(0.9); o.position.set(x, L.standY(x, z), z); o.rotation.y = -yaw; o.castShadow = o.receiveShadow = true; __sc.add(o); } }
        window.__cam = () => { for (const v of g.vis.values()) { v.sp.visible = false; if (v.ghost) v.ghost.visible = false; if (v.berm) v.berm.visible = false; if (!used.has(v)) v.group.visible = false; }
          for (const [v, x, z, yaw, up, at] of set) { v.u.dug = false; v.forceShow = true; v.x = x; v.z = z; v.yaw = yaw; v.path = null; if (at) { v.halt = v.easing = true; v.mem.forEach((q, i) => { const a = at[i]; q.g.visible = !!a; if (a) { q.ox = a[0]; q.oz = a[1]; q.yaw = yaw + (a[2] || 0); } }); } v.near = Math.hypot(x - e[0], z - e[2]) < 45; v.group.visible = true; L.stage.placeVis(v); v.sp.visible = false; if (v.berm) v.berm.visible = false; v.group.visible = true; if (up) v.group.position.y = L.standY(x, z) + up;
            for (const q of v.mem) { const l = q.hull.userData.lod; if (l && l.mkHi && v.near) { l.mkHi(); q.hull.geometry = l.hi.hull; if (q.turret) q.turret.geometry = l.hi.turret; } } }
          const cam = __c; cam.position.set(...e); cam.fov = F; cam.lookAt(...k); cam.rotateX(-(c.tilt || 0) * Math.PI / 180); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); };
        const d = Math.hypot(k[0] - e[0], k[2] - e[2]), near = Math.min(c.focus || d, 60), tx = e[0] + (k[0] - e[0]) / d * near, tz = e[2] + (k[2] - e[2]) / d * near;
        L.flyTo({ tx, tz, dist: Math.max(8, near), yaw: Math.atan2(e[2] - k[2], e[0] - k[0]), pitchOff: 0 }, 0.01); await __step(24); if (c.wreck) { for (const q of set.splice(-c.wreck)) L.stage.makeWreck(q[0], !c.loud); await __step(c.burn || 8); } }, c);      // burn = frames of smoke: more, and it covers the sky. loud: a ship that is going down, not one already gone
      await p.setViewportSize({ width: Math.round(c.w * S), height: Math.round(c.h * S) }); await p.evaluate(() => __step(2));
      await p.screenshot({ path: path.join(out, n + '.png'), timeout: 60000 }); console.log(n); await p.evaluate(() => { window.__cam = null; }); }
    await p.close(); }
  await b.close();
})();
