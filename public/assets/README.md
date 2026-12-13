# Game assets

Everything here is served as-is from the site root (`/assets/...`). The art is the "Toy box" pack (draft 3: flat vector, square corners, muted field palette; brick and steel share one grid so they line up): red for enemies, ochre for the player and allies, orange for explosives, teal for things you interact with. It is drawn from code kept in the project's art files (`art/toybox/src`), so palette or size changes are one edit there, then a re-export into this folder. Code-side keys and paths live in `src/assets.ts`.

## Contract

- **Tile size: 32 x 32 px** (`TILE` in `src/assets.ts`). Tiles, sprites and maps all use it.
- **Tileset** `tiles/toybox-tiles.png` (8 columns x 10 rows, no margin or spacing). Every Tiled map embeds it under the tileset name **`tiles`**. Each tile has a string property **`kind`**, and the game reads behaviour from `kind`, not from the tile's position:

  | Tile IDs | Tiles | `kind` |
  | --- | --- | --- |
  | 0, 1, 2 | floor, brick, steel | floor / brick / steel |
  | 3-5, 6-7 | floor variants, rubble and crater decals | floor |
  | 8-23 | steel that joins its neighbours: 8 + mask | steel |
  | 24-39 | brick that joins its neighbours: 24 + mask | brick |
  | 40, 41 | brick damage stages (not used yet) | brick |
  | 42, 43 | bushes (no rules yet: act as steel) | bush |
  | 48-63, 64-79 | water, ice: base + mask (no rules yet: act as steel) | water / ice |

  mask adds 1 for the same terrain above, 2 right, 4 below, 8 left. In Tiled, paint walls with the terrain brush (Terrain Sets panel) and it picks the joined tiles. When a brick breaks, the game re-joins its neighbours using the bases in `AUTOTILE` (`src/assets.ts`).
- **Sprites** `sprites/` (transparent, facing up, centred) are listed in `FILES.sprites` in `src/assets.ts` under their `TEX` key; a key with no file falls back to a generated placeholder. Extras in `sprites/` not used yet: second tread frames (`*-hull-2.png`), heavy and ally tanks, `enemy-gun.png`, `tank-shadow.png`, `blast-sheet.png` (6 frames of 96 px).

## Maps (`maps/*.json`)

Authored in [Tiled](https://www.mapeditor.org/), saved as JSON (File > Export As or save the map as `.json`), orthogonal, 32 px tiles, tileset **embedded** (not an external `.tsx`), layer data uncompressed (CSV or Base64).

Layers, by name:

| Layer | Type | Holds |
| --- | --- | --- |
| `ground` | tile layer | floor tiles (visual only) |
| `walls` | tile layer | brick and steel tiles; empty cells are floor |
| `objects` | object layer | one 32 x 32 rectangle per thing below, snapped to the grid |

Object types (Tiled's "Class" field) and their properties:

| Type | Properties |
| --- | --- |
| `player` | `facing` (up/down/left/right, default right) |
| `exit` | none: driving onto it wins |
| `turret` | `facing` (default left) |
| `patroller` | `axis` (`horizontal` or `vertical`), optional `facing` |
| `barrel` | none |
| `mine` | none: an enemy mine, armed from the start; hurts only the player tank that drives onto it |
| `door` | `id` (string). The game picks `door-closed-v.png` when there are walls above and below, otherwise `door-closed.png` |
| `switch` | `opens` (a door `id`) |

Map properties: `name` (string), `parTime` (float, seconds), `ammoExplosive` (int), `ammoMines` (int).

New maps are registered in `FILES.levels` in `src/assets.ts`.
