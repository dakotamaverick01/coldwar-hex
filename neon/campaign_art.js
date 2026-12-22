/* ============================================================
   Neon Campaign Job 1: Campaign Art (Autumn Forge, Hof Gap 1985)
   Exports:
     platoonArt(type)  -> SVG string, side view facing right, viewBox "0 0 160 64", ground at y = 60
     rankBadge(level)  -> SVG string, viewBox "0 0 40 40"; 0 Green, 1 Seasoned, 2 Veteran, 3 Elite
     medal(id)         -> SVG string, viewBox "0 0 48 80"; 'purple_heart', 'army_commendation', 'bronze_star', 'silver_star'
     stamp(id)         -> SVG string, viewBox "0 0 160 60"; 'victory', 'held', 'lost', 'knocked_out', 'in_repair'

   Style: 1980s US Army armored vehicle recognition card (flat 2-3 tone,
   ink #2b2e22 + lighter olive-slate #636b54 + subtle highlight #90977f,
   transparent background, no text in platoonArt, <= 6 KB per SVG).
   ============================================================ */

const INK = '#2b2e22';
const MID = '#636b54';
const HI  = '#949b83';

function svgWrap(vb, body, cls = '') {
  const c = cls ? ` class="${cls}"` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}"${c}>${body}</svg>`;
}

// Helper: draw a row of road wheels along the bottom of a tracked hull (ground at y = 60)
function wheels(xs, cy, r, hubR = r * 0.42) {
  return xs.map(x =>
    `<circle cx="${x}" cy="${cy}" r="${r}" fill="${MID}"/>` +
    `<circle cx="${x}" cy="${cy}" r="${hubR.toFixed(1)}" fill="${INK}"/>`
  ).join('');
}

// Helper: draw tracked running gear (outer track band + drive sprocket + idler + road wheels)
function trackBand(xL, xR, yTop, yBot, rSprocket, rIdler, wheelXs, wheelR, ySprocket = yTop + 3, yIdler = yTop + 3) {
  const path =
    `M${xL + 2} ${yTop} L${xR - 2} ${yTop} ` +
    `Q${xR + 3} ${yTop} ${xR + 2} ${yIdler + 2} ` +
    `L${xR - 4} ${yBot} L${xL + 4} ${yBot} ` +
    `L${xL - 2} ${ySprocket + 2} Q${xL - 3} ${yTop} ${xL + 2} ${yTop} Z`;
  const cy = yBot - wheelR - 1.2;
  return (
    `<path d="${path}" fill="${INK}"/>` +
    `<circle cx="${xL + 2}" cy="${ySprocket + 1}" r="${rSprocket}" fill="${MID}"/>` +
    `<circle cx="${xL + 2}" cy="${ySprocket + 1}" r="${(rSprocket * 0.4).toFixed(1)}" fill="${INK}"/>` +
    `<circle cx="${xR - 2}" cy="${yIdler + 1}" r="${rIdler}" fill="${MID}"/>` +
    `<circle cx="${xR - 2}" cy="${yIdler + 1}" r="${(rIdler * 0.4).toFixed(1)}" fill="${INK}"/>` +
    wheels(wheelXs, cy, wheelR)
  );
}

// Helper: large rubber tire wheel for wheeled vehicles
function tire(cx, cy, r) {
  return (
    `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${INK}"/>` +
    `<circle cx="${cx}" cy="${cy}" r="${(r * 0.52).toFixed(1)}" fill="${MID}"/>` +
    `<circle cx="${cx}" cy="${cy}" r="${(r * 0.22).toFixed(1)}" fill="${INK}"/>`
  );
}

