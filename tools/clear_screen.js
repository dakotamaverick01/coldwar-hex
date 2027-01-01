/* ============================================================
   CLEAR SCREEN (stage 1 of the work plan, trial): one slim bar, one panel, danger lines, a film you can skip, a finger on the map hides everything.
   The old boxes stay in the page, hidden, and do the work: this file reads them and presses their buttons.
   CS.on = false shows the old screen again.
   ============================================================ */
Object.assign(CS, { on: true, clean: false, lines: [], threat: null, zone: new Map(), zoneKey: '', films: 0, mark: new Map() });
const csUse = () => CS.on && !!G && !naval() && !AUTO;
const csCss = document.createElement('style'); csCss.textContent = `
.cs #gTurn,.cs #gObj,.cs #gEnd,.cs #gNext,.cs #gCard,.cs #gNow,.cs #gRep,.cs #gPause,.cs #gUndo,.cs #gAir,.cs #gOdds,.cs #gLead,.cs #gLes,body:not(.cs) .csx { display:none !important; }
.csx { font-family:-apple-system,BlinkMacSystemFont,"SF Pro Text","Segoe UI",system-ui,sans-serif; color:#f3eee0; transition:opacity .2s; }
#csBar { position:fixed; z-index:3; inset:0 0 auto; height:calc(env(safe-area-inset-top,0px) + 92px); padding:calc(env(safe-area-inset-top,0px) + 6px) 8px 0 16px; display:flex; align-items:flex-start; background:linear-gradient(rgba(12,15,10,.78),rgba(12,15,10,.5) 45%,transparent); pointer-events:none; }
#csBar>div { height:40px; display:flex; align-items:center; } #csBar b { font:700 21px/1 "Barlow Condensed",sans-serif; } #csBar span { margin-left:9px; font-size:14px; opacity:.72; }
#csGoal { margin-left:auto; gap:5px; font-size:14px; } #csGoal i { width:16px; height:5px; border-radius:1px; background:#63a8ee; } #csGoal i.su { background:#d4553c; } #csGoal em { font-style:normal; margin-right:4px; opacity:.86; }
#csBar button,#csPan button { border:0; background:none; color:inherit; font:inherit; padding:0; touch-action:manipulation; } #csPause { pointer-events:auto; width:44px; height:40px; display:grid; place-items:center; margin-left:6px; }
#csPan { position:fixed; z-index:3; left:8px; right:8px; bottom:calc(env(safe-area-inset-bottom,0px) + 8px); max-width:480px; margin:auto; padding:10px 12px 12px; border-radius:12px; background:rgba(19,23,16,.86); -webkit-backdrop-filter:blur(14px) saturate(1.2); backdrop-filter:blur(14px) saturate(1.2); box-shadow:0 0 0 1px rgba(243,238,224,.1),0 8px 24px rgba(0,0,0,.35); }
#csWho { display:flex; align-items:center; gap:9px; width:100%; min-height:30px; text-align:left; } #csWho b { font:700 22px/1 "Barlow Condensed",sans-serif; } #csWho span { display:flex; gap:3px; } #csWho i { width:5px; height:14px; border-radius:1px; background:#63a8ee; } #csWho i.x { background:rgba(243,238,224,.2); } #csWho.su i:not(.x) { background:#d4553c; }
#csWho small { margin-left:auto; font-size:14px; opacity:.72; } #csWho small.low { opacity:1; color:#f0b23a; font-weight:700; }
#csSay { margin:5px 0 0; font-size:17px; line-height:1.25; font-weight:600; } #csSub { margin:2px 0 0; font-size:15px; line-height:1.3; opacity:.74; } #csSub:empty { display:none; }
#csInf { margin:6px 0 0; font-size:14px; line-height:1.4; opacity:.86; } #csInf b { font-weight:700; }
#csAct { display:flex; gap:7px; margin-top:10px; } #csAct button { min-height:46px; padding:0 15px; border-radius:8px; background:rgba(243,238,224,.1); font-weight:600; font-size:16px; } #csAct .pri { background:#e9b44a; color:#1b1a10; font-weight:700; min-width:104px; }
#csAct .nx { position:relative; overflow:hidden; margin-left:auto; } #csAct .nx::before { content:""; position:absolute; inset:0; background:#e9b44a; opacity:.45; transform:scaleX(0); transform-origin:0 50%; } #csAct .nx.hold::before { transform:none; transition:transform .85s linear; } #csAct .nx em { position:relative; font-style:normal; } #csAct .nx small { opacity:.66; font-size:14px; margin-left:5px; }
.csTag { position:fixed; z-index:2; left:0; top:0; pointer-events:none; padding:3px 7px; border-radius:5px; background:rgba(19,23,16,.88); font-weight:700; font-size:14px; line-height:1; } .csTag.big { font:700 30px/1 "Barlow Condensed",sans-serif; padding:4px 9px 5px; }
#csSkip { position:fixed; z-index:80; right:14px; top:calc(env(safe-area-inset-top,0px) + 12px); font-size:15px; font-weight:600; text-shadow:0 1px 4px #000; opacity:0; pointer-events:none; } #csSkip#csSkip#csSkip#csSkip#csSkip.on { opacity:.9 !important; }
.cs .objTag { background:none !important; border:0 !important; padding:0 !important; box-shadow:none; color:#f3eee0; text-transform:none; letter-spacing:0; font:700 15px/1 "Barlow Condensed",sans-serif; text-shadow:0 0 3px #10140c,0 1px 5px #10140c; }
.csClean .csx:not(#csSkip),.csClean .objTag,.csClean #csTip { opacity:0 !important; pointer-events:none !important; }
@media (prefers-reduced-motion:reduce) { .csx { transition:none; } }`; document.head.append(csCss);
const csBar = mk('div', 'csBar', '<div id="csTime"></div><div id="csGoal"></div><button id="csPause" aria-label="Pause"><svg viewBox="0 0 24 24" width="20" height="20"><path fill="currentColor" d="M6 5h4v14H6zM14 5h4v14h-4z"/></svg></button>'), csPan = mk('div', 'csPan'), csSkip = mk('div', 'csSkip', 'Tap to skip');
for (const e of [csBar, csPan, csSkip]) e.classList.add('csx'); document.getElementById('csPause').addEventListener('click', () => gPause.click());

