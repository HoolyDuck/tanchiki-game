# Playtest: square-corner Toy box art (draft 3)

Level 1, driven with `game.step()` in the browser pane.

- Renders with the new tileset and sprites; no console errors on a fresh load.
- Barrel chain kills the turret; the patroller dies to bullets; shooting the switch opens the door (sprite swaps to `door-open`).
- Full run won at 28.8 s with 3/3 HP.
- Breaking brick (6,1) re-joins (6,2) from tile 29 to 28.
- The level-1 door sits in a horizontal wall, so it uses `door-closed.png`; `door-closed-v.png` is wired for doors with walls above and below.

![Level 1 start](level-01-start.jpg)
