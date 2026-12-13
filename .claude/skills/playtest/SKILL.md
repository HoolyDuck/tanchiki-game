---
name: playtest
description: Run Tanchiki in a browser, take screenshots, check the console and verify a feature's acceptance checks. Use after building something, before a PR, or when asked to test, run or check the game.
---

# Playtest

## 1. Build

`npm run build`. Stop and report if it fails.

## 2. Run

Start `npm run dev` in the background (port 5173; if it is taken, use the port Vite prints). Open the page in the built-in browser if available, otherwise with Playwright (`chromium.launch()`).

## 3. Check

- Screenshot the first frame. The level should render (tiles, tank, HUD), not a blank or black canvas.
- Read the console: any error or Phaser warning (missing layer, tileset or texture key, unknown object type) is a finding.
- Go through the acceptance checks of the spec being tested (`docs/specs/`). Screenshot each check.
- Drive input with key events. Synthetic ones work: `window.dispatchEvent(new KeyboardEvent('keydown', { key, keyCode }))`, then `keyup`. A hidden browser pane throttles frames, so game time runs slower than real time: step by state, not by fixed waits. If the pane is hidden it can drop to ~1 fps; then drive the game clock yourself: dispatch the key event and call `game.step(t += 16.7, 16.7)` in a loop for the game time you need (fully deterministic, no waiting). `window.__tanchiki.scene.debugState()` gives player tile, HP, ammo, enemies and state (`playing`, `won`, `lost`); `scene.cellAt(x, y)` reads the grid.
- Watch for leaks: compare `scene.children.length` before and after an action and after a restart (R). For real numbers, run `/perf-check`.

## 4. Report

A short list: each acceptance check passed or failed with its screenshot, plus console errors and anything that felt wrong. Save screenshots a PR will show under `docs/playtests/<yyyy-mm-dd>-<topic>/`. Stop the dev server you started.
