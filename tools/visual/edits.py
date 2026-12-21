

# ---------- 1. light: lower warm sun, blue sky fill, clean far haze ----------
rep("sunEl: 35, sunAz: -15, sunCol: [1.0, 0.93, 0.82], sunI: 4.3,", "sunEl: 27, sunAz: -22, sunCol: [1.0, 0.84, 0.62], sunI: 5.6,")
rep("hemiSky: [0.50, 0.58, 0.72], hemiGnd: [0.30, 0.26, 0.19], hemiI: 1.05,", "hemiSky: [0.46, 0.60, 0.86], hemiGnd: [0.42, 0.35, 0.22], hemiI: 1.75,")
rep("fogCol: [0.70, 0.75, 0.82], fogDens: 0.0006, hA: 0.004,", "fogCol: [0.60, 0.70, 0.84], fogDens: 0.0003, hA: 0.0003,")
rep("zenith: [0.24, 0.42, 0.72], horizon: [0.74, 0.80, 0.86]", "zenith: [0.10, 0.25, 0.58], horizon: [0.62, 0.74, 0.90]")
rep("exposure: 0.96, sat: 1.12, contrast: 1.12, vig: 0.16, bloom: 0.06, bloomThr: 0.85,", "exposure: 0.90, sat: 1.12, contrast: 1.12, vig: 0.22, bloom: 0.16, bloomThr: 0.9,")
rep("lift: [0.008, 0.008, 0.012], gain: [1.03, 1.0, 0.96]", "lift: [0.006, 0.010, 0.020], gain: [1.03, 1.0, 0.95]")

for v in ('y0', 'y1'): rep("exp(-b*clamp(%s, -6.0, 40.0))" % v, "exp(-b*clamp(%s, -1.2, 40.0))" % v)   # low ground was drowning in grey fog
rep("pow(dist/470.0, 4.0)", "pow(dist/680.0, 4.0) + 5.0 * smoothstep(330.0, 600.0, max(abs(wp.x), abs(wp.z)))"); rep("max(dist - 90.0, 0.0)", "max(dist - 150.0, 0.0)")
# ---------- 2. sky with real cloud shapes ----------
rep("c = mix(fogColAt(rd), c, smoothstep(-0.02, 0.22, rd.y));", """
        c = mix(fogColAt(rd), c, smoothstep(-0.02, 0.10, rd.y));
        { vec2 cp = rd.xz / (max(rd.y, 0.0) + 0.13) * 0.75 + vec2(uTime*0.004, 0.0);
          float f = 0.0, a = 0.5, fl = 0.0; vec2 q = cp, ql = cp + uSunDir.xz * 0.16;
          for (int i = 0; i < 5; i++) { f += a*lt_noise(q); fl += a*lt_noise(ql); q = q*2.07 + 3.1; ql = ql*2.07 + 3.1; a *= 0.5; }
          float d = smoothstep(0.42, 0.62, f), lit = clamp(0.62 + (f - fl)*3.2, 0.0, 1.0);
          vec3 cc = mix(vec3(0.46, 0.53, 0.66), vec3(1.22, 1.10, 0.94), lit) * (1.0 - 0.18*d);
          float ci = smoothstep(0.45, 0.8, lt_noise(cp*vec2(0.9, 3.6) + 8.0)) * 0.22;
          c = mix(c, vec3(1.0, 0.97, 0.94), ci * smoothstep(0.05, 0.3, rd.y));
          c = mix(c, cc, d * smoothstep(0.0, 0.07, rd.y) * 0.95); }""")

