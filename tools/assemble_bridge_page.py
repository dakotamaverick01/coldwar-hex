"""Builds mission-bridge.html from look-test.html pieces plus tools/build_bridge_page_*. Run from repo root."""
import re
L = open('look-test.html').read().split('\n')
sl = lambda a, b: '\n'.join(L[a - 1:b])           # 1-indexed inclusive
head = open('tools/build_bridge_page_head.html').read()
noise = sl(101, 119)
render = sl(165, 400)
helpers = sl(563, 596)
maketrees = sl(619, 635)
roof = sl(643, 649)
looks_post = sl(991, 1146)
import json as _j
world = open('tools/build_bridge_page_world.js').read().replace('//@@MAP_OF@@', _j.dumps(_j.load(open('data/maps/index.json'))))      # which mission is fought on which map
_bk = open('tools/world_buildings.js').read().split('//@@END_PLAN@@')
_af = open('tools/world_afghan.js').read().split('//@@END_GROUND@@')      # the color of the ground is needed before the houses
scene = open('tools/build_bridge_page_scene.js').read().replace('//@@DETAIL_TREES@@', open('tools/world_squares.js').read() + open('tools/world_trees_detail.js').read()).replace('//@@VILLAGE_PLAN@@', _bk[0] + _af[0]).replace('//@@BUILDINGS@@', _bk[1].replace('//@@TOWN@@', open('tools/world_town.js').read())).replace('//@@BRIDGES@@', open('tools/world_norway.js').read() + _af[1] + open('tools/world_heath.js').read() + open('tools/world_bridges.js').read())
cam = open('tools/build_bridge_page_cam.js').read()
_hx = open('tools/hex.js').read().replace('export const ', 'const ').replace('export function ', 'function ')
hexjs = 'const HX = (() => {\n' + _hx + '\nreturn { HEX_W, ROW_DZ, BOARD, hexCenter, hexKey, pointToHex, neighbors, hexDistance, onBoard, boardHexes, hexesWithin, hexRing, line };\n})();\nObject.assign(HX.BOARD, { hx: BOARD.hx, hz: BOARD.hz });      // small and big maps\n'
import json as _json, os as _os, sys as _sys
_sys.path.insert(0, _os.path.join(_os.getcwd(), 'tools'))
import build_home      # the menu page and the menu screens
def _neon(path, names):     # Neon's files are ES modules: wrap each so its helpers can't clash with ours
    src = open(path).read().replace('export function ', 'function ').replace('export const ', 'const ')
    return '(() => {\n' + src + '\nreturn { ' + ', '.join(names) + ' };\n})()'
neon = ('const NEON_PROPS = ' + _neon('neon/props.js', ['buildPropGeo']) + ';\n'
        + 'const NEON_FX = ' + _neon('neon/fx.js', ['createFx']) + ';\n'
        + 'const NEON_WRECKS = ' + _neon('neon/wrecks.js', ['buildWreckGeo']) + ';\n'
        + 'const NEON_STATION = ' + _neon('neon/station.js', ['buildStationGeo']) + ';\n'
        + 'const NEON_NATO = ' + _neon('neon/nato.js', ['natoSymbol']) + ';\n'
        + 'const NEON_NATO_AIR = ' + _neon('neon/nato_air.js', ['airIcon']) + ';\n'
        + 'const NEON_MISSIONS = ' + _neon('neon/missions.js', ['NEON_MISSIONS']) + '.NEON_MISSIONS;\n'
        + 'const NEON_MEN = (() => {\n' + open('neon/infantry_body.js').read().split('\nexport { buildSoldier')[0].replace('export const ', 'const ').replace('export function ', 'function ') + '\nconst BODY = { buildSoldier, createSoldierMB }, { INF_MOVES, poseAt } = (() => {\n' + __import__('re').sub(r'^import .*$', '', open('neon/infantry_moves.js').read(), flags=__import__('re').M).replace('export const ', 'const ').replace('export function ', 'function ') + '\nreturn { INF_MOVES, poseAt }; })();\nreturn { ...BODY, INF_MOVES, poseAt }; })();\n'
        + 'const NEON_HUD_CSS = ' + _json.dumps(open('neon/hud.css').read()) + ';\n')
