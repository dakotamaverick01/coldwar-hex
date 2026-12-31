# ================= THIRD PASS (22 Dec): runs after edits.py and rich.py, same rep(old, new) rules =================

# ---------- 1. trees: photo foliage needs neutral tints, no second darkening, and whole trees step aside instead of dissolving into dots ----------
rep("[lin(0x35552b), lin(0x436333), lin(0x2c4a28), lin(0x55703a), lin(0x3b5a3a), lin(0x6b7a3c)], [1.1, 2.5], 'spruce'",
    "[[0.58, 0.70, 0.86], [0.50, 0.62, 0.80], [0.64, 0.72, 0.80], [0.45, 0.57, 0.76], [0.56, 0.70, 0.92], [0.70, 0.74, 0.74]].map((c) => new THREE.Color().setRGB(...c)), [1.25, 2.7], 'spruce'")
AUT = "[[1.25, 0.81, 0.44], [1.51, 1.14, 0.55], [0.95, 0.6, 0.39], [1.58, 1.32, 0.67], [0.92, 0.95, 0.49], [0.79, 0.86, 0.46], [0.65, 0.81, 0.44], [1.28, 0.76, 0.4], [1.07, 0.99, 0.51], [0.86, 0.69, 0.42]].map((c) => new THREE.Color().setRGB(...c))"
rep("[lin(0xb5651d), lin(0xc98a2b), lin(0x9c3d1c), lin(0xd4a73c), lin(0x6f7a2c), lin(0x8e5a22)], [1.0, 1.7], 'broad'", AUT + ", [1.05, 1.95], 'broad'")
rep("[lin(0x8e9a3a), lin(0xb5651d), lin(0xc98a2b), lin(0x6f7a2c)], [0.7, 0.95], 'broad'", AUT + ", [0.75, 1.1], 'broad'")
rep("if (opt.wind && !opt.imp) sh.fragmentShader", "if (opt.wind && !opt.imp && !opt.leaf) sh.fragmentShader")
rep("""        if (lt_ign(gl_FragCoord.xy + 5.0) > smoothstep(1.5, 5.0, 1.0 / gl_FragCoord.w)) discard;      // never fill the screen with one branch
        if (uCut.w > 1.0 && 1.0 / gl_FragCoord.w < uCut.z) { vec2 cd = (gl_FragCoord.xy - uCut.xy) / uCut.w; cd.y *= cd.y < 0.0 ? 0.36 : 1.2; if (lt_ign(gl_FragCoord.xy + 17.0) > smoothstep(0.75, 1.5, length(cd))) discard; }
""", "        if (1.0 / gl_FragCoord.w < 0.9) discard;\n")

# ... and when a tree does step aside, or swaps to its detailed shape, it thins out in clumps of leaves fixed to the tree, never in screen dots
rep("0.00583715)))); }')", "0.00583715)))); }\\nfloat lt_h3(vec3 p){ p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }\\nfloat lt_n3(vec3 p){ vec3 i = floor(p), f = p - i; f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(lt_h3(i), lt_h3(i + vec3(1,0,0)), f.x), mix(lt_h3(i + vec3(0,1,0)), lt_h3(i + vec3(1,1,0)), f.x), f.y), mix(mix(lt_h3(i + vec3(0,0,1)), lt_h3(i + vec3(1,0,1)), f.x), mix(lt_h3(i + vec3(0,1,1)), lt_h3(i + vec3(1,1,1)), f.x), f.y), f.z); }')")
rep("(inv ? 'if (lt_ign(gl_FragCoord.xy) < 1.0 - vFade) discard;' : 'if (lt_ign(gl_FragCoord.xy) > vFade) discard;')", """`
      #ifdef DEPTH_PACKING
        if (lt_ign(gl_FragCoord.xy) > vFade) discard;
      #else
        if (vFade < 0.999) { vec3 lp = cameraPosition - (vec4(vViewPosition, 0.0) * viewMatrix).xyz; float ln = clamp((lt_n3(lp * 6.5) * 0.7 + lt_n3(lp * 19.0) * 0.3 - 0.22) / 0.56, 0.001, 0.999); if (${inv ? 'ln < 1.0 - vFade' : 'ln > vFade'}) discard; }
      #endif`""")

# ---------- 2. film response: AgX (as in Blender and three.js) keeps bright and strong colours natural, where the old curve pushed greens toward neon ----------
rep("vec3 aces(vec3 x){ return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14), 0.0, 1.0); }", """vec3 agx(vec3 c){
      const mat3 A = mat3(0.842479062253094, 0.0423282422610123, 0.0423756549057051, 0.0784335999999992, 0.878468636469772, 0.0784336, 0.0792237451477643, 0.0791661274605434, 0.879142973793104);
      const mat3 B = mat3(1.19687900512017, -0.0528968517574562, -0.0529716355144438, -0.0980208811401368, 1.15190312990417, -0.0980434501171241, -0.0990297440797205, -0.0989611768448433, 1.15107367264116);
      c = clamp((log2(max(A * c, 1e-10)) + 12.47393) / 16.5, 0.0, 1.0); vec3 x2 = c * c, x4 = x2 * x2;
      c = 15.5 * x4 * x2 - 40.14 * x4 * c + 31.96 * x4 - 6.868 * x2 * c + 0.4298 * x2 + 0.1191 * c - 0.00232;
      c = pow(max(c, 0.0), vec3(1.0 + 0.32 * uContrast)); float l = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = mix(vec3(l), c, uSat);      // the look: a little more punch and colour
      return pow(max(B * c, 0.0), vec3(2.2)); }""")
