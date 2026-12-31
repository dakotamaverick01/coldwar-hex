"""Private test copy with SEVERAL battles and a small page to pick one (a claude.ai page made of files; the live game is untouched).
   python3 tools/make_testpage_many.py <out folder> "<title>" "<one line>" <id>:"<button text>" ...
   Runs make_testpage.py once per battle and joins the parts. The game waits until a battle is picked."""
import sys, os, re, shutil, subprocess, json
out, title, about = sys.argv[1:4]; picks = [a.split(':', 1) for a in sys.argv[4:]]
shutil.rmtree(out, ignore_errors=True); bins = {}
for mid, _ in picks:
    subprocess.run([sys.executable, 'tools/make_testpage.py', mid, out + '_part', title, about], check=True)
    for m in re.finditer(r'^("[^"]+"): ("[^"]*"),?$', open(out + '_part/bins.js').read(), re.M): bins[m[1]] = m[2]
    tail = open(out + '_part/bins.js').read().split('\n};\n', 1)[1]; shutil.copytree(out + '_part', out, dirs_exist_ok=True)
shutil.rmtree(out + '_part'); open(f'{out}/bins.js', 'w').write('window.__bins = {\n' + ',\n'.join(f'{k}: {v}' for k, v in bins.items()) + '\n};\n' + tail)
s = open(f'{out}/index.html').read(); i = s.index('<script>/* test copy'); j = s.index('</script>', i) + 9
btn = ''.join(f'<button data-m="{m}">{t}</button>' for m, t in picks)
s = s[:i] + """<script>/* test copy: pick a battle; it is kept only until the page is closed */
(() => { let q = ''; try { q = sessionStorage.getItem('tq') || ''; sessionStorage.removeItem('tq'); } catch (e) {} window.__qs = '?' + (q || 'm=%s&d=normal') + '&fps=1'; window.__go = (n) => { try { if (/m=\\d/.test(n) && !/force=/.test(n)) sessionStorage.setItem('tq', n); } catch (e) {} location.reload(); };
  window.__wait = !q; })();
</script>""" % picks[0][0] + s[j:]
# the game's own scripts wait for the tap
k = s.index('<script type="module">'); s = s[:k] + '<script type="text/plain" id="game">' + s[k + len('<script type="module">'):]
s = s.replace('</body>', """<div id="tPick" style="position:fixed;inset:0;z-index:99999;background:#1b1f18;color:#f0ead9;display:flex;flex-direction:column;justify-content:center;gap:12px;padding:24px;font-family:system-ui"><h1 style="margin:0 0 8px;font-size:26px">%s</h1>%s</div>
<style>#tPick button { text-align:left; padding:16px; min-height:60px; border-radius:6px; border:2px solid #f0ead9; background:#fffdf5; color:#1d1a14; font:600 17px/1.3 system-ui; } #tPick button small { display:block; font-weight:400; font-size:14px; }</style>
<script>(() => { const run = () => { document.getElementById('tPick').remove(); const g = document.getElementById('game'), n = document.createElement('script'); n.type = 'module'; n.textContent = g.textContent; g.remove(); document.body.appendChild(n); };
  if (!window.__wait) run(); else document.getElementById('tPick').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { window.__qs = '?m=' + b.dataset.m + '&d=normal&fps=1'; run(); } }); })();</script>
</body>""" % (title, btn), 1)
assert 'tPick' in s, 'no </body>'; open(f'{out}/index.html', 'w').write(s)
print(out, sum(len(f) for _, _, f in os.walk(out)), 'files', sum(os.path.getsize(os.path.join(r, f)) for r, _, fs in os.walk(out) for f in fs) // 1024, 'KB')
