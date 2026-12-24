# START_HERE: Autumn Forge (Cold War hex strategy game)

Read this first every chat. It is the current state and overrides older docs (including claude/working-agreement.md where they disagree).

## LOCKED (decided 2026-10-25)
- Setting: late Cold War, hypothetical 1985 Central Front in West Germany. NATO vs Warsaw Pact. (2026-10-25)
- Play style: turn-based, solo vs computer opponent. (2026-10-25)
- Look: real 3D hex terrain with elevation, not a flat painted map. Beauty comes mainly from lighting, fog, shadows, colour grading and terrain depth. (2026-10-25)
- iPhone first: it must be playable and testable on the builder's iPhone from anywhere, via a private web link set up before features are built. This is the main lesson from CWG3. (2026-10-25)
- Must be postable on itch.io: only own work, CC0 or open-licensed assets, each logged in ASSET_CREDITS.md with source and licence. (2026-10-25)
- iPhone link works (confirmed by builder 2026-10-25): https://dakotamaverick01.github.io/coldwar-hex/ (GitHub Pages, auto-updates on every push to main). (2026-10-25)
- First map: a real region, the Hof Gap in northeast Bavaria (secondary approach, low pressure to be perfect). No more invented places. Real terrain from public-domain elevation data; rivers, forests and towns from OpenStreetMap (credit required, log in ASSET_CREDITS.md). Facts about the region to be verified before locking details. (2026-10-25)
- WORLD LOOK (decided 2026-10-25): a living, immersive 3D map, NOT a painted map. Terrain is one continuous landscape; the hex grid is hidden and fades in softly only when needed (near the finger or a selected unit). (2026-10-25)
- Camera: default high angle, about 50 degrees looking down, close to a tabletop view; swoops down low for action moments. (2026-10-25, after look test)
- Mood: clear, bright autumn morning by default, crisp soft-edged shadows, light haze only far away. Misty dawn comes back later as an occasional weather option. Day/night cycle stays LOW priority. (2026-10-25, after look test)
- Visual reference: Field of Command (an indie WWII game), from builder's screenshots. Reference only: we copy nothing (no assets, names or layouts), and the screenshots are NOT stored in the public repo. What we take from it: high camera, clear light, sandy textured ground, dense small props, clean realistic-leaning models, puffy smoke. (2026-10-25)
- Units on the map: a squad is 4-6 soldier models; vehicles are single models. (2026-10-25)
- First wow for the next build: textured ground and props (fences, telegraph poles, railway, hedgerows, grass tufts, tracks, rocks). (2026-10-25)
- Smoke style: big puffy "cotton ball" clouds (cheap on phones, very readable). (2026-10-25)
- Wow factor is the goal. Motion wanted: moving units with dust, tracers and explosions; wind in trees, flowing river, village smoke; ambient life (birds, traffic, sound). Pick a few hero effects per phone budget instead of everything at once. (2026-10-25)
- Sound and music come LAST in this project. Hard rule from the builder. (2026-10-25)
- Hero effects: battle swoop (dust, tracers, puffy smoke), wind in trees, flowing river. (2026-10-25)
- Land style: clean, realistic-leaning diorama: textured ground, lots of small props, readable models. (2026-10-25, replaces "stylized high-end miniature")
- Vehicles: detailed, realistic-leaning models; this now matches the land, so the style clash is settled. Licence rule stands: built in code, or CC0/CC-BY models, each checked and logged. (2026-10-25)
- Before building the map, do a short "look test": 2-3 versions of the same terrain patch on the iPhone link so the builder reacts to pictures. (2026-10-25)
- Source of truth: a GitHub repo. Keep a handoff note in the repo so work can continue if usage runs out. (2026-10-25)
- Budget: steady over a few weeks, about 90% of weekly usage, the rest kept for his job. Haiku for filing and git, Sonnet for building, Opus for look and rules. Tell him before switching. (2026-10-25)
- Public material never mentions the builder's profession. (2026-10-25)
- Other AIs (Grok, Gemini): allowed for art prompts, image generation and overflow brainstorming when Claude usage is low. They do not make decisions; their output goes into the repo and gets reviewed by Claude. Prompts for them must be self-contained and copy-paste ready. This relaxes the old "art only" rule. (2026-10-25)
- Structure: repo is the single source of truth (START_HERE.md, HANDOFF.md, one plan). Haiku acts as chief of staff (status, tasks, decision log, git, work orders). Sonnet builds. Opus only for look and rules calls. (2026-10-25)

## GAME DESIGN LOCKED (2026-10-25, full design in PLAN.md "GAME DESIGN v2")
- Scale: company level, turn-based "Company of Heroes" feel. You command one NATO company of 10-15 units (squads and single vehicles). Hexes about 100-150 m. Mission maps 2-3 km, real Hof Gap spots. (2026-10-25, replaces battalion scale)
- Player side: NATO first. Enemy outnumbers you 2-3 to 1 and arrives in waves. (2026-10-25)
- Turns: you move all units, then they move. Each unit has 2 action points (move, shoot, dash, hunker down, overwatch, enter building). (2026-10-25)
- Systems in: cover and suppression, garrisoned buildings that take damage, ambush bonus (overwatch removed, see v3), fog of war, hit chance shown before you commit. (2026-10-25)
- Systems out: capture points and resource economy, mid-battle call-ins (beyond a few off-map strikes), escalation/nuclear mechanic. (2026-10-25)
- Missions: varied goals with delay at the heart (hold the bridge, ambush, escape, rescue). 20-30 minutes, 10-15 turns each. (2026-10-25)
- Campaign: one company across 6-8 linked missions in the first 72 hours; named squads, veterancy and losses carry over. (2026-10-25)
- Tone: grounded tension. Quiet beauty broken by violence. (2026-10-25)
- Living screen, three layers: (1) units always show their state (turret scanning, crew in hatch, dug-in, overwatch lock, hunkered, suppressed flinching, garrison muzzles in windows); (2) every action plays out live (bounding moves, dust, tracers, casualties, camera swoops); (3) a cosmetic background war that ignores turns (horizon artillery, jets, flares, burning wrecks, dust from unseen enemies). Layer 1 is built first. (2026-10-25)
- Enemy turn: you watch it, camera follows, overwatch shots in slow motion, fast-forward button. (2026-10-25)
- Soldiers: built in Blender from the start as our own work, period-correct (US 1985 woodland uniform and PASGT helmet; Soviet khaki and steel helmet). Free CC0 animations may be borrowed if the skeleton matches, each logged. Needs the builder's computer on with Blender connected. Far away, cheap stand-in images. Vehicles: rigid-part models (code or Blender). (2026-10-25)

## GAME DESIGN v3 LOCKED (2026-10-25, from the Gemini decision record + builder answers; detail in PLAN.md "DESIGN v3")
- REOPENED AND REPLACED: overwatch is deleted. Instead an AMBUSH BONUS: a unit that is hidden (hunkered/dug in/in cover) and not moved gets a first-shot accuracy bonus when an enemy walks into its sight. Same idea, no reaction-fire rules. (2026-10-25)
- Roster, mission 1 (11 units): 1 command vehicle (M113/M577), 1 M1 + 2 M60A3, 3 M3 Bradley scout vehicles, 2 M901 ITV, 1 engineer squad in an M113. Off-map mortars: 4 fire missions (HE or smoke, 1-turn delay). Bradleys drop 2-3 man scout teams (scout team size to verify). (2026-10-25)
- Board size: BIGGER EVERYWHERE, about 32 x 40 hexes (4 x 5 km) instead of 20 x 27. Tanks must feel fast. (2026-10-25)
- Movement (hexes per action point): fast vehicles (M1, Bradley, BMP, T-80) 3 off road / 5 on road; slower vehicles (M60, ITV, M113, BRDM-2) 2 off road / 4 on road; infantry 1; woods and villages cost 1 hex per point for everyone; dash doubles. Numbers are a starting table, tuned by play. (2026-10-25)
- Turn = about 3 minutes of battle; 12 turns = about 35 minutes; clock ticks 3 min per turn; mortar delay 1 turn. (2026-10-25)
- Building hit points: house 4, barn/stable 5, church 8; at 0 they become rubble (light cover), occupants take no collapse damage. Names: "half-timbered house", not "stone farmhouse". (2026-10-25)
- Campaign: a straight line of about 6 missions first; supply points are earned in a mission and spent ONLY between missions; branching routes later. (2026-10-25)
- Enemy tank types: Claude verifies the history, then proposes waves for the builder's OK (see HISTORY CHECK). (2026-10-25)
- Adopted from the Gemini record (proposals, tunable): 2 AP per unit; flat armour reduction; 3 HP vehicles, 6-man squads; soft vs anti-armour firepower; sight 8 hexes (scouts 12) scaled to the bigger map later; gun/TOW range 16, autocannon/MG 8, small arms 3; cover +0/+1/+2; hit chance shown as a percent; suppression pinned at 50%, broken at 100%; vehicle statuses (immobilised, turret jammed); command aura 5 hexes +10% accuracy; leader-loss penalties; engineers wire a bridge (1 AP a turn, 4 turns) then blow it; smoke 3x3 for 2 turns; hull-down +1; slow-turtle enemy recon; red smoke one turn before enemy artillery; 3-tier grade Decisive/Tactical/Marginal. (2026-10-25)

## HISTORY CHECK (2026-10-25, status: PARTLY VERIFIED)
- Confirmed (Wikipedia): 2nd Cavalry Regiment was in West Germany 1958-1991 with bases at Nuremberg, Feucht, Bindlach, Amberg, Bamberg; border mission ended 1 March 1990. M3 Bradley carries a crew of 3 plus a 2-man scout team; first Bradleys fielded March 1983 (to the 2nd Armored Division). GSFG 1987: 1st Guards Tank Army at Dresden (4 tank, 1 motor-rifle division), 8th Guards Army at Weimar-Nohra (1 tank, 3 motor-rifle divisions); majority of GSFG tanks T-72 (about 1987).
- NOT confirmed (web sources thin): exact 2nd ACR M1/M3 fielding dates (my memory: M1 and M3 reached 2nd ACR in the second half of the 1980s, so a late-1985 mix with M60A3 and M113 is plausible but unproven); which Soviet army would hit Hof (1st Guards Tank Army from Dresden is the best guess); whether T-64/T-80 or T-72 would lead there; TOW minimum range (real TOW needs roughly 65 m; game: no shot inside 1 hex); callsign conventions.
- Game rule until proven wrong: label enemy tank types as "T-64A / T-72A / T-80" mix, keep the player mix as stated, and mark every claim in any public page as "approximate".

