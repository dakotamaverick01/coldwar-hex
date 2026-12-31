/* Pictures for the vehicle recognition cards: every Soviet vehicle and ship from the side and from the front, taken from the game's own models.
   Usage: serve the repo root on port 8123, then: node tools/briefing/vehicles.cjs <out folder>, and the same again with the word ships behind it (they need a map with the sea on it). tools/briefing/pictures.py makes the small gray ones in assets/briefing/veh/. */
const { chromium } = require('playwright'), fs = require('fs'), out = process.argv[2], sea = process.argv[3] === 'ships', only = sea ? '' : process.argv[3] || '';      // names with commas: only these
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 72, height: 72 } });
  p.on('pageerror', (e) => console.log('ERR', e.message));
  await p.route('**/mission-bridge.html*', async (r) => { const x = await r.fetch(); r.fulfill({ response: x, body: (await x.text()).replace('window.__lt.game = {', 'window.__T = THREE; window.__bm = buildModel; window.__mc = MODEL_CACHE; window.__sm = shipMesh; window.__lt.game = {') }); });
  await p.goto('http://localhost:8123/mission-bridge.html?pr=1&d=normal&m=' + (sea ? 23 : 1)); await p.waitForFunction(() => window.__bm && __lt.game && __lt.stats().frames > 1, null, { timeout: 90000 });
  const o = await p.evaluate(([sea, process_only]) => {
    window.__lt.pause(); const THREE = window.__T, W = 900, H = 420, r = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }), res = {}; r.setSize(W, H, false); r.setClearColor(0, 0);
    const shoot = (id, q) => {
      const s = new THREE.Scene(); s.add(q, new THREE.HemisphereLight(0xffffff, 0x777777, 2.2)); const d = new THREE.DirectionalLight(0xffffff, 3); d.position.set(4, 7, 3); s.add(d);
      const box = new THREE.Box3().setFromObject(q), c = box.getCenter(new THREE.Vector3()), z = box.getSize(new THREE.Vector3());
      for (const [name, dir, len] of [['side', [0, 0.05, 1], z.x], ['front', [1, 0.05, 0], z.z]]) { const w = Math.max(len, z.y * W / H) * 0.53, cam = new THREE.OrthographicCamera(-w, w, w * H / W, -w * H / W, 0.1, 200); cam.position.copy(c).addScaledVector(new THREE.Vector3(...dir).normalize(), 60); cam.lookAt(c); r.render(s, cam); res[id + '_' + name] = r.domElement.toDataURL('image/png'); }
    };
    const T = window.__lt.game.R.TYPES;
    if (!sea) for (const id of ['BRDM', 'T72', 'T80', 'T64', 'T55', 'BMP', 'BMP2', 'BTR', 'ATGM', 'BMD', 'MTLB', 'S2S1', 'BM21', 'ZSU', 'MI24', 'URAL', 'T62', 'BTR70', 'ZU23', 'FUEL'].filter((x) => !process_only || process_only.includes(x))) {
      const m = window.__bm(T[id].body, 'SU'), c = window.__mc.get(T[id].body + 'SU'), q = new THREE.Group(); if (c && c.mkHi) c.mkHi(); if (c && c.hi) m.hull.geometry = c.hi.hull; q.add(m.hull); if (m.turret) { if (c && c.hi) m.turret.geometry = c.hi.turret; q.add(m.turret); } for (const e of [m.rotor, m.tail]) if (e) q.add(e); shoot(id, q);
    }
    if (sea) for (const [id, n] of [['LST', 'landing_ship'], ['HOV', 'hovercraft_su'], ['FRG', 'krivak'], ['OSA', 'osa_boat']]) try { shoot(id, window.__sm(n, 8)); } catch (e) { res['error ' + id] = String(e); }
    return res;
  }, [sea, only]);
  fs.mkdirSync(out, { recursive: true }); for (const k in o) if (/^error/.test(k)) console.log(k, o[k]); else fs.writeFileSync(`${out}/${k}.png`, Buffer.from(o[k].split(',')[1], 'base64')); await b.close();
})();
