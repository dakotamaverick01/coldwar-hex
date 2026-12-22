/* Loading screen. Starts every download at once (they used to wait for each other) and counts the bytes; the page then reports each building step with `await BOOT.step(share)`.
   The bar slides in CSS, so it keeps moving while the page is busy. tools/visual/boot.py fills in the file sizes. */
window.BOOT = (() => {
  const MAPS = /*MAPS*/{}, SIZES = /*SIZES*/{}, NET = 0.6;      // the downloads own the first 60% of the bar
  const q = new URLSearchParams(location.search), last = (() => { try { return localStorage.getItem('af-battle-m'); } catch (e) { return null; } })();      // the battle you left: its map loads with the page
  const map = q.get('map') || MAPS[q.get('m') || last] || 'saale';
  const names = Object.keys(SIZES).map((n) => n.replace('@', map)).filter((n) => !/\.js$/.test(n)), size = (n) => SIZES[n] || SIZES[n.replace(map, '@')];
  const got = {}, kept = new Map(), plain = window.fetch.bind(window), total = Object.values(SIZES).reduce((a, s) => a + s[1], 0);
  let shown = 0, on = true;
  const $ = (id) => document.getElementById(id);
  const set = (v) => { shown = Math.max(shown, Math.min(1, v)); const b = $('bootFill'); if (b) { b.style.transform = `scaleX(${shown})`; b.parentNode.setAttribute('aria-valuenow', Math.round(shown * 100)); } };
  const count = (n, part) => { got[n] = Math.min(1, part) * size(n)[1]; set(NET * Object.values(got).reduce((a, b) => a + b, 0) / total); };
  const pull = async (n) => {
    const r = await plain('./' + n); if (!r.ok) throw new Error(n + ' ' + r.status);
    if (!r.body) { const b = await r.blob(); count(n, 1); return b; }
    const rd = r.body.getReader(), bits = []; let sum = 0;
    for (;;) { const { done, value } = await rd.read(); if (done) break; bits.push(value); sum += value.length; count(n, sum / size(n)[0]); }
    count(n, 1); return new Blob(bits, { type: r.headers.get('content-type') || '' });
  };
  for (const n of names) { const p = pull(n).catch(() => pull(n)); p.catch(() => fail()); kept.set('./' + n, p); }      // one more try before giving up
  window.fetch = (u, o) => { const p = kept.get(u); if (!p) return plain(u, o); kept.delete(u); return p.then((b) => new Response(b)); };
  function fail() { if (!on) return; const t = $('bootNote'); if (!t) { setTimeout(fail, 50); return; } t.textContent = 'Loading failed. Tap to try again.'; $('bootBar').hidden = true; $('boot').onclick = () => location.reload(); }
  window.addEventListener('error', fail); window.addEventListener('unhandledrejection', fail);
  return {
    js: (n) => count(n, 1), sync: () => set(shown), fail,
    step: (v) => { set(NET + (1 - NET) * v); return new Promise((ok) => { let hit = false; const go = () => { if (!hit) { hit = true; ok(); } }; requestAnimationFrame(() => setTimeout(go, 0)); setTimeout(go, 80); }); },     // lets the phone draw the bar; the timer covers a hidden tab
    done: () => { if (!on) return; on = false; set(1); const b = $('boot'); b.classList.add('out'); setTimeout(() => b.remove(), 450); },
    get on() { return on; },
  };
})();
