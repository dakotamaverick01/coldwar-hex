/* ============================================================
   MUSIC (the owner picked the nine tracks on 23 Dec 2026: "I think those are great"). In both pages, after menu_screens.js.
   It looks at the screen four times a second and plays what fits: title, campaign map, story scene, victory, defeat.
   In a battle one quiet track plays at the start, then only wind, engines and guns. It comes back at the start of one of your turns
   after REST seconds without music, and the Soviet track plays once, when their first reinforcements arrive. Lower while anyone talks.
   One <audio> player streams the file (a decoded track would take 70 MB on the phone); the volume goes through Web Audio, because
   iPhones ignore audio.volume. Tracks and credits: ASSET_CREDITS.md. Off switch: Settings and the pause menu ("af-music").
   ============================================================ */
const MUSIC = (() => {
  const VOL = { americana: 0.5, divide: 0.4, parting: 0.3, space: 0.6, taps: 0.6, uprising: 0.26, launch: 0.24, road: 0.24, volga: 0.26 }, AGAIN = { americana: 40, divide: 40 };      // menu tracks start over after so many seconds
  const REST = 240, now = () => performance.now() / 1000;
  const QUIET = AUTO && !params.has('music');       // the self-playing test battles are silent, unless ?music=1
  let on = true, ctx = null, el = null, gain = null, cur = '', busy = false, level = -1, endAt = -1e9, sovietDone = false, battle = null, cue = ''; const at = {};
  try { on = localStorage.getItem('af-music') !== '0'; } catch (e) {}
  const has = (id) => !!document.getElementById(id), audible = () => on && OPTS.snd[2]() && !document.hidden;
  const talking = () => (!!storySnd && !storySnd.paused && !storySnd.ended) || (!HOME && SND.talking);
  const themes = () => { const M = G.mission; return M.type === 'capture' ? ['road'] : M.id % 2 && M.type !== 'naval' ? ['uprising', 'launch'] : ['launch', 'uprising']; };      // attacks get the hopeful one
  function want() {                            // the track for this moment, '' for silence
    if (QUIET) return '';
    if (has('gStory')) return 'parting';
    if (MN.v === 'end' && MN.end) return MN.end.win ? 'space' : 'taps';
    if (has('gCamp')) return 'divide';
    if (HOME) return 'americana';
    if (!G || !G.mission || S.phase === 'menu' || S.phase === 'over') return '';
    if (battle !== G) { battle = G; G_turn = G.turn; plays = 0; sovietDone = false; cue = themes()[0]; }      // a new battle on the map
    if (S.phase === 'player' && G.turn !== G_turn) { G_turn = G.turn; if (!cue && now() - endAt > REST) { const t = themes(); cue = t[++plays % t.length]; } }
    return cue;
  }
  let G_turn = 0, plays = 0;
  function swap(k) {                           // fade out, change the file, fade in
    if (cur && el.currentTime && !el.ended) at[cur] = el.currentTime;
    const go = () => {
      busy = false; cur = k; if (!k) { el.pause(); return; }
      const from = AGAIN[k] ? at[k] || 0 : 0; delete at[k];      // menu tracks go on where they stopped
      el.src = `./assets/snd/music/${k}.mp3`; if (from) el.addEventListener('loadedmetadata', () => { el.currentTime = from; }, { once: true });
      el.play().catch(() => {});
    };
    if (cur && !el.paused) { busy = true; set(0, 0.25); setTimeout(go, 900); } else go();
  }
  function set(v, t) { if (Math.abs(v - level) > 0.004) { level = v; gain.gain.setTargetAtTime(v, ctx.currentTime, t); } }
  function tick() {
    if (!ctx || busy) return;
    if (!audible()) { if (level !== 0) set(0, 0.15); else if (!el.paused) el.pause(); return; }
    const k = want(); if (k !== cur) { swap(k); return; } if (!k) return;
    if (el.ended) { if (AGAIN[k] && now() - endAt > AGAIN[k]) { el.currentTime = 0; el.play().catch(() => {}); } return; }
    if (el.paused) el.play().catch(() => {});
    set(VOL[k] * (talking() ? 0.42 : 1) * (!HOME && S.phase === 'enemy' && k !== 'volga' ? 0.7 : 1), talking() ? 0.12 : 0.7);
  }
  function start() {                           // iPhone rule: the first sound must come from a tap
    if (!audible() || QUIET) return;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
      ctx = new AC(); gain = ctx.createGain(); gain.gain.value = 0; level = 0; gain.connect(ctx.destination);
      el = new Audio(); el.preload = 'auto'; el.addEventListener('ended', () => { endAt = now(); if (cur === cue) { cue = ''; cur = ''; } }); ctx.createMediaElementSource(el).connect(gain);
      try { navigator.mediaSession.metadata = new MediaMetadata({ title: 'Autumn Forge' }); } catch (e) {}
    }
    if (ctx.state !== 'running') ctx.resume();
    tick(); if (cur && el.paused && !el.ended && !busy) el.play().catch(() => {});
  }
  for (const e of ['pointerup', 'touchend', 'click']) addEventListener(e, start);
  document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) { el.pause(); level = 0; gain.gain.value = 0; ctx.suspend(); } else ctx.resume(); });
  setInterval(tick, 250);
  return {
    soviets() { if (!sovietDone) { sovietDone = true; cue = 'volga'; } },      // their first reinforcements arrive; once a battle, so the tune stays rare
    toggle() { on = !on; try { localStorage.setItem('af-music', on ? '1' : '0'); } catch (e) {} start(); return on; },
    get on() { return on; }, stats: () => ({ cur, level, cue, state: ctx && ctx.state, t: el && el.currentTime, paused: el && el.paused, err: el && el.error && el.error.message }),
  };
})();
window.__music = MUSIC;
