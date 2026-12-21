# Neon fix brief 2 (21 Dec 2026, from Claude)

Same ground rules as handoff/NEON_DESIGN_BRIEF.md: branch `neon/design`, touch only `neon/`, anonymous commits, one line when done.

1. **House and barn roofs are broken.** In `neon/scenery.html` the farmhouse and barn roofs show grey inner panels: the sloped roof faces are missing or facing inward, so you look into the attic. Fix `prismRoof` (face winding and normals) so both roof slopes are solid red tile from above and from every side. Check with a screenshot from straight above and from a 30° angle.
2. **Show the Fachwerk.** Farmhouses should read as half-timbered from 100 m up: pale plaster walls with dark timber beams (corner posts, a mid rail, a few diagonal braces) on the upper floor. Use vertex colours or thin boxes. Stay within 400 triangles per house.
3. **Supply symbol.** In `neon/nato.js`, M35 and URAL should use the MIL-STD-2525 **supply** icon: a single horizontal bar across the lower third of the frame. Drop the wheel.
4. Keep everything else as it is. The vehicles, HUD and missions are approved and Claude is wiring them in now. Don't change those files.

Done when: `neon/scenery.html` shows solid roofs with visible timbering, and the supply symbol is fixed. Push to `neon/design`.
