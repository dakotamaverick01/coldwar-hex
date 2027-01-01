/* ============================================================
   GAME RULES: unit classes, sight + dead ground, smoke, combat odds, ambush bonus, commands, enemy AI,
   missions (Hold / Capture / Destroy), difficulty, objectives, points.
   Pure logic, no drawing: the page and the node test (tools/sim.mjs) both use it.
   Ideas ported from CWG3 (sight by real height, honest odds, utility-scoring AI with honest fog), rewritten for 1985.
   Hex = 125 m. 1 world unit = 12.5 m. Heights come from the real Hof terrain (already 1.4x stretched).
   North (negative rows) is the Soviet side of the river; south (positive rows) is yours.
   ============================================================ */
function makeRules(HX, TERR, opts = {}) {
  const K = HX.hexKey;
  const T = (r, c) => TERR.get(K(r, c));
  let rnd = opts.random || Math.random;

  /* ---- unit types. at = power vs armor, sa = power vs soft targets, arm = armor (0 soft .. 3 heavy) ---- */
  const CLASSES = {
    tank:  { name: 'Tank', good: 'Kills tanks and vehicles at range', weak: 'Anti-tank missiles from cover' },
    scout: { name: 'Scout', good: 'Sees far, moves fast', weak: 'Tanks' },
    at:    { name: 'Anti-tank', good: 'Kills tanks from far away', weak: 'Close range' },
    inf:   { name: 'Infantry', good: 'The only unit that can capture ground', weak: 'Artillery, open ground' },
    arty:  { name: 'Artillery', good: 'Hits anything your side can see; can fire smoke', weak: 'Anything that reaches it' },
    hq:    { name: 'HQ', good: 'Units within 6 hexes shoot better and steady faster', weak: 'Light armor' },
    heli:  { name: 'Helicopter', good: 'Flies over anything and fires after moving', weak: 'Anti-aircraft guns. Cannot hold ground' },
    aa:    { name: 'Anti-aircraft', good: 'Shoots down helicopters and drives off air strikes', weak: 'Tanks' },
    ship:  { name: 'Ship', good: 'Brings troops ashore', weak: 'Any gun that can see it' },
    eng:   { name: 'Engineers', good: 'Clear mines and roadblocks; lay mines', weak: 'Tanks. Cannot capture ground' },
    supply: { name: 'Supply', good: 'Refills ammo for units within 2 hexes', weak: 'No armor, no weapons' },
  };
  /* Every unit has a character (the owner, 21 Dec: "a lot more unit diversity"). good/weak = the lines the player reads.
     Extra traits: stab = share of accuracy kept after moving; thermal = sees through smoke; gm = missile fired through the gun
     beyond gun range; aa = power vs aircraft (with aaRange, aaAcc); air = helicopter; foot = no vehicles; stealth = hard to spot;
     area = rockets that also hit the neighbouring hexes. cost = price in points on the pick-your-force screen.
     Facts: the M1 and M60A3 of 1985 fire the same 105 mm gun, so at is equal. T-64B and T-80B fire the Kobra missile (4 km). */
  const TYPES = {
    // US
    M1:    { side: 'US', cls: 'tank',  label: 'M1 Abrams tanks', core: 'M1 Abrams', n: 4, short: 'M1', body: 'm1', cost: 18, fast: true, arm: 4, at: 4.5, sa: 3, range: 14, acc: 0.88, fall: 0.35, stab: 0.92, sight: 12, ammo: 6, value: 15,
             tip: 'Thick armor, fast', good: 'Heavy front armor. Accurate on the move.', weak: 'Side and rear armor.' },
    M60:   { side: 'US', cls: 'tank',  label: 'M60A3 tanks', core: 'M60A3', n: 4, short: 'M60', body: 'm60', cost: 13, fast: false, arm: 2, at: 4.5, sa: 3, range: 13, acc: 0.84, fall: 0.38, sight: 14, ammo: 6, value: 11, thermal: true,
             tip: 'Sees through smoke', good: 'Thermal sight: sees through smoke, spots hidden units sooner.', weak: 'Slow. Thinner armor than the M1.' },
    M3:    { side: 'US', cls: 'scout', label: 'M3 Bradley scouts', core: 'Bradley scout', n: 4, short: 'M3', body: 'bradley', cost: 9, fast: true, arm: 1, at: 3, sa: 3, range: 9, acc: 0.75, fall: 0.45, sight: 16, ammo: 6, value: 9,
             tip: 'Sees farthest', good: 'Longest sight of any US unit.', weak: 'Tanks. Light armor.' },
    ITV:   { side: 'US', cls: 'at',    label: 'M901 missile carriers', core: 'missile carrier', n: 2, short: 'ITV', body: 'itv', cost: 9, fast: false, arm: 1, at: 5.5, sa: 1, range: 20, min: 2, acc: 0.78, fall: 0.0, sight: 12, ammo: 4, value: 9, still: true, missile: true,
             tip: 'Long-range tank killer', good: 'Hits tanks at 20 hexes.', weak: 'Cannot fire after moving, or at an adjacent hex.' },
    INF:   { side: 'US', cls: 'inf',   label: 'Rifle platoon', core: 'rifle platoon', n: 4, short: 'INF', body: 'm113', cost: 8, fast: false, arm: 0, at: 4, sa: 3, range: 6, acc: 0.70, fall: 0.40, sight: 10, ammo: 6, value: 8, inf: true, hide: 0.55, aa: 1.2, aaRange: 8, aaAcc: 0.22,
             tip: 'Captures objectives', good: 'The only US unit that can capture. Stingers against helicopters.', weak: 'Artillery. Open ground.' },
    M2:    { side: 'US', cls: 'inf',   label: 'Bradley infantry', core: 'Bradley infantry', n: 4, short: 'M2', body: 'bradley', cost: 13, fast: true, arm: 1, at: 3.5, sa: 4, range: 8, acc: 0.74, fall: 0.42, sight: 12, ammo: 6, value: 12, inf: true, hide: 0.75, aa: 1.2, aaRange: 8, aaAcc: 0.22,
             tip: 'Fast infantry with a cannon', good: 'Captures objectives. Twice the speed and range of a rifle platoon.', weak: 'Tanks. Costs more than a rifle platoon.' },
    LEO:   { side: 'US', cls: 'tank',  label: 'West German Leopards', n: 3, short: 'LEO', body: 'leo1', cost: 12, fast: true, arm: 1.5, at: 4.5, sa: 3, range: 14, acc: 0.86, fall: 0.36, stab: 0.85, sight: 12, ammo: 6, value: 11,
             tip: 'Fast, long gun, thin armor', good: 'Fast. Accurate at long range.', weak: 'Thin armor. Three tanks to a platoon.' },
    DRAG:  { side: 'US', cls: 'at',    label: 'Dragon teams', core: 'Dragon team', n: 3, short: 'DRG', body: 'm113', cost: 5, fast: false, arm: 0, at: 4.5, sa: 1, range: 8, min: 1, acc: 0.62, fall: 0.15, sight: 9, ammo: 3, value: 5, still: true, missile: true, foot: true, stealth: 0.6,
             tip: 'Cheap tank ambush', good: 'Hard to spot in cover. Kills tanks at short range.', weak: 'Slow, 3 missiles. Cannot fire after moving, cannot capture.' },
    M106:  { side: 'US', cls: 'arty',  label: 'M106 mortars', core: 'mortars', n: 2, short: 'MOR', body: 'm106', cost: 8, fast: false, arm: 1, at: 2, sa: 3, range: 30, min: 3, acc: 0.42, fall: 0.0, sight: 8, ammo: 4, value: 8, indirect: true, smoke: 2,
             tip: 'Hits what others can see', good: 'Fires over hills. Lays smoke.', weak: 'Direct fire.' },
    M163:  { side: 'US', cls: 'aa',    label: 'Vulcan guns', n: 2, short: 'VUL', body: 'm163', cost: 6, fast: false, arm: 1, at: 1, sa: 4, range: 7, acc: 0.72, fall: 0.4, sight: 12, ammo: 6, value: 6, aa: 3, aaRange: 11, aaAcc: 0.6,
             tip: 'Shoots down helicopters', good: 'Shoots down helicopters. Strong against infantry.', weak: 'Tanks.' },
    AH1:   { side: 'US', cls: 'heli',  label: 'Cobra gunships', n: 2, short: 'AH-1', body: 'ah1', cost: 18, fast: true, air: true, arm: 0, at: 5.5, sa: 3, range: 20, min: 2, acc: 0.74, fall: 0.1, stab: 1, sight: 14, ammo: 4, value: 18, missile: true,
             tip: 'Flying tank killer', good: 'Ignores terrain. Kills tanks at 20 hexes, even after moving.', weak: 'Shilkas and infantry missiles. Cannot capture.' },
    M35:   { side: 'US', cls: 'supply', label: 'M35 supply trucks', core: 'supply truck', n: 2, short: 'SUP', body: 'm35', cost: 4, fast: true, arm: 0, at: 0, sa: 0, range: 0, acc: 0, fall: 0, sight: 8, ammo: 0, value: 4, truck: true,
             tip: 'Refills ammo', good: 'Units within 2 hexes get 2 ammo a turn. Never runs out.', weak: 'No armor, no weapons.' },
    ENG:   { side: 'US', cls: 'eng',   label: 'Combat engineers', n: 3, short: 'ENG', body: 'm113e', cost: 7, fast: false, arm: 0.5, at: 3, sa: 3, range: 3, acc: 0.66, fall: 0.4, sight: 10, ammo: 6, value: 8, eng: true, mines: 3, hide: 0.75,
             tip: 'Clears and lays mines', good: 'Rest next to mines or a roadblock: cleared. Dig in: mines in the hex ahead, 3 times.', weak: 'Tanks. Cannot capture.' },
    M577:  { side: 'US', cls: 'hq',    label: 'Command post', core: 'command post', n: 1, short: 'HQ', body: 'm577', cost: 0, fast: false, arm: 1, at: 0, sa: 1, range: 3, acc: 0.40, fall: 0.5, sight: 12, ammo: 4, value: 15, hq: true,
             good: 'Units within 6 hexes shoot better and recover morale faster.', weak: 'Light armor. Losing it hurts morale everywhere.' },
    // Danish: the army on Zealand in 1985 had Centurions with the 105 mm gun, M41 light tanks for its scouts, and TOW missiles
    CENT:  { side: 'US', cls: 'tank',  label: 'Centurion tanks', core: 'Centurion', n: 3, short: 'CENT', body: 'cent', cost: 11, fast: false, arm: 2, at: 4.5, sa: 3, range: 13, acc: 0.82, fall: 0.40, sight: 12, ammo: 6, value: 10,
             tip: 'Good gun, slow', good: 'The same gun as the M60. Thick front armor for its age.', weak: 'Slow. Three tanks to a platoon.' },
    M41:   { side: 'US', cls: 'scout', label: 'M41 light tanks', core: 'light tank', n: 3, short: 'M41', body: 'm41', cost: 8, fast: true, arm: 0.8, at: 3, sa: 3, range: 10, acc: 0.76, fall: 0.45, sight: 15, ammo: 6, value: 8,
             tip: 'Sees far, moves fast', good: 'Longest sight of the Danish units. Fast.', weak: 'Thin armor. Its gun is weak against new tanks.' },
    TOW:   { side: 'US', cls: 'at',    label: 'TOW teams', core: 'TOW team', n: 2, short: 'TOW', body: 'm113', cost: 8, fast: false, arm: 0, at: 5.5, sa: 1, range: 20, min: 2, acc: 0.76, fall: 0.0, sight: 12, ammo: 4, value: 7, still: true, missile: true, foot: true, stealth: 0.7,
             tip: 'Hits ships and tanks far away', good: 'Hits tanks and ships at 20 hexes. Hard to spot in cover.', weak: 'On foot. Cannot fire after moving.' },
    // Arctic Norway: the Norwegian brigade had Leopard 1s, rebuilt Chaffee light tanks (NM-116) and Bv 206 band wagons; the Marines came with M60A1s
    DLEO:  { side: 'US', sym: 'NLEO', cls: 'tank',  label: 'Dutch Leopard tanks', core: 'Leopard', n: 3, short: 'LEO', body: 'leo1', cost: 12, fast: true, arm: 1.5, at: 4.5, sa: 3, range: 14, acc: 0.86, fall: 0.36, stab: 0.85, sight: 12, ammo: 6, value: 11,
             tip: 'Fast, long gun, thin armor', good: 'Fast. Accurate at long range.', weak: 'Thin armor. Three tanks to a platoon.' },
    NLEO:  { side: 'US', cls: 'tank',  label: 'Leopard 1 tanks', core: 'Leopard', n: 3, short: 'LEO', body: 'leo1', cost: 12, fast: true, arm: 1.5, at: 4.5, sa: 3, range: 14, acc: 0.86, fall: 0.36, stab: 0.85, sight: 12, ammo: 6, value: 11,
             tip: 'Fast, long gun, thin armor', good: 'Fast. Accurate at long range.', weak: 'Thin armor. Three tanks to a platoon.' },
    NM116: { side: 'US', cls: 'scout', label: 'NM-116 light tanks', core: 'light tank', n: 2, short: '116', body: 'nm116', cost: 7, fast: true, arm: 0.7, at: 4, sa: 3, range: 10, acc: 0.76, fall: 0.45, sight: 15, ammo: 6, value: 7,
             tip: 'Sees far, 90 mm gun', good: 'Longest sight of the Norwegian units. Its gun can kill a T-55.', weak: 'Thin armor. Two tanks to a section.' },
    BV:    { side: 'US', cls: 'supply', label: 'Bv 206 band wagons', core: 'band wagon', n: 2, short: 'SUP', body: 'bv206', cost: 4, fast: true, arm: 0, at: 0, sa: 0, range: 0, acc: 0, fall: 0, sight: 8, ammo: 0, value: 4, truck: true, swim: true,
             tip: 'Refills ammo, swims', good: 'Units within 2 hexes get 2 ammo a turn. Swims across water.', weak: 'No armor, no weapons.' },
    MAR:   { side: 'US', cls: 'inf',   label: 'Marine rifle platoon', n: 4, short: 'USMC', body: 'm113', cost: 9, fast: false, arm: 0, at: 3.5, sa: 3.5, range: 5, acc: 0.72, fall: 0.35, sight: 10, ammo: 6, value: 9, inf: true, foot: true, stealth: 0.75, hide: 0.75, aa: 1.4, aaRange: 8, aaAcc: 0.26,
             tip: 'Captures objectives, on foot', good: 'Captures objectives. Hard to spot in cover. Stingers and Dragons.', weak: 'On foot. Artillery, open ground.' },
    M60M:  { side: 'US', cls: 'tank',  label: 'Marine M60A1 tanks', n: 4, short: 'M60', body: 'm60', cost: 12, fast: false, arm: 2, at: 4.5, sa: 3, range: 13, acc: 0.80, fall: 0.40, stab: 0.75, sight: 11, ammo: 6, value: 11,
             tip: 'Heavy, four to a platoon', good: 'Thick front armor. Four tanks to a platoon.', weak: 'Slow. No thermal sight.' },
    // The Salang road (31 Dec): a Green Beret team and the Afghan fighters it lives with, all on foot. Men and battle invented, weapons of the time; real Stingers reached the fighters in September 1986
    SFHQ:  { side: 'US', sym: 'M577', cls: 'hq',    label: 'Captain Cole’s command team', core: 'command team', n: 2, short: 'HQ', body: 'team', cost: 0, fast: false, arm: 0, at: 0, sa: 2, range: 4, acc: 0.6, fall: 0.4, sight: 14, ammo: 4, value: 15, hq: true, foot: true, stealth: 0.55,
             good: 'Units within 6 hexes shoot better and recover morale faster.', weak: 'No armor. Losing it hurts morale everywhere.' },
    SF:    { side: 'US', sym: 'INFT', cls: 'inf',   label: 'Green Berets', core: 'Green Beret team', n: 3, short: 'SF', body: 'team', cost: 10, fast: false, arm: 0, at: 4.5, sa: 3.5, range: 8, acc: 0.74, fall: 0.3, sight: 14, ammo: 5, value: 10, inf: true, foot: true, stealth: 0.55, hide: 0.75, look: 'sf', charge: true, mines: 1,
             tip: 'Can mine the road', good: 'Sees farthest. Dragon missiles. Can mine a road within two hexes, once.', weak: 'Few men. Artillery, gunships.' },
    MUJ:   { side: 'US', sym: 'INFT', cls: 'inf',   label: 'Afghan fighters', core: 'Afghan fighters', n: 4, short: 'AFG', body: 'team', cost: 6, fast: false, arm: 0, at: 3, sa: 3, range: 5, acc: 0.66, fall: 0.4, sight: 11, ammo: 6, value: 7, inf: true, foot: true, stealth: 0.6, hide: 0.75, climb: true, look: 'muj',
             tip: 'Fast on steep ground', good: 'Climb faster than anyone. Rocket launchers for trucks. Hard to spot in rocks.', weak: 'Short range. Tanks in the open.' },
    DSHK:  { side: 'US', sym: 'M163', cls: 'aa',    label: 'Heavy machine gun', core: 'heavy machine gun', n: 2, short: 'MG', body: 'team', cost: 5, fast: false, arm: 0, at: 1.5, sa: 4, range: 10, acc: 0.66, fall: 0.45, sight: 11, ammo: 6, value: 6, still: true, foot: true, stealth: 0.75, aa: 1.6, aaRange: 9, aaAcc: 0.3, climb: true, look: 'muj',
             tip: 'Tears up trucks', good: 'Destroys trucks and light armor at 10 hexes. Can hit helicopters.', weak: 'Cannot fire after moving. Tanks.' },
    STNG:  { side: 'US', sym: 'M163', cls: 'aa',    label: 'Stinger team', core: 'Stinger team', n: 2, short: 'STG', body: 'team', cost: 7, fast: false, arm: 0, at: 0, sa: 1.5, range: 3, acc: 0.6, fall: 0.4, sight: 12, ammo: 4, value: 8, foot: true, stealth: 0.55, aa: 4.5, aaRange: 14, aaAcc: 0.62, look: 'sf',
             tip: 'Shoots down helicopters', good: 'Shoots down Hinds at 14 hexes. Hard to spot.', weak: 'Almost nothing against troops on the ground.' },
    MORT:  { side: 'US', sym: 'M106', cls: 'arty',  label: '82 mm mortars', core: 'mortars', n: 2, short: 'MOR', body: 'team', cost: 6, fast: false, arm: 0, at: 1.5, sa: 3.5, range: 24, min: 2, acc: 0.42, fall: 0, sight: 8, ammo: 4, value: 7, indirect: true, smoke: 1, still: true, foot: true, climb: true, look: 'muj',
             tip: 'Hits what others can see', good: 'Fires over ridges. Lays smoke once.', weak: 'Direct fire. Cannot fire after moving.' },
    MULE:  { side: 'US', sym: 'M35', cls: 'supply', label: 'Mule train', core: 'mule train', n: 2, short: 'SUP', body: 'mule', cost: 3, fast: false, arm: 0, at: 0, sa: 0, range: 0, acc: 0, fall: 0, sight: 8, ammo: 0, value: 4, truck: true, foot: true, climb: true, stealth: 0.8, look: 'muj',
             tip: 'Refills ammo, climbs', good: 'Units within 2 hexes get 2 ammo a turn. Goes where no truck can.', weak: 'No armor, no weapons.' },
    // The British Army of the Rhine on Lüneburg Heath, autumn 1985 (31 Dec). Models: neon/british.js. Three tanks to a troop; Challenger with its thermal sight since 1983
    CHAL:  { side: 'US', sym: 'M1', cls: 'tank',  label: 'Challenger tanks', core: 'Challenger', n: 3, short: 'CHAL', body: 'challenger', cost: 17, fast: false, arm: 4.5, at: 5, sa: 3, range: 15, acc: 0.86, fall: 0.35, stab: 0.85, sight: 14, ammo: 6, value: 15, thermal: true,
             tip: 'Sees through smoke', good: 'The thickest armor here. Thermal sight sees through smoke.', weak: 'Side and rear armor. Three tanks to a troop.' },
    CHIEF: { side: 'US', sym: 'M60', cls: 'tank',  label: 'Chieftain tanks', core: 'Chieftain', n: 3, short: 'CHF', body: 'chieftain', cost: 12, fast: false, arm: 3, at: 5, sa: 3, range: 15, acc: 0.82, fall: 0.38, stab: 0.7, sight: 12, ammo: 6, value: 11,
             tip: 'Big gun, weak engine', good: '120 mm gun, the longest reach of any tank here.', weak: 'Slow. Can’t see through smoke.' },
    SCIM:  { side: 'US', sym: 'M3', cls: 'scout', label: 'Scimitar scouts', core: 'Scimitar scout', n: 4, short: 'SCIM', body: 'scimitar', cost: 7, fast: true, arm: 0.5, at: 2, sa: 3.5, range: 8, acc: 0.74, fall: 0.45, sight: 16, ammo: 6, value: 7,
             tip: 'Sees farthest', good: 'Longest sight. Fast on soft ground.', weak: 'Thin armor. Its gun can’t hurt a tank from the front.' },
    STRIK: { side: 'US', sym: 'ITV', cls: 'at',    label: 'Striker missile carriers', core: 'missile carrier', n: 2, short: 'STR', body: 'striker', cost: 9, fast: true, arm: 0.5, at: 5.5, sa: 1, range: 20, min: 2, acc: 0.76, fall: 0.0, sight: 12, ammo: 5, value: 9, still: true, missile: true,
             tip: 'Long-range tank killer', good: 'Swingfire missiles hit tanks at 20 hexes.', weak: 'Can’t fire after moving. Thin armor.' },
    UKINF: { side: 'US', sym: 'INF', cls: 'inf',   label: 'British rifle platoon', core: 'rifle platoon', n: 4, short: 'INF', body: 'fv432', cost: 8, fast: false, arm: 0, at: 3.5, sa: 3.2, range: 6, acc: 0.72, fall: 0.40, sight: 10, ammo: 6, value: 8, inf: true, hide: 0.55, aa: 1, aaRange: 7, aaAcc: 0.2, look: 'uk',
             tip: 'Captures objectives', good: 'The only British unit that can capture.', weak: 'Artillery. Open ground.' },
    MILAN: { side: 'US', sym: 'DRAG', cls: 'at',    label: 'MILAN teams', core: 'MILAN team', n: 3, short: 'MIL', body: 'team', cost: 7, fast: false, arm: 0, at: 5, sa: 1, range: 15, min: 1, acc: 0.72, fall: 0.05, sight: 11, ammo: 4, value: 6, still: true, missile: true, foot: true, stealth: 0.6, look: 'uk',
             tip: 'Hidden tank killer', good: 'Hard to spot in cover. Kills tanks at 15 hexes.', weak: 'On foot. Can’t fire after moving, can’t capture.' },
    UKMOR: { side: 'US', sym: 'M106', cls: 'arty',  label: 'FV432 mortars', core: 'mortars', n: 2, short: 'MOR', body: 'fv432_mortar', cost: 8, fast: false, arm: 1, at: 1.5, sa: 3.2, range: 28, min: 3, acc: 0.44, fall: 0.0, sight: 8, ammo: 5, value: 8, indirect: true, smoke: 2,
             tip: 'Hits what others can see', good: 'Fires over hills. Lays smoke.', weak: 'Direct fire.' },
    RAP:   { side: 'US', sym: 'M163', cls: 'aa',    label: 'Tracked Rapiers', n: 2, short: 'RAP', body: 'tracked_rapier', cost: 7, fast: false, arm: 0.5, at: 0, sa: 0.5, range: 3, acc: 0.4, fall: 0.4, sight: 13, ammo: 4, value: 8, aa: 4.5, aaRange: 16, aaAcc: 0.6,
             tip: 'Shoots down helicopters', good: 'Shoots down helicopters at 16 hexes.', weak: 'Useless against anything on the ground.' },
    LYNX:  { side: 'US', sym: 'AH1', cls: 'heli',  label: 'Lynx helicopters', n: 2, short: 'LYNX', body: 'lynx_tow', cost: 16, fast: true, air: true, arm: 0, at: 5.5, sa: 0.5, range: 20, min: 2, acc: 0.74, fall: 0.1, stab: 1, sight: 14, ammo: 4, value: 17, missile: true,
             tip: 'Flying tank killer', good: 'Ignores terrain. TOW missiles hit tanks at 20 hexes, even after moving.', weak: 'Shilkas and infantry missiles. No gun. Can’t capture.' },
    BED:   { side: 'US', sym: 'M35', cls: 'supply', label: 'Bedford supply trucks', core: 'supply truck', n: 2, short: 'SUP', body: 'bedford_mk', cost: 4, fast: true, arm: 0, at: 0, sa: 0, range: 0, acc: 0, fall: 0, sight: 8, ammo: 0, value: 4, truck: true,
             tip: 'Refills ammo', good: 'Units within 2 hexes get 2 ammo a turn. Never runs out.', weak: 'No armor, no weapons.' },
    UKHQ:  { side: 'US', sym: 'M577', cls: 'hq',    label: 'Sultan command post', core: 'command post', n: 1, short: 'HQ', body: 'sultan', cost: 0, fast: true, arm: 0.5, at: 0, sa: 1, range: 3, acc: 0.40, fall: 0.5, sight: 12, ammo: 4, value: 15, hq: true,
             good: 'Units within 6 hexes shoot better and recover morale faster.', weak: 'Thin armor. Losing it hurts morale everywhere.' },
    // Soviet
    T62:   { side: 'SU', sym: 'T72', cls: 'tank',  label: 'T-62 tanks', n: 3, short: 'T-62', body: 't62', fast: false, arm: 2, at: 4.5, sa: 3, range: 11, acc: 0.68, fall: 0.5, sight: 9, ammo: 6, value: 9, elev: 16,
             good: 'Strong gun, thick front.', weak: 'Its gun can’t aim up a steep slope. Thin roof.' },
    BTR70: { side: 'SU', sym: 'BTR', cls: 'inf',   label: 'BTR-70 infantry', n: 3, short: 'BTR', body: 'btr70', fast: true, arm: 0.3, at: 2, sa: 2.5, range: 6, acc: 0.6, fall: 0.5, sight: 11, ammo: 6, value: 7, inf: true, hide: 0.8, swim: true, aa: 1, aaRange: 7, aaAcc: 0.18, elev: 30,
             good: 'Its infantry gets out and climbs after you.', weak: 'Paper-thin armor.' },
    ZU23:  { side: 'SU', sym: 'ZSU', cls: 'aa',    label: 'Gun trucks', n: 2, short: 'ZU23', body: 'zu23', fast: true, arm: 0, at: 1.5, sa: 4.5, range: 10, acc: 0.68, fall: 0.4, sight: 12, ammo: 6, value: 8, aa: 2.5, aaRange: 11, aaAcc: 0.5,
             good: 'Twin 23 mm cannon that aims all the way up.', weak: 'No armor.' },
    FUEL:  { side: 'SU', sym: 'URAL', cls: 'supply', label: 'Fuel trucks', n: 3, short: 'FUEL', body: 'fuel', fast: true, arm: 0, at: 0, sa: 0, range: 0, acc: 0, fall: 0, sight: 8, ammo: 0, value: 12, truck: true, fuel: true,
             good: 'Fuel for a whole division.', weak: 'Burns at the first hit.' },
    MTLB:  { side: 'SU', cls: 'inf',   label: 'MT-LB infantry', n: 3, short: 'MTLB', body: 'mtlb', fast: true, arm: 0.3, at: 2.5, sa: 2.5, range: 5, acc: 0.6, fall: 0.5, sight: 10, ammo: 6, value: 7, inf: true, hide: 0.8, swim: true, aa: 1, aaRange: 7, aaAcc: 0.18,
             good: 'Swims rivers. Captures ground. Wide tracks for snow.', weak: 'Paper-thin armor. A machine gun is its only weapon.' },
    BMD:   { side: 'SU', cls: 'inf',   label: 'BMD airborne infantry', n: 3, short: 'BMD', body: 'bmd', fast: true, arm: 0.5, at: 3, sa: 3, range: 6, acc: 0.62, fall: 0.5, sight: 10, ammo: 5, value: 8, inf: true, hide: 0.8, swim: true, aa: 1.2, aaRange: 7, aaAcc: 0.2,
             good: 'Dropped by parachute. Fast. Captures ground.', weak: 'Aluminum armor. Far from its supplies.' },
    T80:   { side: 'SU', cls: 'tank',  label: 'T-80 tanks', n: 3, short: 'T-80', body: 't80', fast: true, arm: 3.5, at: 5, sa: 3, range: 12, acc: 0.78, fall: 0.42, stab: 0.85, sight: 11, ammo: 6, value: 16, gm: { range: 18, acc: 0.6, at: 5 },
             good: 'Fast, heavy armor, fires missiles from its gun.', weak: 'TOW missiles. Side shots.' },
    T64:   { side: 'SU', cls: 'tank',  label: 'T-64 tanks', n: 3, short: 'T-64', body: 't64', fast: false, arm: 3, at: 5, sa: 3, range: 12, acc: 0.74, fall: 0.45, sight: 10, ammo: 6, value: 13, gm: { range: 16, acc: 0.5, at: 5 },
             good: 'Good armor. When still, its missiles outrange your tanks.', weak: 'Slow. No missiles after moving.' },
    T72:   { side: 'SU', cls: 'tank',  label: 'T-72 tanks', n: 3, short: 'T-72', body: 't72', fast: true, arm: 2.5, at: 5, sa: 3, range: 12, acc: 0.72, fall: 0.47, sight: 10, ammo: 6, value: 11,
             good: 'Strong gun.', weak: 'Inaccurate at long range.' },
    T55:   { side: 'SU', cls: 'tank',  label: 'East German T-55s', n: 4, short: 'T-55', body: 't55', fast: false, arm: 1.5, at: 3.5, sa: 3, range: 10, acc: 0.64, fall: 0.5, sight: 9, ammo: 6, value: 7,
             good: 'Four tanks to a platoon.', weak: 'Thin armor, weak gun, poor sights.' },
    DDR:   { side: 'US', cls: 'tank',  label: 'Wendt’s T-55s', n: 4, short: 'T-55', body: 't55', cost: 7, fast: false, arm: 1.5, at: 3.5, sa: 3, range: 10, acc: 0.64, fall: 0.5, sight: 9, ammo: 6, value: 7,
             good: 'Four tanks to a platoon.', weak: 'Thin armor, weak gun, poor sights.' },
    T55N:  { side: 'SU', cls: 'tank',  label: 'T-55 tanks', n: 3, short: 'T-55', body: 't55', fast: false, arm: 1.5, at: 3.5, sa: 3, range: 10, acc: 0.66, fall: 0.5, sight: 9, ammo: 6, value: 8,
             good: 'The naval infantry’s own tanks.', weak: 'Thin armor, weak gun, poor sights.' },
    LST:   { side: 'SU', cls: 'ship',  label: 'Landing ship', n: 5, short: 'SHIP', body: 'landing_ship', ship: true, fast: false, arm: 1, at: 0, sa: 0, range: 0, acc: 0, fall: 0, sight: 10, ammo: 0, value: 8,
             good: 'Carries two platoons.', weak: 'Slow and large. If it sinks, both platoons are lost.' },
    HOV:   { side: 'SU', cls: 'ship',  label: 'Hovercraft', n: 3, short: 'HOVER', body: 'hovercraft_su', ship: true, fast: true, arm: 0.5, at: 0, sa: 0, range: 0, acc: 0, fall: 0, sight: 10, ammo: 0, value: 6,
             good: 'Passes over steel obstacles.', weak: 'Thin skin. If it sinks, its platoon is lost.' },
    FERRY: { side: 'SU', cls: 'ship',  label: 'Car ferry', n: 5, short: 'FERRY', body: 'ferry', ship: true, ferry: true, fast: false, arm: 0.5, at: 0, sa: 0, range: 0, acc: 0, fall: 0, sight: 10, ammo: 0, value: 8,
             good: 'Carries a company of tanks.', weak: 'No armor. It needs the quay in the harbor.' },
    BRDM:  { side: 'SU', cls: 'scout', label: 'BRDM-2 scouts', n: 3, short: 'BRDM', body: 'brdm', fast: true, arm: 0, at: 1, sa: 2, range: 6, acc: 0.65, fall: 0.5, sight: 14, ammo: 6, value: 6, swim: true,
             good: 'Fast. Swims rivers.', weak: 'No real armor.' },
    ATGM:  { side: 'SU', cls: 'at',    label: '9P148 missile carriers', n: 3, short: 'ATGM', body: 'brdmat', fast: true, arm: 0, at: 5, sa: 1, range: 16, min: 2, acc: 0.66, fall: 0.0, sight: 10, ammo: 4, value: 9, still: true, swim: true, missile: true,
             good: 'Long-range tank killer.', weak: 'No armor. Cannot fire after moving.' },
    BMP2:  { side: 'SU', cls: 'inf',   label: 'BMP-2 infantry', n: 3, short: 'BMP2', body: 'bmp2', fast: true, arm: 1, at: 3.5, sa: 4, range: 8, acc: 0.68, fall: 0.45, sight: 11, ammo: 6, value: 11, inf: true, hide: 0.8, swim: true, aa: 1.6, aaRange: 9, aaAcc: 0.3,
             good: 'Cannon beats infantry and light vehicles, can hit helicopters.', weak: 'Tanks.' },
    BMP:   { side: 'SU', cls: 'inf',   label: 'BMP-1 infantry', n: 3, short: 'BMP', body: 'bmp', fast: true, arm: 1, at: 3, sa: 3, range: 6, acc: 0.62, fall: 0.5, sight: 10, ammo: 6, value: 9, inf: true, hide: 0.8, swim: true, aa: 1, aaRange: 7, aaAcc: 0.18,
             good: 'Captures ground. Swims rivers.', weak: 'Thin armor.' },
    BTR:   { side: 'SU', cls: 'inf',   label: 'BTR-60 infantry', n: 3, short: 'BTR', body: 'btr', fast: true, arm: 0, at: 2, sa: 2.5, range: 5, acc: 0.6, fall: 0.5, sight: 10, ammo: 6, value: 6, inf: true, hide: 0.8, swim: true, aa: 1, aaRange: 7, aaAcc: 0.18,
             good: 'Captures ground. Fast on roads.', weak: 'No armor.' },
    VDV:   { side: 'SU', cls: 'inf',   label: 'Paratroopers', n: 4, short: 'PARA', body: 'bmp', fast: false, arm: 0, at: 3, sa: 3.5, range: 4, acc: 0.66, fall: 0.4, sight: 10, ammo: 5, value: 8, inf: true, foot: true, stealth: 0.75, aa: 1.2, aaRange: 7, aaAcc: 0.2,
             good: 'Land behind your lines. Capture ground.', weak: 'On foot. Artillery, cannon, open ground.' },
    S2S1:  { side: 'SU', cls: 'arty',  label: '2S1 howitzers', n: 3, short: '2S1', body: 'gun', fast: false, arm: 1, at: 2, sa: 3, range: 40, min: 4, acc: 0.40, fall: 0.0, sight: 8, ammo: 4, value: 10, indirect: true, smoke: 2,
             good: 'Fires over hills. Lays smoke.', weak: 'Direct fire.' },
    BM21:  { side: 'SU', cls: 'arty',  label: 'BM-21 rocket trucks', n: 2, short: 'BM21', body: 'bm21', fast: true, arm: 0, at: 1.5, sa: 4, range: 45, min: 8, acc: 0.5, fall: 0.0, sight: 6, ammo: 2, value: 10, indirect: true, area: true,
             good: 'Rockets also hit neighboring hexes.', weak: 'Two salvos. No armor.' },
    ZSU:   { side: 'SU', cls: 'aa',    label: 'Shilka guns', n: 2, short: 'ZSU', body: 'zsu23', fast: false, arm: 0.5, at: 1, sa: 4, range: 8, acc: 0.72, fall: 0.4, sight: 12, ammo: 6, value: 9, aa: 3, aaRange: 13, aaAcc: 0.6,
             good: 'Shoots down helicopters, drives off air strikes.', weak: 'Thin armor.' },
    MI24:  { side: 'SU', cls: 'heli',  label: 'Hind gunships', n: 2, short: 'HIND', body: 'mi24', fast: true, air: true, arm: 1, at: 4.5, sa: 4, range: 15, min: 2, acc: 0.62, fall: 0.2, stab: 1, sight: 12, ammo: 4, value: 18, missile: true,
             good: 'Armored. Hits tanks and infantry.', weak: 'Vulcans. Infantry Stingers.' },
    URAL:  { side: 'SU', cls: 'supply', label: 'Ural-375 supply trucks', n: 2, short: 'SUP', body: 'ural', fast: true, arm: 0, at: 0, sa: 0, range: 0, acc: 0, fall: 0, sight: 8, ammo: 0, value: 8, truck: true,
             good: 'Refills enemy ammo.', weak: 'No armor, no weapons.' },
    BMPK:  { side: 'SU', cls: 'hq',    label: 'Command BMP', n: 1, short: 'HQ', body: 'bmp', fast: true, arm: 1, at: 1, sa: 2, range: 4, acc: 0.45, fall: 0.5, sight: 10, ammo: 4, value: 15, hq: true, swim: true,
             good: 'Units near it shoot better and recover faster.', weak: 'Losing it hurts morale everywhere.' },
  };
  /* COMMANDING THE SOVIETS (31 Dec, M.nation 'SU'): the player is still side 'US' and the computer 'SU' everywhere in the code; only the platoons change hands.
     Price, shop line, short name, and what the card says when the platoon is yours */
  const REDS = {
    T80:  [15, 'Fast, thick armor', 'T-80', 'Heavy front armor, fast. Standing still, it fires missiles at 18 hexes.', 'Side and rear armor. TOW missiles.'],
    T64:  [12, 'Missiles from its gun', 'T-64', 'Good armor. Standing still, it fires missiles at 16 hexes.', 'Slow. No missiles after moving.'],
    T72:  [10, 'Fast and strong', 'T-72', 'Fast. A bigger gun than the Abrams.', 'Misses more at long range. Side armor.'],
    BMP2: [9, 'Fast infantry with a cannon', 'BMP-2', 'Captures objectives. Swims. Its cannon can hit helicopters.', 'Tanks.'],
    BMP:  [7, 'Captures and swims', 'BMP-1', 'Captures objectives. Swims the river anywhere.', 'Thin armor.'],
    BTR:  [5, 'Cheap, captures and swims', 'BTR-60', 'Captures objectives. Swims. Fast on roads.', 'No armor.'],
    BRDM: [4, 'Fast scouts that swim', 'BRDM', 'Sees farther than your tanks. Swims.', 'No armor.'],
    ATGM: [8, 'Kills tanks far away', 'missile carrier', 'Hits tanks at 16 hexes.', 'No armor. Cannot fire after moving.'],
    S2S1: [9, 'Hits what others can see', 'howitzers', 'Fires over hills. Lays smoke.', 'Direct fire.'],
    BM21: [8, 'Rockets on seven hexes', 'rocket trucks', 'Also hits the six hexes around the target.', 'Two salvos. No armor.'],
    ZSU:  [6, 'Shoots down helicopters', 'Shilkas', 'Shoots down helicopters, drives off air strikes.', 'Thin armor.'],
    MI24: [16, 'Flying tank killer', 'Hinds', 'Ignores terrain. Hits tanks at 15 hexes, even after moving.', 'Vulcans and Stingers. Cannot capture.'],
    URAL: [4, 'Refills ammo', 'supply truck', 'Units within 2 hexes get 2 ammo a turn. Never runs out.', 'No armor, no weapons.'],
    BMPK: [0, '', 'command BMP', 'Units within 6 hexes shoot better and recover morale faster.', 'Light armor. Losing it hurts morale everywhere.'],
  };
  for (const [t, [cost, tip, core]] of Object.entries(REDS)) Object.assign(TYPES[t], { cost, tip, core });
  const BLUES = { INF: ['Captures ground. Stingers against helicopters, Dragons against tanks.', 'Artillery. Open ground.'], M35: ['Refills their ammo.', 'No armor, no weapons.'], M577: ['Units near it shoot better and recover faster.', 'Light armor. Losing it hurts their morale everywhere.'], M3: ['Sees farther than anything you have.', 'Tanks. Light armor.'], ITV: ['Hits your tanks at 20 hexes.', 'Cannot fire after moving, or at an adjacent hex.'], M1: ['Heavy front armor. Accurate on the move.', 'Side and rear armor.'] };
  function redTexts() { Object.assign(TYPES.DDR, { label: 'East German T-55s', good: 'Steady in a prepared position.', weak: 'Old gun, thin armor.' }); for (const [t, x] of Object.entries(REDS)) { TYPES[t].good = x[3]; TYPES[t].weak = x[4]; } for (const [t, x] of Object.entries(BLUES)) [TYPES[t].good, TYPES[t].weak] = x; }      // called by setupMission; a new battle makes new rules
  /* people and vehicles that belong to a story (31 Dec). civ: no weapons, `auto` = hexes per move point on the autobahn, and the enemy shoots at them last. Not in any shop */
  Object.assign(TYPES, {
    BUS:   { side: 'US', cls: 'supply', label: 'Refugee buses', n: 3, short: 'BUS', body: 'coach', sym: 'M35', noun: 'Buses', civ: true, auto: 2.5, fast: false, arm: 0, at: 0, sa: 0, range: 0, acc: 0, fall: 0, sight: 6, ammo: 0, value: 10,
             good: 'Forty people on each bus.', weak: 'No weapons, no armor.' },
    WCAR:  { side: 'US', cls: 'supply', label: 'Radio car', n: 3, short: 'RADIO', body: 'brdm', sym: 'M577', noun: 'Radio cars', civ: true, cross: true, auto: 5.5, fast: true, arm: 0, at: 0, sa: 0, range: 0, acc: 0, fall: 0, sight: 8, ammo: 0, value: 10,
             tip: 'Radio', good: 'Colonel Wendt sits in it.', weak: 'Cannot fight. Keep it away from the enemy.' },
    PMP:   { side: 'SU', cls: 'supply', label: 'Bridge trucks', n: 6, short: 'BRIDGE', body: 'ural', sym: 'URAL', civ: true, fast: true, arm: 1, at: 0, sa: 0, range: 0, acc: 0, fall: 0, sight: 4, ammo: 0, value: 20,
             good: 'Builds a floating bridge in three turns.', weak: 'No weapons.' },
    CREW:  { side: 'US', cls: 'supply', label: 'Radio crew', n: 3, short: 'CREW', body: 'm577', sym: 'M577', noun: 'Carriers', civ: true, fast: false, arm: 1, at: 0, sa: 0, range: 0, acc: 0, fall: 0, sight: 8, ammo: 0, value: 10,
             good: 'Sergeant Keller and the tapes.', weak: 'Cannot fight. Keep it away from the enemy.' },
    AMB:   { side: 'US', cls: 'supply', label: 'Ambulances', n: 3, short: 'MED', body: 'amb', sym: 'M35', noun: 'Ambulances', civ: true, cross: true, auto: 5.5, fast: false, arm: 0, at: 0, sa: 0, range: 0, acc: 0, fall: 0, sight: 6, ammo: 0, value: 10,
             good: 'Eight wounded in each.', weak: 'No weapons, no armor.' },
    SPY:   { side: 'SU', cls: 'supply', label: 'Listening truck', n: 2, short: 'EAR', body: 'radiovan', sym: 'URAL', civ: true, fast: true, arm: 0, at: 0, sa: 0, range: 0, acc: 0, fall: 0, sight: 8, ammo: 0, value: 30,
             good: 'Hears your radio.', weak: 'No armor, no weapons.' },
  });
  /* air strikes: not units but one-use assets. arm for strikes counts half, because they hit the thin top armor */
  const STRIKES = {
    A10:  { side: 'US', label: 'A-10 air strike', short: 'A-10', body: 'a10', cost: 9, runs: 8, acc: 0.68, power: 4,
            tip: 'One air strike', good: 'Can destroy a platoon in the open.', weak: 'Shilkas can drive it off. Cannot hit helicopters.' },
    F16:  { side: 'US', label: 'F-16 air strike', short: 'F-16', body: 'f16', cost: 9, runs: 7, acc: 0.68, power: 4,
            tip: 'One air strike', good: 'Can destroy a platoon in the open.', weak: 'Cannot fly in snow. Shilkas can drive it off.' },
    /* 155 mm howitzers behind the lines (an M109 battery with each cavalry squadron): one salvo each. gun = no Shilka can stop it, flies in any weather */
    CLUS: { side: 'US', label: 'Cluster shells', short: 'Cluster', body: 'gun', cost: 7, runs: 7, acc: 0.5, power: 3, gun: true, area: true,
            tip: 'One salvo on a group', good: 'Also hits the six hexes around the target. Works in fog.', weak: 'Weak against platoons that stand alone or dug in.' },
    COPP: { side: 'US', label: 'Copperhead shells', short: 'Copperhead', body: 'gun', cost: 7, runs: 3, acc: 0.75, power: 7, gun: true, laser: true,
            tip: 'Guided shells for tanks', good: 'Three laser-guided shells on one tank platoon.', weak: 'One of your ground platoons must see the target. Not in rain, fog or snow.' },
    RAAM: { side: 'US', label: 'Mine shells', short: 'Mines', body: 'gun', cost: 5, gun: true, lay: true,
            tip: 'Mines, anywhere', good: 'Scatters mines over seven hexes.', weak: 'Not on your own platoons. Each hex stops two platoons, then it is clear.' },
    BOAT: { side: 'US', label: 'Missile boat strike', short: 'Missile boat', body: 'patrol_boat', cost: 12, runs: 2, acc: 0.8, power: 9, ship: true,
            tip: 'One strike on a ship', good: 'Two Harpoon missiles. Usually sinks a landing ship.', weak: 'Ships only.' },
    SU25: { side: 'SU', label: 'Su-25 air strike', short: 'Su-25', body: 'su25', cost: 8, runs: 5, acc: 0.5, power: 3.5,
            tip: 'One air strike', good: 'Can destroy a platoon in the open.', weak: 'Vulcans and Stingers can drive it off. Cannot hit helicopters.' },
  };
  /* PLATOONS (the owner, 21 Dec): each unit is 2-4 vehicles (n) in one hex. hp = vehicles still running, and every one of them fires.
     KP = chance that a hit knocks the vehicle out, by how far the round out-muscles the armor (index: at/sa minus armor). */
  const KP = [0.07, 0.24, 0.42, 0.56, 0.68, 0.78], KP_MISSILE = 1.35;
  const kpAt = (net) => { const x = Math.max(0, Math.min(5, net)), i = Math.min(4, Math.floor(x)); return KP[i] + (KP[i + 1] - KP[i]) * (x - i); };
  const FRONT = Math.PI / 3, REAR = Math.PI * 2 / 3;      // within 60 degrees of the nose = front armor, beyond 120 = rear
  const REACTS = 2;                                        // how often a unit can shoot back or fire on overwatch in one enemy turn (missiles: once)
  const MOVE = 2, MOR_MAX = 10, CMD_RANGE = 6, SUP_RANGE = 2;
  const DIFF = { easy: { su: 0.82, name: 'Easy' }, normal: { su: 1, name: 'Normal' }, hard: { su: 1.12, name: 'Hard' } };

  /* ---- terrain helpers ---- */
  const covered = (t) => t && (t.kind === 'woods' || t.kind === 'village');
  const canopy = (t) => !t ? 0 : t.kind === 'woods' ? 1.6 : t.kind === 'village' ? 1.1 : t.hedge ? 0.5 : t.rail ? 0.35 : 0;
  const WHEELS = new Set(['BRDM', 'BTR', 'URAL', 'M35', 'BM21', 'ATGM', 'BTR70', 'ZU23', 'FUEL', 'BUS', 'AMB', 'SPY', 'BED', 'WCAR', 'PMP']);          // too heavy on their tires for marsh
  const screen = (t) => (t && t.kind !== 'woods' && t.kind !== 'village' && t.kind !== 'bridge' && (t.hedge || t.rail || t.rock)) ? (t.rail ? 'behind the railway bank' : t.rock ? 'among the rocks' : 'behind a hedgerow') : null;      // light cover
  /* ---- MOUNTAINS (31 Dec, M.steep): 1 = 12.5 m. Vehicles stay on the road and on gentle ground; men on foot climb, slowly. A tank gun can't be raised far enough to hit someone high above it, and from above you shoot at its thin roof ---- */
  const MTN = { drive: 3.2, road: 5, climb: 2.6, hard: 6, wall: 12, down: 5.5 };
  const steep = () => !!(G.mission && G.mission.steep);
  const angleUp = (a, b) => { const p = T(a.r, a.c), q = T(b.r, b.c); return Math.atan2(q.y - p.y, Math.max(1, Math.hypot(q.x - p.x, q.z - p.z))) * 57.3; };      // degrees from a up to b
  const tooHigh = (y, a, b) => !!y.elev && steep() && angleUp(a, b) > y.elev;
  const EYE = 0.35, TGT = 0.25;
  const losCache = new Map(), lineCache = new Map();
  function hexLine(a, b) {
    const k = a.r + ',' + a.c + '>' + b.r + ',' + b.c;
    let l = lineCache.get(k); if (!l) { l = HX.line(a, b); lineCache.set(k, l); } return l;
  }
  const LIFT = 2;                            // a helicopter pops up about 25 m to look or shoot, then drops behind cover again
  function groundLos(a, b, la = 0, lb = 0) { // true height line from eye to target; woods and villages in between block
    const k = a.r + ',' + a.c + '>' + b.r + ',' + b.c + (la || lb ? '^' + la + lb : '');
    if (losCache.has(k)) return losCache.get(k);
    const ta = T(a.r, a.c), tb = T(b.r, b.c), path = hexLine(a, b), n = path.length - 1;
    let ok = true;
    const ya = ta.y + EYE + la, yb = tb.y + TGT + lb;
    for (let i = 1; i < n; i++) {
      const t = T(path[i].r, path[i].c); if (!t) continue;
      const f = i / n, lineY = ya + (yb - ya) * f;
      if (t.y + canopy(t) > lineY) { ok = false; break; }
    }
    losCache.set(k, ok); if (!la && !lb) losCache.set(b.r + ',' + b.c + '>' + a.r + ',' + a.c, ok);
    return ok;
  }
  function smokeBlocks(a, b) {               // smoke hides everything in it and behind it (except point blank)
    if (!G.smoke.size || dist(a, b) <= 1) return false;
    for (const h of hexLine(a, b)) if (G.smoke.has(K(h.r, h.c))) return true;
    return false;
  }
  const los = (a, b) => groundLos(a, b) && !smokeBlocks(a, b);
  const popped = (u) => !!u.ty.air && u.firedTurn === G.turn;
  function losU(viewer, from, tgt, at) {     // can this unit, standing at `from`, see that unit (standing at `at`)?
    const la = viewer.ty.air ? LIFT : 0, lb = tgt.ty.air && popped(tgt) ? LIFT : tgt.ty.ship ? 1 : 0;      // a ship stands 12 m out of the water
    return groundLos(from, at || tgt, la, lb) && (viewer.ty.thermal || !smokeBlocks(from, at || tgt));
  }
  const dist = (a, b) => HX.hexDistance(a, b);

  /* ---- the game state ---- */
  const G = { turn: 1, maxTurn: 12, side: 'US', units: [], log: [], mem: { US: new Map(), SU: new Map() }, over: null, nextId: 0,
    objectives: [], strikes: { US: [], SU: [] }, struck: {}, smoke: new Map(), mines: new Map(), diff: 'normal', mission: null, role: { US: 'defend', SU: 'attack' }, exit: null, exitSide: 'SU', escaped: 0 };
  function addUnit(type, side, r, c, extra = {}) {
    const ty = TYPES[type];
    const u = Object.assign({ id: G.nextId++, type, ty, side, r, c, hp: ty.n, face: side === 'SU' ? Math.PI / 2 : -Math.PI / 2, react: 0, rested: false, ammo: ty.ammo, smokeLeft: ty.smoke || 0, mines: ty.mines || 0, supp: 0, mor: MOR_MAX, dug: false, moved: false, fired: false, done: false, firedTurn: 0, alive: true }, extra);
    G.units.push(u); return u;
  }
  const alive = (side) => G.units.filter((u) => u.alive && (!side || u.side === side) && !u.offboard);
  const unitAt = (r, c) => G.units.find((u) => u.alive && !u.offboard && u.r === r && u.c === c);
  const enemyOf = (s) => (s === 'US' ? 'SU' : 'US'), red = () => !!(G.mission && G.mission.nation === 'SU');      // red: you command the Soviets

  /* ---- morale (Stage 2, replaces suppression): 10 = fresh. Steady 6+, Shaken 3-5 (shoots worse, moves half), Broken 0-2
     (falls back on its own at the start of its turn and cannot attack). Nothing to command: it all happens by itself. ---- */
  function morState(u) { return u.mor >= 6 ? 'steady' : u.mor >= 3 ? 'shaken' : 'broken'; }
  function shake(u, n) { if (u.ty.ship) return; if (u.vet >= 2 && n > 0) n *= 0.7; if (u.alive) u.mor = Math.max(0, Math.min(MOR_MAX, u.mor - n)); }
  /* ---- HQ command range and supply reach ---- */
  function inCommand(u) { return alive(u.side).some((h) => h.ty.hq && h !== u && dist(h, u) <= CMD_RANGE); }
  function supplyFor(u) {                    // the nearest truck of u's side within reach (or null)
    if (u.ty.truck) return null;
    let best = null;
    for (const t of alive(u.side)) if (t.ty.truck && dist(t, u) <= SUP_RANGE && (!best || dist(t, u) < dist(best, u))) best = t;
    return best;
  }

  /* ---- spotting: can this unit see that one? ---- */
  function spotRange(viewer, tgt) {
    const t = T(tgt.r, tgt.c);
    let s = viewer.ty.sight * EV.see();
    if (covered(t) && !tgt.ty.air && !tgt.wet) s *= viewer.ty.thermal ? 0.6 : 0.45;
    if (tgt.dug) s *= 0.6;
    if (tgt.ty.stealth) s *= tgt.ty.stealth;
    if (t.rock && tgt.ty.foot && steep()) s *= 0.7;                         // men among the rocks
    if (tgt.ty.hide && covered(t) && !tgt.moved) s *= tgt.ty.hide;          // a squad on foot in houses or trees: you find it when it fires
    if (tgt.firedTurn === G.turn) s = Math.max(s, viewer.ty.sight * 0.8);   // muzzle flash gives you away
    if (t.kind === 'river' && !tgt.ty.air) s = viewer.ty.sight;
    return Math.max(EV.see() < 1 ? 2 : 1, s);
  }
  function sees(viewer, tgt) {
    const d = dist(viewer, tgt);
    if (d <= 1) return true;
    if (d > spotRange(viewer, tgt)) return false;
    return losU(viewer, viewer, tgt);
  }
  let still = null;                           // while the computer weighs one platoon's options nothing on the map changes: who sees whom is worked out once
  function spotted(side) {                    // enemy units this side can see now
    if (still) return still[side] ||= look(side); return look(side);
  }
  function look(side) {
    const mine = alive(side), out = new Set();
    for (const e of alive(enemyOf(side))) if (e.shown >= G.turn && side === 'US' || mine.some((m) => sees(m, e))) out.add(e);
    return out;
  }
  function remember(side) {                   // keep a short memory (3 turns) of where enemies were last seen
    const mem = G.mem[side]; findMines(side);
    for (const e of spotted(side)) mem.set(e.id, { r: e.r, c: e.c, turn: G.turn, u: e });
    for (const [id, m] of mem) if (!m.u.alive || m.u.offboard || G.turn - m.turn > 3) mem.delete(id);
  }

  /* ---- movement ---- */
  function stepCost(u, from, to) {
    if (!to) return Infinity;
    if (u.ty.air) return MOVE / 10;                                // helicopters fly 10 hexes over anything
    if (G.mines && G.mines.size) { const m = G.mines.get(K(to.r, to.c)); if (m && m.side !== u.side && m.known) { const c = plainCost(u, from, to); return c === Infinity ? c : MOVE; } }      // known mines or a roadblock: the whole move, carefully
    return plainCost(u, from, to);
  }
  function plainCost(u, from, to) {
    if (to.kind === 'ford') return MOVE;                           // wading through a ford takes the whole move, for everyone
    if (to.fence) return G.tut ? Infinity : MOVE;                                     // breaking through the border fence or wall takes the whole move, for everyone
    if (to.fire) return Infinity;                                  // burning heath: nobody drives through it
    if (to.fall) return u.ty.foot ? 1 : Infinity;                  // a rockfall on the road
    if (steep()) {
      const up = to.y - from.y;
      if (u.ty.foot) { if (Math.abs(up) > MTN.wall) return Infinity; if (up > MTN.hard) return u.ty.climb ? 1 : MOVE; if (up > MTN.climb) return u.ty.climb ? 0.67 : 1; if (up < -MTN.hard) return 1; }
      else { const rd = to.road && from.road; if (Math.abs(up) > (rd ? MTN.road : MTN.drive)) return Infinity; return rd ? 1 / 3 : 1; }      // a mountain road: 6 hexes a turn, for everyone
    }
    if (to.kind === 'marsh') return u.ty.foot ? 1 : WHEELS.has(u.type) ? Infinity : MOVE;
    if (u.ty.foot) return to.kind === 'river' ? Infinity : to.kind === 'woods' || to.kind === 'village' ? 1 : 0.67;   // on foot: 2-3 hexes
    if (to.kind === 'river') return u.ty.swim ? MOVE : Infinity;   // amphibious vehicles swim: takes the whole move
    if (from.kind === 'river') return MOVE;                        // climbing out also takes the whole move
    if (to.kind === 'woods' || to.kind === 'village') return u.ty.inf ? 0.5 : 1;
    const road = to.kind === 'road' || to.kind === 'bridge', fromRoad = from.kind === 'road' || from.kind === 'bridge';
    if (to.stream && !road) return u.ty.inf ? 0.67 : 1;             // down into the stream bed and up again
    if (to.auto && from.auto) return 1 / (u.ty.auto || (u.ty.fast ? 7 : 6));       // the autobahn: fast, and nowhere to hide
    const rate = u.ty.fast ? (road && fromRoad ? 5 : 3) : (road && fromRoad ? 4 : 2);
    return 1 / rate;
  }
  function reach(u) {
    const budget = morState(u) === 'shaken' ? MOVE / 2 : MOVE;
    const best = new Map(), prev = new Map(), start = K(u.r, u.c);
    best.set(start, 0); if (u.pin > G.turn) return { best, prev };      // ordered to stay until that turn ({ pin } in tools/events.js)
    const open = [[0, u.r, u.c]];
    const foes = alive(enemyOf(u.side)).filter((e) => G.mem[u.side].has(e.id));
    while (open.length) {
      let bi = 0; for (let i = 1; i < open.length; i++) if (open[i][0] < open[bi][0]) bi = i;
      const [d, r, c] = open.splice(bi, 1)[0];
      if (d > best.get(K(r, c)) + 1e-9) continue;
      const from = T(r, c);
      for (const n of HX.neighbors(r, c)) {
        const to = T(n.r, n.c); if (!to) continue;
        const occ = unitAt(n.r, n.c); if (occ && occ.side !== u.side) continue;
        const nd = d + stepCost(u, from, to);
        if (nd > budget + 1e-6) continue;
        const k = K(n.r, n.c);
        if (!best.has(k) || nd < best.get(k) - 1e-9) {
          best.set(k, nd); prev.set(k, [r, c]);
          const stop = !u.ty.air && foes.some((e) => dist(e, n) <= 1 && !e.ty.air);          // entering contact with a known enemy stops you
          if (!stop && (to.kind !== 'river' || u.ty.air)) open.push([nd, n.r, n.c]);
        }
      }
    }
    best.delete(start);
    for (const k of [...best.keys()]) { const [r, c] = k.split(',').map(Number); if (unitAt(r, c)) best.delete(k); }   // can pass friends, not stop on them
    return { best, prev };
  }
  function pathTo(rc, r, c) {
    const out = [{ r, c }]; let k = K(r, c);
    while (rc.prev.has(k)) { const p = rc.prev.get(k); out.unshift({ r: p[0], c: p[1] }); k = K(p[0], p[1]); }
    return out;
  }

  /* ---- facing: a unit points where it last drove; at the end of its turn it turns toward the nearest enemy it knows about ---- */
  function angleTo(a, b) { const p = HX.hexCenter(a.r, a.c), q = HX.hexCenter(b.r, b.c); return Math.atan2(q.z - p.z, q.x - p.x); }
  function aspect(tgt, from) {                 // which armor does a shot from there hit?
    if (dist(tgt, from) === 0) return 'front';
    const d = angleTo(tgt, from) - tgt.face, a = Math.abs(Math.atan2(Math.sin(d), Math.cos(d)));
    return a <= FRONT + 0.02 ? 'front' : a <= REAR + 0.02 ? 'side' : 'rear';
  }
  function faceEnemies(side) {
    const kn = known(side);
    for (const u of alive(side)) {
      let b = null; for (const k of kn) if (!k.u.ty.truck && (!b || dist(k, u) < dist(b, u))) b = k;
      if (b && !u.ty.ship && dist(b, u) > 0 && dist(b, u) <= 20) u.face = angleTo(u, b);
    }
  }

  /* ---- combat: the odds you see are the odds that are rolled ---- */
  function hqBoost(u) { return inCommand(u) ? 1.1 : 1; }
  function canAttack(u) {
    if (!u.alive || G.truce >= G.turn || u.calm >= G.turn || u.done || u.fired || u.wet || u.ammo <= 0 || u.ty.truck || G.peace || morState(u) === 'broken') return false;
    if (u.side === 'SU' && G.mission && G.mission.calm >= G.turn) return false;      // calm: n = they hold their fire until turn n is over
    if (u.ty.still && u.moved) return false;
    if (T(u.r, u.c).kind === 'river' && !u.ty.air) return false;
    return u.ty.at > 0 || u.ty.sa > 0;
  }
  function ambushOk(att, fromHex) {          // a hidden shooter that has not moved gets a better first shot
    if (fromHex || att.moved) return false;
    return !spotted(enemyOf(att.side)).has(att);
  }
  const dismounted = (u) => (!!u.ty.foot || !!u.ty.inf) && !u.moved && T(u.r, u.c).kind !== 'river';   // a squad that did not drive this turn is out on foot
  /* which weapon fires at this target from this far: the main gun, the missile through the gun, or the anti-aircraft gun */
  function weapon(att, tgt, d, moved) {
    const y = att.ty;
    if (tgt.ty.air) return y.aa && d <= y.aaRange ? { acc: y.aaAcc, fall: 0.35, power: y.aa, aa: true } : null;
    if (d < (y.min || 1)) return null;
    if (d <= y.range) return { acc: y.acc, fall: y.fall * d / y.range, power: tgt.ty.arm >= 1 ? y.at : y.sa, missile: y.missile };
    if (y.gm && !moved && d <= y.gm.range && tgt.ty.arm >= 1) return { acc: y.gm.acc, fall: 0, power: y.gm.at, missile: true, gm: true };
    return null;
  }
  const reachOf = (u, tgt) => (tgt && tgt.ty.air ? u.ty.aaRange || 0 : u.ty.gm && !u.moved ? u.ty.gm.range : u.ty.range);
  /* ---- STANDING STILL (the owner, 25 Dec: "Make decisions matter"). Two things find a platoon that never moves:
     zeroed in: it fired from the same hex two turns running, so shots at it hit more often until it leaves that hex (both sides);
     Soviet guns: where two or more platoons they know about have stood together for two turns, shells are announced a turn ahead. The longer they stay, the more guns fire.
     u.spot = the hex it stood in at the start of your last turn, u.stay = turns there, u.shotsHere = turns it fired from there. ---- */
  const SIT = { zero: 1.5, shots: 2, first: 4, every: 2, stay: 2, guns: 2, more: 2, most: 5 };
  const zeroed = (u) => u.shotsHere >= SIT.shots && u.spot === K(u.r, u.c);
  function sitting() {
    for (const u of G.units) {
      if (!u.alive || u.offboard) continue; const k = K(u.r, u.c);
      if (u.spot === k) u.stay = (u.stay || 0) + 1; else { u.spot = k; u.stay = u.shotsHere = 0; }
      if (u.firedTurn === G.turn - 1) u.shotsHere++;
    }
  }
  function huntSitters(ev) {
    if (G.turn < SIT.first || G.turn % SIT.every || G.barrages.some((b) => b.by === 'SU')) return; let best = null;
    const kn = [...G.mem.SU.values()].filter((m) => m.u.alive && !m.u.offboard && !m.u.ty.air && m.u.stay >= SIT.stay && m.r === m.u.r && m.c === m.u.c);
    for (const k of kn) for (const h of HX.hexesWithin(k.r, k.c, 1)) {
      const near = kn.filter((q) => dist(q, h) <= 1), v = near.reduce((n, q) => n + q.u.stay, 0);
      if (near.length > 1 && (!best || v > best.v) && T(h.r, h.c) && !alive('SU').some((e) => dist(e, h) <= 2)) best = { v, r: h.r, c: h.c, stay: Math.max(...near.map((q) => q.u.stay)) };      // never on their own troops
    }
    if (!best) return; const guns = Math.min(SIT.most, SIT.guns + Math.floor((best.stay - SIT.stay) / 2) * SIT.more);
    const b = { by: 'SU', r: best.r, c: best.c, hexes: HX.hexesWithin(best.r, best.c, 1).filter((h) => T(h.r, h.c)), guns, turn: G.turn }; G.barrages.push(b); ev.push({ kind: 'warn', b });
  }
  function odds(att, tgt, fromHex, reacting) {   // -> { p: hit chance per gun, k: chance a hit knocks one out, n: guns, ev: expected losses, lo, hi, side, why[] } or null
    const a = fromHex || att, d = dist(a, tgt);
    const w = weapon(att, tgt, d, reacting ? false : fromHex ? true : att.moved); if (!w) return null;
    if (!spotted(att.side).has(tgt) || tgt.ty.civ && red()) return null;      // nobody shoots at the refugee buses on the bridge
    if (!att.ty.indirect && !(d <= 1 || losU(att, a, tgt))) return null;
    if (!att.ty.indirect && !tgt.ty.air && tooHigh(att.ty, a, tgt)) return null;
    const why = [];
    let p = w.aa ? w.acc * (1 - w.fall * d / att.ty.aaRange) : w.acc * (1 - w.fall);
    why.push(`base ${Math.round(p * 100)}% at ${d} hexes`);
    if (w.gm) why.push('missile through the gun');
    const t = tgt.ty.air ? { kind: 'air' } : tgt.wet ? { kind: 'open' } : T(tgt.r, tgt.c);
    if (tgt.wet) why.push('target still coming ashore: no cover');
    if (t.kind === 'woods') { p *= tgt.ty.inf ? 0.55 : 0.7; why.push('target in woods'); }
    if (t.kind === 'village') { p *= tgt.ty.inf ? 0.5 : 0.65; why.push('target in village'); }
    if (t.kind === 'river') { p *= 1.2; why.push(tgt.ty.ship ? 'large target' : 'target swimming'); }
    if (t.kind === 'ford') { p *= 1.2; why.push('target in the ford'); }
    if (screen(t)) { p *= tgt.ty.inf ? 0.75 : 0.85; why.push('target ' + screen(t)); }
    if (tgt.dug) { p *= 0.7; why.push('target dug in'); }
    if (zeroed(tgt)) { p *= SIT.zero; why.push('target zeroed in'); }
    if (dismounted(tgt) && t.kind !== 'woods' && t.kind !== 'village' && !tgt.dug) { p *= 0.85; why.push('target on foot'); }
    const moved = reacting ? false : fromHex ? true : att.moved;
    if (moved && att.ty.stab !== 1) { p *= att.ty.stab || 0.75; why.push(att.ty.stab ? 'steady gun on the move' : 'fired after moving'); }
    if (morState(att) === 'shaken') { p *= 0.7; why.push('shooter shaken'); }
    const amb = reacting === 'return' ? false : reacting ? !spotted(enemyOf(att.side)).has(att) : ambushOk(att, fromHex);
    if (reacting) { p *= reacting === 'over' ? 0.65 : 0.8; why.push(reacting === 'return' ? 'shooting back' : 'overwatch'); }
    if (amb) { p *= 1.3; why.push('ambush'); }
    if (att.vet) { p += 0.04 * att.vet; why.push(['', 'seasoned crews', 'veteran crews', 'elite crews'][att.vet]); }
    const hb = hqBoost(att); if (hb > 1) { p *= hb; why.push('HQ nearby'); }
    if (att.side === 'SU') p *= DIFF[G.diff].su;
    p = Math.max(0.03, Math.min(0.95, p));
    let power = w.power;
    const closeAT = !fromHex && !!att.ty.inf && dismounted(att) && tgt.ty.arm >= 1 && d <= 2;     // Dragon / RPG-7 teams up close
    if (closeAT) { power += covered(T(att.r, att.c)) ? 1.5 : 1; p = Math.min(0.95, p * 1.15); why.push((att.side === 'US') !== red() ? 'Dragon at close range' : 'RPG at close range'); }
    const side = att.ty.indirect || tgt.ty.arm < 1 || tgt.ty.air || tgt.ty.ship || att.ty.air ? 'front' : aspect(tgt, a);
    if (side === 'side') { power += 1; why.push('side armor'); } else if (side === 'rear') { power += 2; why.push('rear armor'); }
    if (att.ty.air && tgt.ty.arm >= 1) { power += 0.5; why.push('from above'); }
    else if (steep() && !att.ty.indirect && tgt.ty.arm >= 1 && !tgt.ty.air && angleUp(a, tgt) < -18) { power += 1; why.push('from high above'); }
    const k = Math.min(0.9, kpAt(power - tgt.ty.arm) * (w.missile ? KP_MISSILE : 1)), n = att.hp;
    const mean = n * p * k, sd = Math.sqrt(n * p * k * (1 - p * k));
    const ev = Math.min(tgt.hp, mean), lo = Math.max(0, Math.min(tgt.hp, Math.round(mean - sd * 0.8))), hi = Math.max(lo, Math.min(tgt.hp, Math.round(mean + sd * 0.8)));
    return { p, k, n, ev, lo, hi, side, why, d, ambush: amb, gm: !!w.gm, aa: !!w.aa, missile: !!w.missile };
  }
  /* every running vehicle in the platoon fires once. react: undefined = ordered attack, 'return' = shooting back, 'over' = overwatch */
  function attack(att, tgt, react) {
    const o = odds(att, tgt, null, react); if (!o) return null;
    if (react) { att.react++; if (react === 'over') att.ammo--; }
    else { att.fired = true; att.done = true; att.ammo--; att.dug = false; }
    att.firedTurn = G.turn;
    const shots = [], set = G.tut && TUT.fix(att, tgt, react); let kills = 0, hits = 0;      // set: the tutorial decides
    for (let i = 0; i < o.n; i++) {
      const left = o.n - i, kill0 = set && kills < Math.min(set[0], tgt.hp) && left <= set[0], hit = set ? kill0 || !!set[1] && i % 2 === 0 : rnd() < o.p, kill = set ? kill0 : hit && kills < tgt.hp && rnd() < o.k;
      if (hit) hits++; if (kill) kills++;
      shots.push({ hit, kill });
    }
    att.kc = (att.kc || 0) + kills;
    const hit = hits > 0, killed = takeLoss(tgt, kills, hit);
    const res = { att, tgt, hit, hits, shots, dmg: kills, killed, p: o.p, side: o.side, ambush: o.ambush, gm: o.gm, aa: o.aa, missile: o.missile, react, splash: [] };
    if (att.ty.area) for (const e of alive(tgt.side).concat(killed ? [] : []).filter((e) => e !== tgt && !e.ty.air && dist(e, tgt) === 1)) {   // rockets land all over the neighbouring hexes too
      let k = 0; const kp = o.p * 0.5 * kpAt((e.ty.arm >= 1 ? att.ty.at : att.ty.sa) - e.ty.arm) * (e.dug ? 0.7 : 1) * (covered(T(e.r, e.c)) ? 0.7 : 1);
      for (let i = 0; i < att.hp * 2 && k < e.hp; i++) if (rnd() < kp) k++;
      att.kc += k;
      res.splash.push({ tgt: e, dmg: k, killed: takeLoss(e, k, true) });
    }
    G.log.push({ turn: G.turn, kind: 'fire', a: att.id, t: tgt.id, hit, dmg: kills, killed, react: react || null });
    checkOver();
    return res;
  }
  function takeLoss(tgt, kills, hit) {         // losses, nerves, and the neighbours who watch it happen -> true if the unit is gone
    const before = tgt.hp;
    shake(tgt, !hit ? 1 : kills ? Math.min(5, 1 + kills * 1.5 + (kills >= before / 2 ? 1 : 0)) : 2);     // rounds close by 1, hits that bounced 2, losses more
    if (tgt.dug && !hit) tgt.mor = Math.min(MOR_MAX, tgt.mor + 0.5);   // dug-in units shrug off near misses
    tgt.hp -= kills;
    const killed = tgt.hp <= 0;
    if (killed) {
      tgt.alive = false; tgt.hp = 0; if (tgt.ty.ship) LAND.sink(tgt);
      for (const f of alive(tgt.side)) if (dist(f, tgt) <= 2) shake(f, 2);       // watching a neighbour brew up
      if (tgt.ty.truck && tgt.side === 'US' && !G.units.some((x) => x.side === 'US' && x.ty.truck && x.alive)) {      // battalion sends up new trucks three turns later
        const af = tgt.type === 'MULE', uk = tgt.type === 'BED'; addUnit(af ? 'MULE' : uk ? 'BED' : red() ? 'URAL' : 'M35', 'US', af ? 14 : 22, 0, { offboard: true, arrive: G.turn + 3, call: af ? 'New mules' : 'New trucks', unit: af ? 'Yusuf’s cousins' : uk ? 'Royal Corps of Transport' : red() ? '116th Supply Brigade' : 'Support Squadron, 2nd Armored Cavalry' }); G.log.push({ turn: G.turn, kind: 'newTrucks' });
      }
      if (tgt.ty.hq) { for (const f of alive(tgt.side)) shake(f, 2); G.log.push({ turn: G.turn, kind: 'hqLost', side: tgt.side }); }
    }
    return killed;
  }
  /* ---- air strikes: one-use planes. Anti-aircraft guns and shoulder-fired missiles near the target may drive them off ---- */
  const fits = (id, tgt) => { const y = STRIKES[id]; return !y.lay && !!tgt.ty.ship === !!y.ship && !(y.laser && tgt.ty.arm < 1); };
  function strikeOdds(side, tgt, want) {
    const id = want ? (G.strikes[side].includes(want) && fits(want, tgt) ? want : null) : G.strikes[side].find((s) => fits(s, tgt)); if (!id || G.struck[side] === G.turn || G.over) return null;
    const y = STRIKES[id], W = WEATHER[G.sky] || {}; if (y.gun ? y.laser && W.see < 1 : W.grounded) return null;
    if (!tgt.alive || tgt.offboard || tgt.ty.air || !spotted(side).has(tgt)) return null;
    if (y.laser && !alive(side).some((u) => !u.ty.air && !u.ty.truck && !u.ty.indirect && sees(u, tgt))) return null;      // somebody has to hold the laser on it
    const t = T(tgt.r, tgt.c), why = [];
    let safe = 1; const flakBy = [];
    if (!y.ship && !y.gun) for (const e of alive(tgt.side)) if (e.ty.aa && dist(e, tgt) <= e.ty.aaRange * 0.7) { safe *= 1 - (e.ty.cls === 'aa' ? 0.24 : 0.05) * e.hp / e.ty.n * (e.ty.cls === 'aa' ? 2 : 1); flakBy.push(e); }
    let p = y.acc;
    if (covered(t)) { p *= y.laser ? 0.75 : 0.6; why.push('target in ' + t.kind); }
    if (tgt.dug) { p *= y.laser ? 0.9 : 0.75; why.push('target dug in'); }
    if (G.smoke.has(K(tgt.r, tgt.c))) { p *= 0.6; why.push('smoke'); }
    if (y.laser && alive(side).some((u) => u.ty.cls === 'scout' && sees(u, tgt))) { p = Math.min(0.92, p * 1.2); why.push('scouts hold the laser'); }
    if (side === 'SU') p *= DIFF[G.diff].su;
    const k = Math.min(0.9, kpAt(y.power - tgt.ty.arm * 0.5) * 1.1), each = y.ship ? 3 : 1, mean = y.runs * p * k * each, sd = Math.sqrt(y.runs * p * k * (1 - p * k)) * each;
    return { id, y, p, k, flak: Math.min(0.85, 1 - safe), flakBy, why, ev: Math.min(tgt.hp, mean), lo: Math.max(0, Math.min(tgt.hp, Math.round(mean - sd * 0.8))), hi: Math.min(tgt.hp, Math.round(mean + sd * 0.8)), near: y.area ? around(side, tgt) : [] };
  }
  const around = (side, tgt) => alive(tgt.side).filter((e) => e !== tgt && !e.ty.air && dist(e, tgt) === 1);
  const edgeKp = (y, p, e) => p * 0.75 * kpAt(y.power - e.ty.arm * 0.5) * (e.dug ? 0.7 : 1) * (covered(T(e.r, e.c)) ? 0.7 : 1);      // cluster shells on the hexes around the target, per vehicle
  function strike(side, tgt, want) {
    const o = strikeOdds(side, tgt, want); if (!o) return null;
    G.strikes[side].splice(G.strikes[side].indexOf(o.id), 1); G.struck[side] = G.turn;
    const big = o.flakBy.slice().sort((a, b) => b.ty.aa - a.ty.aa)[0], aborted = rnd() < o.flak;
    for (const e of o.flakBy) if (e.ty.cls === 'aa') e.firedTurn = G.turn;
    const res = { strike: o.id, side, tgt, flakBy: big || null, aborted, dmg: 0, hits: 0, killed: false, shots: [], splash: [] };
    if (!aborted) {
      for (let i = 0; i < o.y.runs; i++) { const hit = rnd() < o.p, kill = hit && res.dmg < tgt.hp && rnd() < o.k; if (hit) res.hits++; if (kill) res.dmg = Math.min(tgt.hp, res.dmg + (o.y.ship ? 3 : 1)); res.shots.push({ hit, kill }); }
      res.killed = takeLoss(tgt, res.dmg, true); shake(tgt, 2);
      for (const e of o.near) { let d = 0; const kp = edgeKp(o.y, o.p, e); for (let i = 0; i < e.hp; i++) if (rnd() < kp) d++; res.splash.push({ tgt: e, dmg: d, killed: takeLoss(e, d, true) }); }
      for (const f of alive(tgt.side)) if (f !== tgt && dist(f, tgt) <= 1) shake(f, 1);
    }
    G.log.push({ turn: G.turn, kind: 'strike', id: o.id, side, t: tgt.id, dmg: res.dmg, near: res.splash.reduce((n, x) => n + x.dmg, 0), killed: res.killed, aborted });
    checkOver(); return res;
  }
  /* mine shells: seven hexes, wherever none of your own platoons stand */
  function mineOk(side, h) { const y = G.strikes[side].find((s) => STRIKES[s].lay); if (!y || G.struck[side] === G.turn || G.over || !T(h.r, h.c)) return null; const hx = HX.hexesWithin(h.r, h.c, 1).filter((x) => { const t = T(x.r, x.c); return t && t.kind !== 'river' && t.kind !== 'ford' && !G.mines.has(K(x.r, x.c)); }); return hx.length && !hx.some((x) => { const u = unitAt(x.r, x.c); return u && u.side === side; }) ? { id: y, hexes: hx } : null; }
  function mineShells(side, h) { const o = mineOk(side, h); if (!o) return null; G.strikes[side].splice(G.strikes[side].indexOf(o.id), 1); G.struck[side] = G.turn; for (const x of o.hexes) layMine(side, x.r, x.c, false, false, 2); G.log.push({ turn: G.turn, kind: 'mines', side, r: h.r, c: h.c }); return o.hexes; }
  function minePlan(side) {                    // the computer drops them across the way of the thickest group that is still coming
    if (!G.strikes[side].some((s) => STRIKES[s].lay)) return null; const kn = known(side).filter((k) => !k.u.ty.air && !k.u.ty.truck); if (kn.length < 3) return null; const goal = G.objectives.length ? G.objectives : [{ hexes: G.exitList || [] }]; let b = null;
    for (const k of kn) { const g = goal.flatMap((o) => o.hexes).reduce((x, h) => (!x || dist(h, k) < dist(x, k) ? h : x), null); if (!g || dist(g, k) < 4) continue; const h = HX.line(k, g)[3]; if (!h || !mineOk(side, h)) continue; const n = kn.filter((q) => dist(q, h) >= 1 && dist(q, h) <= 5 && dist(q, g) > dist(h, g)).length; if (n >= 3 && (!b || n > b.n)) b = { n, r: h.r, c: h.c }; }
    return b;
  }
  function strikePlan(side) { if (side === 'SU' && G.mission && G.mission.calm >= G.turn) return null;                  // the computer sends its planes and salvos at something worth it, not into a wall of guns -> { t, id } or null
    if (!G.strikes[side].length || G.struck[side] === G.turn || G.turn < 2) return null;
    let best = null;
    for (const id of new Set(G.strikes[side])) for (const e of spotted(side)) { const o = strikeOdds(side, e, id); if (!o) continue; const near = o.near.reduce((s, x) => s + edgeKp(o.y, o.p, x) * x.hp / x.ty.n * x.ty.value, 0), v = (o.ev / e.ty.n * e.ty.value + near) * (1 - o.flak) - (o.y.cost ? (o.y.cost - 8) * 0.15 : 0); if (v > 3.2 && (!best || v > best.v)) best = { t: e, id, v }; }
    return best;
  }
  /* ---- return fire and overwatch: happen by themselves, nothing to command ---- */
  function canReact(u) {
    return u.alive && !(u.calm >= G.turn) && !(G.truce >= G.turn) && !u.offboard && !u.wet && !G.peace && !u.ty.truck && !u.ty.indirect && u.ammo > 0 && (u.ty.at > 0 || u.ty.sa > 1) && u.react < (u.ty.missile ? 1 : REACTS)
      && morState(u) !== 'broken' && (T(u.r, u.c).kind !== 'river' || u.ty.air) && !G.over;
  }
  function canReturn(tgt, att) {               // a surviving target that can see its attacker shoots back
    if (!canReact(tgt) || att.ty.indirect || !att.alive || !sees(tgt, att) || G.tut && !TUT.reacts(tgt, att, 'return')) return false;
    const o = odds(tgt, att, null, 'return'); return !!o && (!!G.tut || o.ev >= 0.08);
  }
  function wouldReturn(att, tgt) {             // for the attack card: what the reply would look like if the target survives untouched
    const ft = att.firedTurn; att.firedTurn = G.turn;
    const o = canReact(tgt) && !att.ty.indirect && sees(tgt, att) && (!G.tut || TUT.reacts(tgt, att, 'return')) ? odds(tgt, att, null, 'return') : null;
    att.firedTurn = ft; return o && o.ev >= 0.08 ? o : null;
  }
  const onWatch = (u) => !u.fired && !u.rested && u.alive && !u.ty.truck && !u.ty.indirect && u.ammo > 0 && (u.ty.at > 0 || u.ty.sa > 1) && morState(u) !== 'broken';
  function stepTo(u, path, i) { const h = path[i]; u.face = angleTo(path[i - 1], h); u.r = h.r; u.c = h.c; u.dug = false; }
  function watchers(mover) {                   // enemies of the mover that fire as it drives into view: they did not shoot or rest in their own turn
    const out = []; if (mover.ty.cross || G.mission && G.mission.calm >= G.turn && mover.side === 'US') return out;      // nobody fires at a red cross driving by; calm: n = they hold their fire until after turn n
    for (const u of alive(enemyOf(mover.side))) {
      if (u.fired || u.rested || !canReact(u) || dist(u, mover) > reachOf(u, mover) || !sees(u, mover) || G.tut && !TUT.reacts(u, mover, 'over')) continue;
      const o = odds(u, mover, null, 'over');
      if (o && (G.tut || o.p >= 0.3 && o.ev >= 0.3)) out.push({ u, ev: o.ev });     // holds fire on poor shots
    }
    return out.sort((a, b) => b.ev - a.ev).slice(0, 2).map((x) => x.u);
  }
  /* ---- MINES AND ROADBLOCKS (the owner, 24 Dec: "Mines and roadblocks only"). G.mines: hex -> { side who laid it, block, n: platoons it still stops, known to the other side }.
     Your own fields have a marked lane, you drive through freely. Everybody else is stopped in the hex, and mines may knock out vehicles.
     Engineers next to an obstacle clear it when they Rest, and lay mines in the hex ahead when they Dig in. ---- */
  const MINE_HIT = 0.45, MINE_TANK = 0.34;      // chance per vehicle; tanks push plows and rollers
  function layMine(side, r, c, block = false, known = false, n = 2) { const t = T(r, c), k = K(r, c); if (!t || t.kind === 'river' || t.kind === 'ford' || G.mines.has(k)) return null; const m = { side, block, n: block ? 1 : n, known }; G.mines.set(k, m); return m; }
  const foeMine = (side, r, c) => { const m = G.mines && G.mines.get(K(r, c)); return m && m.side !== side ? m : null; };
  function trip(u) {                           // u just drove into a hex -> what happened there, or null
    if (u.ty.air || u.ty.ship || !u.alive) return null; const m = foeMine(u.side, u.r, u.c); if (!m) return null;
    const was = m.known, p = m.block ? 0 : (u.ty.cls === 'tank' ? MINE_TANK : u.ty.foot ? 0.15 : MINE_HIT) * (was ? 0.6 : 1); let dmg = 0;
    m.known = true; for (let i = 0; i < u.hp && dmg < 2; i++) if (rnd() < p) dmg++;
    if (--m.n <= 0) G.mines.delete(K(u.r, u.c));
    const killed = m.block ? false : takeLoss(u, dmg, true); G.log.push({ turn: G.turn, kind: 'mine', t: u.id, block: m.block, dmg, killed }); checkOver();
    return { u, r: u.r, c: u.c, block: m.block, dmg, killed, gone: m.n <= 0 };
  }
  function findMines(side) {                   // mines are found from the next hex, scouts and engineers find them two hexes away; a roadblock is seen like anything else
    if (!G.mines || !G.mines.size) return; const mine = alive(side);
    for (const [k, m] of G.mines) { if (m.known || m.side === side) continue; const [r, c] = k.split(',').map(Number), h = { r, c };
      if (mine.some((u) => !u.ty.air && dist(u, h) <= (m.block ? Math.min(10, u.ty.sight) : u.ty.eng || u.ty.cls === 'scout' ? 2 : 1) && (dist(u, h) <= 1 || los(u, h)))) m.known = true; }
  }
  function clearable(u) { if (!u.ty.eng || u.moved || u.fired || u.done || !G.mines) return null; for (const h of [{ r: u.r, c: u.c }, ...HX.neighbors(u.r, u.c)]) { const m = foeMine(u.side, h.r, h.c); if (m && m.known) return h; } return null; }
  function mineSpot(u, want = null) {
    if (u.ty.charge) return chargeSpot(u, want);
    return fieldSpot(u, want);
  }
  /* The Green Berets' own order (31 Dec; the owner: "only for the unique specialized units"): Dig in turns into Mine road when a road runs within two hexes. One charge per team. */
  function chargeSpot(u, want) {
    if (!(u.mines > 0) || u.moved || u.fired || u.done) return null; let b = null; const kn = known(u.side).filter((k) => k.u.ty.truck || !k.u.ty.air);
    for (const h of HX.hexesWithin(u.r, u.c, 2)) { const t = T(h.r, h.c); if (!t || !t.road || t.kind === 'river' || G.mines.has(K(h.r, h.c)) || unitAt(h.r, h.c)) continue; if (want && want.r === h.r && want.c === h.c) return { r: h.r, c: h.c }; const v = -dist(h, u) - (kn.length ? Math.min(...kn.map((k) => dist(k, h))) * 0.5 : 0); if (!b || v > b.v) b = { v, r: h.r, c: h.c }; }
    return b;
  }
  function fieldSpot(u, want = null) {          // where engineers lay the next field: the hex the player tapped (want), or else the neighbour hex the enemy is most likely to drive through
    if (!u.ty.eng || !(u.mines > 0) || u.moved || u.fired || u.done) return null; const kn = known(u.side), near = kn.length ? kn.reduce((b, k) => (dist(k, u) < dist(b, u) ? k : b)) : { r: u.r - 9, c: u.c }; let b = null;
    for (const h of HX.neighbors(u.r, u.c)) { const t = T(h.r, h.c); if (!t || ['river', 'ford', 'village', 'marsh'].includes(t.kind) || t.fence || G.mines.has(K(h.r, h.c)) || unitAt(h.r, h.c)) continue; if (want && want.r === h.r && want.c === h.c) return { r: h.r, c: h.c }; const v = -dist(h, near) * 2 + (t.kind === 'road' || t.kind === 'bridge' || t.auto ? 1.5 : 0) - (t.kind === 'woods' ? 1 : 0); if (!b || v > b.v) b = { v, r: h.r, c: h.c }; }
    return b;
  }
  /* drive a path hex by hex; at the first hex where someone has a good shot, they take it. -> the hexes where fire came in (for the page) */
  function advance(u, path, onFire) {
    let end = path.length - 1, shotAt = 0;
    for (let i = 1; i <= end; i++) {
      const h = path[i], occ = unitAt(h.r, h.c);
      if (occ && occ !== u) continue;                                   // only passing through a friend's hex
      u.face = angleTo(path[i - 1], h); u.r = h.r; u.c = h.c; u.dug = false;
      const boom = trip(u); if (boom) { if (onFire) onFire({ i, shots: [], boom }); if (!u.alive) return i; end = i; }     // mines or a roadblock: the drive ends here
      if (shotAt >= 3) continue;
      const ws = watchers(u); if (!ws.length) continue;
      const step = { i, shots: [] };
      for (const w of ws) { if (!u.alive || shotAt >= 3) break; const res = attack(w, u, 'over'); if (res) { step.shots.push(res); shotAt++; } }
      if (onFire && step.shots.length) onFire(step);
      if (!u.alive || morState(u) === 'broken') { end = i; break; }     // knocked out, or the crews lose their nerve and stop here
    }
    return end;
  }
  /* smoke: artillery and mortars carry 2 smoke missions; a screen covers 7 hexes until the end of the next turn */
  function canSmoke(u) { return !!(u.alive && u.ty.smoke && u.smokeLeft > 0 && !u.done && !u.fired && T(u.r, u.c).kind !== 'river'); }
  function smokeTargetsOk(u, h) { const d = dist(u, h); return d >= (u.ty.min || 1) && d <= u.ty.range && !!T(h.r, h.c); }
  function fireSmoke(u, h) {
    if (!canSmoke(u) || !smokeTargetsOk(u, h)) return null;
    u.smokeLeft--; u.fired = true; u.done = true; u.firedTurn = G.turn;
    const hexes = HX.hexesWithin(h.r, h.c, 1).filter((x) => T(x.r, x.c));
    for (const x of hexes) G.smoke.set(K(x.r, x.c), G.turn + 1);
    G.log.push({ turn: G.turn, kind: 'smoke', a: u.id, r: h.r, c: h.c });
    return hexes;
  }
  function moveUnit(u, r, c) {
    if (u.ty.swim && T(u.r, u.c).sea && !T(r, c).sea) u.wet = true;      // out of the sea and onto the beach
    if (u.r !== r || u.c !== c) u.face = angleTo(u, { r, c });
    u.r = r; u.c = c; u.moved = true; u.dug = false;
    if (!canAttack(u)) u.done = true;
    if (G.exit && u.side === G.exitSide && G.exit.has(K(r, c))) { u.offboard = true; u.escaped = true; u.done = true; if (u.side === 'SU') G.escaped++; checkOver(); }
    if (u.ty.civ && u.extra && !u.offboard && homeHexes(u) && homeHexes(u).has(K(r, c))) { u.offboard = true; u.escaped = true; u.done = true; checkOver(); }      // safe: off the board, nobody can hurt them any more
  }
  function canDig(u) { return u.alive && !u.ty.air && !u.done && !u.moved && !u.fired && (!u.dug || !!mineSpot(u)) && !u.wet && T(u.r, u.c).kind !== 'river'; }
  function digIn(u, want = null) { if (!canDig(u)) return false; const h = mineSpot(u, want); if (h) { layMine(u.side, h.r, h.c); u.mines--; } u.dug = true; u.done = true; return true; }
  function nearEnemy(u, n) { return alive(enemyOf(u.side)).some((e) => dist(e, u) <= n && G.mem[u.side].has(e.id)); }
  // Rest: steadies the unit (+4 morale) and refills 3 ammo from a truck in reach, or 2 from what the crews carry (the owner, 21 Dec: losing the truck starved everyone)
  function canRest(u) { return !!clearable(u) || u.alive && !u.done && !u.moved && !u.fired && !nearEnemy(u, 2) && (T(u.r, u.c).kind !== 'river' || u.ty.air) && (u.mor < MOR_MAX || u.ammo < u.ty.ammo); }
  function rest(u) {
    if (!canRest(u)) return false;
    const ob = clearable(u); if (ob) { G.mines.delete(K(ob.r, ob.c)); G.log.push({ turn: G.turn, kind: 'cleared', a: u.id, r: ob.r, c: ob.c }); u.done = true; u.rested = true; return true; }
    u.mor = Math.min(MOR_MAX, u.mor + 4);
    const tr = u.ammo < u.ty.ammo ? supplyFor(u) : null;
    if (tr) u.ammo = Math.min(u.ty.ammo, u.ammo + 3); else u.ammo = Math.min(u.ty.ammo, u.ammo + 2);
    u.done = true; u.rested = true; return true;
  }

  /* ---- placing your force before the mission (the owner, 21 Dec). G.zone is set by setupMission ---- */
  function inZone(u, h) { const t = T(h.r, h.c); return !!(t && G.zone && G.zone(t) && (t.kind !== 'river' || u.ty.air)); }
  function place(u, r, c) {                    // moves u there; a friend already there swaps places. -> the friend or true, or false if not allowed
    if (!inZone(u, { r, c })) return false;
    const o = unitAt(r, c); if (o === u) return true;
    if (o) { if (o.side !== u.side || !inZone(o, u)) return false; o.r = u.r; o.c = u.c; }
    u.r = r; u.c = c; return o || true;
  }
  function begin() { G.mem.US.clear(); G.mem.SU.clear(); for (const u of G.units) { u.moved = u.fired = u.done = false; } faceEnemies('US'); startSide('US'); }

  /* ---- objectives and points ---- */
  function updateObjectives() {
    for (const o of G.objectives) {
      const here = o.hexes.map((h) => unitAt(h.r, h.c)).filter((u) => u && !u.ty.air);      // helicopters cannot take or block ground
      const us = here.some((u) => u.side === 'US'), su = here.some((u) => u.side === 'SU');
      // Infantry takes ground (the owner, 21 Dec): only foot soldiers can take a place; vehicles can only block the enemy from taking it
      const usInf = here.some((u) => u.side === 'US' && u.ty.inf), suInf = here.some((u) => u.side === 'SU' && u.ty.inf);
      if (usInf && !su) o.owner = 'US'; else if (suInf && !us) o.owner = 'SU';
    }
  }
  const GRADES = ['Defeat', 'Marginal victory', 'Tactical victory', 'Decisive victory'];
  const fuel = () => { const l = G.units.filter((u) => u.ty.fuel); return { all: l.length, burned: l.filter((u) => !u.alive).length, gone: l.filter((u) => u.escaped).length }; };
  function score() {
    const kills = G.units.filter((u) => u.side === 'SU' && !u.alive);
    const killPts = kills.reduce((s, u) => s + u.ty.value, 0);
    const usAll = G.units.filter((u) => u.side === 'US');
    const lost = usAll.filter((u) => !u.alive);
    const lostPts = lost.reduce((s, u) => s + u.ty.value, 0), out = usAll.filter((u) => u.escaped && !u.ty.air), alivePts = Math.round(alive('US').concat(usAll.filter((u) => u.escaped)).reduce((s, u) => s + u.ty.value, 0) / 2);
    const held = G.objectives.filter((o) => o.owner === 'US');
    const objPts = held.reduce((s, o) => s + o.pts, 0);
    const escPts = G.escaped * 15;
    const taskPts = (G.tasks || []).filter((t) => t.state === 'done').reduce((s, t) => s + (t.pts || 0), 0);
    const saved = usAll.filter((u) => u.extra && u.ty.civ && u.escaped).reduce((s, u) => s + u.hp, 0);
    const fuelPts = G.mission && G.mission.fuel ? fuel().burned * 30 : 0, total = fuelPts + objPts + taskPts + (G.people ? Math.round(G.people.out / 2) : 0) + saved * 20 + killPts + alivePts - lostPts - escPts;
    let grade;
    if (G.mission && G.mission.fuel) {      // the fuel trucks count, nothing else; the best grade also needs the villagers
      const F = fuel(), f = F.all ? F.burned / F.all : 0; grade = f >= 0.85 ? 3 : f >= 0.7 ? 2 : f >= 0.5 ? 1 : 0; if (grade > 2 && G.chose.village !== undefined && !G.flags.saved) grade = 2;
    } else if (G.mission && G.mission.type === 'destroy') {
      const suAll = G.units.filter((u) => u.side === 'SU').length, f = kills.length / suAll;
      grade = f >= 0.75 ? 3 : f >= 0.5 ? 2 : f >= 0.3 ? 1 : 0;
      if (G.escaped >= suAll * 0.4) grade = Math.min(grade, 1);
      if (G.mission.prize) { const p = G.units.find((u) => u.name === G.mission.prize); if (p && !p.alive && f >= 0.2) grade = Math.min(3, grade + 1); else if (p && p.escaped) grade = Math.min(grade, 1); }      // the one target that counts more than the rest
    } else if (G.mission && G.mission.type === 'breakout') {      // how many of your ground units got away
      const f = out.filter((u) => !u.late).length / (usAll.filter((u) => !u.ty.air && !u.late).length || 1); grade = f >= 0.8 ? 3 : f >= 0.65 ? 2 : f >= 0.5 ? 1 : 0;
    } else {
      const f = G.objectives.length ? held.length / G.objectives.length : 0;
      grade = f >= 1 ? 3 : f >= 0.5 ? 2 : f > 0 ? 1 : 0;
    }
    if (grade > 2 && G.flags && G.flags.few) grade = 2;
    if (grade > 0 && grade < 3 && G.flags && G.flags.cp) grade++;      // their command post is worth a grade
    if (grade > 1 && G.flags && G.flags.tapes && !G.flags.sent) grade = 1;      // what this battle was about did not get out
    if (grade > 1 && (G.tasks || []).some((t) => t.must && t.state === 'failed')) grade = 1;      // the thing that must not fall fell
    if (grade > 2 && G.mission && G.mission.star) { const p = G.units.find((u) => u.name === G.mission.star); if (p ? !p.alive || !isHome(p) : !G.mission.starFree && !G.flags.safe) grade = 2; }      // the best result also needs the person this battle is about
    /* a battle about people: no train, no victory; everyone out is the best there is */
    const Q = G.people; if (Q && !Q.guest) grade = !Q.out ? 0 : Q.out >= Q.all ? 3 : G.chose.train === 2 || G.flags.half ? 1 : 2;
    if (alive('US').length === 0 && !out.length) grade = 0;
    if (grade > (Q ? 1 : 0) && lost.length > usAll.length / 2) grade--;
    /* neither side won (the owner, 24 Dec): under half the places held, more enemies got away than were destroyed, or points below zero */
    const type = G.mission && G.mission.type, drawWhy = grade < 1 ? '' : Q ? (G.flags.half ? 'Only half of them got out' : '') : type === 'destroy' && !G.mission.fuel && G.escaped > kills.length && !(G.mission.prize && grade > 1) ? 'More of them got away than you destroyed' : type !== 'destroy' && type !== 'breakout' && G.objectives.length && held.length / G.objectives.length < 0.5 ? `You hold only ${held.length} of ${G.objectives.length}` : total < 0 && !G.mission.fuel ? 'It cost more than it gained' : '';
    if (drawWhy) grade = 1;
    return { fuelPts, saved, people: Q ? Q.out : 0, out: out.filter((u) => !u.late).length, total, taskPts, objPts, killPts, alivePts, lostPts, escPts, escaped: G.escaped, held: held.length, kills: kills.length, lost: lost.length, grade, draw: !!drawWhy, drawWhy, gradeName: drawWhy ? 'Draw' : GRADES[grade] };
  }
  function checkOver() {
    if (G.over) return;
    if (!alive('US').some((u) => !u.ty.air) && G.units.some((u) => u.side === 'US' && u.escaped)) G.over = 'US out';
    else if (alive('US').length === 0) G.over = 'US wiped out';
    else if (alive('SU').length === 0 && !G.tut && !G.units.some((u) => u.side === 'SU' && u.offboard && !u.escaped)) G.over = G.escaped ? 'Soviet column gone' : 'Soviet force destroyed';
  }

  /* ---- turns ---- */
  function startSide(side) {
    G.side = side;
    for (const u of G.units) if (u.side !== side) u.react = 0;      // the other side can shoot back and fire on overwatch again
    G.resupply = []; G.rallied = [];
    const kn = known(side);
    for (const u of alive(side)) {
      u.moved = false; u.fired = false; u.done = !!u.ty.ship; u.rested = false; u.wet = false;
      const was = morState(u);
      let up = 1 + (inCommand(u) ? 1 : 0) + (u.dug ? 1 : 0) + (kn.some((k) => dist(k, u) <= 3) ? 0 : 1) + (u.vet === 3 ? 1 : 0);
      u.mor = Math.min(MOR_MAX, u.mor + up);
      if (was === 'broken' && morState(u) !== 'broken') G.rallied.push(u);
      const tr = u.ammo < u.ty.ammo ? supplyFor(u) : null;       // automatic resupply from a nearby truck
      if (tr) { u.ammo = Math.min(u.ty.ammo, u.ammo + 2); G.resupply.push(u); }
      else if (u.ammo < u.ty.ammo && !u.ty.hq && inCommand(u)) u.ammo++;      // the command post keeps a small reserve
    }
    remember(side); if (G.tut && side === 'US') TUT.lesson();
  }
  function endSide() {                      // returns what happened at the change of side
    remember(G.side); remember(enemyOf(G.side));
    if (!G.tut || G.side === 'US') faceEnemies(G.side);          // in the tutorial the T-72s keep facing the way they drive
    if (G.tut) TUT.turn();
    updateObjectives();
    const ev = [];
    if (G.side === 'US') EV.land(ev);
    if (G.side === 'SU') {
      G.turn++;
      for (const [k, until] of G.smoke) if (until < G.turn) { G.smoke.delete(k); ev.push({ kind: 'smokeGone', k }); if (TERR.get(k) && TERR.get(k).fire) { delete TERR.get(k).fire; roadField.clear(); } }
      if (G.turn > G.maxTurn) G.over = G.over || 'Time';
      for (const u of G.units) if (u.offboard && !u.escaped && u.arrive <= G.turn) {     // reinforcements enter at their edge hex (or the nearest free one)
        const spot = u.ty.air ? (unitAt(u.r, u.c) ? null : { r: u.r, c: u.c }) || freeNear(u.r, u.c) : freeNear(u.r, u.c); if (spot) { u.r = spot.r; u.c = spot.c; u.offboard = false; ev.push({ kind: 'arrive', u }); }
      }
      if (!G.over) { if (!G.tut) sitting(); EV.turn(ev); if (!G.tut) huntSitters(ev); }
      startSide('US');
    } else startSide('SU');
    checkOver();
    return ev;
  }
  /* broken units fall back by themselves: away from known enemies, toward their own side of the map */
  function fallBackPlan(u) {
    if (!u.alive || u.offboard || u.ty.ship || morState(u) !== 'broken' || u.done) return null;
    const kn = known(u.side), home = u.side === 'US' ? 1 : -1, rc = reach(u);
    let best = null;
    for (const [k] of rc.best) {
      const [r, c] = k.split(',').map(Number); if (T(r, c).kind === 'river' || (G.exit && G.exit.has(k))) continue;
      const near = kn.length ? Math.min(...kn.map((e) => dist(e, { r, c }))) : 10;
      const v = Math.min(near, 8) * 2 + (r - u.r) * home * 0.8 + (covered(T(r, c)) ? 1.5 : 0) - threatAt(u, { r, c }, kn) * 2;
      if (!best || v > best.v) best = { v, r, c };
    }
    if (!best || (best.r === u.r && best.c === u.c)) return null;
    return { u, r: best.r, c: best.c, path: pathTo(rc, best.r, best.c) };
  }
  function freeNear(r, c) {
    for (let n = 0; n < 6; n++) for (const h of HX.hexesWithin(r, c, n)) { const t = T(h.r, h.c); if (t && t.kind !== 'river' && !unitAt(h.r, h.c)) return h; }
    return null;
  }

  /* ---- the computer opponent (also plays your side in the automated test) ----
     Honest fog: it only uses enemies its side can see now, plus a 3-turn memory. Scores every option, picks the best.
     Attackers: scouts go first, artillery fires before the assault, smoke blinds the worst threat, the main body
     waits behind the recon until it knows where you are (or turn 3), then pushes. Defenders hold ground and cover. */
  const AIW = { kill: 1.6, progress: 6, cover: 5, exposure: 1.0, hold: 14, dig: 4, stand: 4 };
  function known(side) { return [...G.mem[side].values()].filter((m) => m.u.alive && !m.u.offboard).map((m) => ({ r: m.r, c: m.c, u: m.u })); }
  function expDamage(att, tgt, fromHex) {
    const o = odds(att, tgt, fromHex); if (!o) return 0;
    const ev = o.ev * 3 / tgt.ty.n;                             // on the old 3-point scale, so the weights below still fit
    const prize = tgt.ty.cross ? 0.08 : tgt.ty.civ && tgt.side === 'US' ? 0.25 : tgt.ty.ship ? 1.7 : tgt.ty.fuel ? 3 : tgt.ty.truck || tgt.ty.hq ? 1.5 : 1;          // trucks and command posts are worth going after
    return (ev + (o.ev >= tgt.hp * 0.6 ? Math.min(1, o.ev / tgt.hp) * o.p * tgt.ty.value * 0.15 * AIW.kill : 0) + o.p * 0.3) * prize;
  }
  function threatAt(u, h, kn) {               // how much the known enemies could hurt u standing at h
    let s = 0; const t = T(h.r, h.c);
    for (const k of kn) {
      const e = k.u; if (!e.alive || (e.ty.at === 0 && e.ty.sa <= 1)) continue;
      const d = dist(k, h);
      if (u.ty.air) { if (e.ty.aa && d <= e.ty.aaRange && groundLos(k, h, 0, LIFT)) s += e.ty.aaAcc * e.ty.aa; continue; }
      if (d > e.ty.range) continue;
      if (!e.ty.indirect && tooHigh(e.ty, k, h)) continue;
      if (!e.ty.indirect && d > 1 && !(e.ty.air ? groundLos(k, h, LIFT, 0) : los(k, h))) continue;
      let p = e.ty.acc * (1 - e.ty.fall * d / e.ty.range);
      if (t.kind === 'woods') p *= u.ty.inf ? 0.55 : 0.7; if (t.kind === 'village') p *= u.ty.inf ? 0.5 : 0.65; if (screen(t)) p *= 0.85;
      if (d > e.ty.sight * (covered(t) ? 0.45 : 1)) p *= 0.3;
      const power = u.ty.arm >= 1 ? e.ty.at : e.ty.sa, net = power - u.ty.arm;
      s += p * Math.max(0.3, net >= 3 ? 3 : net);
    }
    return s;
  }
  const runTo = () => (G.fallen && !G.fallen.back ? G.fallen.jam : G.exitList);      // a blocked road: the column piles up at the rocks until it turns round
  function goalFor(u) {
    if (u.chase) { const x = G.units.find((q) => q.name === u.chase && q.alive && !q.offboard); if (x) return { hexes: [{ r: x.r, c: x.c }], pts: 0, charge: true }; }
    if (u.mark) return { hexes: u.mark, pts: 0, charge: true, hold: 0 };      // sent there by an event
    if (u.side === 'US') { const t = (G.tasks || []).find((q) => q.must && q.state === 'open'); if (t && !u.ty.truck && !u.ty.hq && !u.ty.air && alive('US').filter((m) => !m.ty.truck && !m.ty.hq && !m.ty.air && dist(m, t.hexes[0]) < dist(u, t.hexes[0])).length < (G.mission.type === 'hold' ? 2 : 5)) return { hexes: t.hexes, pts: 0, charge: true }; }      // the computer guards what must not fall
    if (u.side === 'US' && G.mission.hunt && !u.ty.truck && !u.ty.hq && !u.ty.inf && !u.ty.indirect) { const x = G.units.find((q) => q.name === G.mission.hunt && q.alive && !q.offboard); if (x && alive('US').filter((m) => !m.ty.truck && !m.ty.hq && !m.ty.inf && !m.ty.indirect && dist(m, x) < dist(u, x)).length < 3) return { hexes: [{ r: x.r, c: x.c }], pts: 0, charge: true }; }      // and goes for the one target that matters
    const role = G.role[u.side], ord = CO.order(u); if (ord) return ord;     // the commander's orders come first (tools/commander.js)
    if (role === 'run' && steep()) {      // the escort: gunships and men on foot go for the ambushers; tanks and carriers drive with the trucks until the road is blocked, then they fight
      const kn = u.ty.truck || !(u.ty.air || u.ty.foot || G.fallen) ? [] : known('SU'); if (kn.length) { const b = kn.reduce((a, k) => (dist(k, u) < dist(a, u) ? k : a)); return { hexes: [{ r: b.r, c: b.c }], pts: 0, charge: true }; }
      if (u.ty.air || u.ty.foot) return { hexes: G.ambushZone, pts: 0, charge: true };
    }
    if (role === 'run') return { hexes: runTo(), pts: 0 };
    if (role === 'ambush' && G.mission.fuel) { const kn = known('US').filter((k) => k.u.ty.fuel); if (kn.length) { const b = kn.reduce((a, k) => (dist(k, u) < dist(a, u) ? k : a)); return { hexes: [{ r: b.r, c: b.c }], pts: 0 }; } if (G.fallen) return { hexes: runTo(), pts: 0 }; }
    if (role === 'ambush') return { hexes: G.ambushZone, pts: 0 };
    const objs = G.objectives;
    if (role === 'attack') {
      const notMine = objs.filter((o) => o.owner !== u.side);
      const list = notMine.length ? notMine : objs;
      return list.reduce((b, o) => (dist(u, o.hexes[0]) - o.pts / 40 < dist(u, b.hexes[0]) - b.pts / 40 ? o : b), list[0]);
    }
    return objs.reduce((b, o) => (dist(u, o.hexes[0]) - o.pts / 30 < dist(u, b.hexes[0]) - b.pts / 30 ? o : b), objs[0]);
  }
  /* a platoon of the story and where it has to go: `to` in M.extra. 'bank' = your side of the river (from row `row` on), 'exit' = off the map */
  const spec = (u) => u.extra && (G.mission.extra || []).find((x) => x.name === u.name);
  const southBank = (t) => (t.bank ? t.bank === 'US' : t.r > 0);      // the first map has no banks marked
  function homeHexes(u) { const x = spec(u); return !x || !x.to ? null : Array.isArray(x.to) ? new Set(x.to.map(([r, c]) => K(r, c))) : x.to === 'exit' ? G.exit : new Set([...TERR.values()].filter((t) => southBank(t) && t.kind !== 'river' && t.r >= (x.row ?? -99)).map((t) => K(t.r, t.c))); }
  const isHome = (u) => u.escaped || (Array.isArray((spec(u) || {}).to) && (!!G.flags[spec(u).off] || homeHexes(u).has(K(u.r, u.c)))) || (u.alive && !!spec(u) && spec(u).to === 'bank' && southBank(T(u.r, u.c)) && u.r >= (spec(u).row ?? -99));
  const hero = () => G.units.find((u) => u.alive && u.extra && spec(u) && spec(u).to && !isHome(u));      // the one on its way
  /* the platoon the first turns talk about: M.scout = { task, from: turn, types } is the nearest platoon of those types, sent to that side objective */
  function scout() {
    const M = G.mission || {}, t = M.scout && G.turn >= (M.scout.from || 1) && G.turn < 6 && G.tasks.find((x) => x.id === M.scout.task && x.state === 'open'); if (!t) return null;
    if (!G.scout) { const l = alive('US').filter((u) => M.scout.types.includes(u.type)); if (!l.length) return null; G.scout = l.map((u) => ({ u, w: wayOut(u, taskHexes(t)) })).filter((x) => x.w).sort((a, b) => a.w.path.length - b.w.path.length)[0]?.u.id || -1; }
    const u = G.units.find((x) => x.id === G.scout); return u && u.alive && !taskHexes(t).has(K(u.r, u.c)) && morState(u) !== 'broken' ? u : null;
  }
  const taskHexes = (t) => new Set(t.hexes.map((h) => K(h.r, h.c)));
  const leader = () => hero() || scout(), leadTo = (u) => (u === hero() ? homeHexes(u) : taskHexes(G.tasks.find((x) => x.id === G.mission.scout.task)));
  /* the quickest way off the map for one unit, turn by turn at its real speed (other units are ignored): how many turns, and the hexes */
  function wayOut(u, goals) {                  // goals: other hexes to get to, as a Set of keys
    if (!goals && (!G.exit || u.side !== G.exitSide)) return null; goals = goals || G.exit;
    const best = new Map([[K(u.r, u.c), u.moved ? MOVE : 0]]), prev = new Map(), q = [[u.moved ? MOVE : 0, u.r, u.c]];      // cost counts whole turns of MOVE
    while (q.length) {
      let bi = 0; for (let i = 1; i < q.length; i++) if (q[i][0] < q[bi][0]) bi = i;
      const [d, r, c] = q.splice(bi, 1)[0], k0 = K(r, c), from = T(r, c); if (d > best.get(k0) + 1e-9) continue;
      if (goals.has(k0)) { const path = [{ r, c }]; let k = k0; while (prev.has(k)) { const p = prev.get(k); path.unshift({ r: p[0], c: p[1] }); k = K(p[0], p[1]); } return { turns: Math.max(0, Math.ceil(d / MOVE - 1e-6) - (u.moved ? 1 : 0)), path }; }
      for (const n of HX.neighbors(r, c)) {
        const s = stepCost(u, from, T(n.r, n.c)); if (s === Infinity) continue;
        const turn = Math.floor(d / MOVE + 1e-6), used = d - turn * MOVE, nd = used + s > MOVE + 1e-6 ? (turn + 1) * MOVE + s : d + s, k = K(n.r, n.c);      // no room left this turn: start the step next turn
        if (!best.has(k) || nd < best.get(k) - 1e-9) { best.set(k, nd); prev.set(k, [r, c]); q.push([nd, n.r, n.c]); }
      }
    }
    return null;
  }
  /* how far it really is to drive to the goal, around rivers and over bridges, in hexes. Maps with more than one way across
     need this: in a straight line a tank would sit at the river bank for ever. Worked out once per goal and kind of vehicle, so without mines: those come and go. */
  const roadField = new Map();
  function goalDist(u, h, goal) {
    if (!(G.mission && G.mission.map) && !(u.side !== 'US' && G.plan)) return Math.min(...goal.hexes.map((g) => dist(g, h)));
    const kind = u.ty.foot ? u.ty.climb ? 'c' : 'f' : u.ty.swim ? 's' : WHEELS.has(u.type) ? 'w' : 't', key = kind + goal.hexes.map((g) => K(g.r, g.c)).join();
    let F = roadField.get(key);
    if (!F) {
      F = new Map(); const q = goal.hexes.map((g) => [0, g.r, g.c]); for (const g of goal.hexes) F.set(K(g.r, g.c), 0);
      while (q.length) {
        let bi = 0; for (let i = 1; i < q.length; i++) if (q[i][0] < q[bi][0]) bi = i;
        const [d, r, c] = q.splice(bi, 1)[0], to = T(r, c); if (d > F.get(K(r, c))) continue;
        for (const n of HX.neighbors(r, c)) { const from = T(n.r, n.c); if (!from) continue; const s = plainCost(u, from, to); if (s === Infinity) continue; const nd = d + Math.max(0.5, Math.min(4, s * 2)), k = K(n.r, n.c); if (!F.has(k) || nd < F.get(k) - 1e-9) { F.set(k, nd); q.push([nd, n.r, n.c]); } }
      }
      roadField.set(key, F);
    }
    const v = F.get(K(h.r, h.c)); return v === undefined ? 40 : v;
  }
  const wrongBank = (u, h) => u.side === 'US' && G.mission && G.mission.usBank && (G.mission.map ? T(h.r, h.c).bank !== 'US' : h.r < 0);
  function staging(u, goal) { if (goal.hold !== undefined) return goal.hold;
                          // attackers' main body waits for the recon (or turn 3)
    if (G.role[u.side] !== 'attack' || u.ty.cls === 'scout') return 0;
    if (G.turn >= 3 || known(u.side).length >= 2) return 0;
    return 7;                                    // hold about 7 hexes short of the goal
  }
  const objTaken = (goal, side) => { const o = goal.hexes.length && G.objectives.find((x) => x.hexes.length === goal.hexes.length && x.hexes[0].r === goal.hexes[0].r && x.hexes[0].c === goal.hexes[0].c); return o ? o.owner === side : null; };
  const late = () => Math.max(0.15, Math.min(1, 1.5 - 1.6 * G.turn / G.maxTurn));      // the computer playing the owner's side attacks harder as the clock runs down (balance tests only)
  function truckValue(u, h, kn) {             // supply trucks: stay out of sight, a little behind, close to whoever needs ammo
    let v = 0; const t = T(h.r, h.c), mine = alive(u.side).filter((m) => m !== u && !m.ty.truck);
    for (const m of mine) { const d = dist(m, h); if (d <= SUP_RANGE) v += 2 + (m.ty.ammo - m.ammo) * 1.5; else v -= Math.min(d - SUP_RANGE, 6) * 0.25; }
    v -= threatAt(u, h, kn) * 12 + kn.filter((k) => dist(k, h) <= 5).length * 6;
    if (covered(t)) v += 3; if (t.kind === 'river') v -= 20;
    if (wrongBank(u, h)) v -= 25;
    if (G.exit && G.role[u.side] === 'run') v -= Math.min(...runTo().map((g) => dist(g, h))) * 3;
    return v;
  }
  function heliValue(u, h, kn, goal, t) {     // helicopters: near the action but out of reach of the guns, low behind something
    const dg = Math.min(...goal.hexes.map((g) => dist(g, h))), tg = kn.filter((k) => !k.u.ty.air && !k.u.ty.truck);
    let v = -Math.abs(dg - (tg.length ? 8 : 10)) * 1.2 - threatAt(u, h, kn) * 9;
    const seenBy = tg.filter((k) => dist(k, h) <= 14 && groundLos(k, h)).length; v -= Math.min(seenBy, 5) * 0.8;
    for (const k of tg) { const d = dist(k, h); if (d < 5) v -= (5 - d) * 3; }
    if (tg.length) v -= Math.max(0, Math.min(...tg.map((k) => dist(k, h))) - u.ty.range * 0.8) * 1.5;
    if (u.ammo === 0) { for (const tr of alive(u.side)) if (tr.ty.truck) v += Math.max(0, 12 - dist(tr, h)) * 2; v += (h.r - u.r) * (u.side === 'US' ? 1 : -1) * 0.5; }
    return v + (covered(t) ? 1 : 0);
  }
  function posValue(u, h, kn, goal) {
    if (u.ty.truck) return truckValue(u, h, kn);
    const t = T(h.r, h.c), role = goal.charge ? 'attack' : goal.pin ? 'attack' : G.role[u.side]; let v = 0;
    if (u.ty.air) return heliValue(u, h, kn, goal, t);
    if (u.ty.cls === 'aa') { let n = 0; for (const m of alive(u.side)) if (m !== u && !m.ty.truck && !m.ty.air && dist(m, h) <= 4) n++; v += Math.min(n, 5) * 2; }   // guns stay with the troops they protect
    if (u.ammo <= 2 && u.ty.ammo) for (const tr of alive(u.side)) if (tr.ty.truck && dist(tr, h) <= SUP_RANGE) { v += 6; break; }
    if (alive(u.side).some((x) => x.ty.hq && x !== u && dist(x, h) <= CMD_RANGE)) v += 1;
    const dg = goalDist(u, h, goal);
    if (role === 'attack' || role === 'run') {
      const hold = staging(u, goal);
      v -= Math.max(dg, hold) * AIW.progress * (role === 'run' ? 1.6 : 1) * (u.ty.cls === 'arty' ? 0.15 : u.ty.cls === 'at' ? 0.6 : u.ty.cls === 'aa' ? 0.5 : 1);
    } else v -= Math.max(0, dg - (u.ty.cls === 'scout' ? 6 : u.ty.cls === 'arty' ? 8 : u.ty.cls === 'aa' ? 4 : u.ty.inf ? 0 : 3)) * AIW.progress * 0.8;
    if (role !== 'run' && goal.hexes.some((g) => g.r === h.r && g.c === h.c)) v += AIW.hold * (u.ty.inf ? (role === 'attack' ? 2.5 : 1.5) : role === 'attack' ? (objTaken(goal, u.side) === false ? -1.5 : 0.3) : 1);   // attacking vehicles leave the objective hexes free for the infantry
    if (covered(t)) v += AIW.cover * (u.ty.inf ? 1.6 : 0.8) * (role === 'run' ? 0.2 : 1);
    if (screen(t)) v += AIW.cover * 0.3;
    if (t.kind === 'river' || t.kind === 'ford') v -= 8;
    if (wrongBank(u, h)) v -= 25;    // defenders stay on their own bank
    const careful = role === 'attack' ? 0.6 * (u.side === 'US' ? late() : 1) : role === 'run' ? 0.25 : 2.2;
    v -= threatAt(u, h, kn) * AIW.exposure * (u.ty.value / 10) * careful * (zeroed(u) && h.r === u.r && h.c === u.c ? SIT.zero : 1);
    if (role !== 'attack' && role !== 'run' && h.r === u.r && h.c === u.c && u.spot === K(u.r, u.c)) {      // time to change position: the enemy has the range, or the guns will find a group that sits still
      if (zeroed(u)) v -= 6; if (u.side === 'US' && u.stay >= 1 && kn.length && alive('US').some((m) => m !== u && m.stay >= 1 && dist(m, u) <= 2)) v -= 4;
    }
    if (u.ty.cls === 'arty' || u.ty.hq) v -= kn.filter((k) => dist(k, h) <= 4).length * 6;
    if (role !== 'attack' && role !== 'run' && u.ty.cls !== 'arty') for (const k of kn) if (dist(k, h) <= reachOf(u, k.u) && los(h, k)) v += 1.5;
    if (EV.danger(u.side, h)) v -= 14;
    if (G.mines.size) { const m = foeMine(u.side, h.r, h.c); if (m && m.known && !(h.r === u.r && h.c === u.c)) v -= m.block ? 1 : u.ty.value * 0.5; }
    if (u.ty.eng) {                                                 // engineers: to the obstacle nearest to where everybody wants to go
      let b = 99; for (const [k, m] of G.mines) if (m.side !== u.side && m.known) { const [r, c] = k.split(',').map(Number); b = Math.min(b, Math.max(1, dist({ r, c }, h)) + Math.min(...goal.hexes.map((g) => dist(g, { r, c }))) * 0.3); }
      if (b < 99) v -= b * 5;
    }
    if (G.smoke.has(K(h.r, h.c)) && role === 'attack') v += 2;
    return v;
  }
  function bestShot(u, fromHex) {
    let best = null;
    for (const e of spotted(u.side)) { const v = expDamage(u, e, fromHex) * (u.side === 'US' ? 1 : CO.focus(e)); if (v > 0 && (!best || v > best.v)) best = { t: e, v }; }
    return best;
  }
  function smokePlan(u) {                      // attackers: blind the known enemy that covers the most of our units
    if (!canSmoke(u) || G.role[u.side] !== 'attack') return null;
    const kn = known(u.side), mine = alive(u.side);
    let best = null;
    for (const k of kn) {
      if (!smokeTargetsOk(u, k) || G.smoke.has(K(k.r, k.c))) continue;
      const covers = mine.filter((m) => dist(m, k) <= k.u.ty.range && los(k, m)).length;
      if (covers >= 3 && (!best || covers > best.n)) best = { h: { r: k.r, c: k.c }, n: covers };
    }
    return best;
  }
  function planUnit(u) { still = {}; try { return planNow(u); } finally { still = null; } }
  function planNow(u) {                        // -> list of actions [{kind:'move', path}, {kind:'fire', t}] or [{kind:'dig'}]...
    if (G.tut) { const p = TUT.plan(u); if (p) return p; }      // the tutorial's script (tools/tutorial_rules.js)
    if (u.ty.fuel && !u.done) {      // the fuel drives on along the road, whatever happens, as far as it can
      const rc = reach(u), g = { hexes: runTo() }; let b = null, bd = goalDist(u, u, g) - 0.4; for (const k of rc.best.keys()) { const [r, c] = k.split(',').map(Number), d = goalDist(u, { r, c }, g); if (d < bd) { bd = d; b = { r, c }; } }
      return b ? [{ kind: 'move', r: b.r, c: b.c, path: pathTo(rc, b.r, b.c) }] : [];
    }
    if (u.done || u.ty.ship || morState(u) === 'broken') return [];     // broken units only fall back (fallBacks), nothing else
    const kn = known(u.side), goal = goalFor(u);
    if (u.side === 'US' && u === leader() && !u.moved) {      // drives home by itself when the computer plays your side
      const w = wayOut(u, leadTo(u)), rc = reach(u); let to = null; if (w) for (const h of w.path.slice(1)) if (rc.best.has(K(h.r, h.c)) && !unitAt(h.r, h.c)) to = h; if (to) return [{ kind: 'move', r: to.r, c: to.c, path: pathTo(rc, to.r, to.c) }]; if (u.ty.civ) return []; }
    if (u.ty.indirect) {
      const s = canAttack(u) ? bestShot(u) : null, sm = smokePlan(u);      // no shells left, no fire mission
      if (sm && (!s || s.v < 0.9)) return [{ kind: 'smoke', r: sm.h.r, c: sm.h.c }];
      if (s) return [{ kind: 'fire', t: s.t }];
    }
    const here = { r: u.r, c: u.c };
    const stay = posValue(u, here, kn, goal);
    const opts = [];
    if (canAttack(u)) { const s = bestShot(u); if (s) opts.push({ v: stay + s.v * 10, acts: [{ kind: 'fire', t: s.t }] }); }
    const rc = reach(u);
    for (const [k] of rc.best) {
      const [r, c] = k.split(',').map(Number), h = { r, c };
      let v = posValue(u, h, kn, goal), acts = [{ kind: 'move', r, c, path: pathTo(rc, r, c) }];
      if (G.role[u.side] === 'defend' && !goal.charge && !u.ty.air && !u.ty.truck && !zeroed(u)) v -= AIW.stand * (u.dug ? 2 : 1);      // defenders leave a good place, and a dug-in one most of all, only for a clearly better one
      const exits = G.exit && G.exit.has(k);
      if (!u.ty.still && u.ammo > 0 && !u.fired && !u.wet && (T(r, c).kind !== 'river' || u.ty.air) && !exits) {
        let shot = null;
        for (const e of spotted(u.side)) { const ev = expDamage(u, e, h) * (u.side === 'US' ? 1 : CO.focus(e)); if (ev > 0 && (!shot || ev > shot.v)) shot = { t: e, v: ev }; }
        if (shot) { v += shot.v * 10; acts = acts.concat([{ kind: 'fire', t: shot.t }]); }
      }
      if (exits && u.side === G.exitSide) { if (u.ty.air) continue; v += 60; }
      opts.push({ v, acts });
    }
    const quiet = !nearEnemy(u, 2), role = G.role[u.side];
    if (clearable(u)) return [{ kind: 'rest' }];
    if ((u.ty.eng || u.ty.charge) && role !== 'attack' && role !== 'run' && mineSpot(u) && canDig(u)) opts.push({ v: stay + 9, acts: [{ kind: 'dig' }] });
    if (canRest(u) && (u.mor <= 6 || u.ammo <= 1 || (u.ammo <= 2 && supplyFor(u)))) opts.push({ v: stay + 8 + (MOR_MAX - u.mor) * 1.5, acts: [{ kind: 'rest' }] });
    if (canDig(u)) opts.push({ v: stay + (role === 'attack' || role === 'run' ? AIW.dig * 0.3 : AIW.dig) * (quiet ? 1 : 0.6), acts: [{ kind: 'dig' }] });
    opts.push({ v: stay, acts: [] });
    opts.sort((a, b) => b.v - a.v);
    return opts[0].acts;
  }
  const AI_ORDER = { scout: 0, arty: 1, heli: 1.5, tank: 2, inf: 3, at: 4, eng: 2.5, aa: 4.5, hq: 5, supply: 6, ship: 7 };
  function aiUnits(side) { return alive(side).sort((a, b) => AI_ORDER[a.ty.cls] - AI_ORDER[b.ty.cls]); }

  /* run one AI side-turn headless (for the node test); the page runs the same plan step by step with animation */
  function* fallBacks(side) { for (const u of aiUnits(side)) { const fb = fallBackPlan(u); if (fb) yield fb; } }      // one at a time: the caller moves each platoon before the next one looks for a place, or two would pick the same hex
  function applyFallBack(fb) { moveUnit(fb.u, fb.r, fb.c); fb.u.done = true; fb.u.dug = false; }
  const EV = makeEvents({ isHome: (u) => isHome(u), fuel: () => fuel(),  newRoads: () => roadField.clear(), losCache, G, T, K, HX, dist, alive, known, addUnit, freeNear, takeLoss, shake, covered, checkOver, unitAt, all: () => TERR.values(), rnd: () => rnd() });
  const LAND = makeLanding({ G, T, HX, dist, addUnit, unitAt, checkOver, rnd: () => rnd() });
  const CO = makeCommander({ G, T, K, HX, dist, alive, known, goalDist, covered, rnd: () => rnd() });
  const TUT = makeTutorial({ G, K, alive, reach, pathTo, line: HX.line });
  function command(side) { return side === 'SU' && !G.noPlan ? CO.think() : []; }     // the page calls this before the Soviet platoons move
  function aiTurnHeadless(side) {
    if (side === 'US') EV.autoAnswer();
    if (side === 'SU') LAND.sail(); else if (G.landing && !G.noBlow && LAND.blowPlan()) LAND.blow(); command(side); for (const fb of fallBacks(side)) applyFallBack(fb);
    remember(side); { const st = strikePlan(side), mp = st ? null : minePlan(side); if (st) { strike(side, st.t, st.id); remember(side); } else if (mp) mineShells(side, mp); }
    for (const u of aiUnits(side)) {
      if (!u.alive || u.offboard || G.over) continue;
      remember(side);
      for (const a of planUnit(u)) {
        if (!u.alive || u.offboard) break;
        if (a.kind === 'move') {
          const end = advance(u, a.path); if (!u.alive) break;
          const h = a.path[end]; moveUnit(u, h.r, h.c); if (end < a.path.length - 1) u.done = true;
        } else if (a.kind === 'fire') { if (a.t.alive && !a.t.offboard) { attack(u, a.t); if (canReturn(a.t, u)) attack(a.t, u, 'return'); } }
        else if (a.kind === 'smoke') fireSmoke(u, a);
        else if (a.kind === 'dig') digIn(u);
        else if (a.kind === 'rest') rest(u);
        remember(side);
      }
    }
  }

  return { redTexts, red, fuel, hero, leader, leadTo, isHome, homeHexes, spec, SIT, zeroed, G, EV, LAND, TUT, WEATHER, CLASSES, TYPES, STRIKES, strikeOdds, strike, strikePlan, minePlan, mineOk, mineShells, layMine, foeMine, trip, clearable, mineSpot, reachOf, weapon, losU, popped, freeNear, inZone, place, begin, MOVE, MOR_MAX, CMD_RANGE, SUP_RANGE, morState, dismounted, inCommand, supplyFor, fallBackPlan, fallBacks, applyFallBack, DIFF, T, K, los, dist, sees, spotted, remember, reach, wayOut, pathTo, odds, attack, aspect, angleTo, canReturn, wouldReturn, onWatch, stepTo, watchers, advance, moveUnit, canAttack, canDig, digIn, canRest, rest,
    goalDist, canSmoke, smokeTargetsOk, fireSmoke, addUnit, alive, unitAt, updateObjectives, score, startSide, endSide, planUnit, command, aiUnits, aiTurnHeadless, enemyOf, covered,
    groundLos, setRandom: (f) => { rnd = f; } };
}

