/* ============================================================
   THE SOVIET SIDE (the owner, 1 Jan 2027, on the mock-up: "Build it as shown"): case file, staff pencil, war map, commendation and reprimand.
   Every mission with nation: 'SU' gets this look by itself. English carries everything; Russian is only decoration beside it.
   Look: tools/briefing/soviet.css (class "su" on #gMenu). Map sheets: tools/briefing/topo.py ... su. In both pages, like grease.js.
   SOVIET.Board = the pencil. Signs as on a Soviet commander's working map: red = ours, blue = the enemy, black = everything else.
   Own items, next to those of grease.js: thrust (attack arrow with size marks), post (front line with teeth), veh (tank, bmp, gun, atgm, heli on a shaft), flag (command post), seal (numbered goal). dash = planned or only guessed.
   ============================================================ */
const isSu = (M) => !!M && M.nation === 'SU';
const SOVIET = (() => {
const { smooth, resample } = GREASE;
/* The drawings in briefs.js use the American signs of grease.js; here they become Soviet ones, so a Soviet battle needs no drawings of its own.
   arrow -> thrust, a full red or blue line -> a front line with teeth, sym -> sign on a shaft (one mark = platoon, two = company, three = battalion) or flag. */
const SIGNS = { tank: 'tank', cavarm: 'tank', mech: 'bmp', inf: 'bmp', recon: 'bmp', at: 'atgm', arty: 'gun', heli: 'heli' }, MARKS = { '|': 2, '||': 3 };
const turn = (it) => {
  if (it.k === 'arrow') { const n = Math.min(3, Math.round((it.a || 15) / 9)); return { ...it, k: 'thrust', b: Math.max(7, (it.a || 15) * 0.44), head: Math.max(12, (it.a || 15) * 0.62), size: it.dash || it.c === 'k' ? 0 : n, w: 0 }; }
  if (it.k === 'sym') return it.type === 'hq' ? { ...it, k: 'flag' } : { ...it, k: 'veh', type: SIGNS[it.type] || 'bmp', size: MARKS[it.size] || (it.size ? 1 : 0), s0: 1.25 * (it.s || 1), s: it.ts || 14 };
  if (it.k === 'line' && !it.dash && (it.c === 'b' || it.c === 'r')) {      // teeth toward the other side: you are always at the bottom of the sheet
    const a = it.p[0], b = it.p[it.p.length - 1], down = b[0] > a[0]; return { ...it, k: 'post', w: 0, flip: (it.c === 'b') === down }; }
  return it;
};
const line = (p) => p.map((a, i) => { const q = p[Math.max(i - 1, 0)], r = p[Math.min(i + 1, p.length - 1)], dx = r[0] - q[0], dz = r[1] - q[1], l = Math.hypot(dx, dz) || 1; return [dz / l, -dx / l, dx / l, dz / l]; });      // side and heading at every point
class Pencil extends GREASE.Board {
  constructor(...a) { super(...a); this.hand = 'Neucha,"Bradley Hand",cursive'; this.inks = { r: '#c4121f', b: '#1746a8', k: '#17140f', g: '#17140f' }; }
  lay(items) { return super.lay(items.map(turn)); }
  strokes(it) {
    const c = it.c || 'k', w = it.w || 2.5, o = [], S = (p, ww = w, d = it.dash) => o.push({ p, c, w: ww, d }), soft = (p, ww, a = 0.2) => o.push({ p, c, w: ww, soft: a }), T = (t, x, z, more) => o.push({ t, x, z, c, s: it.s || 13, ...more });
    if (it.k === 'thrust') {                 // two long sides that close in, a slim barbed head, a soft pencil tint inside, size marks across the shaft
      const m = resample(smooth(it.p, 14), 1.5), n = m.length, N = line(m), A = it.a || 15, B = it.b || A * 0.5, hd = it.head || A * 0.95, L = [], R = [], M = [], cut = Math.max(3, n - 1 - Math.round(hd / 1.5));
      for (let i = 0; i <= cut; i++) { const h = (B + (A - B) * (1 - i / cut) ** 2) / 2; L.push([m[i][0] + N[i][0] * h, m[i][1] + N[i][1] * h]); R.push([m[i][0] - N[i][0] * h, m[i][1] - N[i][1] * h]); M.push(m[i]); }
      const e = m[n - 1], q = m[cut], a = N[cut], hw = B * 0.5 + hd * 0.36, k = hd * 0.24, p1 = [q[0] + a[0] * hw - a[2] * k, q[1] + a[1] * hw - a[3] * k], p2 = [q[0] - a[0] * hw - a[2] * k, q[1] - a[1] * hw - a[3] * k];
      if (!it.open) { soft(M, B * 1.5, 0.24); soft([q, [q[0] + (e[0] - q[0]) * 0.55, q[1] + (e[1] - q[1]) * 0.55]], hd * 0.62, 0.3); }
      S(L, w * 1.25); S(R, w * 1.25); S([L[cut], p1, e, p2, R[cut]], w * 1.45);
      for (let i = 0; i < (it.size || 0); i++) { const j = Math.round(cut * 0.56) + i * 3, h = B * 0.5 + 3.2; if (j < cut) S([[m[j][0] + N[j][0] * h, m[j][1] + N[j][1] * h], [m[j][0] - N[j][0] * h, m[j][1] - N[j][1] * h]], w * 1.2, 0); }
      return o;
    }
    if (it.k === 'post') {                   // the arc bulges toward the other side; teeth on the front, tint behind it
      const m = resample(smooth(it.p, 12), 1.2), N = line(m), f = it.flip ? -1 : 1; soft(m.map((a, i) => [a[0] - N[i][0] * f * 3.4, a[1] - N[i][1] * f * 3.4]), 6.5, 0.26); S(m, w * 1.5);
      for (let i = 3; i < m.length - 2; i += 5) S([m[i], [m[i][0] + N[i][0] * f * 3.6, m[i][1] + N[i][1] * f * 3.6]], w * 1.05, 0);
      const a = N[0], b = N[N.length - 1], p = m[0], q = m[m.length - 1]; S([[p[0], p[1]], [p[0] - a[0] * f * 7 - a[2] * 2, p[1] - a[1] * f * 7 - a[3] * 2]]); S([[q[0], q[1]], [q[0] - b[0] * f * 7 + b[2] * 2, q[1] - b[1] * f * 7 + b[3] * 2]]);
      return o;
    }
    if (it.k === 'goal') { const m = smooth(it.p, 12), N = line(m); S(m, w * 1.3, 1); soft(m.map((a, i) => [a[0] + N[i][0] * 3, a[1] + N[i][1] * 3]), 5, 0.18); if (it.t) T(it.t, it.tx, it.tz); return o; }
    if (it.k === 'seal') { const r = it.r || 9, ring = (q) => Array.from({ length: 30 }, (_, i) => { const a = -1.6 + i / 29 * 6.5; return [it.x + Math.cos(a) * q, it.z + Math.sin(a) * q]; }); o.push({ disc: [it.x, it.z, r, it.n], box: [it.x - r, it.z - r, r * 2, r * 2], c }); S(ring(r), 2); if (it.t) T(it.t, it.tx ?? it.x + r + 3, it.tz ?? it.z + 5); return o; }
    if (it.k === 'flag') { const { x, z } = it, h = 20, f = 15; o.push({ box: [x - 1, z - h, f + 1, 10], bare: 1 }); S([[x, z], [x, z - h]], 2.1); soft([[x + 1.5, z - h + 5], [x + f * 0.55, z - h + 5]], 6, 0.5); S([[x, z - h], [x + f, z - h + 5], [x, z - h + 10]], 1.9); S([[x - 2.4, z], [x + 2.4, z]], 1.6); if (it.t) T(it.t, it.tx ?? x + f + 3, it.tz ?? z - h + 9); return o; }
    if (it.k === 'veh') {
      const s = it.s0 || 1.4, a = (it.r || 0) * Math.PI / 180, P = (u, v) => [it.x + (u * Math.cos(a) - v * Math.sin(a)) * s, it.z + (u * Math.sin(a) + v * Math.cos(a)) * s], L = (...q) => S(q.map(([u, v]) => P(u, v)), w, it.dash);      // drawn pointing up
      o.push({ box: [it.x - 8 * s, it.z - 9 * s, 16 * s, 18 * s], bare: 1 });
      if (it.type === 'tank') { L([0, -9], [5, 0], [0, 9], [-5, 0], [0, -9]); soft([P(0, -3), P(0, 3)], 7 * s, 0.5); }
      if (it.type === 'bmp') { L([-5, 8], [-5, -3], [0, -9], [5, -3], [5, 8], [-5, 8]); L([-5, 5], [5, 5]); soft([P(0, -2), P(0, 3)], 7 * s, 0.45); }
      if (it.type === 'gun') { L([0, 8], [0, -9]); L([-4, 5], [-4, -5]); L([4, 5], [4, -5]); L([-4, 5], [4, 5]); }
      if (it.type === 'atgm') { L([0, 8], [0, -8]); L([-3.5, -3], [0, -8.5], [3.5, -3]); L([-4, 8], [4, 8]); }
      if (it.type === 'heli') { L([0, 8], [0, -8]); L([0, -2], [-7, -6], [-7, 2], [0, -2], [7, -6], [7, 2], [0, -2]); }
      if (it.type !== 'atgm') { const v0 = it.type === 'tank' ? 9 : 8; L([0, v0], [0, v0 + 9]); for (let i = 0; i < (it.size || 0); i++) L([-3.2, v0 + 2.4 + i * 2.6], [3.2, v0 + 2.4 + i * 2.6]); }
      if (it.t) T(it.t, it.tx ?? it.x + 9 * s, it.tz ?? it.z + 3); return o;
    }
    return super.strokes(it);
  }
  prep(st) { const q = super.prep(st); if (q.q) q.q.forEach((p) => { p[2] = 0.96 + (p[2] - 0.86) * 0.35; }); return q; }      // a pencil keeps its width better than wax
  part(st, a, b) {
    const c = this.c, k = this.S;
    if (st.box) { if (st.disc) { const [x, z, r, n] = st.disc; c.fillStyle = this.inks[st.c]; c.beginPath(); c.arc((x + this.W / 2) * k, (z + this.H / 2) * k, r * k, 0, 7); c.fill(); c.font = `700 ${r * k * 1.4}px Oswald,sans-serif`; c.textAlign = 'center'; c.fillStyle = '#fff8ea'; c.fillText(n, (x + this.W / 2) * k, (z + this.H / 2 + r * 0.5) * k); } return; }
    if (st.soft) { const q = st.q, n = q.length - 1, X = (v) => (v + this.W / 2) * k, Z = (v) => (v + this.H / 2) * k; if (a > 0) return; c.save(); c.globalAlpha = st.soft; c.strokeStyle = this.ink(st.c); c.lineWidth = st.w * k; c.lineCap = 'butt'; c.lineJoin = 'round'; c.beginPath(); q.forEach((p, i) => (i ? c.lineTo(X(p[0]), Z(p[1])) : c.moveTo(X(p[0]), Z(p[1])))); c.stroke(); c.restore(); return; }
    super.part(st, a, b);
  }
  bounds(items) { items = items.map(turn); const b = super.bounds(items); for (const it of items) if (it.k === 'veh' || it.k === 'flag' || it.k === 'seal') { b[0] = Math.min(b[0], it.x - 12); b[1] = Math.min(b[1], it.z - 22); b[2] = Math.max(b[2], it.x + 16); b[3] = Math.max(b[3], it.z + 24); } else if (it.k === 'post') for (const q of it.p) { b[0] = Math.min(b[0], q[0]); b[2] = Math.max(b[2], q[0]); b[1] = Math.min(b[1], q[1]); b[3] = Math.max(b[3], q[1]); } return b; }
}
const SEAL = '<svg viewBox="0 0 120 120" aria-hidden="true"><defs><path id="suRing" d="M60 60m-43 0a43 43 0 1 1 86 0a43 43 0 1 1-86 0"/></defs><g fill="none" stroke="#5436a6"><circle cx="60" cy="60" r="57" stroke-width="2.6"/><circle cx="60" cy="60" r="37" stroke-width="1.3"/></g><text fill="#5436a6" font-family="Oswald,sans-serif" font-size="12.5" font-weight="700" textLength="262"><textPath href="#suRing">ВОЙСКОВАЯ ЧАСТЬ ★ ПОЛЕВАЯ ПОЧТА ★</textPath></text><path fill="#5436a6" d="M60 34l6.1 18.6h19.6L69.8 64l6 18.6L60 71.1 44.2 82.6l6-18.6L34.3 52.6h19.6z"/></svg>';
const sign = `<div class="sig"><i>А. Сорокин</i>Major General A. Sorokin<br>8th Guards Army${SEAL}</div>`, secret = '<div class="sec"><span>Сов. секретно</span><span>Top secret</span></div>';
/* the cardboard file you open before the briefing */
const cover = (M, day, to) => `<section class="scr cover"><div class="file"><div class="min">МИНИСТЕРСТВО ОБОРОНЫ СССР</div><div class="delo">ДЕЛО №<i>${M.id}</i><small>File No. ${M.id}</small></div><h1>${M.title}</h1><p class="when">${M.where}<br>${day}</p><div class="topsec">TOP SECRET<small>Совершенно секретно</small></div><div class="boss"><figure><div><img src="./assets/briefing/su_sorokin.webp" alt="Major General Sorokin"></div></figure><p><b>From:</b> Major General Sorokin, 8th Guards Army<br><b>To:</b> you, ${to || 'lead battalion'}</p></div><nav><button class="tape red" data-go="brief"><span>Open the file</span><span>▸</span></button><button class="tape" data-go="missions">◂ Battles</button><button class="tape" data-go="front">War map</button></nav></div></section>`;
/* where this battle lies in the war */
const FRONT = [
  { k: 'thrust', c: 'r', p: [[34, 166], [4, 172], [-26, 177], [-58, 172]], a: 30, b: 16, head: 20 }, { k: 'seal', c: 'r', n: 1, x: -18, z: 200, t: 'Hof', tx: -5, tz: 206 },
  { k: 'thrust', c: 'r', p: [[40, 92], [14, 92], [-20, 81]], a: 18, b: 11, head: 15 }, { k: 'seal', c: 'r', n: 2, x: 34, z: 68, t: 'Denmark' },
  { k: 'thrust', c: 'r', p: [[112, -198], [76, -204], [38, -192]], a: 20, b: 12, head: 16 }, { k: 'seal', c: 'r', n: 3, x: 70, z: -176, t: 'Norway' }];
const front = (day) => `<section class="scr brief front"><div class="map"><button class="tape back" data-go="cover">◂ File</button></div><div class="doc"><article class="paper" tabindex="0">${secret}<h1>The whole front</h1><div class="hd"><span>${day}</span><span>Three attacks</span></div><div class="li"><i>1</i><p><b>Hof.</b> The main attack. You are part of it.</p></div><div class="li"><i>2</i><p><b>Denmark.</b> Landing ships are loading. Whoever holds the straits holds the Baltic.</p></div><div class="li"><i>3</i><p><b>Norway.</b> One road along the fjord, and snow on it.</p></div></article><div class="foot"><button class="tape red" data-go="brief"><span>Your orders</span><span>▸</span></button></div></div></section>`;
/* after the battle */
const verdict = (win, draw, text) => (draw ? `<div class="cert bad"><h2>No decision</h2><p>${text}</p></div>` : win ? `<div class="cert"><div class="star"></div><h2>Commendation</h2><small>Благодарность</small><p>${text} The army commander thanks you and your men.</p></div>` : `<div class="cert bad"><h2>Reprimand</h2><small>Выговор</small><p>${text} Explain yourself by 20:00.</p></div>`);
return { Board: Pencil, FRONT, cover, front, verdict, sign, secret };
})();
