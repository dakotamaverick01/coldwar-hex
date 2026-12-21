/* ============================================================
   Neon Job 4: Three new missions for Autumn Forge (Hof Gap 1985)
   Format matches MISSIONS in tools/game_rules.js.
   IDs 4, 5, 6 cover hold, capture, and destroy; includes M35 (US) and URAL (SU).
   ============================================================ */

export const NEON_MISSIONS = [
  {
    id: 4,
    type: 'hold',
    title: 'Screen at the Saale bend',
    short: 'Hold',
    brief: 'Soviet recon and a tank battalion are probing south from the border toward Hof. Use your scouts, tanks and M35 supply truck to hold the bridge, the south road and the hill road for 12 turns.',
    history: 'Inspired by US 2nd ACR covering-force doctrine (FM 17-95) along the Bavarian border near Hof and the Saale river, delaying Soviet 8th Guards Army spearheads so VII Corps could deploy. Verified place names: Hof, Saale. Source: https://en.wikipedia.org/wiki/2nd_Cavalry_Regiment_(United_States)',
    roles: { US: 'defend', SU: 'attack' },
    usBank: true,
    owner: 'US',
    objectives: [
      'bridge',
      { name: 'South road', hexes: [[7, -2], [8, -2], [9, -2]], pts: 100 },   // Claude: moved onto the real road hexes
      'hill',
    ],
    us: [
      ['M577', 'Black 6'],
      ['M35', 'Supply 1'],
      ['M1', 'Red 1'],
      ['M1', 'Red 2'],
      ['M60', 'Red 3'],
      ['M60', 'Red 4'],
      ['M3', 'White 1'],
      ['M3', 'White 2'],
      ['M3', 'White 3'],
      ['ITV', 'Blue 1'],
      ['INF', 'Rifles 1'],
      ['INF', 'Rifles 2'],   // Claude: infantry takes ground (21 Dec)
      ['M106', 'Mortar 1'],
    ],
    su: [
      ['BRDM', 1], ['BRDM', 1], ['T72', 1], ['T72', 1], ['T72', 1],
      ['BMP', 1], ['BMP', 1], ['BMP', 1], ['BMPK', 1], ['S2S1', 1],
      ['T64', 4], ['T64', 4], ['T64', 4], ['BMP', 4], ['BMP', 4], ['ATGM', 4],
      ['T72', 7], ['URAL', 7],
      ['T72', 1], ['T72', 1], ['T64', 4], ['T64', 4], ['BMP', 4], ['ATGM', 4], ['BMP', 1], ['BMP', 1], ['T64', 7], ['T64', 7], ['BMP', 4], ['BMP', 7], ['BMP', 7],   // Claude: balance (was 100% US wins)
    ],
    easyDrop: 3,
    hardAdd: [['T64', 6], ['BMP', 6], ['ATGM', 6]],
  },
  {
    id: 5,
    type: 'capture',
    title: 'Clear the Töpen bridgehead',
    short: 'Capture',
    brief: 'A Soviet forward detachment seized the village and bridge before dawn and is bringing up Ural trucks. Counterattack to retake the village, the bridge and the north bank, and hold them at the end. Their main body arrives on turn 6.',
    history: 'Based on Soviet forward-detachment (peredovoy otryad) doctrine of the 8th Guards Army seizing river crossings ahead of main tank regiments near Töpen and Hof on the Saale. Verified place names: Töpen, Hof, Saale. Source: https://en.wikipedia.org/wiki/8th_Guards_Combined_Arms_Army',
    roles: { US: 'attack', SU: 'defend' },
    owner: 'SU',
    objectives: [
      'village',
      'bridge',
      { name: 'North bank', hexes: [[-3, 0], [-3, 1], [-4, 0]], pts: 100 },
    ],
    us: [
      ['M577', 'Black 6'],
      ['M35', 'Supply 1'],
      ['M1', 'Red 1'],
      ['M1', 'Red 2'],
      ['M60', 'Red 3'],
      ['M60', 'Red 4'],
      ['M3', 'White 1'],
      ['M3', 'White 2'],
      ['ITV', 'Blue 1'],
      ['ITV', 'Blue 2'],
      ['INF', 'Rifles 1'],
      ['INF', 'Rifles 2'],
      ['INF', 'Rifles 3'],   // Claude: infantry takes ground (21 Dec)
      ['M106', 'Mortar 1'],
    ],
    su: [
      ['T72', 0], ['T72', 0], ['T72', 0], ['BMP', 0], ['BMP', 0], ['BMP', 0],
      ['ATGM', 0], ['ATGM', 0], ['BRDM', 0], ['S2S1', 0], ['URAL', 0],
      ['T64', 6], ['T64', 6], ['T64', 6], ['BMP', 6], ['BMP', 6],
    ],
    easyDrop: 3,
    hardAdd: [['T64', 5], ['BMP', 5], ['ATGM', 5]],
  },
  {
    id: 6,
    type: 'destroy',
    title: 'Cut the B2 supply column',
    short: 'Destroy',
    brief: 'A Soviet armour and Ural-375 supply convoy is pushing down the B2 highway from the border. Your dug-in cavalry troop starts hidden on the flanks. Wreck the convoy before it escapes south.',
    history: 'Grounded in 2nd ACR stay-behind ambush tactics along the B2 highway corridor between the Inner German Border and Hof, targeting Soviet fuel and ammunition columns feeding lead regiments. Verified place names: Hof, B2 highway. Source: https://en.wikipedia.org/wiki/Hof,_Bavaria',
    roles: { US: 'ambush', SU: 'run' },
    usBank: false,
    owner: 'US',
    objectives: [],
    us: [
      ['M577', 'Black 6'],
      ['M35', 'Supply 1'],
      ['M1', 'Red 1'],
      ['M60', 'Red 3'],
      ['ITV', 'Blue 1'],
      ['M3', 'White 1'],
      ['INF', 'Rifles 1'],   // Claude: infantry takes ground (21 Dec)
      ['M106', 'Mortar 1'],   // Claude: troop trimmed for balance (was 100% US wins)
    ],
    su: [
      ['BRDM', 1], ['T72', 1], ['T72', 1], ['BMP', 1], ['BMP', 1],
      ['URAL', 1], ['URAL', 1], ['BMPK', 1],
      ['T64', 3], ['T64', 3], ['BMP', 3], ['BMP', 3], ['URAL', 3], ['URAL', 3], ['ATGM', 3],
      ['T72', 5],
    ],
    easyDrop: 3,
    hardAdd: [['T64', 4], ['BMP', 4], ['URAL', 5]],
  },
];