/* ============================================================
   MISSIONS (data). Each lists forces, objectives and roles. setupMission places everything on the map.
   Soviet entries are [type, wave]: wave 0 = already in place, 1 = enters at the start, n = arrives on turn n.
   ============================================================ */
const MISSIONS = [
  { id: 1, type: 'hold', title: 'Hold the Saale crossing', short: 'Hold',
    brief: 'Hold the bridge, the village and the hill road for 12 turns. Colonel Wendt’s old regiment has been seen in the west.',
    star: 'Wendt', starFree: true, extra: [{ type: 'WCAR', at: [5, -1], name: 'Wendt', unit: 'Colonel Wendt, alone in his car', wait: true, to: [[-4, -7], [-4, -8], [-5, -7], [-5, -8], [-6, -7], [-5, -9], [-4, -9]] }],
    hello: [{ from: 'Your job', at: [3, 1], dist: 200, signs: [], title: 'Hold the crossing', text: 'Hold the bridge, the village and the hill road for 12 turns. Two of the three win.', options: [{ label: 'Next' }] },
      { from: 'The danger', at: [-10, 1], dist: 130, signs: [['They come from here', -13, 2, 1]], title: 'Their BMPs swim', text: 'Tanks need the bridge. BMPs swim the river and carry infantry, and only infantry takes ground. Shoot the BMPs first.', options: [{ label: 'Next' }] },
      { from: 'Your first move', at: [5, 0], dist: 120, signs: [], title: 'Let them come', text: 'Your platoons are dug in. They fire by themselves when the enemy drives into view.', options: [{ label: 'Start' }] }],
    roles: { US: 'defend', SU: 'attack' }, usBank: true, owner: 'US',
    objectives: ['bridge', 'village', 'hill'],
    us: [['M577', 'Black 6'], ['M1', 'Red 1'], ['M60', 'Red 2'], ['M60', 'Red 3'], ['M60', 'Red 4'], ['M3', 'White 1'], ['M3', 'White 2'], ['M3', 'White 3'], ['ITV', 'Blue 1'], ['ITV', 'Blue 2'], ['INF', 'Rifles 1'], ['INF', 'Rifles 2'], ['M106', 'Mortar 1'], ['M35', 'Trains 1']],
    su: [['BRDM', 1], ['BRDM', 1], ['T72', 1], ['T72', 1], ['T72', 1], ['T72', 1], ['BMP', 1], ['BMP', 1], ['BMP', 1], ['BMPK', 1], ['S2S1', 1], ['URAL', 1],
      ['T64', 5], ['T64', 5], ['T64', 5], ['BMP', 5], ['BMP', 5], ['ATGM', 5], ['ATGM', 5], ['URAL', 5], ['T72', 5], ['BMP', 5], ['BMP', 5], ['BMP', 7]],
   hardAdd: [['T64', 7], ['T64', 7], ['BMP', 7]] },
  { id: 2, type: 'capture', title: 'Retake the village', short: 'Capture',
    brief: 'Take the village and the bridge and hold them at the end. The nurse Katrin Wendt is hiding in the village with eighteen patients. Soviet reinforcements arrive on turn 6.',
    roles: { US: 'attack', SU: 'defend' }, owner: 'SU', know: ['at', 'tank'], star: 'Katrin', scout: { task: 'ford', from: 3, types: ['M3', 'M2', 'M1'] },
    hello: [{ from: 'Your job', at: [6, -1], dist: 175, signs: [['You', 13, -2]], title: 'Take the crossing back', text: 'Drive them out of the village and off the bridge. Holding one after turn 12 wins. Both is best.', options: [{ label: 'Next' }] },
      { from: 'The danger', at: [2, 0], dist: 105, signs: [['Dug-in tanks', 'tank', 0, 1], ['Missiles', 'at', 0, 1]], title: 'They had all night to dig in', text: 'Tanks and missiles watch the open field in front of you. More tanks come on turn 6.', options: [{ label: 'Next' }] },
      { from: 'Your first move', at: [8, -5], dist: 105, signs: [['Missiles', 'at', 0, 1]], title: 'Fire first, then move', text: 'Missiles guard the west wood. Your mortars can hit them from here. Then reach the wood by turn 5 for a second A-10 strike.', options: [{ label: 'Start' }] }],
    extra: [{ type: 'AMB', name: 'Katrin', unit: 'Katrin Wendt and her patients', wait: true, to: 'bank', row: 10 }],
    objectives: ['bridge', 'village'],
    us: [['M577', 'Black 6'], ['M1', 'Red 1'], ['M1', 'Red 2'], ['M60', 'Red 3'], ['M60', 'Red 4'], ['M3', 'White 1'], ['M3', 'White 2'], ['ITV', 'Blue 1'], ['ITV', 'Blue 2'], ['INF', 'Rifles 1'], ['INF', 'Rifles 2'], ['INF', 'Rifles 3'], ['M106', 'Mortar 1'], ['M35', 'Trains 1']],
    su: [['T72', 0], ['T72', 0], ['T72', 0], ['BMP', 0], ['BMP', 0], ['BMP', 0], ['ATGM', 0], ['ATGM', 0], ['BRDM', 0], ['S2S1', 0], ['URAL', 0],
      ['T64', 6], ['T64', 6], ['T64', 6], ['BMP', 6], ['BMP', 6], ['BMP', 6], ['URAL', 6]],
   hardAdd: [['T64', 4], ['T64', 4], ['BMP', 4]] },
  { id: 3, type: 'destroy', title: 'Ambush on the Hof road', short: 'Destroy',
    brief: 'Destroy a Soviet column coming over the bridge before it leaves the south edge.',
    roles: { US: 'ambush', SU: 'run' }, usBank: false, owner: 'US',
    objectives: [],
    us: [['M577', 'Black 6'], ['M1', 'Red 1'], ['M60', 'Red 2'], ['ITV', 'Blue 1'], ['ITV', 'Blue 2'], ['M3', 'White 1'], ['INF', 'Rifles 1'], ['M106', 'Mortar 1'], ['M35', 'Trains 1']],
    su: [['BRDM', 1], ['T72', 1], ['T72', 1], ['BMP', 1], ['BMP', 1], ['BMPK', 1], ['T72', 1], ['BMP', 1],
      ['T64', 3], ['T64', 3], ['BMP', 3], ['BMP', 3], ['ATGM', 3], ['URAL', 3], ['BMP', 4], ['URAL', 4]],
   hardAdd: [['T64', 5], ['T64', 5], ['BMP', 5]] },
];
/* force = what the player bought: a list of type ids, 'A10' for each air strike. Left out = the suggested force. HQ always comes along. */
const priceOf = (R, id) => (R.STRIKES[id] || R.TYPES[id]).cost;
const budgetOf = (R, M) => M.budget || Math.ceil(M.us.reduce((s, [t]) => s + (t === 'A10' || t === 'F16' ? 14 : priceOf(R, t)), 0) / 5) * 5;      // planes got cheaper on 25 Dec (a strike knocks out about 1.6 vehicles, an M60 platoon 5 in a battle); the points stayed the same
const HQS = ['M577', 'SFHQ', 'BMPK', 'UKHQ'], coreOf = (M) => (M.core || M.us).map((x) => x[0]).filter((t) => !HQS.includes(t)), hqOf = (M) => ({ AF: 'SFHQ', SU: 'BMPK', UK: 'UKHQ' }[M.nation] || 'M577');
const freeOf = (R, M) => budgetOf(R, M) - coreOf(M).reduce((s, t) => s + priceOf(R, t), 0);
/* How strong the Soviets are: M.foe = [easy, normal, hard], measured by the computer playing both sides (STRENGTH, below ROSTERS). Every wave a briefing warns of still comes (the owner, 25 Dec: the briefings must stay true),
   only thinner or thicker: k = share of each kind in each wave, at least one of each. Command posts are never doubled. */
