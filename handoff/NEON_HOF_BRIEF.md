# Neon brief 3: the city of Hof, 1985 (Autumn Forge)

Written by Claude, 22 Dec 2026. The game is about the Hof Gap, but no battle is fought in Hof itself. You build the city's real buildings. Claude builds the map from real street data, places your buildings on their true spots and makes two missions there. This is your biggest job so far: five parts, one push after each.

## Ground rules
- Branch `neon/design` only. First: `git fetch origin && git checkout neon/design && git pull && git merge origin/claude/project-thread-jg7b6p`. Never push to `main`.
- Create `neon/hof.js`. Change nothing else, except `ASSET_CREDITS.md` if you use a source. You may import nothing from other files: copy the small helpers you need.
- Anonymous commits: `git -c user.name="dakotamaverick01" -c user.email="331769427+dakotamaverick01@users.noreply.github.com" commit ...`. Messages `Neon Hof N: ...`.
- All code: no image files, no textures, nothing loaded at run time. Triangle limits are ceilings.
- Real buildings, so look up photos of each before you start. Get the outline, roof shape, number of towers and window rhythm right first: players see them from 100 to 800 m away. Draw nothing that was built or changed after 1985. Write `UNSURE:` in a comment where a fact is not confirmed, and do not guess silently.
- No swastikas, brand names or readable adverts. Muted, greyed colors: the game shows them stronger than the test page.

## The contract
Exactly as in `neon/town.js`, so read its first 80 lines and `buildShell`, `buildExtras`, `buildDamaged` there:
```js
export const KINDS = [...], SIZES = { kind: [L, B] };   // metres
export function buildShell(K, o)            // walls and roof, always drawn
export function buildExtras(K, o)           // fine detail, only for the nearest buildings
export function buildDamaged(K, o, level)   // INSTEAD of the shell: 1 = hit, 2 = burnt out
export const PAINT = `if (t > 39.5) { ... }`;  // your own new paints, types 40 to 47, or an empty string
```
`o` is `{ kind, L, B, r, east }`. Metres, y up, ground at 0, walls from y = -2, long side along x, main front on +z, inside L x B (roof overhang 0.5 m). You can use the paint types of `town.js` (20 to 28 and 32 to 37) as they are. PAINT: at most 3 calls to `lt_noise`, no loops, and use the variables already set in the paint of `town.js`.

Damage must keep the building recognisable: towers stand, the outline stays. In level 2 the walls keep their window openings, roofs are gone, insides are black.

Test page: `neon/town_lab.html?mod=hof&view=row`, with `&kind=<name>`, `&dmg=1` and `&dmg=2`. The limits printed there are for ordinary houses: use the ones below.

## Facts already checked (Bavarian list of monuments, hof.de)
Sizes are measured from map data of today. Heights are not confirmed unless given.

## Part 1: The old town
| kind | size | what it is | shell / extras |
|---|---|---|---|
| `michaelis` | 57 x 35 | Main Protestant church. Three-aisled hall church, big two-tower west front, eight-sided tower tops of 1581-82, neo-Gothic renewal 1826-34 | 420 / 500 |
| `rathaus` | 46 x 23 | Town hall 1563-66: three storeys, hipped roof, clock and stair tower on an eight-sided base with an onion dome, 30 m | 320 / 500 |
| `marien` | 42 x 24 | Catholic church, neo-Gothic 1863-75, saddle roof, double-tower front | 380 / 450 |
| `lorenz` | 35 x 20 | Hall church, saddle roof, one west tower of 1674-75 | 240 / 350 |
| `hospital` | 24 x 21 | Hospital church: four-bay hall, hipped roof, small roof turret, flat choir end | 160 / 250 |

## Part 2: The main station (1874-80, architect Seidel)
- `hbf`, 139 x 47: neo-Renaissance, three-storey middle block with a flat tent roof and corner pavilions, long symmetrical wings. The old border between the Bavarian and Saxon railways ran through its middle. Shell 520, extras 700.
- `platform_roof`, 100 x 8: iron platform roof on posts, open underneath, no closed walls. Shell 120, extras 200.
- `engine_shed`, 60 x 30: railway engine shed with tall doors and smoke vents. Shell 140, extras 250.
- `turntable`, 24 x 24: pit, bridge and small cabin, walls no higher than 1 m. Shell 120, extras 150.

## Part 3: Mills and industry
- `spinnerei`, 113 x 22: the Neuhof spinning mill of 1896/1905. Four storeys of bare brick, 44 window bays, flat roof, corner towers, pilaster strips. Shell 260, extras 500.
- `gas_tower`, 14 x 14: six-storey tank tower of the old gasworks, expressionist brick of 1930. Shell 160, extras 250.
- `boiler_house`, 26 x 16: mill boiler house with a tall round brick chimney (35 to 45 m). Shell 160, extras 200.
- `brewery`, 37 x 21: brick and plaster brewery with malt kiln and cowl. Shell 180, extras 300.

## Part 4: City streets
These replace hundreds of single houses, so they decide whether the city runs on a phone.
- `cityrow`, 20 x 11 up to 70 x 13: a closed row of 3- and 4-storey town houses, one house per 9 to 13 m. Each has its own color, eaves height and roof line; ground-floor shops, dormers, chimneys. At most 16 triangles per house in the shell: 100 for 70 m. Extras 450.
- `cornerhouse`, 16 x 16: corner building with a cut-off or turreted corner. Shell 70, extras 350.
- `flats60s`, 50 x 11: plain 5-storey flats of the 1960s with balconies, flat roof. Shell 40, extras 400.
- `store70s`, 45 x 35: concrete department store of the 1970s, few windows. Shell 50, extras 300.

## Part 5: Bridges
Drawn along x, road or track surface at y = H, both ends flush so the ground can meet them. `o` also carries `H` (4 to 20 m). `buildDamaged` drops one arch at level 1 and two at level 2.
- `viaduct9`: Bamberg to Hof railway, granite, nine flat segmental arches, about 1845-48. L 90 to 160, B 9. Shell 460.
- `viaduct8`: Leipzig to Hof railway, masonry, eight pointed arches, about 1848. L 90 to 160, B 9. Shell 460.
- `stonebridge`: the Untere Steinerne Brücke, three arches, keystone dated 1706, iron added in 1878. L 25 to 45, B 8. Shell 260.

Extras for all three: railings or parapet detail, at most 200.

## Limits for damage
Level 1: at most 1.6 times the shell limit, and never over 560. Level 2: at most 1.4 times, never over 560. Rows and flats: 260.

## Done when
Every kind stands in the row view with no console errors, intact and at both damage levels, inside its limits and inside L x B, with r tried at 20 values. Reply with one line per part. No walkthrough. Claude checks counts, facts and looks before anything goes into the game.