rep("c = aces(c * uExposure);", "c = agx(c * uExposure);")
rep("""      float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c = mix(vec3(l), c, uSat);
      c = toSRGB(clamp(c, 0.0, 1.0));
      c = clamp((c - 0.5) * uContrast + 0.5, 0.0, 1.0);""", "      c = toSRGB(clamp(c, 0.0, 1.0));")
rep("exposure: 0.90, sat: 1.12, contrast: 1.12, vig: 0.22", "exposure: 1.35, sat: 1.24, contrast: 1.0, vig: 0.20")

# ---------- 3. ground: new recipe, one baked picture for the map view, soft field edges, shade and fallen leaves under trees ----------
sub(r"const GLSL_GROUND_DETAIL = /\* glsl \*/`\{.*?\n\}`;", open('tools/visual/ground.glsl').read().strip())
rep(".replace('#include <fog_fragment>', `gl_FragColor.rgb = applyFog(gl_FragColor.rgb * cloudShade(vWPos), vWPos);`);", ".replace('#include <fog_fragment>', opt.bake ? 'gl_FragColor = gB;' : `gl_FragColor.rgb = applyFog(gl_FragColor.rgb * cloudShade(vWPos), vWPos);`);")
rep("    if (opt.ground) sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', `", "    if (opt.ground) sh.fragmentShader = (opt.bake ? '#define GBAKE\\n' : '') + sh.fragmentShader.replace('#include <color_fragment>', `")
rep("post.uniforms.uRain.value = k.rain;", "post.uniforms.uRain.value = k.rain; bakeGround();")

# ---------- 4. earthworks: low banks that melt into the field, real soil on every slope, smaller pits for men on foot ----------
sub(r"const bermMat = \(\(\) => \{.*?return m; \}\)\(\);", r"""const bermMat = (() => { const m = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, alphaToCoverage: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), { berm: true }), prev = m.onBeforeCompile;
  m.onBeforeCompile = (sh, rr) => { prev(sh, rr); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform mediump sampler2DArray uGTex; uniform sampler2D uGBake, uGAO; vec3 bmpG;').replace('#include <color_fragment>', `
    { vec3 k = vColor.rgb; float edge = vColor.a; vec3 gn = abs(normalize(cross(dFdx(vWPos), dFdy(vWPos)))); vec2 pu = vWPos.xz * 0.55, ps = vec2(vWPos.x * 0.7 + vWPos.z * 0.7, vWPos.y) * 0.55; float wy = smoothstep(0.35, 0.75, gn.y);
      vec4 s = mix(texture(uGTex, vec3(ps, 1.0)), texture(uGTex, vec3(pu, 1.0)), wy), t = texture(uGTex, vec3(pu * 1.3, 0.0)); vec2 gu = (vWPos.xz + vec2(200.0, 220.0)) / vec2(400.0, 440.0); vec3 fld = texture2D(uGBake, gu).rgb; fld *= fld;
      float turf = smoothstep(0.42, 0.62, k.g + (t.a - 0.5) * 0.7), n = lt_noise(vWPos.xz * 1.7);
      vec3 soil = mix(vec3(0.150, 0.106, 0.070), vec3(0.092, 0.064, 0.043), k.b * 0.75 + (n - 0.5) * 0.5) * mix(vec3(1.0), s.rgb * 2.0, 0.75) * (0.7 + 0.6 * s.a);
      diffuseColor.rgb = mix(soil, fld * mix(vec3(1.0), t.rgb * 2.0, 0.5) * vec3(0.92, 0.88, 0.80), turf) * mix(0.55, 1.0, texture2D(uGAO, gu).r) * (1.0 - 0.3 * uRainy); diffuseColor.a = smoothstep(0.18, 0.62, edge + (s.a - 0.5) * 0.7 + (n - 0.5) * 0.25);
      float e = 0.006; bmpG = vec3(texture(uGTex, vec3(pu + vec2(e, 0.0), 1.0)).a - texture(uGTex, vec3(pu, 1.0)).a, 0.0, texture(uGTex, vec3(pu + vec2(0.0, e), 1.0)).a - texture(uGTex, vec3(pu, 1.0)).a) * 3.4 * (1.0 - turf * 0.5); }`)
    .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(normal - (viewMatrix * vec4(clamp(bmpG, -0.7, 0.7), 0.0)).xyz);').replace('uniform mediump sampler2DArray uGTex;', 'uniform mediump sampler2DArray uGTex; uniform float uRainy;'); };
  return m; })();""")
rep("const S0 = 0.86, src = bermGeo.attributes, N = src.position.count, P = new Float32Array(v.mem.length * N * 3), C = new Float32Array(v.mem.length * N * 3)", "const S0 = v.u.ty.foot ? 0.52 : 0.74, src = bermGeo.attributes, N = src.position.count, P = new Float32Array(v.mem.length * N * 3), C = new Float32Array(v.mem.length * N * 4)")
rep("P[o + 2] = wz; C[o] = src.color.getX(i); C[o + 1] = src.color.getY(i); C[o + 2] = src.color.getZ(i); }", "P[o + 2] = wz; C.set([src.color.getX(i), src.color.getY(i), src.color.getZ(i), src.color.getW(i)], (q * N + i) * 4); }")
rep("g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setIndex(idx); g.computeVertexNormals();\n  v.berm", "g.setAttribute('color', new THREE.BufferAttribute(C, 4)); g.setIndex(idx); g.computeVertexNormals();\n  v.berm")