/* ---- who can hit you there ---- */
function csThreats(u, h) {
  const o = [u.r, u.c, u.dug, u.face], out = []; u.r = h.r; u.c = h.c; if (h.r !== o[0] || h.c !== o[1]) u.dug = false;
  for (const e of seenUS) { if (!e.alive) continue; const q = R.odds(e, u); if (q && q.p >= 0.15) out.push({ e, o: q }); } [u.r, u.c, u.dug, u.face] = o; return out;
}
function csZone(u) { const k = [u.id, u.r, u.c, G.turn, [...seenUS].map((e) => e.id + '.' + e.r + '.' + e.c + '.' + e.hp).join()].join('|'); if (k !== CS.zoneKey) { CS.zoneKey = k; CS.zone = new Map(); for (const [h] of S.reach.best) { const [r, c] = h.split(',').map(Number); CS.zone.set(h, csThreats(u, { r, c }).length); } } return CS.zone; }

/* ---- what lies on the ground: one edge around where you can go, a quiet red where you can be hit ---- */
const clMesh = new THREE.Mesh(new THREE.BufferGeometry(), hlMat); clMesh.frustumCulled = false; clMesh.renderOrder = 6; scene.add(clMesh);
const RC = 10 / Math.sqrt(3), CREAM = [0.96, 0.9, 0.74], AMBER = [1, 0.66, 0.12], BRICK = [0.72, 0.13, 0.06];
function csRibbons(list) {        // [{ pts: [[x, z]...], w, col: [r, g, b, a], dash }]
  const pos = [], col = []; const put = (x, z, c) => { pos.push(x, Math.max(standY(x, z), waterAt(x, z)) + 0.16, z); col.push(...c); };
  for (const l of list) { let run = 0; for (let i = 0; i < l.pts.length - 1; i++) { const [ax, az] = l.pts[i], [bx, bz] = l.pts[i + 1], L = Math.hypot(bx - ax, bz - az) || 1e-6, nx = -(bz - az) / L * l.w / 2, nz = (bx - ax) / L * l.w / 2, n = Math.max(1, Math.ceil(L / 1.1));
    for (let j = 0; j < n; j++) { const s0 = j / n, s1 = (j + 1) / n; if (l.dash && Math.floor((run + L * (s0 + s1) / 2) / 1.1) % 2) continue; const p = ax + (bx - ax) * s0, q = az + (bz - az) * s0, r = ax + (bx - ax) * s1, t = az + (bz - az) * s1; for (const [x, z] of [[p + nx, q + nz], [p - nx, q - nz], [r + nx, t + nz], [r + nx, t + nz], [p - nx, q - nz], [r - nx, t - nz]]) put(x, z, l.col); } run += L; } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(col), 4)); clMesh.geometry.dispose(); clMesh.geometry = g;
}
function csEdge(hexes, inset = 0) {          // the outline of a group of hexes, as single edges
  const key = new Set(hexes.map((h) => h.r + ',' + h.c)), out = [];
  for (const h of hexes) { const m = HX.hexCenter(h.r, h.c), R0 = RC - inset; for (let k = 0; k < 6; k++) { const a = Math.PI / 3 * (k + 1), n = HX.pointToHex(m.x + Math.cos(a) * 10, m.z + Math.sin(a) * 10); if (n && key.has(n.r + ',' + n.c)) continue; const at = (q) => [m.x + Math.cos(Math.PI / 6 + q * Math.PI / 3) * R0, m.z + Math.sin(Math.PI / 6 + q * Math.PI / 3) * R0]; out.push([at(k), at(k + 1)]); } } return out;
}
const hl0 = refreshHighlights; refreshHighlights = function () {
  const u = S.sel; CS.w = cam.dist; CS.lines = []; CS.threat = null; CS.mark = new Map();
  if (!csUse() || S.phase !== 'player' || S.look || S.air || S.busy || u && S.mode === 'attack' && S.fire === 'smoke') { csRibbons([]); hl0(); return; }
  const w = Math.max(0.16, Math.min(0.75, cam.dist * 0.0042)), rib = [], fill = [], edge = (hs, col, k = 1, ins = 0) => { for (const e of csEdge(hs, ins)) rib.push({ pts: e, w: w * k, col }); };
  for (const o of G.objectives) edge(o.hexes, o.owner === 'US' ? [0.3, 0.58, 0.95, 0.8] : [0.85, 0.25, 0.14, 0.85], 1);
  for (const h of [...mineHexes(), ...eventHexes()]) fill.push({ ...h, col: [h.col[0], h.col[1], h.col[2], h.col[3] * 0.55] });
  if (u) {
    edge([u], [...AMBER, 1], 1.5, 0.35);
    if (u.side === 'US') {
      if (S.mode === 'move' && S.reach && !S.aim) {
        const z = csZone(u), all = [...z.keys()].map((k) => { const [r, c] = k.split(',').map(Number); return { r, c }; }), t = S.target;
        edge([...all, u], [...CREAM, t ? 0.4 : 0.85]); for (const h of all) if (z.get(h.r + ',' + h.c)) fill.push({ ...h, col: [...BRICK, t ? 0.2 : 0.34], flat: true });
        if (t) {
          CS.threat = csThreats(u, t); CS.shots = shotsFrom(u, t).filter((x) => x.o && x.o.p >= 0.15);
          fill.push({ r: t.r, c: t.c, col: [...AMBER, 0.34], flat: true }); edge([t], [...AMBER, 1], 1.7, 0.35); rib.push({ pts: t.path.map((p) => { const s = spotOf(p.r, p.c); return [s.x, s.z]; }), w, col: [...CREAM, 0.95], dash: 1 });
          const b = spotOf(t.r, t.c); for (const x of CS.threat) { const a = V(x.e); CS.lines.push({ a: [a.x, a.z], b: [b.x, b.z], red: 1 }); } for (const x of CS.shots) CS.mark.set(x.e, { p: Math.round(x.o.p * 100) });
        }
      }
      if (S.aim) { const a = V(u), b = V(S.aim.t); CS.lines.push({ a: [a.x, a.z], b: [b.x, b.z] }); CS.mark.set(S.aim.t, { p: Math.round(S.aim.o.p * 100), big: 1 }); }
      else if (!S.target && R.canAttack(u)) for (const e of seenUS) { const o = e.alive && R.odds(u, e); if (o && o.p >= 0.15) CS.mark.set(e, { p: Math.round(o.p * 100) }); }
    }
  }
  setHighlights(fill); csRibbons(rib); csArcs();
};

