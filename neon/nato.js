/* ============================================================
   Neon Job 2: MIL-STD-2525 / APP-6 NATO map symbols
   Export:
     natoSymbol(type, side, opts) -> SVG string

   Unit type codes:
     US: M1, M60, M3, ITV, INF, M106, M577, M35
     SU: T72, T64, BRDM, ATGM, BMP, S2S1, BMPK, URAL

   opts = {
     health: 0..3 (default 3),
     morale: 'steady' | 'shaken' | 'broken' (default 'steady'),
     ammo: 0..6 (default 6),
     ammoMax: number (default 6),
     selected: boolean (default false),
     width: number (optional CSS/attr px, default 34),
     height: number (optional CSS/attr px, default 26),
   }
   ============================================================ */

const ROLE = {
  M1:   'armour',
  M60:  'armour',
  T72:  'armour',
  T64:  'armour',
  T80:  'armour',
  T55:  'armour',
  LEO:  'armour',
  DDR:  'armour',
  CENT: 'armour',
  T55N: 'armour',
  M41:  'cav_arm',
  TOW:  'at',
  M3:   'cav_arm',
  BRDM: 'cav',
  ITV:  'at',
  DRAG: 'at',
  ATGM: 'at',
  INF:  'mech',
  NLEO: 'armour',
  M60M: 'armour',
  NM116: 'cav_arm',
  MAR:  'mech',
  MTLB: 'mech',
  BMD:  'mech',
  BV:   'supply',
  M2:   'mech',
  VDV:  'mech',
  BMP:  'mech',
  BMP2: 'mech',
  BTR:  'mech',
  M106: 'mortar',
  S2S1: 'sp_arty',
  BM21: 'rocket',
  M577: 'hq',
  BMPK: 'hq',
  M35:  'supply',
  URAL: 'supply',
  ENG:  'eng',
  INFT: 'inf',      // infantry on foot
};

const MORALE_COLOR = {
  steady: '#2f9e44',
  shaken: '#e09f1f',
  broken: '#d93829',
};