# ---------- 5. light: a clear, bright October morning; haze only near the horizon, never when looking straight down ----------
rep("max(dist - 150.0, 0.0)", "max(dist - max(150.0, cameraPosition.y * 1.7), 0.0)")
rep("pow(dist/uFarV.x, 4.0)", "pow(max(dist - cameraPosition.y * 0.9, 0.0)/uFarV.x, 4.0)")
rep("exposure: 1.35, sat: 1.24, contrast: 1.0, vig: 0.20", "exposure: 1.85, sat: 1.30, contrast: 1.15, vig: 0.16")

# ---------- 6. vehicles: real paint colours, worn edges, shaded gaps, dust and mud from the photo-scanned soil (see vehicle_finish.js) ----------
rep("const MODEL_CACHE = new Map();", open('tools/visual/vehicle_finish.js').read() + "const MODEL_CACHE = new Map();")
rep("  const hull = new THREE.Mesh(c.hull, UMV); hull.userData.lod = c;", """  if (type !== 'team' && !c.done) { c.done = true; finishModel(c, true); if (c.hi && !c.mkHi) { c.hi.tX = c.tX; c.hi.tY = c.tY; finishModel(c.hi); } }
  const hull = new THREE.Mesh(c.hull, UMV); hull.userData.lod = c;""")
