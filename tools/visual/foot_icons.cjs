// Pictures of the troops on foot for the menu, from the game's own figures. Serve the repo on port 8123, then: node tools/visual/foot_icons.cjs <out folder>
// Then for each: cwebp or PIL to 480 x 300 webp in assets/units.
const { chromium } = require('playwright'), fs = require('fs'), out = process.argv[2];
const L = { SF: ['SF', [['at', 'kneel', 0.45, 0.35, 0, 1], ['rifle', 'kneel', -0.4, -0.35, 0, 4]]], MUJ: ['MUJ', [['rifle', 'kneel', 0.45, 0.3, 0, 2], ['at', 'kneel', -0.35, -0.4, 0, 5]]],
  DSHK: ['MUJ', 0], MORT: ['MUJ', 0], STNG: ['MUJ', [['stinger', 'stand', 0.3, 0, 0, 1], ['rifle', 'kneel', -0.4, 0.4, 0.2, 4]]], MULE: ['MUJ', 0], SFHQ: ['SF', 0] };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 72, height: 72 } });
  p.on('pageerror', (e) => console.log('ERR', e.message));
  await p.route('**/mission-bridge.html*', async (r) => { const x = await r.fetch(); r.fulfill({ response: x, body: (await x.text()).replace('window.__lt.game = {', 'window.__T = THREE; window.__sol = SOLDIER; window.__crew = CREW; window.__lt.game = {') }); });
  await p.goto('http://localhost:8123/mission-bridge.html?pr=1&d=normal&m=29'); await p.waitForFunction(() => window.__sol && __lt.game && __lt.stats().frames > 1, null, { timeout: 40000 });
  const o = await p.evaluate((L) => {
    window.__lt.pause(); const THREE = window.__T, W = 960, H = 600, r = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }), res = {}; r.setSize(W, H, false); r.setClearColor(0, 0);
    for (const [id, [side, list]] of Object.entries(L)) {
      const g = window.__sol.group(side, list || window.__crew[id](0), true), P = g.attributes.position.array, C = g.attributes.color.array, K = g.attributes.aCamo.array, tone = [[0.17, 0.19, 0.09], [0.24, 0.17, 0.09], [0.36, 0.32, 0.2]];
      for (let i = 0; i < K.length; i++) if (K[i] > 0.4) { const n = Math.sin(P[i * 3] * 19) + Math.sin(P[i * 3 + 1] * 23 + 1) + Math.sin(P[i * 3 + 2] * 17), t = tone[n > 0.7 ? 1 : n < -0.8 ? 2 : 0]; for (let j = 0; j < 3; j++) C[i * 3 + j] *= t[j]; }      // the game paints the camouflage in the shader; here it is patches
      const q = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 })); q.rotation.y = -0.5;
      const s = new THREE.Scene(); s.add(q, new THREE.HemisphereLight(0xffffff, 0x8a7f6c, 2.0)); const d = new THREE.DirectionalLight(0xfff1dc, 2.6); d.position.set(3, 7, 6); s.add(d);
      const box = new THREE.Box3().setFromObject(q), c = box.getCenter(new THREE.Vector3()), z = box.getSize(new THREE.Vector3()), cam = new THREE.PerspectiveCamera(20, W / H, 0.1, 100), D = Math.max(z.x / W * H, z.y * 1.12) / 2 / Math.tan(Math.PI / 18) * 1.12 + z.z * 0.4;
      cam.position.copy(c).addScaledVector(new THREE.Vector3(0, 0.22, 1).normalize(), D); cam.lookAt(c); r.render(s, cam); res[id] = r.domElement.toDataURL('image/png');
    } return res;
  }, L);
  fs.mkdirSync(out, { recursive: true }); for (const k in o) fs.writeFileSync(`${out}/${k}.png`, Buffer.from(o[k].split(',')[1], 'base64')); await b.close();
})();
