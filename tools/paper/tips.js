/* test copy only: one line that says what to try next, three note boxes, and a quiet speed log (battle and map apart) */
{
const css = document.createElement('style'); css.textContent = `#pmTip { position:fixed; z-index:4; left:8px; right:8px; bottom:calc(env(safe-area-inset-bottom,0px) + 56px); max-width:480px; margin:auto; display:flex; align-items:center; gap:6px; min-height:50px; padding:3px 4px 3px 13px; border-radius:4px; background:#1f2419; color:#f4eedd; font:600 15.5px/1.25 -apple-system,system-ui,sans-serif; box-shadow:0 2px 10px rgba(0,0,0,.35); }
#pmTip p { flex:1; margin:0; } #pmTip button { min-height:44px; padding:0 13px; border:0; border-radius:3px; background:#f4eedd; color:#1b1f16; font:700 15px/1 -apple-system,system-ui,sans-serif; }
body:not(.pmFree) #gNow { display:none !important; } #pmTip.card, body.lvc #pmTip, body.asking #pmTip { display:none; }
#pmNote { position:fixed; inset:0; z-index:60; display:none; overflow:auto; padding:calc(env(safe-area-inset-top,0px) + 16px) 16px 24px; background:#f3eee0; color:#1b1f16; font:16px/1.4 -apple-system,system-ui,sans-serif; } #pmNote.on { display:block; } #pmNote label { display:block; font-weight:700; margin:14px 0 6px; } #pmNote textarea { display:block; width:100%; height:104px; box-sizing:border-box; padding:10px; border:1.5px solid #59604c; border-radius:4px; background:#fff; color:inherit; font:16px/1.4 inherit; font-family:inherit; -webkit-user-select:text; user-select:text; }
#pmNote button { width:100%; min-height:50px; margin-top:14px; border:0; border-radius:4px; background:#1f2419; color:#f4eedd; font:700 16px/1 inherit; font-family:inherit; } #pmState { margin-top:10px; }`; document.head.append(css);
const T = ['Pinch all the way out.', 'This is your map. Pinch in where you want to be.', 'Pinch out again. Then tap End turn and watch the map.', 'Red pencil: what the enemy did. Play on, or write a note.'];
const Q = [['a', 'Pinching out and in: how does it feel?'], ['b', 'The enemy turn on the map: clear, or confusing?'], ['c', 'Anything else']];
const tip = mk('div', 'pmTip', '<p></p><button id="pmN">Notes</button>'), note = mk('div', 'pmNote', Q.map(([k, q]) => `<label for="pmT${k}">${q}</label><textarea id="pmT${k}"></textarea>`).join('') + '<div id="pmState">Saves by itself. I read every note.</div><button>Back to the battle</button>');
let k = 0, t0 = 0; const say = () => { if (tip.firstChild.textContent !== T[k]) tip.firstChild.textContent = T[k]; }; say(); PM.tip = () => k;
setInterval(() => {
  if (!G) return; if (k === 0 && PM.p >= 1) k = 1; else if (k === 1 && PM.p <= 0 && !camAnim && !FXS.cine) k = 2; else if (k <= 2 && G.turn > 0) { if (!t0) t0 = G.turn; if (G.turn > t0 && S.phase === 'player') k = 3; }
  document.body.classList.toggle('pmFree', k >= 3); say(); tip.classList.toggle('card', S.phase !== 'player' || S.busy || getComputedStyle(gCard).display !== 'none' || getComputedStyle(gRep).display !== 'none');
}, 200);
document.getElementById('pmN').onclick = () => note.classList.add('on'); note.lastChild.onclick = () => { document.activeElement?.blur(); note.classList.remove('on'); };
const st = document.getElementById('pmState'), el = Object.fromEntries(Q.map(([k]) => [k, document.getElementById('pmT' + k)])); let tm = 0, db = null, was = ''; const box = () => Object.fromEntries(Q.map(([k]) => [k, el[k].value]));
try { const o = JSON.parse(localStorage.getItem('paper-note') || '{}'); for (const [k] of Q) el[k].value = o[k] || ''; } catch (e) {} was = JSON.stringify(box());
const dbq = (async () => { try { db = await window.claude?.use('db'); } catch (e) {} if (!db) return; try { const s = await db.doc('notes/paper').get(); if (s.exists) for (const [k] of Q) if (!el[k].value) el[k].value = s.data()[k] || ''; } catch (e) {} })();
for (const [k] of Q) el[k].addEventListener('input', () => { st.textContent = 'Saving'; try { localStorage.setItem('paper-note', JSON.stringify(box())); } catch (e) {} clearTimeout(tm); tm = setTimeout(save, 700); });
async function save() { await dbq; try { if (!db) throw 0; await db.doc('notes/paper').set({ ...box(), at: new Date().toISOString() }); st.textContent = 'Saved'; } catch (e) { st.textContent = 'Not saved. Please paste it in the chat.'; } }
/* speed: pictures and the slow ones, for the battle view, the change and the map */
const M = { battle: [0, 0, 0, 0], change: [0, 0, 0, 0], map: [0, 0, 0, 0] }; let lt = 0, sent = 0;
PM.meter = (now) => { const d = now - lt; lt = now; if (d <= 0 || d > 1000) return; const m = M[PM.p <= 0 ? 'battle' : PM.p < 1 ? 'change' : 'map']; m[0]++; m[1] += d; if (d > 50) m[2]++; m[3] = Math.max(m[3], d); };
PM.speed = () => Object.fromEntries(Object.entries(M).map(([k, m]) => [k, { n: m[0], fps: m[1] ? Math.round(m[0] / m[1] * 10000) / 10 : 0, slow: m[2], worst: Math.round(m[3]) }]));
const run = 'r' + Date.now(); setInterval(async () => { if (!db || sent > 20 || M.battle[0] + M.map[0] < 200) return; sent++; try { await db.doc('speed/' + run).set({ ...PM.speed(), pr, w: innerWidth, h: innerHeight, dpr: devicePixelRatio }); } catch (e) {} }, 15000);
}