neon += ('const NEON_CAMP_ART = ' + _neon('neon/campaign_art.js', ['platoonArt', 'rankBadge', 'medal', 'stamp']) + ';\n'
        + 'const NEON_CAMP_TEXT = ' + _neon('neon/campaign_text.js', ['LEADERS', 'RADIO', 'CITATIONS']) + ';\n')
units = neon + open('tools/order_of_battle.js').read() + '\n' + open('tools/landing.js').read() + '\n' + open('tools/commander.js').read() + '\n' + open('tools/tutorial_rules.js').read() + '\n' + open('tools/events.js').read() + '\n' + open('tools/naval_rules.js').read() + '\n' + open('tools/game_rules.js').read() + '\n' + open('tools/save_battle.js').read() + '\n' + open('tools/campaign_rules.js').read() + '\n' + open('tools/war_rules.js').read() + '\n' + open('tools/story.js').read() + '\n' + open('tools/story_baltic.js').read() + '\n' + open('tools/story_norway.js').read() + '\n' + open('tools/sound.js').read() + '\n' + ''.join(open('tools/vehicles/' + f + '.js').read() for f in ('kit', 'nato', 'air', 'soviet', 'norway', 'soldier')) + '\n' + open('neon/british.js').read() + "\nVMAT.uk_smock[0] = 0xf2f2f2; Object.assign(VEH_US, VEH_UK); Object.assign(VEH_AIR, AIR_UK); Object.assign(VEH_AIR._camo, { lynx_tow: 4, gazelle: 4 });      // the smock is painted by the shader like the US cloth\n" + open('tools/build_bridge_page_units.js').read().replace('//@@GROUND_MOVES@@', open('tools/world_camps.js').read() + open('tools/ground_moves.js').read()).replace('//@@SIGNS@@', open('tools/unit_signs.js').read()).replace('//@@SHIPS@@', open('tools/ship_show.js').read()).replace('//@@TUTORIAL@@', open('tools/tutorial_show.js').read()).replace('//@@MINES@@', open('tools/mine_show.js').read()).replace('//@@EVENTS@@', open('tools/event_show.js').read() + '\n' + open('tools/happen_show.js').read() + '\n' + open('tools/heath_show.js').read() + "\n" + open('tools/hof_now.js').read() + '\n' + open('tools/soviet_now.js').read()).replace('//@@MENU@@', build_home.menu_part()).replace('//@@FORCE_SCREEN@@', open('tools/force_screen.js').read()).replace('//@@SAVE@@', open('tools/save_page.js').read()).replace('//@@NAVAL@@', open('tools/naval_show.js').read()).replace('//@@TEAM@@', open('tools/team_orders.js').read()).replace('//@@LESSONS@@', open('tools/lessons.js').read() + '\n' + open('tools/turn_flow.js').read() + '\n' + open('tools/tight_screen.js').read())

# ---- render section edits ----
render = render.replace("new THREE.PerspectiveCamera(50, 1, 0.05, 420)", "new THREE.PerspectiveCamera(35, 1, 0.2, 1400)")
render = render.replace("  uHexW:     { value: 2.0 },", "  uHexW:     { value: 10.0 },\n  uGridAll:  { value: 1 },\n  uRoadTex:  { value: null },")
render = render.replace("float tot = 1.0 - exp(-(dist*uFogDens + max(hf, 0.0)));", "float far = pow(dist/470.0, 4.0);\n  float tot = 1.0 - exp(-(max(dist - 90.0, 0.0)*uFogDens*1.6 + max(hf, 0.0) + far));")
render = render.replace("uniform vec3 uTouch; uniform float uTouchAmt; uniform float uHexW;", "uniform vec3 uTouch; uniform float uTouchAmt; uniform float uHexW; uniform float uGridAll;")
render = render.replace("${opt.ground ? 'varying vec4 vKind; uniform float uSandy;' : ''}", "${opt.ground ? 'varying vec4 vKind; uniform float uSandy; uniform sampler2D uRoadTex;' : ''}")
render = render.replace("if (uTouchAmt > 0.001) {", "if (uTouchAmt > 0.001 || uGridAll > 0.001) {")
render = render.replace("float m = uTouchAmt * (1.0 - smoothstep(uHexW*1.3, uHexW*3.3, r));",
  "float inB = step(abs(vWPos.x), ${BOARD.hx.toFixed(1)}) * step(abs(vWPos.z), ${BOARD.hz.toFixed(1)});\n          float m = max(uTouchAmt * (1.0 - smoothstep(uHexW*1.3, uHexW*3.3, r)), uGridAll*0.45) * inB * (1.0 - 0.5*smoothstep(110.0, 230.0, distance(cameraPosition, vWPos)));\n          gl_FragColor.rgb *= mix(1.0, 0.8, uGridAll * (1.0 - inB));")
