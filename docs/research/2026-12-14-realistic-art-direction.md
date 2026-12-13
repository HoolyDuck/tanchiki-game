# Realistic art direction: research and Claude's proposal ("Proving Ground")

Question: how do we get the serious, military feel the owner remembers from the 2010 Java phone game "Tanchiki Pro", with original art that keeps our rules (32 px square tiles, simple silhouettes, colour = function, no rounded corners)?

## What the original looked like

Source: the 8 in-game screenshots (240 x 320) on the game's download page at [series40.kiev.ua](https://series40.kiev.ua/java_games/fireinahole/7690-tanchiki-pro-multi.html); the page's blurb lists clouds, palms, bushes, explosions, gun smoke, track marks, ally / kamikaze / boss tanks and triggers. Looked at for feel only; nothing was traced or reused.

- **Pre-rendered, near-photographic textures** at a tiny size: olive grass with darker blotches, khaki paving slabs in a grid, mud and craters. The ground is busy but low contrast, so units still pop.
- **One light from the top left.** Every block and tank has a lit top-left edge and a dark bottom-right edge, plus a soft drop shadow. That bevel is most of the "3D, serious" feel.
- **Walls are materials, not shapes:** wooden crates (breakable), grey steel/concrete blocks with a bevel (unbreakable), anti-tank hedgehogs as obstacles.
- **Tanks are small and greyish-metal**; their side is shown by a coloured health bar or a coloured ring, not by body paint. Effects (orange fireballs, white and black smoke clouds, palms over everything) carry the drama.
- Overall palette: olive, khaki, concrete grey; saturated colour only on fire, UI and team markers.

## What we keep, what we change

| Original trait | Proving Ground |
| --- | --- |
| Photo textures | Periodic value-noise textures (repeat every 32 px, so tiles never seam) in muted olive earth; grain and grass patches, low contrast |
| Top-left light, bevels | Same: 1 px near-black outline, 1 px highlight top/left, shade bottom/right on every solid; walls show a darker 6 px front face on an open bottom side, so they read as having height |
| Crates / steel blocks | Brick masonry (breakable, warm grey-brown) and big staggered concrete blocks (unbreakable, cool grey); concrete seams sit on the brick courses so the two line up |
| Grey tanks + coloured rings | Our rule wins: hull paint shows the side (ochre = you and allies, oxide red = enemies), kept desaturated so it still reads as military paint |
| Soft round shapes | Square and 45-degree chamfered corners only; mines and pads are octagons |

## Tanks: silhouette first

| Tank | Hull | Turret | Gun |
| --- | --- | --- | --- |
| Player (ochre) | medium, square | chamfered square | long, thin |
| Ally (paler ochre) | short, narrow | small | thin |
| Enemy (oxide red) | wedge nose | pointed pentagon | short |
| Heavy (dark red) | full width, side skirts | big block | thick, muzzle brake |

## Palette

Earth `#68694c` / `#5a5b41` / `#77785a`, grass `#56603a`; concrete `#72746d` (face `#45473f`); brick `#7c5c4a`, mortar `#4a3d34`; water `#33494f` with mud bank `#55553c`; ice `#9eb0b2`; ink `#161714`. Ochre `#b08c42`, red `#97412f`, heavy red `#7e3428`, explosive orange `#c8682a`, interactive teal `#4f9f97` (lit `#86d4ca`).

## Files

- Generator: `art/proving-ground/art.js` (drawing) and `make-art.mjs` (export). Run `node art/proving-ground/make-art.mjs`.
- Output: `public/assets/packs/claude/tiles.png` (same tile ids as the Toy box tileset) and `sprites/`.
- In the game: open `/?art=claude` (`?art=codex` for the other proposal; no parameter = Toy box).

## Open questions for the owner

- Does the earth ground feel right, or should levels have the original's khaki paving slabs?
- The original showed team with rings / bars on grey tanks; we paint the hull instead. Keep?
- The tank shadow sprite exists but the game does not draw it yet; it would add the original's depth.
