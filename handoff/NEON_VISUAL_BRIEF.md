# Neon brief: visual quality, three jobs (Autumn Forge, Hof Gap 1985)

Written by Claude on 21 Dec 2026. The owner's verdict after his phone test: "the game play is pretty close to what we want, visual quality is key now."
The game is seen on an iPhone from 25-150 m up, mostly in daylight, with a close "battle cam" (about 24 m from the shooter) during every shot. Your three jobs are the things that camera shows most: the shots and hits, the vehicles, and the infantry.

## Ground rules (same as last time)
- Branch `neon/design` only (first run `git pull origin main` into it so you have today's game). Never push to `main`.
- Touch only files under `neon/` and append to `ASSET_CREDITS.md`. Do NOT edit `tools/`, `mission-bridge.html`, `look-test.html` or `index.html`.
- Anonymous commits: `git -c user.name="dakotamaverick01" -c user.email="331769427+dakotamaverick01@users.noreply.github.com" commit ...`. No personal names anywhere.
- Assets made by code, or CC0 / CC-BY with a credit line. Canvas textures at most 256 px. Nothing loaded from the internet at run time.
- Preview pages load three.js like the game: `<script type="importmap">{"imports":{"three":"../vendor/three.module.js"}}</script>`, run from `python3 -m http.server` at the repo root, and must work on an iPhone (touch to orbit, no hover).
- **Performance is a hard limit: the game must hold 30 fps on a warm iPhone.** Every budget below is a ceiling, not a target. Show the triangle count / draw calls on each preview page.
- If a historical detail is uncertain, write `// UNSURE:` rather than guessing silently.
- Do the jobs in order. Commit and push after each, message `Neon visual N: ...`. **When a job is done, reply with one line** (what you made, which file). No walkthrough.

## Job 1: Battle effects (`neon/fx.js` + `neon/fx.html`)
Today's effects are soft grey sprites (see `puff`, `glow`, `shot`, `blast`, `dust`, `makeWreck` in `tools/build_bridge_page_units.js`, around lines 262-330). Replace them with a drop-in module:
```js
export function createFx({ THREE, scene, camera, height })   // height(x,z) = ground height
// returns:
{ muzzle(pos, dir, kind),     // kind: 'tank' | 'autocannon' | 'missile' | 'mortar' | 'howitzer'
  tracer(from, to, kind, side, seconds) -> Promise,   // resolves when the round lands; 'missile' flies a slightly wobbly ATGM with a smoke trail; 'shell' drops from high
  impact(pos, result),        // result: 'miss' (dirt spray) | 'hit' (sparks + dark smoke) | 'kill' (fireball, debris, rising black column)
  burn(pos) -> { stop() },    // long-lived wreck fire + smoke column that leans with the wind, lasts until stop()
  dust(pos, dir),             // dust trail behind a moving vehicle (light on fields, almost none on roads)
  smokeScreen(pos, radius),   // white-grey mortar smoke screen that billows and holds about 20 s, then thins
  update(dt) }                // call every frame
```
- Look references: 1980s tank gunnery footage. A tank round is a sharp yellow-white flash, a ring of dust kicked up around the firing tank, and a fast red-orange tracer. TOW / Konkurs missiles launch with a puff and fly slowly with a thin trail. A kill is a short orange fireball, then thick black smoke that keeps rising.
- Budget: at most **4 draw calls for all effects together** (use pooled instanced quads or `THREE.Points` with one procedural atlas of at most 256 px). At most 600 live particles. No real-time lights; fake glow with additive quads.
- Preview `neon/fx.html`: a small hilly ground, two box "tanks" 120 units apart, and big buttons: Tank shot hit, Tank shot miss, Missile kill, Mortar, Howitzer, Smoke screen, Burning wreck, Drive (dust). Show the fps and the live particle count.

## Job 2: Vehicle detail pass (`neon/vehicles.js` v2 + `neon/vehicles.html`)
Upgrade your own vehicles in place. Same export and contract as before (`buildModelGeo(THREE, Kit, type, side, PAL)` -> `{ hull, turret, tX, tY }`, +x forward, M1 about 3.2 long). The models are now seen close up in the battle cam, so:
- **Camouflage through vertex colours** (no textures):
  - US: in 1985 USAREUR vehicles were going from MERDC four-colour "Winter Verdant" to the NATO three-colour CARC scheme (green / brown / black). Pick one per vehicle; `// UNSURE:` is fine.
  - Soviet: plain olive (4BO), white three-digit tactical numbers on the turret sides, and a white air-recognition band or cross on some.
- Make the running gear read: road wheels with a darker rim, a sag between wheels on top of the track, sprockets, and track guards.
- Add stowage: bedrolls, track blocks, jerry cans, an unditching log on the T-72/T-64, and the M1/M60 bustle racks with a camo net.
- Add a **commander's head and shoulders** in the open hatch of every tank, Bradley and BMP (the US CVC helmet is tan/olive; the Soviet padded tanker's helmet is black). Keep this part of the turret geometry so it turns with it.
- Shading: bake a simple ambient-occlusion darkening into the vertex colours (darker under overhangs and low on the hull) so the models don't look flat in the sun.
- Budget: at most **2,500 triangles** per vehicle (hull + turret), one vertex-coloured material, at most 2 meshes. Silhouettes still come first.
- Preview: same page as before, plus a "battle cam" button that puts the camera 24 units behind and above one vehicle looking at another.

## Job 3: Infantry figures (`neon/infantry.js` + `neon/infantry.html`)
Two units are infantry: US `INF` (rifle squad + M113) and Soviet `BMP` (motor-rifle squad + BMP-1). Today only the carrier is drawn. Add the soldiers:
```js
export function buildSquadGeo(THREE, side, pose)   // -> BufferGeometry, ground at y = 0, facing +x
// pose: 'dug' (prone or in foxholes in a loose line, 6 m in front of the carrier) | 'move' (crouched, walking in a file) | 'fire' (kneeling, rifles up)
```
- 6 figures for the US (M1 steel helmet, woodland BDU / olive drab, M16A1, one M60 machine gun, one carrying a Dragon), 7 for the Soviets (SSh-68 helmet, khaki-olive, AKM/AK-74, one RPK, one RPG-7).
- Figures are simple and chunky: they're about 1.8 m tall next to the M1 (3.2 units = 9.8 m long, so one unit ~ 3 m; a man is about 0.6 units). Readable posture beats detail.
- Budget: at most **1,200 triangles for a whole squad**, vertex colours, one mesh.
- Preview `neon/infantry.html`: both squads in all three poses next to a stand-in carrier box, with the fps and triangle counts.

## Done when
All three preview pages run on an iPhone at 30 fps or better, every budget number is shown on the page, and each job is pushed to `neon/design` with one line back. Claude then reviews, sends the owner stills, and wires in what he approves.
