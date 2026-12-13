# First prototype: one Tiled level in Phaser
Status: building

Design source: "Tanchiki research: the original and puzzle angles" (design doc, 13 Dec 2026), sections "Design decisions" and the first-prototype paragraph of "Recommendation".

The player drives one tank through a single hand-built level, breaks walls, uses a few counted special weapons, deals with two kinds of enemies, opens a door with a switch and reaches the exit. It proves the real-time core (grid driving, a tank that fires where it faces) and the puzzle layer (counted ammo, interactive terrain, a trigger, a par-time star) on the new Phaser stack, with levels authored in Tiled.

## Player experience

- A top-down arena, 20 x 15 tiles. The player's tank starts in the top-left corner; the exit sits in a sealed room top-right behind a door.
- WASD or the arrow keys drive. The tank moves one tile at a time, sliding smoothly between tiles; holding a key keeps it moving. The tank faces the way it drives and its barrel is fixed to the hull: it always fires where it faces. A quick tap of a new direction turns the tank in place without moving, to aim.
- Space, Enter or a left mouse click fires the selected weapon straight ahead; holding fires bullets on their cooldown.
- 1 selects bullets (unlimited), 2 selects explosive shells (counted), Q switches between them. E drops a mine (counted) on the tile the tank is on.
- Enemy mines (red) lie in the level; driving onto one hurts you. Your own mines (yellow) only go off under enemies.
- Brick breaks under bullets and explosions. Steel stops everything. Explosive barrels blow up when hit and chain into each other.
- A fixed turret enemy fires along one direction on a timer, flashing just before each shot. A patroller drives back and forth along a line and fires when the player is in front of it, also flashing first.
- A switch inside a walled room in the bottom half opens the exit door when shot.
- Reaching the exit ends the level: a result panel shows the time and whether the par-time star was earned. Losing all HP shows a defeat panel. R restarts at any time.
- A HUD line shows HP, selected weapon, explosive and mine counts, the timer and the par time; a second line lists the controls.

## Rules

- Grid: every tank occupies one tile. A move starts only if the next tile is free (not brick, steel, a closed door, a switch, a barrel, the exit room wall, or a tile another tank holds or is moving into). The tank reserves the target tile when it starts moving. Moves are 4-directional.
- Turning (changed 14 Dec after the first playtest): pressing a new direction while stopped turns the tank in place; still holding it after a short hold (0.12 s) drives on. Pressing the direction the tank already faces drives at once.
- Input buffering: a direction pressed mid-slide is queued and applied when the tank reaches the next tile, so it turns at the corner without stopping. A queued press beats keys that were already held; among held keys the last pressed wins. Pressing the opposite direction mid-slide U-turns at once.
- Barrel: fixed to the hull, so the tank fires the way it faces, in the 4 cardinal directions; there is no separate aiming. (Changed 14 Dec: replaces the independent turret.) Each weapon has its own cooldown. Firing while moving is allowed; the shell starts at the tank's current pixel position.
- Bullet: travels straight; on hitting brick it destroys that tile; on steel it stops; on a barrel it detonates it; on a switch it activates it; on a tank it deals 1 damage. A tank's own bullets never hit it.
- Explosive shell: travels straight; on the first solid thing it hits it explodes. An explosion covers the 3 x 3 tiles around its centre: brick is destroyed, steel is not, every tank (player included) in the area takes explosion damage, barrels in the area chain-detonate after a short delay, switches in the area activate.
- Mines have a side. Friendly mines are dropped by the player on their own tile and arm after a delay; enemy mines are placed in Tiled and start armed. A mine goes off only when a tank of the other side enters its tile. Its blast is 1 x 1: it damages only the tank that drove onto it, and does not break walls, chain barrels or hit anything else. (Decided 14 Dec.)
- Barrels: 1 hit of anything detonates them.
- Door: closed blocks tanks and shells like steel. Opening is permanent for this prototype.
- Enemies die at 0 HP and free their tile.
- Exit: the level is won the moment the player's tank arrives on the exit tile.
- Par-time star: earned if the win time is at or below the level's `parTime` (a Tiled map property).
- Ammo for counted weapons comes from Tiled map properties (`ammoExplosive`, `ammoMines`), so each level sets its own budget.