function scaleForce(R, su, k) {
  if (k === 1) return su; const left = new Map(), out = []; for (const x of su) { const key = x[0] + ',' + x[1]; left.set(key, (left.get(key) || 0) + 1); }
  let carry = 0; for (const [key, n] of left) { const [t, w] = key.split(','); if (R.TYPES[t].hq || R.TYPES[t].fuel) { for (let i = 0; i < n; i++) out.push([t, +w]); continue; } const want = n * k + carry, m = Math.max(1, Math.round(want)); carry = Math.max(-1, Math.min(1, want - m)); for (let i = 0; i < m; i++) out.push([t, +w]); }
  return out;
}
const foeOf = (M, diff) => (M.foe || [0.85, 1, 1])[{ easy: 0, normal: 1, hard: 2 }[diff]] || 1;
function setupMission(R, M, HX, diff = 'normal', rand = Math.random, force = null) {
  const usList = (force ? [hqOf(M), ...force] : M.us.map((x) => x[0]));
  R.G.strikes = { US: usList.filter((t) => R.STRIKES[t]), SU: (diff === 'easy' ? [] : M.suStrikes || []).slice() }; R.G.struck = {};
  const US = usList.filter((t) => R.TYPES[t]).map((t) => [t, R.TYPES[t].short]);
  const { G, T } = R;
  if (M.nation === 'SU') R.redTexts(); G.mission = M; G.diff = diff; G.role = Object.assign({}, M.roles);
  const hexes = R_TERR_VALUES(R);
  const top = Math.min(...hexes.map((t) => t.r)), bottom = Math.max(...hexes.map((t) => t.r));      // maps come in different sizes
  const span = hexes.filter((t) => t.kind === 'bridge').sort((a, b) => b.r - a.r), bridge = span[0];
  const village = hexes.filter((t) => t.kind === 'village' && t.r > 0);
  const mid = bridge || { r: 0, c: 0 }, track = M.track || [], trackAt = (t) => track.length ? Math.min(...track.slice(1).map((b, i) => { const a = track[i], n = 8; let d = 99; for (let k = 0; k <= n; k++) d = Math.min(d, Math.hypot(a[0] + (b[0] - a[0]) * k / n - t.r, a[1] + (b[1] - a[1]) * k / n - t.c)); return d; })) : 0;      // some maps have no bridge; track = the way a column takes, as [row, col] points
  const hill = hexes.filter((t) => t.r >= 6 && t.r <= 11 && Math.abs(t.c - mid.c) <= 6 && t.kind !== 'river').sort((a, b) => b.y - a.y)[0];
  const ring = (t) => [t, ...HX.neighbors(t.r, t.c).map((n) => T(n.r, n.c)).filter((x) => x && x.kind !== 'river')];
  const OBJ = {
    bridge: { name: 'Bridge', hexes: M.map ? span : [bridge], pts: 150 },
    village: { name: 'Village', hexes: village, pts: 100 },
    hill: { name: 'Hill road', hexes: ring(hill), pts: 75 },
  };
  // an objective is a name from OBJ, or { name, hexes: [[r,c],...], pts } (missions 4-6); unknown or river hexes are dropped
  const objOf = (k) => k.town ? { name: k.name || k.town, pts: k.pts, hexes: hexes.filter((t) => t.town === k.town && t.kind === 'village').slice(0, k.max || 9) } : typeof k === 'string' ? OBJ[k] : { name: k.name, pts: k.pts, hexes: k.hexes.map(([r, c]) => T(r, c)).filter((t) => t && t.kind !== 'river') };
  G.objectives = M.objectives.map(objOf).filter((o) => o.hexes.length).map((o) => ({ name: o.name, hexes: o.hexes.map((t) => ({ r: t.r, c: t.c })), pts: o.pts, owner: M.owner }));
  R.EV.setup(objOf); if (M.turns) G.maxTurn = M.turns;
  const used = new Set(M.id >= 30 ? (M.extra || []).filter((x) => x.at && !x.wait).map((x) => x.at.join()) : []);      // the platoons of the story have their places; nobody else starts there
  const pick = (filter, score) => {
    const c = hexes.filter((t) => t.kind !== 'river' && !used.has(t.r + ',' + t.c) && filter(t));
    c.sort((a, b) => score(b) - score(a)); const t = c[0]; used.add(t.r + ',' + t.c); return t;
  };
  const near = (t, r0, c0) => -Math.hypot(t.r - r0, t.c - c0);
  const j = () => rand() * 0.3;
  const B = M.focus ? { r: M.focus[0], c: M.focus[1] } : mid, ownBank = (t) => (M.map ? t.bank === 'US' && t.r >= (M.north ?? -99) && t.c >= (M.west ?? -99) && t.c <= (M.east ?? 99) && t.r <= (M.south ?? bottom - 5) : t.r >= 2 && t.r <= 16);
  let su = M.su.slice();
  if (diff === 'hard') su = su.concat(M.hardAdd || []);
  su = scaleForce(R, su, foeOf(M, diff));
  const edge = hexes.filter((t) => t.r <= top + 2 && t.kind !== 'river').sort((a, b) => Math.abs(a.c - (M.entry ?? 2)) - Math.abs(b.c - (M.entry ?? 2)));
  let ei = 0;
  const edgeNext = () => edge[ei++ % edge.length];

  let nSwim = 0;
  const seaStart = (type, wave) => {           // landing missions: helicopters come in over the water, the first swimmers are already close to the beach
    const L = G.landing, air = R.TYPES[type].air, b = L.beaches.find((x) => x.name === (nSwim % 3 === 2 ? L.side : L.main)), r0 = air ? top : b.at[0] - 2; if (!air) nSwim++;
    const t = hexes.filter((t) => t.kind === 'river' && !R.unitAt(t.r, t.c) && !used.has(t.r + ',' + t.c)).sort((p, q) => R.dist(p, { r: r0, c: b.at[1] }) - R.dist(q, { r: r0, c: b.at[1] }))[0]; used.add(t.r + ',' + t.c);
    R.addUnit(type, 'SU', t.r, t.c, wave > 1 ? { offboard: true, arrive: wave } : {});
  };
  G.zone = M.type === 'breakout' ? (t) => t.r >= M.start[0] - 1 && t.r <= M.start[0] + 6 && Math.abs(t.c - M.start[1]) <= 6 : M.type === 'hold' ? ownBank : M.type === 'capture' ? (t) => t.r >= (M.start ?? 13) && (!M.map || t.bank === 'US') : (t) => t.r >= -6 && t.r <= 14;
  if (M.type === 'hold') {
    const D = M.base || 0, homes = G.objectives, hold = (t) => { const o = homes.map((o) => [Math.min(...o.hexes.map((h) => R.dist(h, t))), o]).sort((a, b) => a[0] - b[0])[0][1]; return 4 * o.hexes.filter((h) => used.has(h.r + ',' + h.c)).length; };      // infantry is shared out over the objectives
    for (const [type, call] of US) {
      const cls = R.TYPES[type].cls, own = ownBank;
      const t = cls === 'tank' ? pick(own, (t) => t.y * (M.high ?? 0.8) + near(t, 6 + D, B.c) * 0.9 + (t.kind === 'woods' ? 1.5 : 0) + j())
        : cls === 'scout' ? pick(own, (t) => near(t, 3 + D, B.c) + (R.covered(t) ? 1 : 0) + j())
        : cls === 'at' ? pick(own, (t) => t.y * (M.high ?? 0.9) + near(t, 8 + D, B.c) * 0.7 + (t.kind === 'woods' ? 2 : 0) + j())
        : cls === 'inf' ? pick(own, (t) => (D ? (homes.some((o) => o.hexes.some((h) => h.r === t.r && h.c === t.c)) ? 10 : 0) - hold(t) : t.kind === 'village' ? 10 : 0) + near(t, 2 + D, B.c) * (D ? 0.3 : 1))
        : cls === 'arty' || cls === 'heli' ? pick(own, (t) => near(t, 14 + D, B.c) + (t.kind === 'woods' ? 1 : 0))
        : cls === 'aa' ? pick(own, (t) => near(t, 7 + D, B.c) + t.y * 0.3)
        : pick(own, (t) => near(t, 10 + D, B.c) + (t.kind === 'woods' ? 2 : 0));
      R.addUnit(type, 'US', t.r, t.c, { call, dug: !R.TYPES[type].air && !R.TYPES[type].truck });      // defenders have had time to dig in
    }
    if (M.landing) R.LAND.setup(M, diff);
    for (const [type, wave] of su) {
      if (M.landing && M.landing.ashore && wave <= 1 && !R.TYPES[type].air) { const A = M.landing.ashore, t = pick((t) => t.c <= A[1] + 3, (t) => near(t, A[0], A[1]) + (R.covered(t) ? 0.8 : 0) + j() * 3); R.addUnit(type, 'SU', t.r, t.c); continue; }
      if (M.landing) { seaStart(type, wave); continue; }
      const t = edgeNext(); used.add(t.r + ',' + t.c);
      R.addUnit(type, 'SU', t.r, t.c, wave > 1 ? { offboard: true, arrive: wave, call: R.TYPES[type].short } : { call: R.TYPES[type].short });
    }
  } else if (M.type === 'capture') {
    for (const [type, call] of US) {
      const cls = R.TYPES[type].cls, own = G.zone;
      const t = pick(own, (t) => near(t, bottom - (cls === 'arty' || cls === 'heli' ? 1 : cls === 'hq' || cls === 'aa' ? 3 : 6), B.c - 2) + (R.covered(t) ? 0.5 : 0) + j() * 6);
      R.addUnit(type, 'US', t.r, t.c, { call });
    }
    let gi = 0; if (M.landing) R.LAND.setup(M, diff);
    // the detachment: infantry in the village and on the bridge, tanks and missiles watching the southern approach
    for (const [type, wave] of su) {
      if (wave > 1 && M.landing) { seaStart(type, wave); continue; }
      if (wave > 1) { const e = edgeNext(); R.addUnit(type, 'SU', e.r, e.c, { offboard: true, arrive: wave, call: R.TYPES[type].short }); continue; }
      const cls = R.TYPES[type].cls, own = M.map ? (t) => t.r >= B.r - 5 && t.r <= B.r + 3 && Math.abs(t.c - B.c) <= 7 && !t.fence : (t) => t.r >= 0 && t.r <= 7 && Math.abs(t.c - B.c) <= 7;
      const go = M.map && cls === 'inf' && G.objectives[gi++ % G.objectives.length];      // on the new maps every objective gets its own infantry
      const t = go ? pick((t) => !t.fence, (t) => -Math.min(...go.hexes.map((h) => R.dist(h, t))) + (R.covered(t) ? 0.5 : 0) + j()) : cls === 'inf' ? pick(own, (t) => (t.kind === 'village' ? 10 : 0) + (t.kind === 'bridge' ? 8 : 0) + near(t, 2, B.c))
        : cls === 'tank' ? pick(own, (t) => near(t, 3, B.c) * 0.6 + t.y * 0.4 + (R.covered(t) ? 2 : 0) + j())
        : cls === 'at' ? pick(own, (t) => near(t, 4, B.c) * 0.5 + (t.kind === 'woods' ? 3 : 0) + j())
        : pick(own, (t) => near(t, 6, B.c) + (R.covered(t) ? 1 : 0) + j());
      R.addUnit(type, 'SU', t.r, t.c, { call: R.TYPES[type].short, dug: cls !== 'scout' && cls !== 'heli' });
    }
  } else if (M.type === 'breakout') {      // cut off in the north: get to the south edge, the enemy is right behind you
    G.exitSide = 'US'; G.exitList = hexes.filter((t) => t.r >= (M.exitRow || bottom - 1) && t.kind !== 'river' && t.bank === 'US').map((t) => ({ r: t.r, c: t.c })); G.exit = new Set(G.exitList.map((t) => t.r + ',' + t.c));
    for (const [type, call] of US) {
      const cls = R.TYPES[type].cls, back = cls === 'tank' || cls === 'at' ? 0 : cls === 'scout' || cls === 'inf' ? 2 : 4;
      const t = pick(G.zone, (t) => near(t, M.start[0] + back, M.start[1]) + (R.covered(t) ? 0.7 : 0) + j() * 3); R.addUnit(type, 'US', t.r, t.c, { call });
    }
    for (const [type, wave] of su) { const t = edgeNext(); used.add(t.r + ',' + t.c); R.addUnit(type, 'SU', t.r, t.c, wave > 1 ? { offboard: true, arrive: wave, call: R.TYPES[type].short } : { call: R.TYPES[type].short }); }
  } else if (M.type === 'destroy') {
    const exitList = M.exit ? hexes.filter((t) => t.kind !== 'river' && R.dist(t, { r: M.exit[0], c: M.exit[1] }) <= 2) : hexes.filter((t) => t.r >= bottom - 1);      // exit = [row, col] where the road leaves the map, else the whole south edge
    G.exitList = exitList.map((t) => ({ r: t.r, c: t.c }));
    G.exit = new Set(exitList.map((t) => t.r + ',' + t.c));
    const road = track.length ? hexes.filter((t) => !R.covered(t) && t.kind !== 'river' && trackAt(t) <= 1) : hexes.filter((t) => t.kind === 'road' || t.kind === 'bridge');
    const midRoad = road.filter((x) => x.r >= -6 && x.r <= 12);
    G.ambushZone = midRoad.map((t) => ({ r: t.r, c: t.c }));
    const watch = new Map(), sight = (t, n) => { const k = t.r + ',' + t.c; if (!watch.has(k)) watch.set(k, midRoad.filter((x) => R.dist(x, t) <= 20 && R.groundLos(t, x)).map((x) => R.dist(x, t))); return watch.get(k).filter((d) => d <= n).length; };      // how much of the road can be seen from there
    if (M.steep) for (const t of hexes) { let b = null, bd = 99; for (const x of midRoad) { const d = R.dist(x, t); if (d < bd) { bd = d; b = x; } } t.high = b ? Math.max(-4, Math.min(8, (t.y - b.y) * 0.35)) : 0; }      // how far above the road, for the first positions
    if (M.steep) for (const [type, call] of US) {
      const y = R.TYPES[type], n = y.truck || y.cls === 'arty' || y.hq ? 0 : y.cls === 'aa' && y.at < 1 ? 0 : y.range, want = y.truck || y.hq || y.cls === 'arty' ? 9 : y.range * 0.55;
      const t = pick((t) => t.r >= -6 && t.r <= 14 && !t.road && !R.covered(t) && !(M.keep || []).some(([r, c]) => R.dist(t, { r, c }) <= 1) && Math.abs(t.c) <= 13, (t) => { const d = Math.min(...midRoad.map((x) => R.dist(x, t))), mate = [...used].filter((k) => { const [r, c] = k.split(',').map(Number); return R.dist({ r, c }, t) <= 2; }).length;
        return -Math.abs(d - want) * (n ? 0.8 : 1.5) + (n ? Math.min(6, sight(t, n)) * 1.6 : 0) + (t.rock ? 2 : 0) + t.high * 0.8 - mate * 1.6 + j() * 5; });
      R.addUnit(type, 'US', t.r, t.c, { call, dug: true });
    } else for (const [type, call] of US) {
      const cls = R.TYPES[type].cls;
      const want = cls === 'at' ? 7 : cls === 'tank' ? 4 : cls === 'scout' ? 3 : cls === 'arty' || cls === 'heli' ? 11 : 8;
      const t = pick((t) => t.r >= -6 && t.r <= 14, (t) => {
        const dRoad = Math.min(...midRoad.map((x) => R.dist(x, t)));
        return -Math.abs(dRoad - want) * 2 + (t.kind === 'woods' ? 3 : 0) + t.y * (M.high ?? 0.3) + j() * 4;
      });
      R.addUnit(type, 'US', t.r, t.c, { call, dug: !R.TYPES[type].air });
    }
    const along = (t) => { let b = 0, bd = 99; track.slice(1).forEach((q, i) => { const p = track[i]; for (let k = 0; k <= 10; k++) { const d = Math.hypot(p[0] + (q[0] - p[0]) * k / 10 - t.r, p[1] + (q[1] - p[1]) * k / 10 - t.c); if (d < bd) { bd = d; b = i + k / 10; } } }); return b; };
    const roadN = M.steep ? hexes.filter((t) => t.road && trackAt(t) <= 1.2 && along(t) <= M.head).sort((a, b) => along(b) - along(a)) : road.filter((t) => t.r <= -12).sort((a, b) => a.r - b.r), gate = roadN[M.steep ? roadN.length - 1 : 0];
    let i = 0;
    for (const [type, wave] of su) {
      if (wave > 1) { R.addUnit(type, 'SU', gate.r, gate.c, { offboard: true, arrive: wave, call: R.TYPES[type].short }); continue; }
      const t = i < roadN.length ? roadN[i] : pick((t) => t.r <= -13, (t) => -Math.abs(t.c - 2) + j()); i++;
      used.add(t.r + ',' + t.c);
      R.addUnit(type, 'SU', t.r, t.c, { call: R.TYPES[type].short });
    }
  }
  if (M.tut) {
    for (const [type, r, c] of M.tut.us) R.addUnit(type, 'US', r, c); for (const x of M.tut.su) R.addUnit(x.type, 'SU', x.at[0], x.at[1]);
    R.TUT.setup();
  }
  if (!M.tut) { postHQ(R, used); if (M.type === 'hold' || M.type === 'destroy') closeUp(R, used); firstLook(R, M, diff); if (M.type === 'capture') layObstacles(R, M, HX, rand); }
  if (!M.tut) parkTrucks(R, used);
  for (const x of (M.extra || []).filter((q) => !q.wait)) R.addUnit(x.type, x.side || 'US', x.at[0], x.at[1], { late: true, extra: true, ...(x.shown ? { shown: x.shown } : {}), ...(x.pin ? { pin: x.pin } : {}), ...(x.dug ? { dug: true } : {}) });      // platoons that belong to the story, on top of your force
  OOB.nameAll(G.units, M.nation); (M.extra || []).filter((q) => !q.wait).forEach((x, i) => { Object.assign(G.units.filter((u) => u.extra)[i], { name: x.name, call: x.name, unit: x.unit }); });                     // real 1985 units: tools/order_of_battle.js
  R.startSide('US');
}
/* the supply trucks are parked last, each at the hex that serves the most platoons no other truck reaches yet, a little to the rear and out of
   sight if it can. They used to stand in one heap behind the hill: 135 of 174 platoons began the battle out of supply (quality pass, 24 Dec). */
