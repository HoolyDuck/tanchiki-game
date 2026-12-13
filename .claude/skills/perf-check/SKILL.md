---
name: perf-check
description: Measure and diagnose Tanchiki's Phaser performance (frame rate, frame time, game objects, textures, tweens and timers that leak, per-frame work) and propose fixes ranked by gain. Use when the game feels slow, before a release, after adding many units or effects, or when asked to check or optimize performance.
---

# Phaser performance check

Measure first. A fix without a before and after number is a guess.

## 1. Measure

Run `npm run dev` and open the game (built-in browser, or Playwright `chromium.launch()`). Keep the page visible: a hidden tab throttles frames and the numbers mean nothing. In dev builds `window.__tanchiki` exposes `{ game, scene }`. Read in the page:

- Frame rate: `game.loop.actualFps`, and frame time as the average `performance.now()` delta over ~3 seconds of `requestAnimationFrame`.
- Live objects: `scene.children.length` (display list), `scene.debugState()` (shots, mines, enemies), `scene.tweens.getTweens().length`, `scene.time.getAllEvents().length`.
- Textures: `Object.keys(game.textures.list).length`.

Take the numbers in a busy moment (many shots, explosions, enemies), then again after a repeated action (restart the level with R ten times, or fire and explode many times). Counts that keep growing after things are gone are a leak.

Budgets to aim for on a mid laptop: a steady 60 fps (under 16 ms a frame), a few hundred game objects. Tighten them here as the game grows.

## 2. Diagnose, cheapest fix first

1. **Leaks**: entities removed from game lists without `destroy()` on their sprites; tweens or `time.delayedCall` that outlive their target; listeners added in `create()` that pile up across `scene.restart()`.
2. **Per-frame allocation**: arrays, objects or closures created every frame in `update()`; `filter`/`map` chains on hot lists. Reuse, or compact in place.
3. **Texture churn**: `generateTexture` or new texture keys at runtime; generate once in `BootScene`.
4. **Draw cost**: many separate textures break batching; prefer one atlas per family of sprites once real art lands. Big tilemaps: let layers cull (`layer.setCullPadding`) or try `TilemapGPULayer` (WebGL, one tileset).
5. **Filters and blend modes**: glow, blur and lighting break batches; use them on few objects.
6. **CPU logic**: line-of-sight or collision checks that loop over every entity for every shot each frame; index by tile, run less often.

## 3. Report

A table: metric, before, after (or expected). Then fixes ranked by gain for effort, each with file:line. Apply fixes only if asked; if you do, measure again and show the new numbers.