## Numbers

All in `src/data/tuning.ts`. Starting guesses:

| Value | Start |
| --- | --- |
| Tile size | 32 px |
| Player move time per tile | 0.24 s (was 0.18 s) |
| Turn-in-place hold before driving | 0.12 s |
| Patroller move time per tile | 0.4 s |
| Player HP | 3 |
| Turret HP / patroller HP | 2 / 2 |
| Bullet speed / cooldown / damage | 420 px/s / 0.3 s / 1 |
| Explosive speed / cooldown / damage | 300 px/s / 0.8 s / 2 |
| Mine arm time / cooldown / damage | 1.0 s / 0.5 s / 2 |
| Explosion radius | 1 tile (3 x 3) |
| Barrel chain delay | 0.15 s |
| Turret fire interval / tell | 1.6 s / 0.4 s |
| Patroller fire cooldown / tell | 1.2 s / 0.35 s |
| Enemy bullet speed | 260 px/s |
| Player hurt invulnerability | 0.6 s |
| Level 1 par time / explosives / mines | 60 s / 2 / 2 (Tiled properties) |

## Out of scope

Ricochet, artillery, allies, pickups, stealth and vision cones, workshop and loadout screen, stars beyond par time, sound, menus, touch controls, more levels, loading levels from a database, a player-facing editor, final art.

## Acceptance checks

1. `npm run build` passes; the page renders the level with no console errors.
2. WASD and the arrow keys move the tank tile by tile with visible sliding; it never ends between tiles and cannot enter brick, steel, barrels, the door or enemies.
3. Space, Enter and a mouse click fire where the tank faces; the barrel always points the way the hull does. A tap of a new direction turns in place without moving.
3b. A direction tapped mid-slide while another is held is applied at the next tile; WASD circles drop no key.
4. A bullet destroys a brick tile; steel stops it.
5. Shooting a barrel next to the turret kills the turret (chain reaction).
6. An explosive shell destroys the 3 x 3 brick around its impact and the counter drops; at 0 it cannot fire.
7. A mine dropped in the patroller's path kills it and nothing else; the counter drops. The player can drive over their own mine safely.
7b. Driving onto the enemy mine costs the player 2 HP and removes the mine; enemies pass over it.
8. Turret and patroller flash before firing, and their shots hurt the player; at 0 HP the defeat panel shows.
9. Shooting the switch opens the door; driving onto the exit shows the win panel with time and star.
10. R restarts with full HP and ammo.
11. `npm run deploy` still builds the site (Worker serves `dist/`, which includes the map and tiles).

## Tasks

1. Swap three.js for Phaser 4; boot a scene that renders a blank game canvas; keep the dev debug handle.
2. Asset manifest (`src/assets.ts`): one place for tile size, texture keys and file paths, with generated placeholder textures for sprites.
3. Placeholder tileset PNG and level 1 as Tiled JSON in `public/assets/`.
4. Level loading: Tiled tile layers to a logical grid, object layer to entity spawns.
5. Player: grid movement with sliding, barrel fixed to the hull, bullets.
6. Terrain interaction: brick, steel, barrels, explosions.
7. Counted weapons: explosive shell, mine; HUD.
8. Enemies: turret, patroller, tells, damage, defeat.
9. Switch, door, exit, par-time star, restart.
10. Update CLAUDE.md, agents and skills from three.js to Phaser; playtest; PR.

## Assumptions

- Phaser 4.3.0 (latest stable on npm, 14 Dec 2026) rather than Phaser 3: most Phaser 3 game code still applies and the tilemap API is unchanged.
- Collision is resolved on our own grid, not with Arcade Physics, so movement and shots stay deterministic, which suits authored puzzle levels. Arcade Physics can be added later if something needs it.
- Controls (WASD or arrows drive, Space/Enter/click fire, 1/2/Q select, E mine, R restart) replace the first guess (arrows fired, Space dropped mines) after the 14 Dec playtest; touch comes later.
- Placeholder art is flat shapes. Art direction and the real tileset come from a separate thread; they replace files at the same keys and tile indexes (see `src/assets.ts` and `public/assets/README.md`).
- Levels load from static files for now; the design doc's "load from the database" comes later.
