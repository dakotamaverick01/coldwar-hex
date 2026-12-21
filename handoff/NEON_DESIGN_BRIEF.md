# Neon brief: four design jobs for Autumn Forge (Hof Gap 1985)

Written by Claude on 21 Dec 2026. Claude is building Stage 2 (supply, morale, HQ, touch controls) at the same time, in the game files.
Your jobs make new parts in **new files only**. Claude reviews them and wires them into the game.

## Ground rules (read first)
- Work on branch `neon/design` (already made from main). Push only to `neon/design`, never to `main`.
- Touch **only** files under `neon/`, plus append lines to `ASSET_CREDITS.md`. Do NOT edit anything in `tools/`, `mission-bridge.html`, `look-test.html` or `index.html`.
- Commits use the anonymous identity: `git -c user.name="dakotamaverick01" -c user.email="331769427+dakotamaverick01@users.noreply.github.com" commit ...`. No personal names anywhere.
- Assets: made by code, or CC0 / OFL / CC-BY with a line in `ASSET_CREDITS.md`. No textures over 256 px, no external downloads at run time except one font file (job 2).
- Each preview page loads three.js the same way the game does: `<script type="importmap">{"imports":{"three":"../vendor/three.module.js"}}</script>`. Test with `python3 -m http.server` from the repo root, then open `http://localhost:8000/neon/<page>.html`. It must also run on an iPhone (no hover, touch to orbit).
- Get the history right: 1985, the US 2nd Armored Cavalry Regiment on the Bavarian border near Hof, facing the Soviet 8th Guards Army. If you are not sure of a detail, write it as a `// UNSURE:` comment rather than guessing silently.
- Do the four jobs in order. Commit and push after each one, with the message `Neon job N: ...`.
- **When a job is done, reply with one line** (what you made and the file). No walkthrough.

## Job 1: Vehicle models (all 15)
File `neon/vehicles.js` with one export:
```js
export function buildModelGeo(THREE, Kit, type, side, PAL)  // -> { hull: BufferGeometry, turret: BufferGeometry|null, tX, tY }
```
This is the same contract as `buildModelGeo` in `tools/build_bridge_page_units.js` (read it, lines 40-185, and copy its `Kit` class and `PAL` palettes into your preview page). It must be a drop-in replacement.
- Units: +x is forward, y is up, the ground is y = 0. Keep today's game scale: M1 about 3.2 long and 1.6 wide, with other vehicles in true proportion to it.
- The turret is built around its own pivot. (tX, tY) is where that pivot sits on the hull. Use `turret: null` for vehicles without a turning turret.
- Budget: at most **1,500 triangles per vehicle** (hull and turret together). Use one vertex-coloured material, no textures, and at most 2 meshes. Use 8-10 segments on cylinders.
- `PAL[side]` keys: hull, dark, track, steel, light, wheel. You may add keys (for example canvas, rubber, glass) to your own copy of PAL. List the extra keys at the top of the file.
- Types (the `type` string is the body name):
  - US:
    - `m1`: angular turret, 105 mm gun, 7 road wheels, side skirts, bustle rack.
    - `m60`: M60A3, with a cast rounded turret, a big cupola and a searchlight.
    - `bradley`: M3, boxy, with a 25 mm gun and a TOW box on the turret's left.
    - `itv`: M901, an M113 hull with the folding "hammerhead" TOW launcher.
    - `m113`: the plain APC.
    - `m106`: an M113 with the big rear roof hatch and a 4.2-inch mortar.
    - `m577`: an M113 with the tall raised rear box, an antenna and a folded tent.
    - `m35`: **new**, a 2½-ton 6x6 cargo truck with a canvas top.
  - Soviet:
    - `t72`: T-72A, with a low dome turret, 125 mm gun, 6 big road wheels, rubber side skirts, a log and fuel drums at the rear.
    - `t64`: T-64B, with 6 small road wheels plus return rollers and gill armour.
    - `brdm`: BRDM-2, a 4x4 boat hull with a small cone turret.
    - `brdmat`: the 9P148, a BRDM-2 with a 5-tube Konkurs launcher.
    - `bmp`: BMP-1, a low wedge with a small 73 mm turret, the Malyutka rail and 6 road wheels.
    - `gun`: 2S1 Gvozdika, a long hull, 7 road wheels and a big rear turret with the 122 mm gun.
    - `ural`: **new**, a Ural-375 6x6 truck with a canvas top.
- Silhouettes matter most: the game is seen from 50-150 m up on a phone. Exaggerate what tells vehicles apart (gun length, turret shape, wheel count) a little rather than adding tiny parts.
- Preview `neon/vehicles.html`: all 15 vehicles in two rows (US and Soviet), on a light grass plane, with turrets slowly turning, a label and a triangle count under each, and touch to orbit.

