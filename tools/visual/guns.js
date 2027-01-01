/* ================= HOWITZERS RAISE THEIR GUNS (1 Jan 2027) =================
   The 2S1's gun is baked into its turret. To raise it, every point of the barrel (forward of the trunnion, close to the bore)
   turns about the trunnion; 14 steps are made once per turret shape and shared by all of them, so a raised gun costs nothing. Only looks. */
const GL = { x: 1.2 * 0.36, y: 0.48 * 0.36, r: 0.2 * 0.36, top: 0.72, N: 14, tip: 3.15 * 0.36, geo: new Map() };
function gunGeo(src, n) {
  let L = GL.geo.get(src); if (!L) GL.geo.set(src, L = []); if (L[n]) return L[n];
  const g = new THREE.BufferGeometry(), a = GL.top * n / GL.N, c = Math.cos(a), s = Math.sin(a); for (const k in src.attributes) g.setAttribute(k, src.attributes[k]); g.setIndex(src.index); for (const q of src.groups) g.addGroup(q.start, q.count, q.materialIndex);
  const P = src.attributes.position.clone(), M = src.attributes.normal.clone();
  for (let i = 0; i < P.count; i++) { const x = P.getX(i) - GL.x, y = P.getY(i) - GL.y; if (x < -0.004 || Math.hypot(y - x * 0.06, P.getZ(i)) > GL.r) continue;
    P.setXY(i, GL.x + x * c - y * s, GL.y + x * s + y * c); const u = M.getX(i), v = M.getY(i); M.setXY(i, u * c - v * s, u * s + v * c); }
  g.setAttribute('position', P); g.setAttribute('normal', M); g.userData = { ...src.userData, flat: src }; g.computeBoundingSphere(); return L[n] = g;
}
/* called when a volley starts: how long the guns need before the first round */
function gunLay(v) { if (v.u.ty.body !== 'gun' || !v.group.visible) return 0; const t = v.gl ? v.gl.a : 0; v.gl = { a: t, hold: 5 }; return t > 0.9 ? 0 : 750; }
function gunTip(v, m, out) { m.turret.updateWorldMatrix(true, false); const a = v.gl ? v.gl.a * GL.top : 0; return m.turret.localToWorld(out.set(GL.x + Math.cos(a) * GL.tip, GL.y + Math.sin(a) * GL.tip, 0)); }
function gunTick(v, dt) {
  const q = v.gl; if (!q) return; q.hold -= dt * spd(); const on = q.hold > 0 && !v.path; q.a = Math.max(0, Math.min(1, q.a + (on ? 1.5 : -0.7) * dt * spd())); const n = Math.round(smooth(0, 1, q.a) * GL.N);
  for (const m of v.mem) { if (!m.turret || m.dmg) continue; const g = m.turret.geometry, src = g.userData.flat || g; const want = n ? gunGeo(src, n) : src; if (g !== want) m.turret.geometry = want; }
  if (!on && !q.a) v.gl = null;
}
