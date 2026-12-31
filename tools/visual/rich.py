
# ================= RICHER LOOK (22 Dec): runs after edits.py, same rules =================

# ---------- 1. objectives: one clean outline on the ground instead of milky blue hexes ----------
rep("  for (const h of list) {\n    const ctr = HX.hexCenter(h.r, h.c);", """  const RK = (h) => h.r + ',' + h.c + ',' + h.col.join(), rings = new Set(list.filter((h) => h.ring).map(RK));
  for (const h of list) {
    const ctr = HX.hexCenter(h.r, h.c);
    if (h.ring) {      // only the outer sides of a group of hexes, as a thin line with a soft glow inside it
      for (let k = 0; k < 6; k++) {
        const a0 = Math.PI / 6 + k * Math.PI / 3, a1 = a0 + Math.PI / 3, am = (a0 + a1) / 2, nb = HX.pointToHex(ctr.x + Math.cos(am) * 8.66, ctr.z + Math.sin(am) * 8.66);
        if (rings.has(RK({ r: nb.r, c: nb.c, col: h.col }))) continue;
        const rr = [5.62, 5.40, 5.36, 4.3], al = [h.col[3], h.col[3], h.col[3] * 0.26, 0], N = 8, b0 = pos.length / 3;
        for (let i = 0; i <= N; i++) for (let q = 0; q < 4; q++) {
          const t = i / N, x = ctr.x + mix(Math.cos(a0), Math.cos(a1), t) * rr[q], z = ctr.z + mix(Math.sin(a0), Math.sin(a1), t) * rr[q];
          pos.push(x, Math.max(standY(x, z), waterAt(x, z)) + 0.12, z); colr.push(h.col[0], h.col[1], h.col[2], al[q]);
        }
        for (let i = 0; i < N; i++) for (let q = 0; q < 3; q++) { const o = b0 + i * 4 + q; idx.push(o, o + 4, o + 1, o + 4, o + 5, o + 1); }
      }
      continue;
    }""")

# ---------- 2. light: stronger sun against cooler shade, drifting cloud shadows; the autobahn gets a misty golden morning ----------
rep("sunCol: [1.0, 0.84, 0.62], sunI: 5.6,", "sunCol: [1.0, 0.83, 0.60], sunI: 6.6,")
rep("hemiGnd: [0.42, 0.35, 0.22], hemiI: 1.75,", "hemiGnd: [0.42, 0.35, 0.22], hemiI: 1.55,")
rep("const k = { ...LOOK_BASE, cloud: 0.30,", "const k = { ...LOOK_BASE, cloud: 0.46,")
rep("  6: { t: 17 * 60 + 15,", """  7: { t: 7 * 60 + 40, sunEl: 17, sunAz: -36, sunCol: [1.0, 0.73, 0.46], sunI: 7.2, hemiSky: [0.42, 0.55, 0.86], hemiGnd: [0.42, 0.33, 0.22], hemiI: 1.65, fogCol: [0.74, 0.72, 0.74], fogDens: 0.0009, hA: 0.014, hB: 0.55, hH: 0.6, patchy: 0.9, zenith: [0.13, 0.27, 0.58], horizon: [0.95, 0.78, 0.62], exposure: 0.98, bloom: 0.24, cover: 0.02, cloud: 0.36 },
  6: { t: 17 * 60 + 15,""")

# ---------- 3. earthworks of real soil ----------
rep("const bermMat = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }));", """const bermMat = (() => { const m = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }), { berm: true }), prev = m.onBeforeCompile;
  m.onBeforeCompile = (sh, rr) => { prev(sh, rr); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\\nuniform mediump sampler2DArray uGTex; vec4 bSoil(vec2 p){ return texture(uGTex, vec3(p, 1.0)); }').replace('#include <color_fragment>', `#include <color_fragment>
    vec2 bp = vWPos.xz * 0.62 + vWPos.y * vec2(0.45, 0.31); vec4 bs = bSoil(bp), bl = bSoil(bp * 0.31 + 3.0);
    float turf = smoothstep(0.02, 0.10, diffuseColor.g - diffuseColor.r); vec3 soil = vec3(0.105, 0.075, 0.048) * (0.45 + 1.1 * dot(diffuseColor.rgb, vec3(4.0)));
    diffuseColor.rgb = mix(soil, vec3(0.095, 0.120, 0.045), turf) * bs.rgb * 2.0 * mix(vec3(1.0), bl.rgb * 2.0, 0.6);`)
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
    { vec2 e = vec2(0.012, 0.0); vec2 bg = vec2(bSoil(bp + e).a - bs.a, bSoil(bp + e.yx).a - bs.a) * 3.2; normal = normalize(normal - (viewMatrix * vec4(bg.x, 0.0, bg.y, 0.0)).xyz); }`); };
  return m; })();""")