# ---------- 3. ground: photo textures (Poly Haven, CC0) + bump ----------
rep("  uCloud:    { value: 0.22 },", "  uCloud:    { value: 0.30 },\n  uGTex:     { value: null },\n  uLand:     { value: null },\n  uGQ:       { value: 1 },")
rep("const GLSL_FOG = ", """const GTEX = await (async () => {      // 4 layers: grass, ploughed soil, forest litter, road gravel; rgb = detail around 0.5, a = height
  const N = 512, names = ['leafy_grass', 'brown_mud_dry', 'forest_leaves_02', 'rocky_trail'], data = new Uint8Array(N * N * 4 * 4);
  await Promise.all(names.map(async (n, l) => {
    const img = await createImageBitmap(await (await fetch('./assets/tex/' + n + '.jpg')).blob());
    const cv = new OffscreenCanvas(N, N), g = cv.getContext('2d'); g.drawImage(img, 0, 0, N, N);
    const d = g.getImageData(0, 0, N, N).data, m = [0, 0, 0];
    for (let i = 0; i < d.length; i += 4) for (let k = 0; k < 3; k++) m[k] += d[i + k];
    for (let k = 0; k < 3; k++) m[k] /= N * N;
    const o = l * N * N * 4;
    for (let i = 0; i < d.length; i += 4) { let L = 0; for (let k = 0; k < 3; k++) { const v = d[i + k] / m[k] * 0.5; L += v / 3; data[o + i + k] = Math.min(255, v * 255); } data[o + i + 3] = Math.min(255, L * 255); }
  }));
  const t = new THREE.DataArrayTexture(data, N, N, 4); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
})();
U.uGTex.value = GTEX;
const GLSL_FOG = """)
rep("uniform float uSandy; uniform sampler2D uRoadTex;' : ''}", "uniform float uSandy; uniform sampler2D uRoadTex; uniform mediump sampler2DArray uGTex; uniform float uGQ; vec2 gG = vec2(0.0);' : ''}")
rep("  // fine grain, only up close where it can be seen without shimmer", """
  if (uGQ > 0.5) { // real ground texture, two sizes mixed so the repeat never shows
    float soil = vKind.y * step(h1, 0.18) * (1.0 - max(margin, lane)), wood = smoothstep(0.12, 0.55, vKind.z), rd = max(roadM, sideM);
    float layer = rd > 0.5 ? 3.0 : wood > 0.5 ? 2.0 : soil > 0.5 ? 1.0 : 0.0;
    vec2 du = dFdx(xz), dv = dFdy(xz);
    mat2 R1 = mat2(0.8, 0.6, -0.6, 0.8);
    vec4 a = textureGrad(uGTex, vec3(xz * 0.42, layer), du * 0.42, dv * 0.42);
    vec4 b = textureGrad(uGTex, vec3(R1 * xz * 0.093, layer), R1 * du * 0.093, R1 * dv * 0.093);
    float kf = 1.0 - smoothstep(90.0, 230.0, camD);
    vec3 det = mix(vec3(1.0), a.rgb * 2.0, mix(0.32, 0.50, near)) * mix(vec3(1.0), b.rgb * 2.0, 0.38);
    base *= mix(vec3(1.0), det, 0.35 + 0.65 * kf);
    // slope of the surface from two neighbouring texture reads (smooth, no pixel blocks, fades out with distance by itself)
    float ep = max(length(du), length(dv)) * 0.42 + 0.004;
    float hx = textureGrad(uGTex, vec3(xz * 0.42 + vec2(ep, 0.0), layer), du * 0.42, dv * 0.42).a - a.a, hz = textureGrad(uGTex, vec3(xz * 0.42 + vec2(0.0, ep), layer), du * 0.42, dv * 0.42).a - a.a;
    gG = clamp(vec2(hx, hz) / ep * 0.042, -0.55, 0.55) * (soil > 0.5 ? 1.3 : 0.8) * kf;
    gG += dir * cos(along * 30.0) * 0.45 * fadeR * vKind.y * step(h1, 0.58) * (1.0 - max(margin, lane));
    base *= 1.12;
  }
  // fine grain, only up close where it can be seen without shimmer""")
rep("if (opt.wet) {\n", """if (opt.ground) sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      normal = normalize(normal - (viewMatrix * vec4(gG.x, 0.0, gG.y, 0.0)).xyz);`);
    if (opt.wet) {
""")

# ---------- 4. leaves glow against the light, vehicles get sky and rim light ----------
rep("    if (opt.hex) {\n", """    if (opt.wind) sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      { vec3 Lv = normalize((viewMatrix * vec4(uSunDir, 0.0)).xyz), Vv = normalize(vViewPosition);
        float back = pow(max(dot(-Vv, Lv), 0.0), 3.0), wrap = 0.5 + 0.5 * dot(normal, Lv);
        reflectedLight.indirectDiffuse += diffuseColor.rgb * uSunCol * (0.10 + 0.22 * wrap * wrap + 0.30 * back); }`);
    if (opt.unit) sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        diffuseColor.rgb = pow(diffuseColor.rgb, vec3(0.86)) * 1.25;
        diffuseColor.rgb *= 0.88 + 0.24 * lt_noise(vWPos.xz * 9.0 + vWPos.y * 7.0);`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      { vec3 Vv = normalize(vViewPosition), up = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
        float rim = pow(1.0 - max(dot(normal, Vv), 0.0), 3.0) * (0.45 + 0.55 * dot(normal, up));
        reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3(0.17, 0.20, 0.25) + vec3(0.50, 0.58, 0.72) * rim * 0.12; }`);
    if (opt.hex) {
""")
rep("const UMV = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0.05 }));", "const UMV = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.10 }), { unit: true });")

