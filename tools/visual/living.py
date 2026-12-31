# ================= LIVING BATTLEFIELD (23 Dec): runs after aaa.py, same rep(old, new) rules. Code and shaders: tools/visual/living.js =================
import re
_js = open('tools/visual/living.js').read()
# the mirror of the river shader, with fewer and longer steps
_w = open('tools/visual/water.js').read(); _m = _w[_w.index('  vec3 mirrored('):_w.index('  void main(){')]
for _a, _b in (('uvM', 'lvUv'), ('uWAmb', 'uLvAmb'), ('mirrored(', 'lvMirror('), ('i < 18', 'i < 12'), ('0.22 + t * 0.21', '0.25 + t * 0.32'), ('k < 4', 'k < 3'), ('if (p.y < g + c.a * 6.0) {', 'if (p.y > g + 3.2) break;      // above every tree and roof: only sky from here\n      if (p.y < g + c.a * 6.0 - 0.10) {')):
    if _a not in _m: raise SystemExit('NOT FOUND in water.js: ' + _a)
    _m = _m.replace(_a, _b)
_js = _js.replace('/*MIRROR*/', _m.rstrip())
rep("const GLSL_FOG = /* glsl */`", open('tools/vehicles/marks.js').read() + _js + "const GLSL_FOG = /* glsl */`")

# ---------- 1. distant war ----------
rep("""vec3 fogColAt(vec3 rd){
  float s = pow(max(dot(rd, uSunDir), 0.0), 5.0);
  return mix(uFogCol, uFogCol*0.5 + uSunCol*0.3, s);
}""", """${LV_FOG}vec3 fogColAt(vec3 rd){
  float s = pow(max(dot(rd, uSunDir), 0.0), 5.0);
  return mix(uFogCol, uFogCol*0.5 + uSunCol*0.3, s) + lvGlow(rd) * 0.22;
}${LV_SKYF}""")
rep("""        gl_FragColor = vec4(c, 1.0);
      }`,
  })
);""", """${LV_SKY}        gl_FragColor = vec4(c, 1.0);
      }`,
  })
);
sky.onBeforeRender = livingTick;""")

# ---------- 2. battle camera ----------
rep("</head>", """<style>
#lvT, #lvB { position:fixed; left:0; right:0; background:#050505; opacity:.996; z-index:60; pointer-events:none; visibility:hidden; transition:transform .35s cubic-bezier(.2,.7,.2,1), visibility 0s .35s; }
#lvT { top:0; height:max(8vh, calc(env(safe-area-inset-top, 0px) + 12px)); transform:translateY(-101%); }
#lvB { bottom:0; box-sizing:border-box; height:max(12.5vh, 84px); transform:translateY(101%); color:#efe9d8; font:600 17px/1.2 "Barlow Condensed", "Arial Narrow", system-ui, sans-serif; padding:15px max(20px, env(safe-area-inset-right, 0px)) 0 max(20px, env(safe-area-inset-left, 0px)); letter-spacing:.02em; }
#lvB b { display:block; font-size:25px; font-weight:700; letter-spacing:.03em; } #lvB i { font-style:normal; color:#b9b19b; }
#lvB b, #lvB i, #lvB u { transition:opacity .18s; } #lvB.out > * { opacity:0; }
#lvB u { float:right; margin-top:5px; text-decoration:none; font-size:15px; font-weight:700; letter-spacing:.06em; padding:3px 9px; border-radius:2px; color:#0b0b0b; } #lvB u.us { background:#5fa6ff; } #lvB u.su { background:#ff6a5c; }
body.lvc #lvT, body.lvc #lvB { transform:none; visibility:visible; transition:transform .35s cubic-bezier(.2,.7,.2,1); }
body.lvc > *:not(canvas):not(#app):not(#lvT):not(#lvB):not(.flt):not(#gBanner) { opacity:0 !important; pointer-events:none !important; }
@media (prefers-reduced-motion:reduce) { #lvT, #lvB, body.lvc #lvT, body.lvc #lvB { transition:none; } }
</style>
</head>""")
rep("const FXS = { cine: false,", "const FXS = { _c: false, get cine() { return this._c; }, set cine(on) { this._c = on; if (!on) lvOff(); },")
rep("  const save = { yaw: cam.yaw, pitchOff: cam.pitchOff, dist: cam.dist, tx: cam.tx, tz: cam.tz };\n  const d = Math.hypot(b.x - a.x", "  lvShooter(a, b);\n  const save = { yaw: cam.yaw, pitchOff: cam.pitchOff, dist: cam.dist, tx: cam.tx, tz: cam.tz };\n  const d = Math.hypot(b.x - a.x")
rep("camOnTarget(a, look, (att.ty.missile ? 0.9 : 0.5) / sm); })", "camOnTarget(a, look, (att.ty.missile ? 0.9 : 0.5) / sm); lvTarget(b, (att.ty.missile ? 600 : 330) / sm); })")
rep("camGoal = null; FXS.cine = true; FXS.focus = b;\n", "camGoal = null; FXS.cine = true; FXS.focus = b; lvSay(res.strike === 'SU25' ? 'Su-25' : res.strike === 'F16' ? 'F-16' : 'A-10 Thunderbolt', res.strike === 'F16' ? 'bombs' : '30 mm', side); setTimeout(() => FXS.cine && lvTarget(b), 2600 / sm);\n")

