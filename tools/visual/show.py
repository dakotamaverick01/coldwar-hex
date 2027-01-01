# ================= THE SHOWPIECE (1 Jan 2027, trial): mission 2 gets a new picture: light, land, woods, water, camera and smoke together. ?plain shows the old one. Runs before thrift.py =================
SH = open('tools/visual/show.js').read()
rep("const U = {\n", "const SHOW = (() => { let m = params.get('m'); try { m = m || localStorage.getItem('af-battle-m'); } catch (e) {} return m === '2' && !params.has('map') && !params.has('plain'); })();      // the showpiece battle, tools/visual/show.js\nconst U = {\n")
# ---- land: strong, separate field colors, sunlit meadows, dark woods
rep("sh.fragmentShader = (opt.bake ? '#define GBAKE\\n' : '') + sh.fragmentShader.replace(", "sh.fragmentShader = (opt.bake ? '#define GBAKE\\n' : '') + (SHOW ? '#define SHOW\\n' : '') + sh.fragmentShader.replace(")
rep("    fc *= (0.88 + 0.24 * h2) * (0.84 + 0.20 * m2 + 0.14 * n1);", """    #ifdef SHOW
      float h4 = lt_hash(fidv + 21.7);
      fc = kindF < 0.5 ? mix(vec3(0.082, 0.050, 0.030), vec3(0.128, 0.078, 0.046), h3) : kindF < 1.5 ? mix(vec3(0.330, 0.222, 0.074), vec3(0.400, 0.290, 0.112), h3) : kindF < 2.5 ? mix(vec3(0.046, 0.092, 0.024), vec3(0.078, 0.132, 0.034), h3) : kindF < 3.5 ? mix(vec3(0.088, 0.106, 0.032), vec3(0.176, 0.156, 0.056), h3) : vec3(0.235, 0.170, 0.066);
      if (kindF > 1.5 && kindF < 2.5 && h4 > 0.88) fc = vec3(0.380, 0.290, 0.040);      // white mustard in flower: sown after the harvest, it blooms in October
      fc *= 0.90 + 0.28 * smoothstep(0.3, 0.7, m3) * (kindF < 0.5 ? 0.4 : 1.0);
    #endif
    fc *= (0.88 + 0.24 * h2) * (0.84 + 0.20 * m2 + 0.14 * n1);""")
rep("    base = mix(base * (0.85 + 0.3 * m2), grassC, vKind.x); plant = vKind.x * 0.42;", """    #ifdef SHOW
      grassC = mix(vec3(0.074, 0.092, 0.028), vec3(0.186, 0.150, 0.060), smoothstep(0.25, 0.75, m1 * 0.45 + m3 * 0.55)) * (0.78 + 0.28 * m2 + 0.18 * n1);
    #endif
    base = mix(base * (0.85 + 0.3 * m2), grassC, vKind.x); plant = vKind.x * 0.42;""")