# ---------- 5. trees: jagged spruce skirts, wider colour range, darker inside ----------
rep("const broadFar = merge([", """for (const a of [spruceFar]) { const p = a.attributes.position;       // push every second skirt point in and up: ragged branches
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = Math.hypot(x, z); if (r < 0.1 || y < 0.05) continue;
    const s = hash2(Math.round(Math.atan2(z, x) * 50) + 90, Math.round(y * 200)), k = 0.72 + 0.5 * s; p.setXYZ(i, x * k, y - 0.10 * s + 0.03, z * k); }
  a.computeVertexNormals(); const n = a.attributes.normal; for (let i = 0; i < n.count; i++) { const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z) || 1; const v = new THREE.Vector3(n.getX(i) + x / r * 0.6, n.getY(i) + 0.45, n.getZ(i) + z / r * 0.6).normalize(); n.setXYZ(i, v.x, v.y, v.z); } }
const broadFar = merge([""")
rep("[lin(0x284422), lin(0x30502a), lin(0x213a1c), lin(0x3a5530)], [1.3, 2.2], 'spruce'", "[lin(0x35552b), lin(0x436333), lin(0x2c4a28), lin(0x55703a), lin(0x3b5a3a), lin(0x6b7a3c)], [1.1, 2.5], 'spruce'")
rep("${opt.wet ? 'varying float vWet;' : ''}\n        ${opt.ground ?", "${opt.wind ? 'varying float vTH;' : ''}\n        ${opt.wet ? 'varying float vWet;' : ''}\n        ${opt.ground ?")
rep("${opt.wet ? 'attribute float aWet; varying float vWet;' : ''}", "${opt.wind ? 'varying float vTH;' : ''}\n        ${opt.wet ? 'attribute float aWet; varying float vWet;' : ''}")
rep("${opt.wind ? `{\n          #ifdef USE_INSTANCING", "${opt.wind ? `vTH = position.y; {\n          #ifdef USE_INSTANCING")
rep("    if (opt.wind) sh.fragmentShader = sh.fragmentShader.replace(", """    if (opt.wind && !opt.imp) sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        diffuseColor.rgb *= mix(0.42, 1.22, smoothstep(0.1, 1.05, vTH)) * (0.72 + 0.56 * lt_noise(vWPos.xz * 7.0 + vWPos.y * 11.0));`).replace(""")

# ---------- 6. standing crops and grass near the camera ----------
GRASS = open('tools/visual/grass.js').read()
rep("const smoke = (() => {", GRASS + "\nconst smoke = (() => {")
rep("  updateTreeLOD(now);\n  sky.position", "  updateTreeLOD(now); tickGrass();\n  sky.position")

# ---------- 7. contact shadows from the depth buffer, and a soft background in close-ups ----------
rep("const rtA = new THREE", """rtScene.depthTexture = new THREE.DepthTexture(1, 1, THREE.UnsignedIntType);
const rtAO = new THREE.WebGLRenderTarget(1, 1, { type: THREE.UnsignedByteType, depthBuffer: false });
const rtA = new THREE""")
rep("const post = new THREE.ShaderMaterial({", """const aoMat = new THREE.ShaderMaterial({
  uniforms: { tD: { value: rtScene.depthTexture }, uP: { value: new THREE.Matrix4() }, uPI: { value: new THREE.Matrix4() }, uR: { value: new THREE.Vector2() } }, vertexShader: FS_VERT,
  fragmentShader: `uniform highp sampler2D tD; uniform mat4 uP, uPI; uniform vec2 uR; varying vec2 vUv;
    vec3 vp(vec2 u){ float d = texture2D(tD, u).r; vec4 p = uPI * vec4(vec3(u, d)*2.0 - 1.0, 1.0); return p.xyz / p.w; }
    void main(){
      vec3 p = vp(vUv); float z = -p.z; if (z > 320.0) { gl_FragColor = vec4(1.0); return; }
      vec3 n = normalize(cross(dFdx(p), dFdy(p)));
      float rad = clamp(z * 0.022, 0.35, 2.2), rs = rad * uP[1][1] / z * 0.5;
      float an = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.2832, o = 0.0;
      for (int i = 0; i < 10; i++) { float fi = (float(i) + 0.5) / 10.0, t = an + float(i) * 2.4;
        vec2 u = vUv + vec2(cos(t) * uR.y / uR.x, sin(t)) * rs * sqrt(fi);
        vec3 q = vp(u) - p; float l = length(q); o += max(dot(n, q) / (l + 1e-4) - 0.12, 0.0) * smoothstep(rad * 1.8, rad * 0.4, l); }
      gl_FragColor = vec4(vec3(clamp(1.0 - o * 0.20 * 1.9, 0.0, 1.0)), 1.0); }`,
});
const post = new THREE.ShaderMaterial({""")
rep("tBlur: { value: rtA.texture },", "tBlur: { value: rtA.texture }, tAO: { value: rtAO.texture }, tD: { value: rtScene.depthTexture }, uFocus: { value: 0 }, uDof: { value: 0 },")
rep("uniform sampler2D tBlur; uniform vec2 uRes;", "uniform sampler2D tBlur; uniform sampler2D tAO; uniform highp sampler2D tD; uniform float uFocus, uDof; uniform vec2 uRes;")
rep("      float ty = abs(vUv.y - uTiltCenter);", """      { vec2 e = 1.6 / uRes; float ao = (texture2D(tAO, uv + e*vec2(1,1)).r + texture2D(tAO, uv + e*vec2(-1,1)).r + texture2D(tAO, uv + e*vec2(1,-1)).r + texture2D(tAO, uv + e*vec2(-1,-1)).r) * 0.25;
        c *= mix(vec3(0.62, 0.66, 0.80) * ao, vec3(1.0), ao); }
      if (uDof > 0.01) { float zn = texture2D(tD, uv).r * 2.0 - 1.0, z = 2.0*0.2*1400.0 / (1400.2 - zn*1399.8);
        c = mix(c, b, clamp(smoothstep(1.5, 4.0, z / uFocus), 0.0, 1.0) * uDof); }
      float ty = abs(vUv.y - uTiltCenter);""")
