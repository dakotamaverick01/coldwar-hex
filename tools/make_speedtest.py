"""Private speed test page: a copy of the current game that plays set scenes by itself and saves the frame times (tools/speedtest/run.js).
   python3 tools/make_speedtest.py <out folder> [name of this version] [cost | battles]      Built on tools/make_testpage.py, with two maps: Saale valley (mission 1) and Hof (mission 18)."""
import sys, os, subprocess, shutil, re
out = sys.argv[1]; about = 'A two minute speed test of a strategy game. It plays set scenes by itself and measures how smoothly they run.'
run = lambda m, o: subprocess.run([sys.executable, 'tools/make_testpage.py', str(m), o, 'Speed test', about], check=True)
tmp = out.rstrip('/') + '_part1'; run(1, tmp); run(18, out)
build = (sys.argv[2:] or [subprocess.check_output(['git', 'log', '-1', '--format=%h', '--', 'mission-bridge.html'], text=True).strip()])[0]      # a name for this version, kept with the results
# the first map's files join the second's; its bins.js wraps fetch once more, which is harmless
open(f'{out}/bins1.js', 'w').write(open(f'{tmp}/bins.js').read().replace('window.__bins', 'window.__bins1'))
for r, _, fs in os.walk(tmp):
    for f in fs:
        d = os.path.join(out, os.path.relpath(os.path.join(r, f), tmp))
        if not os.path.exists(d): os.makedirs(os.path.dirname(d), exist_ok=True); shutil.copyfile(os.path.join(r, f), d)
shutil.rmtree(tmp)
os.makedirs(f'{out}/assets/snd/music', exist_ok=True)
for t in ('uprising', 'launch', 'road', 'volga'): shutil.copyfile(f'assets/snd/music/{t}.mp3', f'{out}/assets/snd/music/{t}.mp3')
s = open(f'{out}/index.html').read()
def sub(a, b, n=1):
    global s
    assert s.count(a) == n, (a[:90], s.count(a)); s = s.replace(a, b)
