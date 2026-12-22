# Neon brief: campaign art, words, a repair yard and new battlefields (Autumn Forge, Hof Gap 1985)

Written by Claude, 21 Dec 2026. The game is getting a campaign: the same platoons go from battle to battle, lose vehicles, get them repaired, gain experience and earn medals. Claude builds the campaign rules and screens. These four jobs give it art and content. They are independent: do them in order, push after each one.

## Ground rules
- Branch `neon/design` only (pull first, `main` is merged in). Never push to `main`. Touch only files under `neon/`, plus `ASSET_CREDITS.md` (append only). Make new files; do not change existing ones.
- Anonymous commits: `git -c user.name="dakotamaverick01" -c user.email="331769427+dakotamaverick01@users.noreply.github.com" commit ...`. No real person's name anywhere except historical public figures in cited history.
- Everything is made by code or written by you. No image files, nothing loaded from the internet at run time.
- The phone is at its drawing limit. Every budget is a ceiling, not a target.
- Check history and mark anything uncertain with `UNSURE:`. A wrong date is worse than a missing one.
- Commit messages `Neon campaign N: ...`. Reply with one line per job. No walkthrough.

## Job 1: Campaign art (`neon/campaign_art.js`, preview `neon/campaign_art.html`)
```js
export function platoonArt(type)          // -> SVG string, side view facing right, viewBox "0 0 160 64", ground at y = 60
export function rankBadge(level)          // -> SVG string, viewBox "0 0 40 40"; 0 Green, 1 Seasoned, 2 Veteran, 3 Elite
export function medal(id)                 // -> SVG string, viewBox "0 0 48 80"; 'purple_heart', 'army_commendation', 'bronze_star', 'silver_star'
export function stamp(id)                 // -> SVG string, viewBox "0 0 160 60"; 'victory', 'held', 'lost', 'knocked_out', 'in_repair'
```
- `type` uses the names in `TYPES` in `tools/game_rules.js`. All 11 US types: M1, M60, M3, ITV, INF, DRAG, M106, M163, AH1, M35, M577, plus A10. Then every Soviet type listed there.
- `platoonArt` is the main job. It is a flat two or three-tone drawing in the style of a 1980s Army recognition card: correct proportions, road wheel count, turret shape and gun length. No outline-only drawings, no text. It must read at 80 px wide on a phone. Ink #2b2e22 and one lighter tone, transparent background.
- The rank badges are one family that grows: they must be told apart at 20 px without color.
- Medals: correct ribbon stripe colors and shapes for 1985.
- Palette: read the `--af-` variables at the top of `neon/hud.css`. At most 6 KB of SVG per picture.
- The preview shows every picture at 80 px and at 320 px on paper color `--af-paper-hi`.

## Job 2: Words (`neon/campaign_text.js`, preview not needed)
```js
export const LEADERS    // 60 invented platoon leaders: { last, rank }, a believable 1985 US Army mix of surnames. Rank '1LT', '2LT' or 'SFC'
export const RADIO      // { platoon_lost, platoon_mauled, first_kill, objective_taken, objective_lost, low_ammo, promoted, repaired, battle_won, battle_lost } -> 8 lines each
export const CITATIONS  // { purple_heart, army_commendation, bronze_star, silver_star } -> 6 templates each, using {platoon} {leader} {place} {kills}
```
- Radio lines: at most 70 characters, plain radio talk of the time, no movie talk, no swearing, no jokes about the dead.
- Citations: at most 220 characters, in the dry style of a real award citation.
- The file must run under plain Node: `node -e "import('./neon/campaign_text.js').then(m => console.log(m.LEADERS.length))"`.

## Job 3: Repair yard (`neon/yard.js`, preview `neon/yard.html`)
```js
export function buildYardGeo(THREE, name)   // -> one BufferGeometry with position, normal, color; ground at y = 0, facing +x
```
- Names and triangle ceilings: `m88` (M88A1 recovery vehicle with the A-frame boom raised) 2,500, `m88_tow` (boom down, tow bar out) 2,500, `gp_medium` (general purpose tent) 300, `camo_net` (net on poles, 6 units wide) 400, `fuel_pod` (fuel truck tank pod on the ground) 200, `ammo_crates` 200, `engine_stand` (a tank power pack on a stand) 500, `lamp_pole` 80.
- Same scale as the M1 in `neon/vehicles.js` (3.2 units long). An M88A1 is a little shorter than an M60A3 with its gun forward, so size it from real dimensions.
- The preview shows a small yard with one M60 from `neon/vehicles.js` lifted by the boom, and prints the triangle counts.

## Job 4: Next battlefields (`neon/battlefields.md`)
Propose five real places near Hof for new maps, each about 5 km by 5 km, within 11.50 to 12.12 E and 50.12 to 50.52 N. Consider Moedlareuth (the divided village), Toepen, Gutenfuerst with its rail crossing, Hirschberg and the Regnitz valley, but judge for yourself. Do not repeat Rudolphstein or the Saale bridge we already have.
For each one: center latitude and longitude, why it makes a different fight from the others (one line on the ground, one on the tactical problem), what stood there in 1985 with a source link for each claim, and a mission idea (Hold, Capture or Destroy) with 2 or 3 objectives. At most 200 words each.

## Done when
Both preview pages open from `python3 -m http.server` at the repo root with no console errors, work by touch, and show sizes or triangle counts. Claude checks every number and source, then sends stills for approval before anything goes into the game.