# ---- woods: closer, wider, no two alike, with whole stands of gold
rep("const X0 = -190, X1 = 190, Z0 = -210, Z1 = 210, step = 1.2;", "const X0 = -190, X1 = 190, Z0 = -210, Z1 = 210, step = SHOW ? 1.02 : 1.2;")
rep("(HEATH ? 0.30 : 0.05) + 0.2 * lowness + 0.26 * smooth(0.60, 0.80, vnoise(jx * 0.07 + 31, jz * 0.07));", "(HEATH ? 0.30 : 0.05) + 0.2 * lowness + (SHOW ? 0.75 * smooth(0.50, 0.66, vnoise(jx * 0.055 + 31, jz * 0.055)) : 0.26 * smooth(0.60, 0.80, vnoise(jx * 0.07 + 31, jz * 0.07)));")
rep("s.set(sc * 1.20, sc * (0.74 + rand() * 0.52), sc * 1.20)", "SHOW ? s.set(sc * 1.42, sc * (0.66 + rand() * 0.60), sc * 1.42) : s.set(sc * 1.20, sc * (0.74 + rand() * 0.52), sc * 1.20)")
OLDA = "[[1.25, 0.81, 0.44], [1.51, 1.14, 0.55], [0.95, 0.6, 0.39], [1.58, 1.32, 0.67], [0.92, 0.95, 0.49], [0.79, 0.86, 0.46], [0.65, 0.81, 0.44], [1.28, 0.76, 0.4], [1.07, 0.99, 0.51], [0.86, 0.69, 0.42]].map((c) => new THREE.Color().setRGB(...c)), [1.05, 1.95], 'broad')"
rep(OLDA, "(SHOW ? [[1.55, 0.74, 0.28], [1.85, 1.22, 0.38], [1.10, 0.48, 0.25], [1.95, 1.42, 0.46], [1.05, 0.98, 0.40], [0.74, 0.84, 0.38], [1.60, 0.98, 0.34], [1.25, 0.58, 0.26], [1.30, 1.08, 0.42], [1.00, 0.66, 0.34]] : " + OLDA.split('.map(')[0] + ").map((c) => new THREE.Color().setRGB(...c)), [1.05, 1.95], 'broad')")
rep("spruces.concat(broads).forEach((m) => scene.add(m));", SH.split('/* ---- smoke over')[0] + """if (SHOW) { const hq = showHedges(), pal = [[0.62, 0.72, 0.26], [0.80, 0.82, 0.28], [0.52, 0.66, 0.26], [1.20, 0.80, 0.26], [1.45, 0.66, 0.22], [0.70, 0.74, 0.30]].map((c) => new THREE.Color().setRGB(...c)); broads.push(...chunked(broadFar, hq.bush, pal, [0.34, 0.66], 'broad'), ...chunked(broadFar, hq.tree, pal, [0.9, 1.5], 'broad')); window.__hedge = [hq.bush.length, hq.tree.length]; }
spruces.concat(broads).forEach((m) => scene.add(m));""")
# ---- water: from above it shows the sky, so the river reads as a river
rep("    vec3 c = body * (1.0 - fres) + mir * fres", "    ${SHOW ? 'if (!brook) fres = max(fres, 0.34);' : ''} vec3 c = body * (1.0 - fres) + mir * fres")
# ---- light and camera
rep("function missionLook(id) {", """if (SHOW) MISSION_LOOK[2] = { t: 9 * 60 + 40, sunEl: 20, sunAz: -14, sunCol: [1.0, 0.77, 0.48], sunI: 12.5, hemiSky: [0.42, 0.55, 0.90], hemiGnd: [0.42, 0.33, 0.18], hemiI: 1.75, fogCol: [0.52, 0.66, 0.92], fogDens: 0.0008, hA: 0.0008, hB: 1.0, hH: 0.7, patchy: 0.9,
  zenith: [0.07, 0.21, 0.58], horizon: [0.74, 0.72, 0.78], exposure: 3.1, sat: 1.24, contrast: 1.55, bloom: 0.24, cover: 0.0, cloud: 0.46, lift: [0.0, 0.006, 0.020], gain: [1.05, 1.0, 0.93], vig: 0.14, pitchMax: 0.94 };
function missionLook(id) {""")
rep("pyMesh.visible = false; scene.add(pyMesh);", "pyMesh.visible = false; scene.add(pyMesh);\n" + SH[SH.index('/* ---- smoke over'):])
# ---- roofs of fired clay that answer the sun
rep("const ROOFS = [lin(0xa9695a), lin(0x945f50), lin(0x9c7460), lin(0x6e5c50), lin(0xb0735c), lin(0x66676a), lin(0x8e5a4a)];", "const ROOFS = (SHOW ? [0xd0694a, 0xbc5a40, 0xc4745a, 0x8e5a48, 0xdc7a54, 0x6a6a70, 0xb45640] : [0xa9695a, 0x945f50, 0x9c7460, 0x6e5c50, 0xb0735c, 0x66676a, 0x8e5a4a]).map((c) => lin(c));")
rep("  vec2 w = vBUv; float t = floor(vBMat.x + 0.5),", "  ${SHOW ? 'if (inverseTransformDirection(normalize(vNormal), viewMatrix).y > 0.3) { float rg = dot(diffuseColor.rgb, vec3(0.33)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(rg * 2.3 + 0.02, rg * 0.90 + 0.006, rg * 0.50), 0.66); }' : ''}\n  vec2 w = vBUv; float t = floor(vBMat.x + 0.5),")
# ---- roads: warm, pale and dusty, so they lead the eye (blue skylight turned the old gray purple)
rep("    base = mix(base, trk, sM); base = mix(base, asp, rM);", "    #ifdef SHOW\n      asp = asp * vec3(1.62, 1.36, 0.92); trk *= vec3(1.20, 1.10, 0.90);\n    #endif\n    base = mix(base, trk, sM); base = mix(base, asp, rM);")
# ---- the strong sun lights the land, but must not bleach the sky, the haze and the grass with it
rep("U.uSunCol.value.setRGB(...cur.sunCol).multiplyScalar(cur.sunI * 0.45);", "U.uSunCol.value.setRGB(...cur.sunCol).multiplyScalar(cur.sunI * (SHOW && cur.sunI > 9 ? 0.29 : 0.45));")
