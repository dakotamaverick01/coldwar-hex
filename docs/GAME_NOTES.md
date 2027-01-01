# How the game works, part by part

Moved here unchanged from START_HERE.md on 24 Dec 2026. Do not read it all: find the part you work on with `grep -n "^## " docs/GAME_NOTES.md` and read only that. Oldest first: where two parts differ, the later one is right (for example tools/new_vehicles.js became tools/vehicles/). Sentences like "not live yet" or "open" describe the day they were written; START_HERE.md has the current state.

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
- Mödlareuth: every road ends at the border fence (make_map.py `shut`). The fence is drawn unbroken there and each main road end gets a boom and three hedgehogs (tools/world_bridges.js), so it reads as closed. The road the T-72s use in the tutorial ends just north of the crossroads, which is hexes 3,7 2,7 2,8.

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
- Hex colors are explained once, in the field manual under Giving orders.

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

## Soviet look of the briefings (1 Jan 2027, live, backup/before-soviet-battles)
- Every mission with `nation: 'SU'` gets it by itself: case file (view `cover`), war map (view `front`), briefing, attachments, pause and end page. `SU_VIEWS` in tools/menu_screens.js; class `su` on #gMenu; style in tools/briefing/soviet.css (the build puts `#gMenu.su ` in front of every rule); code in tools/briefing/soviet.js. English says everything, Russian stands beside it as decoration.
- A new Soviet battle needs only a normal entry in briefs.js. The drawings are turned into Soviet signs (`turn()` in soviet.js): arrow = attack arrow, full red or blue line = front line with teeth, sym = vehicle sign. Optional field `to`: who the file is for ("lead battalion" if left out).
- It also needs a Soviet sheet of its map: `python3 tools/briefing/topo.py <map> <out>/<map>_su.png <fonts> su`, then `python3 tools/briefing/pictures.py <out> x <fonts> sheets`. Russian place names: tools/briefing/names_ru.json. Done: rudolphstein_n, hof_n, kornberg_n, muenchberg_n. War map: `tools/war_map.py <folder> assets/briefing/front_su.webp su`.
- The end page gives a commendation or a reprimand with the `win` / `lose` text from briefs.js.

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
- Story: tools/story_norway.js, `mute: true` = text only. To record the lines, ask the owner first (Google credit), then remove mute.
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
- No hit chance on the map (the owner had the big label removed, 1 Jan 2027: "they look dumb anyway"). It is in the bottom card only, which names side or rear armor just when it counts; `odds().side` is 'front' for thin armor, artillery and aircraft, so never print it.
- A sign must never tell what the player cannot know: enemies that moved, are done or hold fire look the same as others.
- Taps go by `v.rect`, the sign's place on the screen. After any change of size or place, repeat the tap test (project files test-tools/markers/taps.txt).
- Place names look for a free spot beside the signs (`TAG_SPOTS`).

## Wrecks (24 Dec)
- `charMem` in tools/build_bridge_page_units.js. Trucks and the Bv 206 burn down to other shapes from neon/wrecks.js (`WRECK_OF`). Tanks and carriers keep their own far model, burnt: beside it Neon's tank and carrier wrecks were too coarse up close, so those are kept in the file but not used.
- A blown-off turret (T-72, T-64, T-80) leaves a black ring in the deck and lies upside down where it fell; the place is saved (`t` in `fallen`), so it is still off after Resume. Other guns hang down.
- Scrap (track, road wheels, plate) lies beside about three wrecks in four (wheeled vehicles: plate only). Which one follows from unit and vehicle number.
- The wreck shader (tools/visual/aaa.py, section 11) now uses the part's own colour: rusted panels, dark tracks, a little paint left on trucks.
- Test page for all of Neon's wrecks: neon/wrecks.html. Test scripts: project files test-tools/wrecks/.

## Tutorial: "The last quiet morning" (24 Dec, rebuilt 31 Dec)
One scripted battle of four turns at the crossroads of Mödlareuth, after the opening of "The city of Hof". Turn 1: scouts, white hexes, red signs, dig in, overwatch. Turn 2: orange hexes, their overwatch, side shot, return fire. Turn 3: Shaken and Rest, ammo and the truck, the command post. Turn 4: take the crossroads back, only infantry takes a place.
- `tools/tutorial_rules.js`: both sides follow the script; `RULE` decides every shot, so each lesson works every time. Positions and routes: `tut` on mission 28 in `tools/game_rules.js`, the opening cards: `hello` there.
- `tools/tutorial_show.js`: `tutStep()` works out the next tap from the battle itself, so there is no Next button and nothing to put away. Only that tap or that button works; any other tap makes the box blink and shows the place again. The box is `gNow`.
- Rules for the text: one short sentence on what it is, one number at most, then the tap. Name a color only when it is in the picture. Never let a sign cover the hex to tap.
- The tutorial is never saved. State is on `G.tut` and `G.peace`.
- Check it with real taps on the screen, not by calling functions.

## Steady 30 in battles (live 24 Dec, backup/before-steady-30)
- The game draws at most 30 pictures a second (tools/build_bridge_page_cam.js, `frame()`, at least 29 ms apart; off in links with ?pr=, which the test scripts use). Unlocked, a warm iPhone swung between 60 and 21.
- When pictures come late, sharpness goes down first (2.0 to 1.5), then trees, then sharpness to 1.25. It reacts in about a second, steps back up after 20 s of calm, and waits longer after a step up that was too much.
- Shadows are redrawn only when the camera or something that casts one moves (tools/visual/aaa.py `castersMoved`). Glow and far blur are made at an eighth of the size, one round.
- MEASURED on the owner's iPhone, of a 31 ms close-up: sharpness 2.0 instead of 1.5 costs 8 ms, the land shader 6, 4x edge smoothing 5, glow and blur 4-5 (before they were made lighter); trees, their shadows, houses and smoke 1 or less each. The software browser ranks these wrongly: do not use it to decide what to trim.
- Phone runs before the 29 ms gap (it was 25): 29-30 on average, one weak second per battle (23-24). The 29 ms gap itself is not phone-tested yet.
- Speed test page: `python3 tools/make_speedtest.py <out> <version name> [cost | battles]`.