rep("  rtA.setSize(qw, qh);", "  rtAO.setSize(Math.ceil(W / 2), Math.ceil(H / 2)); aoMat.uniforms.uR.value.set(W / 2, H / 2);\n  rtA.setSize(qw, qh);")
rep("  downMat.uniforms.tSrc.value = rtScene.texture; fsPass(downMat, rtA);", """  aoMat.uniforms.uP.value.copy(camera.projectionMatrix); aoMat.uniforms.uPI.value.copy(camera.projectionMatrixInverse); if (window.__noAO) { renderer.setRenderTarget(rtAO); renderer.setClearColor(0xffffff, 1); renderer.clear(); } else fsPass(aoMat, rtAO);
  post.uniforms.uFocus.value = Math.max(6, cam.dist * cur.distMul); post.uniforms.uDof.value = (window.__battle ? 0.85 : 0);
  downMat.uniforms.tSrc.value = rtScene.texture; fsPass(downMat, rtA);""")

# ---------- 8. screen: no debug line, quiet labels, small objective flags ----------
rep("</style>\n</head>", "  #stats { display:none !important; }\n  .objTag { background:rgba(18,24,20,.62) !important; color:#f3ead0 !important; font-size:10px !important; padding:5px 8px 5px 7px !important; border-radius:3px !important; border-left:3px solid var(--oc,#6fb1ff); box-shadow:none !important; }\n</style>\n</head>")
rep("t.el.textContent = `${t.o.name} · ${k === 'US' ? 'yours' : 'Soviet'}`;", "t.el.textContent = t.o.name; t.el.style.setProperty('--oc', k === 'US' ? '#6fb1ff' : '#ff6a55');")
rep("x.fillStyle = 'rgba(15,20,24,0.88)'; x.beginPath(); x.roundRect(146, 22, 106, 68, 12); x.fill();", "x.shadowColor = '#000'; x.shadowBlur = 5; x.fillStyle = '#fff';")
rep("x.textAlign = 'center'; x.textBaseline = 'middle';\n    x.fillText(u.ty.short, 199, 46);", "x.textAlign = 'left'; x.textBaseline = 'middle';\n    x.lineWidth = 7; x.lineJoin = 'round'; x.strokeStyle = 'rgba(12,18,22,.85)'; x.strokeText(u.ty.short, 134, 50); x.fillText(u.ty.short, 134, 50); x.shadowBlur = 0;")
rep("x.fillText(st.trim(), 199, 74);", "x.textAlign = 'left'; x.fillText(st.trim(), 134, 78);")
rep("const bw = Math.max(1.5, Math.min(5, cam.dist * 0.034));", "const bw = Math.max(0.9, Math.min(4.2, cam.dist * 0.029));")
# ---------- 9. camouflage painted per pixel with crisp edges, dust on the lower hull ----------
rep("  const eps = 0.04;\n  const tmp = new THREE.Color();", "  const eps = 0.04;\n  const tmp = new THREE.Color(), aC = new Float32Array(pos.count); aC.fill(isTurret ? 0.25 : 0); geo.setAttribute('aCamo', new THREE.BufferAttribute(aC, 1));", 2)
rep("        r = Math.min(1, tmp.r * lift);\n        g = Math.min(1, tmp.g * lift);\n        b = Math.min(1, tmp.b * lift);", "        r = g = b = Math.min(1, 0.93 * lift); aC[i] = (scheme === 'carc' ? 1 : 2) + (isTurret ? 0.25 : 0);", 2)
rep("${opt.tuft ? 'uniform float uTuftFar;' : ''}`)", "${opt.tuft ? 'uniform float uTuftFar;' : ''}\n        ${opt.unit ? 'attribute float aCamo; varying float vCamo; varying vec3 vOP;' : ''}`)")
rep("${opt.ground ? 'vKind = aKind;' : ''}", "${opt.ground ? 'vKind = aKind;' : ''}\n        ${opt.unit ? 'vCamo = aCamo; vOP = position;' : ''}")
rep("${opt.wind ? 'varying float vTH;' : ''}\n        ${opt.wet ? 'varying", "${opt.unit ? 'varying float vCamo; varying vec3 vOP;' : ''}\n        ${opt.wind ? 'varying float vTH;' : ''}\n        ${opt.wet ? 'varying")
rep("diffuseColor.rgb = pow(diffuseColor.rgb, vec3(0.86)) * 1.25;", '''if (vCamo > 0.5) {
          vec2 q = vec2(vOP.x * 1.25 + vOP.y * 0.9, vOP.z * 1.5 - vOP.y * 1.1) + 11.0; q += (vec2(lt_noise(q * 1.7), lt_noise(q * 1.7 + 9.0)) - 0.5) * 0.9;
          float f1 = lt_noise(q * 1.15), f2 = lt_noise(q * vec2(1.0, 1.9) + 31.0), w1 = fwidth(f1) + 0.006, w2 = fwidth(f2) + 0.006;
          vec3 cm = vec3(0.050, 0.085, 0.032), brown = vCamo > 1.5 ? vec3(0.125, 0.092, 0.045) : vec3(0.120, 0.066, 0.034);
          cm = mix(cm, brown, smoothstep(-w1, w1, f1 - 0.60)); cm = mix(cm, vec3(0.018, 0.019, 0.017), smoothstep(-w2, w2, f2 - 0.72));
          diffuseColor.rgb *= cm; }
        diffuseColor.rgb = pow(diffuseColor.rgb, vec3(0.95)) * 1.05;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.20, 0.155, 0.095), step(fract(vCamo + 0.01), 0.1) * (1.0 - smoothstep(0.08, 0.55, vOP.y)) * (0.12 + 0.5 * lt_noise(vOP.xz * 6.0 + vOP.y * 9.0)));''')