rep("attribute float aCamo; varying float vCamo; varying vec3 vOP;' : ''}`)", "attribute float aCamo; attribute vec4 aF; varying float vCamo; varying vec3 vOP, vON; varying vec4 vF;' : ''}`)")
rep("vCamo = aCamo; vOP = position;", "vCamo = aCamo; vOP = position; vON = normal; vF = aF;")
rep("${opt.unit ? 'varying float vCamo; varying vec3 vOP;' : ''}", "${opt.unit ? 'varying float vCamo; varying vec3 vOP, vON; varying vec4 vF; uniform mediump sampler2DArray uGTex; float uRg = 0.0;' : ''}")
sub(r"        if \(vCamo > 0\.5\) \{\n.*?diffuseColor\.rgb \*= 0\.88 \+ 0\.24 \* lt_noise\(vWPos\.xz \* 9\.0 \+ vWPos\.y \* 7\.0\);`\)", """        { vec3 bn = abs(vON); bn /= bn.x + bn.y + bn.z + 1e-4; float has = step(1e-4, vF.x + vF.y + vF.z), ao = mix(1.0, vF.w, has), up = vON.y;
          vec3 tq = vOP * 0.9 + vec3(3.7, 1.3, 5.1); vec4 g1 = texture(uGTex, vec3(tq.zy, 1.0)) * bn.x + texture(uGTex, vec3(tq.xz, 1.0)) * bn.y + texture(uGTex, vec3(tq.xy, 1.0)) * bn.z;      // scanned soil: colour and height
          float n1 = lt_noise(vOP.xz * 2.3 + vOP.y * 1.7), n2 = lt_noise(vOP.xz * 7.0 + vOP.y * 9.0), grit = g1.a - 0.5;
          float painted = step(0.5, vCamo), low = has * step(fract(vCamo + 0.01), 0.1);
          if (vCamo > 0.5) {
            vec2 q = vec2(vOP.x * 1.05 + vOP.y * 0.8, vOP.z * 1.3 - vOP.y * 1.0) + 11.0; q += (vec2(lt_noise(q * 1.7), lt_noise(q * 1.7 + 9.0)) - 0.5) * 1.1;
            float f1 = lt_noise(q * 1.05), f2 = lt_noise(q * vec2(1.0, 1.9) + 31.0), w1 = fwidth(f1) + 0.012, w2 = fwidth(f2) + 0.012; bool su = vCamo > 1.5;
            vec3 cm = su ? vec3(0.080, 0.100, 0.044) : vec3(0.060, 0.080, 0.046), br = su ? vec3(0.170, 0.138, 0.084) : vec3(0.118, 0.078, 0.053);      // 4BO green and sand; NATO green, brown, black
            cm = mix(cm, br, smoothstep(-w1, w1, f1 - (su ? 0.80 : 0.56))); cm = mix(cm, vec3(0.020, 0.021, 0.021), smoothstep(-w2, w2, f2 - (su ? 2.0 : 0.71)));
            if (vCamo > 2.5) {      // aircraft: 3 = Soviet green and sand over blue, 4 = US helicopter green, 5 = A-10 dark greens and grey
              float f3 = lt_noise(q * 0.8 + 5.0), w3 = fwidth(f3) + 0.02;
              if (vCamo > 6.5) cm = mix(vec3(0.150, 0.168, 0.185), vec3(0.235, 0.252, 0.268), smoothstep(-w3, w3, f3 - 0.62 + 0.5 * step(vON.y, -0.1)));      // 7 = Norwegian F-16, two greys
              else if (vCamo > 5.5) {     // 6 = US woodland cloth, small blotches
                vec2 c = vec2(vOP.x + vOP.y * 0.6, vOP.z - vOP.y * 0.8) * 13.0; c += (vec2(lt_noise(c * 1.9), lt_noise(c * 1.9 + 9.0)) - 0.5) * 0.9; float a1 = lt_noise(c), a2 = lt_noise(c * 1.1 + 17.0), a3 = lt_noise(c * vec2(1.7, 1.2) + 40.0), wc = fwidth(c.x) * 0.6 + 0.02;
                cm = mix(vec3(0.075, 0.100, 0.044), vec3(0.190, 0.165, 0.098), smoothstep(-wc, wc, a1 - 0.60)); cm = mix(cm, vec3(0.098, 0.064, 0.038), smoothstep(-wc, wc, a2 - 0.58)); cm = mix(cm, vec3(0.022, 0.023, 0.020), smoothstep(-wc, wc, a3 - 0.74)); }
              else if (vCamo < 3.5) { cm = mix(vec3(0.062, 0.084, 0.040), vec3(0.175, 0.142, 0.088), smoothstep(-w3, w3, f3 - 0.52)); cm = mix(cm, vec3(0.200, 0.275, 0.330), smoothstep(-0.30, -0.50, vON.y)); }
              else if (vCamo < 4.5) cm = vec3(0.046, 0.054, 0.034);
              else { cm = mix(vec3(0.038, 0.058, 0.036), vec3(0.078, 0.092, 0.050), smoothstep(-w3, w3, f3 - 0.50)); cm = mix(cm, vec3(0.066, 0.070, 0.070), smoothstep(-w2, w2, f2 - 0.60)); } }
            diffuseColor.rgb = diffuseColor.rgb * cm * (0.86 + 0.28 * n1) * (1.0 + 0.5 * grit); }
          else diffuseColor.rgb *= 0.85 + 0.6 * (g1.a - 0.25);
          float lum = dot(diffuseColor.rgb, vec3(0.3, 0.6, 0.1));
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(lum) * vec3(1.04, 1.0, 0.90) + 0.006, 0.10 + 0.14 * max(up, 0.0));      // sun-bleached on top
          float ed = min(vF.x, min(vF.y, vF.z)), wd = 0.007 + 0.011 * smoothstep(-0.1, 0.35, grit + n1 - 0.45), fe = fwidth(ed) + 0.002;
          float wear = has * painted * (1.0 - smoothstep(wd - fe, wd + fe, ed)) * clamp(0.022 / (fe + 0.012), 0.0, 1.0) * (0.35 + 0.65 * smoothstep(0.35, 0.65, n2 + grit * 0.7));
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.7 + vec3(0.040, 0.038, 0.032), wear * 0.75);
          float cav = 1.0 - smoothstep(0.35, 0.85, ao); diffuseColor.rgb *= mix(1.0, 0.45, cav * 0.8);      // old oil and shade in the corners
          vec3 soil = mix(vec3(0.150, 0.122, 0.086), vec3(0.090, 0.064, 0.044), uRainy) * (0.55 + 0.9 * g1.a);
          float dust = low * (1.0 - smoothstep(0.10, 0.72, vOP.y + (n1 - 0.5) * 0.35 + grit * 0.4)) * mix(0.24, 0.62, painted) + has * smoothstep(0.55, 0.95, up) * (0.05 + 0.13 * smoothstep(0.35, 0.7, n1 + grit * 0.6)) * (1.0 - 0.6 * uRainy) + 0.10 * has * cav;
          diffuseColor.rgb = mix(diffuseColor.rgb, soil, clamp(dust, 0.0, 0.88));
          diffuseColor.rgb *= mix(0.40, 1.0, ao); uRg = clamp(dust, 0.0, 1.0) * 0.28 + 0.16 * grit - wear * 0.12 - 0.22 * uRainy * (1.0 - dust);
          if (has < 0.5) diffuseColor.rgb = pow(max(diffuseColor.rgb, 0.0), vec3(0.92)) * 1.10; }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(roughness + uRg, 0.25, 1.0);')
      .replace('uniform mediump sampler2DArray uGTex;', 'uniform mediump sampler2DArray uGTex; uniform float uRainy;')""")

# ---------- 7. water: mirrors the real banks, trees and houses (water.js), reeds along the edge (reeds.js) ----------
rep("  uGBake:    { value: null },", "  uGBake:    { value: null },\n  uCanopy:   { value: null },\n  uWAmb:     { value: new THREE.Vector3(0.2, 0.25, 0.3) },")
rep("const river = (() => {      // rivers and streams", open('tools/visual/water.js').read() + "const river = (() => {      // rivers and streams")
sub(r"fragmentShader: `\$\{GLSL_FOG\}\n      uniform vec3 uZenith; uniform vec3 uHorizon;\n      varying vec2 vUv; varying vec3 vWPos;.*?\n      \}`,", "fragmentShader: GLSL_FOG + WATER_FRAG,")
rep("terrain.material = km; par.add(terrain); first = false; }", "terrain.material = km; par.add(terrain); bakeCanopy(oc); first = false; }")
rep("post.uniforms.uRain.value = k.rain; bakeGround();", "post.uniforms.uRain.value = k.rain; U.uWAmb.value.set(...cur.hemiSky).multiplyScalar(cur.hemiI * 0.30); bakeGround();")
rep("function tickGrass() {", open('tools/visual/reeds.js').read() + "function tickGrass() {")
rep("gu.uShow.value = 1 - smooth(40, 56, cam.dist);", "gu.uShow.value = 1 - smooth(40, 56, cam.dist); reeds.visible = cam.dist < 60;")