render = render.replace("sel * uTouchAmt;", "sel * uTouchAmt * inB;")
# new ground detail: roads come from the baked texture
a = render.index("  // roads and railway bed")
b = render.index("  diffuseColor.rgb *= 0.88 + 0.14*n2 + 0.08*n3;")
road = """  // roads and tracks: distance to the nearest road, baked into a texture (units)
  vec2 ruv = (xz - vec2(-200.0, -220.0)) / vec2(400.0, 440.0);
  vec4 rt = texture2D(uRoadTex, ruv);
  float roadD = rt.r, sideD = rt.g;
  vec3 dirtC = vec3(0.30, 0.25, 0.17) * (0.9 + 0.2*n2);
  float roadM = 1.0 - smoothstep(0.27, 0.31 + fwidth(roadD)*1.5, roadD);
  float sideM = 1.0 - smoothstep(0.18, 0.22 + fwidth(sideD)*1.5, sideD);
  float ruts = (1.0 - smoothstep(0.012, 0.035, abs(roadD - 0.14))) * roadM
             + (1.0 - smoothstep(0.010, 0.03, abs(sideD - 0.09))) * sideM;
  diffuseColor.rgb = mix(diffuseColor.rgb, dirtC, max(roadM, sideM));
  diffuseColor.rgb *= 1.0 - 0.3 * ruts;
"""
render = render[:a] + road + render[b:]
# GLSL_GROUND_DETAIL no longer needs the old helper constants
render = render.replace("sun.shadow.mapSize.set(2048, 2048);", "sun.shadow.mapSize.set(2048, 2048);")
render = render.replace("Object.assign(sun.shadow.camera, { left: -32, right: 32, top: 32, bottom: -32, near: 1, far: 160 });", "Object.assign(sun.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, near: 1, far: 400 });")
render = render.replace("new THREE.SphereGeometry(300, 32, 16)", "new THREE.SphereGeometry(900, 32, 16)")

# ---- looks: keep only D, drop smoke hooks, no buttons ----
lp = looks_post
lp = re.sub(r"  A: \{ // Misty dawn.*?\n  \},\n  B: \{ // Tilt-shift.*?\n  \},\n  C: \{ // Painterly.*?\n  \},\n", "", lp, flags=re.S)
lp = lp.replace("  document.querySelectorAll('#looks button').forEach((b) => b.classList.toggle('on', b.dataset.look === name));\n  try { localStorage.setItem('lt-look2', name); } catch (e) {}\n", "")
lp = lp.replace("document.querySelectorAll('#looks button').forEach((b) => b.addEventListener('click', () => setLook(b.dataset.look)));\n", "")
lp = lp.replace("  sun.position.copy(sunDir).multiplyScalar(80); sun.target.position.set(0, 0, 0);\n", "")
lp = lp.replace("""    smoke.material.uniforms.uPx.value = innerHeight * pr * 0.5 / Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);\n""", "")
lp = lp.replace("hexW", "hexW")
# shared ground look replaces the old block wholesale
import re as _re
_g = open('tools/world_look_ground.glsl').read().strip()
render = _re.sub(r"const GLSL_GROUND_DETAIL = /\* glsl \*/`\{.*?\n\}`;", lambda m: _g, render, flags=_re.S)
# hex grid: soft dark halo plus a thin light core, so it reads on light and dark ground without shouting
render = render.replace("float line = 1.0 - smoothstep(fw*0.5, fw*1.5 + 0.008, e);",
  "float line = 1.0 - smoothstep(fw*0.3, fw*1.1 + 0.004, e);\n          float halo = 1.0 - smoothstep(fw*0.5, fw*2.0 + 0.03, e);")
render = render.replace("gl_FragColor.rgb = mix(gl_FragColor.rgb, lc, line * m * 0.65);",
  "gl_FragColor.rgb *= 1.0 - 0.35 * halo * m;\n          gl_FragColor.rgb = mix(gl_FragColor.rgb, lc, line * m * 0.6);")
