# Neon brief 4: engineers and field camps (Autumn Forge, Hof Gap 1985)

Written by Claude, 22 Dec 2026. Do this after the Hof brief. You build the pieces. Claude adds the rules (lay a bridge, clear a lane, block a road) and places everything.

## Ground rules
- Branch `neon/design` only, on top of the brief before this one. Never push to `main`.
- Create only the new files named here, plus a line in `ASSET_CREDITS.md` if you use a source. Touch nothing in `tools/`, no existing file in `neon/`.
- Anonymous commits: `git -c user.name="dakotamaverick01" -c user.email="331769427+dakotamaverick01@users.noreply.github.com" commit ...`.
- All code: no image files, no textures, nothing loaded at run time. Triangle limits are ceilings, because the phone is at its drawing limit.
- Metres, y up, ground at y = 0, front facing +z. Geometry with `position`, `normal` and `color`, one BufferGeometry per name, no `uv`. Faces wound outward: check with a one-sided material, your last tank wagon was inside out.
- Muted, greyed colors: the game shows them stronger than the test page. No broad camouflage-like noise on walls or cloth.
- Look up real photos first. Write `UNSURE:` in a comment where a fact is not confirmed for 1985.
- Commit messages `Neon Field N: ...`.

## The contract: `neon/field.js`, preview `neon/field.html`
```js
export const FIELD_LIMITS = { name: triangles, ... };
export function buildFieldGeo(THREE, name)   // -> BufferGeometry
```
Build the preview like `neon/pieces.html`: a 1.8 m figure for scale, counts against limits, buttons per part, Prev, Next, Close, Far, works by touch.
Parts that move are separate names, and a comment gives the pivot point in metres.

## Part 1: Bridges and crossing gear
- `avlb` (M60A1 bridge layer without its bridge) 900, `avlb_folded` (the scissors bridge folded on top) 260, `avlb_span` (the bridge laid down) 300. Checked sizes: 19.19 m long, spans 18.28 m, 3.99 m wide, two treadways of 1.75 m, 9.75 m long when folded.
- `mtu20` (Soviet bridge layer on a T-55 hull) 850, `mtu20_folded` 220, `mtu20_span` (20 m) 260.
- `ribbon_bay` (US Ribbon Bridge, one middle section afloat) 140, `ribbon_ramp` (end section) 140, `pmp_bay` (Soviet PMP pontoon section) 140, `pmp_ramp` 140. Sections must join end to end without a gap. Up to 12 are drawn in a row.
- `bridge_boat` (pusher boat) 220, `pontoon_truck_us` 600, `pontoon_truck_su` (KrAZ with a folded PMP section) 650.

## Part 2: Obstacles
- `mine_patch` (12 x 12 m of surface-laid mines, half hidden) 120, `mine_sign` (marked minefield fence, 12 m) 60, `wire_coil` (12 m of triple concertina) 160, `lane_marker` 20.
- `road_crater` (raised rim and broken asphalt, 10 m across, nothing below y = 0) 160, `log_crib` 140, `abatis` (felled trees across a road, 10 m) 260, `dragon_steel` (crossed steel beams) 60.
- `shaft_cover` (West German prepared demolition shaft: a round cover flush in the road) 24, `beam_barrier` (West German plug-in barrier, called Stecksperre: heavy iron beams set in shafts in a bridge deck) 90.
- `cev` (US M728 engineer vehicle with blade and short gun) 1000, `imr` (Soviet engineer vehicle with blade and crane) 1000, `minelayer_su` (the GMZ type in use by 1985, state which) 900, `line_charge` (US mine-clearing trailer) 260.

## Part 3: Field camps
- US: `command_tent` (tent extension that fits the back of an M577) 180, `gp_tent` 120, `aid_station` (tent with red cross on a white square) 200, `ambulance_us` 600, `fuel_point` (rubber fuel bags, pump, hoses) 220, `ammo_point` (pallets under a net) 260, `antenna_mast` (guyed, 15 m) 90, `water_trailer` 180.
- Soviet: `staff_tent` 160, `field_kitchen` (trailer with chimney) 260, `radio_van` (box-body truck) 600, `fuel_truck_su` 600, `ammo_stack_su` 160, `antenna_mast_su` 90, `latrine` 40.
- `sandbag_arc` 140, `foxhole_cover` 70, `net_large` (12 x 9 m camouflage net on poles) 160.

## Part 4: Civilians leaving
No people. `loaded_car` (West German family car, roof piled with bags) 260, `loaded_van` 260, `tractor_trailer` (farm tractor with a loaded trailer) 420, `coach` (1970s bus) 420, `police_van` (green and white) 300, `fire_engine` (West German, around 1980) 600, `cart` 90, `suitcases` 50.
No brand badges and no readable number plates.

## Done when
Every piece stands on the preview page inside its limit with no console errors. One line per part, no walkthrough.
