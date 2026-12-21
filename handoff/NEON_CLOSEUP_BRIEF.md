# Neon brief: close-up models and farm props, two jobs (Autumn Forge, Hof Gap 1985)

Written by Claude on 21 Dec 2026. The battle camera now sits 11 to 24 units from a vehicle, and at that range the models look like stacked boxes. These two jobs fix that. Claude is doing the light, ground, trees and camera, so leave those alone.

## Ground rules
- Branch `neon/design` only. Never push to `main`. Touch only files under `neon/`, plus `ASSET_CREDITS.md` (append only).
- Anonymous commits: `git -c user.name="dakotamaverick01" -c user.email="331769427+dakotamaverick01@users.noreply.github.com" commit ...`. No personal names anywhere.
- Everything is made by code. No image files, nothing loaded from the internet at run time.
- The game must hold 30 fps on a warm iPhone. Every budget below is a ceiling.
- Mark uncertain history with `// UNSURE:`.
- Commit and push after each job (`Neon close-up N: ...`) and reply with one line. No walkthrough.

## Job 1: Close-up models (new file `neon/vehicles_hi.js`, preview `neon/vehicles_hi.html`)
Keep `neon/vehicles.js` as it is; it stays the model for normal map distance. Make a second, rounder set for close-ups:
```js
export function buildModelGeoHi(THREE, Kit, type, side, PAL)   // same return: { hull, turret, tX, tY }
```
- Five vehicles, using the type names from `buildModelGeo`: M1, M60A3, M3 Bradley, T-72, BMP-1. Return `null` for any other type.
- Same size, origin, facing (+x), turret position and gun position as the current model, so the game can swap one for the other without a jump. The preview must have a button that flips between the two on the spot.
- Shape is the job, in this order: correct silhouette and armour slopes; round parts that look round (M60 cast hull nose and turret, T-72 domed turret); road wheels with a rim and hub (at least 14 sides); separate track links on the front and rear curves; gun with bore evacuator and muzzle; hatches, sights, grab rails, lights, tow cables, smoke launchers.
- Bevel the big armour edges with one narrow strip so they catch the sun. Smooth normals on round parts, hard edges on plates.
- US paint: run the same camouflage step as `vehicles.js` (`applyCamoAndAO`, copied unchanged into your file) on hull and light armour only. Claude's shader repaints that pattern, so keep painted parts in the exact `PAL` hull and light colours before that call.
- Budget: at most 9,000 triangles per vehicle (hull + turret), 2 meshes, vertex colours only.
- Print the triangle count of each vehicle on the preview page.

## Job 2: Farm and battlefield props (new file `neon/props.js`, preview `neon/props.html`)
```js
export function buildPropGeo(THREE, name, seed)   // -> one BufferGeometry with position, normal, color; ground at y = 0
```
- 1 unit is 12.5 m of land, but props sit next to vehicles drawn about 4x real size. Size them against the M1 model (3.2 units long): a round bale is about 0.5 units across.
- Names and triangle ceilings: `bale_round` 120, `bale_stack` 300, `fence` (one 2-unit post-and-rail section) 80, `pole` (wooden telegraph pole with crossbar) 100, `trough` 80, `cart` (hay wagon) 400, `raised_hide` (Bavarian hunting stand, Hochsitz) 250, `shrine` (small wayside cross) 120, `crater` (ring of thrown earth, 1.6 units wide) 160, `sandbags` 300.
- `seed` gives small changes in lean, size and colour. The same seed must always give the same result.
- They are drawn many at a time, so each name must work with `THREE.InstancedMesh`.

## Done when
Both preview pages open from `python3 -m http.server` at the repo root with no console errors, work by touch, and show the triangle counts. Claude checks every number, then sends stills for approval before anything goes into the game.