rep("window.__lt.game = {", "window.__lt.stage = { setPR: (v) => { pr = v; resize(); }, setLook: (n) => Object.assign(cur, JSON.parse(JSON.stringify(LOOKS[n]))), NFX, camOnShooter, camOnTarget, placeVis, aimTurret, makeWreck }; window.__lt.game = {")

# ---------- 10. middle-distance trees ----------
rep("const ZERO_M = new THREE.Matrix4()", open('tools/visual/impostors.js').read() + "\nconst ZERO_M = new THREE.Matrix4()")

# ---------- 11. battle moments ----------
rep("window.__lt.setGrid(false);\nwindow.__lt.camera", open('tools/visual/battle.js').read() + open('tools/visual/weather.js').read() + open('tools/visual/props.js').read() + "\nwindow.__lt.missionLook = missionLook; window.__lt.fxs = FXS;\nwindow.__lt.setGrid(false);\nwindow.__lt.camera")
rep("  U.uTime.value += dt;\n  applyLook();", "  const rawDt = dt; dt *= FXS.ts;\n  U.uTime.value += dt;\n  applyLook(); post.uniforms.uExposure.value *= 1 + 0.55 * FXS.flash;")
rep("  updateCamera(dt);\n  gameTick(dt);", "  updateCamera(rawDt); battleCamera(); battleTick(dt, rawDt);\n  gameTick(dt);")
rep("(window.__battle ? 0.85 : 0)", "FXS.dof")
rep("dist: 24, yaw: battleYaw(a, b), pitchOff: 0.1 }", "dist: 17, yaw: clearYaw(a.x, a.z, 17, battleYaw(a, b), [0, 0.22, -0.22, 0.45, -0.45]), pitchOff: 0.0 }")
rep("flyTo({ tx: b.x - ux * 3, tz: b.z - uz * 3, dist: 24, yaw: battleYaw(a, b), pitchOff: 0.14 }", "flyTo({ tx: b.x, tz: b.z, dist: 15, yaw: clearYaw(b.x, b.z, 15, battleYaw(a, b), [0.5, -0.5, 0.15, 0.9, -0.9, 1.4, -1.4, 2.1, -2.1]), pitchOff: 0.02 }")
rep("  if (!cinema) return null;\n", "  if (!cinema) return null;\n  camGoal = null; FXS.cine = true; FXS.focus = a;      // stop the map camera from pulling the view back to the last unit that moved\n")
rep("  if (save) { flyTo(save,", "  FXS.cine = false; if (save) { camGoal = null; flyTo(save,")
rep("    v.sp.material.opacity = idle ? 0.5 : 1;", "    v.sp.material.opacity = FXS.cine ? 0 : idle ? 0.5 : 1;")
rep("Math.abs(p.y) > 1.05 || S.look)", "Math.abs(p.y) > 1.05 || S.look || FXS.cine)")
rep("  tickObjTags();\n  const bw", "  tickObjTags(); hlMesh.visible = !FXS.cine;\n  const bw")
rep("const FADE_S = 0.7;", "const FADE_S = 0.3;")
rep("  NFX.impact(pb, res.killed ? 'kill' : res.hit ? 'hit' : 'miss');", "  const pk = pb.clone(); if (save && res.killed) { const o = Math.hypot(camera.position.x - pb.x, camera.position.z - pb.z) || 1; pk.x += (camera.position.x - pb.x) / o * 2; pk.z += (camera.position.z - pb.z) / o * 2; }   // the fireball wraps the near side instead of slicing through the hull\n  NFX.impact(pk, res.killed ? 'kill' : res.hit ? 'hit' : 'miss'); onImpact(pb, res, b, !!save);")
rep("  await wait(save ? 900 : 350);", "  await wait(save ? (res.killed ? 2600 : 900) : 350); FXS.dofGoal = 0;")
rep("  v.wreck = true;\n", "  v.wreck = true; tossTurret(v);\n")
rep("      else placeVis(v);\n", "      else placeVis(v);\n      if (v.path && v.group.visible) trackMark(v);\n")
rep("placeVis(v); P.done(); }", "placeVis(v); trackMark(v); v.trkLast = null; P.done(); }")
rep("const v = V(u); v.x = s.x; v.z = s.z; v.yaw = s.yaw;", "const v = V(u); trackUndo(v); v.x = s.x; v.z = s.z; v.yaw = s.yaw;")

