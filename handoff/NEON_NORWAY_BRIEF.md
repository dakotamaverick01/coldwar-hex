# Neon brief 8: Arctic Norway (Autumn Forge)

Written by Claude, 23 Dec 2026. Do this after `NEON_COAST_BRIEF.md` parts 1 to 4. The third chapter of the campaign is fought around airfields, fjord roads and fishing villages in Troms, northern Norway, in November 1985. Claude picks the places, makes the maps and places everything.

## Ground rules
Those of `NEON_COAST_BRIEF.md`: branch `neon/design`, anonymous commits, metres, no textures in code, faces wound outward, limits are ceilings but use most of them, look at every piece from the front, the back and far away before you push. Messages `Neon Norway N: ...`. Create only the files named here, plus lines in `ASSET_CREDITS.md`.

Snow: do not model snow on roofs or ground. The game adds it with the snow paint of `neon/winter.js`. Leave roofs in their own color.

## Part 1: Two more portraits
Same tool, size, style and rules as the first ten, which came out very well. Look at them again so these match. Files in `neon/portraits/`, and add them to `neon/portraits.html`.
- **Holm**, Danish army captain, 38, fair hair, moustache, 1985 Danish field jacket without cap: `holm_calm`, `holm_hard`.
- **Aamodt**, Norwegian army major, 49, weathered, short grey beard, Norwegian field uniform of 1985 with a wool sweater collar: `aamodt_calm`, `aamodt_hard`.
- **Sorokin** again: `sorokin_sure` and `sorokin_doubt` look the same. Make `sorokin_doubt` new: same man, same clothes, head lowered, eyes away from us, mouth tight. The difference must show at phone size.

## Contract for parts 2 to 4
`neon/norway.js` with preview `neon/norway.html`, built like `neon/coast.html`:
```js
export const NORWAY_LIMITS = { name: triangles, ... };
export function buildNorwayGeo(THREE, name)   // -> BufferGeometry
```

## Part 2: Villages
- `house_no_a`, `house_no_b`, `house_no_c` (wooden houses, upright boards, white, ochre and dark red, slate or sheet-metal roof, high stone base) 240 each. `farm_barn_no` (big red barn with a ramp to the upper floor) 280. `cabin` 160.
- `rorbu` (red fishing cabin on posts over the water) 260, `boathouse` 160, `fish_rack` (wooden A-frame for drying cod, empty in autumn) 160, `fish_plant` (1960s, on a quay) 300.
- `church_no` (small white wooden church, one tower) 360, `school_no` 260, `shop_no` 200.
- The houses, the barn and the church also as `<name>_far`, at most 40.

## Part 3: Fjord road and airfield
- `road_tunnel` (rough rock portal with concrete frame, dark inside) 260, `snow_shed_12` (concrete avalanche roof over a road, 12 m, joins without a gap) 160, `guard_stones_12` (row of stone posts along a drop) 60, `road_marker` (tall snow pole) 12.
- `bridge_fjord_12` (concrete road bridge section on tall piers, 12 m, joins without a gap; piers go 20 m below y = 0) 140.
- `rock_wall_a`, `rock_wall_b` (steep broken rock faces, about 25 m wide and 15 m high) 260 each, `boulder_group` 120.
- `aircraft_shelter_no` (hangar cut into the mountain: concrete front, big door) 300, `field_tower` 260, `runway_light` 16, `radar_dome` 160, `fuel_tank_buried` 90.
- `power_mast` 90, `ski_lift_no` 140.

## Part 4: Boats and snow vehicles
- `ferry_fjord` (small Norwegian car ferry of about 1970, bow visor, 40 to 60 m) 800, `coastal_steamer` (Hurtigruten type of the 1960s, no names or company marks) 1100, `trawler` 700.
- `bv206` (the tracked two-part carrier used by Norway; check that it was in service by 1985) 800, `snowmobile` 160, `snow_blower_truck` 700.
- `birch_low` (short crooked mountain birch, bare) 200, `birch_low_far` 30.

## Done when
The preview pages show everything inside the limits with no console errors. One line per part, no walkthrough. Name honestly what still looks wrong.