## The balance pass (24 and 25 Dec)
Owner's choices: a computer playing both sides wins about 90% on Easy ("Forgiving"), 60% on Normal, 40% on Hard. In a campaign on Normal 70% in the first battle down to 50% in the last ("Gentle start, hard finish"); Easy and Hard have the same slope. "Tanks shouldn't be the answer every time." Force sizes stay.
- **First turn:** something to see on turn 1 (not on the Kornberg, 13; its briefing says so), all platoons start inside HQ range (6 hexes).
- **Core force plus attachments** (`CORES`): two thirds of the points are fixed, the rest buys attachments; the screen starts empty and the scouts' report hints. `us` in `ROSTERS` stays the full suggested force: for the computer, the prices and the campaign's strength sum. The table in the briefing shows the core.
- **Engineers** (`ENG`): Dig in lays mines on the blue hex next to them; tap another neighbour hex to choose (`mineSpot`, `digIn(u, want)`). They clear mines and take roadblocks away by resting next to them. `G.mines` is saved. The driving map (`goalDist`) ignores mines on purpose: it is worked out once, and mines come and go.
- **155 mm howitzers:** cluster shells, Copperhead, mine shells: bought as strikes. Infantry hides in cover (`hide`). Supply trucks never run out. Measured over 960 battles (vehicles killed per platoon or strike): M1 8.7, M60 5.3, rifle platoon 2.8, cluster 2.2, Copperhead 1.8, A-10 1.6; planes and Copperhead became cheaper after that.
- **Strength:** one number per mission and level (`STRENGTH`, becomes `M.foe`) thins or thickens every Soviet wave and the ship loads. Nothing is cut from the end of the list any more, so a late wave a briefing warns of always comes.
- **Standing still:** a player who only ends turns won as often as the computer player on some Hold missions. Now a defender (both sides) leaves a good place only for a clearly better one (`AIW.stand`), and on 1, 13, 18 and 24 a second, heavier shelling (`guns: 2, wide: 3`) is announced on the spot where the player stands thickest or on the church square. `IDLE=1` before `tools/balance.mjs` plays a US side that does nothing.
- **Soviet infantry:** vehicles leave an untaken objective hex to the infantry, and infantry no longer waits at a crossroads that is already taken (`across` in `tools/commander.js`).
- **Campaign:** same maps and goals, but its own strength numbers (`BATTLES[x].foe` = [easy, normal, hard]) times the strength of the player's platoons that are left. Attachments are on loan for one battle (`LOAN`).
- **How to measure again** (copy `tools`, `neon` and `data` to another folder first, editing during a run breaks it): `node tools/balance.mjs 24 <missions> <level> mix` for win rates; `FIT=0.6:1.8 node tools/balance.mjs 56 <missions> <level> mix` for the strength that gives the target; the same `FIT` with `tools/sim_campaign.mjs 64 <level> 1000 <chapter>`. 24 games are good to about 10 points either way.

## Make decisions matter (25 Dec; plan and mock-up approved by the owner)
Before this, a player who only pressed End turn did about as well as the computer player on four Hold missions. Now standing still costs something.
- Zeroed in (`SIT`, `zeroed`, `sitting` in `tools/game_rules.js`): a platoon that fired from the same hex two turns running is hit 1.5 times as often until it leaves that hex. Both sides. Yellow crosshair on the sign, line on the unit card, reason in the odds.
- Soviet guns (`huntSitters`): every second turn from turn 4 they announce shells on two or more platoons they know of that have stood close together for two turns. The longer those stand there, the more guns (2 up to 5). One turn of warning, never within two hexes of Soviet troops, never while another Soviet barrage is announced. The scripted shellings in `tools/events.js` stay.
- Unit fields: `spot` (hex at the start of your last turn), `stay` (turns there), `shotsHere` (turns it fired from there), `team`. They save themselves; older saves start counting afresh. The tutorial has none of these rules.
- The computer player leaves a hex when it is zeroed in or part of a group that sits still (`posValue`).
- Team orders (`tools/team_orders.js`): Team on the unit card gives Move, Dig in or Rest to the 3 to 5 platoons of a team. Attack stays with one platoon. Green hexes show where everyone will stop. Fire or a mine stops the rest. Undo takes back the whole move. Next goes team by team.
- Hof campaign: 9 platoons of your own in battle 1, 13 in battle 2, 17 from battle 3 (`HOF_2`, `HOF_3`, `C.grow` in `tools/campaign_rules.js`). Campaigns saved earlier have no `grow` and keep all 17.
- Measuring: `FIT=x0.5:1.35 node tools/balance.mjs 56 all normal mix` tries strengths around the ones each mission has now (6 minutes a level).

