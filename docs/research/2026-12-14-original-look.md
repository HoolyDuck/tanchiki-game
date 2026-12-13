# What the original Tanchiki Pro looks like (round 2 research)

The owner's feedback on round 1: neither proposal felt like the original; walls in the original are single blocks, not a continuous wall; the tanks looked like a different game from the tiles; they liked Cold Foundry's realistic textures and its sandy ground, and want several ground types (grass, sand, asphalt). So this round starts from the original game itself.

## Sources (looked at for study; nothing traced or reused)

- Download pages with in-game screenshots (240 x 320): [series40: Танчики Pro](https://series40.kiev.ua/java_games/fireinahole/7690-tanchiki-pro-multi.html) (8), [series40: v6.4.00](https://series40.kiev.ua/java_games/fireinahole/15223-tanchiki-pro-v6.4.00-240320.html) (3), [series40: full version](https://series40.kiev.ua/java_games/fireinahole/13085-tanchiki-pro-polnaja-versija-all.html) (6), [series40: Pro 2 mod](https://series40.kiev.ua/java_games/strategy/14397-tanchiki-pro-2-mod-240320.html), [se.tom.ru: 6.2.0.1](http://se.tom.ru/java-games/4999-tanchiki-pro-6201.html) (developer Da Suppa Studios, 2010).
- Gameplay video, frames taken across all missions: [Tanchiki Pro (Java), full walkthrough, 5 h 51 min](https://www.youtube.com/watch?v=FZM6JcMp1UI) (480 x 640 capture). Also found but not used yet: [full walkthrough with subtitles](https://www.youtube.com/watch?v=IOUeYkrsuE4), and two videos that open the game's .jar and show its sprite sheets ([1](https://www.youtube.com/watch?v=s67eg1bkf9M), [2](https://www.youtube.com/watch?v=1U674hsyxfY)).

## What we saw

1. **A wall is a row of separate blocks.** Every wall cell is one complete object with its own outline, bevel and a thin dark gap to the next one, plus a soft shadow down-right. Long walls read as lines of crates or blocks, never as one mass.
   - Breakable: dark brown wooden crates (planks in a heavier frame, split down the middle); on sand maps also lighter tan boxes with an inset lid. Broken crates show splintered holes.
   - Unbreakable: pale grey-green concrete blocks with a raised, recessed relief (four-panel / maze-like); sometimes dark steel boxes with a grille.
   - Hazard: orange boxes with black diagonal stripes. Obstacles: black anti-tank hedgehogs.
2. **Ground is near-photographic, low contrast**: dark mottled olive grass with worn lighter patches; smooth khaki sand (sometimes laid as big square slabs) that meets the grass in irregular edges; dirt craters with dark pits and thrown earth; narrow asphalt roads with a dashed centre line; reddish paved base areas; small stones, cacti, bones.
3. **Tanks are small metal models lit like the world**: grey to dark metal hulls, dark tracks, a turret with a gun, soft shadow. Side is shown by a **coloured translucent disc under the tank** (the player's ring, allies yellow, enemies red, others blue) and a health bar, not by body paint. Bosses are big rounded war machines.
4. One light from the top left; everything that stands has a soft shadow to the bottom right. Over the top: palms, smoke clouds, fireballs, track marks left on the ground.
5. Grid: about 12 x 16 cells on a 240 x 320 screen (20 px cells); blocks fill about 85 % of a cell.

## What this means for us

- Wall tiles are single blocks on a transparent background (the ground shows in the gaps). The 16 joined variants stay in the tileset for the contract, but all draw the same complete block (with small texture variations).
- Tanks are drawn with the same light, grain, outline and shadow as the blocks; the side is shown by a team disc and ring under the hull (ochre for you and allies, red for enemies) plus a dull paint tint and a turret stripe, keeping our colour rules.
- Ground types: sand (default ids 0, 3-7), grass (80-83, 88, 90), asphalt (84-87, 89, 91-92), plus a grass-to-sand patch (93). The game can preview any level on any ground with `?ground=grass` or `?ground=asphalt`.