## SUPERSEDED (kept for history)
- "Dawn at the Narrows", ancient era, one-battle diorama (2026-10-24). Dropped 2026-10-25.
- Battalion-level operational scale (Panzer General style, 1 km hexes, battalion = 3-5 models) and design v1. Replaced 2026-10-25 by company scale.
- Misty cold dawn as the fixed mood; low cinematic default camera; "stylized high-end miniature" land. All replaced 2026-10-25 after the look test and the Field of Command reference.

- LOCKED 2026-10-25: Map data decision. The public OpenStreetMap servers failed twice from the builder's phone (busy, 502). We build Task 2 on the real elevation data only. River, roads, bridge and buildings are labelled stand-ins placed by hand from the terrain. Real OSM data (osm-fetch.html, or an overpass-turbo.eu export from a laptop, or a retry when Europe is asleep) can be swapped in later without redoing the map. Reopen only if the stand-ins block the game.

- LOCKED 2026-10-25: Cavalry troop equipment is a historical mix of older and newer vehicles (for example M60 and M113 alongside some M1 and Bradley). A wide range of unit types is a hallmark of the game. Exact roster is set when units are built.

- LOCKED 2026-10-25: Game name is **Autumn Forge**. It covers the whole series; each battle is a subtitle (first: Hof Gap). Named after the real NATO exercise series, public history, not a clone of any game. Public pages say "not affiliated with NATO" and never mention the builder's profession. Page copy drafted in store/itch_page_autumn_forge.md. Still to check by hand: type "Autumn Forge" into itch.io search before publishing.

## STAGE 1 (21 Dec 2026, Claude): one playable mission, plan in the "Hof Gap '85 plan" doc
- Direction re-locked by the owner 21 Dec: straightforward turn-based strategy. 6 unit classes (tank, scout, anti-tank, infantry, artillery, HQ), four commands only (Move, Attack, Dig in, Rest; a unit may move then attack, missiles cannot fire after moving), win on points (Capture / Hold / Destroy goals). No fallback lines or deadlines.
- Rules: tools/game_rules.js (unit table, sight + dead ground by real height, combat odds shown = odds rolled, enemy AI with honest fog, objectives, points and grade). Ported ideas from CWG3; pure logic, no drawing.
- Page: mission-bridge.html (assembled as before; game_rules.js is inlined before tools/build_bridge_page_units.js). Mission 1 "Hold the Saale crossing": 12 US units vs 12 Soviet + 7 arriving turn 5; Bridge 150, Village 100, Hill road 75.
- Balance test: node tools/sim.mjs 100 (computer vs computer, about 15 s; uses tools/terr_cache.json dumped from the page). Last run: US side wins some grade in 64 of 100.
- Test hooks: ?auto=1 (computer plays both sides), ?speed=10, ?pr=0.6. Full automated playthrough ran turn 1-12 with no errors.

## OVERNIGHT BUILD (21-22 Dec 2026, Claude): 3 missions, effects, smarter AI
- Menu: pick mission (1 Hold the Saale crossing, 2 Retake the village = Capture, 3 Ambush on the Hof road = Destroy, column exits south edge) and Easy / Normal / Hard. Briefing card, end screen with Play again / Choose mission. Missions are data in MISSIONS (tools/game_rules.js).
- Rules added: automatic ambush bonus (x1.3 if the shooter has not moved and is unseen), mortar/artillery smoke (blocks sight, 7 hexes, lasts to end of next turn), undo last move (only if it showed no new enemy), difficulty = Soviet accuracy + units dropped/added.
- Soviet AI: recon first, main body waits until turn 3 or contact, artillery and smoke before assaults, waves, roles per mission.
- Visuals: code-made detailed vehicles for all 13 types (hull + turning turret), muzzle flash, glowing tracers, missiles with smoke trails, falling shells, dust and blast, burning wrecks, smoke screens, dug-in berm, suppressed shake, Battle cam toggle (low side-on view of each shot), press-and-hold a unit = what it can see.
- Balance (node tools/sim.mjs 1000 all normal; computer vs computer, US any win): Hold 73%, Capture 68%, Destroy 66% (300 games).
- Checks: automated playthrough of all 3 missions (?m=N&auto=1&speed=10&pr=0.6) with no errors; tap test of menu, move, undo, hold-to-see, smoke. Draw cost in mission 1: 170 draw calls, about 1.0M triangles (mostly trees).
- Meshy vehicles NOT made: no Meshy sign-in in the cloud workspace.

## STAGE 2 (21 Dec 2026, Claude): supply, morale, HQ, map-app controls
- Controls (the owner picked "Map-app"): one finger slides the map (ground stays under the finger, flick glides), pinch zooms, two-finger twist turns, two fingers dragged up/down tilt. Two-finger gestures are judged once per frame (twoFingerStep in build_bridge_page_cam.js) because each finger's move arrives separately.
- Still 4 commands. New, all automatic: supply trucks (M35 / Ural-375, 12 loads, units within 2 hexes get +2 ammo at turn start; Rest refills 3 only in reach), morale 0-10 replaces suppression (Steady 6+, Shaken 3-5 = 0.7 accuracy + half move, Broken 0-2 = falls back at turn start, cannot attack), HQ command range 4 (accuracy x1.1, +1 morale a turn; losing the HQ shakes everyone by 2).
- UI: morale strip on badges (green/amber/red, flag when broken), card tags (morale, In/Out of supply, In/Out of command), gold ring = truck reach, purple ring = HQ range, "+2 ammo", "Rallied", "Falling back" texts.
- Soviet AI shoots trucks and HQs first (x1.5), keeps its trucks hidden near units that need ammo.
- Neon's design jobs are on branch neon/design (brief: handoff/NEON_DESIGN_BRIEF.md); not wired in yet, waiting for the owner's OK on stills.
- Neon's work wired in 21 Dec: neon/vehicles.js (all 15 vehicles), neon/nato.js (NATO symbols on map badges), neon/hud.css (1985 field-map HUD), neon/missions.js (missions 4-6, balanced by Claude: 73/66/57% over 150-200 games). assemble_bridge_page.py wraps each neon file so its names stay private. From neon/scenery.js only the stone bridge, the inner-German border strip (just past the north edge, trees cleared, gap at the road crossing) and a Hof direction sign are used: the game's own houses and church (world_buildings.js) are already more detailed than Neon's, so Neon's roof fix is not needed.