# ---------- 8. the country beyond the map edge: hills, fields and closed woods instead of an empty grey plain (farland.js) ----------
rep("const xs = axis(172, 640, 1.5), zs = axis(189, 640, 1.5);", "const xs = axis(172, 199, 1.5), zs = axis(189, 216, 1.5);")
rep("const far = smooth(172, 215, Math.max(Math.abs(x) * 1.1, Math.abs(z)));\n    c.lerp(COL.forest, far * 0.7);", "const far = 0;")
rep("* (1 - smooth(180, 200, Math.max(Math.abs(x), Math.abs(z))));\n    wet[k] = 0;", ";\n    wet[k] = 0;")
rep("scene.add(terrain);\n", "scene.add(terrain);\n" + open('tools/visual/farland.js').read())
rep("if (rand() > forestAmount(x, z) * (1.15 - e / 260)) continue;\n", "const rr = rand(); if (e > 34 ? rr > 0.0 : rr > ((e < 9 ? smooth(0.07, 0.36, forestAmount(x, z)) * 0.7 : farWood(x, z)) * (1 - 0.8 * smooth(8, 34, e)))) continue;\n")
rep("treeSpots.spruce.push([x, height(qx, qz), z]);", "treeSpots.spruce.push([x, e > 10 ? farHeight(x, z) : height(qx, qz), z]);")

# ---------- 9. light: brighter sun against cooler shade, cleaner air ----------
rep("sunEl: 27, sunAz: -22, sunCol: [1.0, 0.83, 0.60], sunI: 6.6,", "sunEl: 29, sunAz: -22, sunCol: [1.0, 0.86, 0.66], sunI: 7.6,")
rep("hemiGnd: [0.42, 0.35, 0.22], hemiI: 1.55,", "hemiGnd: [0.42, 0.35, 0.22], hemiI: 1.40,")
rep("fogCol: [0.60, 0.70, 0.84], fogDens: 0.0003", "fogCol: [0.66, 0.76, 0.90], fogDens: 0.0003")
rep("exposure: 1.85, sat: 1.30, contrast: 1.15", "exposure: 2.05, sat: 1.30, contrast: 1.12")
rep("c = mix(c, vec3(0.215, 0.170, 0.088), dry * 0.55)", "c = mix(c, vec3(0.190, 0.155, 0.080), dry * 0.26)")


# ---------- 10. the sandstone bridge (bridge.js), aged roof tiles, quieter objective outlines close to the camera ----------
rep("g = NEON_SCENE.buildStoneBridge(ctx, {", "g = stoneArchBridge({")
rep("/* Bridges, the border strip and signs, all placed from the map file. */", open('tools/visual/bridge.js').read() + "/* Bridges, the border strip and signs, all placed from the map file. */")
rep("const ROOFS = [lin(0x8e4a34), lin(0x7c4632), lin(0x86553e), lin(0x5e463c), lin(0x965038)];", "const ROOFS = [lin(0xa9695a), lin(0x945f50), lin(0x9c7460), lin(0x6e5c50), lin(0xb0735c), lin(0x66676a), lin(0x8e5a4a)];")
rep("smoothstep(0.55, 0.85, lt_noise(w * 0.7 + 3.0)) * 0.5);", "smoothstep(0.45, 0.80, lt_noise(w * 0.7 + 3.0)) * 0.6); c = mix(c, vec3(dot(c, vec3(0.3, 0.6, 0.1))) * vec3(1.10, 1.0, 0.88), 0.22 + 0.3 * lt_noise(w * 0.35 + 11.0)); c *= 1.0 - 0.28 * smoothstep(0.5, 0.9, lt_noise(vec2(w.x * 2.4, w.y * 0.35)));")
rep("h.col[3] * 0.26, 0]", "h.col[3] * 0.13, 0]")
sub(r"(?<=horizon: \[0\.50, 0\.50, 0\.56\], )exposure: 1\.0", "exposure: 2.55")

# ---------- 11. battle leftovers: burnt-out wrecks and shell holes made of real soil and soot; trees swap at once when the camera cuts ----------
sub(r"    \{ vec3 gn = normalize\(cross\(dFdx\(vWPos\), dFdy\(vWPos\)\)\).*?diffuseColor\.rgb = burnt \* \(1\.1 \+ 6\.0 \* min\(lum, 0\.10\)\); \}`\);", """    { vec3 gn = normalize(cross(dFdx(vWPos), dFdy(vWPos))), bn = abs(gn); bn /= bn.x + bn.y + bn.z; vec3 q = vWPos * 0.8; float n1 = lt_noise(vWPos.xz * 1.7 + vWPos.y * 2.1), n2 = lt_noise(vWPos.xz * 6.0 - vWPos.y * 5.0), lum = min(dot(diffuseColor.rgb, vec3(0.33)), 0.9);
      float g = texture(uGTex, vec3(q.zy, 1.0)).a * bn.x + texture(uGTex, vec3(q.xz, 1.0)).a * bn.y + texture(uGTex, vec3(q.xy, 1.0)).a * bn.z;
      vec3 rust = mix(vec3(0.085, 0.040, 0.020), vec3(0.150, 0.082, 0.045), g), soot = vec3(0.014, 0.013, 0.012), ash = vec3(0.150, 0.142, 0.132);
      float r = smoothstep(0.42, 0.72, n1 * 0.55 + g * 0.45), as = smoothstep(0.45, 0.9, gn.y) * smoothstep(0.50, 0.72, n2 * 0.45 + g * 0.6);
      vec3 b = mix(soot, rust, r * 0.75); b = mix(b, ash, as * 0.6); vec3 pc = diffuseColor.rgb; float rs = smoothstep(1.7, 3.2, pc.r / max(pc.g, 1e-4));      // the part's own colour: rusted panel, ash, soot, black track
      b = mix(b, rust * 1.15, rs * 0.7); b *= mix(0.22, 1.0, smoothstep(0.004, 0.030, lum)) * (0.8 + 2.6 * min(lum, 0.25)); b = mix(b, pc * 1.25, smoothstep(1.03, 1.18, pc.g / max(pc.r, 1e-4)) * 0.6 * smoothstep(0.30, 0.60, n1 * 0.6 + g * 0.4));      // what is left of the paint
      diffuseColor.rgb = b * (0.55 + 0.9 * g); }`).replace('#include <common>', '#include <common>\\nuniform mediump sampler2DArray uGTex;');""")
