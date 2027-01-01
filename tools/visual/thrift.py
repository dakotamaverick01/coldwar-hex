# ================= THRIFT: work the phone need not do, because nobody can see it (1 Jan 2027). Runs last. Nothing here may change the picture. =================
# ---- the film bars cover about a fifth of an iPhone screen: while they stand still, the picture behind them is not drawn (all passes)
rep("const lvOff = () => document.body.classList.remove('lvc');", """/* film bars: which part of the picture can be seen. 16 px more than that on each side, because the glow and the corner shading look a little way around them */
const BARS = { at: 0, on: false, gone: false, top: 0, low: 0, off: false };
const lvOff = () => { document.body.classList.remove('lvc'); BARS.at = 0; if (BARS.on) BARS.gone = true; BARS.on = false; };      // the bars start to leave: the next picture is a whole one, and comes at once
function barsTick(now) {
  if (!document.body.classList.contains('lvc')) { BARS.at = 0; BARS.on = false; } else if (!BARS.at) BARS.at = now;
  else if (!BARS.on && now - BARS.at > 450) { const a = lvTop.getBoundingClientRect(), b = lvBar.getBoundingClientRect(); if (Math.abs(a.top) < 0.5 && Math.abs(b.bottom - innerHeight) < 0.5) { BARS.top = Math.max(0, a.bottom - 16) / innerHeight; BARS.low = Math.max(0, innerHeight - b.top - 16) / innerHeight; BARS.on = true; } }      // only once they stand still
  const on = BARS.on && !BARS.off;
  for (const r of [rtScene, rtVol, rtAO, rtQ, rtA, rtB]) { const y = on ? Math.floor(BARS.low * r.height) : 0, e = on ? Math.ceil((1 - BARS.top) * r.height) : r.height; r.scissor.set(0, y, r.width, e - y); r.scissorTest = on; }
  renderer.setScissor(0, on ? BARS.low * innerHeight : 0, innerWidth, on ? (1 - BARS.low - BARS.top) * innerHeight : innerHeight); renderer.setScissorTest(on);
}""")
rep("  if (!FIXED_PR && t - lastDraw < 29) return;", "  if (!FIXED_PR && t - lastDraw < 29 && !BARS.gone) return; BARS.gone = false;")
rep("  renderer.setRenderTarget(rtScene);\n  renderer.render(scene, camera); volPass();", "  barsTick(now);\n  renderer.setRenderTarget(rtScene);\n  renderer.render(scene, camera); volPass();")