/* the command post stands where it reaches the most platoons, a little behind them */
function postHQ(R, used) {
  const G = R.G, hq = G.units.find((u) => u.side === 'US' && u.ty.hq); if (!hq) return; const mine = G.units.filter((u) => u.side === 'US' && u !== hq && !u.ty.air && !u.ty.truck && !u.offboard); let b = null, bs = -1e9;
  const front = Math.min(...mine.map((u) => u.r));
  for (const t of R_TERR_VALUES(R)) { if (['river', 'bridge', 'ford'].includes(t.kind) || t.fence || !G.zone(t) || (used.has(t.r + ',' + t.c) && !(t.r === hq.r && t.c === hq.c))) continue;
    let s = R.covered(t) ? 1 : 0; for (const u of mine) if (R.dist(u, t) <= R.CMD_RANGE) s += u.ty.cls === 'scout' ? 1.5 : 2; s -= Math.max(0, front + 3 - t.r) * 1.2; if (G.mission.steep) s += t.high * 0.6 + (t.road || R.covered(t) ? -9 : 0); if (s > bs) { bs = s; b = t; } }
  if (b) { used.delete(hq.r + ',' + hq.c); hq.r = b.r; hq.c = b.c; used.add(b.r + ',' + b.c); }
}
/* FAIR STARTS (1 Jan 2027): in Hold and Destroy battles up to half the platoons began out of reach of the command post and most of them without a truck.
   Whoever is out of reach now starts a few hexes closer: same cover or better, and in an ambush it still sees the road. Nobody leaves a place you must hold. */
