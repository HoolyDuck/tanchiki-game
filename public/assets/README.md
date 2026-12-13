# Game assets

Everything here is served as-is from the site root (`/assets/...`). Art is placeholder for now; the real tileset and sprites replace these files without code changes as long as the contract below holds. Code-side keys and paths live in `src/assets.ts`.

## Contract

- **Tile size: 32 x 32 px** (`TILE` in `src/assets.ts`). Tiles, sprites and maps all use it.
- **Tileset** `tiles/placeholder-tiles.png`: one image, a grid of 32 px tiles, no margin or spacing. Every Tiled map embeds it under the tileset name **`tiles`**. Each tile has a string property **`kind`**: `floor`, `brick` (breakable) or `steel` (solid). The game reads behaviour from `kind`, not from the tile's position, so a new tileset can have more tiles and variants in any order; existing maps then need their tile IDs remapped in Tiled.
- **Sprites** (tanks, turrets, barrels, doors, switches, exit, mines, shots, blast) are generated placeholders. To use a real image, add it under `sprites/` and list it in `FILES.sprites` in `src/assets.ts` with the same key from `TEX`; the placeholder for that key is then skipped. Tank hulls and turrets are drawn **facing up** and centred on the tile; the game rotates them.
- Regenerate the placeholder tileset with `node scripts/make-placeholder-tiles.mjs`.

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
| `door` | `id` (string) |
| `switch` | `opens` (a door `id`) |

Map properties: `name` (string), `parTime` (float, seconds), `ammoExplosive` (int), `ammoMines` (int).

New maps are registered in `FILES.levels` in `src/assets.ts`.