# drifting cloud shadows on everything that uses our fog (shared across maps)
render = render.replace("  uTuftFar:  { value: 26 },", "  uTuftFar:  { value: 26 },\n  uCloud:    { value: 0.22 },")
render = render.replace("vec3 fogColAt(vec3 rd){", "uniform float uCloud;\nfloat cloudShade(vec3 wp){ vec2 p = wp.xz*0.011 + vec2(uTime*0.006, uTime*0.0025);\n  float n = lt_noise(p)*0.6 + lt_noise(p*2.3 + 5.0)*0.4;\n  return 1.0 - uCloud * smoothstep(0.5, 0.72, n); }\nvec3 fogColAt(vec3 rd){", 1)
render = render.replace("gl_FragColor.rgb = applyFog(gl_FragColor.rgb, vWPos);", "gl_FragColor.rgb = applyFog(gl_FragColor.rgb * cloudShade(vWPos), vWPos);")
# leaf flutter for detailed tree leaves
render = render.replace("        ${opt.tuft ? `{\n          #ifdef USE_INSTANCING\n            vec3 ipos", "        ${opt.flutter ? `transformed += vec3(sin(uTime*5.0 + position.x*45.0 + position.y*30.0), sin(uTime*6.1 + position.z*40.0)*0.5, cos(uTime*4.3 + position.z*45.0)) * 0.004 * max(transformed.y, 0.0);` : ''}\n        ${opt.tuft ? `{\n          #ifdef USE_INSTANCING\n            vec3 ipos", 1)
# give every patched material a cache key from its options, so different patches never share a shader by accident
render = render.replace("  };\n  return mat;\n}\nfunction patchDepth", "  };\n  mat.customProgramCacheKey = () => 'p' + JSON.stringify(opt);\n  return mat;\n}\nfunction patchDepth", 1)
scene = 'const NEON_TOWN = ' + _neon('neon/town.js', ['buildShell', 'buildExtras', 'buildDamaged', 'PAINT']).replace('c = mix(c, wc, inW * det2);', 'c = mix(c, wc, det2 * inW); totalEmissiveRadiance += vec3(3.2, 1.6, 0.5) * uDusk * inG * inW * (1.0 - mull) * (1.0 - shutClosed) * step(0.45, wSeed) * (1.0 - 0.5 * isEast);') + ';\nconst NEON_TOWN_PROPS = ' + _neon('neon/town_props.js', ['buildTownPropGeo']) + ';\n' + scene
scene = scene.replace('const NEON_TOWN_PROPS = ', '''const NEON_HOF = ''' + _neon('neon/hof.js', ['KINDS', 'buildShell', 'buildExtras', 'buildDamaged']) + ''';
for (const f of ['buildShell', 'buildExtras', 'buildDamaged']) { const own = NEON_TOWN[f]; NEON_TOWN[f] = (K, o, a) => (NEON_HOF.KINDS.includes(o.kind) ? NEON_HOF[f](K, o, a) : own(K, o, a)); }      // city buildings come from their own file
const NEON_TOWN_PROPS = ''', 1)
scene = 'const NEON_COAST = ' + _neon('neon/coast.js', ['buildCoastGeo']) + ';\n' + scene      # the Baltic coast and its ships
scene = 'const NEON_WARSHIPS = ' + _neon('neon/warships.js', ['WARSHIP_LIMITS', 'buildWarshipGeo']) + ';\n' + scene      # Soviet and Polish warships
scene = 'const NEON_FIELD = ' + _neon('neon/field.js', ['buildFieldGeo']) + ';\n' + scene
scene = 'const NEON_BORDER = ' + _neon('neon/border.js', ['buildBorderGeo']) + ';\nconst NEON_RAIL = ' + _neon('neon/rail.js', ['buildRailGeo']) + ';\n' + scene
scene = 'const NEON_ELBE = ' + _neon('neon/elbe.js', ['ELBE_LIMITS', 'buildElbeGeo']) + ';\n' + scene      # the Elbe and the heath: farmhouses, junipers, crossing gear, British wrecks
scene = 'const NEON_BRIDGE = ' + _neon('neon/bridge.js', ['buildBridgeGeo']) + ';\n' + scene      # concrete road bridge with piers and end blocks (Norway)
_st = _neon('neon/streets.js', ['STREET_LIMITS', 'STREET_SIZE', 'STREET_SOLID', 'buildStreetGeo']); _lin = 'function miniLinden(b, cx, cz, y0, h, rCrown, c1 = C.LINDEN_Y1, c2 = C.LINDEN_Y2) {'; assert _lin in _st
scene = 'const NEON_STREETS = ' + _st.replace(_lin, _lin + ' return;') + ';\n' + scene      # Hof's squares and yards; its ball-shaped lindens are left out, the game's own trees stand there
scene = 'const NEON_ROCKS = ' + _neon('neon/rocks.js', ['ROCK_LIMITS', 'buildRockGeo']) + ';\nconst NEON_HEATH = ' + _neon('neon/heath.js', ['buildHeathGeo']) + ';\n' + scene      # rocks of the Salang, plants of the heath
scene = 'const NEON_SALANG = ' + (_neon('neon/salang.js', ['SALANG_LIMITS', 'buildSalangGeo']) if _os.path.exists('neon/salang.js') else 'null') + ';\n' + scene      # the Salang road: villages, galleries, people
scene = 'const NEON_WINTER = ' + _neon('neon/winter.js', ['SNOW_GLSL', 'WHITEWASH_GLSL', 'buildWinterTreeGeo', 'buildWinterGeo']) + ';\nconst NEON_NORWAY = ' + _neon('neon/norway.js', ['buildNorwayGeo']) + ';\nconst NEON_AIRFIELD = ' + _neon('neon/airfield.js', ['AIRFIELD_LIMITS', 'buildAirfieldGeo']) + ';\n' + scene      # the snow and Arctic Norway
scene = 'const NEON_SCENE = ' + _neon('neon/scenery.js', ['buildStoneBridge', 'buildBorderStrip', 'buildRoadSign']) + ';\n' + scene
out = head + noise + '\n' + render + '\n' + world + '\n' + helpers + '\n' + maketrees + '\n' + roof + '\n' + scene + '\n' + lp + '\n' + cam.replace('renderer.setAnimationLoop(frame);', hexjs + units + '\nrenderer.setAnimationLoop(frame);', 1)
open('mission-bridge.html', 'w').write(out)
print('written', len(out))

