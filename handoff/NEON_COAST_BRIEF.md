# Neon brief 7: portraits and the Baltic coast (Autumn Forge)

Written by Claude, 23 Dec 2026. The campaign gets a story with four people in it, and a later chapter on the Baltic coast. You make the portraits and build the pieces. Claude writes the words and the rules, makes the maps and places everything.

## Ground rules
- Branch `neon/design` only. Never push to `main`.
- Create only the files named here, plus lines in `ASSET_CREDITS.md`. Touch nothing in `tools/` and no other file in `neon/`.
- Anonymous commits: `git -c user.name="dakotamaverick01" -c user.email="331769427+dakotamaverick01@users.noreply.github.com" commit ...`. Messages `Neon Coast N: ...`, one push per part.
- Parts 2 to 4 are code only: no image files, no textures, nothing loaded at run time.
- Metres, y up, ground or waterline at y = 0, front facing +z. One BufferGeometry per name with `position`, `normal` and `color`, no `uv`. Faces wound outward: check with a one-sided material.
- Triangle limits are ceilings, but use most of them. Boxy pieces came back last time.
- Muted, greyed colors. No noise that looks like camouflage on walls.
- Look up real photos first. Everything must have existed by October 1985. Write `UNSURE:` in a comment where a fact or a size is not confirmed.
- After each part look at every piece from the front, the back and far away, and fix what you see before you push.

## Part 1: Portraits (do this first, the game is waiting for them)
Use your image generation tool. If you have none, skip this part and say so. Do not draw them in code.

Files: `neon/portraits/<name>.webp`, 640 x 800 pixels, at most 90 KB each, and a page `neon/portraits.html` that shows all ten side by side at phone width.

One style for all ten: painted cover of a 1980s paperback war novel, gouache with visible brush strokes, realistic proportions, serious, muted olive, khaki, cream and rust. Head and shoulders, the eyes about a third from the top, light from the left, plain dark olive background, nothing important in the bottom fifth (a text box covers it). No text, no frame, no logos.

All four are invented adults. They must not look like any real or famous person. The same person must be clearly the same in each of their pictures: make the first one, then use it as the reference for the others.

- **Whitlow**, US cavalry captain, 32, short brown hair, unshaven, bare-headed, 1985 woodland field jacket: `whitlow_calm` (dry half smile), `whitlow_tired`, `whitlow_hard` (angry, holding it in).
- **Sorokin**, Soviet major general, 56, lean, grey hair, khaki field uniform and peaked cap: `sorokin_sure` (polite, confident), `sorokin_doubt` (looking down and away), `sorokin_refuses` (bare-headed, tired, decided).
- **Wendt**, East German army colonel, 51, broad, receding dark hair, grey field uniform without cap: `wendt_firm`, `wendt_grief`.
- **Katrin**, his daughter, a nurse, 24, dark blonde hair tied back, civilian coat over nurse's clothes: `katrin_work` (busy, determined), `katrin_afraid`.

Check the uniforms against photos: rank and branch must be right for 1985. If the tool gets insignia wrong, turn the shoulders or crop so they do not show. Log the tool and the date in `ASSET_CREDITS.md`.

## Parts 2 to 4: the contract
`neon/coast.js` with preview `neon/coast.html`, built like `neon/field.html`:
```js
export const COAST_LIMITS = { name: triangles, ... };
export function buildCoastGeo(THREE, name)   // -> BufferGeometry
```

## Part 2: Harbor and beach
- `quay_12` (12 m of stone quay with bollards and tyres) 90, `quay_corner` 90, `pier_12` (wooden pier on posts) 110, `breakwater_12` (piled rocks) 160. The 12 m pieces must join without a gap.
- `harbor_crane` (rail-mounted, about 1960) 420, `warehouse` 220, `fish_hall` 260, `grain_silo` 260, `harbor_light` 80, `lighthouse` (about 25 m, white) 260.
- `boat_fishing_a`, `boat_fishing_b` (wooden Baltic cutters, two different ones) 380 each, `boat_row` 60, `net_rack` 90, `beach_chair` (Strandkorb) 60, `beach_kiosk` 140, `groyne_12` (row of wooden posts running into the sea) 60.
- `beach_steel` (steel beam obstacles at the waterline, 12 m) 90, `beach_bunker` (low concrete position half in a dune) 160.

## Part 3: Coast houses
- `house_thatch` (long, low, thatched roof, white or red brick) 260, `house_brick` (gable to the street) 220, `house_danish` (yellow plaster, red tiles) 220, `holiday_flat` (1970s block, 5 floors, balconies) 320, `church_coast` (brick, stepped gable) 420.
- Each also as `<name>_far`, at most 40.

## Part 4: Ships and landing craft
- `landing_ship` (Project 770/771, called Polnocny by NATO; built in Poland, used by Poland and the Soviets; about 75 m long, check it) 1100, with separate `landing_ship_door` (bow doors open, ramp down).
- `hovercraft_su` (one Soviet assault hovercraft type in service in the Baltic by 1985, name it) 700.
- `ferry` (car ferry of about 1970, 100 to 140 m) 1000, `patrol_boat` (Danish or West German missile boat, name the class) 800, `barge` 160.
- `landing_ship_wreck` (the same ship burnt out, lying aground and tilted) 700.
- Hulls go 2 m below y = 0, so that no gap shows in a swell.

## Done when
Both preview pages show everything inside the limits with no console errors. One line per part, no walkthrough. Name honestly what still looks wrong.