sub(r"      else \{ vec2 p = vUv \* 2\.0 - 1\.0; float r = length\(p\).*?a = edge \* vD\.y \* \(vD\.x < 1\.5 \? 0\.92 : 0\.86 - 0\.35 \* r\); \}", """      else { vec2 p = vUv * 2.0 - 1.0; float an = atan(p.y, p.x), r = length(p), n = lt_noise(vec2(an * 1.6 + vD.z * 9.0, vD.z * 7.0)), ry = lt_noise(vec2(an * 6.0 + vD.z * 40.0, r * 1.5)); vec4 s = texture(uGTex, vec3(vWPos.xz * 0.9, 1.0)), s2 = texture(uGTex, vec3(vWPos.zx * 0.37 + 0.3, 1.0));
        float h = s.a * 0.6 + s2.a * 0.4, rr = r * (0.80 + 0.45 * n);      // thrown earth lies in rays, thick near the hole and thinning into single clods
        if (vD.x < 1.5) { float bowl = 1.0 - smoothstep(0.13, 0.30, rr), rim = smoothstep(0.16, 0.30, rr) * (1.0 - smoothstep(0.32, 0.52, rr)), cover = 1.0 - smoothstep(0.30, 0.95 - 0.25 * ry, rr), side = dot(normalize(p + 1e-4), normalize(uSunDir.xz));
          c = mix(vec3(0.098, 0.068, 0.045), vec3(0.150, 0.110, 0.074), h) * (0.45 + 1.1 * h); c *= 1.0 + rim * 0.55 * side - bowl * 0.45 * (1.0 + 0.6 * side); c = mix(c, vec3(0.018, 0.016, 0.014), bowl * 0.45 + 0.25 * smoothstep(0.6, 0.9, ry) * (1.0 - rr));
          a = max(bowl, max(rim, smoothstep(0.62 - 0.5 * cover, 0.80 - 0.5 * cover, h + (ry - 0.5) * 0.35) * cover)) * vD.y; }
        else { float cover = 1.0 - smoothstep(0.15, 0.95 - 0.35 * ry, rr); c = vec3(0.016, 0.014, 0.012) + 0.03 * h; a = smoothstep(0.75 - 0.75 * cover, 1.05 - 0.6 * cover, h + 0.30 + (ry - 0.5) * 0.3) * smoothstep(0.0, 0.25, cover) * 0.88 * vD.y; } }""")
rep("varying vec4 vD; varying vec2 vUv; varying vec3 vWPos;      // vD", "uniform mediump sampler2DArray uGTex; varying vec4 vD; varying vec2 vUv; varying vec3 vWPos;      // vD")
rep("  selectTrees(now); selectGhosts(Math.min(0.1, (now - lodPrevT) / 1000));\n  const dt = Math.min(0.1, (now - lodPrevT) / 1000); lodPrevT = now;", """  const cut = lodCam.distanceTo(camera.position) > 5; lodCam.copy(camera.position); const dt = cut ? 9 : Math.min(0.1, (now - lodPrevT) / 1000); lodPrevT = now;      // a cut to another place: no cross-fade
  if (cut) lodLast.t = -1e9; selectTrees(now); selectGhosts(dt);""")
rep("const ghosts = new Map(),", "const lodCam = new THREE.Vector3(1e6, 0, 0), ghosts = new Map(),")
rep("both: (x, z, o) => { ask(x, z); o.d = rd; o.y = ry; return o; }", "both: (x, z, o) => { ask(x, z); o.d = rd; o.y = ry; const a = end[rk] ? rk - 1 : rk; o.s = (X[a + 1] - X[a]) * (z - Z[a]) - (Z[a + 1] - Z[a]) * (x - X[a]) < 0 ? -1 : 1; return o; }")
rep("return s > 0.6 && s < b.len - 0.6 && Math.abs(o) < 6; })) continue; data[(j * RTW + i) * 4 + ch] = Math.round(Math.min(1, n.dist(x, z) / 2) * 255); }",
    "return s > 0.6 && s < b.len - 0.6 && Math.abs(o) < 6; })) { data[(j * RTW + i) * 4 + ch] = n.both(x, z, _g).s < 0 ? 0 : 255; continue; } if (ch === 3) { data[(j * RTW + i) * 4 + ch] = Math.round(Math.min(1, n.dist(x, z) / 2) * 255); continue; } n.both(x, z, _g); data[(j * RTW + i) * 4 + ch] = Math.round((0.5 + _g.s * Math.min(2, _g.d) / 4) * 255); }")
