"""Puts the clear-screen trial (tools/clear_screen.js) and its tips into a test copy made by make_testpage.py. The live page is not touched.
   python3 tools/clear_trial.py <test copy folder> <saved battle .json>"""
import sys, json
out, save = sys.argv[1:3]; p = out + '/index.html'; s = open(p).read()
def rep(a, b):
    global s
    assert s.count(a) == 1, (a[:80], s.count(a)); s = s.replace(a, b)
rep("const wait = (ms) => new Promise((r) => setTimeout(r, ms / spd()));", "const wait = (ms) => new Promise((r) => { const f = () => { clearTimeout(t); CS.waits.delete(f); r(); }, t = setTimeout(f, ms / spd()); CS.waits.add(f); });")
i = s.index("const spd = () => SPEED"); s = s[:i] + "const CS = { skip: false, waits: new Set() };\n" + s[i:].replace("const spd = () => SPEED", "const spd = () => (CS.skip ? 40 : 1) * SPEED", 1)
rep("window.__lt.camera = camera;", open('tools/clear_screen.js').read() + '\n' + open('tools/clear_trial_tips.js').read() + "\nwindow.__lt.camera = camera;")
sv = json.dumps(json.load(open(save)), separators=(',', ':')).replace('</', '<\\/')
rep('<script src="./bins.js"></script>', '<script>try { localStorage.setItem("af-battle", ' + json.dumps(sv).replace('</', '<\\/') + '); localStorage.setItem("af-battle-m", "4"); sessionStorage.setItem("tq", "m=4&resume=single"); } catch (e) {}</script>\n<script src="./bins.js"></script>')
s = s.replace("+ '&fps=1'", '').replace("'&fps=1'", "''"); open(p, 'w').write(s); print('ok', len(s))