## Lessons and field manual (31 Dec)
- `tools/lessons.js`: `LESSONS` in order of importance. `now: 1` = it is happening and always comes; all others stop after `LES_MAX` (5) in one battle. `lessonTurn()` runs when your turn starts, waits until nothing is selected or moving, shows at most one card, each once ever.
- The card selects the platoon it is about and lights the button to tap. Every tap counts and does its normal thing; the card goes away by itself (`lesTap`, `lesHud`). No button to go on.
- Overwatch comes second, right after giving orders, unless the tutorial or a battle with `hello` has told it (`G.flags.told`).
- `WORDS`: what the card says when a colored word on the unit card is tapped: what, why, how to fix it. A new chip in `hudDraw()` needs a line there.
- `tools/field_manual.js`: `MANUAL`, all rules in 17 topics. It took the place of How to play, also before the first battle. The naval battle keeps its own page (`navHow`). A rule change needs a change of its sentence here.
- Browser keys: `af-lessons` (1 on, 0 off; whoever has a campaign or a finished battle starts at 0), `af-learned` (topic: 1 learned, 2 tutorial; `c_` + id = this card was shown). On the battle: `G.lesTurn`, `G.lesN`.
- Every lesson comes once ever, also when the battle is left early or started again (the owner, 31 Dec: don't explain overwatch every time). "Show every lesson again" in the field manual brings them all back.
- No lessons in the tutorial, at sea or while the computer plays (`&lessons=1` allows them there).
- The word is morale everywhere, never nerve.

## Battles where things happen (31 Dec, mission 18 first)
The test for every battle: a surprise by turn 3, one hard choice, the goal changes once, somebody with a name in danger, the ground looks different afterwards.
- Rules: `tools/events.js` (format at the top of the file). An event can carry `ask`: the battle waits for the answer, `G.chose[id]` remembers it, `chose` / `notChose` / `on` / `off` / `held` / `home` / `near` / `clear` in `when` use it. New actions: `blow`, `burn`, `drop`, `train`, `out`, `flag`, `last`. The computer answers by the `ai` weights (`EV.autoAnswer`).
- A blown bridge is river: the ground is shared by all battles on a page, so `mendBridges` puts bridges back when a battle is set up and `recut` cuts them again after loading a save. `M.blown` = gone from the start.
- `M.people`: the battle is won by getting people out (`score()` in `tools/game_rules.js`), not by places held. `M.extra`: platoons that belong to the story. `M.hello`: who calls you before turn 1.
- On screen: `tools/happen_show.js` (question sheet, broken bridges, fire, train, crowd, `NEWS` and `DID` for the report). The train runs on the open track south of the platform roofs; the roofs hide the platform tracks.
- Test: `Q='&pick=1021&d=easy' EVENTS=1 node tools/visual/playthrough.cjs <out> 18 40 1000` plays with fixed answers (one digit a question, in the order they come) and takes a picture of every event.
- Place names are real. Katrin, Boone, the train and the battle are invented.

### "Do this now" and the opening (31 Dec 2026)
The owner's first phone test of Hof: "I don't even know what I'm supposed to be looking at". Rules since then for every battle with events:
- Opening (`M.hello`, shown by `hello()` in tools/happen_show.js): at most three cards, in this order: your job, the danger, your first move. Each has a sign on the map for the thing it talks about. No quotes, no answers in someone's voice. Say who does it: "You drive them back".
- `nowStep()` gives one line, always on screen in your turn, with the next tap or the current goal; "Show me" flies there. The hex it means is green and stays green when the platoon is selected (`nowStop`).
- Test it with real taps on the screen, never by calling the game's functions: a target that is off the screen or under a panel only shows up that way.
- The owner, 31 Dec: every word on screen must be needed. One short sentence, the advice fits the platoon that is selected (`shotLine`), and never promise a shot that is not there.
- Next goes to platoons with a shot of 15% or better first, each once a turn (`shotsLeft`), in every land battle.
- Overwatch is explained once ever, on a card right after the first move of the first battle with `hello` (`tellWatch`; not if the tutorial or a lesson taught it), and before every move the card names the known enemies that can fire on the way (`willFire`, the rule the drive uses). `tellWatch` also marks overwatch as learned for the lesson cards.

## Retake the village (mission 2) with events, 31 Dec
- Story: the nurse Katrin Wendt sits in a village cellar with 18 patients. Turn 2: hold fire (she guides our guns on turns 2 and 3, two Abrams platoons on turn 4) or shell the village (6 patients die). When the village is taken her ambulances come into play and must go south to row 10. `star: 'Katrin'`: the best result needs her home.
- First moves: `M.scout = { task, from, types }` picks the nearest platoon for a side objective. It gets the same green trail and words as a story platoon, and the balance test drives it too. Never send it before the guns that cover the place are dealt with: from turn 1 it lost three of four tanks, from turn 3 one.
- Computer against itself, Normal, 60 games: 73% wins, both choices alike (75 and 72%), Katrin home in 48 of 55. Not measured: Hard, a real campaign force.
- Fixed on the way: `{ spot, turns }` only made the battle longer and showed nothing (also in mission 8, Anna in the tower).

## Three campaign battles with events (31 Dec 2026)
Missions 7, 8 and 17 work like Hof (18). Rules in `tools/game_rules.js` (`hello` = opening cards, `extra` = story platoons with `to: 'bank'|'exit'`, `prize`), events in `tools/events.js`, screen in `tools/happen_show.js` (`NOW` = the line that says what to do, `NEWS`/`DID` = the end report).
- 7: buses over the bridge; wait for 40 on foot?; Leopards to the bridge or the town; from turn 7 the west ford counts instead of Moos.
- 8: Anna leaves the tower or guides guns; reach the tower by turn 5; the listening truck is the prize (needed for the top result).
- 17: ambulances; Ruiz stays or drives; the autobahn bridge falls on turn 7.
- `R.EV.memo()` gives what the war should remember (also `G.memo`).
- Civilians (`civ`) cannot attack or dig in. Overwatch never fires on ambulances (`cross`).
- Hof's crowd uses Neon's pieces (`neon/station.js`); woman_old and pram are left out (faulty).
- Test page with several battles: `tools/make_testpage_many.py`.
- Measured, Normal, computer on both sides, 24 to 40 games: 7 about 75-80% wins, 8 about 45% wins and half draws, 17 about 78%, 18 about 63%. Hard, a real campaign force and phone speed are not measured.

## The Salang road, mission 29 (31 Dec 2026, on a branch, not live)
Invented battle on a real road, October 1985: Green Berets (Captain Cole) and Afghan fighters (Yusuf, schoolteacher) burn fuel for Kabul. Invented: the battle, all people, Americans there, Stingers there (real ones came in September 1986), the charge in the cliff.
- Rules of steep maps (`M.steep`, tools/game_rules.js "MOUNTAINS"): wheels and tracks keep to the road and gentle ground, men climb slowly (`climb` = faster), tank guns can't aim above `elev` degrees, +1 power "from high above", rocks hide men (`t.rock`). Line of sight uses the real heights.
- `M.fuel`: the grade is the share of fuel columns burned (7, 6 or 4 of 8). The best grade also needs the villagers when they were asked for.
- Events: cliff (asked on turns 2, 4, 5, 6, 7 while Yusuf is at the wire), Hinds turn 3, second half turn 4, paratroopers on the crest above most of our platoons turn 5 (`at: 'above us'`), village turn 7, column turns back four turns after the cliff fell (`shut`). Closing on turn 2 means all four stuck columns must burn; waiting can catch all eight.
- Green Berets (`charge: true`): Dig in becomes **Mine road** when a road is within two hexes, one mine a team (`chargeSpot`). New actions in tools/events.js: `fall` (closes hexes for vehicles, `G.fallen`), `back` (new exit), `stay`, `leave`. A platoon of the story may have hexes as its goal: `to: [[r, c]]`, `off: 'flag'`.
- The fuel drives on along the road whatever happens (planNow), piles up at `jam` when the road is closed.
- Map: tools/mapmaker/make_mountain_map.py. After a change: `node tools/dump_terrain.cjs salang`. Look: tools/world_afghan.js, tools/visual/arid.py. Pictures of men on foot: tools/visual/foot_icons.cjs.
- Checked 31 Dec, 20 computer games each: Easy 95%, Normal 77% (60 games), Hard 55% wins on the gullied map (`FUEL=1 node tools/sim.mjs 20 29` shows fuel and choices). Lighter to draw than Hof and Oteren (about 290,000 to 355,000 triangles, 59 to 66 draw calls). Not measured on a phone.
- Look (31 Dec, second round): `tools/mapmaker/erode_mountains.py` runs once after make_mountain_map.py and cuts gullies into the heights (map file: `eroded`). tools/world_afghan.js: colors by ribs and gullies, rock ribs along the spurs (`ledge_*`, never in the middle of a hex), mud-brick farms in 5 shapes and 4 colors (`AF_OWN`), stone field walls. After new heights: dump_terrain, topo.py + pictures.py (map sheet), pictures.cjs salang (menu picture).
- Open: Neon's models (crags, mud houses, portraits of Cole and Yusuf, neon/salang.js) are not made yet; the 108th division's name is unverified; one war campaign: see WAR in the campaign thread, winning here should weaken Hof.

## One war (31 Dec 2026)
Hof, Denmark and Norway as one war of 14 days. Rules and numbers: `tools/war_rules.js` (no screens). Screens: `tools/war_screens.js`. The platoons, repair yard, briefing and report are the campaign's own (`tools/campaign_*.js`); a war holds three campaign objects, one a front, with `C.war = 1`.
- A day: news, war map, pick one battle, help one officer or not, fight, reports, sometimes a question, next day. Day 1 has two battles, both at Hof. `W.stage` says where you are, so closing the page loses nothing.
- Days 1 to 8 follow the story of each front (`WAR` calendar). From day 9 the battles come from who holds what: they attack places you hold (2 a day, 3 on days 12 and 13), you may take lost places back (`x1` to `x27`).
- 15 places on three fronts. A lost place is theirs until somebody takes it back. Four endings, by places held and by what you told Wendt.
- An officer's odds on screen are the odds rolled. Help costs 20 points and adds 2 or 3 in 10. Points: win 45, draw 30, loss 15, an officer's win 10.
- The Soviets no longer shrink when you lose vehicles (old campaigns too). Short of platoons, you get half of what is missing as extra attachments. Winning weakens them on that front, losing strengthens them, and it fades by 30% a day.
- Saves: `af-war`, `af-battle-war`. Old campaigns keep their own keys. `af-mode` = `war` or `old` says which one the campaign screens show.
- What a battle remembers (`R.EV.memo()`) goes into the log and the morning news (`warMemo`).
- A new front or battle: an entry in `X_BATTLES`, `AT` and `PLACES14`, a headline in `WAR_HEAD`. Salang needs no place of its own on this map: a win there can lower `W.foe.hof`.
- Measured, 8 whole Normal wars, computer on both sides, before the last small changes: you win 81% of your battles, officers 72% of theirs. Easy on purpose for now; the balance pass comes last.
- Map of Europe: `tools/war_map.py`.

### What playing the Soviets needs
The computer can already play either side. The screen cannot: about 200 places in the code take "US" for the player (orders, fog, events, shops, reports), and every mission, text, voice and picture is written for NATO. The way in: keep "US" as the name for the player inside, and give the player Soviet platoons. Needed: missions turned around (attack instead of hold), Soviet command radius, artillery and attachments, a commander for the NATO computer, colors and signs, briefings and story with Sorokin and Akhmetov, voices. Start with one battle.

## Three more Soviet battles, missions 32, 33, 34 (1 Jan 2027, live, backup/before-soviet-battles)
- 32 "The last train" (Hof, map hof_n): one floating bridge beside the town hall or at St. Mary's, St. Michael's bridge falls in turn 4, let the train with 400 people through or shell the track, town hall burns in turn 6, lower bridge replaces it in turn 7.
- 33 "The tower that listens" (kornberg_n): fog until turn 5, false order or radio silence, tapes by turn 6, Sergeant Keller (a woman) and her wounded, forest road replaces the ski lift in turn 7.
- 34 "As far as we go" (muenchberg_n): hold. Fuel for T-80s or aircraft, Brandt's East Germans go home (truce) or stay (white sheets in turn 8 if he lives), road home replaces Schlegel in turn 7, flank attack in turn 8.
- Maps: tools/mapmaker/turn_map.py (now with railway yards). Events: tools/events.js. Now line, morning paper, what you did: tools/soviet_now.js. `people.guest: true` = the people on the platform don't decide the grade. Station camera turns with the map (MAPJ.turned).
- Computer against computer, Easy / Normal / Hard: 32 89/59/55 %, 33 91/61/28 %, 34 93/65/55 % (40 to 80 games). The computer drives the player's HQ into fire (32: lost in nearly every game), so a real player does better. Look at this in the balance pass, mission 30 too.
- Single battles has a folder "Soviet side" (FOLDS in tools/menu_screens.js), made from every mission with nation 'SU'.

## The other bank, mission 30: you command the Soviets (31 Dec 2026, live)
A trial battle, the autobahn bridge seen from the north. In the code the player is still 'US' and the computer 'SU' everywhere; `nation: 'SU'` on the mission changes vehicles, colors, names, words and voices.
- Helpers: `RED()`, `FOE()`, `armyOf(side)` on the page, `red()` and `R.redTexts()` in the rules, `REDS` and `BLUES` (shop texts), `SWAP.SU` in tools/balance.mjs.
- The player's side is always the south edge, so the map is turned round: `python3 tools/mapmaker/turn_map.py rudolphstein` makes `rudolphstein_n`. It stops on maps with yards, runways or marsh. Then dump the terrain, places and sheets as for a new map.
- Story (tools/events.js, 30): refugee buses on the bridge (let over = the Americans wait until turn 6, pushed aside = turn 5), guns on turn 3, second wave by autobahn or ford on turn 4, bridge blown unless you hold it, new goal on turn 7.
- `calm: n` on a mission: the computer does not fire until turn n is over (not by itself, not in its own turn, no air strikes). Here 1. The first move leads Akhmetov into the woods at 6,-6, where he also survives turn 2; on the road he did not.
- `leave` in events takes `way` (hexes to drive) and `sub` (words over it).
- The box leads Lieutenant Akhmetov on turns 1 and 2 only, and not when he is down to one tank.
- Measured, 80 computer games each: Easy 91%, Normal 57%, Hard 35% wins. Letting the buses over wins more often than pushing them aside.
- Checked with real taps at iPhone size: turns 1 to 9, both answers about the buses, end screen, resume. Not checked: phone speed, a real phone.
- Still NATO only: the war screens, attachments of a Soviet campaign, the other maps turned round, new Russian voice lines for this battle.

## Turn flow, framing and fire (night of 31 Dec, not live yet)
- `fitView(points, closest distance, options)` in `tools/build_bridge_page_cam.js` gives a camera that shows all points in the part of the screen no box covers (`freeBox`). Use it for every new move of the map camera; the first point is the one that must be seen. `select()` moves the view only when the platoon would be hidden.
- `tools/turn_flow.js`: the report after the Soviet turn (`gRep`, up to three lines, gone after your first order), `needsYou` (which platoons Next counts: a shot, zeroed in, under announced shells, or not dug in; each only until you have looked at it), `endWarn` (first End turn with shots left only warns), and `anyNow`, the Now line for every land battle without an entry of its own in `NOW`.
- One box at a time: an open lesson hides the Now line in those battles.
- Fire: `fire: 1` on a particle in `neon/fx.js` draws moving flames in the smoke layer, sorted with the smoke, so near smoke covers far fire.
- Film captions: `lvSay(name, line, side, wait)` shows Yours or Enemy; `wait` holds the words until the camera arrives.

## Which places win (31 Dec, after the owner's test)
- The list on the map starts with what wins ("Hold 2 of 3 to win"), then the places. Points are only in the briefing and the result.
- A timed extra goal is a bonus and says so everywhere: list, sign, Now line, card, briefing, start screens. Its task needs `get` (the reward in a few words). A task where people wait has `save` instead and is called Rescue.
- The Now line offers the bonus only when nobody has a shot left.

## The Elbe chapter: "Tanks on the heath" (mission 31, 31 Dec)
State: built and playable (single battle, place "Lüneburg Heath"). Computer wins about Easy 93%, Normal 63%, Hard 46%. Checked: saves, two whole computer playthroughs with pictures, the first three turns with real taps at phone size. Not checked: a real phone, phone speed with the fire burning.
**Place:** Lüneburg Heath near Wulfsberg (lon 9.8875, lat 53.1227, turned 40 degrees), a real British training ground. Map: `python3 tools/mapmaker/make_map.py heath <raw data folder>`; `heath_e.bin` holds where heath grows. Look: `tools/visual/heath.py` (ground, paint), `tools/world_heath.js` (houses, junipers). Towns: Wulfsberg (row -7), Tütsberg (east edge, row -3), Bockheber (row 18).
**Units:** `CHAL CHIEF SCIM STRIK UKINF MILAN UKMOR RAP LYNX BED UKHQ` in `tools/game_rules.js`, models `neon/british.js`, names in `tools/order_of_battle.js`, shop `SHOP_UK`, pictures `UK=1 node tools/visual/foot_icons.cjs <out>`. `nation: 'UK'` switches all of it on.
**True:** British armour trained here from about 1950 to 1994; Royal Hussars and 2nd Royal Tank Regiment at Fallingbostel, Queen's Own Hussars at Hohne; the Dutch corps that should have held this sector needed at least 48 hours. **Guess or invented:** the Soviet divisions and their tanks, who had Challengers that autumn, Major Rennie, Corporal Baker, the battle.
**The battle (12 turns, hold, October 1985, dawn fog):**
1. Opening cards: your job (hold the heath until the Dutch come), the danger (they come out of the fog), first move: Baker's Scimitars (`extra` with `to`) drive to the edge of the fog.
2. Turn 2, "Shapes in the fog": three tanks, no radio. Fire / Hold fire / Green flare. It is always Major Rennie's Chieftains. Fire: he arrives one tank short. Hold: he arrives whole, a T-64 platoon close behind. Flare: whole, but Soviet guns shell your front. If Baker is in place he gives a hint ("one engine is coughing"), never the answer.
3. Turn 3: the fog lifts and the whole heath is full of tanks (`weather: clear` and a wide `spot`).
4. Turn 4: set the heath on fire? `burn` with a list of hexes (`HEATH_FIRE`): three turns, nobody drives through, only Challengers see through the smoke; the ground stays black (`G.burnt`, mask texture `uBurn`, shader in `tools/visual/living.js`).
5. Turn 6: new orders: give up Wulfsberg (`drop`), hold Bockheber woods (`place`); a second column from the Tütsberg side.
6. Turn 7: Rennie's engines won't start: leave the tanks (he comes back on turn 10 with fresh ones) or stay (can shoot, can't move until turn 9).
7. Turn 10: the first Dutch Leopards arrive.
The three dark shapes are in `tools/heath_show.js`. `{ view: [r, c], far }` is a new event action: the camera looks somewhere. BRDMs come on turn 2 so that nobody shoots at Baker's first move, which the game asks for.

## Nine more Hof battles where things happen (31 Dec 2026, on a branch, not live)
All written in `tools/events.js` (MISSION_EVENTS) and `tools/game_rules.js` (brief, hello, extra); the "Now" line, the next morning's news and the "what you did" lines in `tools/hof_now.js`. Each has a surprise by turn 3, a hard choice, a goal that changes once and a named person in danger.
- 1 Saale crossing: Wendt talks to his old East German regiment, or you shell it. From turn 6 a pontoon bridge must be stopped.
- 9 Ambush at the airfield: Wendt sends the column a false order by radio; later part of it turns on the camp at Konradsreuth.
- 10 Railway town: trains leave Hof; the last one is stuck: repair the track or take the nurses out by road.
- 11 Street by street: the Soviets take the patients' train: break the track or get there first.
- 12 Through the wall: Wendt opens the wall alone, or everyone breaks through. Then hold Mödlareuth while 400 people walk out.
- 13 Listening post: send the tapes at full or low power; the mast falls, Keller drives them down.
- 14 Retake the tower: all of the tapes (two turns to load) or the last hour (best result then is a tactical victory).
- 15 Road to Nuremberg: ten minutes of truce from Sorokin for Marta Vogel's buses, or refuse. On turn 9 "Road south" replaces the autobahn exit.
- 16 Counterattack: spotters in the church tower: shell it or storm it. On turn 9 a command post north of Schlegel; destroying it is worth one grade.
Computer wins on Normal (24 to 60 games each; draws not counted): 1: 59%, 9: 72%, 10: 69%, 11: 31%, 12: 92%, 13: 81%, 14: 83%, 15: 62%, 16: 31% (34% draws). Not measured: Easy, Hard, a real campaign force. The big balance pass comes later.
All actions are listed in the comment at the top of `tools/events.js`. A task with `must: true` is a goal, not a bonus: without it the best result is a marginal victory, and the computer guards it.
Train pictures: RAILWAY in `tools/hof_now.js` holds the way per map. Look at the picture when the camera or the stop changes: at distance 46 the train could not be seen in the fog.
Looked at on screen (phone size): openings with real taps and whole computer playthroughs of all nine, the wall coming down, the walk through it, the pontoon bridge, the trains. Not checked: a real iPhone.

## Simulated effects, trial (1 Jan 2027, on a branch, NOT live)
- Why: a mock-up of AAA fire, smoke, explosions and damage inside the real game. Trial page: `mission-bridge.html?m=3&fxshow=1` (three scenes, Today and New).
- `tools/visual/pyro.js` + `pyro.py` (runs last): four simulated picture series in one draw call, flying pieces in one, black trunks in one. Light from the four strongest fires and smoke-column shadows sit in `GLSL_FOG` (`pyGlow`, `pyShade`); shock wave and hot air in the last full-screen step. `PY.on = false` gives the old effects.
- It already replaces `NFX.impact` and `NFX.burn` everywhere on this branch. Houses falling apart (`pyShellHouse`), trees laid flat (`pyFell`) and burning trees (`pyTorch`) run only in the trial scenes: battles, saves (black trunks) and winter or sea maps still need them wired in and checked.
- Pictures: `tools/pyro/fl.py <boom|fire|dirt|puff> <scale> <folder>` simulates (1 to 2 minutes each, needs numpy, scipy, numba), `atlas.py` lights and packs them (folders B, F, D, P). Six grey pictures, 1.2 MB to load, about 32 MB on the graphics chip.
- Measured: script part 0.2 to 0.3 ms a picture in the cloud browser. NOT measured: the phone. The trial page shows the slowest second of a scene.

## Close-up impacts (1 Jan 2027, live)
- Why: John wants the close-up volley film to hit hard; flat fires above the vehicles and flat hits were the complaint. Trial page: `mission-bridge.html?m=3&fxvolley=1` (kill, hit, ground miss, tree miss, whole volley; Today and New). `window.__show.play(0..4, true|false)` from a script.
- Fire, smoke and soil are real 3D volumes: `tools/pyro/hull.py <kill|burn> <folder>` simulates gas around a solid hull, `soil.py <folder>` throws soil, `pack.py <kind> <folder> <out>` writes four grey pictures each. `tools/visual/volume.js` marches rays through them at half resolution after the scene (`volPass`), stops at the depth of the scene, and the last full-screen step lays them over the picture. About 750 KB to load, about 29 MB on the graphics chip.
- `tools/visual/hits.js`: `hitKill`, `hitArmour`, `hitGround`, `hitTree`. Loose pieces are connected parts of the vehicle's own model; holes, soot and the char front are a paint shader (`dmgMat`).
- In battle: `tools/visual/war.js` (wired in by `pyro.py`). `warAim` decides where a round of `volley()` ends up (the plate facing the shooter, a tree, a house, the field), `warLand` shows it, `warKill` picks the way to die by kind of vehicle (`WAR_CLASS`: autoloader tank, older tank, M1 with vented shells, thin armor, ammunition carrier, truck, fuel truck), `warEnd` turns it into an ordinary burnt wreck about 14 s later. Rockets, bombs, mines: `warOwe` swaps the big bang for the vehicle's own death. Aircraft, ships, water and far-away fights keep the effects of pyro.js.
- Saved: burnt wrecks, where the turret lies (`f.t[3]` = upright), snapped trees (`snaps`). Not saved: holes in vehicles that live on, and fires.
- Load: at most 7 passing clouds (4 when slow), the two nearest wreck fires in 3D and the others as pictures, `warSpeed` lowers the sharpness of the clouds when a picture takes over 38 ms. NOT measured on an iPhone.
- Check films: project files test-tools/effects/ (`w.cjs` forced results, `wr.cjs` save and Resume).
- A kill follows from where the round got in (`killWay`: direction of the round against the hull): side = ammunition (`killAmmo`, at once or after a torch out of the hatches, turret thrown six ways), rear = engine and fuel (`killFuel`, turret stays, only the back burns), front = crew (`killCrew`, hatches fly, smoke, one in three cooks off later). `o.v` 0 to 5 picks the variation. Two more volumes, `jet` and `fuel`; five together take about 43 MB on the graphics chip. Layout is the T-72's; other vehicles need their own (the M1 vents its ammunition upward and keeps its turret, carriers burn).
- `hull.py kill`: the jets were softened by hand after this file was saved, so a new run looks slightly harder than the shipped `vol_kill`.

## Under fire (1 Jan 2027, NOT live, stage 2 of the work plan)
Code: `tools/visual/react.js`, `react.py` (runs after pyro.py). Only looks: rules, saves and the computer's decisions know nothing of it.
- `alarm(v, x, z, from x, from z, pend)` runs when a round, rocket or bomb has landed on a platoon. Turrets swing to the gun that fired, each survivor picks a place (`rePlace`: free of houses, trees, water, wrecks and friends, away from the gun, behind something if possible) and drives there (`reDrive`: real acceleration, turning and braking). A vehicle with a round still on its way waits for it (`due` in `volley()`), so hits never land beside it.
- M1 and carriers back out. T-54 to T-80 had one slow reverse gear, so they dash forward and aside (`RE_LAZY`). Dug-in vehicles drop straight back out of the hole, the bank stays. Not yet: men on foot, towed guns, aircraft, ships, vehicles on bridges or swimming.
- About 2 s after the film everyone drives back to his place (`v.react.home`). A move order ends it at once; `planDrive` starts from where they are.
- `rePair`: the film of the target shows the vehicle that is struck and the nearest survivor, with the place it drives to.
- Burnt look: a knocked-out vehicle used to stay green for 6 s (front kills), longer than the film. Now the fire starts to eat over the whole hull after 1.3 s (`warKill`).
- Test scripts: project files test-tools/alive/ (`clip.cjs` frames for a clip, `tr.cjs` measures paths).

## Driving and the shooter's camera (1 Jan 2027, live)
Code: `tools/visual/drive.js` and `drive.py` (runs after living.py), parts in `tools/vehicles/kit.js`, `tools/build_bridge_page_units.js` and `tools/build_bridge_page_cam.js`.
- Wheels and tracks turn in the vertex shader: every corner of a close-up model has `aRoll` (wheel: axle and radius; track link: the way to the link before it). `rollHull` runs just before each hull is drawn and sends how far it has rolled. Vehicles share one paint and three.js would send such a number only once for all of them, so rollHull sends it itself, and must then put the program that was active back (else three.js skips light and fog, and vehicles turn white now and then). At speed the turning is held at the quickest pace the eye can follow, otherwise wheels seem to run backward. New wheels: build them with `H.wheel`, `H.drum` or inside `H.turns(x, y, r, f)`.
- `rideTick`: nose up when pulling away, dip when braking, lean in turns, dust by distance driven (`NFX.roadDust`), none in rain, water or on bridges.
- `lowView`: the shooter is filmed from low beside the platoon. Trees hardly count, because those in the way step aside. Over 256 possible fights in missions 2, 15, 18 and 24 the camera looked down more than 35 degrees in 53 before and in 0 now.
- The film cuts hard (`CUT`) from shooter to target and back, and the first shot comes about 0.2 s sooner. Mortars, aircraft and ships are filmed as before.
Not measured: speed on a real iPhone.

## Stage 1 fixes (1 Jan 2027)
- The owner kept the battle screen and asked only to tighten it: all of it is CSS in tools/tight_screen.js (loaded last) plus tightHud(). With a platoon selected at 402x874 the free map went from 55% to 68% of the height.
- Truth check: `node tools/truth.mjs 5 all normal` prints, per mission, the opening cards, whether each red sign has such an enemy and whether you know of it, and how many platoons start without HQ or truck. Run it after changing cards or starting places.
- A sign on an opening card may name a class instead of a hex: `['Missiles', 'at', 0, 1]` stands on the nearest known one. `know: ['at', 'tank']` on a Capture mission says which enemies you know at the start. Signs that do not fit are shown at the edge with an arrow (showSigns in tools/happen_show.js).
- Fair starts: closeUp() in tools/game_rules.js moves platoons out of reach closer to HQ and truck (Hold and Destroy only; positions only). Computer against computer, 24 games each, 3, 6, 7, 18, 26, 29, 34: 64% won before, 75% after. The balance pass must take this in.
- The Now box hides while a lesson card is open (lesHud).
- A finger whose end was never told (screenshot, app switch) counted as down for ever, so the map zoomed but did not slide. The first finger down now clears all others. Found in the code; the owner's own case was not reproduced.

## Stage 2, the rest (1 Jan 2027, NOT live)
Order of the edits: react.py, men.py, films.py, surfaces.py, dusk.py, guns.py in tools/visual. All only looks: rules and saves are unchanged.
- **Earthworks**: `inHole(v)` in react.js remembers the hex where a platoon dug in. The rules end "dug in" when it attacks (unchanged), but the earthworks stay and it does not drive out until it moves.
- **Soldiers** (men.js): Neon's moving soldiers (neon/infantry_body.js, infantry_moves.js). `?oldmen` = the old statues. Breathing men do not redraw the shadows.
- **Films** (films.js): return fire is shown in the same picture; in the enemy's turn the camera stays down between fights; an air strike is followed from behind the jet, then cuts low to the target.
- **Surfaces** (surfaces.js): assets/tex/detail.webp is packed from neon/detail (6 tiles, one read per pixel); contact shadows are one instanced mesh, only near the camera. Off: `?nodet`, `?nocs`. Rocks at Salang from neon/rocks.js, plants on the heath from neon/heath.js.
- **Light** (dusk.js): `DAY` says which missions run into the evening and how far; light shafts and glowing leaves need no extra pass. Vehicles and men get a third less haze than the land.
- **Howitzers** (guns.js): the 2S1's gun was fixed in place and never rose. Barrel points now turn about the trunnion in 14 shared steps; the first round waits 0.75 s for it. The BM-21's tubes were always drawn raised.
- Drawing cost about equal to main on a computer without a graphics card (mission 9); iPhone speed NOT measured.
- Hard camera cuts only somewhat fewer: 44 to 65 in about 240 to 270 s (before: 43 to 72 in 198 s).
- **No movement before the hit** (1 Jan, after stage 2): a shaken platoon used to shiver from side to side (`v.body.position.x`, since the battle map of Dec). The rules decide the result when the shot is fired, so the shiver began before the round landed. Removed; smoke of shaken platoons also waits for the landing (`v.held`). Check: test-tools/alive/still.cjs and real.cjs: 96 volleys in missions 2, 9, 18, one vehicle moved, still settling from the attack before.

## Speed work of 1 Jan 2027 (live, backup/before-speed-work)
- `tools/visual/thrift.py` (runs last): while the film bars stand still, nothing is drawn behind them (`barsTick` cuts every pass); 17% of the pixels at 402x874. `lvOff` must stay the only way the bars leave.
- `ground.glsl` skips field and road work where there is none (same pixels). `volume.js`: rays start and stop at the cloud's real edge per step (`K.box`), the shadow inside a cloud is worked out every second step.
- Owner's iPhone, 40 ms picture with seven clouds: clouds 7, land 2 to 4, trees and grass 2, smoke pictures, shadows and corner shading about 1 or less. Lighter color format: no gain.
- Battles before and after (stage 2 included after): valley 28.2, slowest second 20, to 28.5 and 24; Hof 28.5 and 26 to 29.3 and 28.
- On the branch, not live, not phone-tested: when most pictures come late, sharpness goes from 2.0 to 1.5 in one step (was two).
- **Flicker at the water's edge** (1 Jan, in the surf since 25 Dec): sea and beach lay within the depth buffer's smallest step when seen from high up. `tools/world_coast.js` now lifts the sea 0.04% of the distance toward the camera and takes the shore line from the height of the land (`raw`). At Faxe flickering pixels fell from 3,359 to 200 at distance 200 and from 1,771 to 43 at 130, same look.

## The showpiece battle, trial (1 Jan 2027, branch claude/project-thread-pvs2it, NOT live, NOT measured on the phone)
- Mission 2 "Retake the village" only, `SHOW` in tools/visual/show.py and show.js (runs before thrift.py). `?m=2&plain` shows today's picture. New light and hour (9:40), field colors, hedgerows, closer woods with gold stands, a river that shows the sky, flatter camera (`pitchMax`), burning village with smoke.
- Before a rollout: `SHOW` is fixed when the page loads, so changing mission on the same map in the menu keeps the old picture; campaign and war battles not checked; trees are saved by number, so an old save fells the wrong trees; flatter camera stacks more unit signs (up to x4 in the opening view).
- Speed: the smoke (60 pictures) is the main added per-pixel work. Measure first.