const PLATOON_BODIES = {
  // ---- US TYPES (11 + A10) ----

  // M1 Abrams: 7 road wheels, straight armored side skirts, low angular wedge turret, long 105mm M68 gun
  M1() {
    const tr = trackBand(16, 108, 46, 60, 4.2, 4.2, [27, 39, 51, 63, 75, 87, 99], 4.4, 49, 49);
    return (
      tr +
      // Lower hull & front glacis
      `<polygon points="14,47 16,38 92,38 113,44 109,50 16,50" fill="${INK}"/>` +
      // Armored side skirts partially covering upper road wheels
      `<polygon points="15,43 111,43 108,52 16,52" fill="${MID}"/>` +
      `<line x1="28" y1="43" x2="28" y2="52" stroke="${INK}" stroke-width="1"/>` +
      `<line x1="42" y1="43" x2="42" y2="52" stroke="${INK}" stroke-width="1"/>` +
      `<line x1="56" y1="43" x2="56" y2="52" stroke="${INK}" stroke-width="1"/>` +
      `<line x1="70" y1="43" x2="70" y2="52" stroke="${INK}" stroke-width="1"/>` +
      `<line x1="84" y1="43" x2="84" y2="52" stroke="${INK}" stroke-width="1"/>` +
      `<line x1="98" y1="43" x2="98" y2="52" stroke="${INK}" stroke-width="1"/>` +
      // Rear engine deck & bustle
      `<rect x="17" y="36" width="26" height="4" fill="${MID}"/>` +
      // Low angular M1 turret
      `<polygon points="28,38 30,27 64,25 89,30 85,38" fill="${INK}"/>` +
      `<polygon points="32,37 33,29 63,27 83,31 81,37" fill="${MID}"/>` +
      // Bustle rack & commander cupola / .50 cal
      `<polygon points="20,34 29,34 29,28 22,28" fill="${MID}"/>` +
      `<rect x="52" y="22" width="11" height="4" fill="${INK}"/>` +
      `<rect x="63" y="21" width="13" height="2" fill="${INK}"/>` +
      // 105mm M68 gun with bore evacuator
      `<polygon points="86,30 154,28.5 154,31.5 86,33" fill="${INK}"/>` +
      `<rect x="111" y="27.5" width="12" height="4.8" rx="1" fill="${INK}"/>` +
      `<rect x="113" y="28.6" width="8" height="2.4" fill="${MID}"/>`
    );
  },

  // M60A3: 6 road wheels + 3 return rollers, boat-shaped cast hull, tall rounded turret + tall M19 cupola, 105mm gun
  M60() {
    const tr = trackBand(18, 104, 44, 60, 4.4, 4.4, [29, 41.5, 54, 66.5, 79, 91.5], 4.7, 47, 47);
    return (
      tr +
      // Return rollers visible above wheels
      `<circle cx="42" cy="46.5" r="2" fill="${HI}"/>` +
      `<circle cx="62" cy="46.5" r="2" fill="${HI}"/>` +
      `<circle cx="82" cy="46.5" r="2" fill="${HI}"/>` +
      // Tall cast hull with sloped front
      `<polygon points="15,44 19,35 88,35 107,43 103,47 17,47" fill="${INK}"/>` +
      `<polygon points="20,42 22,37 86,37 101,42" fill="${MID}"/>` +
      // Rounded tall M60 turret
      `<path d="M36 36 C34 25, 48 21, 68 21 C82 21, 88 26, 87 36 Z" fill="${INK}"/>` +
      `<path d="M40 35 C39 27, 50 24, 67 24 C78 24, 83 28, 82 35 Z" fill="${MID}"/>` +
      // Bustle rack
      `<polygon points="26,33 36,33 36,26 28,27" fill="${MID}"/>` +
      // Tall M19 commander cupola
      `<rect x="52" y="14" width="14" height="8" rx="2" fill="${INK}"/>` +
      `<rect x="55" y="16" width="8" height="3" fill="${MID}"/>` +
      // Mantlet & 105mm M68 gun with bore evacuator
      `<rect x="84" y="25" width="7" height="7" rx="1" fill="${INK}"/>` +
      `<polygon points="90,27 153,26 153,29 90,30" fill="${INK}"/>` +
      `<rect x="114" y="25.2" width="11" height="4.5" rx="1" fill="${INK}"/>` +
      `<rect x="116" y="26.2" width="7" height="2.4" fill="${MID}"/>`
    );
  },

  // M3 Bradley: 6 road wheels, tall boxy hull with sloped front, offset turret with 25mm cannon + TOW box
  M3() {
    const tr = trackBand(26, 114, 46, 60, 4.2, 4.2, [37, 49.5, 62, 74.5, 87, 99.5], 4.5, 49, 49);
    return (
      tr +
      // High boxy hull with sloped front glacis and rear ramp
      `<polygon points="22,47 22,28 84,28 117,40 115,48 24,48" fill="${INK}"/>` +
      `<polygon points="25,45 25,31 82,31 111,41 110,45" fill="${MID}"/>` +
      // Skirt strip
      `<rect x="24" y="44" width="90" height="5" fill="${INK}"/>` +
      // Trim vane at nose
      `<line x1="115" y1="39" x2="120" y2="37" stroke="${INK}" stroke-width="2.5"/>` +
      // Boxy Bradley turret
      `<polygon points="52,29 55,16 86,16 92,28" fill="${INK}"/>` +
      `<polygon points="56,27 58,18.5 83,18.5 87,27" fill="${MID}"/>` +
      // Side TOW twin-launcher box
      `<rect x="58" y="19" width="17" height="8" rx="1" fill="${INK}"/>` +
      `<rect x="60" y="21" width="13" height="4" fill="${HI}"/>` +
      // 25mm M242 Bushmaster cannon
      `<polygon points="89,20 132,18.5 132,21 89,23" fill="${INK}"/>` +
      // Sight housing & whip antenna
      `<rect x="78" y="13" width="6" height="4" fill="${INK}"/>` +
      `<line x1="48" y1="28" x2="42" y2="8" stroke="${INK}" stroke-width="1.3"/>`
    );
  },

  // M901 ITV: M113 5 road wheels, boxy hull, tall angled hydraulic arm with hammerhead twin-TOW turret
  ITV() {
    const tr = trackBand(32, 112, 46, 60, 4.2, 4.2, [43, 56, 69, 82, 95], 4.6, 49, 49);
    return (
      tr +
      // M113 boxy hull
      `<polygon points="28,47 28,28 88,28 115,38 113,48 30,48" fill="${INK}"/>` +
      `<polygon points="31,44 31,31 86,31 109,39 108,44" fill="${MID}"/>` +
      // Track shroud
      `<rect x="30" y="45" width="83" height="4" fill="${INK}"/>` +
      // Elevated hydraulic arm
      `<polygon points="62,28 70,28 79,14 72,14" fill="${INK}"/>` +
      `<polygon points="64,27 69,27 76,15 73,15" fill="${MID}"/>` +
      // Hammerhead twin-TOW launcher pod
      `<polygon points="63,10 92,9 95,18 65,19" fill="${INK}"/>` +
      `<rect x="67" y="11.5" width="23" height="5" fill="${MID}"/>` +
      `<rect x="92" y="11" width="5" height="6" fill="${INK}"/>` +
      // Whip antenna
      `<line x1="40" y1="28" x2="36" y2="9" stroke="${INK}" stroke-width="1.3"/>`
    );
  },

  // INF: M113A2 APC (5 road wheels, .50 cal) + two dismounted riflemen advancing in front
  INF() {
    const tr = trackBand(16, 94, 46, 60, 4.1, 4.1, [27, 39.5, 52, 64.5, 77], 4.5, 49, 49);
    return (
      tr +
      // M113A2 hull
      `<polygon points="12,47 12,28 70,28 97,38 95,48 14,48" fill="${INK}"/>` +
      `<polygon points="15,44 15,31 68,31 91,39 90,44" fill="${MID}"/>` +
      `<rect x="14" y="45" width="81" height="4" fill="${INK}"/>` +
      // Commander cupola + M2HB .50 cal
      `<rect x="52" y="23" width="12" height="5" fill="${INK}"/>` +
      `<rect x="61" y="20" width="18" height="2.4" fill="${INK}"/>` +
      `<line x1="22" y1="28" x2="18" y2="10" stroke="${INK}" stroke-width="1.3"/>` +
      // Dismounted rifleman 1 (standing/advancing with M16A1)
      `<circle cx="116" cy="34" r="3.4" fill="${INK}"/>` +
      `<path d="M111 38 L121 38 L122 49 L119 60 L116 60 L116 50 L113 60 L110 60 L112 48 Z" fill="${INK}"/>` +
      `<rect x="114" y="40" width="5" height="7" fill="${MID}"/>` +
      `<line x1="117" y1="42" x2="131" y2="39" stroke="${INK}" stroke-width="2.2"/>` +
      // Dismounted rifleman 2 (kneeling with M16A1)
      `<circle cx="137" cy="40" r="3.3" fill="${INK}"/>` +
      `<path d="M132 44 L141 44 L143 53 L146 60 L132 60 L134 52 Z" fill="${INK}"/>` +
      `<rect x="134" y="46" width="5" height="6" fill="${MID}"/>` +
      `<line x1="138" y1="46" x2="152" y2="44" stroke="${INK}" stroke-width="2.2"/>`
    );
  },

  // DRAG: M47 Dragon AT missile team (2 soldiers on foot, seated gunner firing Dragon on bipod + spotter)
  DRAG() {
    return (
      // Ground contour shadow pad
      `<rect x="28" y="58.5" width="104" height="2" rx="1" fill="${MID}"/>` +
      // Assistant / spotter kneeling left with spare missile tube on back
      `<circle cx="52" cy="32" r="4.2" fill="${INK}"/>` +
      `<path d="M47 30 Q52 26 57 30 Z" fill="${MID}"/>` +
      `<path d="M45 37 L58 37 L60 49 L64 59 L44 59 L46 49 Z" fill="${INK}"/>` +
      `<rect x="48" y="40" width="7" height="9" fill="${MID}"/>` +
      `<line x1="42" y1="31" x2="54" y2="51" stroke="${MID}" stroke-width="3.2"/>` +
      // Gunner seated/leaning behind M47 Dragon
      `<circle cx="88" cy="34" r="4.2" fill="${INK}"/>` +
      `<path d="M83 32 Q88 28 93 32 Z" fill="${MID}"/>` +
      `<path d="M81 39 L94 39 L98 51 L106 59 L76 59 L80 49 Z" fill="${INK}"/>` +
      `<rect x="84" y="42" width="7" height="8" fill="${MID}"/>` +
      // M47 Dragon launch tube & day tracker sight
      `<polygon points="75,35 129,33 130,41 75,40" fill="${INK}"/>` +
      `<rect x="81" y="35.5" width="42" height="3.2" fill="${MID}"/>` +
      `<rect x="128" y="32" width="6" height="10" rx="1" fill="${INK}"/>` +
      `<rect x="95" y="29" width="10" height="5" fill="${INK}"/>` +
      // Front bipod legs resting on y = 60
      `<line x1="120" y1="40" x2="115" y2="59.5" stroke="${INK}" stroke-width="2.4"/>` +
      `<line x1="121" y1="40" x2="127" y2="59.5" stroke="${INK}" stroke-width="2.4"/>`
    );
  },

  // M106: M113A2 5 road wheels, open rear mortar hatch, elevated 4.2-in (107mm) mortar barrel, baseplate on side
  M106() {
    const tr = trackBand(30, 110, 46, 60, 4.2, 4.2, [41, 54, 67, 80, 93], 4.6, 49, 49);
    return (
      tr +
      // M113 boxy hull
      `<polygon points="26,47 26,28 86,28 113,38 111,48 28,48" fill="${INK}"/>` +
      `<polygon points="29,44 29,31 84,31 107,39 106,44" fill="${MID}"/>` +
      `<rect x="28" y="45" width="83" height="4" fill="${INK}"/>` +
      // Open rear roof hatch doors
      `<polygon points="34,28 40,21 44,21 39,28" fill="${INK}"/>` +
      `<polygon points="62,28 57,21 61,21 66,28" fill="${INK}"/>` +
      // Elevated 107mm mortar tube emerging from compartment
      `<polygon points="48,28 65,11 69,14 53,29" fill="${INK}"/>` +
      `<line x1="54" y1="25" x2="65" y2="14" stroke="${MID}" stroke-width="1.5"/>` +
      // Stowed circular baseplate on rear side
      `<circle cx="37" cy="38" r="5" fill="${INK}"/>` +
      `<circle cx="37" cy="38" r="2.8" fill="${HI}"/>` +
      // Commander .50 cal forward
      `<rect x="70" y="23" width="11" height="5" fill="${INK}"/>` +
      `<rect x="80" y="21" width="14" height="2.2" fill="${INK}"/>`
    );
  },

  // M163 Vulcan: M113 5 road wheels, open-top cylindrical turret, elevated 20mm 6-barrel rotary gun + radar dome
  M163() {
    const tr = trackBand(28, 108, 46, 60, 4.2, 4.2, [39, 52, 65, 78, 91], 4.6, 49, 49);
    return (
      tr +
      // M113 hull
      `<polygon points="24,47 24,29 84,29 111,39 109,48 26,48" fill="${INK}"/>` +
      `<polygon points="27,44 27,32 82,32 105,40 104,44" fill="${MID}"/>` +
      `<rect x="26" y="45" width="83" height="4" fill="${INK}"/>` +
      // Open-top Vulcan tub turret
      `<polygon points="44,29 46,19 78,19 80,29" fill="${INK}"/>` +
      `<rect x="48" y="21" width="28" height="7" fill="${MID}"/>` +
      // Range-only radar dome on turret side
      `<circle cx="72" cy="21" r="4.5" fill="${INK}"/>` +
      `<circle cx="73" cy="21" r="2.6" fill="${HI}"/>` +
      // 20mm M61 Vulcan rotary barrel assembly elevated at ~25 deg
      `<polygon points="73,21 114,9 116,13.5 75,25.5" fill="${INK}"/>` +
      `<line x1="78" y1="22" x2="112" y2="11.5" stroke="${HI}" stroke-width="1.2"/>` +
      `<rect x="108" y="8.5" width="4" height="6" transform="rotate(-16 110 11.5)" fill="${INK}"/>` +
      // Whip antenna
      `<line x1="34" y1="29" x2="30" y2="10" stroke="${INK}" stroke-width="1.3"/>`
    );
  },

  // AH-1 Cobra: slender fuselage, stepped tandem canopy, stub wing + TOW pod, chin gun, skids on ground y = 60
  AH1() {
    return (
      // Main rotor mast & long flat 2-blade rotor
      `<rect x="73" y="13" width="5" height="10" fill="${INK}"/>` +
      `<rect x="26" y="11" width="102" height="2.6" rx="1" fill="${INK}"/>` +
      // Skids resting on y = 60
      `<line x1="58" y1="45" x2="54" y2="59" stroke="${INK}" stroke-width="2.4"/>` +
      `<line x1="94" y1="45" x2="98" y2="59" stroke="${INK}" stroke-width="2.4"/>` +
      `<path d="M46 58.5 L108 58.5 Q113 58.5 116 54.5" fill="none" stroke="${INK}" stroke-width="2.8"/>` +
      // Tail boom & swept fin
      `<polygon points="10,27 16,15 24,15 26,31 58,30 58,39 14,35" fill="${INK}"/>` +
      `<polygon points="16,32 54,32 54,36 16,34" fill="${MID}"/>` +
      // Tail rotor
      `<circle cx="15" cy="18" r="6" fill="none" stroke="${MID}" stroke-width="1.8"/>` +
      `<line x1="15" y1="12" x2="15" y2="24" stroke="${INK}" stroke-width="1.8"/>` +
      // Slender main fuselage & engine cowling
      `<path d="M54 30 L64 21 L92 21 L108 28 L134 38 L138 43 L128 47 L60 47 L52 40 Z" fill="${INK}"/>` +
      `<path d="M58 34 L94 34 L128 42 L62 44 Z" fill="${MID}"/>` +
      // Stepped tandem flat-plate glass canopy
      `<polygon points="88,23 106,27 124,36 105,36 86,29" fill="${HI}"/>` +
      `<line x1="104" y1="26" x2="102" y2="36" stroke="${INK}" stroke-width="1.6"/>` +
      // Stub wing & TOW 4-tube launcher pod
      `<polygon points="71,36 90,36 86,43 68,43" fill="${INK}"/>` +
      `<rect x="75" y="42" width="16" height="5" rx="1" fill="${INK}"/>` +
      `<rect x="77" y="43.5" width="12" height="2" fill="${HI}"/>` +
      // Chin 20mm M197 turret
      `<circle cx="129" cy="48" r="3.5" fill="${INK}"/>` +
      `<rect x="131" y="47" width="14" height="2.2" fill="${INK}"/>`
    );
  },

  // M35A2 2.5-ton 6x6 supply truck: long hood, cab, canvas cargo bed, 1 front + 2 rear tandem wheels
  M35() {
    return (
      // Chassis rails
      `<rect x="16" y="45" width="122" height="5" fill="${INK}"/>` +
      // Canvas-topped cargo bed with ribs
      `<polygon points="16,45 16,18 22,14 82,14 86,18 86,45" fill="${INK}"/>` +
      `<polygon points="19,35 19,19 23,16.5 80,16.5 83,19 83,35" fill="${MID}"/>` +
      `<line x1="34" y1="16" x2="34" y2="35" stroke="${INK}" stroke-width="1.2"/>` +
      `<line x1="50" y1="16" x2="50" y2="35" stroke="${INK}" stroke-width="1.2"/>` +
      `<line x1="66" y1="16" x2="66" y2="35" stroke="${INK}" stroke-width="1.2"/>` +
      // Cab & windshield
      `<polygon points="89,45 89,21 109,21 115,32 138,34 139,45" fill="${INK}"/>` +
      `<polygon points="92,43 92,34 135,36 135,43" fill="${MID}"/>` +
      `<polygon points="94,24 107,24 112,32 94,32" fill="${HI}"/>` +
      // Front bumper & wheel wells
      `<rect x="136" y="43" width="6" height="4" fill="${INK}"/>` +
      // 3 axles (tandem rear + front) touching y = 60
      tire(34, 52.5, 7.5) +
      tire(52, 52.5, 7.5) +
      tire(121, 52.5, 7.5)
    );
  },

  // M577A2 Command Post: M113 5 road wheels, tall stepped high-roof compartment, front APU box, tall antennas
  M577() {
    const tr = trackBand(30, 110, 46, 60, 4.2, 4.2, [41, 54, 67, 80, 93], 4.6, 49, 49);
    return (
      tr +
      // Tall stepped M577 hull (high rear command compartment)
      `<polygon points="26,47 26,18 76,18 82,27 92,27 113,38 111,48 28,48" fill="${INK}"/>` +
      `<polygon points="29,44 29,21 74,21 80,30 90,30 107,39 106,44" fill="${MID}"/>` +
      `<rect x="28" y="45" width="83" height="4" fill="${INK}"/>` +
      // Front glacis APU generator box
      `<polygon points="95,28 106,30 106,37 94,35" fill="${INK}"/>` +
      `<rect x="96.5" y="30.5" width="7" height="4" fill="${HI}"/>` +
      // Roof hatch & stowage
      `<rect x="44" y="15" width="16" height="3.5" fill="${INK}"/>` +
      // Twin tall command whip antennas
      `<line x1="34" y1="18" x2="29" y2="3" stroke="${INK}" stroke-width="1.4"/>` +
      `<line x1="70" y1="18" x2="73" y2="4" stroke="${INK}" stroke-width="1.4"/>`
    );
  },

  // A-10A Thunderbolt II: side profile facing right, GAU-8 nose, bubble canopy, high twin nacelles, twin tail fins
  A10() {
    return (
      // Rear twin vertical tail fins (far fin slightly offset in MID)
      `<polygon points="15,28 10,12 22,12 28,28" fill="${MID}"/>` +
      `<polygon points="19,30 14,13 27,13 33,30" fill="${INK}"/>` +
      // Horizontal tailplane
      `<rect x="16" y="29" width="20" height="3.2" fill="${INK}"/>` +
      // Long straight fuselage facing right
      `<path d="M24 31 L62 29 L118 29 L144 34 L148 38 L138 41 L58 41 L24 36 Z" fill="${INK}"/>` +
      `<path d="M32 34 L132 34 L136 38 L58 38 Z" fill="${MID}"/>` +
      // High-mounted TF34 engine nacelle behind wing
      `<rect x="46" y="20" width="28" height="9.5" rx="3" fill="${INK}"/>` +
      `<rect x="49" y="22" width="21" height="5" rx="2" fill="${MID}"/>` +
      `<rect x="72" y="21.5" width="3" height="6.5" fill="${HI}"/>` +
      // Bubble cockpit canopy forward
      `<path d="M98 29 C103 21, 118 21, 125 29 Z" fill="${HI}"/>` +
      `<path d="M98 29 C103 21, 118 21, 125 29" fill="none" stroke="${INK}" stroke-width="1.6"/>` +
      // Straight mid-low wing profile + underwing Maverick/ordnance pylon
      `<polygon points="68,38 98,38 94,42 70,42" fill="${INK}"/>` +
      `<rect x="78" y="42" width="14" height="3.5" rx="1" fill="${INK}"/>` +
      `<rect x="80" y="45.5" width="10" height="2.4" fill="${MID}"/>` +
      // 30mm GAU-8 Avenger muzzle under nose
      `<rect x="143" y="38.5" width="7" height="2.5" fill="${INK}"/>`
    );
  },

  // ---- SOVIET TYPES (15 + SU25) ----

  // T-80B: 6 medium road wheels, side skirts, low sloped glacis, dome turret with smoke dischargers, long 125mm gun
  T80() {
    const tr = trackBand(18, 106, 46, 60, 4.2, 4.2, [29, 41.5, 54, 66.5, 79, 91.5], 4.5, 49, 49);
    return (
      tr +
      // Low hull with sloped glacis & rubber skirts
      `<polygon points="14,46 16,38 88,38 111,45 107,49 16,49" fill="${INK}"/>` +
      `<polygon points="17,43 108,43 106,50 18,50" fill="${MID}"/>` +
      // Rear external fuel drums & turbine exhaust
      `<rect x="10" y="37" width="8" height="7" rx="2" fill="${INK}"/>` +
      `<rect x="11.5" y="38.5" width="5" height="4" rx="1" fill="${MID}"/>` +
      // Low flattened dome turret
      `<path d="M36 39 C38 28, 52 26, 72 26 C85 26, 90 31, 89 39 Z" fill="${INK}"/>` +
      `<path d="M41 38 C43 30, 54 28.5, 71 28.5 C81 28.5, 85 32, 84 38 Z" fill="${MID}"/>` +
      // Smoke launchers, NSVT 12.7mm AA MG, snorkel
      `<rect x="76" y="30" width="7" height="3.5" fill="${INK}"/>` +
      `<rect x="52" y="22.5" width="11" height="3.5" fill="${INK}"/>` +
      `<rect x="61" y="21" width="12" height="2" fill="${INK}"/>` +
      // Long 125mm 2A46 smoothbore gun with fume extractor
      `<polygon points="88,31.5 156,30 156,33 88,34.5" fill="${INK}"/>` +
      `<rect x="116" y="29.5" width="12" height="4.8" rx="1" fill="${INK}"/>` +
      `<rect x="118" y="30.6" width="8" height="2.4" fill="${MID}"/>`
    );
  },

  // T-64B: 6 distinctively small road wheels + 4 return rollers, low compact turret, 125mm gun
  T64() {
    const tr = trackBand(19, 105, 47, 60, 4.1, 4.1, [30, 42, 54, 66, 78, 90], 3.7, 49.5, 49.5);
    return (
      tr +
      // 4 visible return rollers
      `<circle cx="36" cy="49" r="1.7" fill="${HI}"/>` +
      `<circle cx="52" cy="49" r="1.7" fill="${HI}"/>` +
      `<circle cx="68" cy="49" r="1.7" fill="${HI}"/>` +
      `<circle cx="84" cy="49" r="1.7" fill="${HI}"/>` +
      // Low hull & sloped front
      `<polygon points="16,47 18,39 87,39 109,46 105,49 18,49" fill="${INK}"/>` +
      `<polygon points="20,45 21,41 85,41 103,46" fill="${MID}"/>` +
      // Rear fuel drum
      `<rect x="12" y="39" width="7" height="6" rx="2" fill="${INK}"/>` +
      // Compact dome turret with IR searchlight
      `<path d="M38 40 C40 29, 53 27, 71 27 C84 27, 88 32, 87 40 Z" fill="${INK}"/>` +
      `<path d="M43 39 C44 31.5, 54 29.5, 70 29.5 C80 29.5, 83 33, 82 39 Z" fill="${MID}"/>` +
      `<circle cx="86" cy="31" r="2.6" fill="${HI}"/>` +
      `<rect x="54" y="23.5" width="10" height="3.5" fill="${INK}"/>` +
      // 125mm gun with bore evacuator
      `<polygon points="87,32.5 154,31 154,34 87,35.5" fill="${INK}"/>` +
      `<rect x="115" y="30.5" width="11" height="4.6" rx="1" fill="${INK}"/>`
    );
  },

  // T-72A: 6 large road wheels, rubber skirts, low frying-pan dome turret, 125mm gun, rear fuel drums
  T72() {
    const tr = trackBand(18, 106, 45, 60, 4.2, 4.2, [29, 41.5, 54, 66.5, 79, 91.5], 4.8, 48, 48);
    return (
      tr +
      // Hull & side skirts
      `<polygon points="15,46 17,38 88,38 110,45 106,49 17,49" fill="${INK}"/>` +
      `<polygon points="19,43 106,43 104,49 20,49" fill="${MID}"/>` +
      // Rear fuel drum
      `<rect x="11" y="38" width="7.5" height="6.5" rx="2" fill="${INK}"/>` +
      `<rect x="12.5" y="39.5" width="4.5" height="3.5" rx="1" fill="${MID}"/>` +
      // Classic flattened frying-pan turret
      `<path d="M35 39 C38 28.5, 53 27, 73 27 C86 27, 91 32, 89 39 Z" fill="${INK}"/>` +
      `<path d="M40 38 C43 31, 54 29.5, 71 29.5 C81 29.5, 85 33, 84 38 Z" fill="${MID}"/>` +
      // IR searchlight & commander cupola
      `<circle cx="88" cy="31.5" r="2.6" fill="${HI}"/>` +
      `<rect x="53" y="23.5" width="10" height="3.5" fill="${INK}"/>` +
      // 125mm 2A46 smoothbore gun
      `<polygon points="88,32 155,30.5 155,33.5 88,35" fill="${INK}"/>` +
      `<rect x="117" y="30" width="11" height="4.8" rx="1" fill="${INK}"/>` +
      `<rect x="119" y="31.1" width="7" height="2.4" fill="${MID}"/>`
    );
  },

  // T-55A: 5 large road wheels with classic gap between 1st & 2nd wheel, egg-shaped dome turret, 100mm gun w/ muzzle bore evacuator
  T55() {
    // Classic T-55 gap between front road wheel (92) and 2nd wheel (76)
    const tr = trackBand(18, 104, 44, 60, 4.2, 4.2, [31, 44.5, 58, 72, 91], 5.0, 48, 48);
    return (
      tr +
      // Low hull with sharp glacis
      `<polygon points="15,45 18,37 86,37 107,44 103,48 17,48" fill="${INK}"/>` +
      `<polygon points="19,43 21,39.5 84,39.5 100,44" fill="${MID}"/>` +
      // Rear external fuel drum
      `<rect x="11" y="37" width="7" height="6" rx="2" fill="${INK}"/>` +
      // Rounded egg-shaped dome turret set slightly forward
      `<path d="M41 38 C42 26, 56 24, 74 24 C87 24, 92 29, 91 38 Z" fill="${INK}"/>` +
      `<path d="M46 37 C47 29, 57 27, 72 27 C82 27, 86 31, 85 37 Z" fill="${MID}"/>` +
      `<rect x="58" y="21" width="9" height="3.2" fill="${INK}"/>` +
      // 100mm D-10T2S gun with distinctive bore evacuator near the muzzle
      `<polygon points="90,30 148,29 148,32 90,33" fill="${INK}"/>` +
      `<rect x="135" y="28.2" width="10" height="4.5" rx="1" fill="${INK}"/>` +
      `<rect x="137" y="29.3" width="6" height="2.2" fill="${MID}"/>`
    );
  },

  // BRDM-2: 4 large wheels + tucked belly wheels, boat-shaped hull, small conical KPVT turret
  BRDM() {
    return (
      // Boat-shaped armored car hull
      `<polygon points="24,49 20,38 30,29 88,29 128,37 132,44 122,49" fill="${INK}"/>` +
      `<polygon points="28,46 25,39 33,32 86,32 122,38 124,44 118,46" fill="${MID}"/>` +
      // Tucked small retractable belly wheels between main axles
      `<circle cx="67" cy="50" r="3.4" fill="${INK}"/>` +
      `<circle cx="84" cy="50" r="3.4" fill="${INK}"/>` +
      // Small conical turret with 14.5mm KPVT
      `<polygon points="62,29 66,20 82,20 88,29" fill="${INK}"/>` +
      `<polygon points="66,28 69,22 80,22 84,28" fill="${MID}"/>` +
      `<rect x="84" y="22.5" width="22" height="2.4" fill="${INK}"/>` +
      // Whip antenna
      `<line x1="48" y1="29" x2="42" y2="11" stroke="${INK}" stroke-width="1.3"/>` +
      // 4 large wheels touching y = 60
      tire(44, 51.5, 8.5) +
      tire(108, 51.5, 8.5)
    );
  },

  // ATGM (9P148 Konkurs on BRDM-2): 4 large wheels, boat hull, raised 5-tube AT-5 Spandrel launcher rack
  ATGM() {
    return (
      // Boat-shaped BRDM-2 hull
      `<polygon points="24,49 20,38 30,29 88,29 128,37 132,44 122,49" fill="${INK}"/>` +
      `<polygon points="28,46 25,39 33,32 86,32 122,38 124,44 118,46" fill="${MID}"/>` +
      `<circle cx="67" cy="50" r="3.4" fill="${INK}"/>` +
      `<circle cx="84" cy="50" r="3.4" fill="${INK}"/>` +
      // Raised mount & open roof hatch
      `<rect x="65" y="21" width="6" height="9" fill="${INK}"/>` +
      `<polygon points="52,29 58,23 61,25 56,29" fill="${INK}"/>` +
      // 5-tube Konkurs missile launcher pod angled slightly up-right
      `<polygon points="54,16 90,11 91,22 55,25" fill="${INK}"/>` +
      `<line x1="57" y1="18.5" x2="88" y2="14" stroke="${HI}" stroke-width="1.4"/>` +
      `<line x1="57" y1="21.5" x2="88" y2="17" stroke="${HI}" stroke-width="1.4"/>` +
      `<rect x="89" y="10.5" width="4" height="12" transform="rotate(-8 91 16.5)" fill="${MID}"/>` +
      // Whip antenna
      `<line x1="38" y1="29" x2="34" y2="11" stroke="${INK}" stroke-width="1.3"/>` +
      // 4 large wheels touching y = 60
      tire(44, 51.5, 8.5) +
      tire(108, 51.5, 8.5)
    );
  },

  // BMP-2: 6 road wheels, long low pointed hull, larger 2-man turret set further back, long thin 30mm autocannon + AT-5
  BMP2() {
    const tr = trackBand(20, 114, 47, 60, 4.0, 4.0, [31, 44.5, 58, 71.5, 85, 98.5], 4.2, 49.5, 49.5);
    return (
      tr +
      // Long low pointed boat-like BMP hull
      `<polygon points="16,47 18,35 76,35 123,43 116,49 18,49" fill="${INK}"/>` +
      `<polygon points="20,44 21,37.5 74,37.5 114,44 111,46 20,46" fill="${MID}"/>` +
      `<rect x="18" y="46" width="98" height="3.5" fill="${INK}"/>` +
      // Larger 2-man flat turret set mid-rear
      `<polygon points="46,35 51,26 78,26 84,35" fill="${INK}"/>` +
      `<polygon points="50,34 54,28 76,28 80,34" fill="${MID}"/>` +
      // Roof-mounted AT-5 Konkurs missile tube
      `<rect x="57" y="21.5" width="16" height="3.8" rx="1" fill="${INK}"/>` +
      `<rect x="59" y="22.6" width="12" height="1.5" fill="${HI}"/>` +
      // Long thin 30mm 2A42 autocannon
      `<polygon points="81,28 134,25.5 134,27.8 81,30.5" fill="${INK}"/>` +
      `<rect x="132" y="25" width="4" height="3.2" fill="${INK}"/>` +
      // Whip antenna
      `<line x1="34" y1="35" x2="29" y2="14" stroke="${INK}" stroke-width="1.3"/>`
    );
  },

  // BMP-1: 6 road wheels, long low pointed hull, small flat conical 1-man turret, short thick 73mm Grom gun + Sagger
  BMP() {
    const tr = trackBand(20, 114, 47, 60, 4.0, 4.0, [31, 44.5, 58, 71.5, 85, 98.5], 4.2, 49.5, 49.5);
    return (
      tr +
      // Long low pointed hull
      `<polygon points="16,47 18,35 78,35 124,43 116,49 18,49" fill="${INK}"/>` +
      `<polygon points="20,44 21,37.5 76,37.5 115,44 111,46 20,46" fill="${MID}"/>` +
      `<rect x="18" y="46" width="98" height="3.5" fill="${INK}"/>` +
      // Small low conical 1-man turret
      `<polygon points="52,35 58,27.5 76,27.5 82,35" fill="${INK}"/>` +
      `<polygon points="56,34 60,29.5 74,29.5 78,34" fill="${MID}"/>` +
      // Short thick 73mm 2A28 Grom smoothbore gun
      `<polygon points="79,29.5 112,28.5 112,32 79,32.5" fill="${INK}"/>` +
      // AT-3 Sagger missile on rail above gun
      `<polygon points="84,26.5 96,26.5 98,28 84,28" fill="${MID}"/>` +
      // Whip antenna
      `<line x1="34" y1="35" x2="29" y2="15" stroke="${INK}" stroke-width="1.3"/>`
    );
  },

  // BTR-60PB: 8 large wheels (4 axles with wider center gap), long boat hull, small conical turret forward
  BTR() {
    return (
      // Long low 8x8 boat-shaped hull
      `<polygon points="14,48 18,37 32,33 108,33 142,40 144,46 134,50 20,50" fill="${INK}"/>` +
      `<polygon points="20,46 23,39 34,36 106,36 135,41 136,45 130,47 22,47" fill="${MID}"/>` +
      // Small conical KPVT turret forward-mid
      `<polygon points="82,33 86,25 99,25 104,33" fill="${INK}"/>` +
      `<polygon points="85,32 88,27 97,27 100,32" fill="${MID}"/>` +
      `<rect x="101" y="27.2" width="18" height="2.2" fill="${INK}"/>` +
      // Whip antenna
      `<line x1="60" y1="33" x2="55" y2="14" stroke="${INK}" stroke-width="1.3"/>` +
      // 4 axles (wider gap between 2nd & 3rd) touching y = 60
      tire(33, 52.5, 7.5) +
      tire(53, 52.5, 7.5) +
      tire(94, 52.5, 7.5) +
      tire(116, 52.5, 7.5)
    );
  },

  // 2S1 Gvozdika: 7 road wheels, very low long hull, angular rear turret, long 122mm howitzer w/ muzzle brake
  S2S1() {
    const tr = trackBand(14, 110, 47, 60, 4.0, 4.0, [25, 37, 49, 61, 73, 85, 97], 4.2, 49.5, 49.5);
    return (
      tr +
      // Very low long MT-LB based hull
      `<polygon points="11,47 13,38 96,38 117,44 112,49 13,49" fill="${INK}"/>` +
      `<polygon points="15,45 16,40.5 94,40.5 110,45 108,46.5 15,46.5" fill="${MID}"/>` +
      // Low angular turret set far to the rear
      `<polygon points="20,38 24,27 64,27 74,38" fill="${INK}"/>` +
      `<polygon points="24,37 27,29.5 62,29.5 69,37" fill="${MID}"/>` +
      // Travel lock at front glacis
      `<line x1="102" y1="40" x2="105" y2="34" stroke="${INK}" stroke-width="2"/>` +
      // Long 122mm 2A31 howitzer with fume extractor and double-baffle muzzle brake
      `<polygon points="70,30 148,28 148,31.5 70,33.5" fill="${INK}"/>` +
      `<rect x="114" y="27.8" width="11" height="4.8" rx="1" fill="${INK}"/>` +
      `<rect x="146" y="26.5" width="9" height="6" rx="1" fill="${INK}"/>` +
      `<line x1="149" y1="27" x2="149" y2="32" stroke="${HI}" stroke-width="1.3"/>` +
      `<line x1="152" y1="27" x2="152" y2="32" stroke="${HI}" stroke-width="1.3"/>`
    );
  },

  // BM-21 Grad: Ural-375D 6x6 chassis, rounded hood/cab, 40-tube 122mm rocket pod elevated on rear
  BM21() {
    return (
      // Chassis frame
      `<rect x="18" y="45" width="120" height="5" fill="${INK}"/>` +
      // Ural-375 rounded hood & cab
      `<polygon points="90,45 90,22 110,22 116,32 137,34 140,39 140,45" fill="${INK}"/>` +
      `<polygon points="93,43 93,34 136,36 136,43" fill="${MID}"/>` +
      `<polygon points="95,25 108,25 113,32 95,32" fill="${HI}"/>` +
      // Pedestal & elevated 40-tube 122mm rocket launcher pack
      `<polygon points="44,45 48,34 62,34 66,45" fill="${INK}"/>` +
      `<g transform="rotate(-24 56 30)">` +
        `<rect x="18" y="20" width="66" height="15" rx="1" fill="${INK}"/>` +
        `<line x1="20" y1="24" x2="82" y2="24" stroke="${MID}" stroke-width="1.6"/>` +
        `<line x1="20" y1="28" x2="82" y2="28" stroke="${MID}" stroke-width="1.6"/>` +
        `<line x1="20" y1="32" x2="82" y2="32" stroke="${MID}" stroke-width="1.6"/>` +
        `<rect x="81" y="20.5" width="3" height="14" fill="${HI}"/>` +
      `</g>` +
      // 6x6 tandem rear + front off-road tires touching y = 60
      tire(34, 52, 8) +
      tire(53, 52, 8) +
      tire(122, 52, 8)
    );
  },

  // ZSU-23-4 Shilka: 6 road wheels, flat box hull, wide flat turret, quad 23mm barrels, raised Gun Dish radar
  ZSU() {
    const tr = trackBand(20, 112, 46, 60, 4.1, 4.1, [31, 44, 57, 70, 83, 96], 4.4, 49, 49);
    return (
      tr +
      // Flat boxy GM-575 hull
      `<polygon points="16,47 18,35 94,35 116,42 113,48 18,48" fill="${INK}"/>` +
      `<polygon points="20,44 21,37.5 92,37.5 110,43 108,45 20,45" fill="${MID}"/>` +
      // Wide flat boxy turret
      `<polygon points="34,35 37,24 88,24 92,35" fill="${INK}"/>` +
      `<polygon points="38,34 40,26.5 85,26.5 88,34" fill="${MID}"/>` +
      // Raised RPK-2 Tobol "Gun Dish" circular radar at rear of turret
      `<rect x="44" y="18" width="5" height="7" fill="${INK}"/>` +
      `<ellipse cx="52" cy="14" rx="5.5" ry="7.5" transform="rotate(-12 52 14)" fill="${INK}"/>` +
      `<ellipse cx="53.5" cy="14" rx="3.2" ry="5.5" transform="rotate(-12 53.5 14)" fill="${HI}"/>` +
      // Quad 23mm 2A7 gun barrels elevated forward-right
      `<line x1="87" y1="27" x2="128" y2="17" stroke="${INK}" stroke-width="2.4"/>` +
      `<line x1="88" y1="30.5" x2="129" y2="20.5" stroke="${INK}" stroke-width="2.4"/>` +
      `<line x1="88" y1="28.8" x2="126" y2="19" stroke="${MID}" stroke-width="1.2"/>`
    );
  },

  // Mi-24 Hind: heavy gunship, double-bubble tandem cockpit, drooped stub wing w/ pods, thick tail boom, 5-blade rotor
  MI24() {
    return (
      // Main rotor mast & blades
      `<rect x="74" y="10" width="6" height="9" fill="${INK}"/>` +
      `<rect x="20" y="8.5" width="114" height="2.6" rx="1" fill="${INK}"/>` +
      // Thick tail boom & swept vertical fin
      `<polygon points="10,27 15,12 24,12 27,29 58,28 58,39 14,34" fill="${INK}"/>` +
      `<polygon points="16,30 55,30 55,35 16,32.5" fill="${MID}"/>` +
      // Tail rotor
      `<circle cx="14" cy="16" r="5.5" fill="none" stroke="${MID}" stroke-width="1.8"/>` +
      `<line x1="14" y1="10.5" x2="14" y2="21.5" stroke="${INK}" stroke-width="1.8"/>` +
      // Bulky main fuselage & turbine intakes
      `<path d="M52 28 L60 18 L96 18 L112 27 L138 35 L144 42 L134 49 L62 49 L50 40 Z" fill="${INK}"/>` +
      `<path d="M57 34 L106 34 L134 43 L62 46 Z" fill="${MID}"/>` +
      // Iconic double-bubble stepped cockpit canopies
      `<ellipse cx="105" cy="26" rx="9" ry="5.5" fill="${HI}"/>` +
      `<ellipse cx="122" cy="33" rx="9" ry="5" fill="${HI}"/>` +
      `<path d="M96 26 Q105 19 114 27 Q122 27 131 34" fill="none" stroke="${INK}" stroke-width="1.6"/>` +
      // Drooped stub wing + rocket pod & ATGM pylon
      `<polygon points="66,34 94,34 88,43 62,42" fill="${INK}"/>` +
      `<rect x="70" y="42" width="18" height="6" rx="2" fill="${INK}"/>` +
      `<rect x="72" y="44" width="14" height="2.2" fill="${HI}"/>` +
      // Chin 12.7mm YakB turret
      `<circle cx="137" cy="49" r="3.2" fill="${INK}"/>` +
      `<rect x="139" y="48.2" width="11" height="2" fill="${INK}"/>` +
      // Tricycle landing gear resting on y = 60
      `<line x1="72" y1="49" x2="72" y2="57" stroke="${INK}" stroke-width="2.2"/>` +
      `<circle cx="72" cy="57.5" r="2.6" fill="${INK}"/>` +
      `<line x1="124" y1="49" x2="126" y2="57" stroke="${INK}" stroke-width="2"/>` +
      `<circle cx="126" cy="57.5" r="2.4" fill="${INK}"/>`
    );
  },

  // Ural-375D 6x6 supply truck: rounded Ural hood & cab, high-sided canvas tilt bed, 3 large off-road axles
  URAL() {
    return (
      // Chassis rails
      `<rect x="16" y="45" width="122" height="5" fill="${INK}"/>` +
      // High canvas tilt cargo bed
      `<polygon points="16,45 16,17 22,13 84,13 88,17 88,45" fill="${INK}"/>` +
      `<polygon points="19,35 19,18 23,15.5 82,15.5 85,18 85,35" fill="${MID}"/>` +
      `<line x1="35" y1="15.5" x2="35" y2="35" stroke="${INK}" stroke-width="1.2"/>` +
      `<line x1="52" y1="15.5" x2="52" y2="35" stroke="${INK}" stroke-width="1.2"/>` +
      `<line x1="69" y1="15.5" x2="69" y2="35" stroke="${INK}" stroke-width="1.2"/>` +
      // Rounded-nose Ural-375 cab
      `<polygon points="91,45 91,22 111,22 117,32 138,34 140,39 140,45" fill="${INK}"/>` +
      `<polygon points="94,43 94,34 137,36 137,43" fill="${MID}"/>` +
      `<polygon points="96,25 109,25 114,32 96,32" fill="${HI}"/>` +
      // 3 large off-road axles touching y = 60
      tire(34, 52, 8) +
      tire(53, 52, 8) +
      tire(122, 52, 8)
    );
  },

  // BMP-1K Command: BMP-1 hull + turret + telescopic command mast & multiple tall whip antennas
  BMPK() {
    const tr = trackBand(20, 114, 47, 60, 4.0, 4.0, [31, 44.5, 58, 71.5, 85, 98.5], 4.2, 49.5, 49.5);
    return (
      tr +
      // Long low pointed hull
      `<polygon points="16,47 18,35 78,35 124,43 116,49 18,49" fill="${INK}"/>` +
      `<polygon points="20,44 21,37.5 76,37.5 115,44 111,46 20,46" fill="${MID}"/>` +
      `<rect x="18" y="46" width="98" height="3.5" fill="${INK}"/>` +
      // Small BMP-1 turret & short 73mm gun
      `<polygon points="52,35 58,27.5 76,27.5 82,35" fill="${INK}"/>` +
      `<polygon points="56,34 60,29.5 74,29.5 78,34" fill="${MID}"/>` +
      `<polygon points="79,29.5 110,28.5 110,32 79,32.5" fill="${INK}"/>` +
      // Rear command radio mast (telescopic T-antenna) + twin whip antennas
      `<rect x="26" y="30" width="12" height="5" fill="${INK}"/>` +
      `<line x1="31" y1="30" x2="31" y2="5" stroke="${INK}" stroke-width="2"/>` +
      `<line x1="23" y1="7" x2="39" y2="7" stroke="${INK}" stroke-width="1.8"/>` +
      `<line x1="26" y1="12" x2="36" y2="12" stroke="${MID}" stroke-width="1.5"/>` +
      `<line x1="43" y1="35" x2="39" y2="9" stroke="${INK}" stroke-width="1.3"/>` +
      `<line x1="64" y1="27.5" x2="61" y2="8" stroke="${INK}" stroke-width="1.3"/>`
    );
  },

  // Su-25 Frogfoot: drooped nose, armored cockpit, shoulder wing with pylons, side engine nacelles, single swept tail fin
  SU25() {
    return (
      // Swept vertical tail fin
      `<polygon points="18,32 10,12 25,12 38,31" fill="${INK}"/>` +
      `<polygon points="20,29 14,15 23,15 32,29" fill="${MID}"/>` +
      // Fuselage with drooped nose
      `<path d="M18 33 L42 29 L114 29 L146 37 L144 41 L114 42 L22 38 Z" fill="${INK}"/>` +
      `<path d="M28 35 L134 36 L132 39 L44 39 Z" fill="${MID}"/>` +
      // Side engine nacelle
      `<rect x="52" y="31" width="38" height="9" rx="2" fill="${MID}"/>` +
      `<rect x="52" y="31" width="38" height="9" rx="2" fill="none" stroke="${INK}" stroke-width="1.4"/>` +
      // Armored canopy
      `<path d="M98 29 C104 22, 118 22, 126 30 Z" fill="${HI}"/>` +
      `<path d="M98 29 C104 22, 118 22, 126 30" fill="none" stroke="${INK}" stroke-width="1.6"/>` +
      // Shoulder-mounted wing edge + underwing rocket pods
      `<polygon points="62,29 94,29 90,33 64,33" fill="${INK}"/>` +
      `<rect x="74" y="41" width="14" height="4" rx="1" fill="${INK}"/>` +
      `<rect x="92" y="41" width="10" height="3.5" rx="1" fill="${MID}"/>`
    );
  },
};