## PHONE-TEST FIXES (21 Dec 2026, Claude, from the owner's first full phone test)
- Battle cam: the camera goes over the shooter's shoulder (shooter's own badge hidden), then cuts to the target while the round flies (only for shots over 30 units; artillery cuts before the shell lands). Was: camera parked between the two units.
- "Next unit ▸ (n)" button bottom left: jumps to the next of your units that can still act.
- Move hexes are white; orange = from there you would have a line of fire on a known enemy; the picked hex is green. Objective hexes keep blue/red rings, so they no longer blend with move hexes.
- Move preview: after picking a hex, enemies you could shoot from there get red rings and the card says "From there: a shot at T-72 47%".
- Neon visual pass wired in 21 Dec (the owner: "wire in all 3"): neon/fx.js (all battle effects: muzzle flashes, tracers, impacts, burning wrecks, dust, smoke-screen billow; tracer width halved by Claude), neon/vehicles.js v2 (camo, commanders, stowage, baked shading, max 2,428 tris), neon/infantry.js (squads beside INF / BMP units: firing line when standing, foxholes when dug in, hidden while driving; scaled 1.3x for readability). Cost: same draw calls, about +2% triangles.
- the owner's 3rd test (21 Dec): moving a dug-in unit left its earthworks on show (rule cleared it, the picture wasn't redrawn; fixed in playerMove). Orange move hexes now mean "move there and you can still fire this turn" (not for missile carriers, river hexes, no ammo or broken units); yellow = in sight but a missile shot only next turn.
- Infantry takes ground (the owner's pick, 21 Dec): only infantry (INF, BMP) can capture an objective, vehicles only block; a squad that did not drive this turn is "on foot" (x0.85 to hit in the open, +1 anti-tank power and x1.15 accuracy within 2 hexes: Dragon / RPG-7); attacking AI vehicles leave objective hexes free for their infantry. Extra squads in missions 1, 2, 3, 4, 5, 6 and extra Soviet BMPs; balance over 150 games each: 75 / 73 / 58 / 73 / 63 / 69%.
- Badges, buttons and objective tags are hidden while the battle camera runs (body class `lvc`, see "Living battlefield").

## NOT YET (undecided)
- Tech stack (proposal: Three.js, a free 3D library for web pages; hosted free on GitHub Pages).
- Vehicle models: decide when we reach them. Default plan is simple stylized vehicles built in code, CC0 packs for scenery.
- Exact unit roster and numbers (draft in PLAN.md; historical units in the Hof Gap sector still to be verified), enemy AI details, supply.
- Camera style and cinematic moments.
- Art palette and mood board.
- CWG3 files: not found here. Builder may drop in a zip or repo link for review.

## LOOK TEST (Task 1, built 2026-10-25)
Result: none of A, B, C chosen; builder pointed to the Field of Command reference instead (see LOCKED). A, B, C stay on the page for comparison.
Task 1b DONE 2026-10-25 (built by Opus in the same chat): look D "Clear morning" is now the first look on the page. Adds: high tabletop camera (35 degree lens), clear light, ground detail drawn per pixel in every look (sandy and grass patches, crop rows, dirt roads with wheel ruts, railway ballast), a railway with sleepers and rails, telegraph poles with sagging wires, a stone arch bridge on a side road, fences and hedgerows on field edges, about 16,000 grass tufts (hidden when zoomed far out), rocks, anti-tank obstacles by the bridge, rounder broadleaf trees, houses with chimneys, placeholder tanks in two groups of 3.
Measured (software browser): about 720,000 triangles and 82 draw calls per frame including shadows. Over the 600k/60 target; the automatic resolution drop covers it for now. First trims if the iPhone struggles: fewer spruces, no tree shadows when zoomed far out.
- Page: https://dakotamaverick01.github.io/coldwar-hex/look-test.html.
- One code-made stand-in valley shaped like the Hof Gap (forested ridges, river, fields, village with church), about 9,500 trees.
- Three switchable looks: A Misty dawn, B Tilt-shift miniature, C Painterly glow. All share wind in the trees, flowing river, chimney smoke, drifting valley mist, a hex grid that fades in around the finger, two labelled placeholder tank shapes.
- Camera: drag to turn, pinch to zoom (camera swoops lower as it zooms in), two fingers to slide, Overview / Low view buttons.
- Phone safety: resolution drops automatically if frames get slow; a small fps readout shows top right.
- Tested only in a software (no graphics chip) browser at iPhone size; real iPhone smoothness still unconfirmed. Builder checks the fps readout on his phone.
- No new outside assets (all shapes, textures and effects are made by code).

## BRIDGE MAP (Task 2, built 2026-10-25 by Sonnet)
- Page: /mission-bridge.html. Real Hof elevation (a rotated 3 x 3.5 km crop of data/hof_heights.bin around a Saale reach near Hof), river line traced from the elevation by code, in look D. Board = 20 x 28 hexes (hex = 10 units = 125 m; 1 unit = 12.5 m). Grid button toggles the hexes; touch the land to light them.
- World frame: +x runs upstream along the river, +z is your bank (WSW), -z is the enemy side. No mirror. River crosses the middle; the bridge is at x = 0.
- STAND-INS (labelled on screen, swap later): the bridge and the roads. (Village and farm are now built by the buildings kit.) Trees and fields are made by code from slope and height, not real land use. Vertical scale is stretched 1.4x so hills read from a tabletop camera.
- Visual stage (21 Dec): tools/visual_stage.py runs last in assemble_bridge_page.py and patches the assembled page with tools/visual/edits.py (a list of rep(old, new); it stops with NOT FOUND if an anchor moved). Parts: grass.js (crops), impostors.js (tree cards), battle.js (kill camera, slow motion, turret toss, craters, track marks), weather.js (one look per mission), berm.js (earthworks), river.glsl, props.js (places neon/props.js). neon/vehicles_hi.js is swapped in within about 36 units of the camera. Checks: tools/visual/playthrough.cjs (plays a mission on a virtual clock and saves frames) and tools/visual/shot.cjs (iPhone-size stills); both need python3 -m http.server 8123.
- Rebuild: tools/make_bridge_map.py makes data/bridge_heights.bin + data/bridge_map.json. mission-bridge.html is assembled by tools/assemble_bridge_page.py from look-test.html pieces plus tools/build_bridge_page_*.js (edit those, then run the script from the repo root). Do not hand-edit mission-bridge.html.
- Tested in a software browser only (about 550k triangles at overview, 60-80 draw calls). iPhone fps not yet confirmed. Real OpenStreetMap roads, bridge and buildings can replace the stand-ins later.
- LOOK PASS 1 (Opus, 2026-10-25), all procedural, no image files, built to carry over to every map:
  - tools/world_look_ground.glsl: the shared ground shader. Farmland parcels (24 units) each with their own direction, cut into long strip fields of varied width/length with grass margins and wider lanes; some parcels are whole meadows. Grass streaks and dry tufts up close; dark mottled forest floor; dirt roads with ruts and a dry verge; macro colour drift. Inputs any map provides: vertex colour, aKind (x open grass, y farmland, z forest), uRoadTex (distance to roads).
  - Terrain vertex pass: baked ambient occlusion (hollows darker, crests lighter); farmland wherever ground is open and gentle; duller olive meadow colours.
  - Water: richer deep colour, sky sheen from above, shallow green-brown edge, foam flecks at the banks.
  - Drifting cloud shadows on everything (uCloud, 0.22); chimney smoke from 8 houses; fruit-tree rows along stretches of road; denser forests (about 17k trees).
  - Hex grid: thin light line with a soft dark halo, fades when zoomed far out. Fog stays clear within 90 units of the camera, hazes beyond.
  - Measured at overview (phone size): contrast 0.39 -> 0.45, saturation 0.16 -> 0.19, mean brightness 0.63 -> 0.51 (less washed out). About 590k triangles, 86 draw calls at overview (the previous version ran 60 fps at 550k / 77).
  - Backup branch before this pass: backup/before-map-look-pass.
- DETAILED TREES (replaced 22 Dec, see "AAA look"; EZ-Tree is gone): close trees swap to detailed shapes made with EZ-Tree (MIT, copied to tools/ez-tree, used at build time only: node tools/make_trees.mjs -> data/trees.bin + trees.json, 6 shapes, 2.3k-3.9k triangles each). Leaf and bark textures are drawn in code (tools/world_trees_detail.js); the library's own images are NOT used (leaf images have no stated source). Swap happens within about 14-40 units of the view centre when zoomed in, at most 150 spruce and 105 broadleaf, only trees in view. If frames get slow, the page first cuts detailed trees (readout "trees NN%"), then sharpness.
- TREE SWAP SOFTENED + VILLAGE (Opus, 2026-10-25): trees now cross-fade over 0.7 s with a fine dither (no hard pop), and far trees have layered/fuller shapes. The stand-in boxes are replaced by a code-made Franconian village kit (tools/world_buildings.js, shared by every map): courtyard farms laid out along the roads (half-timbered farmhouse gable-on to the road, plank barn with gate, stone stable, woodpile, manure heap, henhouse, outhouse), orchards behind the farms, a church with a slate spire, and one farm on the enemy bank. Timber frames, windows, shutters, doors, tiles, planks and stone are painted by one building shader; all buildings are one mesh. About 23 buildings groups. Overview now about 830k triangles (phone was 60 fps at 1M+ zoomed in).
- PERFORMANCE PASS (Opus, 2026-10-25): builder saw about 35 fps zoomed in. Changes: detailed trees no longer draw their own shadows (the simple tree's solid shadow stays), the land no longer shadows itself, slightly fewer detailed trees, and the speed control now aims for 55+ fps (fewer detailed trees first, then sharpness down to 1.25x; steps back up after 20 s of steady 60). Measured on the same views: village view 1.19M -> 0.89M triangles drawn per frame.
- HANDOFF TASKS (2026-10-25): handoff/ holds self-contained jobs for a cheaper AI: H1 hex maths + tests, H2 terrain table per hex, H3 housekeeping (Haiku, in Claude Code), and ART_PROMPTS.md (Grok/Gemini, art only). Each works on its own branch; Claude reviews and merges. The map page now also exposes forestAmount, roadDistAt, riverDist, slopeAt, waterY, nearLot on window.__lt for H2.
- PHASE B1 BUILT (Sonnet, 2026-10-25): units on the map. tools/hex.js (hex maths, 12 tests: node tools/hex.test.mjs) is inlined into the page. Board enlarged to 41 rows x 31-32 hexes (1,291 hexes, about 4 x 4.4 km). Terrain class per hex is worked out live (river 40, bridge 1, road 62, village 6, woods about 325, open the rest; "Terrain" button colours them). 10 code-made vehicles with badges (Gemini's record said 11 but its list adds up to 10: 1 command, M1, 2 M60, 3 Bradley, 2 ITV, 1 engineer M113): tap one, blue hexes show where it can go this turn (2 action points, fast 3 hexes off road / 5 road, slower 2 / 4, woods and village 1 per point, river blocks except the bridge), tap a blue hex to preview the route, tap it again to drive. End turn resets points and moves the clock 3 minutes. Code: tools/build_bridge_page_units.js. Not yet: enemy, shooting, fog of war, unit state animations, a second village (the bigger board is mostly empty fields and forest), real phone fps check at the new size.
- NOT DONE here: units, action points, enemy, fog of war (Phase B onward in PLAN.md); sound; textures polish; Opus look pass is the next step.

## NEXT
1. DONE: builder checked look D on his iPhone: steady 59-60 fps, "looks stunning"; wants real textures and shaders later. Performance headroom confirmed.
2. Task 0 (Sonnet) PART 1 DONE 2026-10-25: real Hof Gap elevation saved in /data, check page built. PART 2: the first phone download page failed on both servers (cause unknown; probably the single huge 15 x 15 km request with all buildings). REBUILT 2026-10-25 (Sonnet): /osm-fetch.html now has a Step 0 server test, downloads file 1 in 9 small tiles with automatic retries across 4 servers, plain-English errors, and builds the buildings file only for a 3 km square around the chosen bridge. Tested against a pretend server only; not yet tried by the builder on the real servers. Laptop fallback if it still fails: overpass-turbo.eu export. WAITING ON THE BUILDER: the OpenStreetMap server is blocked in the workspace, so the builder saves two small files from his iPhone with osm-fetch.html and attaches them in chat (steps in the last report). Then Claude shrinks them (file 1 first; buildings only after the bridge location is picked) into data/hof_features.json, adds them to data-check.html, and finishes Task 0.
3. Then Task 2: one 2-3 km mission map (the bridge) on real terrain in look D with small hexes (reuse the ground shader and props code from look-test.html). Then units with 2 action points.

## DATA (Task 0, 2026-10-25; box not yet confirmed by the builder)
- Box (about 15 x 15 km, centre 50.3325 N, 11.8955 E): south 50.26505, north 50.39995, west 11.78984, east 12.00116. Hof (50.317 N, 11.917 E) is inside, lower right of centre; the Saale valley runs from the lower right to the upper left.
- Local map units: metres east (x) and north (y) of the centre, box is -7500 to +7500 in both. Exact formulas are in data/hof_heights.json.
- Elevation: data/hof_heights.bin (720 KB) and hof_heights.json. 600 x 600 samples, 25 m apart, 449 to 671 m, read with height = base + value * 0.1. Made by tools/make_heights.py from AWS Terrain Tiles (EU-DEM / SRTM). Source resolution is about 24 m, so 25 m is the finest this free source gives.
- Map features: NOT yet in the repo (server blocked in the workspace). Plan: file data/hof_features.json, format {lines:[{t,p,b?}], areas:[{t,p}], buildings:[[[x,y]...]]} in local metres; t is river, stream, road, track, rail, hedge or wall for lines and forest, water or village for areas; b=1 marks a bridge. data-check.html already draws this format.
- Check page: /data-check.html. Phone download page: /osm-fetch.html. Both are read-only helpers; no game code touched.

## HANDOFF (any AI can pick up from here)
- Project: turn-based 3D hex tactics game (company level, Company of Heroes feel), 1985 West Germany, phone-first, web (Three.js).
- Current phase: Phase 1 step 1 DONE (iPhone link confirmed 2026-10-25). Look test (Task 1) BUILT 2026-10-25 at look-test.html; look direction now decided (clear morning, Field of Command reference). Task 1b (look D) DONE 2026-10-25. Next: builder's iPhone check, then Task 0. The backup branch "backup/before-look-test" holds the state before it.
- Builder has never used GitHub or a terminal. Describe only what to click or look at; never say commit, push, branch, repo, or terminal without a plain-language definition first.
- Rules: plain English, define jargon, small playable steps, stop after each phase for a yes, one-line self-check with every change, original names, CC0/own assets only logged in ASSET_CREDITS.md, no mention of the builder's profession anywhere public.
- Next 3 tasks: (1) DONE: iPhone check of look D (59-60 fps), (2) Task 0: elevation DONE; the OpenStreetMap part waits for the builder's two phone-saved files (hof_osm_map.json, hof_osm_buildings.json) from /osm-fetch.html. Then simplify them into data/hof_features.json (target under 2 MB), update the pending row in ASSET_CREDITS.md, add them to data-check.html and compare with a real map. (3) Task 2: the bridge mission map in look D. Then units with 2 action points (Phase B in PLAN.md).
- Workspace network: s3.amazonaws.com (elevation tiles) works; overpass-api.de is blocked (connection closed by the proxy). Do not try other routes around a block.
- Testing tip: look-test.html has a test hook (window.__lt: snapLook, showHexAt, pause) and "?pr=2" in the address locks the resolution for screenshots.

## Housekeeping
- Living docs max three: START_HERE.md, ASSET_CREDITS.md (create at first asset), one plan.
- claude/working-agreement.md is a draft from CWG3; archive once its useful rules are folded in.

## Firefight stage (21 Dec)
- Each unit is a platoon: `n` in TYPES = vehicles, `hp` = vehicles still running, each fires (`attack` in tools/game_rules.js). Return fire (`canReturn`), overwatch (`watchers`, `advance` headless, `drive` on the page), facing and side/rear armor (`aspect`, `faceEnemies`).
- On the page: `v.mem` = running vehicles with their own places (`slotAt`, `pathAt`); `loseVehicle` leaves a burning wreck; `volley` + `doFire` play the exchange. Old wrecks are merged by `tickWrecks`.
- Sound: tools/sound.js (`SND`), files in assets/snd/. Soldiers from neon/infantry_hi.js, close-up vehicles from vehicles_hi.js and vehicles_hi2.js.
- Balance was redone in the pick-your-force stage (below).
- neon/air.js is wired in since the pick-your-force stage (below).

## Pick-your-force stage (live 21 Dec, backup/before-force)
- 11 new units, attack helicopters, rockets, one-pass air strikes (`STRIKES`), prices and rosters in tools/game_rules.js; budgets come from `budgetOf`. New models: tools/new_vehicles.js, neon/air.js.
- tools/force_screen.js: placement on the map (the points screen and how-to moved to tools/menu_screens.js). The assembler inserts it at `//@@FORCE_SCREEN@@`. Saved force: localStorage `af-force2-<mission>`.
- Ammo: Rest refills 3 near a truck, 2 without; units in HQ range get 1 per turn when no truck is left; new trucks arrive 3 turns after the last one is lost.
- Soviet turn: battle camera for the first 3 fights and up to 3 more big ones, the rest play faster on the map (`cineLeft`, `extraLeft`, `quick`).
- Balance, computer as US, 12 games each on normal: 67, 83, 67, 75, 92, 75%. Tank-heavy lists are still the strongest. `node tools/sim.mjs 12 all normal M1:6,INF:3,A10:1` tests a list.
- Test links: `?m=1&d=normal` straight in, `&place=1` placement; the points screen is `/?force=1&d=normal` on the menu page, `&auto=1` computer plays.

## Map maker stage (21-22 Dec)
- Each battlefield is a set of files in data/maps/: <id>.json (rivers, streams, ponds, autobahn, rail, main and side roads, bridges, fords, marsh, towns, lots = buildings, border), <id>_h.bin (heights), <id>_f.bin (woods). Old valley = saale; new = rudolphstein.
- New map: 1) tools/mapmaker/fetch_overture.py downloads the raw data, 2) add an entry to MAPS in tools/mapmaker/make_map.py (centre, towns, 1985 corrections, fords, marsh), run it, 3) python3 tools/assemble_bridge_page.py, look at it with ?map=<id>, 4) node tools/dump_terrain.cjs <id> (terrain for the balance test), 5) add a mission with map: '<id>' in MISSIONS (tools/game_rules.js) plus its forces in ROSTERS, and the line in data/maps/index.json (mission number: map).
- One page load holds one map; picking a mission on another map in the menu reloads the page.
- New ground rules (tools/game_rules.js stepCost, hit chances): ford = whole move, easier to hit; marsh = whole move for tracks, closed to wheels; stream costs extra off-road; autobahn faster than a road; hedgerow and railway bank = light cover and block some views. The Saale map has none of these, so missions 1-6 play as before.
- The computer measures the real driving distance on new maps (goalDist), so it finds bridges and fords.
- 1985 corrections at Rudolphstein: roads over the border river are cut, only the autobahn bridge stands. The two fords are our invention for the game, not surveyed. Buildings and woods are today's.

