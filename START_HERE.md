# START HERE: Autumn Forge

Turn-based Cold War strategy game for the iPhone, in the browser. Read this file first; it is the one plan. Keep it under 8 KB: change lines, don't add diary entries.

- Play: https://dakotamaverick01.github.io/coldwar-hex/ (every push to `main` goes live there)
- How each part works: `docs/GAME_NOTES.md`. Long: run `grep -n "^## " docs/GAME_NOTES.md` and read only the part you need.
- Sources and licences: `ASSET_CREDITS.md`. Briefs for Neon (Gemini): `handoff/NEON_*.md`.
- Old decisions, not true any more in places: `docs/archive/`.

## Status (31 Dec 2026)
Live on `main`: "Make decisions matter" (26 Dec) on top of the balance pass (25 Dec; before it: `backup/before-balance`).
- 28 missions on 14 maps: Hof area 1-19, Faxe beach and bay 20-23, Arctic Norway 24-27, tutorial at Mödlareuth 28.
- Three campaigns: Hof, Baltic, Arctic Norway. Battles save themselves (Resume), except the tutorial.
- Last put live, all 24 Dec: Norway chapter, new menus, 20-point quality pass (phone test passed), burnt-out wrecks, stacked unit signs, tutorial, steady 30 frames a second.
- Low shooter camera, turning wheels, dust (1 Jan): branch claude/project-thread-r3x8pj, NOT live. GAME_NOTES "Driving and the shooter's camera".

## Teaching new players (live since 31 Dec, old version: backup/before-lessons)
The tutorial is rebuilt as one scripted battle of four turns, in the style of the Hof opening: a box always says the next tap. Later battles have short lesson cards, colored words that answer a tap, a field manual instead of How to play, a Lessons switch in Settings. How it works: `docs/GAME_NOTES.md`, "Tutorial" and "Lessons and field manual".
Waiting: a gentler first campaign battle, placing units from battle 2 on.

## One war (31 Dec, on a branch, NOT live)
The three campaigns become one war of 14 days on a map of Europe. Each day you fight one battle, your officers fight the others, and on day 14 you keep what you hold. NATO side only so far. Old campaigns stay playable under "Your old campaigns". How it works, and what a Soviet side needs: `docs/GAME_NOTES.md`, "One war". Soviet single battles: 30, 32, 33, 34 (GAME_NOTES "Three more Soviet battles").

## Battles where things happen (live since 31 Dec, old version: backup/before-hof-events)
Mission 18 "The city of Hof" is the first one: questions that stop the battle, a bridge to blow, Boone with a captured map, the town hall on fire, new orders, a train for 400 people, a report on what your choices did. The owner tests it, then the other battles follow. How it works: `docs/GAME_NOTES.md`, same title.
The owner, 31 Dec: a bit too easy is fine for now, a full balance pass comes when new units and maps are in.

## Make decisions matter (live 26 Dec; the version before it is `backup/before-decisions`)
Built: "Zeroed in", Soviet guns on groups that sit still, a computer player that changes position, team orders, Hof starts with 9 platoons (then 13, then 17). How it works: `docs/GAME_NOTES.md`, same title.
Not measured yet: speed on the phone with this version.

## The balance pass (live 25 Dec)
Built: something to see on turn 1, start inside HQ range, engineers with mines and roadblocks, 155 mm strikes, infantry hidden in cover, fixed core force plus attachments, campaign attachments on loan for one battle, supply trucks that never run out.
The owner's phone test of mission 2 felt good. All missions and campaigns are balanced with the computer playing both sides; numbers are in `STRENGTH` (`tools/game_rules.js`) and `BATTLES[x].foe` (`tools/campaign_rules.js`):
- Targets: Easy about 90% wins, Normal 60%, Hard 40%. Campaign on Normal: 70% in the first battles down to 50% in the last; Easy and Hard follow the same curve.
- Tables: `node tools/balance.mjs 16 all normal mix` and `node tools/sim_campaign.mjs 12 normal 1000 hof`. `IDLE=1` in front plays a player who does nothing.
- A rule change moves these numbers: measure again after every change to rules or the commander.
Force sizes stay (13 to 32 platoons), except the first two Hof campaign battles. Win rates in the notes from before 25 Dec are out of date.