# ---------- 5. vehicles: lifted out of the black ----------
rep("diffuseColor.rgb = pow(max(diffuseColor.rgb, 0.0), vec3(0.95)) * 1.05;", "diffuseColor.rgb = pow(max(diffuseColor.rgb, 0.0), vec3(0.88)) * 1.22;")
rep("reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3(0.17, 0.20, 0.25) + vec3(0.50, 0.58, 0.72) * rim * 0.12; }", "reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3(0.33, 0.36, 0.42) + mix(vec3(0.50, 0.58, 0.72), uSunCol * 0.45, 0.4) * rim * 0.20; }")

# ---------- 6. river: broken-up ripples instead of regular stripes ----------
rep("        g *= 0.45 + 1.1 * slow;", """        g *= 0.28;
        { vec2 w = vWPos.xz + vec2(uTime * 0.10, uTime * 0.06), e = vec2(0.05, 0.0); float k1 = 1.0 - smoothstep(0.10, 0.5, fw), k2 = 1.0 - smoothstep(0.04, 0.2, fw);
          vec2 p1 = w * 2.1, p2 = w * 5.3 + vec2(-uTime * 0.35, uTime * 0.2); float a1 = lt_noise(p1), a2 = lt_noise(p2);
          g += vec2(a1 - lt_noise(p1 + e * 3.0), a1 - lt_noise(p1 + e.yx * 3.0)) * 0.42 * k1 + vec2(a2 - lt_noise(p2 + e * 3.0), a2 - lt_noise(p2 + e.yx * 3.0)) * 0.36 * k2; }
        g *= 0.45 + 1.1 * slow;""")

# ---------- 7. land beyond the board: woods to the horizon instead of a bare plain ----------
rep("  // orchards behind the farms", """  for (let n = 0; n < 5000; n++) {      // sparse, larger trees outside the playing area, thinning out into the haze
    const x = (rand() - 0.5) * 760, z = (rand() - 0.5) * 760; if (Math.abs(x) < 190 && Math.abs(z) < 210) continue;
    const e = Math.max(Math.abs(x) - 190, Math.abs(z) - 210); if (rand() > forestAmount(x, z) * (1.15 - e / 260)) continue;
    const qx = Math.max(-GR + 1, Math.min(GR - 1, x)), qz = Math.max(-GR + 1, Math.min(GR - 1, z)); treeSpots.spruce.push([x, height(qx, qz), z]);
  }
  // orchards behind the farms""")
rep("const broad = rand() < 0.06 + 0.2 * lowness;", "const broad = rand() < 0.05 + 0.2 * lowness + 0.26 * smooth(0.60, 0.80, vnoise(jx * 0.07 + 31, jz * 0.07));      // stands of beech among the spruce")

# ---------- 8. final picture: a little crisper ----------
rep("      vec3 b = texture2D(tBlur, uv).rgb;", """      vec3 b = texture2D(tBlur, uv).rgb;
      { vec2 e = 1.0 / uRes; vec3 s = texture2D(tScene, uv + e * vec2(0.75, 0.75)).rgb + texture2D(tScene, uv - e * vec2(0.75, 0.75)).rgb;      // two blended reads instead of four: half the cost
        vec3 q = c / (1.0 + c), m = s * 0.5; m = m / (1.0 + m); q = clamp(q + clamp((q - m) * 0.55, -0.05, 0.05), 0.0, 0.985); c = q / (1.0 - q); }""")

