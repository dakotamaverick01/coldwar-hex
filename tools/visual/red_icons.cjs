/* Shop pictures of the Soviet units and recognition pictures of the American ones, from the game's own models, for battles where you command the Soviets.
   Serve the repo on port 8123, then: node tools/visual/red_icons.cjs <out folder>. *_side and *_front go through tools/briefing/pictures.py (veh), the others become 480 x 300 webp in assets/units. */
const { chromium } = require('playwright'), fs = require('fs'), out = process.argv[2];
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 72, height: 72 } });
  p.on('pageerror', (e) => console.log('ERR', e.message));
  await p.route('**/mission-bridge.html*', async (r) => { const x = await r.fetch(); r.fulfill({ response: x, body: (await x.text()).replace('window.__lt.game = {', 'window.__T = THREE; window.__bm = buildModel; window.__mc = MODEL_CACHE; window.__lt.game = {') }); });
  await p.goto('http://localhost:8123/mission-bridge.html?pr=1&d=normal&m=1'); await p.waitForFunction(() => window.__bm && __lt.game && __lt.stats().frames > 1, null, { timeout: 90000 });
  const o = await p.evaluate(() => {
    window.__lt.pause(); const THREE = window.__T, r = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }), res = {}; r.setClearColor(0, 0); r.toneMapping = THREE.ACESFilmicToneMapping;
    const T = window.__lt.game.R.TYPES, model = (body, side) => { const m = window.__bm(body, side), c = window.__mc.get(body + side), q = new THREE.Group(); if (c && c.mkHi) c.mkHi(); if (c && c.hi) m.hull.geometry = c.hi.hull; q.add(m.hull); if (m.turret) { if (c && c.hi) m.turret.geometry = c.hi.turret; q.add(m.turret); } for (const e of [m.rotor, m.tail]) if (e) q.add(e); return q; };
    const light = (s, a, k) => { s.add(new THREE.HemisphereLight(0xffffff, 0x8a8472, a)); const d = new THREE.DirectionalLight(0xfff3e0, k); d.position.set(5, 8, 7); s.add(d); };
    for (const id of ['T80', 'T64', 'T72', 'BMP2', 'BMP', 'BTR', 'BRDM', 'ATGM', 'S2S1', 'BM21', 'ZSU', 'MI24', 'URAL', 'BMPK', 'SU25']) { try {
      const q = model((T[id] || window.__lt.game.R.STRIKES[id]).body, 'SU'), g = new THREE.Group(), s = new THREE.Scene(); g.add(q); g.rotation.y = -0.62; s.add(g); light(s, 2.4, 3.4); r.setSize(960, 600, false);
      const box = new THREE.Box3().setFromObject(g), c = box.getCenter(new THREE.Vector3()), z = box.getSize(new THREE.Vector3()), cam = new THREE.PerspectiveCamera(20, 1.6, 0.1, 200), D = Math.max(z.x / 1.6, z.y * 1.15) / 2 / Math.tan(Math.PI / 18) * 1.0 + z.z * 0.45;
      cam.position.copy(c).addScaledVector(new THREE.Vector3(0, 0.36, 1).normalize(), D); cam.lookAt(c); r.render(s, cam); res[id] = r.domElement.toDataURL('image/png'); } catch (e) { res['error ' + id] = String(e); } }
    for (const id of ['M1', 'M60', 'M3', 'M2', 'ITV', 'INF', 'M106', 'M163', 'AH1', 'M35']) { const W = 900, H = 420, q = model(T[id].body, 'US'), s = new THREE.Scene(); s.add(q); light(s, 2.2, 3); r.setSize(W, H, false); const box = new THREE.Box3().setFromObject(q), c = box.getCenter(new THREE.Vector3()), z = box.getSize(new THREE.Vector3());
      for (const [name, dir, len] of [['side', [0, 0.05, 1], z.x], ['front', [1, 0.05, 0], z.z]]) { const w = Math.max(len, z.y * W / H) * 0.53, cam = new THREE.OrthographicCamera(-w, w, w * H / W, -w * H / W, 0.1, 200); cam.position.copy(c).addScaledVector(new THREE.Vector3(...dir).normalize(), 60); cam.lookAt(c); r.render(s, cam); res[id + '_' + name] = r.domElement.toDataURL('image/png'); } }
    return res;
  });
  for (const d of ['units', 'veh']) fs.mkdirSync(`${out}/${d}`, { recursive: true }); for (const k in o) if (/^error/.test(k)) console.log(k, o[k]); else fs.writeFileSync(`${out}/${/_/.test(k) ? 'veh' : 'units'}/${k}.png`, Buffer.from(o[k].split(',')[1], 'base64')); await b.close();
})();