function closeUp(R, used) {
  const G = R.G, key = (t) => t.r + ',' + t.c, zone = R_TERR_VALUES(R).filter((t) => !['river', 'bridge', 'ford'].includes(t.kind) && !t.fence && (G.zone ? G.zone(t) : t.r >= -6 && t.r <= 14)), held = new Set(G.objectives.flatMap((o) => o.hexes.map(key)));
  const men = G.units.filter((u) => u.side === 'US' && !u.offboard && !u.ty.hq && !u.ty.truck && !u.ty.air && !u.ty.civ && !u.ty.ship), road = G.mission.type === 'destroy' ? G.ambushZone : [];
  const view = (u, t) => { const n = u.ty.range; return u.ty.indirect || !road.length ? 0 : road.filter((x) => R.dist(x, t) <= n && R.groundLos(t, x)).length; };
  const pull = (posts, reach, far) => { for (const u of men) { if (posts.some((p) => R.dist(p, u) <= reach) || held.has(key(u))) continue; const o = R.T(u.r, u.c), v0 = Math.min(6, view(u, o)) * 0.7; let b = null, bs = -1e9;
    for (const t of zone) { const d = R.dist(t, u); if (d > far || used.has(key(t)) || R.covered(o) && !R.covered(t) || G.mission.steep && t.road || !posts.some((p) => R.dist(p, t) <= reach)) continue;
      const s = -d - Math.abs(t.y - o.y) * 0.4 - Math.abs(t.r - u.r) * 0.3; if (s > bs && (!v0 || view(u, t) >= v0)) { bs = s; b = t; } }
    if (b) { used.delete(key(u)); u.r = b.r; u.c = b.c; used.add(key(b)); } } };
  const hq = G.units.filter((u) => u.side === 'US' && u.ty.hq); if (hq.length) { pull(hq, R.CMD_RANGE, 12); postHQ(R, used); }
  parkTrucks(R, used); const trucks = G.units.filter((u) => u.side === 'US' && u.ty.truck && !u.offboard); if (trucks.length) pull(hq.length ? trucks.filter((t) => R.dist(t, hq[0]) <= R.CMD_RANGE + 1) : trucks, R.SUP_RANGE, 5);
}
/* SOMETHING TO SEE ON TURN 1 (the owner, 24 Dec). Hold and Destroy: their scouts are already in sight, the rest is not. Capture: you know where one or two of them are.
   quiet: true on a mission = nothing, on purpose; its briefing says so. */
