// Saves the hex terrain of a map for the balance test. Usage (from the repo root, page served on port 8123):
//   node tools/dump_terrain.cjs rudolphstein     (writes tools/terr_cache_rudolphstein.json)
const { chromium } = require('playwright'), fs = require('fs'), map = process.argv[2];
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 200, height: 300 } }); p.on("pageerror", (e) => { console.log("ERR", e.message); process.exit(1); });
  await p.goto(`http://localhost:8123/mission-bridge.html?pr=0.3&map=${map}&m=${Object.entries(JSON.parse(fs.readFileSync('data/maps/index.json'))).find((e) => e[1] === map)?.[0] || 1}`); await p.waitForFunction(() => window.__lt && __lt.game && __lt.game.TERR.size, null, { timeout: 90000 });
  const t = await p.evaluate(() => [...__lt.game.TERR.values()].map((t) => { const o = { r: t.r, c: t.c, x: +t.x.toFixed(2), z: +t.z.toFixed(2), y: +t.y.toFixed(2), f: +t.forest.toFixed(2), k: t.kind }; for (const k of ['sea', 'beach', 'auto', 'rail', 'stream', 'hedge', 'marsh', 'road', 'river', 'bank', 'town', 'rock', 'fence', 'run']) if (t[k]) o[k] = t[k]; return o; }));
  fs.writeFileSync(`tools/terr_cache_${map}.json`, JSON.stringify(t)); console.log(map, t.length, 'hexes'); await b.close();
})();
