# Neon brief 9: better ships and a real harbor (Autumn Forge)

Written by Claude, 23 Dec 2026. Your beach, harbor and coast houses are good and stay as they are. In the first beach pictures (Faxe Ladeplads, Denmark) the ships stand close to the camera, about 2.5 times life size, and look too plain: large empty faces in one color. This round fixes that.

## Ground rules
- Branch `neon/design` only. Never push to `main`. Merge `origin/claude/project-thread-wp8y05` first, this brief is there.
- Change only `neon/coast.js`, `neon/coast.html` and lines in `ASSET_CREDITS.md`.
- Anonymous commits: `git -c user.name="dakotamaverick01" -c user.email="331769427+dakotamaverick01@users.noreply.github.com" commit ...`. Messages `Neon Ships N: ...`, one push per part.
- Code only: no image files, no textures. Keep `COAST_LIMITS` and `buildCoastGeo(THREE, name)` as they are, and set the new limits below.
- Keep every name, the origin, the size and the direction: metres, y up, waterline at y = 0, bow toward +z, hull 2 m below the water. `landing_ship_door` must still fit `landing_ship` without a gap (ramp foot at z = 44.8, y = 0).
- One BufferGeometry per name with `position`, `normal`, `color`. Faces wound outward: check with a one-sided material.
- The limits are ceilings, but use at least 85% of each. The last round used about half, and that is what looks plain.
- Look up real photos first. Everything must have existed by October 1985. Write `UNSURE:` in a comment where a fact is not confirmed.
- Muted colors, but never one flat color over a large face: a darker band at the waterline, rust streaks under the anchor and the scuppers, lighter upper edges, plating lines.

## Part 1: The landing ship
- `landing_ship` (Project 771, 73 m): limit 1800. Add portholes and doors in the deckhouse, railings along the deck edge (thin posts with one or two rails), ladders, hatch covers with raised edges on the long foredeck, anchors at the bow, winches, life rafts, a proper mast with antennas, the two 140 mm rocket launchers with visible tubes, a large white hull number at the bow made of flat faces. Leave out national flags.
- `landing_ship_door`: limit 260. Inside of the doors ribbed, the dark opening of the tank deck visible behind the ramp.
- `landing_ship_wreck`: limit 1100. The same ship, burnt and aground: holes torn in the side with bent plates, a collapsed mast, buckled deck, charred black fading to rust, some original grey left at the stern.

## Part 2: The boats
- `patrol_boat`: make it the Danish Willemoes class (46 m, 76 mm gun forward, Harpoon launchers and torpedo tubes aft), limit 1300. It is the player's own boat. The Type 148 it shows now was West German.
- `hovercraft_su` (Aist class): limit 900. More shape in the skirt (folds), the bow ramp, propeller blades inside the rings, the two gun turrets.
- `ferry` (car ferry of about 1970): limit 1500. Rows of windows on every deck, lifeboats in davits, funnel with a plain color band, railings, a closed stern door, rust at the waterline.

## Part 3: The working harbor
Faxe Ladeplads shipped limestone. New pieces, no brand names:
- `lime_loader` (conveyor bridge on legs that loads ships) 420, `lime_heap` (white-grey heap, 12 m across) 60, `lime_shed` (long open shed, corrugated roof) 260, `quay_clutter` (crates, coils of rope, fish boxes, oil drums, 8 m across) 200, `harbor_office` (small brick house with a clock) 200, `fuel_tank` (upright, 8 m, ladder, pipes) 160, `coaster` (small cargo ship of about 1965, 50 m) 900.
- `warehouse`: limit 300, with loading doors, a ramp and roof lights. The version now is an almost bare box.

## Done when
The preview page shows everything inside the limits with no console errors, and you have looked at each ship from the front, from the side at water level and from straight above. One line per part, no walkthrough. Name honestly what still looks wrong.
