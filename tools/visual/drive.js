/* ============================================================
   DRIVING AND THE SHOOTER'S CAMERA (1 Jan 2027)
   Wheels and tracks turn in the vertex shader (aRoll, tools/visual/drive.py), bodies rock on their springs, every vehicle drags its own dust.
   ============================================================ */
/* How far the wheels and tracks of a vehicle have turned goes to the shader just before its hull is drawn.
   roll.x: track, in links. roll.y: wheels, in map units. */
function rollHull(r, s, c, geo, mat) { if (!geo.attributes.aRoll) return; const q = this.userData.roll; U.uRoll.value.set(q ? q.x : 0, q ? q.y : 0);
  const P = r.properties.get(mat).currentProgram; if (P) { const gl = r.getContext(), was = gl.getParameter(gl.CURRENT_PROGRAM); if (was !== P.program) gl.useProgram(P.program); P.getUniforms().setValue(gl, 'uRoll', U.uRoll.value); if (was !== P.program) gl.useProgram(was); } }      // vehicles share one paint, and three.js sends its numbers only once for all of them, so each hull sends its own. It must put the old program back: three.js sends light, camera and fog only when it sees a new program, and without them vehicles turned white now and then (1 Jan)
const LINK = 0.066;                            // one track link in map units
const rideDust = () => WINTER ? { c0: 0xe9eef4, c1: 0xdfe6ee, alpha: 0.42 } : ARID ? { c0: 0xbda684, c1: 0xb5a07f, alpha: 0.46 } : { c0: 0x8e8168, c1: 0x978b74, alpha: 0.42 };
/* one picture's worth of driving for every vehicle of a platoon: speed from where it stands now and stood before */
function rideTick(v, dt) {
  if (!(dt > 0) || !v.mem.length) return; const sp = Math.min(3, Math.max(1, spd())), on = v.group.visible; let live = false;
  for (const m of v.mem) {
    const x = v.x + m.ox, z = v.z + m.oz, q = m.ride || (m.ride = { x, z, yaw: m.yaw, s: 0, d: 0, puff: Math.random(), nv: 0, lv: 0 }), dx = x - q.x, dz = z - q.z, jump = Math.hypot(dx, dz), far = jump > 4, step = far ? 0 : dx * Math.cos(m.yaw) + dz * Math.sin(m.yaw);
    const turn = Math.atan2(Math.sin(m.yaw - q.yaw), Math.cos(m.yaw - q.yaw)); q.x = x; q.z = z; q.yaw = m.yaw; if (!on || far) { q.s = 0; m.nod = m.lean = m.hop = 0; continue; }
    const s = Math.min(1.4, Math.max(-1.4, step / dt / sp / 22)), a = Math.max(-1, Math.min(1, (s - q.s) / dt * 0.16)); q.s += (s - q.s) * Math.min(1, dt * 14);
    if (Math.abs(step) < 1e-4 && Math.abs(m.nod || 0) + Math.abs(q.nv) + Math.abs(m.lean || 0) + Math.abs(q.lv) < 0.004) { if (m.hop || m.nod || m.lean) { m.hop = m.nod = m.lean = 0; live = true; } continue; }
    live = true; q.d += Math.abs(step);
    // slow: true to the ground. Fast: the picture changes too seldom to follow single links (they would flicker and seem to run backward), so the turning is held at the quickest pace the eye can follow
    const r = m.hull.userData.roll || (m.hull.userData.roll = { x: 0, y: 0 }), k = Math.sign(step), A = Math.abs(step); r.x = (r.x + k * Math.min(A / LINK, 0.36)) % 1000; r.y = (r.y + k * Math.min(A, 0.034)) % 1000;
    // springs: the nose comes up when it pulls away, dips when it brakes, and swings out; rough ground shakes it
    const road = roadDistAt(x, z) < 0.5, rough = (road ? 0.25 : 1) * Math.min(1, Math.abs(s)), h = Math.min(0.033, dt);
    const goalN = a * 0.055 + Math.sin(q.d * 1.9 + m.i * 2) * 0.014 * rough, goalL = Math.max(-1, Math.min(1, turn / dt / sp * s * 0.5)) * 0.045 + Math.sin(q.d * 1.37 + m.i) * 0.012 * rough;
    q.nv += ((goalN - (m.nod || 0)) * 130 - q.nv * 7.5) * h; m.nod = Math.max(-0.09, Math.min(0.09, (m.nod || 0) + q.nv * h)); q.lv += ((goalL - (m.lean || 0)) * 130 - q.lv * 7.5) * h; m.lean = Math.max(-0.07, Math.min(0.07, (m.lean || 0) + q.lv * h)); m.hop = Math.abs(Math.sin(q.d * 2.6 + m.i)) * 0.016 * rough;
    // dust by the way driven, so a faster vehicle raises more; far from the camera fewer and bigger puffs
    const big = 1 + Math.min(1.1, cam.dist / 110), gap = 0.8 * big * (road && !ARID && !WINTER ? 1.5 : 1) / (v.u.ty.truck ? 0.8 : 1);
    if (U.uRainy.value > 0.3 || riverDist(x, z) < 1.3 || onDeck(x, z)) { q.puff = 0; continue; }
    q.puff += A; if (q.puff > gap) { q.puff %= gap; q.side = -(q.side || 1); const c = Math.cos(m.yaw), n = Math.sin(m.yaw), o = rideDust(); o.size = (road ? 0.75 : 1) * big * 0.85; o.alpha *= road ? 0.8 : 1; NFX.roadDust(x - c * 1.15 - n * 0.4 * q.side, z - n * 1.15 + c * 0.4 * q.side, c * 2.4 * s, n * 2.4 * s, o); }
  }
  if (live && !v.path && on) placeVis(v);
}
/* The shooter is filmed from low behind its shoulder, so you see guns, horizon and where the shot goes. Trees in the way step aside by themselves
   (selectGhosts in tools/world_trees_detail.js), so the camera never has to climb over them. Only hills, houses and smoke push it elsewhere. */
function lowView(a, b, along) {
  const foot = a.u.ty.foot, o = { offs: [0.5, -0.5, 0.32, -0.32, 0.75, -0.75, 1.05, -1.05, 1.4, -1.4], ahead: [2.4, 1.2], along, low: true, pitch: 0.02 }; let best = null;
  for (const dist of foot ? [9, 11.5] : a.mem.length < 2 ? [9, 12] : [10.5, 14]) { const q = bestView(a, battleYaw(a, b), { ...o, dist }); if (q && (!best || q.score > best.score + 0.5)) best = q; }
  if (best.part < 0.5) { const q = bestView(a, battleYaw(a, b), { offs: [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2], ahead: [1.2], along, dist: 15 }); if (q.part > best.part + 0.2) best = q; }
  delete best.score; return best;
}
