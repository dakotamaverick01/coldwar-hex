/* ============================================================
   FIELD MANUAL: every rule in one place, in plain words. It took the place of "How to play" (the owner, 31 Dec: "Build the lessons now").
   Goes into both pages, right after tools/menu_screens.js. The lessons that appear in battle are in tools/lessons.js and point at these topics.
   Numbers are the game's own (tools/game_rules.js): change a rule there, change its sentence here.
   One word per thing: platoon, places, morale, attack, command post (HQ on the small signs).
   In the browser: af-lessons = lessons in battle on or off, af-learned = { topic: 1 learned in battle, 2 in the tutorial }.
   ============================================================ */
const hexKeys = (l) => l.map((k) => `<div class="key"><i style="background:${k[0]}"></i>${k[1]}</div>`).join('');
const MANUAL = [
  { id: 'orders', t: 'Giving orders', b: `<p>Tap a platoon, then a hex or an enemy. Tap again to confirm.</p><p>Each turn a platoon can move and then attack. An attack ends its turn.</p><p>The odds you see are the odds that are rolled.</p><h2>Hex colors</h2>${hexKeys([['#f7f7ed', 'Move (dark blue on snow)'], ['#ff7a2a', 'Move, then attack this turn'], ['#ffdb4d', 'Move, then fire missiles next turn'], ['#e8452f', 'Attack']])}` },
  { id: 'win', t: 'Winning', b: '<p>Hold at least half of the marked places when the last turn ends. All of them is a decisive victory. Fewer than half is a draw at best.</p><p>Only infantry can take a place. Any ground platoon can stop the enemy from taking it.</p><p>Lose more than half of your platoons and the result drops one step.</p><p>In some battles you destroy a column or break out instead. The briefing says so.</p>' },
  { id: 'see', t: 'Seeing', b: '<p>Hills, woods and houses block the view. Scouts see farthest.</p><p>A platoon in woods or houses is hard to spot until it fires.</p><p>Press and hold a platoon to see its view.</p>' },
  { id: 'dig', t: 'Cover and digging in', b: '<p>Dug in, a platoon is hit 30% less often until it moves or attacks. Its morale comes back faster too.</p><p>Woods and houses protect as well, infantry most of all.</p>' },
  { id: 'over', t: 'Overwatch and return fire', b: '<p><b>Overwatch:</b> a platoon that has not attacked or rested keeps watch. When an enemy drives into view, it fires by itself.</p><p><b>Return fire:</b> a platoon that survives an attack and sees the attacker shoots back.</p><p>In each enemy turn a platoon does this twice, a missile carrier once.</p>' },
  { id: 'side', t: 'Side shots', b: '<p>Armor is thick in front and thin at the side and rear. The same hit destroys far more from the side.</p>' },
  { id: 'morale', t: 'Morale: shaken and broken', b: '<div class="lad"><b>Steady, 6 to 10</b>Fights normally.</div><div class="lad s"><b>Shaken, 3 to 5</b>Hits 30% less often. Moves half as far.</div><div class="lad b"><b>Broken, 0 to 2</b>Cannot attack. Falls back by itself.</div><h3>What costs morale</h3><p>Being shot at, losing vehicles, a platoon destroyed within 2 hexes, and losing your command post.</p><h3>What brings it back</h3><p>Every platoon gets 1 back each turn. It gets 1 more near the command post, 1 more when dug in and 1 more with no enemy within 3 hexes.</p><p><b>Rest</b> gives 4 at once. It is not possible with an enemy within 2 hexes.</p>' },
  { id: 'hq', t: 'Command post', b: '<p>Platoons within 6 hexes of the command post hit 10% more often, and their morale comes back faster. Tap it to see the purple ring.</p><p>If it is destroyed, every platoon loses 2 morale.</p>' },
  { id: 'ammo', t: 'Ammo and trucks', b: '<p>Each attack uses 1 ammo, and so does each overwatch shot. Return fire is free.</p><p>Within 2 hexes of a supply truck a platoon gets 2 back every turn. Near the command post it gets 1.</p><p><b>Rest</b> gives 2, or 3 near a truck. A platoon that rests does not keep watch.</p><p>If all your trucks are destroyed, new ones arrive 3 turns later.</p>' },
  { id: 'zero', t: 'Zeroed in', b: '<p>A platoon that fires from the same hex two turns running is zeroed in: it is hit 50% more often. Move one hex and that is over.</p><p>It works on the enemy too.</p>' },
  { id: 'guns', t: 'Enemy guns', b: '<p>From turn 4 they shell platoons that stay close together in the same place. Some battles have shelling earlier.</p><p>The red area is the warning. The shells land when you end the turn.</p>' },
  { id: 'smoke', t: 'Smoke', b: '<p>Mortars can fire smoke twice. It blocks the view over 7 hexes until the end of the next turn.</p><p>M60 tanks see through it.</p>' },
  { id: 'air', t: 'Aircraft', b: '<p>Helicopters fly over anything, but cannot take or block a place. Vulcans, Shilkas and infantry can shoot them down.</p><p>An air strike is used up after one pass. Shilkas or Vulcans near the target can drive it off, so destroy them first.</p>' },
  { id: 'mines', t: 'Mines and roadblocks', b: '<p>They stop whoever drives in, and mines can destroy vehicles.</p><p>Engineers clear them from the next hex with <b>Rest</b>, and lay mines with <b>Dig in</b>.</p>' },
  { id: 'task', t: 'Bonus places', b: '<p>Yellow places bring extra help or points. Any ground platoon counts there. They never count toward winning.</p>' },
  { id: 'team', t: 'Teams', b: '<p><b>Team</b> on the unit card gives one Move, Dig in or Rest to a whole team. Attacks stay an order for one platoon.</p>' },
  { id: 'weather', t: 'Weather', b: '<p>In fog everyone sees about half as far, in snowfall a third less, in rain a little less.</p><p>No air strikes in fog or snowfall.</p>' },
];
const learned = () => { try { return JSON.parse(store.get('af-learned')) || {}; } catch (e) { return {}; } };
const learn = (id, how = 1) => { const L = learned(); if (!L[id]) { L[id] = how; store.set('af-learned', JSON.stringify(L)); } };
/* a lesson counts for good only once its battle is over: a battle that starts again from turn 1 brings its lessons back in the same order.
   af-lesrun = what was learned in the battle that is still open */
