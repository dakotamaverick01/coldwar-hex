/* Start of the menu page (index.html): stand-ins for the parts of the game that need the 3D map, then the first screen. Built by tools/build_home.py. */
const params = new URLSearchParams(location.search), HOME = true, AUTO = false, MAP_ID = '', S = { phase: 'menu' };
let G = null, R = null; const hud = () => {}, clearGame = () => {}, banner = () => {};
const mk = (tag, id, html) => { const e = document.createElement(tag); e.id = id; if (html) e.innerHTML = html; document.body.appendChild(e); return e; };
window.__lt = { pause() {}, resume() {} };
//@@PARTS@@
/* The 3D page's files are fetched ahead while you read the menu, so the battle opens sooner. */
const warmed = new Set();
function warm(map) {
  if (navigator.connection && navigator.connection.saveData) return;
  for (const f of [...WARM.all, ...(map ? WARM.map.map((n) => n.replace('@', map)) : [])]) if (!warmed.has(f)) { warmed.add(f); fetch('./' + f, { priority: 'low' }).then((r) => r.blob()).catch(() => warmed.delete(f)); }
}
function route(st) {
  mapDrop(); for (const id of ['gMenu', 'gCamp']) { const e = document.getElementById(id); if (e) e.remove(); }
  if (st && st.m) { if (MN.m !== st.m) MN.c = null; MN.m = st.m; MN.place = st.place; }
  if (st && st.v === 'camp') campScreen(st.at || 'map'); else mnShow(st && MENU[st.v] && !['pause', 'again', 'end'].includes(st.v) ? st.v : 'title');
}
addEventListener('popstate', (e) => route(e.state));
addEventListener('pageshow', (e) => { if (e.persisted) { MN.v = ''; route(history.state); } });      // back from a battle: the saves may have changed
{
  const id = +(params.get('brief') || params.get('force') || 0), v = params.has('camp') ? 'camp' : id && MISSIONS.some((m) => m.id === id) ? (params.has('force') ? 'force' : 'brief') : 'title';
  if (id) { MN.m = id; } if (params.has('d')) MN.diff = params.get('d'); MN.place = PLACES.indexOf(placeOf(MN.m));
  const note = store.get('af-note'); if (note) { MN.note = note; store.drop('af-note'); }
  const st = { v, m: MN.m, place: MN.place, at: params.get('camp') }; try { history.replaceState(st, '', location.pathname + (params.has('fps') ? '?fps=' + (params.get('fps') || 1) : '')); } catch (e) {}
  route(st); if (st.at) try { history.replaceState({ v: 'camp', m: MN.m, place: MN.place }, ''); } catch (e) {} setTimeout(() => warm(v === 'title' || v === 'camp' ? '' : missionOfId(MN.m).map), 1500);
}
