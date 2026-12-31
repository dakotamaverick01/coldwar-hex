/* Only in a test page (tools/make_testpage.py ... lessons): one button steps through the lessons in a fixed order, so each card can be judged without playing up to it.
   Each step puts one platoon into the situation the lesson is about. "Play the battle" starts the battle over, with the lessons coming by themselves. */
var tourAt = 0, tourOn = (() => { try { const d = sessionStorage.getItem('af-tour'); sessionStorage.removeItem('af-tour'); return d !== 'done'; } catch (e) { return true; } })();      // every opening starts with lesson 1
const tourRear = (n = 0) => ours().filter((u) => !u.ty.hq && !u.ty.truck && !u.ty.air && !u.ty.indirect && u.ty.ammo > 2).sort((a, b) => b.r - a.r)[n], byId = (id) => LESSONS.find((l) => l.id === id);
const TOUR = [
  ['orders', () => {}], ['hq', () => {}], ['win', () => {}],
  ['shaken', () => { const u = tourRear(0); u.mor = 4; u.hp = u.ty.n - 1; }],
  ['ammo', () => { const u = tourRear(1); u.ammo = 1; }],
  ['zero', () => { const u = tourRear(2); u.shotsHere = 2; u.spot = R.K(u.r, u.c); }],
  ['guns', () => { const u = tourRear(3); G.barrages = [{ by: 'SU', r: u.r, c: u.c, hexes: HX.hexesWithin(u.r, u.c, 1).filter((h) => R.T(h.r, h.c)), guns: 2, turn: G.turn }]; }],
  ['word', () => { const u = tourRear(0); u.mor = 4; }],
];
const gTour = mk('div', 'gTour'); gTour.innerHTML = '<button></button><span></span>'; gTour.style.display = 'none';
document.head.appendChild(Object.assign(document.createElement('style'), { textContent: `#gTour { position:fixed; z-index:7; left:12px; right:12px; top:calc(env(safe-area-inset-top,0px) + 168px); display:flex; align-items:center; gap:10px; font:700 15px/1.2 -apple-system,system-ui,sans-serif; }
#gTour span { background:rgba(16,20,22,.85); color:#fff; padding:8px 10px; border-radius:4px; } #gTour button { order:2; margin-left:auto; min-height:46px; padding:0 14px; border-radius:4px; border:2px solid #14170f; background:#ffd21f; color:#1d1a12; font:800 15px/1 -apple-system,system-ui,sans-serif; }` }));
function tourStep() {
  for (const u of G.units) if (u.side === 'US') { u.mor = R.MOR_MAX; u.hp = u.ty.n; u.ammo = u.ty.ammo; u.shotsHere = 0; u.done = u.moved = u.rested = u.fired = false; }
  G.barrages = []; lesClose(); select(null); const [id, set] = TOUR[tourAt]; set(); for (const v of vis.values()) refreshBadge(v); refreshHighlights(); hud();
  if (id === 'word') { const u = tourRear(0); lesLook(u); select(u); lesOpen({ u, h: 'Colored words', tag: 'Any time', p: 'Tap <b>Shaken</b> on the unit card below. Every colored word there explains itself.', btn: [['Got it', lesClose, 1]] }); }
  else lesShow(byId(id).find());
  const last = tourAt === TOUR.length - 1; gTour.children[1].textContent = `Lesson ${tourAt + 1} of ${TOUR.length}`; gTour.children[0].textContent = last ? 'Play the battle ▸' : 'Next lesson ▸';
}
gTour.children[0].addEventListener('click', () => { if (++tourAt < TOUR.length) { tourStep(); return; } store.drop('af-learned'); lesKeep(); try { sessionStorage.setItem('af-tour', 'done'); location.reload(); } catch (e) { tourOn = false; tourAt = 0; tourStep(); lesClose(); gTour.style.display = 'none'; gEnd.style.visibility = gNext.style.visibility = ''; lessonTurn(); } });
if (tourOn) { store.set('af-lessons', '1'); (async () => { while (!(G && S.phase === 'player' && !S.busy)) await wait(200); await wait(1500); gTour.style.display = 'flex'; gEnd.style.visibility = gNext.style.visibility = 'hidden'; tourStep(); })(); }