# ---------- 3. rain ----------
rep("        ${opt.hex ? GLSL_HEX : ''}`)", "        ${opt.hex ? GLSL_HEX : ''}\n${lvDeck(opt) ? 'uniform sampler2D uGBake;' : ''}\n${opt.ground && !opt.bake || lvDeck(opt) ? LV_MIRROR : ''}`)")
rep("  base *= 1.0 - 0.32 * uRainy;\n  #endif", "  base *= 1.0 - 0.32 * uRainy;${LV_WETMASK}")
rep("opt.bake ? 'gl_FragColor = gB;' : `gl_FragColor.rgb", "opt.bake ? 'gl_FragColor = gB;' : lvWet(opt) + `\n gl_FragColor.rgb")
rep("uRain: { value: 0 }, uFocus", "uRain: { value: 0 }, uMist: { value: 0 }, uFocus")
rep("uniform float uFocus, uDof, uRain;", "uniform float uFocus, uDof, uRain, uMist;")
rep("vUv.x + vUv.y * 0.10)", "vUv.x + vUv.y * (0.24 + 0.05 * sin(uTime * 0.6)))")      # the rain leans with the wind, in gusts
rep("c = mix(c, vec3(0.78, 0.83, 0.88), s * 0.26 * uRain); }", """c = mix(c, vec3(0.78, 0.83, 0.88), s * 0.17 * uRain);
        float zn = texture2D(tD, uv).r * 2.0 - 1.0, z = 2.0*0.2*1400.0 / (1400.2 - zn*1399.8), mi = vn(vUv * vec2(3.0, 7.0) + vec2(uTime * 0.12, 0.0)) * 0.6 + vn(vUv * vec2(7.0, 15.0) + vec2(uTime * 0.2, 3.0)) * 0.4;
        c = mix(c, vec3(0.62, 0.67, 0.71), smoothstep(0.42, 0.8, mi) * smoothstep(25.0, 130.0, z) * (1.0 - smoothstep(400.0, 900.0, z)) * 0.34 * uMist); }      // low mist drifts through""")

rep("stone = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }));", "stone = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }), { deck: true });")      # the autobahn bridge is a road too

# ---------- 4. vehicles ----------
rep("uniform mediump sampler2DArray uGTex; float uRg = 0.0;' : ''}", "uniform mediump sampler2DArray uGTex; uniform sampler2D uDecal; float uRg = 0.0, lvBare = 0.0, lvDust = 0.0, lvChip = 0.0;' : ''}")
rep("          diffuseColor.rgb *= mix(0.40, 1.0, ao); uRg =", "${LV_PAINT}          diffuseColor.rgb *= mix(0.40, 1.0, ao); uRg =")
