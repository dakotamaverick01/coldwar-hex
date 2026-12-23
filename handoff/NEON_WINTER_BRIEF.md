# Neon brief 5: winter war (Autumn Forge, Hof Gap, January 1985)

Written by Claude, 22 Dec 2026. Do this after the field brief. The hook is real: NATO's big exercise REFORGER 85, "Central Guardian", took place in West Germany in January 1985 with snow on the ground. You build the snow paint and winter shapes. Claude puts them on every map, does falling snow, frozen ground and light, and writes the rules.

## Ground rules
- Branch `neon/design` only, on top of the brief before this one. Never push to `main`.
- Create only the new files named here, plus a line in `ASSET_CREDITS.md` if you use a source. Touch nothing in `tools/`, no existing file in `neon/`.
- Anonymous commits: `git -c user.name="dakotamaverick01" -c user.email="331769427+dakotamaverick01@users.noreply.github.com" commit ...`.
- All code: no image files, no textures, nothing loaded at run time. Triangle limits are ceilings, because the phone is at its drawing limit.
- Metres, y up, ground at y = 0, front facing +z. Geometry with `position`, `normal` and `color`, one BufferGeometry per name, no `uv`. Faces wound outward: check with a one-sided material, your last tank wagon was inside out.
- Muted, greyed colors: the game shows them stronger than the test page. No broad camouflage-like noise on walls or cloth.
- Look up real photos first. Write `UNSURE:` in a comment where a fact is not confirmed for 1985.
- Commit messages `Neon Winter N: ...`.

## Part 1: Snow paint (`neon/winter.js`, preview `neon/winter.html`)
This is the most important part. It must turn everything we already have into winter without one extra triangle.
```js
export const SNOW_GLSL = `vec3 snowCoat(vec3 c, vec3 n, vec3 wp, float amount) { ... }`;
```
- `c` is the color before light, `n` the world normal, `wp` the world position in map units (1 unit = 12.5 m), `amount` 0 to 1. Returns the snowed color.
- Snow lies on surfaces that face up, thins out on slopes above 45 degrees, leaves walls bare with a dusting on ledges, and has soft wind-blown edges. At 0.3 it is a light dusting with grass and tiles showing, at 1.0 a closed cover. Fresh snow is not pure white: about 0.80 in linear light, slightly blue in hollows.
- At most 2 calls to `lt_noise(vec2)`, which already exists in the game (copy it into your preview only). No loops, no textures, no `dFdx`. No shimmer from 800 m away.
- Preview: a slope, a gabled house (use `neon/town.js`), a sphere and a tank-sized box, with a slider for the amount.

## Part 2: Whitewash for vehicles
```js
export const WHITEWASH_GLSL = `vec3 whitewash(vec3 c, vec3 lp, vec3 n, float side, float seed) { ... }`;
```
Worn white paint brushed over the normal camouflage, `lp` in metres in the vehicle's own space. `side` 0 is American (white over part of the pattern), 1 is Soviet (broad brushed bands). Tracks, wheels and undersides stay dark, edges are rubbed through. At most 2 calls to `lt_noise`. Say with `UNSURE:` what 1985 photos do not show.

## Part 3: Winter trees
```js
export function buildWinterTreeGeo(THREE, name)
```
`spruce_snow_a`, `spruce_snow_b`, `spruce_snow_c` (snow lying in layers on the branches, dark gaps between) 420 each. `beech_bare`, `oak_bare`, `birch_bare`, `fruit_bare` (leafless, fine twigs as thin flat triangles) 380 each. For each name also `<name>_far` with at most 40. Trunk at the origin. Heights: spruce 18 to 24 m, beech and oak 16 to 20 m, birch 14 m, fruit tree 5 m. Thousands stand on a map, so the outline from far away matters most.

## Part 4: Winter pieces
```js
export const WINTER_LIMITS = {...}; export function buildWinterGeo(THREE, name)
```
`drift_long` (12 m snow drift that leans on a fence or wall) 40, `drift_corner` 40, `plough_bank` (12 m bank along a cleared road) 40, `snow_car` (parked car under snow) 160, `snow_woodpile` 90, `icicles` (3 m row for an eave) 40, `ice_edge` (12 m of broken ice along a river bank) 60, `ice_floe_a`, `ice_floe_b` 24 each, `snow_fence` (12 m slatted snow fence) 90, `snow_pole` (roadside marker) 12, `plough_truck` (orange road-service truck with snow plough) 600, `sledge` 50, `hay_rack_snow` 90, `warming_barrel` (oil drum with fire holes, no flame) 40, `snow_hide` (foxhole with a white sheet) 80.

## Part 5: Winter soldiers
Do not change the soldiers. Deliver colors and one add-on:
```js
export const WINTER_KIT = { US: {...}, SU: {...} };         // color per piece of clothing, names as in neon/infantry_hi.js
export function buildParkaGeo(THREE, side, pose)            // hooded white oversuit that fits over the body of that pose; at most 220
```
Poses as in `buildSoldierGeo` in `neon/infantry_hi.js`. It must cover the body without the uniform poking through.

## Done when
The preview shows all parts inside their limits with no console errors, and the paint runs at amounts 0, 0.3, 0.6 and 1. One line per part, no walkthrough.
