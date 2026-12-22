/* ============================================================
   BATTLE FILM: remembers every firefight and air strike of the battle, picks the best moments and plays them again as a
   short film with its own cameras. The moments are real: the same platoons on the same ground, each round doing what it did.
   Hooks into the page: tools/visual/film_edits.py. A recording is plain data, so it can be saved as JSON (FILM.data / FILM.load).
   ============================================================ */
const FILM = (() => {
  const r1 = (n) => Math.round(n * 100) / 100, rad = THREE.MathUtils.degToRad, clamp = THREE.MathUtils.clamp;
  let rec = null, on = false;
  const blank = (m) => ({ v: 1, m, events: [], losses: [], notes: [], moves: {}, end: null });

  /* ---------------- 1. the recording ---------------- */
  const pose = (v, mem = v.mem, dug = v.u.dug) => ({ id: v.u.id, type: v.u.type, side: v.u.side, call: v.u.call || v.u.ty.short, x: r1(v.x), z: r1(v.z), yaw: r1(v.yaw), dug: !!dug, mem: mem.map((m) => [r1(m.ox), r1(m.oz)]) });
  function around(a, b) {                    // the platoons standing near the fight, so the place is not empty
    const mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2, out = [];
    for (const v of vis.values()) if (v !== a && v !== b && v.u.alive && !v.u.offboard && !v.path && v.mem.length) { const d = Math.min(Math.hypot(v.x - a.x, v.z - a.z), Math.hypot(v.x - b.x, v.z - b.z), Math.hypot(v.x - mx, v.z - mz)); if (d < 32) out.push([d, v]); }
    return out.sort((p, q) => p[0] - q[0]).slice(0, 6).map((p) => pose(p[1]));
  }
  const moveOf = (u) => { const m = rec.moves[u.id]; return m && G.turn - m.turn <= 1 ? m.pts : null; };
  function shot(att, tgt, react, res, a, b, aims) {        // called by volley() before anything is drawn
    if (on || !rec) return;
    const v = { react: react || null, kind: res.gm ? 'missile' : fxKind(att.ty, tgt.ty), aa: !!res.aa, area: !!att.ty.area, ambush: !!res.ambush, dmg: res.dmg, killed: res.killed, side: res.side, shots: res.shots.map((s, i) => [s.hit ? 1 : 0, s.kill ? 1 : 0, aims ? b.mem.indexOf(aims[i]) : -1]), splash: (res.splash || []).filter((s) => s.dmg).length };
    const last = rec.events[rec.events.length - 1];
    if (react === 'return' && last && last.a.id === tgt.id && last.b.id === att.id) { last.back = v; last.back.guns = b === a ? 0 : a.mem.map((m) => [r1(m.ox), r1(m.oz)]); return; }
    rec.events.push({ kind: 'fight', turn: G.turn, time: clock(), seq: rec.losses.length, a: pose(a, a.mem, a.berm.visible), b: pose(b), near: around(a, b), path: moveOf(tgt), ...v, hq: !!tgt.ty.hq });
  }
  function strike(side, tgt, res, b) {
    if (on || !rec) return;
    rec.events.push({ kind: 'strike', turn: G.turn, time: clock(), seq: rec.losses.length, side0: side, plane: R.STRIKES[res.strike].body, b: pose(b), near: around(b, b), path: moveOf(tgt), aborted: res.aborted, flak: res.flakBy ? pose(V(res.flakBy)) : null, dmg: res.dmg, killed: res.killed, shots: res.shots.map((s) => [s.hit ? 1 : 0, s.kill ? 1 : 0]), hq: !!tgt.ty.hq });
  }
  function move(v, pts) { if (!on && rec) rec.moves[v.u.id] = { turn: G.turn, pts: pts.map((p) => [r1(p.x), r1(p.z)]) }; }
  function loss(v, m) {
    if (on) { junk.push(m.g); return; }
    if (rec && !v.u.ty.foot) rec.losses.push({ type: v.u.type, side: v.u.side, x: r1(v.x + m.ox), z: r1(v.z + m.oz), yaw: r1(m.yaw || v.yaw), turn: G.turn });
  }
  function end(score) {
    if (on || !rec || !G) return; const best = G.units.filter((u) => u.side === 'US' && u.kc).sort((p, q) => q.kc - p.kc)[0], n = (s) => rec.losses.filter((l) => l.side === s).length;
    rec.end = { grade: score.gradeName, su: n('SU'), us: n('US'), best: best ? { call: best.call, label: best.ty.label, kc: best.kc, alive: best.alive } : null };
  }

  /* ---------------- 2. the choice of moments ---------------- */
  function worth(e, i) {
    const w = (d, side, killed) => d * (side === 'US' ? 1.2 : 1) + (killed ? 1.6 : 0);
    let s = w(e.dmg, e.b.side, e.killed) + (e.hq && e.killed ? 3 : 0) + (i === 0 ? 0.8 : 0);
    if (e.kind === 'strike') return s + (e.aborted ? 1.2 : 2.6);
    if (e.back) s += w(e.back.dmg, e.a.side, e.back.killed);
    return s + (e.ambush && e.dmg ? 1.4 : 0) + (e.react === 'over' && e.dmg ? 1 : 0) + (e.side !== 'front' && e.dmg ? 0.4 : 0) - (e.kind === 'fight' && R.TYPES[e.a.type].indirect ? 1.2 : 0);
  }
  function pick(n = 5) {
    const all = rec.events.map((e, i) => ({ e, i, s: worth(e, i) })).filter((q) => q.s > 0.9), out = [];
    while (out.length < n && all.length) {      // best first, and each pick makes more of the same worth less
      all.sort((p, q) => q.s - p.s); const p = all.shift(); if (p.s <= 0.3 && out.length > 2) break; out.push(p);
      for (const q of all) { if (q.e.kind === p.e.kind && q.e.kind === 'strike') q.s -= 2.5; if (q.e.a && p.e.a) { if (q.e.a.id === p.e.a.id) q.s -= 1.8; if (q.e.a.type === p.e.a.type) q.s -= 0.8; } if (q.e.b.side === p.e.b.side) q.s -= 0.7; if (q.e.b.id === p.e.b.id) q.s -= 1; if (q.e.turn === p.e.turn) q.s -= 0.4; }
    }
    return out.sort((p, q) => p.i - q.i).map((p) => p.e);
  }

  /* ---------------- 3. the camera: a shot has a start and an end, and is held as if by hand ---------------- */
  let cut = null, cutT = 0; const eye = new THREE.Vector3(), look = new THREE.Vector3(), LENS = 35;
  const ease = (t) => t * t * (3 - 2 * t), at = (p, y = 0.9) => new THREE.Vector3(p.x, Math.max(standY(p.x, p.z), waterAt(p.x, p.z)) + y, p.z);
  function setCut(c) { cut = c; cutT = 0; FXS.focus = null; FXS.cut = 0; aimCam(0); groundY = standY(cam.tx, cam.tz); camera.position.copy(eye); camera.lookAt(look); camera.updateProjectionMatrix(); lodLast.t = -1e9; lodLast.x = 1e9; selectTrees(performance.now()); for (const t of lodActive) t.f = lodWant.has(t) ? 1 : 0; }
  function aimCam(dt) {
    cutT += dt; const k = cut.linear ? Math.min(1, cutT / cut.dur) : ease(Math.min(1, cutT / cut.dur)), t = performance.now() / 1000;
    if (cut.live) cut.live(eye, look, cutT, dt); else { eye.lerpVectors(cut.e0, cut.e1 || cut.e0, k); look.lerpVectors(cut.l0, cut.l1 || cut.l0, k); }
    eye.y = Math.max(eye.y, height(eye.x, eye.z) + 0.45, waterAt(eye.x, eye.z) + 0.4);
    const d = eye.distanceTo(look), h = d * 0.0022 * (cut.hand ?? 1); look.x += (Math.sin(t * 1.3) + Math.sin(t * 2.9 + 1) * 0.5) * h; look.y += (Math.sin(t * 1.7 + 2) + Math.sin(t * 3.7) * 0.4) * h;
    camera.fov = mix(cut.f0 || LENS, cut.f1 || cut.f0 || LENS, k);
    cam.tx = clamp(look.x, -BOARD.hx, BOARD.hx); cam.tz = clamp(look.z, -BOARD.hz, BOARD.hz); cam.dist = clamp(d / cur.distMul * camera.fov / LENS, 9, 200); cam.yaw = Math.atan2(eye.z - look.z, eye.x - look.x); cam.lift = 0; cam.pitchOff = 0; camAnim = null; camGoal = null;
  }
  function frame(dt) {                       // every frame, right after the game has placed its own camera
    if (!on || !cut) return; aimCam(dt); camera.position.copy(eye); camera.lookAt(look); camera.updateProjectionMatrix();
    const P = post.uniforms; P.uGrain.value = 0.028; P.uVig.value = Math.max(P.uVig.value, 0.42); P.uContrast.value *= 1.05; P.uSat.value *= 0.9; P.uExposure.value *= (1 + 0.12 * FXS.flash) / (1 + 0.55 * FXS.flash); P.uDof.value = Math.min(P.uDof.value, 0.4); P.uBloom.value *= 0.7;
    for (let i = timers.length - 1; i >= 0; i--) if ((timers[i].t -= dt) <= 0) timers.splice(i, 1)[0].f();
    tickFades(dt);
  }
  let bodies = [];                           // vehicles and wrecks on the stage: they block the view and nobody stands inside them
  const census = () => { bodies = []; for (const v of actors) if (!v.air && !v.u.ty.foot) for (const p of wpos(v)) bodies.push({ ...p, y: standY(p.x, p.z) }); for (const g of junk) if (g.parent === scene) bodies.push({ x: g.position.x, z: g.position.z, y: g.position.y }); };
  /* how well does a camera standing at e see the point p? 1 = clear, falling with every hill, house or tree in the way */
  function sight(e, p) {
    const dx = p.x - e.x, dy = p.y - e.y, dz = p.z - e.z, L = Math.hypot(dx, dz), seen = new Set(); let bad = 0;
    for (let d = 0.6; d < L - 1.2; d += 0.6) {
      const k = d / L, x = e.x + dx * k, z = e.z + dz * k, y = e.y + dy * k; if (height(x, z) + 0.12 > y) return 0;
      if (nearLot(x, z, 0.15) && y < height(x, z) + 2.4) bad += 1.2;
      for (const r of lodBuckets.get(Math.floor(x / LOD_CELL) + ',' + Math.floor(z / LOD_CELL)) || []) if (!seen.has(r) && Math.hypot(r.x - x, r.z - z) < (d < 4 ? 1.1 : 0.7) && height(r.x, r.z) + 2 > y) { seen.add(r); bad += d < 5 ? 1.4 : 0.6; }
      if (bad > 3) return 0;
      for (const b of bodies) if (Math.hypot(b.x - x, b.z - z) < 1.25 && y < b.y + 1.5 && Math.hypot(b.x - p.x, b.z - p.z) > 1.4) { bad += 1.5; break; }
    }
    return 1 / (1 + bad);
  }
  /* try many places to stand and keep the one that sees most of its subjects, well inside the tall phone picture */
  function stand({ c, subj, yaw, spread = [0], dist, up, fov, lookUp = 0.7, clear = 5, near = [] }) {
    let best = null; census(); const hf = Math.atan(Math.tan(rad(fov) / 2) * camera.aspect) * 0.86;
    for (const s of spread) for (const d of dist) for (const u of up) {
      const y = yaw + s, e = new THREE.Vector3(c.x + Math.cos(y) * d, 0, c.z + Math.sin(y) * d); e.y = Math.max(height(e.x, e.z), waterAt(e.x, e.z)) + u;
      if (Math.abs(e.x) > BOARD.hx + 20 || Math.abs(e.z) > BOARD.hz + 20 || nearLot(e.x, e.z, 0.6)) continue;
      const l = at(c, lookUp), fwd = Math.atan2(l.z - e.z, l.x - e.x); let v = -Math.abs(s) * 0.5 - (e.y - l.y > d * 0.45 ? 0.8 : 0); if (riverDist(e.x, e.z) < 1) v -= 0.4;
      for (const [p, w] of subj) { const a = Math.atan2(p.z - e.z, p.x - e.x) - fwd, off = Math.abs(Math.atan2(Math.sin(a), Math.cos(a))); v += w * sight(e, at(p, p.y0 ?? 0.8)) * (off < hf ? 1 : off < hf * 1.4 ? 0.35 : 0); }
      for (const p of bodies) if (Math.hypot(p.x - e.x, p.z - e.z) < clear) v -= 1.5; for (const p of near) if (Math.hypot(p.x - e.x, p.z - e.z) < clear) v -= 2;
      if (!best || v > best.v) best = { v, e, l, y, d };
    }
    return best || { v: -9, e: at({ x: c.x + Math.cos(yaw) * 14, z: c.z + Math.sin(yaw) * 14 }, 5), l: at(c, lookUp), y: yaw, d: 14 };
  }

  /* ---------------- 4. the stage: puts the platoons of one moment back where they stood ---------------- */
  const timers = []; let actors = [], junk = [], fid = 90000, skip = false;
  const wt = (s) => new Promise((f, no) => { if (skip) no('skip'); else timers.push({ t: s, f }); });
  function actor(p) {
    const h = HX.pointToHex(p.x, p.z), ty = R.TYPES[p.type], u = { id: fid++, type: p.type, ty, side: p.side, call: p.call, r: h.r, c: h.c, hp: p.mem.length, face: p.yaw, dug: p.dug, mor: 10, ammo: 9, loads: 0, alive: true, firedTurn: 0 };
    const v = makeVis(u); Object.assign(v, { x: p.x, z: p.z, yaw: p.yaw, fYaw: p.yaw, halt: true }); v.mem.forEach((m, i) => { m.ox = p.mem[i][0]; m.oz = p.mem[i][1]; }); if (v.air) v.fly = standY(v.x, v.z) + 5;
    v.sp.visible = false; v.group.visible = true; placeVis(v); actors.push(v); return v;
  }
  function offStage(v) { scene.remove(v.group); scene.remove(v.berm); vis.delete(v.u.id); actors.splice(actors.indexOf(v), 1); }
  function wreck(l, fire) {
    const ty = R.TYPES[l.type], m = buildModel(ty.body, l.side, 0), g = new THREE.Group(); g.rotation.order = 'YXZ'; g.scale.setScalar(1.3 * (ty.n === 1 ? 0.8 : ty.air ? 0.8 : MEM_S));
    for (const o of [m.hull, m.turret, m.rotor, m.tail]) if (o) { o.material = UMW; g.add(o); } if (m.turret) { m.turret.rotation.set(0, 0.5, 0.12); m.turret.position.y -= 0.05; } if (m.rotor) m.rotor.userData.disc.visible = false;
    g.position.set(l.x, Math.max(standY(l.x, l.z), waterAt(l.x, l.z) - 0.5), l.z); g.rotation.set(0.05, -l.yaw, 0.05); scene.add(g); junk.push(g);
    if (fire) emitters.push({ kind: 'wreck', film: true, fire: NFX.burn({ x: l.x, y: g.position.y + 0.6, z: l.z }), until: U.uTime.value + 60 });
  }
  const snuff = () => { for (let i = emitters.length - 1; i >= 0; i--) if (emitters[i].kind === 'wreck') { emitters[i].fire.stop(); emitters.splice(i, 1); } };
  function strikeSet() {                     // clear the stage
    for (const v of actors) { scene.remove(v.group); scene.remove(v.berm); vis.delete(v.u.id); } for (const g of junk) scene.remove(g); actors = []; junk = []; wrecks.length = 0; crashes.length = 0; FXS.tosses.length = 0;
    snuff(); for (let i = 0; i < 90; i++) NFX.update(0.1); if (jet) { scene.remove(jet.g); jet = null; } FXS.slowUntil = 0; FXS.dofGoal = 0; timers.length = 0;
  }
  function setScene(e) {
    const c = e.a ? { x: (e.a.x + e.b.x) / 2, z: (e.a.z + e.b.z) / 2 } : e.b;
    const old = rec.losses.slice(0, e.seq).map((l, i) => ({ l, i, d: Math.min(Math.hypot(l.x - e.b.x, l.z - e.b.z), Math.hypot(l.x - c.x, l.z - c.z)) })).filter((q) => q.d < 45).sort((p, q) => q.i - p.i).slice(0, 14);
    old.forEach((q, i) => wreck(q.l, i < 2 && e.turn - q.l.turn <= 1)); for (const p of e.near) actor(p); for (let i = 0; i < 40; i++) NFX.update(0.1);      // old fires have been burning for a while
  }
  const wpos = (v) => v.mem.map((m) => ({ x: v.x + m.ox, z: v.z + m.oz, y0: v.air ? v.fly - standY(v.x, v.z) : 0.8 }));
  const ends = (v, p) => { const L = v.air ? 3 : 1.25, c = Math.cos(v.yaw) * L, s = Math.sin(v.yaw) * L; return [{ x: p.x + c, z: p.z + s, y0: p.y0 }, { x: p.x - c, z: p.z - s, y0: p.y0 }]; };      // nose and tail, so a camera keeps the whole machine in the picture
  const mid = (ps) => ({ x: ps.reduce((s, p) => s + p.x, 0) / ps.length, z: ps.reduce((s, p) => s + p.z, 0) / ps.length });

  /* ---------------- 5. the scenes ---------------- */
  const NAME = { M60: 'M60A3', INF: 'M113', M3: 'Bradley', ITV: 'M901', DRAG: 'Dragon team', M106: 'mortar carrier', M163: 'Vulcan', AH1: 'Cobra', M35: 'supply truck', M577: 'command post', BMP: 'BMP-1', BMP2: 'BMP-2', BTR: 'BTR-60', ATGM: 'missile carrier', S2S1: '2S1 howitzer', BM21: 'rocket truck', ZSU: 'Shilka', MI24: 'Hind', URAL: 'supply truck', BMPK: 'command BMP' }, many = (t, n) => { const w = NAME[t] || R.TYPES[t].short; return n === 1 ? w : /[^aeiou]y$/.test(w) ? w.slice(0, -1) + 'ies' : w + 's'; };
  const resultLine = (t, dmg, killed) => { const n = t.mem.length, down = R.TYPES[t.type].air ? 'shot down' : R.TYPES[t.type].foot ? 'lost' : 'knocked out'; if (!dmg) return 'No losses'; return n === 1 ? `The ${R.TYPES[t.type].n > 1 ? 'last ' : ''}${many(t.type, 1)} is ${down}` : killed ? `${n === 2 ? 'Both' : 'All ' + n} ${many(t.type, n)} ${down}` : `${dmg} of ${n} ${many(t.type, n)} ${down}`; };
  const used = new Set(), say = (...a) => { const t = a.find((x) => !used.has(x)) || a[a.length - 1]; used.add(t); return t; };       // no headline twice in one film
  function headline(e) {
    const us = (e.a ? e.a.side : e.side0) === 'US', a = e.a && R.TYPES[e.a.type], b = R.TYPES[e.b.type];
    if (e.kind === 'strike') return us ? say('An A-10 comes in low') : say('A Soviet jet finds its target');
    if (e.hq && e.killed) return us ? say('Their command post is found') : say('The command post is hit');
    if (a.area) return say('Rockets on the way', 'Another rocket barrage'); if (a.indirect) return us ? say('The guns answer', 'Fire mission') : say('Shells coming in', 'The barrage');
    if (b.air) return say('Eyes on the sky', 'Low and too close'); if (a.air) return us ? say('Cobras over the trees', 'The Cobras again') : say('Hinds over the trees', 'The Hinds again');
    if (!us && e.killed) return say('The last stand', 'Nobody left to answer', 'Lost ground');
    if (e.back && e.back.dmg > e.dmg) return us ? say('It goes wrong') : say('They run into our guns', 'The attack breaks');
    if (e.react === 'over') return us ? say('They drive into view', 'Waiting for them', 'Straight into our sights', 'Another column') : say('Caught in the open', 'Seen too late');
    if (e.ambush) return us ? say('Nobody saw them waiting', 'Out of the tree line', 'One more ambush') : say('An ambush', 'They were waiting');
    if (e.side !== 'front' && e.dmg) return say('A shot into the flank', 'From the side');
    return us ? say('Opening fire', 'Holding the line', 'Still shooting') : say('The attack comes in', 'They keep coming');
  }
  async function fire(a, b, v, aims, cineLast, onFirst, onCut) {       // one volley, from the recording
    const order = v.shots.map((s, i) => [...s, i]); const lk = order.map((s) => s[1]).lastIndexOf(1); if (lk >= 0) order.push(order.splice(lk, 1)[0]);       // keep the last kill for the end
    const guns = a.mem.slice(), tg = b.mem.slice(), kind = v.kind, high = kind === 'mortar' || kind === 'howitzer', gap = kind === 'missile' ? 0.55 : kind === 'autocannon' ? 0.24 : 0.36, P = [];
    let cutAt = Math.min(1, order.length - 1);
    for (let i = 0; i < order.length; i++) {
      const [hit, kill, mi] = order[i], g = guns[i % guns.length], m = tg[mi >= 0 && mi < tg.length ? mi : i % tg.length], tx = b.x + m.ox, tz = b.z + m.oz, gx = a.x + g.ox, gz = a.z + g.oz, face = Math.atan2(tz - gz, tx - gx);
      const pa = new THREE.Vector3(gx + Math.cos(face) * 2, memY(a, g) + (a.air ? 0.35 : 0.85), gz + Math.sin(face) * 2), pb = new THREE.Vector3(tx, b.air ? b.fly + 0.5 : Math.max(standY(tx, tz), waterAt(tx, tz)) + 0.7, tz);
      if (!hit) { const q = Math.random() * 6.28, d = 2 + Math.random() * 2.4; pb.x += Math.cos(q) * d; pb.z += Math.sin(q) * d; pb.y = b.air ? pb.y + 1.5 : standY(pb.x, pb.z) + 0.2; }
      NFX.setScale(0.6); NFX.muzzle(high ? { x: gx, y: pa.y + 0.6, z: gz } : pa, high ? { x: Math.cos(face) * 0.3, y: 1, z: Math.sin(face) * 0.3 } : { x: Math.cos(face), y: 0, z: Math.sin(face) }, kind); if (!high && kind !== 'missile') g.kick = 1;
      SND.gun(R.TYPES[a.u.type].cls === 'aa' ? 'aa' : kind, gx, gz, R.TYPES[a.u.type].cls === 'tank' ? 1 : 0.8);
      if (kind === 'autocannon') for (let q = 1; q < 6; q++) (async () => { await wt(q * 0.06); const e = pb.clone(); e.x += (Math.random() - 0.5) * 2; e.y += (Math.random() - 0.3) * 1.4; e.z += (Math.random() - 0.5) * 2; NFX.tracer(pa, e, 'autocannon', a.u.side, 0.45); })().catch(() => {});
      if (i === 0 && onFirst) onFirst();
      const fl = NFX.tracer(pa, pb, kind, a.u.side, kind === 'missile' ? 1.25 : high ? 1.1 : 0.55);
      P.push((async () => {
        await fl; if (skip) return; NFX.setScale(kill ? 0.5 : 0.55); const o = Math.hypot(camera.position.x - pb.x, camera.position.z - pb.z) || 1, pk = pb.clone(); if (kill) { pk.x += (camera.position.x - pb.x) / o * 1.2; pk.z += (camera.position.z - pb.z) / o * 1.2; }
        if (!b.air || hit) NFX.impact(pk, kill ? 'kill' : hit ? 'hit' : 'miss'); if (!b.air) onImpact(pb, { killed: !!kill, hit: !!hit }, b, !!kill && i === order.length - 1 && cineLast); SND.boom(kill ? 'kill' : hit ? 'hit' : 'miss', pb.x, pb.z);
        if (hit && !kill) b.shake = 0.35; if (kill && b.mem.includes(m)) loseVehicle(b, m);
      })());
      if (i === cutAt && onCut) { await wt(0.17); onCut(); await wt(Math.max(0.02, gap - 0.17)); } else await wt(gap * (0.85 + Math.random() * 0.3));
    }
    await Promise.all(P); NFX.setScale(1); if (v.killed) while (b.mem.length) loseVehicle(b, b.mem[0]); if (v.killed) { b.u.alive = false; b.berm.visible = false; if (b.squad) b.squad.visible = false; }
  }
  /* cameras used by the scenes */
  function camGunner(a, b, dur) {            // low beside the lead vehicle, looking back at it as the gun swings round
    const foot = R.TYPES[a.u.type].foot;
    const ps = wpos(a), f = Math.atan2(b.z - a.z, b.x - a.x), lead = ps.slice().sort((p, q) => (q.x * Math.cos(f) + q.z * Math.sin(f)) - (p.x * Math.cos(f) + p.z * Math.sin(f)))[0], c = { x: lead.x + Math.cos(f) * 0.3, z: lead.z + Math.sin(f) * 0.3 }, [nose, tail] = ends(a, lead);
    const s = stand({ c, subj: [...ps.map((p) => [p, p === lead ? 1.6 : 0.4]), [{ ...nose, y0: a.air ? nose.y0 : 0.25 }, 1.6], [{ ...tail, y0: a.air ? tail.y0 : 0.25 }, 1.4]], yaw: f, spread: [0.45, -0.45, 0.7, -0.7, 0.95, -0.95, 1.25, -1.25, 1.6, -1.6, 2.2, -2.2], dist: a.air ? [20, 25, 30] : foot ? [5, 6.5, 8] : [9.5, 11, 13, 15.5], up: a.air ? [1.5, 3, 5, 7] : foot ? [0.55, 0.9, 1.5] : [0.8, 1.3, 2.1, 3.2], fov: 32, lookUp: a.air ? a.fly - standY(a.x, a.z) + 0.2 : foot ? 0.45 : 0.85, clear: foot ? 3 : 5 });
    const n = Math.sign(Math.sin(s.y - f)) || 1, e1 = s.e.clone().lerp(s.l, 0.14); e1.y = Math.max(e1.y, s.e.y - 0.1); const sx = -Math.sin(s.y) * n * 0.7, sz = Math.cos(s.y) * n * 0.7; s.e.x += sx; s.e.z += sz;
    return { e0: s.e, e1, l0: s.l, l1: s.l.clone().add(new THREE.Vector3(Math.cos(f) * 0.7, 0.1, Math.sin(f) * 0.7)), f0: 32, f1: 30, dur, focus: { x: lead.x, z: lead.z } };
  }
  function camShoulder(a, b, dur) {          // behind the guns, long lens, the enemy small in the distance
    const ps = wpos(a), f = Math.atan2(b.z - a.z, b.x - a.x), t = wpos(b), c = ps[0], m = mid(t);
    let best = null; for (const o of [0.9, -0.9, 1.6, -1.6, 2.6, -2.6]) for (const back of [6, 8, 11]) for (const up of a.air ? [5, 7] : [1.7, 2.4, 3.4, 5]) { const e = new THREE.Vector3(c.x - Math.cos(f) * back - Math.sin(f) * o, 0, c.z - Math.sin(f) * back + Math.cos(f) * o); e.y = height(e.x, e.z) + up; if (nearLot(e.x, e.z, 0.6)) continue; const v = sight(e, at(m)) * 2 + sight(e, at(c)) - up * 0.1; if (!best || v > best.v) best = { v, e }; }
    if (!best || best.v < 2.6) return null; const l = at(m, 0.6).lerp(at(c, 1), 0.25);
    return { e0: best.e, e1: best.e.clone().add(new THREE.Vector3(Math.cos(f) * 0.9, 0.12, Math.sin(f) * 0.9)), l0: l, f0: 26, f1: 23, dur, focus: null };
  }
  function camHit(b, from, dur, star) {      // near the target, the rounds coming in across the picture, then a slow drift
    const ps = wpos(b), c0 = mid(ps), c = star ? { x: mix(c0.x, star.x, 0.6), z: mix(c0.z, star.z, 0.6) } : c0, f = Math.atan2(from.z - b.z, from.x - b.x);
    const s = stand({ c, subj: ps.flatMap((p) => star && Math.hypot(p.x - star.x, p.z - star.z) < 0.6 ? [[p, 1.4], ...ends(b, p).map((q) => [q, 1.1])] : [[p, 0.8]]), yaw: f, spread: [0.55, -0.55, 0.9, -0.9, 1.4, -1.4, 2.0, -2.0, 2.6, -2.6], dist: b.air ? [22, 27] : [18, 21, 25], up: b.air ? [2, 5] : [1.4, 2.4, 3.8, 6], fov: 36, lookUp: b.air ? b.fly - standY(b.x, b.z) : 1.5});
    const n = Math.sin(s.y - f) > 0 ? 1 : -1, e1 = new THREE.Vector3(s.l.x + Math.cos(s.y + n * 0.26) * s.d * 0.9, s.e.y + 0.9, s.l.z + Math.sin(s.y + n * 0.26) * s.d * 0.9);
    return { e0: s.e, e1, l0: s.l, l1: s.l.clone().add(new THREE.Vector3(0, 0.7, 0)), f0: 36, f1: 34, dur, linear: true, focus: c, yaw: s.y };
  }
  async function approach(b, path, dur) {    // the platoon drives the last stretch to where it was hit, toward a camera lying in the grass
    let pts = path.map(([x, z]) => ({ x, z })), L = 0, keep = [pts[pts.length - 1]]; for (let i = pts.length - 2; i >= 0 && L < 30; i--) { const q = keep[0], p = pts[i], d = Math.hypot(p.x - q.x, p.z - q.z); if (L + d > 30) { const k = (30 - L) / d; keep.unshift({ x: q.x + (p.x - q.x) * k, z: q.z + (p.z - q.z) * k }); L = 30; } else { keep.unshift(p); L += d; } }
    if (L < 12) return false; const e = keep[keep.length - 1], q = keep[0], f = Math.atan2(e.z - q.z, e.x - q.x), h = HX.pointToHex(e.x, e.z), m0 = pathAt({ pts: keep }, L * 0.42), m1 = pathAt({ pts: keep }, L * 0.62);
    const c = { x: m0[0], z: m0[1] }, s = stand({ c, subj: [[c, 2], [{ x: m1[0], z: m1[1] }, 2], [{ x: q.x, z: q.z }, 1.6]], yaw: f, spread: [0.35, -0.35, 0.6, -0.6, 0.9, -0.9, 1.25, -1.25], dist: [34, 40, 46], up: [1.6, 2.6, 4, 6, 9], fov: 17, lookUp: 0.6, clear: 9, near: [0.6, 0.75, 0.9, 1].map((k) => { const p = pathAt({ pts: keep }, L * k); return { x: p[0], z: p[1] }; }) });
    if (s.v < 3.2) return false; const inWay = (x, z) => keep.some((p, i) => { if (!i) return false; const o = keep[i - 1], l2 = (p.x - o.x) ** 2 + (p.z - o.z) ** 2 || 1, k = clamp(((x - o.x) * (p.x - o.x) + (z - o.z) * (p.z - o.z)) / l2, 0, 1); return Math.hypot(o.x + (p.x - o.x) * k - x, o.z + (p.z - o.z) * k - z) < 3.4; });
    for (const v of actors.slice()) if (v !== b && wpos(v).some((p) => inWay(p.x, p.z))) offStage(v); for (const g of junk.slice()) if (inWay(g.position.x, g.position.z)) { scene.remove(g); junk.splice(junk.indexOf(g), 1); }
    Object.assign(b, { x: q.x, z: q.z, yaw: f, halt: false }); b.u.r = h.r; b.u.c = h.c; b.u.dug = false; b.fYaw = f; b.mem.forEach((m, i) => { const p = pathAt({ pts: keep }, -i * MEM_GAP); m.ox = p[0] - q.x; m.oz = p[1] - q.z; m.yaw = f; });
    b.path = { pts: keep, i: 0, seg: 0, gone: 0, total: L, last: true, from: b.mem.map((m) => [m.ox, m.oz]), done() { b.halt = true; } }; b.pace = 0.3; placeVis(b);
    setCut({ dur, f0: 18, f1: 15.5, focus: c, live(E, K, t) { const p = wpos(b), g = p[Math.min(1, p.length - 1)]; E.copy(s.e); E.x += Math.cos(f) * t * 0.25; E.z += Math.sin(f) * t * 0.25; if (!this.k) this.k = at(g, 0.8); this.k.lerp(at(g, 0.7), 0.10); K.copy(this.k); } });
    SND.radio('contact'); await wt(dur); return true;
  }
  async function fight(e) {
    setScene(e); const a = actor(e.a), b = actor(e.b), ta = R.TYPES[e.a.type]; if (ta.foot) for (const v of actors.slice()) if (v !== a && v !== b && Math.hypot(v.x - a.x, v.z - a.z) < 8) offStage(v);
    const face = () => { aimTurret(a, b.x, b.z); }; card(e);
    if (e.path && !b.air && !R.TYPES[e.b.type].foot && await approach(b, e.path, 2.7)) { /* the platoon keeps rolling to its place while we cut to the guns */ }
    face(); setCut(camGunner(a, b, 3.2)); caption(e.a.call, `${ta.label}${e.a.dug ? ', dug in' : ''}`, e.a.side); await wt(1.45);
    if (b.path) { b.path.i = b.path.pts.length - 1; const p = b.path.pts[b.path.i]; b.x = p.x; b.z = p.z; b.path = null; b.halt = false; placeVis(b); b.halt = true; }
    let star = null; { const lk = e.shots.map((s) => s[1]).lastIndexOf(1), i = lk >= 0 ? e.shots[lk][2] : -1, m = b.mem[i >= 0 && i < b.mem.length ? i : 0]; star = { x: b.x + m.ox, z: b.z + m.oz }; }
    const over = !e.area && !ta.indirect && !a.air && Math.random() < 0.55 && camShoulder(a, b, 2.2); if (over) { setCut(over); await wt(0.75); }
    if (e.area) {
      const res = { dmg: e.dmg, killed: e.killed, splash: [] }; const go = rockets(a.u, b.u, res, b.mem.slice(), a.mem.slice(), false); await wt(1.6); setCut(camHit(b, a, 5, star)); caption(e.b.call, R.TYPES[e.b.type].label, e.b.side); await go;
    } else await fire(a, b, e, null, true, null, () => { setCut(camHit(b, a, 5.4, star)); caption(e.b.call, R.TYPES[e.b.type].label, e.b.side); });
    result(resultLine(e.b, e.dmg, e.killed), !e.dmg ? '' : e.b.side === 'SU' ? 'good' : 'bad'); if (e.dmg) SND.radio(e.b.side === 'US' ? (e.killed ? 'lostAll' : 'lost') : 'kill');
    await wt(e.dmg ? 2.5 : 1.2); FXS.dofGoal = 0;
    if (e.back && e.back.dmg && b.mem.length) {        // the answer, when it cost something
      aimTurret(b, a.x, a.z); setCut(camGunner(b, a, 2)); caption(e.b.call, 'shoots back', e.b.side); await wt(0.8);
      const m = a.mem[0]; await fire(b, a, e.back, null, true, null, () => { setCut(camHit(a, b, 5, { x: a.x + m.ox, z: a.z + m.oz })); caption(e.a.call, ta.label, e.a.side); });
      result(resultLine(e.a, e.back.dmg, e.back.killed), e.a.side === 'SU' ? 'good' : 'bad'); await wt(2.3); FXS.dofGoal = 0;
    }
  }
  async function airstrike(e) {
    setScene(e); const b = actor(e.b), y = e.side0, tyb = R.TYPES[e.b.type]; if (e.flak) actor(e.flak); card(e);
    const from = { x: b.x + (b.x > 0 ? -30 : 30), z: b.z + (y === 'US' ? 112 : -112) }, j = flyJet(e.plane, y, from, { x: b.x, z: b.z }, e.aborted); j.v = 36;
    const until = async (d) => { while (jet === j && j.d < d) await wt(0.01); }, ux = j.ux, uz = j.uz;
    // 1. beside the flight path, the jet growing out of the haze  2. riding behind it  3. on the ground when it lands
    const jy = (d) => j.gy + 9 + Math.pow(Math.max(0, j.L - 16 - d) / 10, 1.4) * 0.75, jp = (d) => new THREE.Vector3(from.x + ux * d, jy(d), from.z + uz * d); let spot = null; census();
    for (const back of [40, 46, 52, 60]) for (const o of [5, -5, 9, -9, 14, -14]) for (const up of [1.4, 3, 5.5, 9]) { const x = b.x - ux * back - uz * o, z = b.z - uz * back + ux * o; if (nearLot(x, z, 1) || Math.abs(x) > BOARD.hx || Math.abs(z) > BOARD.hz) continue; const p = new THREE.Vector3(x, Math.max(height(x, z), waterAt(x, z)) + up, z); let v = -up * 0.05 - Math.abs(back - 48) * 0.01; for (const d of [22, 34, 46, 56]) v += sight(p, jp(j.L - 56 - 56 + d)); if (!spot || v > spot.v) spot = { v, p }; }
    if (!spot) { const x = b.x - ux * 48 - uz * 6, z = b.z - uz * 48 + ux * 6; spot = { p: new THREE.Vector3(x, height(x, z) + 6, z) }; } SND.gun('jet', b.x - ux * 40, b.z - uz * 40);
    setCut({ dur: 9, f0: 30, f1: 40, hand: 2, live(E, K) { E.copy(spot.p); if (jet) K.copy(jet.g.position); } });
    caption(y === 'US' ? 'A-10 Thunderbolt II' : 'Su-25', y === 'US' ? 'one pass' : 'Soviet Air Force', y); await until(j.L - 56);
    setCut({ dur: 9, f0: 42, f1: 38, hand: 1.6, live(E, K) { if (!jet) return; const p = jet.g.position; E.set(p.x - ux * 19 + uz * 1.2, p.y + 4.6, p.z - uz * 19 - ux * 1.2); K.set(p.x + ux * 16, p.y - 3.4, p.z + uz * 16); } }); await wt(0.5);
    if (!e.aborted) {
      SND.gun('gau', b.x, b.z);
      for (let q = 0; q < 16; q++) (async () => { await wt(q * 0.05); if (jet !== j) return; const p = j.g.position.clone(); p.x += ux * 3; p.z += uz * 3; const w = (q / 15 - 0.5) * 12, x = b.x + ux * w + (Math.random() - 0.5) * 3, z = b.z + uz * w + (Math.random() - 0.5) * 3, en = new THREE.Vector3(x, standY(x, z) + 0.2, z); await NFX.tracer(p, en, 'autocannon', y, 0.5); if (skip) return; NFX.setScale(0.26); NFX.impact(en, 'miss'); NFX.setScale(1); })().catch(() => {});
      await wt(0.42); const lk = e.shots.map((s) => s[1]).lastIndexOf(1), c = camHit(b, { x: b.x - ux * 30, z: b.z - uz * 30 }, 6, null); setCut(c); caption(e.b.call, tyb.label, e.b.side); await wt(0.12);
      let left = b.mem.slice(); const all = left.slice(); for (let i = 0; i < e.shots.length; i++) { const [hit, kill] = e.shots[i], m = kill && left.length ? left.shift() : all[i % all.length], x = b.x + m.ox + (hit ? 0 : (Math.random() - 0.5) * 7), z = b.z + m.oz + (hit ? 0 : (Math.random() - 0.5) * 7), p = new THREE.Vector3(x, Math.max(standY(x, z), waterAt(x, z)) + 0.6, z);
        NFX.setScale(0.62); NFX.impact(p, kill ? 'kill' : hit ? 'hit' : 'miss'); NFX.setScale(1); onImpact(p, { killed: !!kill, hit: !!hit }, b, i === lk); SND.boom(kill ? 'kill' : hit ? 'hit' : 'miss', x, z); if (kill && b.mem.includes(m)) loseVehicle(b, m); await wt(0.13); }
      if (e.killed) { while (b.mem.length) loseVehicle(b, b.mem[0]); b.u.alive = false; b.berm.visible = false; }
      result(resultLine(e.b, e.dmg, e.killed), e.b.side === 'SU' ? 'good' : 'bad'); if (e.dmg) SND.radio(y === 'US' ? 'kill' : 'lost'); await wt(2.8);
    } else { await wt(1.6); result('Driven off by ground fire', y === 'US' ? 'bad' : 'good'); await wt(1.6); }
  }
  function widest(high) {                    // a view over the whole place the battle was fought for
    const L = rec.losses, P = L.length ? L : rec.events.map((e) => e.b), c = P.length ? mid(P) : { x: 0, z: 0 };
    let best = null; const pts = (L.length > 2 ? L : [c]).slice(0, 20); for (let k = 0; k < 14; k++) { const s = stand({ c, subj: pts.map((p) => [p, 1 / pts.length]), yaw: k * 0.449, spread: [0], dist: high ? [40, 50] : [44, 56], up: high ? [9, 14] : [11, 16], fov: 38, lookUp: 1 }); if (!best || s.v > best.v) best = s; } return { ...best, c };
  }
  async function title() {
    const M = G.mission, s = widest(false), e1 = s.e.clone(); e1.x -= Math.sin(s.y) * 9; e1.z += Math.cos(s.y) * 9; e1.y -= 2; const l0 = s.l.clone(); l0.y += 5;
    setCut({ e0: s.e, e1, l0, l1: s.l.clone().add(new THREE.Vector3(0, 3, 0)), f0: 38, f1: 34, dur: 5, linear: true, hand: 0.4 });
    big(`<small>Hof Gap, 1985</small><b>${M.title}</b>`); fade(0); await wt(4.3);
  }
  async function closing() {
    const E = rec.end || { su: rec.losses.filter((l) => l.side === 'SU').length, us: rec.losses.filter((l) => l.side === 'US').length }; const s = widest(true), near = rec.losses.map((l, i) => ({ l, i })); NFX.setScale(1.15); near.slice(-40).forEach((q, i, A) => wreck(q.l, i >= A.length - 8)); for (let i = 0; i < 60; i++) NFX.update(0.1);
    const e1 = s.e.clone().add(new THREE.Vector3(Math.cos(s.y) * 14, 9, Math.sin(s.y) * 14)); setCut({ e0: s.e, e1, l0: s.l, l1: s.l.clone().add(new THREE.Vector3(0, 6, 0)), f0: 34, f1: 38, dur: 7, linear: true, hand: 0.4 });
    big(`<b>${E.grade || 'The battle is over'}</b><i>${E.su} Soviet vehicles knocked out<br>${E.us} American vehicles lost</i>${E.best ? `<u>Best platoon</u><em>${E.best.call}</em><i>${E.best.label}, ${E.best.kc} knocked out</i>` : ''}`); fade(0); await wt(6); big(); fade(1); await wt(0.7);
  }

  /* ---------------- 6. words and black bars ---------------- */
  const css = document.createElement('style'); css.textContent = `
@font-face { font-family:'Film'; src:url(./assets/fonts/BarlowCondensed-Bold.woff2) format('woff2'); font-weight:700; }
body.filming > *:not(canvas):not(#film):not(script):not(style) { display:none !important; }
#film { position:fixed; inset:0; z-index:80; display:none; color:#f1ead8; font-family:'Film',-apple-system,sans-serif; font-weight:700; }
body.filming #film { display:block; }
#film .bar { position:absolute; left:0; right:0; background:#000; } #film .top { top:0; height:calc(env(safe-area-inset-top,0px) + 8.5%); } #film .bot { bottom:0; height:19%; }
#film .black { position:absolute; inset:0; background:#000; opacity:1; }
#film .when { position:absolute; left:20px; right:20px; bottom:calc(19% + 14px); text-shadow:0 1px 8px rgba(0,0,0,.75); opacity:0; } #film .when b { display:block; font-size:34px; line-height:1; } #film .when span { font-size:16px; color:#e9c27a; }
#film .cap { position:absolute; left:20px; right:20px; top:calc(81% + 14px); } #film .cap b { display:block; font-size:23px; line-height:1.05; } #film .cap span { font-size:17px; color:#b9b3a2; } #film .cap .SU { color:#ff9a86; } #film .cap .US { color:#a9d0ff; }
#film .res { margin-top:7px; font-size:21px; line-height:1.05; opacity:0; } #film .good { color:#ffd68a; } #film .bad { color:#ff8b78; }
#film .big { position:absolute; inset:0; padding:32% 24px 0; background:linear-gradient(rgba(8,10,12,.72) 20%, rgba(8,10,12,.45) 42%, transparent 62%); text-shadow:0 2px 16px rgba(0,0,0,.65); opacity:0; } #film .big b { display:block; font-size:46px; line-height:.98; text-wrap:balance; } #film .big small { display:block; font-size:19px; color:#e9c27a; margin-bottom:6px; } #film .big i { display:block; font-style:normal; font-size:21px; line-height:1.2; margin-top:10px; } #film .big u { display:block; text-decoration:none; color:#e9c27a; font-size:17px; margin-top:22px; } #film .big em { display:block; font-style:normal; font-size:28px; line-height:1.05; } #film .big em + i { margin-top:2px; }
#film button { position:absolute; right:12px; bottom:calc(env(safe-area-inset-bottom,0px) + 12px); min-height:44px; padding:0 16px; border:0; background:none; color:#8d8878; font:700 17px/1 'Film',sans-serif; }`;
  document.head.appendChild(css);
  const el = document.createElement('div'); el.id = 'film'; el.innerHTML = '<div class="black"></div><div class="bar top"></div><div class="bar bot"></div><div class="when"></div><div class="cap"></div><div class="big"></div><button>Skip</button>'; document.body.appendChild(el);
  const q = (s) => el.querySelector(s), FD = new Map(), to = (s, goal, secs, now) => { const f = FD.get(s) || { o: now ?? 0 }; Object.assign(f, { goal, rate: 1 / secs }); if (now !== undefined) f.o = now; FD.set(s, f); const n = q(s); if (n) n.style.opacity = f.o; }, fade = (o) => to('.black', o, 0.3);      // fades run on the film's own clock
  function tickFades(dt) { for (const [s, f] of FD) if (f.o !== f.goal) { f.o += clamp(f.goal - f.o, -dt * f.rate, dt * f.rate); const n = q(s); if (n) n.style.opacity = f.o; } }
  const big = (h) => { const b = q('.big'); if (h) { b.innerHTML = h; to('.big', 1, 0.8, 0); } else to('.big', 0, 0.3); };
  const caption = (who, what, side) => { q('.cap').innerHTML = who ? `<b class="${side}">${who}</b><span>${what}</span><div class="res"></div>` : ''; };
  const result = (t, cls) => { const r = q('.res'); if (r) { r.textContent = t; r.className = 'res ' + cls; to('.res', 1, 0.2, 0); } };
  const card = (e) => { const w = q('.when'); w.innerHTML = `<span>${e.time}</span><b>${headline(e)}</b>`; to('.when', 1, 0.3, 0); fade(0); (async () => { await wt(2.6); to('.when', 0, 0.3); })().catch(() => {}); };
  q('button').addEventListener('click', (e) => { e.stopPropagation(); stop(); });
  function stop() { skip = true; for (const t of timers.splice(0)) t.f(); }

  /* ---------------- 7. running it ---------------- */
  async function play(list, bare) {            // bare (for tests): only these moments; 'title' or 'closing' adds just that one
    if (on || !rec || !rec.events.length) return; const chosen = list || pick(); used.clear();
    const hidden = scene.children.filter((o) => o.visible && (o.material === UMW || [...vis.values()].some((v) => v.group === o || v.berm === o) || wrecks.some((w) => w.m.g === o))), keepVis = [...vis], keepWr = wrecks.slice(), keep = { ...cam, fov: camera.fov, phase: S.phase, busy: S.busy, cinema };
    on = true; skip = false; vis.clear(); wrecks.length = 0; for (const o of hidden) o.visible = false; for (const e of emitters) { if (e.kind === 'wreck') e.until = 0; else e.dead = true; }
    S.phase = 'film'; S.busy = true; cinema = true; fast = false; FXS.cine = true; document.body.classList.add('filming'); caption(); big(); to('.black', 1, 0.3, 1); to('.when', 0, 0.1, 0);
    const acts = [...(!bare || bare === 'title' ? [title] : []), ...chosen.map((e) => () => (e.kind === 'strike' ? airstrike(e) : fight(e))), ...(!bare || bare === 'closing' ? [closing] : [])];
    for (const act of acts) { if (skip) break; try { await act(); } catch (err) { if (err !== 'skip') console.error('film', err); } big(); fade(1); try { await wt(0.35); } catch (e) { /* skipped */ } caption(); to('.when', 0, 0.1, 0); strikeSet(); }
    on = false; cut = null; for (const o of hidden) o.visible = true; for (const [k, v] of keepVis) vis.set(k, v); wrecks.push(...keepWr); S.phase = keep.phase; S.busy = keep.busy; cinema = keep.cinema; FXS.cine = false; FXS.focus = null;
    camera.fov = keep.fov; camera.updateProjectionMatrix(); for (const k of ['yaw', 'pitchOff', 'dist', 'tx', 'tz', 'lift']) cam[k] = keep[k]; document.body.classList.remove('filming'); window.__filmDone = true;
  }
  function button(m) {                       // on the result card
    if (!rec || !rec.events.length) return; const b = document.createElement('button'); b.className = 'go'; b.textContent = 'Watch the battle film';
    const first = m.querySelector('.go'); first.classList.add('alt'); first.before(b); b.addEventListener('click', async () => { m.style.display = 'none'; await play(); m.style.display = ''; });
  }
  return { reset(m) { if (!on) rec = blank(m); }, shot, strike, move, loss, end, frame, button, play, pick, stop, headline, worth, note(n) { if (rec && !on) rec.notes.push(n); }, load(d) { rec = d; }, get data() { return rec; }, get on() { return on; } };
})();
