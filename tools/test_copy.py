"""Makes a copy of the whole game that runs as a private claude.ai page, for a phone test before anything goes live.
Usage: python3 tools/test_copy.py <new folder> [first query, e.g. camp=1] [first chapter, e.g. baltic]
That host has no page addresses with a ?query and refuses .bin files. So one small page keeps the query in memory, loads the menu or the battle as text,
and hands out the .bin files from .json files. The copy has its own saves; the live game and its saves are untouched."""
import base64, json, re, shutil, sys
from pathlib import Path

ROOT, OUT = Path(__file__).resolve().parent.parent, Path(sys.argv[1])
FIRST, CH = (sys.argv[2:] + ['', ''])[:2]
if OUT.exists(): sys.exit(f'{OUT} exists already, give a new folder')
OUT.mkdir(parents=True)

for page, name in (('index.html', 'home'), ('mission-bridge.html', 'battle')):
    s = (ROOT / page).read_text()
    s = s.replace('location.search', '__copy.qs').replace("location.replace('./index.html'", "__copy.go('./index.html'")
    s, n = re.subn(r"location\.href = (\./|'\./)", r"__copy.to = \1", s)
    assert n == 2, f'{page}: {n} page changes found, 2 expected'
    s = s.replace('<link rel="manifest" href="./manifest.webmanifest">', '')
    (OUT / f'{name}.txt').write_text(s)

packs = {}      # the .bin files of one map go into one file: a page there may hold at most 512 files
for d in ('assets', 'data', 'vendor', 'neon'):
    for f in sorted((ROOT / d).rglob('*')):
        if not f.is_file() or f.suffix in ('.md', '.py', '.js') and d != 'vendor' or f.suffix == '.html': continue
        if f.name.startswith(('bridge_heights', 'bridge_map', 'hof_heights')): continue      # old test map, not used by the game
        if f.parent.name == 'sheets' and f.name.endswith(('_n.webp', '_n_t.webp')): continue      # Soviet battles use the _su sheets
        if f.suffix == '.bin' and f.parent.name == 'maps': k, x = f.stem.rsplit('_', 1); packs.setdefault(k, {})[x] = base64.b64encode(f.read_bytes()).decode(); continue
        if f.parent.name == 'maps' and f.name != 'index.json': packs.setdefault(f.stem, {})['json'] = base64.b64encode(f.read_bytes()).decode(); continue
        t = OUT / f.relative_to(ROOT); t.parent.mkdir(parents=True, exist_ok=True)
        if f.suffix == '.bin': t.with_suffix('.bin.json').write_text(json.dumps({'b64': base64.b64encode(f.read_bytes()).decode()}))
        else: shutil.copy(f, t)

for k, v in packs.items(): (OUT / f'data/maps/{k}.bins.json').write_text(json.dumps(v))

(OUT / 'index.html').write_text('''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Autumn Forge test copy</title>
<meta name="claude:search" content="A test copy of Autumn Forge, a turn-based 3D hex strategy game set in 1985, made for a phone held upright. It opens on the campaign map. The player reads a briefing, places platoons or missile boats, and fights battle after battle.">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, user-scalable=no">
<style>html,body{margin:0;height:100%;background:#171c12;color:#f3ead0;font:16px/1.4 system-ui}p{padding:calc(env(safe-area-inset-top,0px) + 40vh) 24px 0;text-align:center}</style>
</head>
<body>
<p id="wait">Loading</p>
<script>
(() => {
  const get = (k, d) => { try { return sessionStorage.getItem(k) ?? d; } catch (e) { return d; } }, put = (k, v) => { try { sessionStorage.setItem(k, v); } catch (e) {} };
  try { if (CHAPTER && !localStorage.getItem('af-chapter')) localStorage.setItem('af-chapter', CHAPTER); } catch (e) {}
  const page = get('tc-page', 'home'), copy = window.__copy = {
    qs: get('tc-qs', FIRST),
    go(url) { const [p, q = ''] = url.split('?'); put('tc-page', p.includes('mission-bridge') ? 'battle' : 'home'); put('tc-qs', q && '?' + q); location.reload(); },
    set to(url) { this.go(url); }
  };
  // the game notes its place in the address: keep that note here instead
  const real = history.replaceState.bind(history);
  history.replaceState = (st, t, url) => { real(st, ''); if (url) { const i = url.indexOf('?'); copy.qs = i < 0 ? '' : url.slice(i); put('tc-qs', copy.qs); } };
  const net = window.fetch.bind(window), packs = {};
  window.fetch = async (u, o) => {
    const url = String(u.url || u).split('?')[0];
    if (url.endsWith('mission-bridge.html')) return net('./battle.txt', o);
    const j = url.match(/^(.*maps\\/(?!index).*)\\.(json)$/); if (!url.endsWith('.bin') && !j) return net(u, o);
    const m = j || url.match(/^(.*maps\\/.*)_([a-z]+)\\.bin$/);
    if (m && !packs[m[1]]) packs[m[1]] = net(m[1] + '.bins.json', o).then((r) => r.json());
    let d; if (m) d = (await packs[m[1]])[m[2]]; else { const r = await net(url + '.json', o); if (!r.ok) return r; d = (await r.json()).b64; }
    const s = atob(d), b = new Uint8Array(s.length); for (let i = 0; i < b.length; i++) b[i] = s.charCodeAt(i);
    return new Response(b, { status: 200, headers: { 'Content-Length': String(b.length) } });
  };
  net('./' + page + '.txt').then((r) => { if (!r.ok) throw 0; return r.text(); }).then((t) => { document.open(); document.write(t); document.close(); })
    .catch(() => { document.getElementById('wait').textContent = 'The game did not load. Tap to try again.'; onclick = () => location.reload(); });
})();
</script>
</body>
</html>
'''.replace('CHAPTER', json.dumps(CH)).replace('FIRST', json.dumps('?' + FIRST if FIRST else '')))
files = [f for f in OUT.rglob('*') if f.is_file()]
print(len(files), 'files', round(sum(f.stat().st_size for f in files) / 2**20, 1), 'MB')
