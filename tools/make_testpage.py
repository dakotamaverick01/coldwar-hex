"""Private test copy of ONE battle, for a phone test before anything goes live (a claude.ai page made of files; the live game is untouched).
   python3 tools/make_testpage.py <mission id> <out folder> "<title>" "<one line about the battle>"
   .bin files are not served to every viewer there, so they travel as text in bins.js; the ?m= settings live in memory."""
import sys, os, json, re, base64, shutil
mid, out, title, about = sys.argv[1:5]; pick, tour = 'pick' in sys.argv[5:], 'lessons' in sys.argv[5:]      # pick: starts on the attachments page. lessons: steps through every lesson first
idx = json.load(open('data/maps/index.json')); mp = idx.get(mid, 'saale'); pic = next(p['pic'] for p in json.load(open('data/places.json')) if int(mid) in p['ids'])
s = open('mission-bridge.html').read(); D = f'm={mid}&d=normal' + ('&att=1' if pick else '')
head = f"""<script src="./bins.js"></script>
<script>/* test copy: one battle, no menu page; the start settings live in memory */
(() => {{ let q = ''; try {{ q = sessionStorage.getItem('tq') || ''; }} catch (e) {{}} window.__qs = '?' + (q || '{D}') + '{'' if pick else '&fps=1'}'; window.__go = (n) => {{ try {{ sessionStorage.setItem('tq', /m={mid}\\b/.test(n) && !/force=/.test(n) ? n : '{D}'); }} catch (e) {{}} location.reload(); }}; }})();
</script>
"""
def sub(a, b, n=None):
    global s
    assert s.count(a) >= 1 and (n is None or s.count(a) == n), (a[:80], s.count(a)); s = s.replace(a, b)
sub('<meta charset="utf-8">', head + '<meta charset="utf-8">', 1)
s = re.sub(r'<title>.*?</title>', lambda m: f'<title>{title}</title>\n<meta name="claude:search" content="{about}">', s, count=1, flags=re.S)
sub('new URLSearchParams(location.search)', 'new URLSearchParams(window.__qs)')
sub("location.replace('./index.html' + (to.length ? '?' + to.join('&') : ''));", "__go('');", 1)
sub("const toGame = (q) => { location.href = './mission-bridge.html?' + q + extra(); };", 'const toGame = (q) => { __go(q); };', 1)
sub("location.href = './index.html' + (s ? '?' + s : '');", "__go('');", 1)
if pick:
    sub("else if (params.has('m') || AUTO) {", "else if (params.has('att')) { MN.m = +params.get('m'); MN.diff = 'normal'; mnShow('force'); }\nelse if (params.has('m') || AUTO) {", 1)
    sub("mnForm(mnBack('brief', 'Briefing'), `<h1>Attachments", "mnForm('', `<h1>Attachments", 1)
if tour:     # a button that steps through the lessons, each one set up on the spot (tools/lessons_tour.js)
    sub("addEventListener('resize', () => { if (les) lesHud(); });", "addEventListener('resize', () => { if (les) lesHud(); });\n" + open('tools/lessons_tour.js').read(), 1)
    sub("async function lessonTurn() {", "async function lessonTurn() { if (tourOn) return;", 1)
assert 'location.search' not in s, 'something still reads the address bar'
shutil.rmtree(out, ignore_errors=True); os.makedirs(out)
open(f'{out}/index.html', 'w').write(s)
bins = [f'data/maps/{f}' for f in sorted(os.listdir('data/maps')) if re.fullmatch(re.escape(mp) + r'_\w\.bin', f)] + ['data/trees.bin'] + (['data/hof_heights.bin', 'data/bridge_heights.bin'] if mp == 'saale' else [])
open(f'{out}/bins.js', 'w').write('/* the map files as text: this host does not serve .bin files to every viewer */\nwindow.__bins = {\n' + ',\n'.join(json.dumps(b) + ': "' + base64.b64encode(open(b, 'rb').read()).decode() + '"' for b in bins) + """
};
{ const real = window.fetch.bind(window);
  window.fetch = (u, o) => { const k = Object.keys(window.__bins).find((n) => String(u.url || u).split('?')[0].endsWith(n)); if (!k) return real(u, o);
    const s = atob(window.__bins[k]), b = new Uint8Array(s.length); for (let i = 0; i < b.length; i++) b[i] = s.charCodeAt(i);
    return Promise.resolve(new Response(b, { status: 200, headers: { 'Content-Length': String(b.length) } })); }; }
""")
files = [f'data/maps/{mp}.json', 'data/maps/index.json', 'data/trees.json', 'data/voices.json'] + [f'assets/menu/{x}.webp' for x in dict.fromkeys([pic, 'win', 'lose', 'auto', 'saale', 'korn'])]
if pick: files += [f'assets/briefing/{f}' for f in sorted(os.listdir('assets/briefing')) if os.path.isfile(f'assets/briefing/{f}') and not f.startswith(('front_', 'title_'))] + [f'assets/briefing/{d}/{f}' for d in ('sheets', 'photos') for f in sorted(os.listdir(f'assets/briefing/{d}')) if mp in f or f in ('win.webp', 'lose.webp')] + ['assets/snd/music/road.mp3']
for d in ('assets/fonts', 'assets/tex', 'assets/snd', 'assets/snd/voices', 'assets/units', 'vendor'): files += [f'{d}/{f}' for f in sorted(os.listdir(d)) if os.path.isfile(f'{d}/{f}')]
for f in files: os.makedirs(os.path.dirname(f'{out}/{f}'), exist_ok=True); shutil.copyfile(f, f'{out}/{f}')
print(out, len(files) + 2, 'files', sum(os.path.getsize(os.path.join(r, f)) for r, _, fs in os.walk(out) for f in fs) // 1024, 'KB')
# the result screen and the music
for f in ['assets/briefing/' + x for x in ('table.webp', 'paper.webp', 'stamp.png', f'sheets/{mp}.webp', f'sheets/{mp}_t.webp', 'photos/win.webp', 'photos/lose.webp')] + ['assets/snd/music/' + x for x in sorted(os.listdir('assets/snd/music'))]:
    if os.path.exists(f): os.makedirs(os.path.dirname(f'{out}/{f}'), exist_ok=True); shutil.copyfile(f, f'{out}/{f}')
# sounds, voices and tables go into bins.js too (they are read with fetch); unit pictures only for the attachments page
import glob
_b = open(f'{out}/bins.js').read(); _k = 'window.__bins = {\n'; _fs = [p for g in ('assets/snd/*.mp3', 'assets/snd/voices/*.mp3', 'data/*.json', 'data/maps/*.json') for p in sorted(glob.glob(f'{out}/{g}'))]
open(f'{out}/bins.js', 'w').write(_b.replace(_k, _k + ''.join(json.dumps(os.path.relpath(p, out)) + ': "' + base64.b64encode(open(p, 'rb').read()).decode() + '",\n' for p in _fs), 1))
for p in _fs + ([] if pick else glob.glob(f'{out}/assets/units/*')): os.remove(p)