## Open bug list (recheck every run; remove a line only when it is fixed and tested)
0. On Normal, only ending turns still wins about 20% on mission 13 and 16% on 27 (goal: 10% at most; the other Hold missions are at or near it).
1. Steady 30: before the last change battles averaged 29-30 with one weak second each (23-24). The last change (29 ms gap) is not phone-tested.
2. Stacked signs, wrecks and tutorial: no phone test result noted yet.
3. Narrow alleys in Hof: a tank's corner can brush a wall.
4. Hof: a platoon ordered straight across the main station drives through the building.
5. Paratroopers in woods can hide the battle camera (Faxe; noted before the camera was improved, recheck).
6. Defeat screen pictures still show the old wrecks (`tools/visual/pictures.json`, "lose").
7. Norway: deep snow slows nobody down.
8. Ships sunk in Faxe Bay do not weaken the landing in mission 20.
9. No voices for Norway and the naval battle. Recording costs Google credit: ask the owner first.
10. Before a Plauen map: check the tower heights in `neon/plauen.js`.

## Rules that stay
- Four commands only: Move, Attack, Dig in, Rest. Everything else happens by itself.
- A unit is a platoon. Only infantry captures objectives. The odds shown are the odds rolled.
- The game never shows what the player cannot know (enemies that moved, are done or hold fire look the same as others).
- Real places, units and history, checked. Label what is invented.
- iPhone first. Target: a steady 30 frames a second on a warm phone.
- Short wording on screen. Mock-up before anything big or visual.
- Assets: own work, CC0 or open licence only, each logged in `ASSET_CREDITS.md`.
- No paid Google call without the owner's yes for that call.
- Nothing personal about the owner in the repo or on public pages. Commits use the noreply identity.
- Going live needs the owner's yes. First push the old `main` as `backup/before-<name>`.

## Build
Never edit `index.html` or `mission-bridge.html`: they are built.
- `python3 tools/assemble_bridge_page.py` builds both. If it stops with NOT FOUND, a line that `tools/visual/edits.py` replaces has changed: update that rule.
- Rules and missions: `tools/game_rules.js` (`MISSIONS`, `ROSTERS`, `TYPES`, `budgetOf`); missions 4-6: `neon/missions.js`. Sea: `tools/naval_rules.js`. Campaigns: `tools/campaign_rules.js`. Soviet commander: `tools/commander.js`.
- Battle page: `tools/build_bridge_page_*.js`, `tools/ground_moves.js`, `tools/unit_signs.js`, `tools/visual/`. Menus: `tools/menu_screens.js`, `tools/field_manual.js`, `tools/menu.css`. Lessons: `tools/lessons.js`.
- Visitor counter (GoatCounter): `tools/visit_count.py`, added to both pages by the build. Only the live address counts; `?count=off` skips a device. Dashboard: https://whiskey7.goatcounter.com, pages starting with `autumn-forge`.
- Maps: `data/maps/`, made by `tools/mapmaker/`. After any map change run `node tools/dump_terrain.cjs <map>` before balancing.
- New battle state must also be saved: `tools/save_battle.js`, then run its test.

## Test
- Balance: `node tools/sim.mjs <games> <mission or all> <easy|normal|hard> [force, e.g. M1:6,INF:3] [seed]`. About 7 s a game on mission 1, so run missions side by side.
- Campaign: `node tools/sim_campaign.mjs <games> <level> <seed> <chapter>`. The war: `node tools/sim_war.mjs <wars> <level> <seed> [quick]`. Naval: `node tools/sim_naval.mjs <games>`.
- Saving: `node tools/save_battle.test.mjs <mission or all>`. "all" takes minutes: run missions side by side. Hexes: `node tools/hex.test.mjs`.
- Computer plays on the page: `mission-bridge.html?m=1&d=normal&auto=1&speed=10&pr=0.6`. `&pr=` also turns the 30 lock off. Placement: `&place=1`.
- Pictures: `tools/visual/shot.cjs`, `tools/visual/playthrough.cjs`. Watch moving frames, not only stills, before any phone test.
- Speed on the phone: `python3 tools/make_speedtest.py <out> <version name> [cost | battles]`. The cloud browser ranks drawing costs wrongly; only trust the phone.
- Mission 29, the Salang road (mountains, Afghanistan): built on branch claude/project-thread-jhr6pk, NOT live. See docs/GAME_NOTES.md "The Salang road".
