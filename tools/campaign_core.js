/* ============================================================
   CAMPAIGN, the part both pages need: the saved campaign, and what happens before and after its battle on the 3D page.
   Map -> briefing -> place units -> the battle -> after the battle -> your platoons -> repair yard -> map. Rules: tools/campaign_rules.js. The screens: tools/campaign_screens.js, only on the menu page.
   Saved on the phone after every step (key af-campaign).
   ============================================================ */
let campRun = null;                          // the campaign whose battle is on the map now
/* three chapters, each with its own saved campaign. The one you looked at last is the one the menu goes on with */
function campCh() { let k = null; try { k = localStorage.getItem('af-chapter'); } catch (e) {} return CAMPAIGN.CHAPTERS[k] ? k : 'hof'; }
const campSet = (k) => { try { localStorage.setItem('af-chapter', k); } catch (e) {} };
const campKey = (ch = 'hof') => (ch === 'hof' ? 'af-campaign' : 'af-campaign-' + ch);
function campErase() { const was = campCh(); for (const k of Object.keys(CAMPAIGN.CHAPTERS)) { campSet(k); dropSave('camp'); try { localStorage.removeItem(campKey(k)); } catch (e) {} } campSet(was === 'hof' ? was : 'hof'); }
const campAny = () => Object.keys(CAMPAIGN.CHAPTERS).some((k) => { try { return !!localStorage.getItem(campKey(k)); } catch (e) { return false; } });
const campLoad = () => { try { const c = JSON.parse(localStorage.getItem(campKey(campCh()))); return c && c.v === 1 && c.p.length ? c : null; } catch (e) { return null; } };
const campSave = (C) => { try { localStorage.setItem(campKey(C.ch), JSON.stringify(C)); return true; } catch (e) { return false; } };
if (!HOME) window.campScreen = (v = '1') => toHome('camp=' + v);      // from the 3D page every campaign screen is on the menu page
function campFight() {                       // puts the campaign's platoons on the map and starts the placing step
  const C = campLoad(); if (!C || !C.at) { campScreen(); return; }
  try { history.replaceState(null, '', location.pathname + '?camp=1&m=' + CAMPAIGN.BATTLES[C.at].m); } catch (e) {}
  campRun = C; const sea = CAMPAIGN.atSea(C); startGame(CAMPAIGN.BATTLES[C.at].m, C.diff, !sea, sea ? null : CAMPAIGN.force(C));
}
function campFinish(score) {                 // called by finish(): the battle's losses and kills go home with the platoons
  const C = campRun; campRun = null; const L = CAMPAIGN.settle(C, G, score, NEON_CAMP_TEXT.CITATIONS); L.plan = L.sea ? [] : enemyPlan(); L.marks = afterMarks(G); if (!campSave(C)) banner('Not saved', 'Storage is blocked. Closing the page ends the campaign.', 4000);
  if (L.sea) { endScreen({ sea: true, win: L.win, sub: L.win ? score.gradeName : 'Defeat', nums: [[L.sunk, 'landing ships sunk'], [L.left, 'on their way to Faxe'], [L.boats, 'of your 6 boats left']], text: `${L.sunk} landing ship${L.sunk === 1 ? '' : 's'} sunk. The other ${L.left} will be at the beach tomorrow.`, then: () => campScreen('result') }); return; }
  const news = newsHtml(score);
  if (L.draw) { endScreen({ draw: true, sub: score.drawWhy, news, text: 'Neither side won. Your lost vehicles are not repaired for free.', nums: [[L.kills, 'enemy vehicles destroyed'], [L.hit, 'of yours lost']], then: () => campScreen('result') }); return; }
  endScreen({ win: L.win, sub: L.win ? score.gradeName : 'Defeat', news, text: AFTERWORDS[G.mission.id][L.win ? 0 : 1] + (L.win ? ' Half your lost vehicles will be repaired.' : ' Your wrecks stay behind.'), nums: [[L.kills, 'enemy vehicles destroyed'], [L.hit, 'of yours lost'], [L.back, 'can be repaired']], then: () => campScreen('result') });
}