t=open('mission-bridge.html').read()
t=t.replace("vec2 fid = floor(fr / vec2(2.3, 1.5));","vec2 fid = floor(fr / vec2(6.0, 4.0));")
t=t.replace("fogDens: 0.0014","fogDens: 0.0006")
t=t.replace("exposure: 1.0, sat: 1.06, contrast: 1.06","exposure: 0.96, sat: 1.12, contrast: 1.12")
open('mission-bridge.html','w').write(t)

t=open('mission-bridge.html').read()
t=t.replace("(rowsW - 0.5) * 0.35 * vKind.y * fadeR","(rowsW - 0.5) * 0.2 * vKind.y * fadeR")
open('mission-bridge.html','w').write(t)

# ---- the visual stage goes on top (tools/visual_stage.py + tools/visual/) ----
import sys, os
sys.path.insert(0, os.path.join(os.getcwd(), 'tools'))
import visual_stage
t=visual_stage.apply(open('mission-bridge.html').read())
open('mission-bridge.html','w').write(t)
print('visual stage applied', len(t))

# ---- the menu page, index.html ----
_pick = lambda path, names, var: 'const ' + var + ' = ' + _neon(path, names) + ';\n'
build_home.build(_pick('neon/missions.js', ['NEON_MISSIONS'], 'NEON_MISSIONS_') + 'const NEON_MISSIONS = NEON_MISSIONS_.NEON_MISSIONS;\n' + _pick('neon/campaign_art.js', ['platoonArt', 'rankBadge', 'medal', 'stamp'], 'NEON_CAMP_ART') + _pick('neon/campaign_text.js', ['LEADERS', 'RADIO', 'CITATIONS'], 'NEON_CAMP_TEXT'),
    hexjs.replace('Object.assign(HX.BOARD, { hx: BOARD.hx, hz: BOARD.hz });', ''),
    { 'all': ['mission-bridge.html', 'vendor/three.module.js', 'vendor/three.core.js', 'assets/tex/ground.webp', 'assets/tex/foliage.webp', 'assets/tex/bark.webp', 'assets/tex/tufts.webp', 'data/trees.json', 'data/trees.bin'], 'map': ['data/maps/@.json', 'data/maps/@_h.bin', 'data/maps/@_f.bin'] })

# ---- the visitor counter, on both pages ----
import visit_count; visit_count.add()