# ---------- 12. time of day and weather ----------
rep("  for (const u of G.units) makeVis(u);", "  missionLook(M.id); clearScars();\n  for (const u of G.units) makeVis(u);")
rep("const m = 6 * 60 + (G.turn - 1) * 3", "const m = (MISSION_LOOK[G.mission ? G.mission.id : S.mId] || MISSION_LOOK[1]).t + (G.turn - 1) * 3")
rep("  uGQ:       { value: 1 },", "  uGQ:       { value: 1 },\n  uCover:    { value: 0 },\n  uDusk:     { value: 0 },\n  uRainy:    { value: 0 },")
rep("float d = smoothstep(0.42, 0.62, f)", "float d = smoothstep(0.42 - uCover, 0.62 - uCover * 0.6, f)")
rep("uniform vec3 uZenith; uniform vec3 uHorizon; varying vec3 vDir;", "uniform vec3 uZenith; uniform vec3 uHorizon; uniform float uCover, uRainy; varying vec3 vDir;")
rep("vec3 cc = mix(vec3(0.46, 0.53, 0.66), vec3(1.22, 1.10, 0.94), lit)", "vec3 cc = mix(mix(uHorizon * 0.62 + vec3(0.02, 0.03, 0.08), uSunCol * 0.32 + uHorizon * 0.42, lit), mix(uZenith * 0.95, uHorizon * 1.12, lit * 0.8), uRainy)")
rep("      c = mix(c, wc, inW * det2);", "      c = mix(c, wc, inW * det2);\n      if (!door) totalEmissiveRadiance += vec3(3.2, 1.6, 0.5) * uDusk * inner * inW * (1.0 - clamp(mull, 0.0, 1.0)) * step(0.45, lt_hash(vec2(i + floor(sb), floor(len * 7.0))));")
rep("    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\\nvarying vec2 vBUv;", "    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\\nuniform float uDusk; varying vec2 vBUv;")
rep("  gG = vec2(0.0)", "  gG = vec2(0.0)") if False else None
rep("  // fine grain, only up close where it can be seen without shimmer", "  base *= 1.0 - 0.30 * uRainy;\n  // fine grain, only up close where it can be seen without shimmer")
rep("uniform float uGQ;", "uniform float uGQ, uRainy;")
rep("uFocus: { value: 0 }", "uRain: { value: 0 }, uFocus: { value: 0 }")
rep("uniform float uFocus, uDof;", "uniform float uFocus, uDof, uRain;")
rep("      vec2 d = vUv - 0.5; d.x *= uRes.x / uRes.y;", """      if (uRain > 0.01) { float s = 0.0; for (int i = 0; i < 3; i++) { float k = 1.0 + float(i) * 0.7;
          vec2 q = vec2((vUv.x + vUv.y * 0.10) * 95.0 * k * uRes.x / uRes.y * 2.0, vUv.y * 8.0 * k + uTime * (13.0 + float(i))); q.y += h21(vec2(floor(q.x), float(i))) * 9.0;
          float h = h21(floor(q)); s += step(0.90, h) * smoothstep(0.32, 0.05, abs(fract(q.x) - 0.5)) * smoothstep(0.0, 0.5, fract(q.y)) * smoothstep(1.0, 0.6, fract(q.y)) / k; }
        c = mix(c, vec3(0.78, 0.83, 0.88), s * 0.26 * uRain); }
      vec2 d = vUv - 0.5; d.x *= uRes.x / uRes.y;""")

rep("  const dt = Math.min(0.1, (now - lastT) / 1000);", "  let dt = Math.min(0.1, (now - lastT) / 1000);")