## Richer look (22 Dec)
- tools/visual/rich.py runs after tools/visual/edits.py (same rep(old, new) rules): thin objective outlines, stronger sun and cloud shadows, valley mist and its own morning light for mission 7, real soil on foxholes, 18,000 grass plants in a fixed 42-unit patch, brighter camouflage, broken-up river ripples, trees beyond the board, beech stands in the spruce, clearer sky, light sharpening of the picture.
- Trim after the owner's phone test (21 Dec, "slowing a bit"): the grass patch size (uW) must stay constant. It used to grow with the zoom, which slid the plants across the ground. Zoom now only changes uShow (plants sink into the ground from distance 44 to 58). Also fewer beech stands, 5,000 instead of 9,000 candidate trees beyond the board (drawn in big groups), sharpening with two reads instead of four.
- Triangles, first richer look to trimmed: close-up and mid views down 9 to 41%, whole-map view about the same.
- Cost of the first richer look against the version before it: 2-65% more triangles depending on the view (worst: low views near the ground), about 5-20% more draw calls. The page still lowers tree detail and sharpness by itself when a phone falls under about 53 fps.

## Campaign stage (22 Dec)
- Eight battles in one week, Saturday to Friday (order and texts: BATTLES in tools/campaign_rules.js). A win leads to one battle, a loss to the other: M7; M8 or M17; M2 or M9; M1; M10 or M11; M13 or M14; M15 or M16; M12. The ids a to m are stored in saved campaigns: never rename or reuse one. A campaign started when there were five battles carries on from its battle.
- The Kornberg map has room for 12 platoons and two truck sections: the player picks them (`room`, `picked`, C.pick; screen `pick`). The others sit it out.
- `foe` in BATTLES raises the Soviet force in later battles, when your platoons are veterans. 15 test campaigns on normal, computer against computer: 6.9 of 8 battles won on average, lowest 5; the last battle was won 10 of 15 times.
- Map: `tools/campaign_map.py` draws assets/campaign/map.jpg and prints the pin positions. The A72 and A93 are left out, as on the first map: the A72 was cut at the border, and we have not checked how much of either was open in 1985.
- Test one campaign battle on screen: `node tools/visual/playthrough.cjs <out> <mission> 12 900 <battle id>`.
- 17 platoons carry over with losses, experience, leaders and medals; HQ, trucks and A-10s always come. Saved in localStorage `af-campaign`. A battle in progress is saved too: "Autosave and Resume" below.
- Files: tools/campaign_rules.js (rules, no screen code), tools/campaign_screens.js (map, briefing, result, repair yard, platoons), neon/campaign_art.js and neon/campaign_text.js (badges, medals, leaders, radio lines), assets/campaign/ (pictures).
- Rules: 1 experience per battle and 1 per vehicle knocked out; ranks at 5, 14, 28 (+4% to hit each; veterans shake less, elite recover faster). A new vehicle dilutes experience. Win: half the lost vehicles come back; loss: none. 45 supply either way. The Soviet force is sized to what you have left, so a bad start does not snowball.
- Unit names: tools/order_of_battle.js, sources in its header. The units and garrisons are real; who fought whom is invented.
- Balance check: `node tools/sim_campaign.mjs [runs] [difficulty] [seed]`. Test entry: `/?camp=1` (screens) or `?camp=fight&m=7` (straight to a battle).
- neon/yard.js is only used for the repair yard picture. neon/battlefields.md holds five ideas for new maps; check places and facts before building one.

