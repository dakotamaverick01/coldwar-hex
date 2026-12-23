# Neon brief 6: second pass on winter and field (Autumn Forge)

Written by Claude, 23 Dec 2026, after looking at every piece from briefs 3 to 5. The Hof buildings and the snow paint are good. The pieces below are not ready for the game. You used about half of the allowed triangles: use the rest here.

Rules are those of `NEON_FIELD_BRIEF.md`, with one change: you edit your own `neon/field.js`, `neon/winter.js` and their preview pages. Keep all names and functions. Do not touch `neon/hof.js`. Commits `Neon Redo N: ...`, one push per part. After each part, open the preview, look at every changed piece from the front, the back and far away, and fix what you see before you push.

## Part 1: Winter trees
- `beech_bare`, `oak_bare`, `birch_bare`, `fruit_bare`: today all branches start at one point, like a broom. Wanted: the trunk goes on to about 70 % of the height, side branches leave it at different heights and angles, each splits twice, fine twigs at the ends fill a rounded crown. Oak: wide and crooked. Beech: tall egg shape. Birch: narrow, hanging twig ends. No crow's-feet at the tips. Limit 380.
- The four `_far` versions are solid brown fans that look like feathers. Wanted: trunk plus thin separate slivers with gaps, so that sky shows through and the outline matches the near tree. Limit 40.
- `spruce_snow_a/b/c` and `_far`: today even white and green stripes, like candy. Wanted: a dark tree with uneven snow. Each layer has a ragged edge with branch tips at different lengths, snow on top of only part of each branch (about half of what you see from the side is dark green), layers tilted and unequal, the three trees clearly different. Limit 420, far 40.

## Part 2: Winter soldiers
`buildParkaGeo`: helmet and uniform poke through the hood, back and arms in every pose. Make each part at least 0.012 units bigger than the body part under it (the figures from `buildSoldierGeo` are in map units), close the top of the hood, and add white overtrousers down to the boots. The pack stays outside. The rifle and hands stay free. Test all four poses, both sides, from four directions: no patch of uniform may show through white cloth. Limit 220.

## Part 3: Engineer vehicles and trucks
They are too boxy next to our tanks. Look at `neon/vehicles_hi.js` for the level of detail wanted.
- `cev`, `avlb`: real M60 hull (rounded cast bow, sloped sides, six road wheels, three return rollers, side fenders). The CEV has the M60 type turret, a short fat 165 mm gun, and an A-frame boom folded back over the turret. New limit 1600.
- `mtu20`: T-54/55 hull, five road wheels with the gap after the first, no return rollers. `imr`: same family of hull, armoured cab in place of the turret, crane arm with a grab folded to the rear, V blade. New limit 1600.
- `minelayer_su`: name the exact type and the year in a comment, seven road wheels, mine chute with plough at the rear. New limit 1400.
- `pontoon_truck_us` and `pontoon_truck_su` are the same truck in two greens. Build the US 5-ton with its open bed and a folded ribbon section standing on it, and the KrAZ-255 with its rounded bonnet, large single tyres and the folded PMP section. `fuel_truck_su` needs a round tank. New limit 900 each.

## Part 4: Obstacles
- `wire_coil`: solid grey bars today. Wanted: open spiral coils from thin strips that you can look through, two below and one on top. New limit 240.
- `abatis`: green boxes today. Wanted: 5 or 6 felled trees with visible trunks lying crosswise, crowns toward the enemy (+z), jagged branches, cut stumps at the roadside. New limit 420.
- `sandbag_arc`, `foxhole_cover`: rounded bags in staggered rows, not bricks. Limits 220 and 120.
- `net_large`: sagging between the poles, uneven edges, no flat box. Limit 200.
- `beam_barrier`: the steel beams stand upright in the road in rows; remove the wooden rail. Limit 120.
- `warming_barrel`: has no fire holes and no rim yet. Limit 60.

## Done when
Both preview pages show everything inside the limits with no console errors. One line per part, no walkthrough. Name honestly what still looks wrong.
