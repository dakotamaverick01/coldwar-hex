# ================= DRIVING AND THE SHOOTER'S CAMERA (1 Jan 2027): runs after living.py, same rep(old, new) rules =================
# aRoll per corner (tools/vehicles/kit.js), close-up models only: w 2 = wheel: xy axle, z radius. w 3 = track link: xy way to the place of the link before it.
# Geometry without aRoll reads (0, 0, 0, 1) and stands still.
rep("${opt.unit ? 'attribute float aCamo;", "${opt.unit ? 'uniform vec2 uRoll; attribute vec4 aRoll; attribute float aCamo;")
rep("      .replace('#include <begin_vertex>', `#include <begin_vertex>\n        ${opt.wind", """      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
        ${opt.unit ? 'if (aRoll.w > 1.5 && aRoll.w < 2.5) { float an = uRoll.y / max(aRoll.z, 0.01), c = cos(an), s = sin(an); objectNormal.xy = vec2(objectNormal.x * c + objectNormal.y * s, objectNormal.y * c - objectNormal.x * s); }' : ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        ${opt.unit ? 'if (aRoll.w > 2.5) transformed.xy += aRoll.xy * fract(uRoll.x); else if (aRoll.w > 1.5) { float an = uRoll.y / max(aRoll.z, 0.01), c = cos(an), s = sin(an); vec2 q = transformed.xy - aRoll.xy; transformed.xy = aRoll.xy + vec2(q.x * c + q.y * s, q.y * c - q.x * s); }' : ''}
        ${opt.wind""")
rep("const U = {\n", "const U = {\n  uRoll:     { value: new THREE.Vector2() },      // how far wheels and tracks have turned (tools/visual/drive.js)\n")
rep("hull.userData.lod = c;", "hull.userData.lod = c; if (!c.air) hull.onBeforeRender = rollHull;")
# the low camera: trees hardly count, looking down costs much more, and it never climbs
rep("for (const up of o.wide ? [0.1, 0.35, 0.6, 0.85] : [0, 0.2, 0.42, 0.7])", "const tw = o.low ? 0.15 : 1; for (const up of o.low ? (o.wide ? [0.05, 0.2, 0.35] : [0, 0.1, 0.22]) : o.wide ? [0.1, 0.35, 0.6, 0.85] : [0, 0.2, 0.42, 0.7])")
rep("let s = -Math.abs(off) * 0.8 - pt * 2.6 ", "let s = -Math.abs(off) * 0.8 - pt * (o.low ? 7 : 2.6) ")
rep("- Math.min(3.5, trees * 0.35) - Math.min(4, crowd * 1.5) <= bs) { got = -9;", "- Math.min(3.5, trees * 0.35 * tw) - Math.min(4, crowd * 1.5) <= bs) { got = -9;")
rep("got += k / (1 + hid * 0.45);", "got += k / (1 + hid * 0.45 * tw);")
rep("7 * got / pts.length - Math.min(3.5, trees * 0.35)", "7 * got / pts.length - Math.min(3.5, trees * 0.35 * tw)")
rep("yaw, pitchOff, part: got / pts.length };", "yaw, pitchOff, part: got / pts.length, score: s };")
rep("const SQUAD_CACHE = new Map();", open('tools/visual/drive.js').read() + "const SQUAD_CACHE = new Map();")