# streams go under roads in a pipe instead of flowing over the tarmac
rep("  ribbon(nStr, 0.42, (x, z) => height(x, z) + 0.1);", "  ribbon(nStr, 0.42, (x, z) => height(x, z) + 0.1, (x, z) => autoDist(x, z) < 1.25 || roadDistAt(x, z) < 0.42 || railDist(x, z) < 0.5);")
rep("const ribbon = (n, half, yOf) => {", "const ribbon = (n, half, yOf, dry) => {")
rep("if (!end[k]) { idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2);", "if (!end[k]) { if (!dry || !dry((X[k] + X[k + 1]) / 2, (Z[k] + Z[k + 1]) / 2)) idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2);")
rep(".replace('#include <fog_fragment>', opt.bake", ".replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\\n' + (opt.ground || opt.farland ? 'reflectedLight.directSpecular *= 0.12 + 0.88 * uRainy;' : '')).replace('#include <fog_fragment>', opt.bake")
rep("${opt.ground ? 'varying vec4 vKind;", "${opt.farland ? 'uniform float uRainy;' : ''}\n        ${opt.ground ? 'varying vec4 vKind;")

# ---------- 12. second draft, after an outside critique of the pictures: closed woods, calmer fields, cleaner light ----------
rep("s.set(sc, sc * (0.9 + rand() * 0.25), sc)", "s.set(sc * 1.20, sc * (0.74 + rand() * 0.52), sc * 1.20)")
rep("exposure: 2.05, sat: 1.30, contrast: 1.12, vig: 0.16", "exposure: 2.70, sat: 1.32, contrast: 1.22, vig: 0.08")
rep("P[o + 1] = standY(wx, wz) + 0.03 + src.position.getY(i) * S0;", "P[o + 1] = standY(wx, wz) + 0.03 + src.position.getY(i) * S0 * (v.u.ty.foot ? 0.62 : 0.86 + 0.28 * vr);")
rep("  v.mem.forEach((m, q) => { const c = Math.cos(m.yaw), s = Math.sin(m.yaw);\n    for (let i = 0; i < N; i++) { const x = src.position.getX(i) * S0, z = src.position.getZ(i) * S0,",
    "  v.mem.forEach((m, q) => { const vr = vnoise(v.x * 3.1 + m.ox * 7, v.z * 2.7 + m.oz * 5), fl = q % 2 ? 1 : -1, y2 = m.yaw + (vr - 0.5) * 0.5, c = Math.cos(y2), s = Math.sin(y2), sx = S0 * (0.90 + 0.22 * vr), sz = fl * S0 * (1.12 - 0.20 * vr);      // no two positions alike\n    for (let i = 0; i < N; i++) { const x = src.position.getX(i) * sx, z = src.position.getZ(i) * sz,")
