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

- Screenshot the first frame. The scene should render (not blank or black).
- Read the console: any error or three.js warning is a finding.
- Go through the acceptance checks of the spec being tested (`docs/specs/`). Drive input with clicks and keys; screenshot each check.
- Watch for a few seconds: frame rate feel, objects leaking. In dev builds `window.__tanchiki` exposes `{ scene, renderer, camera }`: compare `scene.children.length` and `renderer.info.memory` before and after an action. For real numbers, run `/perf-check`.

## 4. Report

A short list: each acceptance check passed or failed with its screenshot, plus console errors. Stop the dev server you started.
