/* ============================================================
   SOUND: real gun recordings (CC0, see ASSET_CREDITS.md) and radio calls, played with Web Audio.
   Far shots are quieter, duller, arrive a little late and come from the right side of the screen.
   Starts on the first tap (iPhone rule). The Sound button turns everything off.
   Voices: every line is written in tools/voice/lines.py and recorded by tools/voice/make_voices.py into one file per voice
   (assets/snd/voices/), with data/voices.json saying where each line starts. A platoon keeps its voice for the whole battle.
   ============================================================ */
const SND = (() => {
  const SET = { tank: ['tank1', 'tank2', 'tank3'], autocannon: ['auto1', 'mg1'], missile: ['missile1'], mortar: ['mortar1'], howitzer: ['how1'], aa: ['aa1'], gau: ['gau1'], jet: ['jet1'], rocket: ['rocket1'], kill: ['kill1', 'kill2'], miss: ['miss1', 'miss2'], hit: ['hit1', 'hit2', 'hit3'] };
  const VOL = { tank: 0.95, autocannon: 0.6, missile: 0.7, mortar: 0.75, howitzer: 0.9, aa: 0.75, gau: 1.3, jet: 1.5, rocket: 1.1, kill: 1.0, miss: 0.55, hit: 0.5 };
  // how much a call matters: a higher one cuts off a lower one. GAP = seconds before the same kind of call again, ODDS = how often it is made at all
  const PRIO = { hqdown: 4, win: 4, lose: 4, lostAll: 3, lost: 3, dead: 4, order: 3, note: 3, wave: 3, gone: 3, taken: 3, inbound: 3, fallback: 2, hurt: 2, contact: 2, kill: 2, foot: 2, air: 2, spot: 2, dry: 2, turn: 2, arrive: 2, smoke: 2, fire: 1.5, miss: 1.5, move: 1, dig: 1, rest: 1 };
  const GAP = { ack: 2, move: 3, fire: 4, hurt: 4, miss: 8, kill: 3, lost: 4, contact: 5, spot: 7, dig: 4, rest: 4 }, ODDS = { ack: 0.8, move: 0.85, fire: 0.8, miss: 0.6, hurt: 0.8 };
  const LOOPS = ['drive', 'engine', 'rain', 'birds', 'rotor'];
  let ctx = null, out = null, on = true, book = null, now = null; const buf = {}, loops = {}, packs = {}, lastRadio = {}, lastLine = {}, played = { fx: 0, radio: 0, log: [] };
  try { on = localStorage.getItem('af-snd') !== '0'; } catch (e) {}
  async function load(n) { try { const r = await fetch('./assets/snd/' + n + '.mp3'); buf[n] = await ctx.decodeAudioData(await r.arrayBuffer()); } catch (e) {} }
  function start() {
    if (ctx) { if (ctx.state !== 'running') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}      // play even with the ring switch on silent; the Sound button is the off switch
    ctx = new AC(); const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 5; comp.release.value = 0.22;
    out = ctx.createGain(); out.gain.value = on ? 0.9 : 0; out.connect(comp); comp.connect(ctx.destination);
    for (const n of [...new Set(Object.values(SET).flat())]) load(n);
    openBook();
    for (const n of LOOPS) load(n).then(() => { const b = buf[n]; if (!b) return; const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; s.loop = true; s.loopStart = 0.05; s.loopEnd = b.duration - 0.06; g.gain.value = 0; s.connect(g); g.connect(out); s.start(); loops[n] = g; });
  }
  addEventListener('pointerup', start); addEventListener('touchend', start); addEventListener('click', start);
  document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) ctx.suspend(); else ctx.resume(); });
  const p = new THREE.Vector3();
  function play(name, x, z, vol, rate) {
    if (!ctx || !on || !buf[name] || ctx.state !== 'running') return;
    const y = height(x, z), d = camera.position.distanceTo(p.set(x, y, z)); p.project(camera);
    const s = ctx.createBufferSource(), g = ctx.createGain(), f = ctx.createBiquadFilter(); s.buffer = buf[name]; s.playbackRate.value = rate;
    f.type = 'lowpass'; f.frequency.value = Math.max(700, 16000 * Math.exp(-d / 95));
    g.gain.value = vol / (1 + Math.pow(d / 70, 1.5)); s.connect(f); f.connect(g);
    if (ctx.createStereoPanner) { const pn = ctx.createStereoPanner(); pn.pan.value = Math.max(-0.8, Math.min(0.8, p.x * 0.7)); g.connect(pn); pn.connect(out); } else g.connect(out);
    s.start(ctx.currentTime + Math.min(0.3, d / 700)); played.fx++;
  }
  function rumble(after, pan, vol) {           // guns far over the horizon: a cannon recording slowed down, only its low end left
    const b = buf.how1; if (!ctx || !on || !b || ctx.state !== 'running') return;
    const t = ctx.currentTime + after; for (let i = 0; i < 3; i++) {
      const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), at = t + i * (0.38 + Math.random() * 0.12); s.buffer = b; s.playbackRate.value = 0.42 + Math.random() * 0.1;
      f.type = 'lowpass'; f.frequency.value = 340; f.Q.value = 0.3; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(0.15 * vol * (1 - i * 0.22), at + 0.14); g.gain.setTargetAtTime(0, at + 1.1, 0.7); s.connect(f); f.connect(g);
      if (ctx.createStereoPanner) { const pn = ctx.createStereoPanner(); pn.pan.value = Math.max(-0.7, Math.min(0.7, pan)); g.connect(pn); pn.connect(out); } else g.connect(out);
      s.start(at); s.stop(at + 4.5);
    }
    played.far = (played.far || 0) + 1;
  }
  /* ---- voices ---- */
  const VDIR = './assets/snd/voices/';
  async function openBook() { try { book = await (await fetch('./data/voices.json')).json(); } catch (e) { return; } for (const v of cast()) pack(v); }
  const pack = (v) => packs[v] || (packs[v] = fetch(VDIR + book.voices[v].file).then((r) => { if (!r.ok) throw 0; return r.arrayBuffer(); }).catch(() => { delete packs[v]; return null; }));
  const AS = { CENT: 'M60', M41: 'M3', TOW: 'ITV', T55N: 'T72', NLEO: 'M60', M60M: 'M60', NM116: 'M3', MAR: 'INF', BV: 'M35', CHAL: 'M1', CHIEF: 'M60', DLEO: 'M60', SCIM: 'M3', STRIK: 'ITV', UKINF: 'INF', MILAN: 'DRAG', UKMOR: 'M106', RAP: 'M163', LYNX: 'AH1', BED: 'M35', UKHQ: 'M577', MTLB: 'BMP', BMD: 'BMP' };      // units without voices of their own borrow these
  const voicesFor = (u) => u.type === 'DDR' ? ['ddr'] : Object.keys(book.voices).filter((v) => { const q = book.voices[v]; return q.side === armyOf(u.side) && (q.types || []).includes(AS[u.type] || u.type); });
  const voiceOf = (u) => { if (u.ty.hq && u.side === 'US') return RED() ? 'ru_hq' : 'six'; const l = voicesFor(u); return l.length ? l[u.id % l.length] : ''; };
  const net = () => (typeof G !== 'undefined' && G && RED() ? 'ru_hq' : typeof G !== 'undefined' && G && !R.alive('US').some((u) => u.ty.hq) ? 'bn' : 'six');       // battalion takes over when your HQ is gone
  const cast = () => { const s = new Set(typeof G !== 'undefined' && G && RED() ? ['ru_hq'] : ['six', 'bn', 'scout1']); if (typeof G !== 'undefined' && G) for (const u of G.units) { const v = voiceOf(u); if (v) s.add(v); } return s; };      // fetched early; the others when they first speak
  function stopNow() { const n = now; now = null; if (n && n.g) { n.g.gain.setTargetAtTime(0, ctx.currentTime, 0.03); try { n.s.stop(ctx.currentTime + 0.15); } catch (e) {} } }
  function say(v, l, prio, vol, k) {           // one voice at a time
    if (!ctx || !on || ctx.state !== 'running') return false;
    const t = ctx.currentTime; if (now && t < now.until && (prio < now.prio || (prio && prio === now.prio))) return false;      // tapping the next unit cuts off the last one's answer
    stopNow(); const me = now = { prio, until: t + 6 };
    pack(v).then((ab) => ab && now === me ? ctx.decodeAudioData(ab.slice(l[0], l[0] + l[1])) : null).then((b) => {
      if (now !== me) return; if (!b) { now = null; return; }
      const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; g.gain.value = vol; s.connect(g); g.connect(out); s.start(ctx.currentTime + 0.05);
      me.s = s; me.g = g; me.until = ctx.currentTime + b.duration + (prio > 2 ? 0.4 : 0.9); played.radio++; played.log.push([v, k, l[2]]); if (played.log.length > 400) played.log.shift();
    }).catch(() => { if (now === me) now = null; });
    return true;
  }
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  return {
    gun(kind, x, z, v = 1) { const k = SET[kind] ? kind : 'autocannon'; play(pick(SET[k]), x, z, VOL[k] * v * (0.85 + Math.random() * 0.15), 0.92 + Math.random() * 0.16); },
    boom(kind, x, z) { play(pick(SET[kind]), x, z, VOL[kind], (kind === 'kill' ? 0.82 : 0.92) + Math.random() * 0.14); if (kind === 'hit') play(pick(SET.miss), x, z, 0.25, 1.15); },
    /* a unit, or a voice by name, makes a call: SND.radio('kill', unit). With several kinds, all their lines are in the hat */
    radio(k, who, more) {
      if (!book || !ctx || !on || ctx.state !== 'running') return;
      const v = typeof who === 'string' ? who : who ? voiceOf(who) : net(), kinds = more ? [k, ...more] : [k], V = book.voices[v]; if (!V) return;
      const pool = kinds.flatMap((q) => V.lines[q] || []); if (!pool.length) return;
      if ((typeof fast !== 'undefined' && fast && (PRIO[k] || 0) < 3) || Math.random() > (ODDS[k] ?? 1)) return;
      if (ctx.currentTime < (lastRadio[k] ?? -99) + (GAP[k] || 0)) return;
      const key = v + k, l = pool.length > 1 ? pick(pool.filter((q) => q !== lastLine[key])) : pool[0];
      if (say(v, l, PRIO[k] || 0, book.voices[v].side === 'SU' && !RED() ? 0.34 : 0.55, k)) { lastRadio[k] = ctx.currentTime; lastLine[key] = l; }
    },
    rumble,
    hush() { if (now) stopNow(); },
    drive() {},
    tick() {                                   // engines while anything you can see drives, weather all the time
      if (!ctx) return; let near = 0, rotor = 0;
      for (const v of vis.values()) if (v.air && v.u.alive && v.group.visible) rotor = Math.max(rotor, (v.path ? 1 : 0.6) / (1 + Math.pow(camera.position.distanceTo(v.group.position) / 45, 2))); else if (v.path && v.group.visible && !v.u.ty.foot) near = Math.max(near, 1 / (1 + Math.pow(camera.position.distanceTo(v.group.position) / 60, 1.6)));
      const w = { rotor: rotor * 0.8, drive: near * 0.75, engine: near * 0.6, rain: U.uRainy.value * 0.5, birds: (1 - U.uRainy.value) * 0.28 }, t = ctx.currentTime;
      for (const n of LOOPS) if (loops[n] && Math.abs((loops[n].want ?? -1) - w[n]) > 0.01) { loops[n].want = w[n]; loops[n].gain.setTargetAtTime(w[n], t, w[n] > 0.01 ? 0.18 : 0.35); }
    },
    toggle() { on = !on; try { localStorage.setItem('af-snd', on ? '1' : '0'); } catch (e) {} start(); if (out) out.gain.value = on ? 0.9 : 0; return on; },
    get talking() { return !!now && !!ctx && ctx.currentTime < now.until - 0.6; },
    get on() { return on; }, stats: () => ({ state: ctx && ctx.state, loaded: Object.keys(buf).length, voices: Object.keys(packs).length, ...played }),
  };
})();