# ---------- 13. earthworks: a thrown-up bank of soil, high in front, open at the back ----------
rep("const bermGeo = (() => { const g = new THREE.TorusGeometry(1.75, 0.42, 5, 18); g.rotateX(Math.PI / 2); g.scale(1.25, 0.55, 0.95); return g; })();", open('tools/visual/berm.js').read())
rep("const bermMat = patch(new THREE.MeshStandardMaterial({ color: 0x5b4a33, roughness: 1 }));", "const bermMat = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }));")

# ---------- 14. close-up vehicle models (neon/vehicles_hi.js) when the camera is near ----------
rep("  const c = MODEL_CACHE.get(key);\n  const hull = new THREE.Mesh(c.hull, UMV);", """  const c = MODEL_CACHE.get(key);
  if (c.hi === undefined) { c.hi = NEON_VEH_HI.buildModelGeoHi(THREE, Kit, type, side, PAL); for (const g of c.hi ? [c.hi.hull, c.hi.turret] : []) if (g && !g.attributes.aCamo) g.setAttribute('aCamo', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count), 1)); }
  const hull = new THREE.Mesh(c.hull, UMV); hull.userData.lod = c;""")
rep("    v.sp.scale.set(bw * 1.9,", """    const lod = v.hull.userData.lod;
    if (lod && lod.hi) { const d = camera.position.distanceTo(v.group.position), near = d < (v.near ? 40 : 36); if (near !== !!v.near) { v.near = near; const s = near ? lod.hi : lod; v.hull.geometry = s.hull; if (v.turret) v.turret.geometry = s.turret; } }
    v.sp.scale.set(bw * 1.9,""")

# ---------- 15. burnt-out wrecks: soot, rust and ash instead of flat black ----------
rep("const UMW = patch(new THREE.MeshStandardMaterial({ color: 0x1d1b18, roughness: 1 }));", """const UMW = (() => { const m = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }), { wreck: true }), prev = m.onBeforeCompile;
  m.onBeforeCompile = (sh, rr) => { prev(sh, rr); sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
    { vec3 gn = normalize(cross(dFdx(vWPos), dFdy(vWPos))); float n1 = lt_noise(vWPos.xz * 2.3 + vWPos.y * 2.9), n2 = lt_noise(vWPos.xz * 7.0 - vWPos.y * 6.0), lum = dot(diffuseColor.rgb, vec3(0.33));
      vec3 burnt = mix(vec3(0.030, 0.027, 0.025), vec3(0.120, 0.062, 0.034), smoothstep(0.45, 0.75, n1 * 0.7 + n2 * 0.3));
      burnt = mix(burnt, vec3(0.21, 0.20, 0.185), smoothstep(0.55, 0.95, gn.y) * smoothstep(0.35, 0.8, n2 * 0.6 + n1 * 0.4) * 0.8);
      diffuseColor.rgb = burnt * (1.1 + 6.0 * min(lum, 0.10)); }`); };
  return m; })();""")

# ---------- 16. trees between the battle camera and its subject thin out ----------
rep("  uTuftFar:  { value: 26 },", "  uTuftFar:  { value: 26 },\n  uGnd:      { value: new THREE.Vector3(0, -99, 0) },   // where the last round landed\n  uCut:      { value: new THREE.Vector4(0, 0, 0, 0) },   // subject on screen (pixels), its depth, radius in pixels")
rep("varying float vFade;\\nfloat lt_ign(", "varying float vFade; uniform vec4 uCut;\\nfloat lt_ign(")
rep("'if (lt_ign(gl_FragCoord.xy) > vFade) discard;'));", """'if (lt_ign(gl_FragCoord.xy) > vFade) discard;') + `
      #ifndef DEPTH_PACKING
        if (lt_ign(gl_FragCoord.xy + 5.0) > smoothstep(1.5, 5.0, 1.0 / gl_FragCoord.w)) discard;      // never fill the screen with one branch
        if (uCut.w > 1.0 && 1.0 / gl_FragCoord.w < uCut.z) { vec2 cd = (gl_FragCoord.xy - uCut.xy) / uCut.w; cd.y *= cd.y < 0.0 ? 0.36 : 1.2; if (lt_ign(gl_FragCoord.xy + 17.0) > smoothstep(0.75, 1.5, length(cd))) discard; }
      #endif`);""")
rep("    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\\nattribute float aFade;", "    sh.uniforms.uCut = U.uCut;\n    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\\nattribute float aFade;")
rep("function camOnTarget(a, b, dur) {\n", "function camOnTarget(a, b, dur) {\n  FXS.focus = b;\n")