export function platoonArt(type) {
  const fn = PLATOON_BODIES[type] || PLATOON_BODIES.M1;
  return svgWrap('0 0 160 64', fn());
}

// ============================================================
// rankBadge(level) -> SVG string, viewBox "0 0 40 40"
// 0 Green, 1 Seasoned, 2 Veteran, 3 Elite
// Progressive military chevron family, distinguishable at 20px without color.
// ============================================================
export function rankBadge(level) {
  const lv = Math.max(0, Math.min(3, Number(level) | 0));
  const chev = (y) => `<path d="M7 ${y + 9} L20 ${y} L33 ${y + 9} L33 ${y + 14.5} L20 ${y + 5.5} L7 ${y + 14.5} Z" fill="${INK}"/>`;
  const chevHi = (y) => `<path d="M9 ${y + 9.4} L20 ${y + 1.8} L31 ${y + 9.4} L31 ${y + 11.4} L20 ${y + 3.8} L9 ${y + 11.4} Z" fill="#b88c2e"/>`;

  let body = '';
  if (lv === 0) {
    // 0 Green: single bold chevron
    body = chev(14) + chevHi(14);
  } else if (lv === 1) {
    // 1 Seasoned: double chevron
    body = chev(9) + chevHi(9) + chev(18) + chevHi(18);
  } else if (lv === 2) {
    // 2 Veteran: triple chevron + bottom rocker arc
    body =
      chev(4) + chevHi(4) +
      chev(12) + chevHi(12) +
      chev(20) + chevHi(20) +
      `<path d="M8 31.5 Q20 38 32 31.5 L32 35.5 Q20 41.5 8 35.5 Z" fill="${INK}"/>` +
      `<path d="M10 32.8 Q20 38.2 30 32.8" fill="none" stroke="#b88c2e" stroke-width="1.3"/>`;
  } else {
    // 3 Elite: triple chevron + bottom rocker + centered 5-pointed star
    body =
      chev(2) + chevHi(2) +
      chev(9.5) + chevHi(9.5) +
      chev(17) + chevHi(17) +
      `<path d="M7 31 Q20 38.5 33 31 L33 35.5 Q20 42.5 7 35.5 Z" fill="${INK}"/>` +
      `<path d="M9 32.4 Q20 38.8 31 32.4" fill="none" stroke="#b88c2e" stroke-width="1.4"/>` +
      `<polygon points="20,24.5 21.6,28.5 26,28.7 22.5,31.3 23.7,35.4 20,33 16.3,35.4 17.5,31.3 14,28.7 18.4,28.5" fill="#b88c2e" stroke="${INK}" stroke-width="0.9"/>`;
  }
  return svgWrap('0 0 40 40', body);
}