function firstLook(R, M, diff) {
  const G = R.G; if (M.quiet || M.landing && !M.landing.ashore && M.type !== 'capture') return; const us = R.alive('US').filter((u) => !u.ty.air), su = R.alive('SU');
  const near = (h) => Math.min(...us.map((u) => R.dist(u, h)));
  if (M.type === 'capture') { const l = su.filter((u) => !u.ty.truck && !u.ty.hq && !u.ty.air && u.ty.cls !== 'arty').sort((a, b) => near(a) - near(b)); if (M.know) { for (const k of M.know) { const u = l.find((x) => x.ty.cls === k); if (u) u.shown = 2; } return; } const a = l[0], b = l.find((u) => a && R.dist(u, a) >= 3 && u.ty.cls === 'tank') || l[1]; for (const u of [a, b]) if (u) u.shown = 2; return; }
  if (M.type === 'breakout' || R.spotted('US').size) return;
  const scouts = su.filter((u) => u.ty.cls === 'scout').slice(0, 2), at = scouts.map((u) => ({ r: u.r, c: u.c }));
  scouts.forEach((u, i) => {
    let b = null; for (const t of R_TERR_VALUES(R)) { if (t.kind === 'river' || t.kind === 'village' || t.kind === 'marsh' || t.fence || R.unitAt(t.r, t.c)) continue; const d = near(t); if (d < 6 || t.r > Math.min(...us.map((x) => x.r)) + 6) continue;
      const o = at[i], apart = scouts.some((x) => x !== u && R.dist(x, t) < 4); const s = -R.dist(o, t) * 0.5 - Math.abs(d - 9) - (apart ? 6 : 0) + (t.kind === 'road' ? 1 : 0); if (b && s <= b.s) continue;
      u.r = t.r; u.c = t.c; const n = us.filter((x) => R.sees(x, u)).length; u.r = o.r; u.c = o.c; if (n) b = { s, r: t.r, c: t.c }; }
    if (b) { u.r = b.r; u.c = b.c; }
  });
}
/* Capture: the defenders had a night for mines and roadblocks on the ways in. mines, blocks on the mission = how many of each. A few are known from the start, so you can plan. */
function layObstacles(R, M, HX, rand) {
  const G = R.G, us = R.alive('US').filter((u) => !u.ty.air && !u.ty.truck), nM = M.mines ?? 5, nB = M.blocks ?? 2; let mines = nM, blocks = nB; if (!us.length) return;
  const mid = { r: Math.round(us.reduce((s, u) => s + u.r, 0) / us.length), c: Math.round(us.reduce((s, u) => s + u.c, 0) / us.length) }, spots = new Map();
  for (const t of R_TERR_VALUES(R)) {
    if (['river', 'ford', 'village', 'bridge', 'marsh'].includes(t.kind) || t.fence || R.unitAt(t.r, t.c) || (G.zone && G.zone(t)) || us.some((u) => R.dist(u, t) <= 3)) continue;
    for (const o of G.objectives) { const g = o.hexes[0], d = R.dist(g, t), way = R.dist(g, mid); if (d < 2 || d > 5) continue; const off = d + R.dist(t, mid) - way; if (off > 3) continue;       // on the way from you to the place
      const road = t.kind === 'road' || !!t.auto, s = -off * 0.8 - Math.abs(d - 3) * 0.5 + (road ? 2 : 0) + rand() * 2.5, k = t.r + ',' + t.c; if (!spots.has(k) || spots.get(k).s < s) spots.set(k, { s, t, road }); }
  }
  const laid = []; for (const x of [...spots.values()].sort((a, b) => b.s - a.s)) {
    if (laid.some((h) => R.dist(h, x.t) < 2)) continue; const block = x.road && blocks > 0; if (!block && mines <= 0) continue;
    const m = R.layMine('SU', x.t.r, x.t.c, block, laid.length % 3 === 0); if (!m) continue; laid.push(x.t); if (block) blocks--; else mines--; if (!mines && !blocks) break;
  }
}
function parkTrucks(R, used) {
  const G = R.G, mine = G.units.filter((u) => u.side === 'US' && !u.offboard), trucks = mine.filter((u) => u.ty.truck), need = new Set(mine.filter((u) => u.ty.ammo)), eats = [...need];
  if (!trucks.length || !eats.length) return; for (const t of trucks) used.delete(t.r + ',' + t.c); const zone = R_TERR_VALUES(R).filter((t) => t.kind !== 'river' && t.kind !== 'bridge' && !t.fence && (!G.zone || G.zone(t)));
  for (const u of trucks) {
    let b = null, bs = -1e9;
    for (const t of zone) { if (used.has(t.r + ',' + t.c)) continue; let n = 0, all = 0; for (const e of eats) if (R.dist(e, t) <= R.SUP_RANGE) { all++; if (need.has(e)) n++; }
      const s = n * 4 + all * 0.5 + (R.covered(t) ? 0.6 : 0) + t.r * 0.04; if (s > bs) { bs = s; b = t; } }
    if (!b) return; u.r = b.r; u.c = b.c; used.add(b.r + ',' + b.c); for (const e of eats) if (R.dist(e, b) <= R.SUP_RANGE) need.delete(e);
  }
}
function R_TERR_VALUES(R) { const out = []; for (let r = -25; r <= 25; r++) for (let c = -20; c <= 20; c++) { const t = R.T(r, c); if (t) out.push(t); } return out; }
if (typeof NEON_MISSIONS !== 'undefined') MISSIONS.push(...NEON_MISSIONS);   // missions 4-6, designed by Neon (neon/missions.js)
/* missions on their own maps: map = file in data/maps, focus = [row, col] the defense gathers around, entry = column where the Soviets come on */
MISSIONS.push({ id: 7, map: 'rudolphstein', type: 'hold', title: 'The autobahn bridge', short: 'Hold', where: 'Rudolphstein',
  brief: 'Hold the autobahn bridge and the villages of Rudolphstein and Moos for 12 turns. Three buses with 120 people are still north of the river. The river has two fords.',
  history: 'The bridge was built in 1936, blown up in 1945 and reopened in December 1966. In 1985 it carried the main road between Bavaria and Berlin.',
  roles: { US: 'defend', SU: 'attack' }, usBank: true, owner: 'US', focus: [3, 0], entry: 8,
  hello: [{ from: 'Your job', at: [3, -1], dist: 150, signs: [['Autobahn bridge', -3, 2], ['Rudolphstein', 5, -6], ['Moos', 11, -2]], title: 'Hold the bridge', text: 'Hold it for 12 turns, and both villages behind it. Two of the three win.', options: [{ label: 'Next' }] },
    { from: 'The danger', at: [-8, 5], dist: 165, signs: [['Soviet tanks', -14, 7, 1]], title: 'Tanks on the autobahn', text: 'They come from the north. This bridge is their only fast way over the river.', options: [{ label: 'Next' }] },
    { from: 'Your first move', at: 'The buses', title: 'Bring the last buses home', text: 'Marta Vogel is driving 120 refugees south. Move her three buses along the green hexes and over the bridge.', options: [{ label: 'Start' }] }],
  extra: [{ type: 'BUS', at: [-9, 5], name: 'The buses', unit: 'Marta Vogel and 120 refugees', to: 'bank', row: 2 }],
  objectives: ['bridge', { town: 'Rudolphstein', pts: 100 }, { town: 'Moos', pts: 75 }], us: [], su: [] });
/* COMMANDING THE SOVIETS (31 Dec): the same morning, the same bridge, from the other bank. nation: 'SU' = Soviet units in the shop, Soviet names, red signs for you and blue ones for them.
   The map is the one of mission 7 turned by 180 degrees (tools/mapmaker/turn_map.py), so your side is the bottom of the screen here too. Lieutenant Akhmetov and his men are invented. */
MISSIONS.push({ id: 30, map: 'rudolphstein_n', type: 'capture', turns: 12, nation: 'SU', title: 'The other bank', short: 'Capture', where: 'Rudolphstein',
  brief: 'You command the Soviet spearhead. Take the autobahn bridge, Rudolphstein and Moos within 12 turns. American engineers are getting ready to blow up the bridge.',
  history: 'The bridge was built in 1936, blown up in 1945 and reopened in December 1966. In 1985 it carried the main road between Bavaria and Berlin.',
  roles: { US: 'attack', SU: 'defend' }, owner: 'SU', focus: [-2, -1], entry: 2, start: 11, mines: 3, blocks: 1, calm: 1,
  hello: [{ from: 'Your job', at: [-3, 1], dist: 230, signs: [['Autobahn bridge', 2, -2], ['Rudolphstein', -5, 5], ['Moos', -12, 2]], title: 'Take the bridge', text: 'You command the Soviets today. Red is yours, blue is American. Take the bridge and the two villages. Two of the three win.', options: [{ label: 'Next' }] },
    { from: 'The danger', at: [-2, 0], dist: 120, signs: [['American tanks', 'tank', 0, 1], ['Autobahn bridge', 2, -2]], title: 'They will blow it up', text: 'American engineers are under the bridge. Put infantry on it before they are done.', options: [{ label: 'Next' }] },
    { from: 'Your first move', at: 'Akhmetov', title: 'Send Akhmetov ahead', text: 'Lieutenant Akhmetov leads with three T-80s. The Americans hold their fire this turn: refugee buses are on the bridge. Drive him into the woods beside the autobahn.', options: [{ label: 'Start' }] }],
  extra: [{ type: 'T80', at: [10, -7], name: 'Akhmetov', unit: 'Lieutenant Akhmetov’s tanks', to: [[6, -6]] },
    { type: 'BUS', side: 'SU', at: [3, -3], pin: 99, shown: 9, name: 'Refugee buses', unit: '120 people on the way to Hof' }],
  objectives: ['bridge', { town: 'Rudolphstein', pts: 100 }, { town: 'Moos', pts: 75 }], us: [], su: [] });
/* THREE MORE BATTLES FROM THE SOVIET SIDE (1 Jan 2027): the same days and places as missions 18, 13 and 16, on those maps turned by 180 degrees. The places are real. The battles,
   Captain Orlova (army doctor), Senior Lieutenant Beketov (scouts) and Captain Brandt (East German tanks) are invented. */
