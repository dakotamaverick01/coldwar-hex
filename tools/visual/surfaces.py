# ================= FINE RELIEF AND WEAR (1 Jan 2027): runs after films.py, same rep(old, new) rules =================
# Neon's six tiles (neon/detail on branch neon/design): r, g = slope, b = dirt, 128 = nothing. Packed into assets/tex/detail.webp, 256 px each: 0 painted steel, 1 cast steel, 2 plaster, 3 brick, 4 roof tiles, 5 rock.
# Every surface reads the tile once, along the axis it faces most. Vehicles read two ground textures fewer than before in exchange, so close-ups should not get slower.
rep("U.uGTex.value = GTEX;\n", """U.uGTex.value = GTEX;
U.uDet = { value: await (async () => {
  const N = 256, NL = 6, img = await createImageBitmap(await (await fetch('./assets/tex/detail.webp')).blob(), { colorSpaceConversion: 'none' }), cv = document.createElement('canvas'); cv.width = N; cv.height = N * NL; const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0);
  const t = new THREE.DataArrayTexture(new Uint8Array(g.getImageData(0, 0, N, N * NL).data.buffer), N, N, NL); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
})() };
const GLSL_DET = /* glsl */`uniform mediump sampler2DArray uDet; vec2 dUv = vec2(0.0); vec3 dT = vec3(0.0);
vec3 dRead(vec2 uv, float layer, float k) { dUv = uv; vec3 d = texture(uDet, vec3(uv, layer)).rgb * 2.0 - 1.0; ${params.has('nodet') ? 'd *= 0.0;' : ''} dT = vec3(d.rg * k, d.b); return d; }
vec2 dAxis(vec3 p, vec3 n) { n = abs(n); return n.y > max(n.x, n.z) ? p.xz : n.x > n.z ? p.zy : p.xy; }
vec3 dBump(vec3 eye, vec3 N) { vec3 q0 = dFdx(eye), q1 = dFdy(eye); vec2 s0 = dFdx(dUv), s1 = dFdy(dUv); vec3 a = cross(q1, N), b = cross(N, q0), T = a * s0.x + b * s1.x, B = a * s0.y + b * s1.y; float m = max(dot(T, T), dot(B, B)); return m < 1e-12 ? N : normalize(N + (T * dT.x + B * dT.y) * inversesqrt(m)); }
`;
""")
rep("        ${GLSL_FOG}\n        ${opt.hex ? GLSL_HEX : ''}", "        ${GLSL_FOG}\n        ${opt.unit || opt.building || opt.detail ? GLSL_DET : ''}\n        ${opt.hex ? GLSL_HEX : ''}")
rep("    if (opt.wet) {\n      sh.fragmentShader = sh.fragmentShader\n", """    if (opt.unit || opt.building || opt.detail) sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\\n      normal = dBump(-vViewPosition, normal);');
    if (opt.detail) { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\\nvarying vec3 vDN;').replace('#include <project_vertex>', '#include <project_vertex>\\nvDN = normal;');      // pieces that are already in the place where they stand
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\\nvarying vec3 vDN;').replace('#include <color_fragment>', `#include <color_fragment>
        { vec3 d = dRead(dAxis(vWPos, vDN) * ${opt.detail === 'rock' ? '0.34' : '0.62'}, ${opt.detail === 'rock' ? '5.0' : '2.0'}, ${opt.detail === 'rock' ? '3.0' : '1.6'}); diffuseColor.rgb *= 1.0 + d.b * ${opt.detail === 'rock' ? '1.5' : '1.0'} - 0.28 * length(d.rg); }`); }
    if (opt.wet) {\n      sh.fragmentShader = sh.fragmentShader\n""")