const lesRun = () => { try { return JSON.parse(store.get('af-lesrun')) || []; } catch (e) { return []; } };
const learnHere = (id) => { if (learned()[id]) return; learn(id); store.set('af-lesrun', JSON.stringify([...lesRun(), id])); };
const lesKeep = () => store.drop('af-lesrun');
const lesAgain = () => { const L = learned(); for (const id of lesRun()) delete L[id]; store.set('af-learned', JSON.stringify(L)); lesKeep(); };
const lessonsOn = () => store.get('af-lessons') === '1';
if (store.get('af-lessons') === null) store.set('af-lessons', campAny() || Object.keys(best()).some((k) => +k !== TUTORIAL) ? '0' : '1');      // whoever has played before starts with the lessons off
OPTS.les = ['Lessons in battle', 'af-lessons', lessonsOn, () => { store.set('af-lessons', lessonsOn() ? '0' : '1'); if (!HOME) lesClose(); }];

const manualRow = () => (!HOME && naval() ? '<button class="row" data-go="how">How to play<span>▸</span></button>' : '<button class="row" data-go="how">Field manual<span>▸</span></button>');
MENU.how = () => {
  const bar = mnBack(MN.back, MN.back === 'pause' ? 'Battle' : 'Menu'); if (!HOME && naval()) return mnForm(bar, `<h1>How to play</h1>${navHow()}`);
  const L = learned(), n = MANUAL.filter((m) => L[m.id]).length;
  return mnForm(bar, `<h1>Field manual</h1><div class="hd"><span>Every rule of the game</span><span>${n} of ${MANUAL.length} learned</span></div>${HOME ? '<button class="row" data-tut="1">Play the tutorial, 5 minutes<span>▸</span></button>' : ''}<div class="topics">${MANUAL.map((m, i) => `<button class="row" data-topic="${i}">${m.t}<em class="${L[m.id] ? 'won' : ''}">${L[m.id] === 2 ? 'Tutorial' : L[m.id] ? 'Learned' : 'Not met yet'}</em></button>`).join('')}</div><h2>Lessons</h2>${mnSwitch('les')}<p class="small">A short lesson appears in battle when something first happens. Each one comes once.</p>${n ? '<button class="lnk" data-relearn="1">Show every lesson again</button>' : ''}`);
};
MENU.topic = () => { const m = MANUAL[MN.topic] || MANUAL[0], i = MANUAL.indexOf(m), nx = MANUAL[i + 1]; return mnForm(mnBack('how', 'All topics'), `<h1>${m.t}</h1><div class="hd"><span>Field manual</span><span>${i + 1} of ${MANUAL.length}</span></div>${m.b}${nx ? `<button class="row" data-topic="${i + 1}">Next: ${nx.t}<span>▸</span></button>` : ''}`); };