export function natoSymbol(type, side = 'US', opts = {}) {
  const isUS = side === 'US' || side === 'friendly' || side === 'NATO';
  const role = ROLE[type] || 'armour';
  const health = Math.max(0, Math.min(opts.healthMax ?? 3, opts.health ?? 3));
  const morale = opts.morale || 'steady';
  const ammoMax = Math.max(1, Math.min(6, opts.ammoMax ?? 6));
  const ammo = Math.max(0, Math.min(ammoMax, opts.ammo ?? ammoMax));
  const selected = Boolean(opts.selected);
  const w = opts.width ?? 34;
  const h = opts.height ?? 26;

  // ViewBox 68 x 52 maps cleanly 2:1 to 34 x 26 px for crisp strokes
  const fill = isUS ? '#7cc4fa' : '#f4867c';
  const ink = '#121614';
  const selGlow = selected
    ? (isUS
        ? '<rect x="10" y="9" width="48" height="29" rx="3" fill="none" stroke="#ffd84d" stroke-width="4.5"/>'
        : '<polygon points="34,5 58,23.5 34,42 10,23.5" fill="none" stroke="#ffd84d" stroke-width="4.5"/>')
    : '';

  // Echelon: platoon (•••) centered above frame
  const echelon =
    `<circle cx="27" cy="4.2" r="2.1" fill="${ink}"/>` +
    `<circle cx="34" cy="4.2" r="2.1" fill="${ink}"/>` +
    `<circle cx="41" cy="4.2" r="2.1" fill="${ink}"/>`;

  // Frame: blue rectangle (friendly) or red diamond (hostile)
  // Friendly frame box: x=13..55 (w=42), y=11..36 (h=25), center (34, 23.5)
  // Hostile diamond: top(34,8.5), right(55.5,23.5), bottom(34,38.5), left(12.5,23.5)
  const frame = isUS
    ? `<rect x="13" y="11" width="42" height="25" fill="${fill}" stroke="${ink}" stroke-width="2.4"/>`
    : `<polygon points="34,8.5 55.5,23.5 34,38.5 12.5,23.5" fill="${fill}" stroke="${ink}" stroke-width="2.4" stroke-linejoin="miter"/>`;

  // HQ staff on the left (extends below the left corner of the frame)
  const hqStaff = role === 'hq'
    ? (isUS
        ? `<line x1="13" y1="36" x2="13" y2="49" stroke="${ink}" stroke-width="2.6" stroke-linecap="square"/>`
        : `<line x1="12.5" y1="23.5" x2="12.5" y2="49" stroke="${ink}" stroke-width="2.6" stroke-linecap="square"/>`)
    : '';

  // Inner MIL-STD-2525 / APP-6 tactical icon (sized to stay inside both rect and diamond)
  let icon = '';
  const sw = isUS ? 2.4 : 2.2;
  if (opts.icon) icon = opts.icon;           // aircraft and anti-aircraft guns (neon/nato_air.js)
  else if (role === 'eng') icon = `<path d="M22 31V17H46V31M34 17V29" fill="none" stroke="${ink}" stroke-width="${sw + 0.4}"/>`;      // combat engineers: the bridge
  else if (role === 'rocket') {              // rocket artillery: a dot under a double chevron
    icon = `<circle cx="34" cy="29.5" r="3" fill="${ink}"/><polyline points="27,22 34,16.5 41,22" fill="none" stroke="${ink}" stroke-width="${sw}"/><polyline points="27,26.5 34,21 41,26.5" fill="none" stroke="${ink}" stroke-width="${sw}"/>`;
  } else if (role === 'armour') {
    icon = isUS
      ? `<rect x="21" y="17" width="26" height="13" rx="6.5" fill="none" stroke="${ink}" stroke-width="${sw}"/>`
      : `<rect x="24" y="18.5" width="20" height="10" rx="5" fill="none" stroke="${ink}" stroke-width="${sw}"/>`;
  } else if (role === 'cav') {
    icon = isUS
      ? `<line x1="13" y1="36" x2="55" y2="11" stroke="${ink}" stroke-width="${sw}"/>`
      : `<line x1="23.2" y1="31" x2="44.8" y2="16" stroke="${ink}" stroke-width="${sw}"/>`;
  } else if (role === 'cav_arm') {
    icon = isUS
      ? `<line x1="13" y1="36" x2="55" y2="11" stroke="${ink}" stroke-width="${sw}"/>` +
        `<rect x="21" y="17" width="26" height="13" rx="6.5" fill="none" stroke="${ink}" stroke-width="${sw}"/>`
      : `<line x1="23.2" y1="31" x2="44.8" y2="16" stroke="${ink}" stroke-width="${sw}"/>` +
        `<rect x="24" y="18.5" width="20" height="10" rx="5" fill="none" stroke="${ink}" stroke-width="${sw}"/>`;
  } else if (role === 'at') {
    // Anti-armour: upside-down V (chevron pointing up)
    icon = isUS
      ? `<polyline points="15,35.5 34,12.5 53,35.5" fill="none" stroke="${ink}" stroke-width="${sw}" stroke-linejoin="miter"/>`
      : `<polyline points="23,30.5 34,13.5 45,30.5" fill="none" stroke="${ink}" stroke-width="${sw}" stroke-linejoin="miter"/>`;
  } else if (role === 'inf') {
    icon = `<line x1="13" y1="11" x2="55" y2="36" stroke="${ink}" stroke-width="${sw}"/><line x1="55" y1="11" x2="13" y2="36" stroke="${ink}" stroke-width="${sw}"/>`;
  } else if (role === 'mech') {
    // Mechanised infantry: X + armour oval
    icon = isUS
      ? `<line x1="13" y1="11" x2="55" y2="36" stroke="${ink}" stroke-width="${sw}"/>` +
        `<line x1="55" y1="11" x2="13" y2="36" stroke="${ink}" stroke-width="${sw}"/>` +
        `<rect x="21" y="17" width="26" height="13" rx="6.5" fill="none" stroke="${ink}" stroke-width="${sw}"/>`
      : `<line x1="23.2" y1="16" x2="44.8" y2="31" stroke="${ink}" stroke-width="${sw}"/>` +
        `<line x1="44.8" y1="16" x2="23.2" y2="31" stroke="${ink}" stroke-width="${sw}"/>` +
        `<rect x="24" y="18.5" width="20" height="10" rx="5" fill="none" stroke="${ink}" stroke-width="${sw}"/>`;
  } else if (role === 'mortar') {
    // Mortar: vertical arrow pointing up with filled base dot
    icon =
      `<line x1="34" y1="30" x2="34" y2="14.5" stroke="${ink}" stroke-width="${sw}"/>` +
      `<polyline points="28.5,19.5 34,13.5 39.5,19.5" fill="none" stroke="${ink}" stroke-width="${sw}" stroke-linejoin="miter"/>` +
      `<circle cx="34" cy="30.5" r="3.2" fill="${ink}"/>`;
  } else if (role === 'sp_arty') {
    // Self-propelled artillery: central dot + armour oval
    icon = isUS
      ? `<rect x="21" y="17" width="26" height="13" rx="6.5" fill="none" stroke="${ink}" stroke-width="${sw}"/>` +
        `<circle cx="34" cy="23.5" r="3.6" fill="${ink}"/>`
      : `<rect x="24" y="18.5" width="20" height="10" rx="5" fill="none" stroke="${ink}" stroke-width="${sw}"/>` +
        `<circle cx="34" cy="23.5" r="3.4" fill="${ink}"/>`;
  } else if (role === 'hq') {
    // HQ: compact "HQ" + staff on left
    icon = `<text x="34" y="27.5" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-weight="800" font-size="11.5" fill="${ink}">HQ</text>`;
  } else if (role === 'supply') {
    // Supply / transport: wheeled transport circle with spokes + horizontal supply bar
    icon =
      `<circle cx="34" cy="22.5" r="6.2" fill="none" stroke="${ink}" stroke-width="2.1"/>` +
      `<line x1="28" y1="22.5" x2="40" y2="22.5" stroke="${ink}" stroke-width="1.6"/>` +
      `<line x1="34" y1="16.5" x2="34" y2="28.5" stroke="${ink}" stroke-width="1.6"/>` +
      `<line x1="22" y1="31.5" x2="46" y2="31.5" stroke="${ink}" stroke-width="2.1"/>`;
  }

  // Status strip under the frame (y=40.5..50.5):
  // Row 1 (y=41): 3 health pips (left) + morale indicator bar (right)
  // Row 2 (y=46.5): ammo pips (0..ammoMax)
  const hpFill = isUS ? '#b8e1ff' : '#ffb8ae';
  let hpPips = '';
  const hm = opts.healthMax ?? 3, hw = 27 / hm;      // one pip per vehicle in the platoon
  for (let i = 0; i < hm; i++) {
    hpPips += `<rect x="${(15 + i * hw).toFixed(1)}" y="41" width="${(hw - 1.8).toFixed(1)}" height="3.8" rx="0.8" fill="${i < health ? hpFill : '#353a34'}" stroke="${ink}" stroke-width="0.9"/>`;
  }
  const mCol = MORALE_COLOR[morale] || MORALE_COLOR.steady;
  const moraleBar = `<rect x="43" y="41" width="11" height="3.8" rx="0.8" fill="${mCol}" stroke="${ink}" stroke-width="0.9"/>`;

  let ammoPips = '';
  const pipW = 39 / ammoMax;
  for (let i = 0; i < ammoMax; i++) {
    const x = 15 + i * pipW;
    ammoPips += `<rect x="${x.toFixed(1)}" y="46.4" width="${Math.max(2.4, pipW - 1.5).toFixed(1)}" height="3.2" rx="0.6" fill="${i < ammo ? '#f2c94c' : '#2d312c'}" stroke="${ink}" stroke-width="0.7"/>`;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 68 52" role="img" aria-label="${side} ${type}">` +
    selGlow +
    echelon +
    hqStaff +
    frame +
    icon +
    `<rect x="13.5" y="39.8" width="42" height="11.2" rx="1.8" fill="rgba(18,22,20,0.88)"/>` +
    hpPips +
    moraleBar +
    ammoPips +
    `</svg>`;
}