MISSIONS.push(
  { id: 32, map: 'hof_n', type: 'capture', turns: 12, nation: 'SU', title: 'The last train', short: 'Capture', where: 'Hof',
    brief: 'You command the Soviets. Take the town hall, St. Mary’s Church and the main station within 12 turns. St. Michael’s bridge is blown up on turn 4. Four hundred people wait at the station for a train.',
    history: 'Hof lies on the Saale, close to the old border. Its main station opened in 1880.',
    roles: { US: 'attack', SU: 'defend' }, owner: 'SU', focus: [0, 1], entry: -3, start: 10, mines: 2, blocks: 2, calm: 1, blown: [[10, 2], [9, 1], [8, 4], [4, 0]], people: { all: 400, beds: 60, name: 'Main station', guest: true },
    hello: [{ from: 'Your job', at: [-1, 0], dist: 210, signs: [['Town hall', 6, 2], ['St. Mary’s Church', 0, 3], ['Main station', -8, -1]], title: 'Take the city', text: 'You command the Soviets. Red is yours, blue is American. Take the town hall, the church and the station. Two of the three win.', options: [{ label: 'Next' }] },
      { from: 'The danger', at: [8, 0], dist: 110, signs: [['St. Michael’s bridge', 7, -1]], title: 'One bridge is left', text: 'They blow up St. Michael’s bridge on turn 4. Tanks must be over by then. Your BMPs can swim.', options: [{ label: 'Next' }] },
      { from: 'Your first move', at: 'Akhmetov', title: 'Send Akhmetov ahead', text: 'Lieutenant Akhmetov has three T-80s. The Americans hold their fire this turn. Drive him toward the bridge.', options: [{ label: 'Start' }] }],
    extra: [{ type: 'T80', at: [11, -4], name: 'Akhmetov', unit: 'Lieutenant Akhmetov’s tanks', to: [[8, -2]] }],
    objectives: [{ name: 'Town hall', hexes: [[6, 2], [6, 1], [5, 1]], pts: 100 }, { name: 'St. Mary’s Church', hexes: [[0, 3], [0, 4], [1, 3]], pts: 100 }, { name: 'Main station', hexes: [[-8, -1], [-8, -2], [-7, -1]], pts: 125 }], us: [], su: [] },
  { id: 33, map: 'kornberg_n', size: 'Small', type: 'capture', turns: 10, nation: 'SU', title: 'The tower that listens', short: 'Capture', where: 'Großer Kornberg',
    brief: 'You command the Soviets. Climb the Kornberg in the fog. Take the listening tower and the ski lift within 10 turns. Reach the tower by turn 6 to get the tapes too.',
    history: 'From 1976 to 1994 the West German army listened to Eastern radio traffic from a tower on this 827 m hill.',
    roles: { US: 'attack', SU: 'defend' }, owner: 'SU', focus: [2, 2], entry: -5, start: 11, mines: 1, blocks: 1, calm: 1,
    hello: [{ from: 'Your job', at: [3, 1], dist: 120, signs: [['Listening tower', 3, 3], ['Ski lift', 3, -2]], title: 'Silence the tower', text: 'You command the Soviets. Red is yours, blue is American. Take the tower, then the ski lift. One of the two wins.', options: [{ label: 'Next' }] },
      { from: 'The danger', at: [5, 2], dist: 90, signs: [], title: 'You can’t see them', text: 'They sit in the woods and the fog. You see them only when you are close.', options: [{ label: 'Next' }] },
      { from: 'Your first move', at: 'Beketov', title: 'Send the scouts', text: 'Senior Lieutenant Beketov sees farther than anyone else you have. Send him up first.', options: [{ label: 'Start' }] }],
    extra: [{ type: 'BRDM', at: [11, 2], name: 'Beketov', unit: 'Senior Lieutenant Beketov’s scouts', to: [[8, 2]] }],
    objectives: [{ name: 'Listening tower', hexes: [[3, 3], [3, 4], [2, 4]], pts: 150 }, { name: 'Ski lift', hexes: [[3, -2], [3, -1], [4, -1]], pts: 75 }], us: [], su: [] },
  { id: 34, map: 'muenchberg_n', type: 'hold', turns: 12, nation: 'SU', title: 'As far as we go', short: 'Hold', where: 'Münchberg',
    brief: 'You command the Soviets. The fuel is gone and the Americans attack. Hold Münchberg, Schlegel and the autobahn exit for 12 turns. An East German tank company fights beside you, for now.',
    history: 'Münchberg lies on the autobahn from Berlin to Nuremberg, 15 km south-west of Hof.',
    roles: { US: 'defend', SU: 'attack' }, usBank: false, owner: 'US', focus: [0, 0], entry: 2, north: -7, base: -4,
    hello: [{ from: 'Your job', at: [1, 1], dist: 240, signs: [['Münchberg', -7, -3], ['Schlegel', 2, -9], ['Autobahn exit', 7, 6]], title: 'Hold what we have', text: 'You command the Soviets. Red is yours, blue is American. Hold Münchberg, Schlegel and the autobahn exit. Two of the three win.', options: [{ label: 'Next' }] },
      { from: 'The danger', at: [-15, 1], dist: 160, signs: [['They come from here', -18, 1, 1]], title: 'The Americans attack', text: 'Abrams tanks come first. More follow on turn 5. You have no fuel to go back.', options: [{ label: 'Next' }] },
      { from: 'Your first move', at: 'Brandt', dist: 90, title: 'Stay dug in', text: 'These T-55s are East German, under Captain Brandt. Like all your platoons they fire by themselves. Just end the turn.', options: [{ label: 'Start' }] }],
    extra: [{ type: 'DDR', at: [-10, -3], name: 'Brandt', unit: 'Captain Brandt’s company', dug: true }, { type: 'DDR', at: [-9, 1], name: 'Brandt’s 2nd platoon', unit: 'Captain Brandt’s company', dug: true }],
    objectives: [{ town: 'Münchberg', pts: 150, max: 9 }, { town: 'Schlegel', pts: 75, max: 7 }, { name: 'Autobahn exit', hexes: [[7, 6], [8, 7], [7, 5]], pts: 100 }], us: [], su: [] },
);
/* The battlefields around Hof (22 Dec): Pirk airfield, Oberkotzau and Moedlareuth. The places are real, the battles are invented. */
MISSIONS.push(
  { id: 8, map: 'pirk', type: 'destroy', title: 'Convoy at the airfield', short: 'Destroy', where: 'Hof airfield, Pirk',
    brief: 'Destroy a Soviet supply convoy crossing the airfield before it leaves the south edge. Anna Reiter is still in the control tower.', prize: 'Listening truck',
    history: 'Hof airfield opened at Pirk in 1968 with a 720 m runway. The map shows today’s longer one.',
    hello: [{ from: 'Your job', at: [2, 6], dist: 270, signs: [['Convoy', -13, 5, 1], ['Airfield', -1, 4], ['They leave here', 15, 9]], title: 'Destroy the convoy', text: 'Soviet supply trucks cross the airfield from north to south. Stop them before they leave.', options: [{ label: 'Next' }] },
      { from: 'The danger', at: [-10, 4], dist: 120, signs: [['Tanks', -17, 1, 1], ['Trucks', -13, 5, 1]], title: 'Tanks guard the trucks', text: 'More tanks follow on turn 3. Hit the trucks first.', options: [{ label: 'Next' }] },
      { from: 'Your first move', at: [-2, 4], dist: 110, signs: [], title: 'Stay hidden', text: 'Your platoons are dug in. They fire by themselves when the convoy drives into range.', options: [{ label: 'Start' }] }],
    roles: { US: 'ambush', SU: 'run' }, usBank: false, owner: 'US', track: [[-18, 0], [-13, 5], [-7, 8], [-1, 9], [5, 11], [12, 11], [20, 9]], objectives: [], us: [], su: [] },
  { id: 9, map: 'pirk', type: 'destroy', title: 'Ambush at the airfield', short: 'Destroy', where: 'Hof airfield, Pirk',
    brief: 'Destroy a Soviet tank column crossing the airfield before it leaves the south edge. Colonel Wendt knows their radio codes.',
    history: 'Hof airfield opened at Pirk in 1968 with a 720 m runway. The map shows today’s longer one.',
    star: 'Wendt', extra: [{ type: 'WCAR', at: [1, -4], name: 'Wendt', unit: 'Colonel Wendt’s radio car', wait: true, to: CAMP }],
    hello: [{ from: 'Your job', at: [2, 6], dist: 270, signs: [['Tank column', -13, 5, 1], ['Airfield', -1, 4], ['They leave here', 15, 9]], title: 'Destroy the column', text: 'Soviet tanks cross the airfield from north to south. Stop them before they leave.', options: [{ label: 'Next' }] },
      { from: 'The danger', at: [-10, 4], dist: 120, signs: [['T-72 tanks', -17, 1, 1], ['Infantry', -13, 5, 1]], title: 'Two groups', text: 'A second group with better tanks follows on turn 3. Its missiles reach across the whole field.', options: [{ label: 'Next' }] },
      { from: 'Your first move', at: [-2, 4], dist: 110, signs: [], title: 'Stay hidden', text: 'Your platoons are dug in. They fire by themselves when the column drives into range.', options: [{ label: 'Start' }] }],
    roles: { US: 'ambush', SU: 'run' }, usBank: false, owner: 'US', track: [[-18, 0], [-13, 5], [-7, 8], [-1, 9], [5, 11], [12, 11], [20, 9]], objectives: [], us: [], su: [] },
  { id: 10, map: 'oberkotzau', type: 'hold', title: 'The railway town', short: 'Hold', where: 'Oberkotzau',
    brief: 'The last three trains out of Hof come through this town. The Soviets are coming down both banks of the Saale. Hold the two bridges and the old town for 12 turns.',
    history: 'The railways from Bamberg and Weiden meet at Oberkotzau, just south of Hof.',
    star: 'Katrin', extra: [{ type: 'AMB', at: [0, 8], name: 'Katrin', unit: 'Katrin Wendt and her patients', wait: true, to: [14, 15, 16, 17, 18, 19, 20].flatMap((r) => [-2, -1, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((c) => [r, c])) }],
    hello: [{ from: 'Your job', at: [0, 0], dist: 170, signs: [], title: 'Keep the line open', text: 'The last three trains out of Hof come through this town. Hold both bridges and the old town. Two of the three win.', options: [{ label: 'Next' }] },
      { from: 'The danger', at: [-9, -1], dist: 150, signs: [['East bank', -11, 1, 1], ['West bank', -10, -6, 1]], title: 'They come down both banks', text: 'Tanks and infantry from the north. Shells will hit the old town on turn 3.', options: [{ label: 'Next' }] },
      { from: 'Your first move', at: [3, 0], dist: 120, signs: [], title: 'Let them come', text: 'Your infantry is dug in between the houses. It fires by itself when they drive into view.', options: [{ label: 'Start' }] }],
    roles: { US: 'defend', SU: 'attack' }, usBank: false, owner: 'US', focus: [-3, 0], entry: 2, north: -7,
    objectives: [{ name: 'Main bridge', hexes: [[-3, -2], [-3, -1]], pts: 125 }, { name: 'North bridge', hexes: [[-5, -2]], pts: 75 }, { name: 'Old town', hexes: [[0, 1], [-1, 0], [1, 0], [-1, 1]], pts: 100 }], us: [], su: [] },
  { id: 11, map: 'oberkotzau', type: 'capture', title: 'Street by street', short: 'Capture', where: 'Oberkotzau',
    brief: 'Attack from the south and take the two bridges and the old town. Katrin Wendt’s hospital train is standing in the town. Soviet reinforcements arrive on turn 6.',
    history: 'The railways from Bamberg and Weiden meet at Oberkotzau, just south of Hof.',
    rail: 'stop', star: 'Katrin',
    hello: [{ from: 'Your job', at: [0, 0], dist: 170, signs: [], title: 'Take the town', text: 'Attack from the south. Take both bridges and the old town. Two of the three win.', options: [{ label: 'Next' }] },
      { from: 'Why it matters', at: 'rail', signs: [['Katrin’s train', 9, 0, 1.6]], title: 'Katrin’s train', text: 'Katrin Wendt and ninety patients are on this train. Soviet soldiers guard it.', options: [{ label: 'Next' }] },
      { from: 'Your first move', at: [13, -2], dist: 120, signs: [], title: 'Use the fog', text: 'They see half as far until turn 4. Drive north now. Tanks first, infantry behind them.', options: [{ label: 'Start' }] }],
    roles: { US: 'attack', SU: 'defend' }, owner: 'SU', focus: [-3, 0], entry: 2, start: 9,
    objectives: [{ name: 'Main bridge', hexes: [[-3, -2], [-3, -1]], pts: 125 }, { name: 'North bridge', hexes: [[-5, -2]], pts: 75 }, { name: 'Old town', hexes: [[0, 1], [-1, 0], [1, 0], [-1, 1]], pts: 100 }], us: [], su: [] },
  { id: 12, map: 'moedlareuth', type: 'capture', title: 'Through the wall', short: 'Capture', where: 'Mödlareuth',
    brief: 'Cross the border wall and take Mödlareuth, Gebersreuth and Juchhöh. Four hundred people are waiting in the cellars. Breaking the wall takes a unit’s whole move. Soviet reinforcements arrive on turn 6.',
    star: 'Wendt', starFree: true, extra: [{ type: 'WCAR', at: [12, -3], name: 'Wendt', unit: 'Colonel Wendt, alone in his car', wait: true, to: [[7, -2], [7, -1], [6, -1]] }],
    hello: [{ from: 'Your job', at: [2, 0], dist: 170, signs: [], title: 'Get them out', text: 'Four hundred people hide in the cellars at Mödlareuth. Take the village first. Two of the three places win.', options: [{ label: 'Next' }] },
      { from: 'The danger', at: [5, -1], dist: 100, signs: [['The wall', 6, -2, 1]], title: 'The wall', text: 'Breaking through takes a platoon its whole move. Tanks and mines wait behind it.', options: [{ label: 'Next' }] },
      { from: 'Your first move', at: [13, -1], dist: 120, signs: [], title: 'Drive to the wall', text: 'Tanks in front, infantry close behind. Stop out of their sight this turn.', options: [{ label: 'Start' }] }],
    history: 'From 1966 a 700 m concrete wall cut Mödlareuth in two. American soldiers called it Little Berlin.',
    roles: { US: 'attack', SU: 'defend' }, owner: 'SU', focus: [1, 1], entry: 5, start: 11,
    objectives: [{ town: 'Mödlareuth', pts: 125 }, { town: 'Gebersreuth', pts: 100, max: 5 }, { town: 'Juchhöh', pts: 75 }], us: [], su: [] },
);
/* A small map and a big one (22 Dec): the Kornberg and Münchberg. turns = length of the battle, base = how far the defense sits from the middle row. */
MISSIONS.push(
  { id: 13, map: 'kornberg', size: 'Small', type: 'hold', turns: 8, quiet: true, title: 'The listening post', short: 'Hold', where: 'Großer Kornberg',
    brief: 'Hold the listening post and the ski lift for 8 turns, until Sergeant Keller has sent the tapes. The hill is in fog.',
    star: 'Keller', extra: [{ type: 'CREW', at: [-2, 0], name: 'Keller', unit: 'Sergeant Keller and the tapes', wait: true, to: [[2, 3], [2, 4], [2, 5], [3, 3], [3, 4], [3, 5], [4, 3], [4, 4], [4, 5], [5, 4], [5, 5]] }],
    hello: [{ from: 'Your job', at: [-2, -2], dist: 120, signs: [], title: 'Hold the hill', text: 'Hold the listening post and the ski lift for 8 turns. One of the two wins.', options: [{ label: 'Next' }] },
      { from: 'The danger', at: [-9, 0], dist: 120, signs: [['They come from here', -10, 1, 1]], title: 'You can’t see them', text: 'They come through the woods and the fog. You see them only when they are close.', options: [{ label: 'Next' }] },
      { from: 'Your first move', at: [-3, -2], dist: 90, signs: [], title: 'Stay dug in', text: 'Your infantry fires by itself at whatever comes out of the fog.', options: [{ label: 'Start' }] }],
    history: 'From 1976 to 1994 the West German army listened to Eastern radio traffic from a tower on this 827 m hill.',
    roles: { US: 'defend', SU: 'attack' }, usBank: false, owner: 'US', focus: [-3, -2], entry: 2, north: -5, base: -5,
    objectives: [{ name: 'Listening post', hexes: [[-3, -4], [-3, -5], [-2, -4]], pts: 150 }, { name: 'Ski lift', hexes: [[-3, 1], [-3, 0], [-4, 1]], pts: 75 }], us: [], su: [] },
  { id: 14, map: 'kornberg', size: 'Small', type: 'capture', turns: 10, title: 'Retake the tower', short: 'Capture', where: 'Großer Kornberg',
    brief: 'Go up the hill and take the listening post and the ski lift within 10 turns. The tapes are still in the tower.',
    star: 'Keller', extra: [{ type: 'CREW', at: [-2, -2], name: 'Keller', unit: 'Sergeant Keller and the tapes', wait: true, to: [5, 6, 7, 8, 9, 10, 11].flatMap((r) => [-7, -6, -5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5].map((c) => [r, c])) }],
    hello: [{ from: 'Your job', at: [-1, -2], dist: 130, signs: [], title: 'Take the hill back', text: 'Take the listening post, then the ski lift. One of the two wins.', options: [{ label: 'Next' }] },
      { from: 'Why it matters', at: [-3, -4], dist: 80, signs: [], title: 'The tapes', text: 'Six hours of Soviet orders are still in the tower. Get infantry in there early: the tapes have to come down again.', options: [{ label: 'Next' }] },
      { from: 'Your first move', at: [8, -3], dist: 100, signs: [], title: 'Go up through the woods', text: 'They watch the road. Your infantry is hard to see between the trees.', options: [{ label: 'Start' }] }],
    history: 'From 1976 to 1994 the West German army listened to Eastern radio traffic from a tower on this 827 m hill.',
    roles: { US: 'attack', SU: 'defend' }, owner: 'SU', focus: [-3, -2], entry: 2, start: 8,
    objectives: [{ name: 'Listening post', hexes: [[-3, -4], [-3, -5], [-2, -4]], pts: 150 }, { name: 'Ski lift', hexes: [[-3, 1], [-3, 0], [-4, 1]], pts: 75 }], us: [], su: [] },
  { id: 15, map: 'muenchberg', size: 'Big', type: 'hold', turns: 16, title: 'The road to Nuremberg', short: 'Hold', where: 'Münchberg',
    brief: 'A Soviet regiment is coming down the autobahn. Hold the exit, Schlegel, Münchberg and Straas for 16 turns. Marta Vogel’s buses are still in Münchberg.',
    star: 'The buses', extra: [{ type: 'BUS', at: [4, 1], name: 'The buses', unit: 'Marta Vogel and 120 children', wait: true, to: [18, 19, 20, 21, 22, 23, 24].flatMap((r) => [-4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6, 7].map((c) => [r, c])) }],
    hello: [{ from: 'Your job', at: [2, -1], dist: 260, signs: [], title: 'Hold the road', text: 'Hold the autobahn exit, Schlegel, Münchberg and Straas for 16 turns. Two of the four win.', options: [{ label: 'Next' }] },
      { from: 'The danger', at: [-16, -3], dist: 170, signs: [['They come from here', -19, -3, 1]], title: 'A whole regiment', text: 'They come in four waves, on turns 1, 4, 8 and 11. Save ammo and stay near your trucks.', options: [{ label: 'Next' }] },
      { from: 'Your first move', at: [2, 0], dist: 120, signs: [], title: 'Let them come', text: 'Your platoons are dug in. They fire by themselves when the enemy drives into view.', options: [{ label: 'Start' }] }],
    history: 'Münchberg lies on the autobahn from Berlin to Nuremberg, 15 km south-west of Hof.',
    roles: { US: 'defend', SU: 'attack' }, usBank: false, owner: 'US', focus: [0, 0], entry: -2, north: -10, base: -4,
    objectives: [{ name: 'Autobahn exit', hexes: [[-7, -7], [-8, -7], [-7, -6]], pts: 100 }, { town: 'Schlegel', pts: 75, max: 7 }, { town: 'Münchberg', pts: 150, max: 9 }, { town: 'Straas', pts: 75, max: 6 }], us: [], su: [] },
  { id: 16, map: 'muenchberg', size: 'Big', type: 'capture', turns: 18, title: 'Counterattack at Münchberg', short: 'Capture', where: 'Münchberg',
    brief: 'Attack from the south. Take Münchberg, Schlegel and the autobahn exit within 18 turns. Soviet reinforcements arrive on turns 6 and 10.',
    hello: [{ from: 'Your job', at: [2, 1], dist: 260, signs: [], title: 'Take Münchberg back', text: 'Take Münchberg, Schlegel and the autobahn exit. Two of the three win.', options: [{ label: 'Next' }] },
      { from: 'The danger', at: [3, 0], dist: 130, signs: [], title: 'They are dug in', text: 'Tanks and missiles wait in Münchberg. More tanks come on turns 6 and 10.', options: [{ label: 'Next' }] },
      { from: 'Your first move', at: [17, -2], dist: 130, signs: [], title: 'Drive north together', text: 'Tanks in front, infantry close behind. Only infantry can take a place.', options: [{ label: 'Start' }] }],
    history: 'Münchberg lies on the autobahn from Berlin to Nuremberg, 15 km south-west of Hof.',
    roles: { US: 'attack', SU: 'defend' }, owner: 'SU', focus: [0, 0], entry: -2, start: 16,
    objectives: [{ town: 'Münchberg', pts: 150, max: 9 }, { town: 'Schlegel', pts: 75, max: 7 }, { name: 'Autobahn exit', hexes: [[-7, -7], [-8, -7], [-7, -6]], pts: 100 }], us: [], su: [] },
);
/* Getting away: your force starts deep in the north and has to leave over the south edge. */
MISSIONS.push({ id: 17, map: 'rudolphstein', type: 'breakout', turns: 10, title: 'Back over the Saale', short: 'Escape', where: 'Rudolphstein',
  brief: 'You are cut off north of the river. Drive south over the Saale to the green area within 10 turns. Half your units out wins. The Soviets are right behind you, and three ambulances with 24 wounded drive with you.',
  history: 'The bridge was built in 1936, blown up in 1945 and reopened in December 1966. In 1985 it carried the main road between Bavaria and Berlin.',
  roles: { US: 'run', SU: 'attack' }, usBank: false, owner: 'US', focus: [-3, 3], entry: 9, start: [-13, 6], exitRow: 14,
  hello: [{ from: 'Your job', at: [0, 2], dist: 250, signs: [['You', -12, 6], ['Autobahn bridge', -3, 2]], title: 'Get out over the river', text: 'You win if half your platoons reach the green area in the south by turn 10.', options: [{ label: 'Next' }] },
    { from: 'The danger', at: [-13, 6], dist: 120, signs: [['Soviet tanks', -18, 9, 1], ['You', -11, 6]], title: 'They are right behind you', text: 'Their tanks are faster than your slowest platoons. Keep driving.', options: [{ label: 'Next' }] },
    { from: 'Your first move', at: 'The ambulances', title: 'Send the wounded first', text: 'Medic Hale has 24 wounded in three ambulances. Move them along the green hexes.', options: [{ label: 'Start' }] }],
  extra: [{ type: 'AMB', at: [-9, 6], name: 'The ambulances', unit: 'Medic Hale and 24 wounded', to: 'exit' }, { type: 'M1', at: [-7, 6], name: 'Ruiz', unit: 'Sergeant Ruiz’s tanks', pin: 2 }],
  objectives: [{ name: 'Autobahn bridge', hexes: [[-4, 3], [-3, 2], [-2, 1], [-2, 2]], pts: 75 }], us: [], su: [] });
/* The city of Hof (23 Dec): the first map with a whole city on it. Real streets, river and landmarks; the battles are invented. */
MISSIONS.push(
  { id: 18, map: 'hof', type: 'hold', turns: 12, title: 'The city of Hof', short: 'Hold', where: 'Hof',
    brief: 'Hold the town hall, St. Mary’s Church and the main station. Four hundred people wait there for a train, sixty of them in hospital beds. Soviet tanks come from the north. Only St. Michael’s bridge still stands up there, and Boone’s scouts are on the wrong side of it.',
    history: 'Hof lies on the Saale, close to the old border. Its town hall was built from 1563 to 1566.',
    roles: { US: 'defend', SU: 'attack' }, usBank: false, owner: 'US', focus: [-3, -2], entry: 5, north: -8, base: -4, blown: [[-10, -2], [-9, -2], [-8, -4]], people: { all: 400, beds: 60, name: 'Main station' },
    hello: [{ from: 'Your job', face: 'Katrin', at: 'train', signs: [['400 people', 1.5, 0.8, 1.3], ['Main station', 3.2, -3.2, 1.5]], title: 'Get these people out', text: 'They need a train. It can only stop while you hold the station.', options: [{ label: 'Next' }] },
      { from: 'The danger', at: [-8, 0], signs: [['St. Michael’s bridge', -7, 0], ['Soviet tanks', -12, 2, 1]], title: 'Tanks from the north', text: 'You hold the town hall, left of the river. Stop them at the bridge.', options: [{ label: 'Next' }] },
      { from: 'Your first move', at: 'Boone', title: 'Bring Boone home', text: 'His scouts captured a Soviet map. Drive them along the green hexes and over the bridge. It takes two turns.', options: [{ label: 'Start' }] }],
    extra: [{ type: 'M3', at: [-7, 4], name: 'Boone', unit: 'Lieutenant Boone’s scouts, with a captured officer', to: 'bank' }],
    objectives: [{ name: 'Town hall', hexes: [[-6, -2], [-6, -1], [-5, -2]], pts: 125 }, { name: 'St. Mary’s Church', hexes: [[0, -3], [0, -4], [-1, -4]], pts: 100 }, { name: 'Main station', hexes: [[8, 1], [8, 2], [7, 0]], pts: 100 }], us: [], su: [] },
  { id: 19, map: 'hof', type: 'capture', turns: 12, title: 'House by house', short: 'Capture', where: 'Hof',
    brief: 'Attack from the south. Take the main station, St. Mary’s Church and the town hall within 12 turns.',
    history: 'The main station opened in 1880. The border between the Bavarian and the Saxon railways ran through the middle of the building.',
    roles: { US: 'attack', SU: 'defend' }, owner: 'SU', focus: [0, -1], entry: -3, start: 9,
    objectives: [{ name: 'Main station', hexes: [[8, 1], [8, 2], [7, 0]], pts: 100 }, { name: 'St. Mary’s Church', hexes: [[0, -3], [0, -4], [-1, -4]], pts: 100 }, { name: 'Town hall', hexes: [[-6, -2], [-6, -1], [-5, -2]], pts: 125 }], us: [], su: [] },
);
/* The Baltic coast (23 Dec): the first map with the sea on it, the first battle against ships. The place and the plan to land here are real, the battle is invented.
   nation: 'DK' = Danish units in the shop (menu_screens.js), Danish names (order_of_battle.js). landing: see tools/landing.js. */
MISSIONS.push({ id: 20, map: 'faxe', type: 'hold', turns: 12, nation: 'DK', title: 'The beach at Faxe', short: 'Hold', where: 'Faxe Ladeplads',
  brief: 'Soviet landing ships are coming in at dawn. You lead the Danes on the beach. Hold the harbor, the beach houses and the station for 12 turns.',
  history: 'Warsaw Pact plans from the 1970s put a landing in Faxe Bay, on the way to Copenhagen.',
  roles: { US: 'defend', SU: 'attack' }, usBank: false, owner: 'US', focus: [-1, 0], base: -4, north: -5,
  objectives: [{ name: 'Harbor', hexes: [[-2, 6], [-1, 5], [-3, 5]], pts: 125 }, { name: 'Beach houses', hexes: [[-2, -4], [-2, -5], [-1, -4]], pts: 75 }, { name: 'Station', hexes: [[2, 5], [3, 4], [2, 4]], pts: 100 }],
  landing: {
    beaches: [{ name: 'West road', at: [-7, -8], land: [-6, -8], minor: true }, { name: 'West beach', at: [-6, -5], land: [-5, -5], steel: true }, { name: 'Town beach', at: [-5, -1], land: [-4, -1], steel: true }, { name: 'Harbor beach', at: [-5, 2], land: [-4, 1] }],
    waves: [
      { turn: 2, beach: 'main', ship: 'LST', load: ['T55N', 'BTR'] }, { turn: 2, beach: 'side', ship: 'LST', load: ['BTR', 'BTR'] }, { turn: 3, beach: 'main', ship: 'HOV', load: ['BTR', 'BTR'] },
      { turn: 4, beach: 'main', ship: 'LST', load: ['T55N', 'T55N'] }, { turn: 4, beach: 'side', ship: 'LST', load: ['T55N', 'BTR'] }, { turn: 5, beach: 'West road', ship: 'HOV', load: ['BTR', 'BTR'], skip: 'easy' },
      { turn: 6, beach: 'main', ship: 'LST', load: ['T72', 'T72'] }, { turn: 6, beach: 'side', ship: 'HOV', load: ['BTR', 'BTR'] },
      { turn: 8, beach: 'main', ship: 'LST', load: ['T72', 'BMP'] }, { turn: 8, beach: 'side', ship: 'LST', load: ['BMP', 'BMP'], skip: 'easy' }, { turn: 8, beach: 'main', ship: 'LST', load: ['T72', 'T72'], only: 'hard' },
    ] }, us: [], su: [] });
MISSIONS.push({ id: 21, map: 'faxe', type: 'hold', turns: 12, nation: 'DK', title: 'The harbor at Faxe', short: 'Hold', where: 'Faxe Ladeplads',
  brief: 'The Soviets hold the west beach and want the harbor. If they take it, ferries bring a company of tanks every two turns. Hold the harbor, the station and the town for 12 turns.',
  history: 'Faxe Ladeplads was built as a port for the limestone from the quarry at Faxe.',
  roles: { US: 'defend', SU: 'attack' }, usBank: false, owner: 'US', focus: [-1, 4], base: -4, north: -4, west: 0,
  objectives: [{ name: 'Harbor', hexes: [[-2, 6], [-1, 5], [-3, 5]], pts: 150 }, { name: 'Station', hexes: [[2, 5], [3, 4], [2, 4]], pts: 100 }, { name: 'Town', hexes: [[0, 1], [0, 2], [-1, 1]], pts: 75 }],
  landing: {
    ashore: [-3, -6], ferry: { obj: 'Harbor', dock: [-3, 7], land: [-3, 6], load: ['T72', 'T72', 'T72'], cost: 75 },
    beaches: [{ name: 'West beach', at: [-6, -5], land: [-5, -5] }, { name: 'Town beach', at: [-5, -1], land: [-4, -1] }],
    waves: [{ turn: 2, beach: 'West beach', ship: 'LST', load: ['T55N', 'T55N'] }, { turn: 4, beach: 'Town beach', ship: 'LST', load: ['T72', 'BMP'] }, { turn: 6, beach: 'Town beach', ship: 'HOV', load: ['BTR', 'BTR'] }, { turn: 7, beach: 'West beach', ship: 'LST', load: ['BMP', 'BMP'], skip: 'easy' }, { turn: 8, beach: 'Town beach', ship: 'LST', load: ['T72', 'T72'], only: 'hard' }],
  }, us: [], su: [] });
MISSIONS.push({ id: 22, map: 'faxe', type: 'capture', turns: 14, nation: 'DK', title: 'The counterattack at Faxe', short: 'Capture', where: 'Faxe Ladeplads',
  brief: 'The Soviets hold the harbor and the town, and a ferry brings tanks every four turns. Your brigade attacks from the south. Take the harbor, the town and the beach houses within 14 turns.',
  history: 'In 1985 the two Zealand brigades were kept ready to push a landing back into the sea.',
  roles: { US: 'attack', SU: 'defend' }, owner: 'SU', focus: [0, 1], start: 9,
  objectives: [{ name: 'Harbor', hexes: [[-2, 6], [-1, 5], [-3, 5]], pts: 150 }, { name: 'Town', hexes: [[0, 1], [0, 2], [-1, 1]], pts: 75 }, { name: 'Beach houses', hexes: [[-2, -4], [-2, -5], [-1, -4]], pts: 100 }],
  landing: {
    ferry: { obj: 'Harbor', dock: [-3, 7], land: [-3, 6], load: ['T72', 'T72', 'T72'], cost: 75, first: 3, every: 4 },
    beaches: [{ name: 'West beach', at: [-6, -5], land: [-5, -5] }, { name: 'Town beach', at: [-5, -1], land: [-4, -1] }], wrecks: [-8, 2],
    waves: [{ turn: 5, beach: 'main', ship: 'LST', load: ['T55N', 'BTR'] }, { turn: 7, beach: 'side', ship: 'HOV', load: ['BTR', 'BTR'], skip: 'easy' }, { turn: 9, beach: 'main', ship: 'LST', load: ['T72', 'T72'], only: 'hard' }],
  }, us: [], su: [] });
/* Arctic Norway (23 Dec), chapter 3: fresh snow maps of real places around Tromsø. The place, the roads and the plan to hold here are real, the battle is invented.
   nation: 'NO' = Norwegian units in the shop, Norwegian and Marine names. The second Soviet column comes in from Finland as an event (tools/events.js). */
MISSIONS.push({ id: 24, map: 'skibotn', type: 'hold', turns: 12, nation: 'NO', title: 'The road junction at Skibotn', short: 'Hold', where: 'Skibotn',
  brief: 'The Soviets are coming down the coast road along the fjord. You lead the Norwegians at Skibotn, where the road from Finland meets it. Hold the village, the junction and the bridge for 12 turns. The Marines are on their way.',
  history: 'Norway planned to stop an attack from the north in these valleys. The road from Finland was the way around.',
  roles: { US: 'defend', SU: 'attack' }, owner: 'US', focus: [-8, 1], base: -9, north: -11, south: 18, east: 8, high: 0.12, entry: -1,
  objectives: [{ name: 'Skibotn village', hexes: [[-8, -4], [-8, -3], [-7, -4]], pts: 75 }, { name: 'Road junction', hexes: [[8, 5], [8, 4], [7, 5]], pts: 150 }, { name: 'Bridge', hexes: [[17, -1], [18, -1], [17, 0]], pts: 100 }], us: [], su: [] });
MISSIONS.push({ id: 25, map: 'evenes', type: 'capture', turns: 14, nation: 'NO', title: 'The airfield at Evenes', short: 'Capture', where: 'Evenes',
  brief: 'Soviet paratroopers took the airfield in the night. The Marines need it: their planes land here or not at all. Attack from the south. Take the terminal, the south end of the runway and the road junction within 14 turns.',
  history: 'The airport at Evenes opened in 1973. Its military part was finished in 1985, so that NATO could fly help to the north.',
  roles: { US: 'attack', SU: 'defend' }, owner: 'SU', focus: [2, 2], start: 14, entry: 5,
  objectives: [{ name: 'Terminal', hexes: [[-2, 3], [-3, 2], [-1, 3]], pts: 150 }, { name: 'Runway', hexes: [[9, 1], [8, 1], [10, 1]], pts: 75 }, { name: 'Road junction', hexes: [[-3, 7], [-2, 8], [-3, 8]], pts: 100 }], us: [], su: [] });
MISSIONS.push({ id: 26, map: 'oteren', type: 'destroy', turns: 12, nation: 'NO', title: 'Ambush at Oteren', short: 'Destroy', where: 'Oteren',
  brief: 'The road south squeezes past the end of the fjord at Oteren, between the water and the mountain. A Soviet column has to come through here. Stop as much of it as you can before it leaves the valley.',
  history: 'In the 1980s Norway began to build a line of bunkers here. Every road from the north meets at the end of this fjord.',
  roles: { US: 'ambush', SU: 'run' }, focus: [-2, 0], entry: 14, high: 0, exit: [16, -15], track: [[-17, 15], [-13, 12], [-10, 8], [-9, 5], [-6, 3], [-3, 1], [0, -2], [4, -7], [9, -10], [13, -12], [16, -15]], objectives: [], us: [], su: [] });
MISSIONS.push({ id: 27, map: 'bardufoss', type: 'hold', turns: 12, nation: 'NO', title: 'The last airfield', short: 'Hold', where: 'Bardufoss',
  brief: 'Bardufoss is the last airfield in the north. The Soviets are coming down the road from Oteren. Hold the crossroads, the airfield and the south road for 12 turns.',
  history: 'The first plane landed at Bardufoss in 1938. No air station in Norway has been in use for longer.',
  roles: { US: 'defend', SU: 'attack' }, owner: 'US', focus: [-6, -2], base: -5, north: -9, south: 14, high: 0.3, entry: 2,
  objectives: [{ name: 'Crossroads', hexes: [[-8, -8], [-8, -7], [-7, -8]], pts: 75 }, { name: 'Airfield', hexes: [[-4, 0], [-4, 1], [-3, 0]], pts: 150 }, { name: 'South road', hexes: [[6, -10], [7, -10], [7, -11]], pts: 100 }], us: [], su: [] });
/* The Salang road, Afghanistan (31 Dec). Real valley, real road, invented battle: a Green Beret team and Afghan fighters stop the fuel for the Soviet front in Europe. steep = the mountain rules (MTN in makeRules).
   head = how far along `track` the column already stands on turn 1. Events: tools/events.js 29. */
MISSIONS.push({ id: 29, map: 'salang', type: 'destroy', turns: 12, nation: 'AF', steep: true, fuel: true, keep: [[13, 6], [14, 8]], title: 'The Salang road', short: 'Ambush', where: 'Salang, Afghanistan',
  brief: 'Every liter of fuel the Soviets burn in Afghanistan comes down this one road. Captain Cole’s Green Berets and Yusuf’s fighters wait above it. Burn the fuel trucks before they leave the valley. Stay high: a tank gun can’t aim that far up.',
  history: 'The Salang road crosses the Hindu Kush. In the 1980s most Soviet supplies for Kabul came this way, past guard posts and burned-out trucks.',
  roles: { US: 'ambush', SU: 'run' }, owner: 'SU', focus: [1, 3], entry: -15, high: 0.05, exit: [20, 13], head: 4.2,
  track: [[-14, -16], [-14, -11], [-19, -10], [-14, -8], [-10, -6], [-7, -2], [-5, 0], [-4, 2], [0, 4], [5, 4], [6, 7], [8, 9], [12, 11], [16, 12], [20, 13]], objectives: [], us: [], su: [],
  hello: [{ from: 'Your job', at: [2, 4], dist: 190, sign: '', road: 1, signs: [['They come from here', -2, 1, 1], ['They leave this way', 6, 6, 1]], title: 'Burn the fuel', text: 'Eight fuel columns drive to Kabul. Without fuel, the Soviet divisions there can’t leave for the war in Europe.', options: [{ label: 'Next' }] },
    { from: 'The danger', at: [3, 3], dist: 120, road: 1, signs: [['Their road', 3, 4, 1]], title: 'Stay high', text: 'Tank guns can’t aim this far up. From above you hit their thin roofs. Down on the road they win.', options: [{ label: 'Next' }] },
    { from: 'Your first move', at: 'Yusuf', title: 'Send Yusuf to the wire', text: 'There is a charge in the cliff over the last bend. The wire to set it off is at the green hex.', options: [{ label: 'Start' }] }],
  extra: [{ type: 'MUJ', at: [13, 6], name: 'Yusuf', unit: 'Yusuf, schoolteacher, and his fighters', to: [[14, 8]], off: 'cliff' }] });
/* DRAFT, not a finished battle (31 Dec): Lüneburg Heath near Wulfsberg, the British Army. The map and the units are real work, the battle itself (events, briefing, balance) is still to be built.
   The design is in docs/GAME_NOTES.md "The Elbe chapter". draft: true keeps it off the mission list. */
MISSIONS.push({ id: 31, map: 'heath', type: 'hold', turns: 12, nation: 'UK', title: 'Tanks on the heath', short: 'Hold', where: 'Wulfsberg, Lüneburg Heath',
  brief: 'Hold Lüneburg Heath with British tanks until the Dutch arrive. The morning starts in fog.',
  roles: { US: 'defend', SU: 'attack' }, owner: 'US', base: -6, north: -9, focus: [-3, 0], entry: 0, high: 0.3, star: 'Rennie',
  hello: [{ from: 'Your job', at: [-2, 1], dist: 200, signs: [['You', -3, -1]], title: 'Hold the heath', text: 'Dutch tanks are on their way. Until then you are alone. Hold Wulfsberg and the tank crossing.', options: [{ label: 'Next' }] },
    { from: 'The danger', at: [-11, 0], dist: 150, signs: [['Soviet tanks', -14, 0, 1]], title: 'They are in the fog', text: 'In the fog everyone sees half as far. They will be close before you can fire.', options: [{ label: 'Next' }] },
    { from: 'Your first move', at: 'Baker', title: 'Send Corporal Baker', text: 'Baker’s scouts see farthest. Tap them, then the green hex. They tell you what is coming.', options: [{ label: 'Start' }] }],
  extra: [{ type: 'SCIM', at: [-6, -2], name: 'Baker', unit: 'Corporal Baker’s scouts', to: [[-9, -1], [-9, -2], [-9, 0], [-10, -1]], off: 'met' }, { type: 'CHIEF', name: 'Rennie', unit: 'Major Rennie’s tanks', wait: true }],
  objectives: [{ name: 'Wulfsberg', hexes: [[-7, 2], [-7, 3], [-8, 3]], pts: 100 }, { name: 'Tank crossing', hexes: [[0, -3], [0, -2], [1, -3]], pts: 100 }], us: [], su: [] });
/* Rosters for the pick-your-force stage: us = the suggested force, intel = the scouts' report, suStrikes = Soviet planes.
   Kept in one place for all six missions so the balance run only touches this table. */
const L = (o) => Object.entries(o).flatMap(([k, n]) => { const [t, w] = k.split('@'); return Array.from({ length: n }, () => (w === undefined ? [t] : [t, +w])); });
const ROSTERS = {
  1: { intel: 'Many T-72s are coming, with East German T-55s behind them. We hear helicopters to the north.',
    us: L({ M577: 1, M1: 3, M60: 4, M3: 2, ITV: 2, DRAG: 2, INF: 3, M106: 1, M163: 1, M35: 2 }), suStrikes: [],
    su: L({ 'BRDM@1': 3, 'T72@1': 6, 'BMP@1': 5, 'BMPK@1': 1, 'S2S1@1': 2, 'URAL@1': 1, 'ZSU@1': 1, 'MI24@3': 2, 'T55@3': 2, 'BTR@3': 4, 'ATGM@4': 2, 'T72@5': 5, 'BMP@5': 4, 'URAL@5': 1, 'BM21@5': 1, 'T64@7': 4 }), hardAdd: L({ 'T64@6': 3, 'BMP2@6': 1 }) },
  2: { intel: 'Dug-in tanks and infantry with missiles, and mines on the roads in. Expect rockets once they spot you.',
    us: L({ M577: 1, M1: 3, M60: 4, M3: 2, ITV: 2, INF: 4, M106: 2, A10: 1, M35: 2 }), suStrikes: [],
    su: L({ 'T72@0': 4, 'T55@0': 2, 'BMP@0': 3, 'BMP2@0': 1, 'ATGM@0': 2, 'BRDM@0': 1, 'BM21@0': 1, 'ZSU@0': 1, 'URAL@0': 1, 'T64@6': 4, 'BMP@6': 5, 'URAL@6': 1 }), hardAdd: L({ 'T64@4': 2, 'BMP@4': 2 }) },
  3: { intel: 'A long column, nose to tail on the road: tanks, infantry carriers and trucks. Shilka guns ride with them.',
    us: L({ M577: 1, M1: 3, M60: 2, ITV: 2, DRAG: 3, M3: 2, INF: 1, M106: 1, M163: 1, M35: 1, A10: 1 }), suStrikes: [],
    su: L({ 'BRDM@1': 2, 'T72@1': 6, 'BMP@1': 4, 'ZSU@1': 1, 'BMPK@1': 1, 'BTR@1': 2, 'T64@3': 4, 'BMP@3': 4, 'ATGM@3': 2, 'URAL@3': 2, 'BTR@4': 3, 'T55@4': 5, 'URAL@4': 1, 'MI24@4': 1 }), hardAdd: L({ 'T64@5': 2, 'BMP@5': 1 }) },
  4: { intel: 'New T-80s, the best they have, with BMP-2s. Soviet jets have been seen over the border.',
    us: L({ M577: 1, M1: 3, M60: 2, M3: 2, ITV: 2, DRAG: 2, INF: 3, M106: 1, M163: 1, AH1: 1, M35: 1 }), suStrikes: ['SU25'],
    su: L({ 'BRDM@1': 3, 'T72@1': 6, 'BMP@1': 5, 'BMPK@1': 1, 'S2S1@1': 2, 'ZSU@1': 1, 'T80@3': 4, 'BMP2@3': 3, 'ATGM@4': 2, 'URAL@4': 1, 'MI24@4': 2, 'BM21@4': 1, 'T80@6': 4, 'BMP2@6': 3, 'ZSU@6': 1 }), hardAdd: L({ 'T80@6': 2, 'BMP2@6': 2 }) },
  5: { intel: 'T-64s that fire missiles through their guns are covering the bridge, behind mines and roadblocks. Gunships are on call.',
    us: L({ M577: 1, M1: 4, M60: 3, M3: 2, INF: 5, M106: 2, M163: 1, AH1: 1, A10: 1, M35: 2 }), suStrikes: [],
    su: L({ 'T64@0': 4, 'T72@0': 3, 'BMP2@0': 2, 'BMP@0': 3, 'ATGM@0': 1, 'BRDM@0': 1, 'S2S1@0': 1, 'BM21@0': 1, 'ZSU@0': 1, 'URAL@0': 1, 'MI24@3': 1, 'T64@6': 5, 'BMP@6': 5 }), hardAdd: L({ 'T80@5': 2, 'BMP2@5': 2 }) },
  6: { intel: 'A supply convoy with a light escort in front, and tanks closing up behind it.',
    us: L({ M577: 1, M1: 3, M60: 2, DRAG: 3, ITV: 2, M3: 2, INF: 1, M106: 1, A10: 1, M163: 1, M35: 1 }), suStrikes: [],
    su: L({ 'BRDM@1': 2, 'T55@1': 4, 'BTR@1': 4, 'URAL@1': 3, 'BMPK@1': 1, 'ZSU@1': 1, 'BM21@3': 1, 'T64@3': 4, 'BMP@3': 4, 'URAL@3': 3, 'MI24@4': 1, 'T80@4': 6, 'BMP2@4': 2, 'T72@5': 2 }), hardAdd: L({ 'T80@4': 2, 'BMP2@4': 1, 'URAL@5': 1 }) },
  7: { intel: 'Tanks are lined up on the autobahn, and T-80s are behind them. BMPs can swim the river anywhere. Tanks need the bridge or a ford.',
    us: L({ M577: 1, M1: 4, M60: 4, M3: 2, ITV: 2, DRAG: 2, INF: 5, M106: 1, M163: 1, A10: 1, M35: 2 }), suStrikes: [],
    su: L({ 'BRDM@1': 3, 'T72@1': 7, 'BMP@1': 6, 'BMPK@1': 1, 'S2S1@1': 2, 'ZSU@1': 1, 'URAL@1': 1, 'BMP2@3': 4, 'T80@3': 3, 'MI24@3': 2, 'ATGM@4': 1, 'BTR@4': 3, 'BM21@5': 1, 'T72@5': 3, 'BMP@6': 3, 'T80@7': 3 }), hardAdd: L({ 'T80@5': 2, 'BMP2@5': 2 }) },
  8: { intel: 'A supply convoy with a light escort in front, and tanks closing up behind it.', us: L({ M577: 1, M1: 3, M60: 2, DRAG: 3, ITV: 2, M3: 2, INF: 1, M106: 1, A10: 1, M163: 1, M35: 1 }), suStrikes: [],
    su: L({ 'BRDM@1': 2, 'T55@1': 4, 'BTR@1': 4, 'URAL@1': 3, 'BMPK@1': 1, 'ZSU@1': 1, 'BM21@3': 1, 'T64@3': 4, 'BMP@3': 4, 'URAL@3': 3, 'MI24@4': 1, 'T80@4': 2, 'BMP2@4': 2, 'T72@5': 1 }), hardAdd: L({ 'T80@4': 2, 'BMP2@4': 1, 'URAL@5': 1 }) },
  9: { intel: 'A long column of tanks and infantry carriers, close together. Shilka guns ride with them.', us: L({ M577: 1, M1: 3, M60: 2, ITV: 2, DRAG: 3, M3: 2, INF: 1, M106: 1, M163: 1, M35: 1, A10: 1 }), suStrikes: [],
    su: L({ 'BRDM@1': 2, 'T72@1': 6, 'BMP@1': 4, 'ZSU@1': 1, 'BMPK@1': 1, 'BTR@1': 2, 'T64@3': 4, 'BMP@3': 4, 'ATGM@3': 2, 'URAL@3': 2, 'BTR@4': 3, 'T55@4': 4, 'URAL@4': 1, 'MI24@4': 1 }), hardAdd: L({ 'T64@5': 2, 'BMP@5': 1 }) },
  10: { intel: 'New T-80s with a lot of infantry in BMP-2s, coming down both banks. Soviet jets have been seen over the border.', us: L({ M577: 1, M1: 3, M60: 2, M3: 2, ITV: 1, DRAG: 2, INF: 5, M106: 1, M163: 1, AH1: 1, M35: 1 }), suStrikes: ['SU25'],
    su: L({ 'BRDM@1': 3, 'T72@1': 5, 'BMP@1': 5, 'BMPK@1': 1, 'S2S1@1': 2, 'ZSU@1': 1, 'T80@3': 3, 'BMP2@3': 2, 'ATGM@4': 1, 'URAL@4': 1, 'MI24@4': 1, 'BM21@4': 1, 'T80@6': 1, 'BMP2@6': 2, 'ZSU@6': 1 }), hardAdd: L({ 'T80@6': 2, 'BMP2@6': 2 }) },
  11: { intel: 'Infantry in the houses with missiles, and a few tanks at the bridges. The roads are mined. Expect rockets once they spot you.', us: L({ M577: 1, M1: 3, M60: 4, M3: 2, ITV: 1, INF: 5, M106: 2, A10: 1, M35: 2 }), suStrikes: [],
    su: L({ 'T72@0': 3, 'T55@0': 2, 'BMP@0': 5, 'BMP2@0': 1, 'ATGM@0': 2, 'BRDM@0': 1, 'BM21@0': 1, 'ZSU@0': 1, 'URAL@0': 1, 'T64@6': 2, 'BMP@6': 3, 'URAL@6': 1 }), hardAdd: L({ 'T64@4': 2, 'BMP@4': 2 }) },
  12: { intel: 'T-64s and infantry are dug in behind the wall, with mines on the way there. Gunships are on call.', us: L({ M577: 1, M1: 4, M60: 3, M3: 2, INF: 5, M106: 2, M163: 1, AH1: 1, A10: 1, M35: 2 }), suStrikes: [],
    su: L({ 'T64@0': 3, 'T72@0': 2, 'BMP2@0': 2, 'BMP@0': 3, 'ATGM@0': 1, 'BRDM@0': 1, 'S2S1@0': 1, 'BM21@0': 1, 'ZSU@0': 1, 'URAL@0': 1, 'MI24@3': 1, 'T64@6': 2, 'BMP@6': 3 }), hardAdd: L({ 'T80@5': 2, 'BMP2@5': 2 }) },
  13: { intel: 'Infantry in BMPs and T-72s. The woods and the fog hide them until they are close. Jets cannot fly in the fog.', us: L({ M577: 1, M60: 2, M3: 1, INF: 5, DRAG: 2, M106: 1, M35: 1 }), suStrikes: [],
    su: L({ 'BRDM@1': 2, 'BMP@1': 6, 'T72@1': 4, 'BMPK@1': 1, 'S2S1@1': 2, 'ATGM@1': 1, 'BTR@2': 3, 'T72@3': 2, 'BMP2@3': 3, 'T64@5': 2, 'BMP@5': 2 }), hardAdd: L({ 'BMP2@5': 2 }) },
  14: { intel: 'Infantry around the tower and tanks on the ski slope. The forest road is blocked and mined.', us: L({ M577: 1, M1: 2, M60: 2, M3: 1, INF: 4, M2: 1, M106: 1, M35: 1 }), budget: 115, suStrikes: [],
    su: L({ 'BMP@0': 4, 'BTR@0': 1, 'T72@0': 2, 'ATGM@0': 1, 'BRDM@0': 1, 'URAL@0': 1, 'BMP@4': 1, 'T72@4': 1 }), hardAdd: L({ 'T64@4': 1, 'BMP2@4': 1 }) },
  15: { intel: 'A full regiment. T-72s come first, T-80s follow around turn 4, and more come later. Expect jets and gunships.',
    us: L({ M577: 1, M1: 4, M60: 4, M3: 2, ITV: 2, DRAG: 2, INF: 5, M106: 2, M163: 1, AH1: 1, A10: 1, M35: 3 }), budget: 260, suStrikes: ['SU25'],
    su: L({ 'BRDM@1': 3, 'T72@1': 10, 'BMP@1': 8, 'BMPK@1': 1, 'S2S1@1': 2, 'ZSU@1': 1, 'URAL@1': 1, 'T80@4': 6, 'BMP2@4': 6, 'ATGM@5': 2, 'MI24@5': 2, 'BM21@5': 1, 'URAL@5': 1, 'T80@8': 6, 'BTR@8': 5, 'ZSU@8': 1, 'T64@11': 5, 'BMP@11': 5 }), hardAdd: L({ 'T80@9': 3, 'BMP2@9': 2 }) },
  16: { intel: 'Infantry in every town, tanks between them, mines on the roads and rocket launchers behind. T-64s are on their way.',
    us: L({ M577: 1, M1: 6, M60: 5, M3: 3, ITV: 2, INF: 5, M2: 3, M106: 2, M163: 1, AH1: 1, A10: 2, M35: 3 }), suStrikes: ['SU25'],
    su: L({ 'T72@0': 5, 'T55@0': 4, 'BMP@0': 8, 'BMP2@0': 2, 'ATGM@0': 3, 'BRDM@0': 2, 'S2S1@0': 1, 'BM21@0': 1, 'ZSU@0': 2, 'URAL@0': 1, 'T64@6': 5, 'BMP@6': 5, 'URAL@6': 1, 'T80@10': 3, 'BMP2@10': 3 }), hardAdd: L({ 'T80@10': 3, 'BMP2@10': 2 }) },
  17: { intel: 'A tank regiment is coming down the autobahn behind you. The bridge is open, for now. There are two fords.',
    us: L({ M577: 1, M1: 3, M60: 3, M3: 3, ITV: 2, INF: 3, M106: 1, M163: 1, A10: 1, M35: 3 }), suStrikes: [],
    su: L({ 'BRDM@1': 3, 'T72@1': 7, 'BMP@1': 5, 'BMPK@1': 1, 'ZSU@1': 1, 'T80@2': 6, 'BMP2@2': 4, 'MI24@3': 2, 'S2S1@2': 1, 'T72@4': 4, 'BMP@4': 3 }), hardAdd: L({ 'T80@3': 2, 'BMP2@3': 1 }) },
  18: { intel: 'T-72s with a lot of infantry, on both sides of the river. In the streets they will be on you before you see them.',
    us: L({ M577: 1, M1: 2, M60: 2, M3: 1, INF: 6, DRAG: 1, M106: 1, M163: 1, M35: 1 }), budget: 170, suStrikes: [],
    su: L({ 'BRDM@1': 2, 'BMP@1': 7, 'T72@1': 7, 'BMPK@1': 1, 'S2S1@1': 2, 'BTR@2': 5, 'T72@2': 3, 'BMP2@2': 4, 'ZSU@2': 1, 'T64@4': 4, 'BMP@4': 4 }), hardAdd: L({ 'T80@6': 2, 'BMP2@6': 2 }) },
  19: { intel: 'Infantry with missiles in the houses and tanks at the crossings. The streets are mined. More are on the way from the north.',
    us: L({ M577: 1, M1: 4, M60: 3, M3: 2, INF: 5, M2: 1, M106: 2, M163: 1, A10: 1, M35: 1 }), suStrikes: [],
    su: L({ 'BMP@0': 5, 'BTR@0': 2, 'T72@0': 3, 'T55@0': 2, 'ATGM@0': 1, 'BRDM@0': 1, 'ZSU@0': 1, 'URAL@0': 1, 'T64@5': 2, 'BMP@5': 2 }), hardAdd: L({ 'T64@5': 2, 'BMP2@5': 2 }) },
  20: { intel: 'Landing ships with T-55s, hovercraft, and infantry in BTRs that swim ashore. T-72s are on the later ships. A sign over each beach shows where and when.',
    us: L({ M577: 1, CENT: 3, M41: 1, TOW: 2, INF: 5, M106: 2, M35: 1, BOAT: 1 }), suStrikes: [],
    su: L({ 'BTR@1': 3, 'MI24@3': 1, 'MI24@6': 1 }), hardAdd: L({ 'BTR@1': 2 }) },
  21: { intel: 'Naval infantry with T-55s in the houses to the west. T-72s are on the ships behind them. A ferry full of tanks is waiting for the harbor.',
    us: L({ M577: 1, CENT: 4, M41: 1, TOW: 2, INF: 7, M106: 2, M35: 1, BOAT: 1 }), suStrikes: [],
    su: L({ 'T55N@1': 2, 'BTR@1': 5, 'BRDM@1': 1, 'BMPK@1': 1, 'S2S1@1': 1, 'MI24@3': 1, 'ZSU@1': 1, 'MI24@6': 1 }), hardAdd: L({ 'BTR@1': 2, 'T55N@1': 1 }) },
  22: { intel: 'Naval infantry in the houses, T-55s and T-72s behind them, mines on the roads. A ferry with more tanks is on its way to the harbor.',
    us: L({ M577: 1, CENT: 7, M41: 2, TOW: 1, INF: 6, M106: 2, M35: 2, BOAT: 1 }), suStrikes: [],
    su: L({ 'BTR@0': 6, 'T55N@0': 3, 'T72@0': 2, 'BMPK@0': 1, 'S2S1@0': 1, 'ZSU@0': 1, 'BRDM@0': 1, 'ATGM@0': 1, 'MI24@4': 1, 'BMP@0': 1 }), hardAdd: L({ 'BTR@0': 2, 'T72@0': 1 }) },
  24: { intel: 'T-55s and infantry in MT-LBs on the coast road, with howitzers behind them. Aircraft have seen tracks in the snow on the road from Finland.',
    us: L({ M577: 1, NLEO: 4, NM116: 2, TOW: 2, INF: 6, M106: 2, BV: 2 }), suStrikes: [],
    su: L({ 'BRDM@1': 2, 'T55N@1': 5, 'MTLB@1': 5, 'BMPK@1': 1, 'S2S1@1': 2, 'ZSU@1': 1, 'T72@3': 4, 'BMP@3': 4, 'BM21@4': 1, 'MTLB@6': 4, 'T55N@6': 4 }), hardAdd: L({ 'T72@4': 3, 'BMP@4': 2, 'MI24@5': 1, 'T72@7': 3, 'BMP@7': 2 }) },
  25: { intel: 'Paratroopers with BMD carriers. No tanks, but plenty of missiles, and mines around the airfield. More transport planes were seen over Finland.',
    us: L({ M577: 1, NLEO: 5, NM116: 2, TOW: 1, INF: 7, M106: 2, BV: 2, F16: 1 }), suStrikes: [],
    su: L({ 'VDV@0': 4, 'BMD@0': 4, 'BRDM@0': 1, 'BMPK@0': 1, 'BMD@6': 3 }), hardAdd: L({ 'BMD@0': 2, 'VDV@0': 1, 'MI24@4': 1 }) },
  26: { intel: 'Scouts in front, then T-72s, infantry carriers and trucks, close together on the shore road. Shilka guns ride with them.',
    us: L({ M577: 1, NLEO: 4, NM116: 2, TOW: 3, INF: 4, M106: 2, M60M: 1, BV: 1, F16: 1 }), suStrikes: [],
    su: L({ 'BRDM@1': 2, 'T72@1': 5, 'MTLB@1': 3, 'ZSU@1': 1, 'BMPK@1': 1, 'BMP@2': 4, 'T72@3': 4, 'URAL@3': 2, 'MTLB@4': 3, 'T55N@4': 2, 'BM21@4': 1, 'URAL@5': 1 }), hardAdd: L({ 'BMP@4': 1 }) },
  27: { intel: 'Everything that got through the valley: T-72s, BMPs and rocket trucks. Transport planes are waiting for a break in the clouds.',
    us: L({ M577: 1, NLEO: 3, NM116: 2, TOW: 2, INF: 5, MAR: 1, M60M: 1, M106: 2, BV: 2, F16: 1 }), budget: 150, suStrikes: [],
    su: L({ 'BRDM@1': 2, 'T72@1': 6, 'BMP@1': 6, 'MTLB@1': 2, 'BMPK@1': 1, 'S2S1@1': 2, 'ZSU@1': 1, 'T72@2': 3, 'BMP@2': 3, 'BM21@3': 3, 'MI24@4': 3, 'T72@4': 4, 'MTLB@4': 4, 'T72@6': 4, 'BMP@6': 4 }), hardAdd: L({ 'T72@7': 3, 'BMP@7': 2, 'MI24@2': 2, 'BM21@2': 2 }) },
  29: { intel: 'A tank and gun truck escort, then the fuel. More of it follows a few turns behind. Helicopters are never far away.',
    us: L({ SFHQ: 1, SF: 3, MUJ: 5, DRAG: 2, TOW: 1, STNG: 2, DSHK: 2, MORT: 1, MULE: 2 }), suStrikes: [],
    su: L({ 'BRDM@1': 1, 'T62@1': 2, 'ZU23@1': 1, 'BTR70@1': 2, 'FUEL@1': 4, 'BTR70@2': 1, 'FUEL@4': 4, 'T62@4': 1, 'ZU23@4': 1, 'BTR70@4': 2 }), hardAdd: L({ 'T62@1': 1, 'BTR70@4': 1 }) },
  30: { intel: 'Abrams and M60 tanks above the river, missile carriers behind them, infantry in both villages. Gunships are close.',
    us: L({ BMPK: 1, T80: 1, T72: 6, BMP2: 2, BMP: 5, BRDM: 2, ATGM: 1, S2S1: 2, ZSU: 1, URAL: 2, SU25: 1 }), suStrikes: ['A10'],
    su: L({ 'M1@0': 2, 'M60@0': 3, 'M3@0': 2, 'ITV@0': 2, 'INF@0': 4, 'DRAG@0': 1, 'M106@0': 1, 'M163@0': 1, 'M577@0': 1, 'M35@0': 1, 'M1@6': 2, 'M2@6': 2, 'AH1@5': 1 }), hardAdd: L({ 'M1@6': 1, 'M2@8': 2 }) },
  32: { intel: 'Infantry with missiles in the houses, a few tanks at the crossings and on the town hall hill. Mines in the streets. Abrams tanks are on their way from the south.',
    us: L({ BMPK: 1, T80: 1, T72: 6, BMP2: 2, BMP: 6, BRDM: 1, S2S1: 2, ZSU: 1, URAL: 2, SU25: 1 }), suStrikes: [],
    su: L({ 'INF@0': 5, 'M60@0': 2, 'M1@0': 1, 'ITV@0': 1, 'M3@0': 1, 'M106@0': 1, 'M163@0': 1, 'M577@0': 1, 'M35@0': 1, 'M1@7': 1, 'M2@7': 2 }), hardAdd: L({ 'M1@7': 1, 'INF@0': 1 }) },
  33: { intel: 'Infantry around the tower, Dragon missiles at the edge of the woods, tanks on the ski slope. Help for them comes up the forest road.',
    us: L({ BMPK: 1, T72: 3, BMP2: 2, BMP: 4, BRDM: 1, S2S1: 1, URAL: 1 }), budget: 100, suStrikes: [],
    su: L({ 'INF@0': 3, 'DRAG@0': 1, 'M60@0': 1, 'M106@0': 1, 'M35@0': 1, 'M1@6': 1, 'M2@6': 1 }), hardAdd: L({ 'M1@6': 1 }) },
  34: { intel: 'Abrams tanks in front, M60s and Bradleys behind them. A second wave around turn 5. Expect A-10s and Cobras.',
    us: L({ BMPK: 1, T80: 3, T72: 5, T64: 2, BMP2: 2, BMP: 5, BRDM: 1, ATGM: 2, S2S1: 2, ZSU: 2, URAL: 2 }), suStrikes: ['A10'],
    su: L({ 'M3@1': 1, 'M1@1': 4, 'M60@1': 4, 'INF@1': 4, 'M2@1': 2, 'M106@1': 1, 'M577@1': 1, 'M163@1': 1, 'M35@1': 1, 'M1@5': 3, 'M2@5': 3, 'AH1@5': 1, 'M60@8': 2, 'INF@8': 2 }), hardAdd: L({ 'M1@8': 2, 'M2@8': 2 }) },
  31: { intel: 'T-64s and infantry carriers coming out of the fog. T-80s behind them.',
    us: L({ UKHQ: 1, CHAL: 3, CHIEF: 2, SCIM: 1, STRIK: 2, UKINF: 4, MILAN: 2, UKMOR: 1, RAP: 1, LYNX: 1, BED: 2 }), suStrikes: [],
    su: L({ 'BRDM@2': 2, 'T64@1': 5, 'BMP@1': 4, 'BMPK@1': 1, 'S2S1@1': 1, 'ZSU@1': 1, 'T64@3': 4, 'BMP2@3': 3, 'MI24@4': 1, 'T80@6': 3, 'BMP2@6': 2 }) },
};
/* THE CORE FORCE (the owner, 24 Dec: "more honest about what you can customize"): the platoons your commander gives you, about two thirds of the points.
   The rest of the points buy attachments; the screen starts empty. us above = a full suggested force, for the computer and the campaign's strength sum. HQ always comes along. */
const CORES = {
  1: L({ M1: 2, M60: 2, M3: 1, ITV: 1, DRAG: 1, INF: 3, M106: 1, M35: 2 }),
  2: L({ M1: 2, M60: 3, M3: 2, ITV: 1, INF: 3, M106: 1, M35: 2 }),
  3: L({ M1: 2, M60: 1, ITV: 1, DRAG: 2, M3: 2, INF: 1, M106: 1, M35: 1 }),
  4: L({ M1: 2, M60: 1, M3: 2, ITV: 1, DRAG: 1, INF: 3, M106: 1, M35: 1 }),
  5: L({ M1: 3, M60: 2, M3: 2, INF: 4, M106: 1, M35: 2 }),
  6: L({ M1: 2, M60: 1, DRAG: 2, ITV: 1, M3: 2, INF: 1, M106: 1, M35: 1 }),
  7: L({ M1: 3, M60: 3, M3: 1, ITV: 1, DRAG: 1, INF: 4, M106: 1, M35: 2 }),
  8: L({ M1: 2, M60: 1, DRAG: 2, ITV: 1, M3: 2, INF: 1, M106: 1, M35: 1 }),
  9: L({ M1: 2, M60: 1, ITV: 1, DRAG: 2, M3: 2, INF: 1, M106: 1, M35: 1 }),
  10: L({ M1: 2, M60: 2, M3: 2, DRAG: 1, INF: 4, M106: 1, M35: 1 }),
  11: L({ M1: 2, M60: 3, M3: 2, INF: 4, M106: 1, M35: 2 }),
  12: L({ M1: 3, M60: 2, M3: 2, INF: 4, M106: 1, M35: 2 }),
  13: L({ M60: 1, M3: 1, INF: 3, DRAG: 1, M106: 1, M35: 1 }),
  14: L({ M1: 1, M60: 1, M3: 1, INF: 3, M106: 1, M35: 1 }),
  15: L({ M1: 3, M60: 3, M3: 2, ITV: 1, DRAG: 1, INF: 4, M106: 1, M35: 3 }),
  16: L({ M1: 5, M60: 4, M3: 2, ITV: 1, INF: 3, M2: 2, M106: 1, A10: 1, M35: 3 }),
  17: L({ M1: 2, M60: 2, M3: 3, ITV: 1, INF: 2, M106: 1, M35: 3 }),
  18: L({ M1: 1, M60: 1, M3: 1, INF: 5, M106: 1, M35: 1 }),
  19: L({ M1: 3, M60: 2, M3: 2, INF: 4, M106: 1, M35: 1 }),
  20: L({ CENT: 2, M41: 1, TOW: 1, INF: 4, M106: 1, M35: 1 }),
  21: L({ CENT: 3, M41: 1, TOW: 1, INF: 5, M106: 1, M35: 1 }),
  22: L({ CENT: 5, M41: 2, TOW: 1, INF: 3, M106: 1, M35: 2 }),
  24: L({ NLEO: 3, NM116: 1, TOW: 1, INF: 4, M106: 1, BV: 2 }),
  25: L({ NLEO: 3, NM116: 1, TOW: 1, INF: 5, M106: 1, BV: 2 }),
  26: L({ NLEO: 3, NM116: 2, TOW: 2, INF: 3, M106: 1, BV: 1 }),
  27: L({ NLEO: 3, NM116: 2, TOW: 1, INF: 4, M106: 1, BV: 2 }),
  30: L({ T72: 5, BMP2: 1, BMP: 4, BRDM: 1, S2S1: 1, ZSU: 1, URAL: 2 }),
  32: L({ T72: 4, BMP2: 1, BMP: 5, S2S1: 1, ZSU: 1, URAL: 1 }),
  33: L({ T72: 2, BMP2: 1, BMP: 3, URAL: 1 }),
  34: L({ T80: 2, T72: 4, T64: 1, BMP2: 1, BMP: 4, ATGM: 1, S2S1: 1, ZSU: 1, URAL: 2 }),
  29: L({ SF: 2, MUJ: 4, DRAG: 1, STNG: 1, DSHK: 1, MORT: 1, MULE: 1 }),
  31: L({ CHAL: 2, CHIEF: 2, SCIM: 1, STRIK: 1, UKINF: 3, MILAN: 1, UKMOR: 1, BED: 2 }),
};
/* M.foe = [easy, normal, hard]: how many of the Soviets in ROSTERS come (hardAdd included on Hard). Measured on 25 Dec with FIT in tools/balance.mjs: the computer playing both sides, the player's points spent at random.
   Targets: 90% wins on Easy, 60% on Normal, 40% on Hard. Change a mission, a price or a unit, and these have to be measured again. */
const STRENGTH = {
  1: [0.71, 0.84, 0.8], 2: [1.26, 1.33, 1.17], 3: [1.21, 1.12, 1.06], 4: [0.88, 0.97, 0.95], 5: [1.24, 1.13, 0.9], 6: [0.95, 0.95, 0.93],
  7: [0.93, 0.98, 0.91], 8: [1.24, 1.28, 1.08], 9: [1.09, 1.16, 1.11], 10: [0.83, 0.9, 0.82], 11: [1.36, 1.53, 1.18], 12: [1.11, 1.25, 1.11],
  13: [0.81, 0.93, 1.03], 14: [0.72, 1.29, 1.54], 15: [0.85, 0.85, 0.81], 16: [0.98, 0.99, 0.89], 17: [1.49, 1.43, 1.7], 18: [0.6, 0.78, 1],
  19: [1.5, 2.43, 2.06], 20: [1.2, 0.84, 0.85], 21: [1.26, 1.11, 0.78], 22: [0.72, 0.98, 0.71], 24: [0.59, 0.63, 0.52], 25: [1.6, 1.7, 1.13],
  26: [0.94, 1.07, 1.07], 27: [0.37, 0.62, 0.57],
  30: [0.78, 0.88, 0.8],  32: [0.8, 0.94, 0.92], 33: [0.62, 1.0, 1.0], 34: [0.85, 0.9, 0.83],  31: [0.95, 1.01, 1.0],
};
/* The tutorial (rebuilt 31 Dec). Played by the script in tools/tutorial_rules.js.
   us: [type, row, column]. go: the hex each platoon is sent to, by turn. su: where each platoon starts and the way it drives in that turn's Soviet move, or 'fire' (at the infantry). */
MISSIONS.push({ id: 28, map: 'moedlareuth', type: 'tutorial', turns: 4, title: 'The last quiet morning', short: 'Tutorial', where: 'Mödlareuth',
  brief: 'A border patrol, and your first battle. It shows you each order as you need it, in four turns.',
  roles: { US: 'defend', SU: 'attack' }, owner: 'US', objectives: [{ name: 'Crossroads', pts: 100, hexes: [[3, 7], [2, 7], [2, 8]] }], us: [['M3'], ['M1'], ['INF'], ['ITV'], ['M577'], ['M35']], su: [],
  hello: [
    { from: 'Your job', title: 'Hold the crossroads', text: 'You win if they are yours after turn 4. Blue is yours, red is theirs.', at: [3, 7], signs: [], options: [{ label: 'Next' }] },
    { from: 'The danger', title: 'They will come over the border', text: 'Tanks and infantry, from the north. You can’t see them yet.', at: [4, 7], signs: [['Your platoons', 8, 4], ['Border fence', 2, 4], ['They come from here', -3, 9, 1]], options: [{ label: 'Next' }] },
    { from: 'Your first move', title: 'Send your scouts', text: 'You move every platoon yourself. The box at the top says what to tap.', at: [6, 6], signs: [], options: [{ label: 'Start' }] }],
  tut: { us: [['M3', 9, 6], ['M1', 9, 4], ['INF', 7, 7], ['ITV', 8, 8], ['M577', 10, 6], ['M35', 12, 9]],
    go: { 1: { M3: [6, 5] }, 2: { M1: [5, 3] }, 3: { M35: [9, 8] }, 4: { INF: [3, 7] } },
    su: [{ type: 'T72', at: [-4, 9], 1: [[-3, 9], [-1, 8], [3, 8]], 2: 'fire', 3: [[5, 9]] }, { type: 'BMP', at: [1, 6], 1: [[2, 6]], 2: [[2, 7]] }] } });
for (const M of MISSIONS) Object.assign(M, ROSTERS[M.id], CORES[M.id] && { core: CORES[M.id] }, STRENGTH[M.id] && { foe: STRENGTH[M.id] }, MISSION_EVENTS[M.id]);      // events and side objectives: tools/events.js
const MISSION_1 = MISSIONS[0];
/* The sea battle in the hours before "The beach at Faxe" (23 Dec). Its rules are not in this file but in tools/naval_rules.js: 1 hex = 2 km, 1 turn = 10 minutes.
   boats: [row, column, name, number]. hunt: the coast each half of their missile boats searches. */
MISSIONS.push({ id: 23, map: 'faxebay', type: 'naval', turns: 12, nation: 'DK', title: 'The battle in Faxe Bay', short: 'Sea battle', where: 'Faxe Bay',
  brief: 'A Soviet landing fleet is on its way to Faxe. You command six Danish missile boats, hidden under the cliffs of Stevns and Møn. Sink three of the nine landing ships and the landing fails.',
  intel: 'Nine landing ships, with frigates and missile boats around them.', objectives: [], us: [], su: [],
  naval: {
    beach: [12, -5],
    boats: [[-2, 7, 'Hammer', 'P542'], [0, 5, 'Suenson', 'P548'], [3, 5, 'Willemoes', 'P549'], [2, -8, 'Bille', 'P540'], [4, -7, 'Bredal', 'P541'], [6, -6, 'Sehested', 'P547']],
    ships: [[-12, -3], [-12, 0], [-12, 3], [-13, -2], [-13, 1], [-13, 4], [-14, -3], [-14, 0], [-14, 3]],
    fleet: {
      easy: { skill: 1.05, frigates: [[-12, 1]], osas: [[-10, -3], [-10, 3]] },
      normal: { skill: 1.25, frigates: [[-12, -1], [-13, 2]], osas: [[-10, -4], [-10, 4], [-11, -1], [-11, 2], [-10, 0]] },
      hard: { skill: 1.3, frigates: [[-12, -1], [-12, 2], [-13, 0]], osas: [[-10, -4], [-10, 4], [-11, -1], [-11, 2], [-10, 0]] },
    },
    hunt: [[[-4, -9], [0, -9], [2, -7], [4, -6], [7, -5]], [[-5, 8], [-2, 6], [0, 4], [3, 4], [6, 4]]],
  } });
