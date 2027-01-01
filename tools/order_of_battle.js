/* ============================================================
   ORDER OF BATTLE: every platoon gets a name from a unit that could really have fought around Hof in 1985 (the owner, 21 Dec).
   The regiments and battalions are real and were stationed where the notes say; which company met whom is our invention.
   US   2nd Armored Cavalry Regiment held this border: 2nd Squadron (Bamberg) ran the Hof border camp (usarmygermany.com).
        Behind it 3rd Brigade, 1st Armored Division, also Bamberg: 3-35 Armor (M60A3) and 1-54 Infantry (M113).
        A cavalry troop had two scout platoons (1st, 3rd) and two tank platoons (2nd, 4th); the squadron's tank company was H.
   SU   8th Guards Army, Weimar: 79th Guards Tank Division (Jena), mostly T-64s with a few T-80s in the late 1980s;
        57th Guards Motor Rifle Division (Naumburg); 336th Helicopter Regiment (Nohra); 943rd Anti-Tank Battalion (Altenburg).
        T-72s did not serve with the Soviet army in East Germany. They came from Czechoslovakia: 15th Guards Tank Division, Milovice, had 282 in 1985 (CIA).
   BW   Leopards: Panzerbataillon 104, Pfreimd, Panzerbrigade 12 (Amberg). Real since 1981; which Leopard it had in 1985 is not known to us, a Leopard 1 is drawn.
        Bradleys: 1-15 Infantry of the 3rd Infantry Division is listed with M2s in the late 1980s; that it had them in the autumn of 1985 is our guess.
   DDR  T-55s: Panzerregiment 4 "August Bebel", Gotha, 4th Motor Rifle Division.
   Sources: en.wikipedia.org 8th Guards Combined Arms Army, 15th Guards Tank Division; de-academic.com 4. MSD (NVA).
   ============================================================ */