## Job 2: HUD and NATO map symbols
1. `neon/nato.js` exports `natoSymbol(type, side, opts) -> SVG string`, drawn in MIL-STD-2525 / APP-6 style:
   - Friendly is a blue rectangle and hostile is a red diamond.
   - Icons:
     - armour: the oval
     - cavalry/recon: the diagonal slash
     - anti-armour: the upside-down V
     - mechanised infantry: the X plus the oval
     - mortar
     - self-propelled artillery: the dot plus the oval
     - HQ: the staff on the left
     - supply/transport
   - Add a platoon size mark (•••).
   - `opts` = { health 0-3, morale 'steady'|'shaken'|'broken', ammo 0-6, ammoMax, selected }.
   - Health, morale and ammo show as thin bars or pips under the frame.
   - It must read clearly at 34 × 26 px.
   - Unit `type` codes: M1 M60 M3 ITV INF M106 M577 M35 / T72 T64 BRDM ATGM BMP S2S1 BMPK URAL.
2. `neon/hud.css` plus `neon/hud-mock.html`: a static 390 × 844 iPhone mock-up of the game screen in one 1985 military look (field-map paper, olive and khaki, stencil headings).
   - Use the **same element ids and classes the game uses**, so the CSS can be dropped in: `#gTurn #gObj #gCard (.hd .l2 .l3 .cmds .ammo) #gEnd #gBanner #gFast #gUndo #gCine #gModal (.box .mis .seg .go .alt)`. Read the `hudCss` block in `tools/build_bridge_page_units.js` (around lines 400-455) for today's layout.
   - Show these states: a unit card with the Stage 2 tags (morale Steady / Shaken / Broken, ammo pips, "In supply" / "Out of supply", "In command"), the mission menu, the briefing, the end screen and a banner.
   - The look must sit inside the iPhone safe areas, with tap targets of at least 44 pt and text readable in sunlight.
   - Fonts: the system font for body text, plus at most one OFL stencil font (for example Stardos Stencil or Allerta Stencil), embedded as base64 woff2 under 60 KB.

## Job 3: Map dressing (village, bridge, border)
`neon/scenery.js` exports builders that each return a `THREE.Group` and take a context object:
```js
ctx = { THREE, height(x,z), waterY(x), riverZ(x), patch(material) }   // patch() adds the game's fog/look; call it on every material
export function buildStoneBridge(ctx, { length, width, deckY })        // two- or three-arch sandstone road bridge, parapets, centred at 0,0, running along z
export function buildChurch(ctx)                                       // Franconian village church: nave, tall pointed spire, clock faces, churchyard wall
export function buildFarmhouse(ctx, seed)                              // half-timbered (Fachwerk) house, steep red tile roof; seed varies size and colours
export function buildBarn(ctx, seed)                                   // barn / Scheune with a big door, plus a walled yard option
export function buildBorderStrip(ctx, { from:[x,z], to:[x,z] })        // inner-German border: East German metal mesh fence, control strip, BT-11 watchtower, black-red-gold GDR posts, Bavarian "HALT! HIER GRENZE" signs on the west side
export function buildRoadSign(ctx, { text, kind })                    // yellow German town sign, white direction sign
```
- 1 unit = 12.5 m on this map, so a house is about 0.9 × 0.7 units. Everything sits at local y = 0 (Claude places it on the ground).
- Use vertex colours or tiny canvas textures, and merge each builder into 1-3 meshes.
- Total budget when placed (1 bridge, 1 church, 25 houses, 10 barns, 3 km of border, 10 signs): at most **150k triangles and 20 draw calls**. Repeated items should be shareable geometry (Claude will instance them).
- Preview `neon/scenery.html`: each builder on a plain ground plane, with labels and triangle counts, and touch to orbit.

## Job 4: Three new missions (data only)
`neon/missions.js` exports `NEON_MISSIONS`, an array in exactly the format of `MISSIONS` in `tools/game_rules.js` (around line 437).
- Read the three existing missions and `setupMission` to see what each field does.
- Use ids 4, 5 and 6. Use a mix of types, with at least one each of `hold`, `capture` and `destroy` across all six missions.
- Units may include the new trucks `M35` (US) and `URAL` (SU).
- The map is fixed: river rows −1..3 with the bridge at hex (0,0), the village at rows 1-3, the north road to r −20 (the Soviet side) and the south road to r 20.
- Objectives may be the existing names (`'bridge'`, `'village'`, `'hill'`) or a new object `{ name, hexes: [[r,c],...], pts }`. Claude will add support for the new form.
- Each mission has 10-14 US units and a fair Soviet force in waves.
- The brief is under 300 characters, in plain words. Add a `history` field (under 400 characters) on what real event or plan inspired the mission, with a source URL.
- Grounding: 2nd ACR covering-force doctrine, Soviet forward detachments and reconnaissance, and the Hof and Saale border area. Use real place names only where they are verified, and say so in the `history` field.
- You cannot run the balance test (it lives in `tools/`). Claude will balance the missions with 1,000 computer games each.

## Done when
Four pushes on `neon/design`, each preview page opening with no console errors, budgets met (put the triangle counts on the preview pages), and one line per job in your reply.
