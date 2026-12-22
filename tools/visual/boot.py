# Loading screen and parallel downloads (runs last). The script is tools/visual/boot.js.
import gzip, json, os
def _size(p): d = open(p, 'rb').read(); return [len(d), len(gzip.compress(d, 6))]      # [unpacked, roughly what travels]
_maps = json.load(open('data/maps/index.json')); _sz = {}
for _f in ('vendor/three.module.js', 'vendor/three.core.js', 'assets/tex/ground.webp', 'assets/tex/foliage.webp', 'assets/tex/bark.webp', 'assets/tex/tufts.webp', 'data/trees.json', 'data/trees.bin'): _sz[_f] = _size(_f)
for _e in ('.json', '_h.bin', '_f.bin'): _sz['data/maps/@' + _e] = _size('data/maps/saale' + _e)
_js = open('tools/visual/boot.js').read().replace('/*MAPS*/{}', json.dumps(_maps)).replace('/*SIZES*/{}', json.dumps(_sz))
_im = '<script type="importmap">{ "imports": { "three": "./vendor/three.module.js" } }</script>\n'
rep(_im, '')
rep('</head>', """<style>
  #boot { position:fixed; inset:0; z-index:9999; background:#14181c; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:22px; transition:opacity .4s; }
  #boot.out { opacity:0; pointer-events:none; }
  #boot b { font-size:26px; letter-spacing:.02em; color:#f3ead0; }
  #bootBar { width:min(62vw, 280px); height:6px; border-radius:3px; background:rgba(243,234,208,.16); overflow:hidden; }
  #bootBar[hidden] { display:none; }
  #bootFill { height:100%; border-radius:3px; background:#e9c27a; transform:scaleX(0); transform-origin:0 50%; transition:transform .9s ease-out; }
  #bootNote { font-size:15px; color:#f3ead0; }
  #bootNote:empty { display:none; }
</style>
""" + _im + '<script>\n' + _js + '</script>\n' + ''.join(f'<link rel="modulepreload" href="./{f}" onload="BOOT.js(\'{f}\')">\n' for f in ('vendor/three.module.js', 'vendor/three.core.js')) + '</head>')
rep('<body>\n', '<body>\n<div id="boot"><b>Autumn Forge</b><div id="bootBar" role="progressbar" aria-label="Loading" aria-valuemin="0" aria-valuemax="100"><div id="bootFill"></div></div><div id="bootNote" role="status"></div></div>\n<script>BOOT.sync();</script>\n')
rep('<title>Bridge Mission Map</title>', '<title>Autumn Forge</title>')
# the building steps, with their share of the building time
_bar = '/* ============================================================\n'
rep('const terrain = (() => {', 'await BOOT.step(0.10);\nconst terrain = (() => {')
rep(_bar + '   7. FORESTS', 'await BOOT.step(0.22);\n' + _bar + '   7. FORESTS')
rep(_bar + '   7b. DETAILED', 'await BOOT.step(0.30);\n' + _bar + '   7b. DETAILED')
rep('const grass = (() => {', 'await BOOT.step(0.42);\nconst grass = (() => {')
rep(_bar + '   EFFECTS: glows', 'await BOOT.step(0.55);\n' + _bar + '   EFFECTS: glows')
rep("hud();\nif (params.has('camp'))", "hud();\nawait BOOT.step(0.68);\nif (params.has('camp'))")
rep('renderer.setAnimationLoop(frame);\nwindow.__lt.pause', 'await BOOT.step(0.88);\nrenderer.setAnimationLoop(frame);\nwindow.__lt.pause')
rep('lastT = now; frames++;', 'lastT = now; frames++; if (frames === 2 || (params.has("camp") && params.get("camp") !== "fight")) BOOT.done();      // the first picture is on screen')
rep('window.__lt.pause = () => renderer.setAnimationLoop(null);', 'window.__lt.pause = () => { renderer.setAnimationLoop(null); BOOT.done(); };')      # the campaign screens can pause the view before any frame is drawn
