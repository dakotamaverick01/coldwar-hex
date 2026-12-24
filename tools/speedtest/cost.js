/* COST TEST: one battle close-up, drawn over and over with one part of the picture left out at a time, to see what each part costs the graphics chip.
   Used together with run.js by `tools/make_speedtest.py <out> <name> cost`. The picture is drawn several times per frame, so the screen's own 60 a second does not hide the differences. */
window.__cost = (() => {
  const T = window.__st, L = window.__lt, g = L.game, X = T.X();
  const all = []; const scan = () => { all.length = 0; X.scene.traverse((o) => { if (o.isMesh || o.isPoints || o.isInstancedMesh) all.push(o); }); };
  const isHouse = (o) => o.material === X.BMAT, isTree = (o) => X.lowTrees.includes(o) || X.detail.includes(o);
  const hide = (test) => () => { const h = all.filter((o) => o.layers.mask && test(o)); for (const o of h) o.layers.mask = 0; return () => { for (const o of h) o.layers.mask = 1; }; };
  const flag = (o, k, v) => () => { const was = o[k]; o[k] = v; return () => { o[k] = was; }; };
  const V = {
    'smoke and fire': hide((o) => X.fx.includes(o)), 'grass': hide((o) => o === X.grass || o === X.reeds), 'close trees': hide((o) => X.detail.includes(o)), 'all trees': hide(isTree), 'houses': hide(isHouse), 'land': hide((o) => o === X.terrain),
    'shadow drawing': flag(T, 'sh', false), 'corner shading': flag(window, '__noAO', true), 'blur and glow': flag(T, 'noBlur', true),
    'smooth edges': () => { const s = (n) => { X.rtScene.samples = n; X.rtScene.dispose(); }; s(0); return () => s(4); },
    'sharpness 1.5': () => { const was = T.q.get()[0]; L.stage.setPR(was * 0.75); return () => L.stage.setPR(was); },
  };
  const v0 = (v) => { v.path = null; g.S.busy = true; };
  function stage() {                         // a burning enemy platoon, close up, as the battle camera shows it
    const s = [...g.vis.values()].filter((v) => !v.wreck && !v.u.offboard && !v.u.late && !v.u.ty.air && !v.u.ty.foot && v.mem.length), us = s.filter((v) => v.u.side === 'US'), su = s.filter((v) => v.u.side === 'SU');
    let a, b, d = 1e9; for (const p of us) for (const q of su) { const e = Math.hypot(p.x - q.x, p.z - q.z); if (e < d && e > 25) { d = e; a = p; b = q; } }
    su.filter((v) => v !== b).sort((p, q) => Math.hypot(p.x - b.x, p.z - b.z) - Math.hypot(q.x - b.x, q.z - b.z)).slice(0, 3).forEach((v) => L.stage.makeWreck(v, true));
    for (const v of g.vis.values()) v.sp.visible = false; b.forceShow = b.group.visible = true; v0(b); L.fxs.cine = true; L.fxs.dofGoal = 0.85; L.stage.camOnTarget(a, b, 0.4);
  }
  return { V, scan, stage };
})();