const OOB = (() => {
  const TH = ['', '1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th'], th = (n) => TH[n] || n + 'th';
  const CAV = '2nd Squadron, 2nd Armored Cavalry', TANK = '3rd Battalion, 35th Armor', RIFLE = '1st Battalion, 54th Infantry';
  const plt = (n, co) => `${th(n)} Plt, ${co}`;
  // i counts from 0 within one type and side -> [name on the map, the unit it belongs to]
  const three = (cos, unit) => (i) => [plt(i % 3 + 1, cos[Math.floor(i / 3) % cos.length]), unit];
  const US = {
    M577: () => ['Squadron HQ', CAV],
    M1: (i) => i < 3 ? [plt(i + 1, 'H Company'), CAV] : [plt((i - 3) % 2 ? 4 : 2, ['E', 'F', 'G'][Math.floor((i - 3) / 2) % 3] + ' Troop'), CAV],
    M3: (i) => [plt(i % 2 ? 3 : 1, ['E', 'F', 'G'][Math.floor(i / 2) % 3] + ' Troop'), CAV],
    M106: (i) => [`Mortars, ${['E', 'F', 'G'][i % 3]} Troop`, CAV],
    M60: three(['B Company', 'C Company', 'D Company', 'A Company'], TANK),
    INF: three(['A Company', 'B Company', 'C Company', 'D Company'], RIFLE),
    ITV: three(['E Company'], RIFLE),
    M2: three(['A Company', 'B Company', 'C Company'], '1st Battalion, 15th Infantry, 3rd Infantry Division'),
    LEO: (i) => [`${i % 3 + 1}. Zug, ${2 + Math.floor(i / 3)}. Kompanie`, 'West German Panzerbataillon 104, Pfreimd'],
    DDR: (i) => [`${th(i + 1)} Plt, Wendt`, 'Colonel Wendt’s East German regiment'],
    DRAG: (i) => [`Dragons, ${['A', 'B', 'C', 'D'][i % 4]} Company`, RIFLE],
    ENG: (i) => [plt(i % 3 + 1, 'B Company'), '16th Engineer Battalion, 1st Armored Division'],
    M163: (i) => [`${th(i + 1)} Vulcan Section`, '2nd Armored Cavalry Regiment'],
    AH1: (i) => [`${th(i + 1)} Cobra Section`, '4th Squadron, 2nd Armored Cavalry'],
    M35: (i) => [`${th(i + 1)} Truck Section`, 'Support Squadron, 2nd Armored Cavalry'],
  };
  const G79 = '79th Guards Tank Division', co = (first, unit) => (i) => [plt(i % 3 + 1, th(first + Math.floor(i / 3)) + ' Co'), unit], sec = (n, unit) => (i) => [`${th(i + 1)} ${n}`, unit];
  const SU = {
    BRDM: co(1, `Recon Battalion, ${G79}`),
    T80: co(1, `211th Guards Tank Regiment, ${G79}`),
    T64: co(4, `17th Guards Tank Regiment, ${G79}`),
    T72: co(1, '239th Guards Tank Regiment, 15th Guards Tank Division'),
    T55: co(1, 'East German Panzerregiment 4 "August Bebel"'),
    BMP: co(1, `247th Guards Motor Rifle Regiment, ${G79}`),
    BMP2: co(7, `247th Guards Motor Rifle Regiment, ${G79}`),
    BTR: co(1, '174th Guards Motor Rifle Regiment, 57th Guards Motor Rifle Division'),
    ATGM: sec('Missile Plt', '943rd Anti-Tank Battalion'),
    VDV: co(1, '35th Guards Air Assault Brigade, Cottbus'),
    S2S1: sec('Howitzer Plt', `247th Guards Motor Rifle Regiment, ${G79}`),
    BM21: sec('Rocket Section', `Rocket Battalion, ${G79}`),
    ZSU: sec('Shilka Section', `247th Guards Motor Rifle Regiment, ${G79}`),
    MI24: sec('Hind Section', '336th Helicopter Regiment'),
    URAL: sec('Truck Section', '116th Supply Brigade'),
    BMPK: () => ['Battalion HQ', `247th Guards Motor Rifle Regiment, ${G79}`],
  };
  /* Denmark: the army on Zealand in 1989 (en.wikipedia.org, Structure of the Danish Armed Forces in 1989): 2nd Zealand Brigade and the scouts of the Guard Hussars.
     Soviet side: 336th Guards Naval Infantry Brigade, Baltiysk (en.wikipedia.org). Its battalion numbers in 1985 are not known to us, so they are left out. */
  const ZLR = '2nd Battalion, Zealand Life Regiment', DLR = '1st Battalion, Danish Life Regiment', NAV = '336th Guards Naval Infantry Brigade, Baltiysk';
  const DK = {
    M577: () => ['Battalion HQ', ZLR], CENT: three(['1st Squadron', '2nd Squadron', '3rd Squadron'], ZLR), INF: three(['1st Company', '2nd Company', '3rd Company'], DLR),
    M41: (i) => [plt(i % 3 + 1, 'Recon Squadron'), '3rd Battalion, Guard Hussar Regiment'], TOW: (i) => [`${th(i + 1)} TOW Section`, '2nd Zealand Brigade'], ENG: (i) => [plt(i % 3 + 1, 'Engineers'), '5th Armored Engineer Company, 2nd Zealand Brigade'], M106: (i) => [`${th(i + 1)} Mortar Section`, DLR], M35: (i) => [`${th(i + 1)} Truck Section`, '2nd Zealand Brigade'],
  };
  const SEA = { T55N: co(1, NAV), BTR: co(1, NAV), LST: (i) => [`Ship ${i + 1}`, 'Baltic Fleet'], HOV: (i) => [`Hovercraft ${i + 1}`, 'Baltic Fleet'], FERRY: (i) => [`Ferry ${i + 1}`, 'Taken over by the Baltic Fleet'], S2S1: sec('Howitzer Plt', NAV), BMPK: () => ['Battalion HQ', NAV], URAL: sec('Truck Section', NAV), BRDM: co(1, NAV), ZSU: sec('Shilka Section', NAV), ATGM: sec('Missile Plt', NAV) };
  /* Arctic Norway: Brigade North in the 1980s (en.wikipedia.org, Allied Forces North Norway) and the 4th Marine Amphibious Brigade, whose 2nd Marines trained here in the winter of 1985.
     Soviet side: 6th Army. 131st Motor Rifle Division from Pechenga on the coast road, 54th from Alakurtti by way of Finland. Which tanks they had in 1985 is our guess. */
  const N1 = '1st Armored Infantry Battalion, Brigade North, Setermoen', N2 = '2nd Infantry Battalion, Brigade North, Øverbygd', MARINES = '1st Battalion, 2nd Marines', D131 = '131st Motor Rifle Division, Pechenga', D54 = '54th Motor Rifle Division, Alakurtti', VD76 = '76th Guards Airborne Division, Pskov';
  const NO = {
    M577: () => ['Battalion HQ', N1], NLEO: three(['Tank Squadron'], N1), INF: three(['1st Company', '2nd Company', '3rd Company'], N2), NM116: (i) => [`${th(i + 1)} Light Tank Section`, 'Anti-Tank Company, Brigade North, Setermoen'],
    TOW: (i) => [`${th(i + 1)} TOW Section`, 'Anti-Tank Company, Brigade North, Setermoen'], M106: (i) => [`${th(i + 1)} Mortar Section`, N2], BV: (i) => [`${th(i + 1)} Supply Section`, 'Supply Company, Brigade North, Heggelia'],
    ENG: (i) => [plt(i % 3 + 1, 'Engineers'), 'Engineer Company, Brigade North, Øverbygd'], MAR: three(['A Company', 'B Company', 'C Company'], MARINES), M60M: (i) => [plt(i % 3 + 1, 'Tank Company'), '2nd Tank Battalion, US Marines'], AH1: (i) => [`${th(i + 1)} Cobra Section`, '4th Marine Amphibious Brigade'],
  };
  const ARC = { BRDM: co(1, D131), T55N: co(1, D131), MTLB: co(1, D131), BMPK: () => ['Regiment HQ', D131], S2S1: sec('Howitzer Plt', D131), ZSU: sec('Shilka Section', D131), T72: co(1, '338th Guards Tank Regiment, ' + D54), BMP: co(1, '221st Guards Motor Rifle Regiment, ' + D54), MI24: sec('Hind Section', '88th Helicopter Squadron, Apatity'), VDV: co(1, VD76), BMD: co(4, VD76) };
  /* The Salang road: the team and its fighters are invented. Soviet side: the 108th Motor Rifle Division guarded this road (from memory, not checked against a source); which company met whom is ours. */
  const ODA = 'Captain Cole’s Green Berets', FT = 'Yusuf’s fighters, upper valley', D108 = '108th Motor Rifle Division', word = (l, unit) => (i) => [l[i % l.length] + (i >= l.length ? ' ' + (1 + Math.floor(i / l.length)) : ''), unit];
  const AF = { SFHQ: () => ['Captain Cole', ODA], SF: word(['Harris’s team', 'Mendez’s team', 'Doyle’s team', 'Price’s team'], ODA), DRAG: word(['Dragon team A', 'Dragon team B', 'Dragon team C'], ODA), TOW: word(['TOW team A', 'TOW team B'], ODA), STNG: word(['Stinger team A', 'Stinger team B', 'Stinger team C'], ODA),
    MUJ: word(['Karim’s men', 'Daoud’s men', 'Rahim’s men', 'Sher’s men', 'Nabi’s men'], FT), DSHK: word(['Gul’s machine gun', 'Hakim’s machine gun', 'Zia’s machine gun'], FT), MORT: word(['Aziz’s mortars', 'Omar’s mortars'], FT), MULE: word(['First mule train', 'Second mule train', 'Third mule train'], FT) };
  const S40 = { T62: co(1, D108), BTR70: co(1, D108), BMP2: co(4, D108), BRDM: co(1, D108), ZU23: sec('Gun Truck Section', D108), FUEL: (i) => [`${th(i + 1)} Fuel Section`, 'Supply column from the Soviet border'], URAL: sec('Truck Section', 'Supply column from the Soviet border'), MI24: sec('Hind Section', 'Helicopters from Bagram'), VDV: co(1, 'Paratroopers from Bagram') };
  /* Lüneburg Heath: Fallingbostel had the Royal Hussars and the 2nd Royal Tank Regiment in 1985, Hohne the Queen's Own Hussars (baor-locations.org); 7th Armoured Brigade sat in Soltau. Which of them had Challengers that autumn,
     and the Soviet side (2nd Guards Tank Army came this way in most accounts), is our guess. */
  const B7 = '7th Armoured Brigade, Soltau', D94 = '94th Guards Motor Rifle Division, Schwerin', D16 = '16th Guards Tank Division, Neustrelitz', troop = (l, unit) => (i) => [`${th(i % 3 + 1)} Troop, ${l[Math.floor(i / 3) % l.length]} Squadron`, unit];
  const UK = { DLEO: (i) => [`${'AB'[i % 2]} Squadron`, '41st Armoured Brigade, Seedorf'], UKHQ: () => ['Battlegroup HQ', B7], CHAL: troop(['A', 'B', 'C'], 'Royal Hussars, Fallingbostel'), CHIEF: troop(['A', 'B', 'C'], 'Queen’s Own Hussars, Hohne'), SCIM: (i) => [`Recce Section ${i + 1}`, B7], STRIK: (i) => [`Swingfire Section ${i + 1}`, 'Royal Artillery'], UKINF: three(['A Company', 'B Company', 'C Company'], B7), MILAN: (i) => [`MILAN Section ${i + 1}`, B7],
    UKMOR: (i) => [`Mortar Section ${i + 1}`, B7], RAP: (i) => [`Rapier Section ${i + 1}`, 'Royal Artillery'], LYNX: (i) => [`Lynx Section ${i + 1}`, 'Army Air Corps'], BED: (i) => [`Truck Section ${i + 1}`, 'Royal Corps of Transport'] };
  const GT2 = { BRDM: co(1, D94), T64: co(1, D94), BMP: co(1, D94), BMP2: co(4, D94), BMPK: () => ['Regiment HQ', D94], S2S1: sec('Howitzer Plt', D94), ZSU: sec('Shilka Section', D94), T80: co(1, D16), T72: co(4, D16), BTR: co(7, D94), BM21: sec('Rocket Section', D94), ATGM: sec('Missile Plt', D94), URAL: sec('Truck Section', D94), MI24: sec('Hind Section', '2nd Guards Tank Army'), VDV: co(1, '35th Guards Air Assault Brigade, Cottbus') };
  let home = '';
  function name(type, side, i, nation) { const at = nation || home; if (at === 'SU') { const f = (side === 'US' ? SU : US)[type]; return f ? f(i) : [type, '']; } const own = at === 'DK' ? (side === 'US' ? DK : SEA)[type] : at === 'NO' ? (side === 'US' ? NO : ARC)[type] : at === 'AF' ? (side === 'US' ? AF : S40)[type] : at === 'UK' ? (side === 'US' ? UK : GT2)[type] : null, f = own || (side === 'US' ? US : SU)[type]; return f ? f(i) : [type, '']; }
  function nameAll(units, nation) { home = nation; const n = {}; for (const u of units) { const k = u.side + u.type, i = n[k] = (n[k] ?? -1) + 1; [u.call, u.unit] = name(u.type, u.side, i); } }
  /* platoons that arrive during a battle carry on the numbering */
  function nameLate(all, late) { for (const u of late) { const i = all.filter((q) => q.side === u.side && q.type === u.type && q !== u && !late.includes(q)).length + late.filter((q) => q.type === u.type).indexOf(u); [u.call, u.unit] = name(u.type, u.side, i); } }
  return { name, nameAll, nameLate };
})();
