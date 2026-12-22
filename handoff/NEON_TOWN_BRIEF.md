# Neon brief: towns that look like towns (Autumn Forge, Hof Gap 1985)

Written by Claude, 22 Dec 2026. The owner says the towns need help. Today one house shape (white box, steep red roof, rows of the same small window) is repeated up to 1,900 times per map and stretched to fit every footprint, from a shed to a 60 m hall. You design the buildings and street furniture. Claude does the ground, gardens, streets, placement, overlapping houses and wiring in. Do the jobs in order and push after each one.

## Ground rules
- Branch `neon/design` only. First bring in this brief: `git fetch origin && git checkout neon/design && git pull && git merge origin/claude/project-thread-jg7b6p` (`main` is already in it). Never push to `main`. Change only `neon/town.js`, `neon/town_props.js`, `neon/town_props.html`, and append to `ASSET_CREDITS.md` if you use a source. Do not change `neon/town_lab.html`, `tools/` or any vehicle, aircraft, soldier or tree file: other work is going on there.
- Anonymous commits: `git -c user.name="dakotamaverick01" -c user.email="331769427+dakotamaverick01@users.noreply.github.com" commit ...`. Messages `Neon town N: ...`.
- All code. No image files, no textures, nothing loaded from the internet at run time.
- The phone is at its drawing limit. Triangle limits are ceilings.
- Look up real photos of Hof, Münchberg, Oberkotzau, Mödlareuth and the Vogtland before you draw. Put `UNSURE:` in a comment where you could not confirm something for 1985. No solar panels, satellite dishes, plastic roller doors or modern cars.

## How it works
`neon/town.js` already runs, with one worked example. Open `neon/town_lab.html` from `python3 -m http.server` at the repo root. It draws your file with the game's own building kit. Buttons: Row (every kind side by side), Town (Oberkotzau's real 776 footprints), Today (the old houses, to compare), East, Extras, Seed, and three camera distances. It prints your triangle counts against the limits.

```js
export const KINDS                 // names of every kind you built
export const SIZES                 // { kind: [L, B] } typical metres, used by the Row view
export function buildShell(K, o)   // walls, roof, chimney: always drawn, all 2,000 of them
export function buildExtras(K, o)  // added on top for the 12 houses nearest the camera
export const PAINT                 // GLSL for material types 20 to 39: windows, doors, plaster, slate, painted per pixel
```
- `o = { kind, L, B, r, east }`: footprint in metres, `r(n)` = fixed random number 0 to 1 for this house, `east` = East German side. Every kind must look right at any footprint it is given: 5 x 4 m up to 60 x 22 m. A longer building gets more windows, more doors, a second stair or a cross gable. Never stretch a window or a roof tile.
- Stay inside the footprint L x B: tanks steer around that rectangle. Only roof overhang (0.5 m) and extras such as steps, balconies and signs (1.2 m) may stick out. Porches, bays, towers and mill chimneys go inside it.
- `K` has `tri`, `quad`, `walls`, `box`, `BT`, `BF`, `lin`, `THREE`. Metres, y up, +z is the street. Walls start at y = -2 because the ground slopes. Use only `K` to make faces, and only `r` for chance.
- Limits: shells 45 triangles on average in the Town view, 110 for any one; extras 450 for any one building. So the shell gives the outline, PAINT gives the windows, and extras give the depth you see up close. The outline must not change when extras appear.
- PAINT runs for every pixel of every wall: no loops, at most 4 calls to `lt_noise`. Fade fine lines with `det` and windows with `det2`, or they shimmer when the camera moves.

## Job 1: Houses (`neon/town.js`)
Replace the example `house` with these kinds:
- `townhouse`: two or three storeys, eaves to the street, shop front or gateway at street level on some, dormers.
- `farmhouse`: long house with living part and stable under one roof.
- `settler`: small postwar house, one storey and a steep roof, porch, 1930s to 1950s.
- `villa`: around 1900, hipped or half-hipped roof, bay or corner gable.
- `block`: flats, three or four storeys, shallow roof, stairwell windows, balconies. For big footprints.
- `inn`: village inn with a hanging sign (no readable brand names).
- `barn`, `shed`.

What must change against today:
- Roof shapes differ: gable, half-hipped, hipped, a few mansard. Roof and wall colors differ, and are muted: weathered red-brown tile and dark slate. We believe slate roofs and slate-hung gables are common around Hof and Münchberg, and half-timber is rare there. Confirm it and follow what you find.
- Windows have frames, sills and a surround, sit at believable heights, and are not all the same. Some are lit or curtained, a few shutters are closed.
- Walls: grey and ochre roughcast, stone plinth, rain streaks, patched plaster. Not clean white.
- `east: true` = visibly poorer: grey-brown roughcast, bare patches, old window frames, fewer colors.
- Extras: gutters and downpipes, window sills, door steps and canopies, dormer cheeks, chimney caps, TV aerials, balcony rails.

## Job 2: Landmarks and work buildings (`neon/town.js`)
- `church`: tower and nave. The tower top depends on `r`: pointed spire, or a curved cap of the kind found in the area. 20 x 10 m up to 41 x 22 m. Today it is one white tower with one black pyramid, repeated.
- `station`: small brick or plaster railway station. `works`: textile mill or workshop, brick, big windows, saw-tooth or shallow roof, sometimes a tall chimney. `townhall`: gable to the square, clock. `school`: long, tall windows. `fire`: small fire station with hose tower. `lpg`: long low East German farm collective barn.
- Same limits, except shells of `church` and `townhall`: 220.

## Job 3: Street and garden pieces (`neon/town_props.js`, preview `neon/town_props.html`)
```js
export function buildTownPropGeo(THREE, name)   // -> one BufferGeometry with position, normal, color; metres, ground at y = 0, facing +z
```
Names and triangle ceilings, drawn many times each: `picket_fence` (4 m) 40, `mesh_fence` (4 m, concrete posts) 24, `garden_wall` (4 m) 20, `hedge` (4 m) 40, `gate` 40, `veg_bed` (4 x 1.2 m) 40, `bean_poles` 60, `greenhouse` 80, `laundry` 60, `street_lamp` 50, `bus_stop` 80, `phone_box` (yellow, West) 50, `ad_column` 60, `well` 100, `war_memorial` 100, `bench` 30, `coal_heap` 40, `woodpile` 60, `car_west` 220, `car_east` 220, `tractor` 260.
The preview shows them all beside a 1.8 m figure and prints the counts.

## Done when
Both pages open with no console errors and work by touch, all counts are inside the limits, and the Town view reads as a real town at all three distances: you can tell a shop street from farms and from flats. Compare with the Today button before each push. Reply with one line per job. No walkthrough. Claude checks counts, facts and looks, and sends the owner stills before anything goes into the game.