# ---------- 17. battle camera always cuts to the target; fireballs melt into the ground instead of being sliced by it ----------
rep("const far = Math.hypot(b.x - a.x, b.z - a.z) > 30; ", "const far = Math.hypot(b.x - a.x, b.z - a.z) > 6; ")
rep("      varying float vAlpha;\n      void main() {\n        float sz = aParams.x;", "      varying float vAlpha; varying vec4 vWS;\n      void main() {\n        float sz = aParams.x;")
rep("        gl_Position = projectionMatrix * viewMatrix * vec4(worldPos, 1.0);\n        // Atlas", "        vWS = vec4(worldPos, sz); gl_Position = projectionMatrix * viewMatrix * vec4(worldPos, 1.0);\n        // Atlas")
rep("      varying float vAlpha;\n      void main() {\n        vec4 tex = texture2D(uMap, vUv);\n        float a = tex.a * vAlpha;", "      varying float vAlpha; varying vec4 vWS; uniform vec3 uGnd;\n      void main() {\n        vec4 tex = texture2D(uMap, vUv);\n        float a = tex.a * vAlpha;\n        if (vWS.w > 1.6 && distance(vWS.xz, uGnd.xz) < 14.0) a *= smoothstep(-0.1, 1.3, vWS.y - uGnd.y);")
rep("      uMap: { value: atlas },", "      uMap: { value: atlas }, uGnd: U.uGnd,")

# ---------- 18. highlights are see-through in the middle with a firm edge; badges near the camera stay a normal size ----------
rep("h.col[3] * (0.55 + 0.45 * edge)", "h.col[3] * (0.34 + 0.86 * Math.pow(edge, 4))")
rep("    v.sp.scale.set(bw * 1.9, bw * 1.9 * 0.4375, 1); v.sp.position.y = 2.0 + bw * 0.55;", "    const bs = Math.min(bw, Math.max(0.5, camera.position.distanceTo(v.group.position) * 0.036));\n    v.sp.scale.set(bs * 1.9, bs * 1.9 * 0.4375, 1); v.sp.position.y = 2.0 + bs * 0.55;")
rep("  v.berm.visible = dug;", "  v.berm.visible = dug && !(t && (t.kind === 'bridge' || t.kind === 'village'));      // on a bridge or between houses there is no earth to pile up; the badge still says DUG")

# ---------- 19. river: real ripples, mirrored banks, muddy edges ----------
rep('      void main(){\n        vec2 p = vec2(vUv.x*1.4 - uTime*0.55, vUv.y*3.0);\n        float n1 = lt_noise(p*vec2(1.0, 2.2));\n        float n2 = lt_noise(p*vec2(2.7, 5.0) + vec2(-uTime*0.3, 3.0));\n        vec3 nrm = normalize(vec3((n1-0.5)*0.35 + (n2-0.5)*0.2, 1.0, (n2-0.5)*0.25));\n        vec3 v = normalize(vWPos - cameraPosition);\n        vec3 r = reflect(v, nrm);\n        float fres = 0.04 + 0.7*pow(1.0 - max(dot(-v, nrm), 0.0), 5.0);\n        vec3 skyC = mix(fogColAt(r), mix(uHorizon, uZenith, pow(max(r.y,0.0), 0.55)), smoothstep(0.0, 0.3, r.y));\n        vec3 deep = vec3(0.014, 0.034, 0.030);\n        vec3 c = mix(deep, skyC, 0.09 + fres*0.6);\n        c += uSunCol * pow(max(dot(r, uSunDir), 0.0), 220.0) * 2.5;\n        float streak = smoothstep(0.62, 0.9, lt_noise(vec2(vUv.x*3.0 - uTime*1.1, vUv.y*9.0)));\n        c += vec3(0.05) * streak * (1.0 - abs(vUv.y*2.0-1.0));\n        float edge = abs(vUv.y - 0.5);\n        vec3 shallow = vec3(0.055, 0.065, 0.040) + uSunCol * 0.03;\n        c = mix(c, shallow, smoothstep(0.22, 0.46, edge) * 0.75);\n        float foam = smoothstep(0.7, 0.85, lt_noise(vec2(vUv.x*6.0 - uTime*0.8, vUv.y*14.0))) * smoothstep(0.36, 0.47, edge);\n        c += vec3(0.16, 0.17, 0.16) * foam * 0.6;\n        gl_FragColor = vec4(applyFog(c * cloudShade(vWPos), vWPos), 1.0);\n      }`,\n', open('tools/visual/river.glsl').read())
rep("X1 = WX1 - 1, HALF = 1.0, SEG", "X1 = WX1 - 1, HALF = 1.18, SEG")
rep("  const m = new THREE.Mesh(g, mat);\n  m.receiveShadow = false;", "  mat.transparent = true; mat.depthWrite = false;\n  const m = new THREE.Mesh(g, mat); m.renderOrder = 0.5;\n  m.receiveShadow = false;")
rep("    const d = riverDist(cxm, czm);\n", "    const d = riverDist(cxm, czm); if (d < 2.3 && cxm === x) pos[k * 3 + 1] = Math.min(h, waterY(x) - 0.12);      // keep the river bed under the water, so the shoreline is drawn by the water's soft edge and not by the coarse land mesh\n")