rep("for (const k of ix) idx.push(q * N + k); });", "if (fl > 0) for (const k of ix) idx.push(q * N + k); else for (let k = 0; k < ix.length; k += 3) idx.push(q * N + ix[k], q * N + ix[k + 2], q * N + ix[k + 1]); });")
rep("if (!seen.has(r) && Math.hypot(r.x - x, r.z - z) < 0.9 && height(r.x, r.z) + 1.9 > ly) { seen.add(r); s += d < 5 ? 1.6 : 1; }", "if (!r.down && !seen.has(r) && Math.hypot(r.x - x, r.z - z) < 1.0 && height(r.x, r.z) + 2.9 > ly) { seen.add(r); s += d < 5 ? 1.8 : 1.1; }")
rep("for (const up of [0, 0.2]) for (const off of offs) {", "for (const up of [0, 0.2, 0.42]) for (const off of offs) {")
rep("s = Math.abs(off) * 0.8 + (up ? 2.5 : 0)", "s = Math.abs(off) * 0.8 + up * 12")
rep("reeds.visible = cam.dist < 60;", "reeds.visible = cam.dist < 60; propsVis.traverse((o) => { if (o.name === 'fence') o.visible = cam.dist < 80; });")
rep("sunCol: [1.0, 0.86, 0.66], sunI: 7.6,", "sunCol: [1.0, 0.86, 0.64], sunI: 8.6,")
# the shadow picture is redrawn every second or third frame (at once when the view moves): nothing on the map moves fast enough to show it
rep("  sun.shadow.camera.updateProjectionMatrix();\n", "  sun.shadow.camera.updateProjectionMatrix();\n  { const q = shTick, mv = Math.hypot(sx - q.x, sz - q.z) > half * 0.06 || Math.abs(half - q.h) > half * 0.05; renderer.shadowMap.autoUpdate = false; if (mv || (++q.n >= (half > 24 ? 3 : 2) && (q.n >= 60 || castersMoved(half)))) { if (mv) castersMoved(half); q.sum = q.now; q.n = 0; q.x = sx; q.z = sz; q.h = half; renderer.shadowMap.needsUpdate = true; } }\n")
rep("sun.shadow.normalBias = 0.04;", "sun.shadow.normalBias = 0.04;\nconst shTick = { n: 9, x: 1e9, z: 0, h: 0 };\n/* The shadows are drawn again only when something that casts one has moved, turned or changed near the place you look at. The trees stand still in them, and drawing them again and again\n   was the heaviest part of a close-up (measured 24 Dec, tools/speedtest/cost.js). Every caster in the scene counts by itself, so new moving things need nothing extra here. */\nfunction castersMoved(half) {\n  let h = 0; const far = half * 2.4 + 12, cx = sun.target.position.x, cz = sun.target.position.z;\n  const walk = (o) => {\n    if (!o.visible) return;\n    if (o.castShadow && o.geometry) { const e = o.matrixWorld.elements, g = o.geometry, big = o.isInstancedMesh || !o.frustumCulled || (e[12] === 0 && e[14] === 0);\n      if (big || Math.hypot(e[12] - cx, e[14] - cz) < far) h += (e[0] * 1.3 + e[1] * 2.7 + e[2] * 3.1 + e[4] * 0.7 + e[6] * 1.9 + e[8] * 5.3 + e[12] * 7.9 + e[13] * 11.3 + e[14] * 13.7) * (1 + (o.id % 97) * 0.013) + (g ? g.id * 0.37 + (g.attributes.position ? g.attributes.position.version * 0.71 : 0) + Math.min(1e6, g.drawRange.count) * 0.0003 : 0) + (o.instanceMatrix ? o.instanceMatrix.version * 0.53 + o.count * 0.11 : 0) + 0.17; }\n    for (const c of o.children) walk(c);\n  };\n  walk(scene); shTick.now = h; return Math.abs(h - shTick.sum) > half * 0.02;\n}")
rep("for (let n = 0; n < 5000; n++) {", "for (let n = 0; n < 88000; n++) {")
rep("const x = (rand() - 0.5) * 760, z = (rand() - 0.5) * 760; if (Math.abs(x) < 190", "const x = (rand() - 0.5) * 460, z = (rand() - 0.5) * 500; if (Math.abs(x) < 190")
# the drawn land dips under the river further out than height() says: plants near the bank stand on the land you see
rep("const terrain = (() => {", "const drawn = {}; const drawnY = (x, z) => { const { xs, zs, pos } = drawn, NX = xs.length, f = (a, v) => { let l = 0, r = a.length - 2; while (l < r) { const m = (l + r + 1) >> 1; if (a[m] <= v) l = m; else r = m - 1; } return l; }; const i = f(xs, x), j = f(zs, z), u = Math.max(0, Math.min(1, (x - xs[i]) / (xs[i + 1] - xs[i]))), v = Math.max(0, Math.min(1, (z - zs[j]) / (zs[j + 1] - zs[j]))), Y = (a, b) => pos[(b * NX + a) * 3 + 1];\n  return u + v < 1 ? Y(i, j) + (Y(i + 1, j) - Y(i, j)) * u + (Y(i, j + 1) - Y(i, j)) * v : Y(i + 1, j + 1) + (Y(i, j + 1) - Y(i + 1, j + 1)) * (1 - u) + (Y(i + 1, j) - Y(i + 1, j + 1)) * (1 - v); };\nconst terrain = (() => {")
rep("  const NX = xs.length, NZ = zs.length;\n  const cnt = NX * NZ;", "  const NX = xs.length, NZ = zs.length;\n  const cnt = NX * NZ; drawn.xs = xs; drawn.zs = zs;")
rep("  const c = new THREE.Color(), tmp = new THREE.Color();\n  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {\n    const k = j * NX + i, x = xs[i], z = zs[j];", "  drawn.pos = pos;\n  const c = new THREE.Color(), tmp = new THREE.Color();\n  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {\n    const k = j * NX + i, x = xs[i], z = zs[j];")
rep("    treeSpots.broad.push([x, height(x, z), z]);\n  }\n}", "    treeSpots.broad.push([x, drawnY(x, z), z]);\n  }\n}")
rep("    const h = height(jx, jz);\n    const lowness", "    const h = drawnY(jx, jz);\n    const lowness")

# ---------- the glow and the far blur: the same picture from an eighth of the size, one round instead of two (24 Dec: these passes took a seventh of a frame on an iPhone) ----------
rep("const rtB = new THREE.WebGLRenderTarget(1, 1, { type: rtType, depthBuffer: false });", "const rtB = new THREE.WebGLRenderTarget(1, 1, { type: rtType, depthBuffer: false });\nconst rtQ = new THREE.WebGLRenderTarget(1, 1, { type: rtType, depthBuffer: false });      // a quarter of the size: the step in between, so small bright spots do not flicker")
rep("rtA.setSize(qw, qh); rtB.setSize(qw, qh);", "rtQ.setSize(qw, qh); rtA.setSize(Math.ceil(qw / 2), Math.ceil(qh / 2)); rtB.setSize(Math.ceil(qw / 2), Math.ceil(qh / 2));")
rep("  downMat.uniforms.tSrc.value = rtScene.texture; fsPass(downMat, rtA);\n  for (let i = 0; i < 2; i++) {\n", "  downMat.uniforms.uTexel.value.set(1 / rtScene.width, 1 / rtScene.height); downMat.uniforms.tSrc.value = rtScene.texture; fsPass(downMat, rtQ);\n  downMat.uniforms.uTexel.value.set(0.5 / rtQ.width, 0.5 / rtQ.height); downMat.uniforms.tSrc.value = rtQ.texture; fsPass(downMat, rtA);\n  {\n")
rep("uDir.value.set(1.6 / rtA.width, 0)", "uDir.value.set(1.08 / rtA.width, 0)")
rep("uDir.value.set(0, 1.6 / rtA.height)", "uDir.value.set(0, 1.08 / rtA.height)")