# vehicles
rep("vec4 g1 = texture(uGTex, vec3(tq.zy, 1.0)) * bn.x + texture(uGTex, vec3(tq.xz, 1.0)) * bn.y + texture(uGTex, vec3(tq.xy, 1.0)) * bn.z;      // scanned soil: colour", "vec2 ta = dAxis(tq, vON); vec4 g1 = texture(uGTex, vec3(ta, 1.0)); vec3 dt = vec3(0.0); if (vCamo > -3.6 && vCamo < 5.5 && floor(vCamo + 0.01) != -2.0) { float cst = step(1.5, vCamo) * step(vCamo, 2.6) * step(0.1, fract(vCamo + 0.01)); dt = dRead(ta * 0.62, cst, cst > 0.5 ? 0.9 : 2.7); }      // scanned soil: colour")
rep("          float lum = dot(diffuseColor.rgb, vec3(0.3, 0.6, 0.1));\n", "          diffuseColor.rgb *= 1.0 + 1.3 * dt.b - 0.45 * length(dt.rg); float lum = dot(diffuseColor.rgb, vec3(0.3, 0.6, 0.1));\n")
# houses: t is the paint (GLSL_BUILDING), w is metres along and up the wall
rep("'  if (t > 19.5 && t < 29.5 || t > 31.5) { c = diffuseColor.rgb;\\n'", "'  { bool rt = t > 9.5 && t < 10.5; float ly = rt ? 4.0 : t > 11.5 && t < 12.5 ? 3.0 : t > 2.5 && t < 3.5 ? 5.0 : 2.0; if (t < 1.5 || rt || ly != 2.0 || t > 19.5 && t < 29.5) { vec3 d = dRead(rt ? vec2(w.x / 0.24 + 0.5 * mod(floor(w.y / 0.33), 2.0), w.y / 0.33 * 1.25) / 10.0 : w / (ly == 5.0 ? 5.0 : ly == 3.0 ? 2.4 : 4.2), ly, rt ? 1.6 : 1.5); c *= 1.0 + d.b * 1.1 - 0.5 * length(d.rg); } }\\n  if (t > 19.5 && t < 29.5 || t > 31.5) { c = diffuseColor.rgb * (1.0 + dT.b * 1.0);\\n'")
# rocks at Salang, houses there
rep("const own = lots.filter((l) => l.L && !l.gone), down = (x, z) =>", "NOR.rock = patch(new THREE.MeshStandardMaterial({ color: 0xbfb8ae, vertexColors: true, roughness: 0.95 }), { detail: 'rock' }); NOR.mat = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }), { detail: 'wall' }); const own = lots.filter((l) => l.L && !l.gone), down = (x, z) =>")
rep("const M = S.mesh(NOR.mat); if (M) { M.name = 'crags';", "const M = S.mesh(NOR.rock); if (M) { M.name = 'crags';")
rep("function afPiece(name) {\n", "const AF_ROCK = { crag_a: 'crag_1', crag_b: 'crag_2', crag_c: 'crag_3', crag_d: 'crag_4', ledge_a: 'ledge_1', ledge_b: 'ledge_2', ledge_c: 'ledge_3' };\nfunction afPiece(name) {\n  { const far = /_far$/.test(name) ? '_far' : '', q = AF_ROCK[name.replace(/_far$/, '')] || NEON_ROCKS.ROCK_LIMITS[name] && name; if (q) return NEON_ROCKS.buildRockGeo(THREE, q + (q === name ? '' : far)); }\n")
rep("['crag_a', 'crag_b', 'crag_c'][Math.floor(h(20) * 3)], 0, a0", "['crag_a', 'crag_b', 'crag_c', 'crag_d'][Math.floor(h(20) * 4)], 0, a0")
rep("at('crag_b_far', i, h(i + 3) * 6.28, 1.6 + h(i + 9) * 2.9, 0.28 + h(i + 40) * 0.45);", "at(h(i + 60) < 0.25 ? 'rubble_' + (1 + i % 2) : 'boulder_' + (1 + Math.floor(h(i + 50) * 4)), i, h(i + 3) * 6.28, 1.6 + h(i + 9) * 2.9, 0.9 + h(i + 40) * 1.3);")
# the heath: Neon's junipers, and here and there broom, a young birch or moor grass
rep("cells.get(ck).put(bush, x, height(x, z) - 0.02, z, hash2(i, 7) * 6.28, 1.35 + hash2(i, 17) * 1.5); }", """const S = cells.get(ck), put = (n, a, r, s, j) => { const gx = x + Math.cos(a) * r, gz = z + Math.sin(a) * r; if (roadDistAt(gx, gz) > 0.8) S.put(heathPiece(n), gx, height(gx, gz) - 0.03, gz, a * 7 + j, s); }, q = hash2(i, 29), a0 = hash2(i, 7) * 6.28;
    if (q < 0.72) for (let j = 0; j < 3; j++) put('juniper_' + [4, 3, 2, 1, 4, 3][Math.floor(hash2(i, 70 + j) * 6)], a0 + j * 2.1, 0.45 + 0.5 * hash2(i, 80 + j), 2.1 + hash2(i, 90 + j) * 1.5, j); else if (q < 0.86) { put('juniper_4', a0, 0.4, 2.7, 0); put('moorgrass_1', a0 + 3, 0.8, 2.4, 1); } else if (q < 0.94) for (let j = 0; j < 2; j++) put('birch_young_' + (1 + j), a0 + j * 2.6, 0.6, 2.0 + hash2(i, 90 + j) * 0.9, j); else put('heath_stone', a0, 0, 1.6, 0);
    for (let j = 0; j < 2; j++) put('moorgrass_' + (1 + j), a0 + 1 + j * 2.9, 0.9 + hash2(i, 51 + j), 2.0 + hash2(i, 61 + j), j); }""")
rep("  /* junipers stand in loose groups;", "  const HP = new Map(), heathPiece = (n) => { let g = HP.get(n); if (!g) { g = NEON_HEATH.buildHeathGeo(THREE, n); if (g.index) g = g.toNonIndexed(); HP.set(n, g); } return g; };\n  /* junipers stand in loose groups;")
# contact shadows
rep("const SQUAD_CACHE = new Map();", open('tools/visual/surfaces.js').read() + "const SQUAD_CACHE = new Map();")
rep("L.im.setMatrixAt(o, _mm); L.im.setColorAt", "L.im.setMatrixAt(o, _mm); if (v.near) { const p = m.stance === 'prone' || m.dead; csPut(_mm, p ? 1.05 : 0.5, p ? 0.5 : 0.5, 0.62); } L.im.setColorAt")
rep("  menTick(dt); tickFalling(dt);", "  menTick(dt); csTick(); tickFalling(dt);")
