/* ============================================================
   UNDER FIRE (1 Jan 2027): what the vehicles do that live through a volley. Turrets swing to the gun that fired, drivers back out of the line of fire
   or dash on when they are hit from behind, and after the film everyone drives back to his place. Only looks: the rules know nothing of it.
   v.react = { t } while a platoon is out of its places; m.re = what one vehicle is doing.
   Speeds are true to the size of the models (1 map unit is about 2.6 m): an M1 backs up at about 45 km/h. The older Soviet tanks had one slow reverse gear (about 5 km/h), so their drivers rather dash forward and to the side.
   ============================================================ */
/* Earthworks last as long as the platoon stands in them. By the rules a platoon that attacks is no longer dug in (its badge says so), but it does not rise out of the ground for that (John, 1 Jan) */
function inHole(v) { const k = v.u.r + ',' + v.u.c; if (v.u.dug) { v.hole = k; return true; } if (v.hole && (v.hole !== k || v.path)) v.hole = null; return !!v.hole; }
const RE = { v: 6.6, back: 5.0, slow: 2.6, a: 5.5, brake: 7.5, turn: 1.15, hold: 2.2 };
const RE_LAZY = new Set(['t72', 't64', 't80', 't55', 't62']), reTurret = (v, x, z) => { if (v.hasTurret) aimTurret(v, x, z); };
function reCan(v) { const t = terrAt(v.u.r, v.u.c); return !!t && !v.air && !v.ship && !v.u.ty.foot && v.u.ty.body !== 'gun' && !v.path && !v.halt && upYet(v) && v.group.visible && t.kind !== 'river' && !onStilts(t) && !(SEA && waterAt(v.x, v.z) > height(v.x, v.z)); }
/* a place to go to from (x, z) with the hull at yaw: away from the gun, without much turning, behind something if there is anything */
function rePlace(v, m, x, z, tx, tz) {
  if (inHole(v)) return null;      // dug in: nobody leaves his hole, only the turrets turn
  const away = Math.atan2(z - tz, x - tx), others = []; for (const w of vis.values()) if (!w.air && !w.ship && w.group.visible) for (const q of w.mem) if (q !== m) { others.push([w.x + q.ox, w.z + q.oz]); if (q.re && q.re.to) others.push(q.re.to); } for (const f of fallen) others.push([f.p[0], f.p[2]]);
  const ok = (px, pz, yaw) => Math.abs(px) < BOARD.hx - 1 && Math.abs(pz) < BOARD.hz - 1 && !wet(px, pz) && !onDeck(px, pz) && riverDist(px, pz) > 2.6 && hullFree(px, pz, yaw, 0.12) && slopeAt(px, pz) < 0.5; const lazy = RE_LAZY.has(v.u.ty.body);
  let b = null, bs = -1e9;
  for (let k = -9; k <= 9; k++) for (const r of [3, 4.5, 6]) {
    const a = m.yaw + (Math.abs(k) > 4 ? Math.PI : 0) + (Math.abs(k) > 4 ? (Math.abs(k) - 7) * Math.sign(k) : k) * 0.17, c = Math.cos(a), s = Math.sin(a), px = x + c * r, pz = z + s * r; let sc = Math.cos(a - away) * (lazy ? 0.7 : 2.2) - (lazy && Math.abs(k) > 4 ? 1.8 : 0) + r * 0.3 + Math.random() * 0.9 - Math.abs(Math.sin(a - m.yaw)) * (lazy ? 0.2 : 1.1); if (sc < bs) continue;
    const hull = Math.cos(a - m.yaw) < 0 ? a + Math.PI : a, n0 = treeN[wIdx(x, z)]; let free = true; for (const q of [0.35, 0.7, 1]) { const ix = x + c * r * q, iz = z + s * r * q; if (!ok(ix, iz, hull) || treeN[wIdx(ix, iz)] > Math.max(0, n0 - 1)) { free = false; break; } for (const o of others) if (Math.hypot(o[0] - ix, o[1] - iz) < 2.3) { free = false; break; } if (!free) break; } if (!free) continue;
    sc += Math.min(1, coverAt(px, pz, Math.cos(away + Math.PI), Math.sin(away + Math.PI))) * 1.2; if (sc > bs) { bs = sc; b = [px, pz]; }
  }
  return b;
}
/* something struck at (x, z), fired from (tx, tz). pend: vehicles that still have a round coming stay where they are until it lands */
function alarm(v, x, z, tx, tz, pend) {
  if (!v.mem.length || !v.u.alive) return; if (upYet(v) && !v.air) reTurret(v, tx, tz); if (!reCan(v)) return;
  if (!v.react) v.react = { t: 0 }; v.react.t = 0; v.react.home = false;
  for (const m of v.mem) { if (m.re && !m.re.home) continue; const d = Math.hypot(v.x + m.ox - x, v.z + m.oz - z); m.re = { wait: 0.10 + d * 0.06 + Math.random() * 0.35, tx, tz, s: m.re ? m.re.s : 0, pend, to: null }; }
}
/* the film of the target shows the vehicle that is struck and the nearest one that will live, with the place it is going to drive to */
function rePair(look, v, star, doomed, a) {
  if (!star.g || !reCan(v)) return look; const S = [v.x + star.ox, v.z + star.oz], at = (m) => [v.x + m.ox, v.z + m.oz], gap = (m) => Math.hypot(at(m)[0] - S[0], at(m)[1] - S[1]), live = v.mem.filter((m) => m !== star && !doomed.has(m)).sort((p, q) => gap(p) - gap(q)), m = live[0]; if (!m || gap(m) > 9) return look;
  m.plan = rePlace(v, m, ...at(m), a.x, a.z); const M = at(m), T = m.plan || M, x = S[0] * 0.55 + M[0] * 0.225 + T[0] * 0.225, z = S[1] * 0.55 + M[1] * 0.225 + T[1] * 0.225; look.x = x; look.z = z; look.far = Math.max(gap(m), Math.hypot(T[0] - S[0], T[1] - S[1])); look.mem = [S, S, M, T].map(([px, pz]) => ({ ox: px - x, oz: pz - z })); return look;
}
/* one step of a driver toward (x, z), forward or in reverse, whichever needs less turning. -> how far it still is */
function reDrive(v, m, x, z, top, h) {
  const r = m.re, wx = v.x + m.ox, wz = v.z + m.oz, dx = x - wx, dz = z - wz, d = Math.hypot(dx, dz), want = Math.atan2(dz, dx), off = Math.atan2(Math.sin(want - m.yaw), Math.cos(want - m.yaw)); if (r.back === undefined) r.back = Math.abs(off) > 1.75;
  const e = r.back ? Math.atan2(Math.sin(off + Math.PI), Math.cos(off + Math.PI)) : off; if (d > 0.35) m.yaw += Math.sign(e) * Math.min(Math.abs(e), RE.turn * h);
  const goal = d < 0.12 || Math.abs(e) > 1.9 ? 0 : Math.min(top, Math.sqrt(2 * RE.brake * 0.7 * d)) * Math.max(0, Math.cos(e)) * (r.back ? -1 : 1), dv = goal - r.s; r.s += Math.sign(dv) * Math.min(Math.abs(dv), (Math.abs(goal) > Math.abs(r.s) ? RE.a : RE.brake) * h);
  m.ox += Math.cos(m.yaw) * r.s * h; m.oz += Math.sin(m.yaw) * r.s * h; return d;
}
/* the engine is floored: a cloud of dark exhaust from the tail */
function reSmoke(v, m) { const x = v.x + m.ox, z = v.z + m.oz, c = Math.cos(m.yaw), s = Math.sin(m.yaw), y = standY(x, z) + 0.55; for (let i = 0; i < 2; i++) setTimeout(() => puff(v.x + m.ox - c * 1.2, y, v.z + m.oz - s * 1.2, { color: 0x24221f, size: 0.6, life: 1.1, grow: 2.0, rise: 1.0, op: 0.5 }), i * 160 / spd()); }
function reEnd(v) { for (const m of v.mem) m.re = m.plan = null; v.react = null; }
function reactTick(v, dt) {
  const W = v.react; if (!W) return; if (v.path || v.halt || !v.u.alive && !v.held || !v.mem.length || !v.group.visible) { reEnd(v); if (!v.path) placeVis(v); return; }
  const k = Math.min(2, Math.max(1, spd())), h = Math.min(0.05, dt) * k; W.t += dt * k; const home = !FXS.cine && W.t > RE.hold; let busy = false;
  v.mem.forEach((m, i) => {
    let r = m.re; if (!r) { if (!home) return; r = m.re = { s: 0, home: true }; }
    if (home && !r.home) { r.home = true; r.back = undefined; r.wait = i * 0.3 + Math.random() * 0.4; }
    if (!r.home) {
      if (r.pend && r.pend(m)) return; if ((r.wait -= h) > 0) return;
      if (!r.to) { r.to = m.plan || rePlace(v, m, v.x + m.ox, v.z + m.oz, r.tx, r.tz); m.plan = null; r.back = undefined; if (!r.to) { r.to = [v.x + m.ox, v.z + m.oz]; r.stay = true; } else reSmoke(v, m); }
      if (!r.stay) reDrive(v, m, r.to[0], r.to[1], r.back ? (RE_LAZY.has(v.u.ty.body) ? RE.slow : RE.back) : RE.v, h); return;
    }
    if (r.done) return; if ((r.wait -= h) > 0) { r.s *= 1 - Math.min(1, h * 6); busy = true; return; }
    const [ox, oz] = slotAt(v, i, v.mem.length), d = Math.hypot(ox - m.ox, oz - m.oz); r.old = (r.old || 0) + h;
    if (d > 0.5 && r.old < 7) { reDrive(v, m, v.x + ox, v.z + oz, 2.6, h); busy = true; return; }
    const q = Math.min(1, 0.7 * h / Math.max(d, 1e-3)); m.ox += (ox - m.ox) * q; m.oz += (oz - m.oz) * q; if (d < 0.02) r.done = true; else busy = true;      // the last step sideways is a slow creep
  });
  if (home && !busy) { reEnd(v); v.easing = true; } placeVis(v);
}
