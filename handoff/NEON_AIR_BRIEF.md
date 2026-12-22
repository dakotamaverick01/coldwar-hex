# Neon brief: air power, soldiers and the last close-up vehicles, four jobs (Autumn Forge, Hof Gap 1985)

Written by Claude on 21 Dec 2026. Each unit in the game is becoming a platoon (2 to 4 vehicles in one hex). After that come attack helicopters, air defence and air strikes. You build the models for that. Claude is changing the rules, the battle camera and the sound at the same time, so leave those alone.

## Ground rules
- Branch `neon/design` only (run `git pull` first; today's `main` is already merged in). Never push to `main`.
- Touch only the **new files named below** under `neon/`, plus `ASSET_CREDITS.md` (append only). Do not edit `vehicles.js`, `nato.js`, `infantry.js` or `fx.js`: Claude is changing how they are used right now.
- Anonymous commits: `git -c user.name="dakotamaverick01" -c user.email="331769427+dakotamaverick01@users.noreply.github.com" commit ...`. No personal names anywhere.
- Everything is made by code. No image files, nothing loaded from the internet at run time.
- The game must hold 30 fps on a warm iPhone. Every budget is a ceiling, for the finished model with all its parts.
- Mark uncertain history with `// UNSURE:`.
- Text on a model (numbers, stars, "U.S. ARMY") must read correctly from **both** sides, not mirrored. Check both sides before you push.
- Preview pages run from `python3 -m http.server` at the repo root, work by touch, and print each triangle count.
- Do the jobs in order. Commit and push after each (`Neon air N: ...`) and reply with one line. No walkthrough.

## Job 1: Helicopters, jets and air defence (new files `neon/air.js`, `neon/air.html`)
```js
export function buildAirGeo(THREE, Kit, type, side, PAL)
// -> { hull, turret|null, tX, tY, rotor|null, rX, rY, tail|null, lX, lY, lZ }   each part one BufferGeometry: position, normal, color
```
+x is forward and y is up, in the same scale as `vehicles.js` (an M1 is about 3.2 units long). `rotor` spins about its own y axis at (rX, rY, 0). `tail` spins about its own z axis at (lX, lY, lZ). `turret` turns about its own y axis at (tX, tY).
- Aircraft: the belly or skids sit at y = 0 (the game lifts them into the air). Real proportions, but drawn at 70% of vehicle scale so they fit over a hex.
  - `ah1`: AH-1S Cobra (modernised, flat-plate canopy), narrow fuselage, two-blade rotor, nose 20 mm gun as the `turret`, stub wings with two 4-round TOW racks and two rocket pods, skids, dark olive.
  - `mi24`: Mi-24V Hind-E, double-bubble canopy, five-blade rotor, drooped wings with rocket pods and Shturm tubes, nose gun as the `turret`, wheels up, two-tone green and brown with pale blue-grey belly.
  - `a10`: A-10A, straight wing, twin tail, two high engines, 30 mm gun in the nose, Mavericks under the wings, dark green and grey "European One" paint. `rotor` and `tail` are null.
  - `su25`: Su-25, shoulder wing with wingtip pods, wing pylons with bombs and rocket pods, green and brown with a pale blue belly.
- Vehicles (wheels or tracks at y = 0, full vehicle scale):
  - `m163`: M163 VADS, an M113 hull with the six-barrel 20 mm Vulcan turret and its small radar dish.
  - `zsu23`: ZSU-23-4 Shilka, a wide flat turret, four 23 mm barrels, the round radar dish raised at the back.
- Rotor blades: the slow version is real blades. Also export `buildRotorDisc(THREE, radius)`, a faint see-through blur disc for when it spins fast.
- Budget: 3,000 triangles each. The preview shows all six, rotors turning, with a "fly over" button.

## Job 2: Soldiers that hold up close (new files `neon/infantry_hi.js`, `neon/infantry_hi.html`)
The battle camera sits 11 to 24 units away, and today's figures look like blocks.
```js
export function buildSoldierGeo(THREE, side, role, pose, seed)   // -> one BufferGeometry, feet at y = 0, facing +x
// role: 'rifle' | 'mg' | 'at' | 'leader'      pose: 'stand' | 'kneel' | 'prone' | 'run'
```
- Same height as the figures in `neon/infantry.js`. Rounded limbs that bend at knees and elbows, a real helmet shape (US: steel M1 or the new PASGT, `// UNSURE:` which one this unit had in 1985; Soviet: SSh-68), webbing, pack, boots, hands on the weapon, a face under the helmet.
- Weapons that read by outline: M16A1, M60, M47 Dragon; AK-74, RPK-74 or PKM, RPG-7.
- US woodland camouflage and Soviet khaki by vertex colour. `seed` varies the pose a little.
- Budget: 450 triangles per soldier. The preview shows a US and a Soviet group of 8 next to an M113 and a BMP.

## Job 3: Close-up versions of the other vehicles (new files `neon/vehicles_hi2.js`, `neon/vehicles_hi2.html`)
You already made M1, M60A3, Bradley, T-72 and BMP-1, and they look good. Same function signature and rules (`buildModelGeoHi2`), same outer size and turret position as `vehicles.js`, for: `t64`, `itv`, `m113`, `m106`, `m577`, `brdm`, `brdmat`, `gun` (2S1), `m35`, `ural`.
- Budget is lower this time, because 2 to 4 of each now stand together: at most **5,000 triangles** each.

## Job 4: Map symbols for the new units (new file `neon/nato_air.js`)
Export `airIcon(type) -> SVG fragment` for the inside of the frame, in the same drawing coordinates and line weights as the icons in `nato.js`: attack helicopter (`AH1`, `MI24`: the bow-tie rotor symbol), air defence (`M163`, `ZSU`: the dome with the tracked oval), fixed-wing strike (`A10`, `SU25`). They must read at 34 x 26 px.

## Done when
All preview pages open with no console errors and show the counts. Claude checks every number and sends stills for approval before anything goes into the game.
