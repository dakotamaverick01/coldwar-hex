"""Builds the phone mock-up of the "Attachments" page from the real menu page: python3 tools/make_picktest.py <folder>
Only the picking screen, with a row of missions on top. Nothing is saved and no battle opens."""
import os, re, shutil, sys
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); out = sys.argv[1]; os.makedirs(out, exist_ok=True)
s = open(f'{root}/index.html').read()
def swap(a, b, n=1):
    global s
    assert s.count(a) >= 1, a; s = s.replace(a, b) if n == 0 else s.replace(a, b, n)
s = re.sub(r'<title>.*?</title>', '<title>Picking your attachments</title><meta name="claude:search" content="Mock-up of the unit picking screen of a Cold War strategy game. Shows a fixed core force, a scouts\' report and attachments to add with points, for three missions.">', s, count=1, flags=re.S)
swap("mnForm(mnBack('brief', 'Briefing'), `<h1>Attachments", "mnForm(`<nav class=\"pk\">${[[1, 'River'], [7, 'Autobahn'], [24, 'Norway']].map(([i, t]) => `<button data-tab=\"${i}\" ${MN.m === i ? 'aria-current=\"true\"' : ''}>${t}</button>`).join('')}</nav>`, `<h1>Attachments")
swap("""'<button class="tape" data-none="1">Clear</button>' : ''}<button class="tape red" data-place="1">Place units<span>▸</span></button>`""", """'<button class="tape" data-none="1">Clear</button>' : ''}<button class="tape red" data-done="1">${MN.done ? 'That’s the mock-up' : 'Place units<span>▸</span>'}</button>`""")
i = s.index("  const id = +(params.get('brief')"); i = s.rindex('{', 0, i)
j = s.index('</script>', i)
s = s[:i] + """MN.m = 1; MN.diff = 'normal'; mnShow('force');
const picks = {};
addEventListener('click', (e) => { const t = e.target.closest('[data-tab],[data-done]'); if (!t) { MN.done = 0; return; } e.stopPropagation(); if (t.dataset.tab) { picks[MN.m] = MN.c; MN.m = +t.dataset.tab; MN.c = picks[MN.m] || null; MN.done = 0; } else MN.done = 1; mnShow('force', !t.dataset.tab); }, true);
""" + s[j:]
swap('</head>', '<style>#gMenu .pk{display:flex;gap:8px;padding:2px 0}#gMenu .pk button{flex:1;text-align:center;justify-content:center;min-height:44px;background:#1b1a18;color:#e8dfc8;border:1px solid #5a5244;font:700 15px "Overpass Mono",monospace}#gMenu .pk button[aria-current]{background:#f3e7a8;color:#1b1a18}</style></head>')
s = re.sub(r'<link[^>]*(manifest|apple-touch-icon|rel="icon")[^>]*>', '', s)
open(f'{out}/index.html', 'w').write(s)
keep = ['assets/briefing/' + f for f in ('manila.webp', 'paper.webp', 'table.webp', 'stamp.png')] + ['assets/' + d + '/' + f for d in ('units', 'fonts') for f in os.listdir(f'{root}/assets/{d}') if f.endswith(('.webp', '.woff2'))]
for f in keep: os.makedirs(os.path.dirname(f'{out}/{f}'), exist_ok=True); shutil.copy(f'{root}/{f}', f'{out}/{f}')
print(len(keep) + 1, 'files')
