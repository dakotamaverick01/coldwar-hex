# Neon brief 2: battle damage, the border, landmarks and the railway (Autumn Forge, Hof Gap 1985)

Written by Claude, 22 Dec 2026. Your towns are live in the game on all seven maps. This round is four independent jobs. Do them in order and push after each one. You make the shapes; Claude places them, wires them in, and does fire, smoke and ground.

## Ground rules
- Branch `neon/design` only. First bring in this brief: `git fetch origin && git checkout neon/design && git pull && git merge origin/claude/project-thread-jg7b6p` (`main` is already in it). Never push to `main`.
- Change only `neon/town.js`, `neon/border.js`, `neon/rail.js`, `neon/pieces.html`, and append to `ASSET_CREDITS.md` if you use a source. Do not touch `tools/`, `neon/town_lab.html`, or any vehicle, aircraft, soldier or tree file.
- Anonymous commits: `git -c user.name="dakotamaverick01" -c user.email="331769427+dakotamaverick01@users.noreply.github.com" commit ...`. Messages `Neon battle N: ...`.
- All code. No image files, no textures, nothing loaded from the internet at run time. Triangle limits are ceilings: the phone is at its drawing limit.
- Everything in metres, y up, ground at y = 0, walls start at y = -2 because the ground slopes. Stay inside the footprint L x B, because tanks steer around it (roof overhang 0.5 m).
- The game shows stronger colors than the test page. Keep colors muted and greyed: your tile red and slate blue both had to be toned down.
- Look up real photos first. Put `UNSURE:` in a comment where you could not confirm something for 1985.

## Job 1: Battle damage (`neon/town.js`)
```js
export function buildDamaged(K, o, level)   // drawn INSTEAD of buildShell; same K and o. level 1 = hit, 2 = burnt out
```
- Covers every kind in `KINDS`. The house must stay recognisably the same one: same size, same wall and roof colors, same `r` choices as `buildShell(K, o)`.
- Level 1: a ragged hole in the roof with bare rafters, one broken wall corner, soot above some windows, glass gone, tiles missing.
- Level 2: roof gone or fallen in, charred beams, broken wall tops at uneven heights, black window holes you can see through, rubble inside and against the walls. Walls need an inside face. The gable or chimney often stands alone. Church: tower stands, spire burnt off, nave open.
- Where it breaks depends on `r`, so ten ruins in a row look different.
- Limits: level 1 at most 160 triangles, level 2 at most 260, `church` and `townhall` 320.
- New paint goes in `PAINT` as types 32 to 39 (soot, charred wood, rubble, broken plaster over brick). Types 29, 30 and 31 are taken. No loops, at most 4 calls to `lt_noise`.
- Test: the Damage button in `neon/town_lab.html`, or `?view=row&dmg=1` and `&dmg=2`. Extras are off for damaged houses.

## Job 2: The border (`neon/border.js`, preview `neon/pieces.html`)
```js
export function buildBorderGeo(THREE, name)   // -> one BufferGeometry with position, normal, color, facing +z
```
East Germany's border works around Mödlareuth in 1985. Today they are plain white boxes. Names and ceilings:
`wall_panel` (12 m of the concrete wall, 3.3 m high, separate slabs, pipe on top, stains) 90, `wall_broken` (the same stretch run over by a tank: slabs flat or leaning, bent bars) 140, `mesh_fence` (12 m of the outer metal-mesh fence, concrete posts) 60, `signal_fence` (12 m, posts with insulators and wires) 80, `tower_round` (tall round concrete watchtower with octagonal cabin and searchlight) 420, `tower_square` (square command tower) 420, `lamp` (border lamp post) 40, `bunker` (small concrete firing post) 80, `dog_run` (12 m wire with kennel) 80, `border_post` (black, red and gold striped post) 30, `sign_west` (Western warning board, no readable text needed) 20, `vehicle_stop` (Czech hedgehog) 40, `barrier` (road barrier with counterweight) 60, `guard_hut` 90.

## Job 3: Landmarks (`neon/town.js`, new kinds, shell and extras, shown in the Row view)
- `post`: the listening tower on the Großer Kornberg, in use 1976 to 1994. Tall concrete shaft, decks, white radome, aerials. Footprint 12 x 12 m. Shell 420, extras 450.
- `airtower`: small control tower at Hof airfield, 7 x 7 m, glazed cabin, aerials, windsock on the roof. Shell 160, extras 300.
- `hangar`: from 16 x 16 m to 62 x 36 m. Curved or shallow roof, big sliding doors on +z, skylights, side offices. Shell 120, extras 300.
- `filling_station`: 1970s, canopy with two pumps and a kiosk, no brand names. 14 x 9 m. Shell 90, extras 250.
- `silo`: farm silo pair with conveyor, 9 x 6 m. Shell 110, extras 150.
Give all five to `buildDamaged` as well.

## Job 4: The railway (`neon/rail.js`, same preview page)
```js
export function buildRailGeo(THREE, name)     // same rules; track runs along x, rail top at y = 0.2, gauge 1.435 m
```
`boxcar` 160, `tank_car` 200, `open_car` 140, `flat_car` 110 (up to 40 wagons stand on one map), `shunter` (West German V 60 type diesel shunter) 600, `loco` (V 100 type diesel) 700, `signal` (semaphore main signal) 90, `signal_box` (small brick or half-timbered signal box) 180, `platform` (12 m with edge, lamp and bench) 90, `buffer_stop` 50, `crossing` (level crossing barrier with St Andrew's cross) 70, `goods_shed` 160, `water_crane` 60, `coal_stage` 100.

## Done when
`neon/pieces.html` shows every border and railway piece beside a 1.8 m figure with counts against the limits, works by touch, and has buttons Border, Railway, Close and Far. No console errors on either page. All counts are inside the limits at every size from 5 x 4 m to 60 x 22 m. Reply with one line per job. No walkthrough. Claude checks counts, facts and looks before anything goes into the game.