/* ---- the lines of fire: thin arcs that run from the one who shoots to the one who is hit ---- */
const arcMat = new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, uniforms: { uRes: { value: new THREE.Vector2() }, uT: { value: 0 } },
  vertexShader: 'attribute vec3 dir; attribute vec3 k; uniform vec2 uRes; varying vec3 vK; void main(){ vK=k; vec4 p=projectionMatrix*viewMatrix*vec4(position,1.); vec4 q=projectionMatrix*viewMatrix*vec4(position+dir*.2,1.); vec2 d=normalize((q.xy/q.w-p.xy/p.w)*uRes+1e-5); float w=mix(3.5,8.,k.y); p.xy+=vec2(-d.y,d.x)*k.x*w/uRes*p.w; gl_Position=p; }',
  fragmentShader: 'varying vec3 vK; uniform float uT; void main(){ float e=1.-abs(vK.x); float core=smoothstep(.35,.6,e), halo=smoothstep(0.,.5,e)*.45; float run=pow(fract(vK.y*1.6-uT*.55),5.); vec3 c=vK.z>.5?vec3(.62,.035,.012):vec3(1.,.8,.4); c=mix(c,vec3(1.,.42,.2),run*.5); float a=mix(.25,1.,smoothstep(0.,.5,vK.y)); gl_FragColor=vec4(mix(vec3(.03,.035,.02),c,core),max(halo,core*.95)*a); }' });