// ============================================================
// medal(id) -> SVG string, viewBox "0 0 48 80"
// 'purple_heart', 'army_commendation', 'bronze_star', 'silver_star'
// Authentic 1985 US Army ribbon stripe colors & medallion shapes.
// ============================================================
function ribbonRect(stripes) {
  // Ribbon drapes from x=8..40 (w=32), y=4..42 (h=38) with subtle top/bottom bar & shade
  let out = `<rect x="7" y="3" width="34" height="3" rx="1" fill="#8d7232" stroke="${INK}" stroke-width="0.8"/>`;
  let x = 8;
  for (const [w, col] of stripes) {
    out += `<rect x="${x.toFixed(2)}" y="6" width="${w.toFixed(2)}" height="36" fill="${col}"/>`;
    x += w;
  }
  out +=
    `<rect x="8" y="6" width="32" height="36" fill="none" stroke="${INK}" stroke-width="1"/>` +
    `<polygon points="8,42 40,42 24,48" fill="${INK}" opacity="0.16"/>` +
    `<circle cx="24" cy="46.5" r="2.2" fill="none" stroke="#8d7232" stroke-width="1.4"/>`;
  return out;
}

const MEDALS = {
  // Purple Heart: white edge stripes, broad purple center; gold-bordered purple heart with profile bust
  purple_heart() {
    const rib = ribbonRect([
      [3.5, '#f5f2e8'],
      [25.0, '#5a2b7a'],
      [3.5, '#f5f2e8'],
    ]);
    const med =
      // Small green-leaf / Washington arms suspension clasp
      `<rect x="20.5" y="47.5" width="7" height="4.5" rx="1" fill="#3a6b35" stroke="${INK}" stroke-width="0.8"/>` +
      `<rect x="22" y="48.5" width="4" height="2.5" fill="#f5f2e8"/>` +
      // Gold-bordered heart medallion
      `<path d="M24 76 C14 68, 9 61, 10 55 C11 50.5, 16.5 49.5, 24 54.5 C31.5 49.5, 37 50.5, 38 55 C39 61, 34 68, 24 76 Z" fill="#c9a23b" stroke="${INK}" stroke-width="1.1"/>` +
      `<path d="M24 73.2 C16 66.5, 12 60.8, 12.8 55.8 C13.6 52.5, 17.8 52, 24 56.5 C30.2 52, 34.4 52.5, 35.2 55.8 C36 60.8, 32 66.5, 24 73.2 Z" fill="#5a2b7a"/>` +
      // Gold profile bust silhouette
      `<path d="M23 58 C25.5 58, 27 59.5, 26.8 61.5 L27.6 63 L26.5 63.8 L26.2 66 L28.2 69.5 L20.5 69.5 L21.8 65.5 C21 63.5, 21 59, 23 58 Z" fill="#d9b44a"/>`;
    return rib + med;
  },

  // Army Commendation Medal (ARCOM): white edge, wide myrtle green, 5 narrow white center pinstripes; bronze hexagon
  army_commendation() {
    const G = '#265c3a';
    const W = '#f5f2e8';
    const rib = ribbonRect([
      [2.0, W],
      [8.5, G],
      [1.2, W], [1.2, G], [1.2, W], [1.2, G], [1.4, W], [1.2, G], [1.2, W], [1.2, G], [1.2, W],
      [8.5, G],
      [2.0, W],
    ]);
    const med =
      // Bronze hexagon medallion
      `<polygon points="24,49 36,56 36,70 24,77 12,70 12,56" fill="#9c7244" stroke="${INK}" stroke-width="1.1"/>` +
      `<polygon points="24,52 33,57.5 33,68.5 24,74 15,68.5 15,57.5" fill="#b88c58" stroke="#6e4d29" stroke-width="0.9"/>` +
      // Stylized eagle & shield relief
      `<path d="M17 60 L21 62 L24 57.5 L27 62 L31 60 L28 65 L24 68.5 L20 65 Z" fill="#704e2a"/>` +
      `<rect x="22" y="61" width="4" height="5" rx="1" fill="#d4ab74"/>`;
    return rib + med;
  },

  // Bronze Star Medal: white edge, wide red, white, blue center, white, wide red, white edge; bronze 5-pointed star
  bronze_star() {
    const R = '#b52824';
    const W = '#f5f2e8';
    const B = '#1d3f7a';
    const rib = ribbonRect([
      [1.6, W],
      [11.4, R],
      [1.4, W],
      [3.2, B],
      [1.4, W],
      [11.4, R],
      [1.6, W],
    ]);
    const med =
      `<polygon points="24,48 27.6,57.8 38,58.2 29.8,64.6 32.6,74.8 24,68.8 15.4,74.8 18.2,64.6 10,58.2 20.4,57.8" fill="#9c7040" stroke="${INK}" stroke-width="1.1"/>` +
      `<polygon points="24,56.5 25.5,60.5 29.8,60.7 26.4,63.3 27.6,67.4 24,65 20.4,67.4 21.6,63.3 18.2,60.7 22.5,60.5" fill="#c79b63" stroke="#684722" stroke-width="0.8"/>`;
    return rib + med;
  },

  // Silver Star Medal: blue edge, white, wide blue, white, red center, white, wide blue, white, blue edge; gold star w/ silver center star
  silver_star() {
    const B = '#1d3f7a';
    const W = '#f5f2e8';
    const R = '#b52824';
    const rib = ribbonRect([
      [2.0, B],
      [1.6, W],
      [7.4, B],
      [2.2, W],
      [5.6, R],
      [2.2, W],
      [7.4, B],
      [1.6, W],
      [2.0, B],
    ]);
    const med =
      // Gold 5-pointed star
      `<polygon points="24,48 27.6,57.8 38,58.2 29.8,64.6 32.6,74.8 24,68.8 15.4,74.8 18.2,64.6 10,58.2 20.4,57.8" fill="#cfa33a" stroke="${INK}" stroke-width="1.1"/>` +
      // Laurel wreath ring
      `<circle cx="24" cy="62.5" r="5.6" fill="none" stroke="#8a681e" stroke-width="1.5" stroke-dasharray="2,1"/>` +
      // Inner silver star
      `<polygon points="24,57.5 25.3,61 29,61.2 26.1,63.4 27.1,66.9 24,64.8 20.9,66.9 21.9,63.4 19,61.2 22.7,61" fill="#e2e6e8" stroke="#6f757a" stroke-width="0.7"/>`;
    return rib + med;
  },
};