a = s.index('<script>/* test copy'); b = s.index('</script>', a) + 9
s = s[:a] + """<script>/* speed test copy: the part of the run and the readings so far live in sessionStorage, or in window.name where that is off */
window.__st = (() => { const K = 'speedtest', get = () => { try { const v = sessionStorage.getItem(K); if (v) return v; } catch (e) {} return window.name.startsWith('{"id"') ? window.name : ''; };
  const T = { build: '%s', load: () => { try { return JSON.parse(get()); } catch (e) { return null; } }, save: (r) => { const t = JSON.stringify(r); try { sessionStorage.setItem(K, t); window.name = ''; } catch (e) { window.name = t; } }, clear: () => { try { sessionStorage.removeItem(K); } catch (e) {} window.name = ''; }, next: () => location.reload(), tick() {} };
  const r = T.load(), m = r && r.part ? 18 : 1; window.__qs = `?m=${m}&d=normal&auto=1&music=1`; window.__go = () => {};
  let x = 20261224; Math.random = () => { x = (x + 0x6D2B79F5) | 0; let t = Math.imul(x ^ (x >>> 15), 1 | x); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };      // the same battle every run
  return T; })();
</script>""" % build + s[b:]
sub('<script src="./bins.js"></script>', '<script src="./bins.js"></script><script src="./bins1.js"></script>')
sub('    if (AUTO) { (async () => { await met; await wait(600);', '    if (AUTO) { window.__st.fight = async () => { await met; await wait(100);')
sub("await runSide('US'); endPlayerTurn(); })(); }", "await runSide('US'); endPlayerTurn(); }; }")
sub('const met = M.hello && !saved ? hello(M) : null;', 'const met = null;')      # no opening cards here
sub('let sizeDue = false;', "let sizeDue = false;\nwindow.__st.q = { get: () => [pr, lodScale], reset: (soft) => { lastAdjust = performance.now(); frameMs.length = 0; if (soft) return; if (pr !== MAX_PR) { pr = MAX_PR; sizeDue = true; } lodScale = 1; lodLast.t = -1; lastDrop = -1e9; } };")
s = s.replace('renderer.setAnimationLoop(frame)', 'renderer.setAnimationLoop(timed)')
sub('let lastDraw = -1e9;', 'window.__st.more = () => [VOLS.length, pyGeo.instanceCount, FXS.cine ? 1 : 0, Math.round(volScale * 100)];\nlet lastDraw = -1e9;')
sub('let lastDraw = -1e9;', 'const timed = (t) => { const a = performance.now(), n = frames; frame(t); if (frames !== n) window.__st.tick(t, a, performance.now()); };\nlet lastDraw = -1e9;')
sub('const MUSIC = (() => {', 'window.__st.music = () => MUSIC_STATE();\nlet MUSIC_STATE = () => null;\nconst MUSIC = (() => {')
sub("  document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) { el.pause();", "  MUSIC_STATE = () => ({ track: cur, seconds: el ? Math.round(el.currentTime) : 0 });\n  document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) { el.pause();")
if 'cost' in sys.argv[3:]:      # what each part of the picture costs (tools/speedtest/cost.js)
    sub('  renderer.setRenderTarget(rtScene);\n  renderer.render(scene, camera);', '  for (let q = 0; q < (window.__st.rep || 1); q++) { if (window.__st.rep) renderer.shadowMap.needsUpdate = !!window.__st.sh && window.__st.n++ % 3 === 0;\n  renderer.setRenderTarget(rtScene);\n  renderer.render(scene, camera);')
    sub('  fsPass(post, null);\n', '  fsPass(post, null); }\n')
    a = s.index('  downMat.uniforms.uTexel.value.set(1 / rtScene.width'); b = s.index('  fsPass(post, null);', a); s = s[:a] + '  if (!window.__st.noBlur) {\n' + s[a:b] + '  }\n' + s[b:]
    sub('if (!FIXED_PR && t - lastDraw < 29 ', 'if (!FIXED_PR && !window.__st.rep && t - lastDraw < 29 '); sub('const wait = (ms) => new Promise((r) => setTimeout(r, ms / spd()));', 'const wait = (ms) => new Promise((r) => { if (!window.__st.hold) setTimeout(r, ms / spd()); });'); sub('if (!FIXED_PR && now - lastAdjust > 1100', 'if (!FIXED_PR && !window.__st.rep && now - lastAdjust > 1100')
    sub('window.__lt.setGrid(false);', 'window.__lt.setGrid(false); window.__st.X = () => ({ scene, renderer, rtScene, terrain, sky, grass, reeds, BMAT, UMV, UMW, lowTrees: spruces.concat(broads), detail: Object.values(detailSets).flat().flatMap((d) => [d.bark, d.leaves]), fx: NFX.meshes, pyMesh, BARS, lvSay, vol, pyBang, height, light: renderer.extensions.has("EXT_color_buffer_float") ? [THREE.UnsignedInt101111Type, THREE.RGBFormat] : null });')
    sub('dt *= FXS.ts;', 'dt *= window.__st.slow ? 0.01 : FXS.ts;'); sub('const on = VOLS.length > 0;', 'const on = VOLS.length > 0 && !window.__st.noVol;')
    sub('  scene.add(smoke.mesh, hot.mesh, projMesh);', '  scene.add(smoke.mesh, hot.mesh, projMesh); queueMicrotask(() => { NFX.meshes = [smoke.mesh, hot.mesh, projMesh]; });')
    js = open('tools/speedtest/cost.js').read() + open('tools/speedtest/run.js').read()
else: js = ('window.__st.short = true;\n' if 'battles' in sys.argv[3:] else '') + open('tools/speedtest/run.js').read()      # battles: only the two battles, about a minute
i = s.rindex('</script>'); s = s[:i] + js + s[i:]
open(f'{out}/index.html', 'w').write(s)
n = [os.path.join(r, f) for r, _, fs in os.walk(out) for f in fs]; print(len(n), 'files', sum(map(os.path.getsize, n)) >> 10, 'KB, build', build)