const arcMesh = new THREE.Mesh(new THREE.BufferGeometry(), arcMat); arcMesh.frustumCulled = false; arcMesh.renderOrder = 12; scene.add(arcMesh);
function csArcs() {
  const P = [], D = [], K = [], N = 28; for (const l of CS.lines) {
    const ya = standY(...l.a) + 1, yb = standY(...l.b) + 0.5, L = Math.hypot(l.a[0] - l.b[0], l.a[1] - l.b[1]), up = L * 0.1, at = (t) => new THREE.Vector3(l.a[0] + (l.b[0] - l.a[0]) * t, ya + (yb - ya) * t + up * 4 * t * (1 - t), l.a[1] + (l.b[1] - l.a[1]) * t);
    for (let i = 0; i < N; i++) { const t0 = i / N, t1 = (i + 1) / N, a = at(t0), b = at(t1), da = at(Math.min(1, t0 + 0.02)).sub(at(Math.max(0, t0 - 0.02))).normalize(), db = at(Math.min(1, t1 + 0.02)).sub(at(Math.max(0, t1 - 0.02))).normalize(); for (const [p, d, s, t] of [[a, da, 1, t0], [a, da, -1, t0], [b, db, 1, t1], [b, db, 1, t1], [a, da, -1, t0], [b, db, -1, t1]]) { P.push(p.x, p.y, p.z); D.push(d.x, d.y, d.z); K.push(s, t, l.red ? 1 : 0); } }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('dir', new THREE.BufferAttribute(new Float32Array(D), 3)); g.setAttribute('k', new THREE.BufferAttribute(new Float32Array(K), 3)); arcMesh.geometry.dispose(); arcMesh.geometry = g;
}

/* ---- the panel ---- */
const csPct = (o) => Math.round(o.p * 100) + '%', list2 = (a) => [...new Set(a)].join(' and ');
function csPanel() {
  const u = S.sel, play = S.phase === 'player' && !S.busy; csPan.style.display = S.phase === 'player' && !(S.busy && FXS.cine) ? '' : 'none'; if (S.phase !== 'player') return;
  const old = [...R.alive('US')], n = +(gNext.textContent.match(/\d+/) || [0])[0]; let say = '', sub = '', act = [], who = '', inf = '';
  if (u) {
    const mine = u.side === 'US'; who = `<button id="csWho" class="${mine ? '' : 'su'}" aria-expanded="${!!S.info}"><b>${u.ty.label}</b><span>${Array.from({ length: Math.min(8, u.ty.n) }, (_, i) => `<i class="${i < u.hp ? '' : 'x'}"></i>`).join('')}</span>${mine && u.ty.ammo ? `<small class="${u.ammo < 2 ? 'low' : ''}">Ammo ${u.ammo}</small>` : ''}</button>`; if (S.info) inf = `<div id="csInf">${cInf.innerHTML}</div>`;
    if (!mine) { say = ''; sub = `Weak: ${u.ty.weak || R.CLASSES[u.ty.cls].weak}`; }
    else if (S.aim) { const { o, t } = S.aim, bk = R.wouldReturn(u, t); say = o.hi && o.lo >= t.hp ? 'Likely to destroy it.' : o.hi ? `Likely to knock out ${span(o.lo, o.hi)} of ${t.hp}.` : 'A kill is unlikely.'; sub = bk ? `It fires back: you could lose ${span(bk.lo, bk.hi)}.` : 'It can’t fire back.'; act.push(['Fire', () => cBtn.attack.click(), 'pri']); }
    else if (S.target && CS.threat) { const k = CS.threat.length, wf = u.ty.air ? [] : willFire(u, S.target.path), b = (CS.shots || []).slice().sort((x, y) => y.o.p - x.o.p)[0]; say = k ? `${k} ${k > 1 ? 'enemies' : 'enemy'} can hit you there.` : 'No known enemy can hit you there.'; sub = [wf.length ? `${list2(wf.map((w) => w.ty.short))} fires as you move.` : '', b ? `Your best shot: ${b.e.ty.short}, ${csPct(b.o)}.` : 'No shot from there.'].filter(Boolean).join(' '); act.push(['Go', () => cBtn.move.click(), 'pri']); }
    else {
      const shot = shotAt(u), can = !u.moved && !u.done; if (u.done) say = 'Done for this turn.'; else if (can && inBarrage(u)) { say = shot ? 'Shells will land here. Move out, or fire first.' : 'Shells will land here. Move out.'; } else say = shot ? 'Tap a red enemy to fire.' : can ? 'Tap where to go.' : 'No shot from here.'; if (shot && can && !inBarrage(u)) sub = 'Or tap where to go.';
      if (cCmds.style.display !== 'none') for (const c of ['smoke', 'dig', 'rest']) if (cBtn[c].style.display !== 'none' && !cBtn[c].disabled) act.push([cBtn[c].textContent, () => cBtn[c].click()]);
    }
  } else { const s = nowStep(); say = s ? s.t : 'Your turn.'; const l = gRep.style.display !== 'none' && gRep.querySelector('span'); if (l) sub = l.firstChild.textContent + '.'; if (s && s.at) act.push(['Show me', () => gNow.click()]); }
  if (gUndo.style.display === 'block') act.push(['Undo', () => gUndo.click()]); if (gAir.style.display === 'block' && !u) act.push([gAir.textContent, () => gAir.click()]);
  csPan.innerHTML = who + (say ? `<p id="csSay">${say}</p>` : '') + `<p id="csSub">${sub}</p>` + inf + '<div id="csAct"></div>'; csPan.style.opacity = play ? 1 : 0.6; csPan.inert = !play;
  const box = csPan.lastChild, w = csPan.querySelector('#csWho'); if (w) w.onclick = () => { if (performance.now() - cardAt < 450) return; S.info = !S.info; hud(); };
  for (const [t, f, c] of act) { const b = document.createElement('button'); b.textContent = t; b.className = c || ''; b.onclick = f; box.append(b); }
  const b = document.createElement('button'); b.id = 'csNext'; const end = !n; b.className = 'nx' + (end && !act.some((a) => a[2]) ? ' pri' : ''); b.innerHTML = end ? '<em>End turn</em>' : `<em>Next<small>${n}</small></em>`; let t = 0, held = false; const stop = () => { clearTimeout(t); b.classList.remove('hold'); };
  b.onpointerdown = () => { held = false; if (!end) { b.classList.add('hold'); t = setTimeout(() => { held = true; stop(); csEnd(); }, 900); } }; b.onpointerup = b.onpointerleave = b.onpointercancel = stop; b.onclick = () => { if (!held) end ? csEnd() : gNext.click(); }; box.append(b);
}
function csEnd() { gEnd.click(); if (S.phase === 'player' && !S.busy) gEnd.click(); }
function csTop() {
  const on = S.phase === 'player' || S.phase === 'enemy'; csBar.style.display = on ? '' : 'none'; if (!on || !G) return; const need = winHead ? (gObj.querySelector('.win') || {}).textContent : '';
  document.getElementById('csTime').innerHTML = `<b>Turn ${G.turn} of ${G.maxTurn}</b><span>${S.phase === 'enemy' ? 'Enemy turn' : clock()}</span>`; document.getElementById('csGoal').innerHTML = (need ? `<em>${need.replace(' to win', '')}</em>` : '') + G.objectives.map((o) => `<i class="${o.owner === 'US' ? '' : 'su'}"></i>`).join(''); document.getElementById('csPause').style.visibility = S.phase === 'player' ? '' : 'hidden';
}
const hud0 = hud; hud = function () { hud0(); document.body.classList.toggle('cs', csUse()); if (csUse()) { csTop(); csPanel(); } };
const csTopY = () => { const t = document.getElementById('csTip'), b = t && t.getBoundingClientRect(); return b && b.height && b.top < 100 ? b.bottom : 46; };
const free0 = freeBox; freeBox = function () { if (!csUse()) return free0(); const b = csPan.getBoundingClientRect(); return { l: 38, r: innerWidth - 38, t: csTopY() + 62, b: (b.height ? b.top : innerHeight - 40) - 22 }; };
const under0 = underHud; underHud = function (x, y, w, h) { if (!csUse()) return under0(x, y, w, h); if (--CS.ht > 0 === false) { CS.ht = 12; CS.pt = csPan.getBoundingClientRect().top || innerHeight; } return y - h / 2 < csTopY() + 2 || y + h / 2 > CS.pt - 4; };

/* ---- each picture: chances under the enemies you can hit, everybody else steps back ---- */
const csTags = new Map(), signs0 = tickSigns; tickSigns = function (dt) {
  signs0(dt); const on = csUse() && !CS.clean && !FXS.cine && S.phase === 'player' && !S.busy; clMesh.visible = arcMesh.visible = on; hlMesh.visible = !CS.clean;
  if (on && Math.abs(Math.log(cam.dist / (CS.w || 1))) > 0.25) refreshHighlights();
  renderer.getDrawingBufferSize(arcMat.uniforms.uRes.value).multiplyScalar(1 / renderer.getPixelRatio()); arcMat.uniforms.uT.value += dt;
  const focus = on && (S.target && CS.threat || S.aim) ? new Set([S.sel, ...CS.mark.keys(), ...(CS.threat || []).map((x) => x.e)]) : null, pt = csPan.getBoundingClientRect().top || innerHeight, ty = on ? csTopY() : 0; if (CS.clean) { touchHeld = false; touchFade = 0; U.uTouchAmt.value = 0; }
  for (const v of vis.values()) { const m = v.grp || [v], q = !focus || m.some((x) => focus.has(x.u)) ? 1 : 0.32; v.sp.material.opacity += (q - v.sp.material.opacity) * Math.min(1, dt * 9); if (on && v.rect && (v.rect.y + v.rect.h / 2 > pt - 2 || v.rect.y - v.rect.h / 2 < ty)) { v.sp.material.visible = false; v.rect = null; } }
  const seen = new Set(); if (on) for (const [e, m] of CS.mark) { const v = V(e), lead = v.under || v, r = lead.rect; if (!r || !lead.sp.material.visible || seen.has(lead) && !m.big) continue; seen.add(lead); let el = csTags.get(lead); if (!el) { el = document.createElement('div'); el.className = 'csTag csx'; document.body.append(el); csTags.set(lead, el); } const best = lead.grp && !m.big ? Math.max(...lead.grp.map((x) => (CS.mark.get(x.u) || { p: 0 }).p)) : m.p; el.textContent = best + '%'; el.classList.toggle('big', !!m.big); el.style.transform = `translate(${r.x.toFixed(1)}px,${(r.y + r.h / 2 + (m.big ? 20 : 9)).toFixed(1)}px) translate(-50%,-50%)`; }
  for (const [l, el] of csTags) if (!seen.has(l)) { el.remove(); csTags.delete(l); }
  csSkip.classList.toggle('on', CS.on && !!FXS.cine && !CS.skip); if (CS.on && FXS.cine !== CS.was) { CS.was = FXS.cine; if (G) csPanel(); csBar.style.opacity = FXS.cine ? 0 : ''; }
};

/* ---- the camera shows the hex and everyone who matters there ---- */
const tap0 = onTap; onTap = async function (x, y) {
  const was = S.target, aim = S.aim; await tap0(x, y); if (!csUse() || S.busy || S.phase !== 'player') return;
  if (S.target && S.target !== was || S.aim && S.aim !== aim) { const pts = [S.target ? spotOf(S.target.r, S.target.c) : V(S.sel), ...(S.aim ? [V(S.aim.t)] : [...(CS.threat || []).map((q) => V(q.e)), ...(CS.shots || []).map((q) => V(q.e))])].map((p) => ({ x: p.x, z: p.z })); if (pts.some((p) => !inFree(p.x, p.z))) { camGoal = null; flyTo(fitView(pts, cam.dist), 0.5); } }
};

/* ---- films: the first shot of the battle and every shot that can finish a platoon. A tap skips ---- */
const fire0 = doFire; doFire = async function (a, t, react) {
  const was = cinema; if (csUse() && S.phase === 'player' && !react) { const o = R.odds(a, t); if (CS.films && !(o && o.hi >= t.hp)) cinema = false; else CS.films++; }
  try { return await fire0(a, t, react); } finally { cinema = was; CS.skip = false; }
};
addEventListener('pointerup', () => { if (CS.on && FXS.cine && !CS.skip) { CS.skip = true; for (const f of [...CS.waits]) f(); } }, true);

/* ---- a finger resting on the map hides everything ---- */
let csHold = 0; const csClean = (on) => { if (CS.clean === on) return; CS.clean = on; document.body.classList.toggle('csClean', on); S.quiet = on ? 2 : false; if (on) { tapBad = true; touchHeld = false; window.__csHeld = true; } };
canvas.addEventListener('pointerdown', (e) => { clearTimeout(csHold); if (!csUse() || S.busy || S.phase !== 'player' || pointers.size !== 1 || unitAtScreen(e.clientX, e.clientY, true)) return; csHold = setTimeout(() => { if (tapStart && !tapBad) csClean(true); }, 380); });
canvas.addEventListener('pointermove', (e) => { if (tapStart && Math.hypot(e.clientX - tapStart.x, e.clientY - tapStart.y) > 12) clearTimeout(csHold); });
for (const k of ['pointerup', 'pointercancel']) addEventListener(k, () => { clearTimeout(csHold); csClean(false); });