export function medal(id) {
  const fn = MEDALS[id] || MEDALS.bronze_star;
  return svgWrap('0 0 48 80', fn());
}

// ============================================================
// stamp(id) -> SVG string, viewBox "0 0 160 60"
// 'victory', 'held', 'lost', 'knocked_out', 'in_repair'
// Military rubber-stamp marks in --af- HUD palette.
// ============================================================
const STAMPS = {
  victory:     { label: 'VICTORY',     col: '#2c6e38', rot: -5, size: 22 },
  held:        { label: 'HELD',        col: '#3a462c', rot: -4, size: 24 },
  lost:        { label: 'LOST',        col: '#a62820', rot: -6, size: 24 },
  knocked_out: { label: 'KNOCKED OUT', col: '#a62820', rot: -5, size: 17 },
  in_repair:   { label: 'IN REPAIR',   col: '#9c6b12', rot: -4, size: 19 },
};

export function stamp(id) {
  const s = STAMPS[id] || STAMPS.held;
  const body =
    `<g transform="rotate(${s.rot} 80 30)" opacity="0.88">` +
      `<rect x="10" y="9" width="140" height="42" rx="4" fill="none" stroke="${s.col}" stroke-width="3.2" stroke-dasharray="38 1.5 52 1.2 46 1.5"/>` +
      `<rect x="15" y="14" width="130" height="32" rx="2" fill="none" stroke="${s.col}" stroke-width="1.3"/>` +
      `<text x="80" y="36.5" text-anchor="middle" fill="${s.col}" font-family="'Arial Black','Impact','SF Pro Display',sans-serif" font-weight="900" font-size="${s.size}" letter-spacing="1.6">${s.label}</text>` +
      // Subtle ink speckle / worn stamp breaks
      `<line x1="22" y1="11" x2="29" y2="49" stroke="#f7f2e4" stroke-width="0.9" opacity="0.45"/>` +
      `<line x1="128" y1="10" x2="122" y2="50" stroke="#f7f2e4" stroke-width="0.8" opacity="0.4"/>` +
    `</g>`;
  return svgWrap('0 0 160 60', body);
}
