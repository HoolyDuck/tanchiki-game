# Retros

Changes to the skills, agents and `CLAUDE.md`, and why.

## 2026-12-14: three.js to Phaser

Reviewed: the engine switch decided in the design doc (13 Dec): top-down 2D, grid-based, levels authored in Tiled.

- `threejs-engineer` agent renamed to `phaser-engineer`; its rendering rules now cover Phaser 4 (destroy objects, v4 API changes, assets contract) instead of three.js geometry disposal.
- `/perf-check` measures Phaser numbers (fps, game objects, tweens, timers, textures) instead of draw calls and triangles.
- `/playtest`: key events can be synthetic; step by game state because a hidden pane throttles frames (game time ran ~3x slower than real time in the first playtest, and fixed waits dropped moves); screenshots go in `docs/playtests/`.
- `/pr-review`, `code-reviewer`, `game-designer`, `/game-research`: three.js references replaced with Phaser and Tiled.
- `CLAUDE.md`: stack, code layout, assets contract, new debug handle.