## Battlefields around Hof (22 Dec)
- Three maps for the campaign: pirk (Hof airfield; missions 8 Convoy, 9 Ambush), oberkotzau (missions 10 The railway town, 11 Street by street), moedlareuth (mission 12 Through the wall). BATTLES: b=8, c=9, e=10, f=11, g=12; a and d stay on the older maps.
- Real: places, terrain, roads, rail, the 700 m wall of 1966 (Bavarian memorial leaflet), sand strip, patrol track and BT-11 type towers. Not certain: the 1985 length of the runway (opened with 720 m in 1968, today's 1,480 m is drawn), exact tower and lamp positions, today's buildings. The battles are invented.
- Map maker additions (tools/mapmaker/make_map.py): border fence and wall, runway, taxiways, apron, airfield buildings (kinds tower, hangar), yards = one open yard per built-up hex so vehicles never stand in houses, min_lot. Vehicles drive around houses: streetWay() in build_bridge_page_units.js.
- Ground rules: fence = whole move to break (breachFence, mendFences in tools/world_bridges.js), runway = fast and no cover.
- tools/world_bridges.js also draws the strip behind the wall, rails, sleepers, ballast and goods wagons (only maps with yards), runway numbers, light aircraft. Trees between houses are thinned to garden trees and none stand in ponds, on rails or by the wall (build_bridge_page_scene.js, builtUp()).
- Fixed for every map: windows with holes in them (whole-number codes were not rounded in the building shader), low mist that vanished below its floor and left a hard line at eye level (edits.py), craters that glowed at dusk (battle.js), objective outlines painted over house walls.
- Campaign pictures: tools/visual/pictures.cjs (see "Menu screens"). Balance, computer against computer on normal (20 games each): US wins M8 75%, M9 70%, M10 80%, M11 80%, M12 75%; campaigns about 4 of 5 battles.

## Events, new units, small and big maps (live 22 Dec, backup/before-more-missions)

Phone test 22 Dec: mission 16 ran without stutter. Mission 17 needed more instruction, so escape missions now open with orders (`orders` in tools/event_show.js), a look along the route (`showWay`), a green trail (`wayHexes`), a "Way out" sign that stays on screen with an arrow (`pinTag`), "Way out: N turns" on the unit card (`R.wayOut`) and "Out N, need N" at the top right.
- tools/events.js: event engine (makeEvents) and all event data (MISSION_EVENTS, by mission id). Format is at the top of that file: reinforcements, barrages (warned at the start of your turn, land when you end it), weather (fog 55% sight and no strikes, rain 80%), extra strikes, ammo, longer battle, new objective. `tasks` = side objectives with points and a reward event (`when: { done: id }`). tools/event_show.js draws them (red area, radio line, arrivals, sky). `hard: true` = not on easy.
- New units: M2 Bradley infantry, LEO West German Leopards (you can buy both), VDV Soviet paratroopers (events only). Guesses: 1-15 Infantry with M2s already in 1985, and which Leopard type Panzerbataillon 104 had.
- Board size: `board=(hx, hz)` in tools/mapmaker/make_map.py goes into the map json (default 160, 177). The page, tests, shader and mission setup read it. kornberg = small (595 hexes), muenchberg = big (1,837 hexes, default is 1,291).
- Missions 13 The listening post, 14 Retake the tower (kornberg), 15 The road to Nuremberg, 16 Counterattack at Münchberg (muenchberg). Mission data: `turns` = length, `base` = how far north the defense stands.
- Mission type `breakout` (17 Back over the Saale): you start in the north (`start` = [row, col]) and leave over the green hexes (`exitRow`). Win = share of your own ground units out: 50% / 65% / 80%. G.exitSide says whose units may leave.
- Unit limit in the picker: capOf(M) in tools/menu_screens.js (14 on small maps, 22 normal, more for the big battles).
- Balance, computer against computer on normal, 8 to 12 games each (3 to 6 for 15 and 16, so rough): US wins between 50% and 90% everywhere. Lowest: 9 and 14 (about 60%). Highest: 2 and 8 (about 90%). Two test campaigns: 4 of 5 battles each.
- Real: tower on the Großer Kornberg (in use 1976 to 1994), ski lift, Münchberg and its villages, the autobahn. Ours: the tower's height and shape in detail, the felled patches in the forest.
- Smoke: a puff close to the camera thins out (neon/fx.js step), so the battle camera never sits in a white wall. Floating texts move apart and stay off the banner (tickFx).
- Unit pictures in assets/units are now photographs of the game's own models.

## Soviet commander stage (22 Dec)
- tools/commander.js thinks once at the start of each Soviet turn (R.command('SU')) and gives every platoon a job; goalFor() in game_rules.js asks it first (CO.order). It only knows what Soviet platoons have seen. It works out crossings and approaches from the map, so a new map needs no data for it.
- Attack: main attack plus feint, picked partly by chance; first echelon masses, then crosses; second echelon follows; the weight shifts if the attack stalls. Defend: garrison, tank reserve, counterattack. Column: tanks pin the ambush, the rest look for a way around. Easy makes one plain plan and never changes it.
- G.plan.log holds each decision { turn, side, kind, text, r, c, heard }. `heard` lines show as "Radio intercept" while your HQ is alive; all texts show after the battle.
- Check: `PLANS=1 node tools/sim.mjs 12 1 normal` prints decisions, `NOPLAN=1` plays without the commander, `MAIN=west|center|east` forces the main attack.

## Short unit card (22 Dec)
- The owner: the unit card took too much screen, and the wording was wordy. The card is now two lines plus buttons (104 px, was 253), and one short strip when the unit is done (70 px, was 280). Code: hud(), setCard() and hudStrike() in tools/build_bridge_page_units.js; its CSS is there too, no longer in neon/hud.css.
- Only problems get a chip (Shaken, Broken, No supply, No HQ, Mounted). Steady, supplied and in command say nothing. Meanings, strong / weak and the list of odds factors are behind the (i).
- The lit button confirms: Move turns into Go, Attack into Fire, Smoke into Fire, the A-10 into Strike. A second tap on the map still works.
- Wording rule for new text: name the thing, give the number, stop. No instructions for what the screen already shows, no jokes, no drama, one word for one thing (objective, kill, capture, rifle platoon, HQ).
- Hex colors are explained once, in How to play.

## Autosave and Resume (22 Dec)
- The owner picked "Autosave + Resume" (no save slots, no save code yet). The battle is saved in the browser when it starts, after each of your moves, attacks and orders, and at the start of each of your turns. The menu and the campaign map show "Resume battle". A refresh during a drive, a fight or the Soviet turn goes back to the last save.
- tools/save_battle.js: the whole of G to plain data and back. It walks everything reachable from G, so new rules fields are saved by themselves, but they must be plain data, Map, Set or a pointer to a unit type or a hex; functions are not saved (setupMission makes them). State kept outside G is lost: put new battle state on G. Raise SAVE_V if old saves can no longer be played.
- tools/save_page.js: when to save, the two places (`af-battle` single mission, `af-battle-camp` campaign), and what only the picture knows (wrecks, craters, fences, camera). `af-battle-m` = mission of the newest save, so its map loads first. 12 to 56 KB, 1 to 2 ms.
- Check after every rules change: `node tools/save_battle.test.mjs [mission]` saves in the middle of a turn, loads, plays both games to the end with the same dice and compares them.
- Not saved: Undo, track marks, burning fires on wrecks. While a campaign battle is saved the repair yard is closed. Safari can clear a site's storage after about a week without a visit.
- `?auto=1` does not save unless `&save=1`.

## AAA look (22 Dec)
- tools/visual/aaa.py runs after rich.py, same rep(old, new) rules (stops with NOT FOUND). It holds the light (sun, exposure, AgX film response), vehicle paint, water, hills beyond the map, bridge, wrecks, and section 12 = the pass after an outside critique.
- Trees: tools/art/make_trees.py (photo-scanned CC0 twigs, own shapes) writes foliage.webp, bark.webp, trees.bin. impostors.js photographs them at start-up; far trees are one card each, cut to the tree's width. Woods are filled to about 31,000 trees on the Saale map. A tree between the battle camera and its subject steps aside (selectGhosts).
- Ground: tools/art/make_ground.py packs five scanned soils; ground.glsl draws fields, roads, tracks; bake.js paints the map once for far views and tree shade; grass.js and reeds.js read the real shadow picture.
- Shadows: tree cards need shadowSide DoubleSide or they cast nothing (that bug hid for days). The shadow picture is redrawn every 2nd or 3rd frame, at once when the view moves (shTick).
- vehicle_finish.js gives every model edge wear, gap shade and dirt. water.js mirrors the banks. farland.js draws the land beyond the map. bridge.js is the stone arch bridge.
- New weather looks: exposure is on the AgX scale (2.4 to 3.0), about twice the old numbers.
- Weight in a software test at the same views: start 1,290 ms before, about 1,180 now; mid zoom 1,800 and 1,660. Start-up is about 2 s longer in that test (9 to 11.5 s).
- Rejected: a closed roof over the woods (hides units), crossed grass quads (look like stars).

## New vehicles (22 Dec)
- tools/vehicles/ holds all 23 ground vehicles: kit.js (the shape builder, 0.45 map units per metre before platoon scale), nato.js, soviet.js, plus air.js (AH-1, Mi-24, A-10, Su-25) and soldier.js (all infantry and Dragon teams). tools/new_vehicles.js is gone; neon/vehicles*.js, neon/air.js and neon/infantry*.js are no longer in the page.
- Each type has a far model, built at start, and a near one (c.mkHi) built later from a queue (VEH.tick) or the moment the camera gets close. That took about 1 s off loading in the software test.
- Weight: far 800 to 2,100 triangles, near 8,000 to 13,600. Keep to that; the owner's phone is at its limit. Same views old and new measured equal.
- On the autobahn bridge two tanks stand abreast 1.1 apart. Wider, and the tilt probe misses the deck and the tanks lean over.
- References: 10 of the 23 vehicles checked against the Army's Desert Shield vehicle recognition book (1990) and FM 100-2-3; M60A3, Bradley and M113 corrected. Aircraft measured off the three-view drawings in FM 44-80. The other 13 vehicles and the soldiers' gear are from knowledge.
- Soldiers: weapon placed first, arms and legs bent to fit (`joint`), so there are no gaps. Far about 350 triangles each, near about 900, swapped together with their carriers. aCamo 3 Soviet aircraft, 4 US helicopter, 5 A-10, 6 US woodland cloth.
- A tree in the way now thins out by leaf clumps fixed to the tree (aaa.py, `lt_n3`), not by screen dots.
- assets/units/*.webp are all renders of these models.

## Loading screen (22 Dec)
- tools/visual/boot.js + boot.py (last step of the page build): all files download at once, the bar counts bytes (first 60%) and then building steps (`await BOOT.step(share)` between big blocks). It goes away after the first picture is drawn. A failed download is tried twice, then "Tap to try again".
- A new file the page needs at start: add it to the list in boot.py, or it loads late and is not counted.
- Tried without gain: preparing the graphics programs early (compileAsync).

## Menu screens and briefings (command post look, 24 Dec)
- LIVE since 24 Dec 07:15 UTC. Backup branch from before: backup/before-command-post.
- Two pages. index.html is the menu (no 3D, about 275 KB, opens at once); mission-bridge.html is the battle. Both are built by `python3 tools/assemble_bridge_page.py` (it runs tools/build_home.py last). Never edit the built pages.
- Look (approved 24 Dec, "Outstanding all around"): a cavalry command post in 1985. Everything on screen is a thing on the table: folder, army map sheet, grease pencil, typed orders, label tape for buttons (red = the main one), stamp, photo with a clip. Style: tools/menu.css (the build puts `:is(#gMenu,#gCamp)` in front of every rule).
- Both pages: tools/menu_screens.js (`HOME` is true on the menu page), tools/campaign_core.js (saving, start and end of a campaign battle), tools/briefing/grease.js (the pencil; `lay` moves a label that would sit on another one), tools/briefing/map_view.js (sheet you can push and zoom, map after the battle). Menu page only: tools/briefing/briefs.js, brief_screen.js, tools/campaign_screens.js. tools/home_page.js is the frame of the menu page: links, browser Back, loading the next map ahead.
- A new mission needs an entry in tools/briefing/briefs.js (format at the top of the file; write only what the rules do not know, no surprises, and check every "you can see" against `losU`), then `node tools/briefing/places.mjs` (objective places and map reference, data/briefing.json). A new battlefield needs a sheet: tools/briefing/topo.py. Vehicle cards: tools/briefing/vehicles.cjs. Photos and front maps: tools/briefing/pictures.py. Title picture: tools/briefing/scene.py (Blender).
- After a win or a loss the end page shows `win` / `lose` from briefs.js (the build copies them to the battle page as AFTERWORDS) and the map with every lost platoon crossed out.
- data/places.json: the battlefields with picture, one true line for the loading screen, and mission ids. A new mission must be added there or it does not show in the picker.
- Pictures: assets/menu/, 780 x 1688, renders of the game. All menu, campaign and repair yard pictures are shot by `node tools/visual/pictures.cjs <out folder> [names] [scale]` from the shot list tools/visual/pictures.json (needs `python3 -m http.server 8123`); after a change to models, towns or light, run it again and shrink the results. Keep sky behind the title, Victory and Defeat words, and the subject in the upper half of the campaign pictures. tools/visual/boot.js shows the battlefield picture while loading.
- Links: `/?brief=7`, `/?force=7&d=easy`, `/?camp=1`. The old `menu=1`, `pick=1` and `camp=1` links on mission-bridge.html, and the bare page, go to the menu page.
- Stored in the browser: `af-best` (best medal per mission, single battles only, counted from this version on), `af-cine`, `af-fast`.
- The pause button replaces the camera and sound buttons. "Save and quit" uses the autosave.

## Platoons in the terrain (live 22 Dec, backup/before-platoons-terrain)
- Looks only: tools/game_rules.js is untouched, so hexes, move distances, cover and hit chances are the same. Code: tools/ground_moves.js (inlined at `//@@GROUND_MOVES@@`).
- Every vehicle drives its own route: joins the road in column, goes round houses, parked friends and wrecks (`planWay`, `planDrive`, `walkDrive`), then stops at the wood edge, in a street or on the verge (`standFor`). The place is `u.stand` (plain data on the unit, so the autosave keeps it).
- Trees in the way fall and stay down (`crushTrees`; saved as `down`, undo stands them up again). Infantry lines walls, wood edges and ditches (`squadSpots`).
- A vehicle behind a tree or a house gets a thin outline in its side's color (`tickOutlines`); map view only, never in the battle camera.
- New solid things in a town: put houses in `lots`, other solid pieces in `STREET_SOLIDS` as `{x, z, r}`, and vehicles go round them.
- Known: in tight streets a hull can touch a wall by up to 0.2 units (2.5 m on the map scale); hidden vehicles are found by a check every 10 frames.
- Open ground (live 22 Dec, backup/before-open-ground): across fields a platoon spreads into a wedge where there is room (`WEDGE`, `roomBeside`), in column again on roads, bridges, at the border fence and between trees. It stops in a dip, behind a row of trees or a railway bank if the hex has one (`coverAt`, used by `standFor`), else in the plain wedge. The hull keeps the heading of the move, because the rules use it for side shots.
- Not in this stage: settling in (tracks, dust, grass). Tests: project files test-tools/platoons/.

## Towns (22 Dec)
- Battle damage (22 Dec, Neon round 2, brief handoff/NEON_BATTLE_TOWN_BRIEF.md): a shell that lands within about 20 m of a house damages it, a second one burns it out. hitTown/ruinHouse in tools/world_town.js, called by townHit in tools/visual/battle.js. At most 80 houses a battle, four burning at once. Picture only: cover and hit chances don't change. The save keeps it (ruin in tools/save_page.js).
- Border wall, towers and fences (neon/border.js) and railway pieces (neon/rail.js) are placed in tools/world_bridges.js; test page neon/pieces.html. A tank swaps a wall panel for the broken one. Left out: level-crossing barriers (vehicles would drive through them), Neon's Kornberg tower (shape unsure, the older one stays), Neon's hangars.
- Shapes: Neon's neon/town.js (15 kinds; test page neon/town_lab.html) and neon/town_props.js (21 street and garden pieces). tools/world_town.js decides what stands where: kind by size, distance from the town center, size of the town and side of the border (north of it = East German look). One town hall, school, station (needs a railway), fire station and inn per town.
- Three layers: shells for every house (about 37 triangles each, as many as before), gutters and sills for the 20 houses nearest the camera (one mesh), gardens and street pieces per 24-unit cell, built one at a time when the camera first comes within 46 units.
- Footprints that ran into each other are cut back at load in the village plan (tools/world_buildings.js); about 9 of 2,000 houses per map are dropped. `lot.area`, `mx`, `mz` keep the mapped size and place for the rules, so hexes and balance did not change.
- Ground in towns: tools/visual/ground.glsl reads the distance to the nearest wall from the fourth channel of uGAO (bake.js): paving toward the street, lawn and beds behind, no crop rows.
- Solid street pieces go in STREET_SOLIDS { x, z, r }; vehicles drive around them (tools/ground_moves.js).
- Neon's colors are toned down in the building shader (GLSL_BUILDING in flushBuildings), because the game's picture is stronger in color than the test page.
- Not certain: which kind of house stood on a lot in 1985 (chosen by rule), today's footprints, exact shelter and well shapes (UNSURE notes in Neon's files).

## Music (23 Dec)
- tools/music.js, inlined in both pages after menu_screens.js. Nine free tracks (CC BY 4.0, assets/snd/music/, about 15 MB, streamed one at a time). Kevin MacLeod and Scott Buckley must stay on the Credits screen.
- What plays: Americana on the menu page, Crossing the Divide on the campaign screens, The Parting in story scenes (low under the voices), Fanfare for Space after a win, Taps after a defeat. Battles start with Uprising or At Launch, attacks (`capture`) with Long Road Ahead; then silence for at least 4 minutes. Volga Boatmen once a battle, at the first Soviet reinforcements.
- The owner's rule: appropriate but not annoying. No paid music without his OK for a stated price.
- Switch "Music" in Settings and the pause menu (`af-music`); "Sound" off also stops the music. Self-playing battles (?auto=1) are silent unless ?music=1. Check: `__music.stats()`.

## Voices (22 Dec)
- 22 voices, all words and voice descriptions in tools/voice/lines.py. The owner (22 Dec): generic lines for select, move, attack, hit, destroyed; nothing written for one mission. US units speak English, Leopards and East Germans German, Soviets Russian.
- After changing a line: `python3 tools/voice/make_voices.py record`, then `check` (a speech recognizer reads every line back), then `pack`. Needs the Google key (see the top of that file).
- In the game: SND.radio(kind, unit) makes a call: ack (selected), move, fire, hurt (hit, nothing lost), lost, dead (last words), kill, and so on. A platoon keeps one voice for the battle, picked by its type and id. One voice at a time; losses cut off small talk (PRIO, GAP and ODDS in tools/sound.js). When your HQ is gone, battalion speaks instead.
- Lines must fit what is on screen: `foot` = infantry was hit, `air` = aircraft, `fireTank` / `killTank` / `contactTank` = only against tanks, `missile` = only when a missile flies. No counts or directions the game does not know.
- Google limits on the first paid tier: 100 requests a day and 10 a minute per model, so make_voices.py puts up to 8 lines in one request and cuts them apart by listening for the words. The first 110 lines were made with gemini-3.8-flash-tts one at a time, the rest with gemini-3.8-flash-lite-tts. Raw recordings, voice ids and skip.json (garbled lines left out of the game, empty now): project files voices/ (use a copy as VOICE_WORK).

## The city of Hof (23 Dec)
- Map `hof` (board 105 x 122, 2,840 lots) with missions 18 "The city of Hof" (hold) and 19 "House by house" (capture). Not in the campaign. Autumn, no snow.
- New options in tools/mapmaker/make_map.py: `marks` (landmarks on their real spots), `rows` (houses that stand wall to wall become one closed row, kind `cityrow`), `yard`, `max_lot`, `far_lot`, `reach`, `parts` (names of the quarters), `gaps` (28 houses removed because platoons had no way through).
- A lot can have a 9th field: the kind of building to draw (`cityrow`, or a landmark from neon/hof.js such as `michaelis`, `rathaus`, `marien`, `hbf`). `CITY` is on when a map has such lots: other mix of houses, paved ground (4th channel of aKind), fewer trees.
- tools/dump_terrain.cjs must be run again after every change of the map, before tools/sim.mjs.
- Left out: both railway viaducts and the Neuhof mill (outside the board), the gasworks tower (spot not known), the Freiheitshalle (rebuilt 2009 to 2012, its 1985 look is not known). The engine shed's 1985 shape is a guess. Houses are today's footprints.
- Known weak: a platoon ordered straight across the main station drives through the building. Balance is only roughly set; the owner wants the balance pass after the visuals pass.

## Field camps, civilians and obstacles (23 Dec, live)
- tools/world_camps.js places Neon's pieces from neon/field.js once per map: a camp for each side, an engineer park for each side near the map edge (bridge layer, engineer tank, pontoon trucks, mine layer; drawn as large as the platoons' vehicles), and two columns of civilian vehicles on the verge of a main road, all pointing south. The places come from the ground alone, so a camp gives away nothing about platoons. Hof has no room for the Soviet engineer park.
- Scenery only: the owner chose looks first. Bridging, mines and roadblocks as rules come with the balance pass.
- Up to five meshes per map. Solid pieces are in STREET_SOLIDS. `CAMPS` lists the places.
- roadDistAt only knows about one unit beside a road; use roadIn in this file for wider gaps.
- Obstacles, same file: three roadblocks beside main roads (steel posts, or felled trees next to woods; the lane stays open), three marked minefields with wire, two dug-in positions per map. Vehicles drive around them; no road or hex rule changes. About 1% more triangles. Kornberg has room for one roadblock only.
- Not used yet: laid bridges, pontoon bridges, road craters (they need the engineer rules, they would close a road), the large camouflage net (looks like a folded sheet up close), the warming barrel (neon/winter.js).

## Living battlefield (23 Dec)
- Picked by the owner from a mock-up ("All four, exactly as pictured"). Code and shaders: tools/visual/living.js; tools/visual/living.py patches them in after aaa.py. Markings are listed in tools/vehicles/marks.js, drawn into one 1024 x 1024 picture at start.
- Distant war: painted in the sky shader, always toward -z (the enemy side): three guns that flash every 11, 18 and 27 seconds (LV_GUNS), four smoke columns, three jet trails when the sky is clear. SND.rumble plays the howitzer recording slowed down, 2.6 to 4.4 s after a flash, from the side where it was seen.
- Battle camera: lvShooter / lvTarget write the caption (LV_GUN: name, gun, missile). Setting FXS.cine to false takes the bars away. Result texts (`.flt`) and the banner stay visible. New unit types need a line in LV_GUN.
- Rain (all of it hangs on uRainy, so it follows weather changes): roads, autobahn, town paving, city ground and bridge decks mirror. lvMirror is cut out of tools/visual/water.js at build time (12 steps); the six nearest vehicles mirror as boxes (uLvB, set in livingTick). Mist fades out when the camera is high.
- Vehicles: the third number in VMAT (tools/vehicles/kit.js) marks bare steel, gun steel and glass; aCamo below 0 carries it to the shader, -4 = painted marking (MB.mark, close-up version only). US codes follow the order of battle, vehicle numbers are ours; all vehicles of a type carry the same number. No V marks: those are from 1991.
- Cost in the software browser against the page before it: dry missions about 5%, a wet town street that fills the lower half of the picture about 23%, nearly all of it the mirror. Not measured on an iPhone.

## The story at Hof (23 Dec, live)
- The owner (23 Dec): a full war storyline over several places; the war starts with "the regiment that refused"; missions keep their rules, only the plot around them changes; "Build it as shown" for the scenes. Whole plot, later chapters and people: the story doc linked in the project memory (story.md).
- tools/story.js: the words (STORY, by battle id), who speaks, and the scene screen (portrait, two or three spoken lines, Skip). It goes into both pages. campaign_screens.js shows a scene before the first look at a briefing and after the last battle; C.seen in the saved campaign remembers which. Older saved campaigns work and get the scenes from their next battle on.
- Portraits: neon/portraits/ (Neon, `<name>_<mood>.webp`). Recordings: assets/snd/story/, made by tools/voice/make_story.py from story.js. A missing recording only means silence.
- New unit DDR, Colonel Wendt's East German T-55s: one platoon joins after battle d (join() in campaign_rules.js), with rebuilt crews under German names. It has the T-55's model and values, on your side, and the German voice "ddr". Not sold in single missions.
- The briefing texts are b in BATTLES (campaign_rules.js).

## The beach at Faxe (missions 20, 21 and 22, single missions only; 21 live 23 Dec, backup/before-harbor, phone test passed; 20 live 23 Dec, backup/before-faxe, phone test passed the same evening)
- The first coast battle. Faxe Ladeplads on Zealand, Danish army against Soviet naval infantry. The owner agreed the rules from a mock-up; the harbor battle is mission 21, the counterattack is mission 22. Later wish: a mission where the player commands ships.
- Rules (tools/landing.js, the ships' part of a Soviet turn is LAND.sail): only the enemy uses the sea. A ship shows its beach and turn, carries two platoons (hovercraft one) and takes them down when it sinks. Steel obstacles hold a landing ship one turn, not a hovercraft. A platoon just ashore cannot shoot and has no cover until its next turn. Waves and beaches: `landing` in mission 20 (tools/game_rules.js), events in tools/events.js. The west road beach belongs to the turn 5 wave alone.
- Strike BOAT: a missile boat, two Harpoons, ships only. Holding the west road to turn 6 gives another one.
- On screen (tools/ship_show.js): SHIPS table, ships and wakes, sinking, signs over the beaches, landings, the missile boat, "They come by sea" before turn 1. A saved battle leaves ships that sank at sea out of the picture when it is resumed. Models: neon/coast.js.
- Map: tools/mapmaker/make_coast_map.py (sea and coast lines, sand mask faxe_s.bin, `nation: 'DK'` removes US markings). Shore, harbor and surf: tools/world_coast.js. Rules cache for the tests: tools/dump_terrain.cjs.
- New units: CENT (Centurion), M41, TOW team for the player; T55N, LST, HOV for the enemy. They borrow voices (AS in tools/sound.js): no Danish or naval lines are recorded.
- Tests 23 Dec, computer against computer, few games: easy 12 of 12, normal 13 of 14, hard 8 of 14 won. Missions 1, 7, 9, 18 gave identical results before and after. Saving tested in missions 1 to 7 and 20.
- Open: frame time of the sea on an iPhone not measured; balance waits for the pass after the visuals; paratroopers in woods can hide the battle camera (old).
- Mission 21, the harbor, afternoon of the same day. The Soviets start ashore in the west (`landing.ashore`). `landing.ferry` in tools/landing.js: while they hold the harbor and the quay stands, a car ferry with three T-72 platoons comes into sight, docks a turn later, and the next one follows two turns after it. If you sink it or take the harbor back, it does not land. A platoon of yours in the harbor can blow up the quay (LAND.blow, the button gQuay in tools/ship_show.js): no more ferries, and the harbor is worth 75 points less.
- The computer in your place blows the quay when the Soviets near the harbor are stronger (LAND.blowPlan). `NOBLOW=1` and `QUAY=1` in tools/sim.mjs switch that off and print what happened. 23 Dec, 14 games each: easy 14, normal 11, hard 6 won.
- Mission 22, the counterattack, the next morning: type capture, you attack from the south (start 9). `ferry.first` and `ferry.every` set the ferries (turns 3, 7, 11), `landing.wrecks` puts burnt-out landing ships on the beach. In a capture mission with a landing, late helicopters come in over the sea. 23 Dec, computer against computer: easy 13 of 14, normal 9 of 10, hard 4 of 10 won.
- Harbor scenery: tools/world_coast.js; the ferry berth, whole and broken: berthMeshes there. A new mission on a map also needs its number in data/maps/index.json and data/places.json.

## The battle in Faxe Bay (mission 23, single missions only; live 23 Dec, backup/before-naval, phone test: "Plays pretty well")
- The player commands six Danish missile boats against a landing fleet, the hours before mission 20. The owner agreed the rules from a mock-up. Computer players for both sides.
- Mission `type: 'naval'`: its own rule book, tools/naval_rules.js (makeNaval, the same names as makeRules: G, alive, spotted, reach, score), chosen in makeRules' place when the mission starts. The land rules are untouched. tools/build_bridge_page_units.js asks `naval()` early and hands over to tools/naval_show.js (cards, taps, shots, Tornado, Soviet turn, result).
- Rules: a hex is 2 km, a turn 10 minutes, 12 turns. Missiles reach every ship that one of your boats sees. Radar on sees 10 hexes and is seen, off 3. Beside the coast a boat is found only from the next hex, and missiles hit it half as often. Ships shoot down a few missiles a turn, a frigate helps within 3 hexes (and is seen when it does), so fire several boats at one ship. Firing shows the boat until your next turn. One Tornado strike. Sink 3 of 9 landing ships to win, 4 tactical, 5 decisive.
- Balance is in NAVAL and NAVAL_TYPES at the top of naval_rules.js. `node tools/sim_naval.mjs [games] [easy|normal|hard|all] [seed]`, 23 Dec, 300 games each: easy 100%, normal 91%, hard 47% won. It also saves and reloads every tenth game and compares.
- Map: tools/mapmaker/make_bay_map.py (faxebay, `bay: true`): Stevns left, Møn right, the enemy comes from the east. The scale is squeezed, ships are drawn far too large. Models: neon/warships.js (Osa, Krivak, Polnocny and their wrecks, by Neon) and neon/coast.js (Danish boats, Project 771 landing ship, Tornado). Every second landing ship is drawn as `other` in SHIPS.
- Tests 23 Dec: missions 1 to 22 give the same result as before for the same seed (one game each); full playthrough without errors; save and resume the same.
- Open: frame time on an iPhone; no naval voice lines; ships sunk here do not yet weaken the landing in mission 20.

## Arctic Norway, first battle (mission 24 "The road junction at Skibotn"; live since 23 Dec)
- Place: Skibotn in Troms, where the road from Finland (E8) meets the coast road (E6). Real: the place, the roads, the mountains, the German Lyngen line of 1944-45 and the later Norwegian line. Invented: the battle and the Marines' arrival. Roads, houses and bridge are today's, not those of 1985. Which tanks the Soviet 6th Army had here is a guess.
- Map: tools/mapmaker/make_fjord_map.py (heights Copernicus GLO-30, roads and houses Overture). New fields in the map json: `winter`, `fjord`, `nation: 'NO'`; skibotn_d.bin = heights of the mountains outside the board (tools/visual/farland.js draws them, tools/world_coast.js mirrors them in the fjord). Flags in the page: WINTER, FJORD, NORWAY (tools/build_bridge_page_world.js). Every other map draws as before.
- Snow: tools/visual/winter.py, between aaa.py and living.py. Snow is worked out in the shader by the way a surface faces (SNOW_K per material), so it adds no triangles. Vehicles get worn white paint, soldiers of both sides white oversuits, broadleaf trees lose their leaves (birches in Norway), brooks are frozen, lakes are ice. Falling snow: tools/visual/snowfall.js, flakes at fixed places in the world (three boxes around the camera, up to 45 units above the ground) plus drifting squalls when zoomed out; `uSnow` holds how much falls. Weather `snow` in tools/events.js cuts sight to 65% for both sides, hit chance is unchanged. Weather with `grounded` (fog and snow) stops air strikes and the button says why; helicopters still fly. Nobody has jets in mission 24.
- Houses: tools/world_norway.js (painted timber houses, church, boathouses, fish racks, boats). They burn and collapse like the German ones (norHurt).
- Vehicles: tools/vehicles/norway.js: NM-116 light tank, Bv 206, MT-LB. New unit types NLEO, NM116, BV, MAR (Marine riflemen on foot), M60M, MTLB. Shop list SHOP_NO, names in tools/order_of_battle.js (NO, ARC).
- Battle: the Soviets come down the coast road; on turn 4 a second column comes from Finland, behind you; Marines on turns 5 and 7; snowfall turns 6 to 9. Mission fields new here: `south`, `east` (where you may place units), `high` (how much tanks look for high ground; low here, or they would sit on the mountains).
- Balance, computer against computer, 23 Dec, 8 games each: normal 75%, hard 38% won. Rough: the balance pass comes at the end of the visuals stage.
- Voices: Norwegians and Marines borrow the American voices, Soviet T-55s now the Soviet tank voice instead of the East German one (also in missions 20 to 22).
- Private test copy of one battle: `python3 tools/make_testpage.py 24 <folder> "<title>" "<line>"`, then publish the folder as a private claude.ai page.
- Open: frame time on an iPhone; deep snow does not slow anybody down yet; Norwegian voices. Next places proposed: Bardufoss airfield, Evenes airfield, Nordkjosbotn and the Oteren valley, Setermoen.

## The Baltic campaign, chapter 2 (23 Dec, live)

Phone test before going live: `python3 tools/test_copy.py <new folder> camp=1 baltic` makes a copy of the whole game that runs as a private claude.ai page (publish every file in that folder).
- The campaign has two chapters: Hof (battles a to m) and the Baltic coast (ba, bb, bc, bd = missions 23, 20, 21, 22). CHAPTERS in tools/campaign_rules.js holds first battle, force, fresh platoons, leaders. Each chapter has its own save (`af-campaign`, `af-campaign-baltic`) and its own battle in progress (`af-battle-camp`, `af-battle-baltic`); `af-chapter` = the one looked at last. Old Hof saves are untouched: a save without `ch` is Hof.
- Always all four battles. What carries over is in C.sea: `sunk` (each of the nine landing ships is one ship of FLEET at the beach, so a sunk one is missing there with its load), `boats` and `names` (4 or more boats left = 2 missile strikes in each Faxe battle, 1 to 3 = one, none = none), `quay` (held or blown up in bc: no ferry in bd, landing.ferry.cut). Losing the beach brings one more landing ship in bc. The 13 Danish platoons keep losses, experience and leaders; 2 join before bc, 4 before bd.
- The variants are made in coastal() (campaign_rules.js); the single missions 20 to 23 are unchanged.
- Scenes: tools/story_baltic.js (Captain Holm), recorded by tools/voice/make_story.py like the Hof scenes. The briefing shows what earlier battles mean (campCarry in campaign_screens.js).
- Map: tools/campaign_map_baltic.py. Pictures ba to bd: tools/visual/pictures.json.
- Balance: `node tools/sim_campaign.mjs 10 normal 5000 baltic`; `SEA=3:5` skips the sea battle with 3 ships sunk and 5 boats left; `FOE=bb=1.2` tries another strength. 23 Dec, normal, 9 to 10 campaigns each, with foe 1.3 in all three land battles: beach won 6 of 9 with no ship sunk, 9 of 10 with three, 10 of 10 with five. The harbor and the counterattack were set a little easier after that (1.25, 1.2).
- One battle on screen: `node tools/visual/playthrough.cjs <out> 20 9 2500 bb '{"sea":{"sunk":[0,1],"boats":3,"names":["Bille"]}}'`.

## Bug hunt (night of 23 Dec, live)
All missions were played start to end by the computer with automatic checks (vehicles in walls, in water, on top of each other, camera in a house, texts covering each other) plus a "restless player" that taps everything.
- Rules (`game_rules.js`): `fallBacks()` hands out one broken platoon at a time, so two can't pick the same hex. Artillery stops at zero shells.
- Where platoons stand (`build_bridge_page_units.js`, terrain table): a hex whose middle is inside a house gets its spot moved to the most open point. On a short bridge the platoon stands nose to tail on the road (`t.line`, `bridgeLine()` in `ground_moves.js`); before, the column always pointed north and stood in the river wherever the road ran another way.
- Driving (`ground_moves.js`): routes look further out when no gap fits (`planWay`), slide off walls (`offWalls`), and never leave a high bridge sideways.
- Battle camera (`visual/battle.js`, `bestView`): tries about 100 places and takes the one with most of the platoon really in the picture. `clearPitch` keeps the camera out of houses. Smoke in front of the subject thins out (`neon/fx.js`).
- Place signs (`tickObjTags`) never cover each other, hide under panels or run off the side.
- Water (`visual/water.js`): the sun's mirror spreads out with distance, else ponds went pure white.
- Ponds: round shore with a muddy bank (`pondEdge()` in `build_bridge_page_world.js`); before, flat sheets with straight sides stood above the grass.
- Known and left: a few alleys in Hof are narrower than a tank, so a hull corner can brush a wall.
- Tested on the final version: missions 1 to 23 and one campaign battle to the end without errors, restless player on seven battles, save_battle.test on 12 missions, resume in the page (missions 7, 10, 23), campaign and naval simulations.
- Tools: project files test-tools/bughunt (hunt.cjs, occ.cjs, monkey.cjs, frame.cjs, scan.cjs, fall.cjs).

## Neon's night work (LIVE on main since 23 Dec; backup/before-neon-ships)
Four parts on neon/design, all inside the triangle limits, no inside-out faces.
- In the game: Osa, Krivak and Polnocny with their burnt wrecks in the Faxe Bay battle, instead of the plain first versions (removed from neon/coast.js). Claude repaired the hull numbers, made the masts thicker, and after comparing with photos (Osa, Nanuchka) gave the Osa its pole mast, all ships a raked bow (rakeBow) and grey roofs. Sizes agree with Wikipedia. Krivak and Polnocny were compared by size only, their photos could not be loaded. Rules unchanged.
- In the game: neon/portraits/holm_hard.webp (Neon hit its picture limit, Claude made it with Google's image model from holm_calm) on two of Holm's lines, bc and bd. The recordings are still the calm ones; make_story.py would record those two again in the harder tone.
- Kept for later: aamodt_hard (no Aamodt scene exists yet), nanuchka and minesweeper_su (no such unit in the rules), all `_far` versions, neon/atlantic.js (convoy chapter), neon/plauen.js (Plauen chapter).
- To mend before Plauen is built: the arch of stone_arch_bridge spans 76 m, the real Friedensbruecke 90 m (structurae.net); heights of the church and town hall towers are not checked against a source.

## Arctic Norway, chapter 3 (live since 24 Dec)
- Four battles, always all four, own save (af-campaign-norway): na Evenes (mission 25, retake the airfield), nb Skibotn (24, unchanged), nc Oteren (26, ambush on the shore road), nd Bardufoss (27, hold the last airfield, starts in snow). The three new ones are single missions too.
- Carry-over: `northern()` and `jets()` in tools/campaign_rules.js. Evenes won: Marines join and F-16s fly (1 at Oteren, 2 at Bardufoss). Skibotn lost: 3 more platoons in the column. Every platoon that gets past Oteren (C.no.esc, at most 6) attacks at Bardufoss. Texts for the briefing: `campCarry` in campaign_screens.js.
- New in the rules: unit BMD (airborne infantry, 76th Guards), strike F16, `exit: [row, col]` and `high` for destroy missions.
- Maps: tools/mapmaker/make_arctic_map.py <evenes|oteren|bardufoss>. `inland: true` in the json = no sea on this map (no tide line, land below 0 is land). `runnum` = the runway's numbers. The Andselva is drawn about twice as wide as it is.
- Airfields: pieces from neon/airfield.js. Lots of kind hangar become hall, terminal or fire station, and AIRBASE in tools/world_norway.js lists aircraft, trucks and bunkers, which move to a free corner between hexes.
- Story: tools/story_norway.js, `mute: true` = text only. To record the lines, ask John first (Google credit), then remove mute.
- Real: places, roads, runways, the evacuation of 1944, the dates in the history lines. Invented: the battles, the Soviet landing at Evenes, Major Aamodt.

## Quality pass (24 Dec)
The owner picked 20 fixes and 2 skips (tank tracks, tank size) after all 14 maps were played. Do not let these come back:
- Taps: a lit hex or marked unit next to the finger wins (`tapMeans`). 142 of 144 right in a real-touch test.
- Tornado button; Next counts only units that can act (`canAct`); Fast lasts one Soviet turn, a pause-menu switch (`af-fastall`) keeps it on; a turn opens on the fight (`turnView`).
- Wrecks only after the hit (`holdHit`, `v.held`): land, ships, barrages. New wrecks roll clear of old ones (`rollClear`), one smoke column per hex (`tickPyres`).
- Trucks start near the platoons (`parkTrucks`). Red "No supply" only when ammo is below full.
- US barrages aim at the thickest known group, never on our own platoons, wait when there is none (`aimAt`). `fixed: true` = exact place (avalanche, mission 26).
- Battle camera counts trees and tries every side (`bestView`). Station and houses are solid for drivers (`lotGap` never below 0).
- Move hexes on snow: dark blue edge. Forest map 13 lighter. Runways, ponds, vehicle rears (`gear` in kit.js), softer horizon, muzzle flash, close-up outlines, trees at parked tanks.
- Blank frame: resize only just before drawing (`sizeDue`), never after.
- Draw (`draw`, `drawWhy` in `score`): under half the places held, more enemies got away than destroyed, or points below zero. Campaign: the story goes on as after a win, no free repairs.
- Vehicles at 80% of the old size (`VEH_S` 0.36), dug-in positions and tracks to match.
- Unit icons 24% bigger; a tap on a sign counts by how near its middle it is (`tapMeans`), 23,700 of 23,700 hex taps right.
Phone test passed 24 Dec, live since then (backup/before-quality-pass).

## Unit signs (live 24 Dec, backup/before-unit-signs; the owner picked "B: Stack" from the mock-up neon/markers.html)
- `tools/unit_signs.js` holds the whole system: paper counters with the army symbol, vehicle boxes on the left (black = lost), name on the morale color, DUG, low ammo, on watch, done = beige and hatched. A flat plate close up.
- Zoomed out, same-side signs that would cover each other join into one counter with ×N (`joinSigns`). A tap opens a tray with each platoon and your hit chance. Never joined at sea, while placing, or while moving.
- The hit chance on the target is a big label (`tickOdds`, reads `S.aim.o`: p, side, hi). At sea it shows the 4-missile chance.
- A sign must never tell what the player cannot know: enemies that moved, are done or hold fire look the same as others.
- Taps go by `v.rect`, the sign's place on the screen. After any change of size or place, repeat the tap test (project files test-tools/markers/taps.txt).
- Place names look for a free spot beside the signs (`TAG_SPOTS`).

## Wrecks (24 Dec)
- `charMem` in tools/build_bridge_page_units.js. Trucks and the Bv 206 burn down to other shapes from neon/wrecks.js (`WRECK_OF`). Tanks and carriers keep their own far model, burnt: beside it Neon's tank and carrier wrecks were too coarse up close, so those are kept in the file but not used.
- A blown-off turret (T-72, T-64, T-80) leaves a black ring in the deck and lies upside down where it fell; the place is saved (`t` in `fallen`), so it is still off after Resume. Other guns hang down.
- Scrap (track, road wheels, plate) lies beside about three wrecks in four (wheeled vehicles: plate only). Which one follows from unit and vehicle number.
- The wreck shader (tools/visual/aaa.py, section 11) now uses the part's own colour: rusted panels, dark tracks, a little paint left on trucks.
- Test page for all of Neon's wrecks: neon/wrecks.html. Test scripts: project files test-tools/wrecks/.

## Tutorial: "The last quiet morning" (24 Dec)
Mission 28 at Mödlareuth: four platoons, 6 turns, one lesson per turn (move and see, dig in, overwatch, side shot, pull back). No force choice, no placing, always easy, never saved.
- `tools/tutorial_rules.js`: the script for both sides up to turn 4 (from turn 5 the normal computer plays), all state on `G.tut` and `G.peace`. Until turn 5 only the platoon in the lesson takes orders. The first missile on overwatch and the first side shot always knock out one tank, so the lesson cannot fail.
- `tools/tutorial_show.js`: the box with the radio line and the next tap, Skip, the camera, the end. Positions and routes: `tut` on mission 28 in `tools/game_rules.js`.
- A new Hof campaign (`C.pro`) offers it before the first battle, until it was played or skipped once (`af-tut` in the browser). Campaigns saved before have no `pro` and do not change. It is also under Missions, Mödlareuth, and on How to play. It counts for nothing in the campaign.

## Steady 30 in battles (live 24 Dec, backup/before-steady-30)
- The game draws at most 30 pictures a second (tools/build_bridge_page_cam.js, `frame()`, at least 29 ms apart; off in links with ?pr=, which the test scripts use). Unlocked, a warm iPhone swung between 60 and 21.
- When pictures come late, sharpness goes down first (2.0 to 1.5), then trees, then sharpness to 1.25. It reacts in about a second, steps back up after 20 s of calm, and waits longer after a step up that was too much.
- Shadows are redrawn only when the camera or something that casts one moves (tools/visual/aaa.py `castersMoved`). Glow and far blur are made at an eighth of the size, one round.
- MEASURED on the owner's iPhone, of a 31 ms close-up: sharpness 2.0 instead of 1.5 costs 8 ms, the land shader 6, 4x edge smoothing 5, glow and blur 4-5 (before they were made lighter); trees, their shadows, houses and smoke 1 or less each. The software browser ranks these wrongly: do not use it to decide what to trim.
- Phone runs before the 29 ms gap (it was 25): 29-30 on average, one weak second per battle (23-24). The 29 ms gap itself is not phone-tested yet.
- Speed test page: `python3 tools/make_speedtest.py <out> <version name> [cost | battles]`.
