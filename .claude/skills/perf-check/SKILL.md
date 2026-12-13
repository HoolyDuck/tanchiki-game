---
name: perf-check
description: Measure and diagnose Tanchiki's three.js rendering performance (frame time, draw calls, triangles, memory leaks of geometries, materials and textures) and propose fixes ranked by gain. Use when the game feels slow, before a release, after adding many units or effects, or when asked to check or optimize performance.
---

# Three.js performance check

Measure first. A fix without a before and after number is a guess.

## 1. Measure

Run `npm run dev` and open the game (built-in browser, or Playwright `chromium.launch()`). In dev builds `window.__tanchiki` exposes `{ scene, renderer, camera }`. Read in the page:

- `renderer.info.render.calls` and `.triangles`: draw calls and triangles per frame.
- `renderer.info.memory.geometries` and `.textures`: GPU objects alive.
- Frame time: average `performance.now()` deltas over ~3 seconds of `requestAnimationFrame`.

Take the numbers in a heavy scene (many units, effects on), then again after a repeated action (spawn and destroy units ten times). Growing `geometries` or `textures` counts after destroying objects is a leak.

Budgets to aim for on a mid laptop: under 16 ms a frame, a few hundred draw calls, under ~1M triangles. Tighten them here as the game grows.

## 2. Diagnose, cheapest fix first

1. **Leaks**: objects removed without `geometry.dispose()`, `material.dispose()`, `texture.dispose()`.
2. **Per-frame allocation**: `new Vector3/Quaternion/Matrix4` or closures in the frame loop; `getObjectByName` every frame. Hoist and reuse.
3. **Draw calls**: many identical meshes (tanks, shells, trees) should share geometry and material, and use `InstancedMesh` when there are dozens or more.
4. **Shadows**: every mesh casting shadows, a shadow map bigger than needed, a shadow camera far larger than the play area.
5. **Pixel cost**: `setPixelRatio` above 2, heavy post-processing, transparent overdraw.
6. **CPU logic**: pathfinding or collision checks that run every frame for every pair; use a grid, run less often.

## 3. Report

A table: metric, before, after (or expected). Then fixes ranked by gain for effort, each with file:line. Apply fixes only if asked; if you do, measure again and show the new numbers.