# ---------- 9. sky: deeper blue behind sunlit clouds, so there is something to look at above the hills ----------
rep("horizon: [0.62, 0.74, 0.90]", "horizon: [0.40, 0.56, 0.80]")
rep("horizon: [0.95, 0.78, 0.62], exposure: 0.98", "horizon: [0.74, 0.60, 0.50], exposure: 0.98")
rep("vec2 cp = rd.xz / (max(rd.y, 0.0) + 0.13) * 0.75 + vec2(uTime*0.004, 0.0);", "vec2 cp = rd.xz / (max(rd.y, 0.0) + 0.10) * 0.62 + vec2(uTime*0.004, 0.0);")
rep("lit = clamp(0.62 + (f - fl)*3.2, 0.0, 1.0);", "lit = clamp(0.58 + (f - fl)*5.0, 0.0, 1.0);")
rep("uSunCol * 0.32 + uHorizon * 0.42, lit)", "uSunCol * 0.46 + uHorizon * 0.42, lit)")
rep("horizon: [0.74, 0.60, 0.50], exposure: 0.98", "horizon: [0.50, 0.50, 0.56], exposure: 1.0")
rep("fogCol: [0.74, 0.72, 0.74], fogDens: 0.0009", "fogCol: [0.60, 0.63, 0.71], fogDens: 0.0006")
rep("horizon: [1.0, 0.71, 0.52]", "horizon: [0.74, 0.50, 0.40]")
rep("horizon: [0.96, 0.78, 0.60]", "horizon: [0.52, 0.52, 0.54]")
rep("horizon: [0.66, 0.73, 0.82]", "horizon: [0.42, 0.53, 0.68]")
rep("horizon: [0.98, 0.52, 0.34]", "horizon: [0.80, 0.38, 0.26]")

# ---------- 10. ?fps=1 in the link shows speed, sharpness and tree detail, for tests on a phone ----------
rep("const stats = document.getElementById('stats');", "const stats = document.getElementById('stats');\nif (new URLSearchParams(location.search).has('fps')) stats.style.cssText = 'display:block !important; position:fixed; left:50%; bottom:calc(env(safe-area-inset-bottom) + 76px) !important; top:auto !important; right:auto; height:auto !important; transform:translateX(-50%); z-index:99; padding:5px 10px; border-radius:4px; background:rgba(18,24,20,.8); color:#f3ead0; font:600 13px/1.2 system-ui; white-space:nowrap; opacity:1; pointer-events:none;';")

# ---------- 11. trees outside the playing area are drawn in a few big groups ----------
rep("const key = Math.floor(s[0] / CH) + ',' + Math.floor(s[2] / CH);", "const out1 = Math.abs(s[0]) > 190 || Math.abs(s[2]) > 210, key = out1 ? 'far' + Math.sign(s[0]) + ',' + Math.sign(s[2]) : Math.floor(s[0] / CH) + ',' + Math.floor(s[2] / CH);")

# ---------- a dot that is not a number stays a dot: without this the blur spreads it into a dark blue patch (seen once in the snow, 25 Dec) ----------
OK3 = 'vec3 ok3(vec3 v){ return v.r + v.g + v.b < 1e5 ? max(v, vec3(0.0)) : vec3(0.0); } '
rep("uniform sampler2D tSrc; uniform vec2 uTexel; varying vec2 vUv;\n    void main(){ vec3 c = texture2D(tSrc, vUv + uTexel*vec2(-1,-1)).rgb + texture2D(tSrc, vUv + uTexel*vec2(1,-1)).rgb\n      + texture2D(tSrc, vUv + uTexel*vec2(-1,1)).rgb + texture2D(tSrc, vUv + uTexel*vec2(1,1)).rgb;",
    "uniform sampler2D tSrc; uniform vec2 uTexel; varying vec2 vUv; " + OK3 + "\n    void main(){ vec3 c = ok3(texture2D(tSrc, vUv + uTexel*vec2(-1,-1)).rgb) + ok3(texture2D(tSrc, vUv + uTexel*vec2(1,-1)).rgb)\n      + ok3(texture2D(tSrc, vUv + uTexel*vec2(-1,1)).rgb) + ok3(texture2D(tSrc, vUv + uTexel*vec2(1,1)).rgb);")
rep("vec3 c = texture2D(tScene, uv).rgb;", "vec3 c = max(texture2D(tScene, uv).rgb, 0.0);")
