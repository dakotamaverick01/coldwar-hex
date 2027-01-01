# ================= DUSK, GLOWING LEAVES, LIGHT SHAFTS (1 Jan 2027): runs after surfaces.py, same rep(old, new) rules =================
rep("const spotTags = [];  ", open('tools/visual/dusk.js').read() + "const spotTags = [];  ")
rep("'bloom', 'wind', 'cover', 'rain', 'snow', 'cloud'])", "'bloom', 'wind', 'cover', 'rain', 'snow', 'cloud', 'sunEl', 'sunAz', 'exposure', 'dusk'])")
rep("for (const q of ['fogCol', 'horizon', 'zenith']) cur[q] =", "for (const q of ['fogCol', 'horizon', 'zenith', 'sunCol', 'hemiSky', 'hemiGnd']) cur[q] =")
rep("U.uCloud.value = cur.cloud; U.uCover.value = cur.cover; U.uRainy.value = cur.rain;", "U.uDusk.value = cur.dusk || 0; U.uWAmb.value.set(...cur.hemiSky).multiplyScalar(cur.hemiI * 0.30); U.uCloud.value = cur.cloud; U.uCover.value = cur.cover; U.uRainy.value = cur.rain;")
rep("  if (G.sky !== 'clear') skyTo(G.sky, 0);\n", "  if (!dayTo(0) && G.sky !== 'clear') skyTo(G.sky, 0);\n")
rep("  makeTeams(); fastButton(false);\n  const arrivals", "  makeTeams(); fastButton(false); dayTo(6);\n  const arrivals")
# leaves with the sun behind them glow
rep("    if (opt.unit) sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>'", """    if (opt.leaf || opt.imp) sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      { float back = max(dot(normalize(vWPos - cameraPosition), uSunDir), 0.0); back *= back; back *= back; reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3(1.15, 1.0, 0.55) * uSunCol * back * 0.55; }`);
    if (opt.unit) sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>'""")
# shafts of low sun in the haze: no new layer, the haze itself is brighter along rays that fan out from the sun. Only worked out where you look toward a low sun
rep("vec3 fogColAt(vec3 rd){\n", """uniform float uShaft;
float lvShaft(vec3 rd) { float c = dot(rd, uSunDir); if (uShaft < 0.01 || c < 0.55) return 0.0; vec3 sx = normalize(vec3(-uSunDir.z, 0.0, uSunDir.x)), sy = cross(sx, uSunDir); float a = atan(dot(rd, sy), dot(rd, sx)), r = sin(a * 9.0 + 2.1 * sin(a * 5.0 + uTime * 0.03)) * 0.6 + sin(a * 23.0 - uTime * 0.05) * 0.4; return uShaft * smoothstep(0.55, 0.97, c) * smoothstep(-0.1, 0.9, r); }
vec3 fogColAt(vec3 rd){
""")
rep("  return mix(col, fogColAt(rd), clamp(tot, 0.0, 1.0));\n}`;", "  float sf = lvShaft(rd); tot = clamp(tot, 0.0, 1.0); return sf > 0.0 ? mix(col, fogColAt(rd) + uSunCol * sf * 0.10, tot + (1.0 - tot) * sf * 0.34 * smoothstep(8.0, 75.0, dist)) : mix(col, fogColAt(rd), tot);\n}`;")
rep("  uDusk:     { value: 0 },", "  uDusk:     { value: 0 },\n  uShaft:    { value: 0 },")
rep("  U.uSunDir.value.copy(sunDir);\n", "  U.uSunDir.value.copy(sunDir); U.uShaft.value = Math.max(0, Math.min(1, (24 - cur.sunEl) / 12)) * Math.min(1, cur.sunI / 5) * Math.max(0, 1 - (U.uCover.value || 0) * 3);\n")
# vehicles and men stand out a little from fog, snow and dusk: a third less haze on them than on what is around them
rep(" gl_FragColor.rgb = applyFog(gl_FragColor.rgb * cloudShade(vWPos)", " ${opt.unit ? 'vec3 clr = gl_FragColor.rgb;' : ''} gl_FragColor.rgb = applyFog(gl_FragColor.rgb * cloudShade(vWPos)")
rep("* pyGlow(vWPos, inverseTransformDirection(normal, viewMatrix)), vWPos);`);", "* pyGlow(vWPos, inverseTransformDirection(normal, viewMatrix)), vWPos);${opt.unit ? ' gl_FragColor.rgb = mix(gl_FragColor.rgb, clr, 0.34 * (1.0 - smoothstep(60.0, 190.0, distance(vWPos, cameraPosition))));' : ''}`);")
