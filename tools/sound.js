/* ============================================================
   SOUND: real gun recordings (CC0, see ASSET_CREDITS.md) and radio calls, played with Web Audio.
   Far shots are quieter, duller, arrive a little late and come from the right side of the screen.
   Starts on the first tap (iPhone rule). The Sound button turns everything off.
   ============================================================ */
const SND = (() => {
  const SET = { tank: ['tank1', 'tank2', 'tank3'], autocannon: ['auto1', 'mg1'], missile: ['missile1'], mortar: ['mortar1'], howitzer: ['how1'], aa: ['aa1'], gau: ['gau1'], jet: ['jet1'], rocket: ['rocket1'], kill: ['kill1', 'kill2'], miss: ['miss1', 'miss2'], hit: ['hit1', 'hit2', 'hit3'] };
  const VOL = { tank: 0.95, autocannon: 0.6, missile: 0.7, mortar: 0.75, howitzer: 0.9, aa: 0.75, gau: 1.3, jet: 1.5, rocket: 1.1, kill: 1.0, miss: 0.55, hit: 0.5 };
  const RADIO = { contact: 3, kill: 3, lost: 2, lostAll: 1, move: 3, fallback: 1, wave: 1, smoke: 1, turn: 1 };
  const LOOPS = ['drive', 'engine', 'rain', 'birds', 'rotor'];
  let ctx = null, out = null, on = true, voiceUntil = 0; const buf = {}, loops = {}, lastRadio = {}, played = { fx: 0, radio: 0 };
  try { on = localStorage.getItem('af-snd') !== '0'; } catch (e) {}
  async function load(n) { try { const r = await fetch('./assets/snd/' + n + '.mp3'); buf[n] = await ctx.decodeAudioData(await r.arrayBuffer()); } catch (e) {} }
  function start() {
    if (ctx) { if (ctx.state !== 'running') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}      // play even with the ring switch on silent; the Sound button is the off switch
    ctx = new AC(); const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 5; comp.release.value = 0.22;
    out = ctx.createGain(); out.gain.value = on ? 0.9 : 0; out.connect(comp); comp.connect(ctx.destination);
    for (const n of [...new Set(Object.values(SET).flat())]) load(n);
    for (const [k, c] of Object.entries(RADIO)) for (let i = 1; i <= c; i++) load('r_' + k + i);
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
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  return {
    gun(kind, x, z, v = 1) { const k = SET[kind] ? kind : 'autocannon'; play(pick(SET[k]), x, z, VOL[k] * v * (0.85 + Math.random() * 0.15), 0.92 + Math.random() * 0.16); },
    boom(kind, x, z) { play(pick(SET[kind]), x, z, VOL[kind], (kind === 'kill' ? 0.82 : 0.92) + Math.random() * 0.14); if (kind === 'hit') play(pick(SET.miss), x, z, 0.25, 1.15); },
    radio(k) {                                 // one voice at a time, and the same call not too often
      if (!ctx || !on || ctx.state !== 'running') return; const t = ctx.currentTime, b = buf['r_' + k + (1 + Math.floor(Math.random() * RADIO[k]))];
      if (!b || t < voiceUntil || t < (lastRadio[k] || -99) + (k === 'move' ? 14 : 8)) return;
      const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; g.gain.value = 0.55; s.connect(g); g.connect(out); s.start(t + 0.15); voiceUntil = t + b.duration + 1.2; lastRadio[k] = t; played.radio++;
    },
    drive() {},
    tick() {                                   // engines while anything you can see drives, weather all the time
      if (!ctx) return; let near = 0, rotor = 0;
      for (const v of vis.values()) if (v.air && v.u.alive && v.group.visible) rotor = Math.max(rotor, (v.path ? 1 : 0.6) / (1 + Math.pow(camera.position.distanceTo(v.group.position) / 45, 2))); else if (v.path && v.group.visible && !v.u.ty.foot) near = Math.max(near, 1 / (1 + Math.pow(camera.position.distanceTo(v.group.position) / 60, 1.6)));
      const w = { rotor: rotor * 0.8, drive: near * 0.75, engine: near * 0.6, rain: U.uRainy.value * 0.5, birds: (1 - U.uRainy.value) * 0.28 }, t = ctx.currentTime;
      for (const n of LOOPS) if (loops[n] && Math.abs((loops[n].want ?? -1) - w[n]) > 0.01) { loops[n].want = w[n]; loops[n].gain.setTargetAtTime(w[n], t, w[n] > 0.01 ? 0.18 : 0.35); }
    },
    toggle() { on = !on; try { localStorage.setItem('af-snd', on ? '1' : '0'); } catch (e) {} start(); if (out) out.gain.value = on ? 0.9 : 0; return on; },
    get on() { return on; }, stats: () => ({ state: ctx && ctx.state, loaded: Object.keys(buf).length, ...played }),
  };
})();
