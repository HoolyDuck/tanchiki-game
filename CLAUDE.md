# Tanchiki

A browser tank strategy game. Original game: its own name, units, art, maps and rules. Do not recreate or imitate a specific existing game.

Direction: real-time, top-down 2D, one tank on a grid; each authored level is built around a trick (counted special ammo, interactive terrain, triggers, enemies with one rule and a visible tell, star challenges). Current scope is in `docs/specs/`.

## Stack

- Vite + TypeScript + Phaser 4 (`phaser` on npm; 2D, WebGL). Entry: `src/main.ts`.
- `npm run dev` starts the dev server on http://localhost:5173.
- `npm run build` type-checks (`tsc`) and builds. It must pass before any commit.
- Phaser ships its own up-to-date docs as skills in `node_modules/phaser/skills/<topic>/SKILL.md` (tilemaps, sprites, input, tweens, v3-to-v4-migration...). Read the relevant one before using an API you are unsure of: most Phaser 3 tutorials still apply, but rendering (pipelines, FX, masks, `setTintFill`) changed in v4.

## Code layout

- `src/assets.ts`: the one place for art hooks: `TILE` (32 px), tileset name, layer names, texture keys (`TEX`), file paths, generated placeholders. Art is swapped by changing files, not code; the contract is in `public/assets/README.md`.
- `src/data/`: every tunable number (`tuning.ts`). Per-level values (par time, ammo budget) are Tiled map properties.
- `src/game/`: plain logic: directions, level parsing (`level.ts`), entities (`entities.ts`).
- `src/scenes/`: `BootScene` loads assets, `GameScene` runs a level.
- `public/assets/maps/`: levels, authored in Tiled (JSON, embedded tileset). `public/assets/tiles/`: tilesets.

Collision and movement use the game's own tile grid, not Arcade Physics, so levels play out deterministically. Tanks move tile to tile with a smooth slide; the barrel is fixed to the hull, so a tank fires where it faces. Player input is buffered: a press mid-slide applies at the next tile.

## Deploy (Cloudflare)

- Hosted as a Cloudflare Worker with static assets: `wrangler.jsonc` serves Vite's `dist/` (SPA fallback to `index.html`); `public/` (maps, tiles) is copied into it. No Worker script yet; add `main` when the game needs an API (e.g. D1 for levels).
- Deploys are automatic through Cloudflare Workers Builds (connected to this GitHub repo): a merge to `main` builds and deploys production; every other branch (so every PR) gets a preview at `<branch>-tanchiki-game.<subdomain>.workers.dev`, linked in a PR comment by Cloudflare. Preview URLs are public.
- GitHub Actions (`.github/workflows/ci.yml`) runs `npm run build` on every PR and push to `main` as a build check.
- Manual fallback: `npm run deploy` (production) or `npm run deploy:preview` (preview named after the current branch); both need `npx wrangler login` once. `npm run cf:dev` serves the built site in the Workers runtime locally.

## Identity guard (do not weaken)

Only the account in `identity-guard.json` may commit to or push this repo. The check lives in `scripts/identity-guard.mjs` and runs from:

- git hooks in `.githooks` (enabled by `npm install`, or `npm run guard:install`),
- a Claude Code PreToolUse hook in `.claude/settings.json`.

Never bypass it: no `--no-verify`, no `-c user.*`, no `--author`, no token env vars, no edits to remotes, credentials or hook config. Never add other accounts, logins or emails to the repo, its commits or its PRs. If the guard blocks you, stop and tell the user.

## How work flows (the "factory")

1. Idea → `/feature-spec` writes a spec in `docs/specs/` (the `game-designer` agent fits design work).
2. Research when needed → `/game-research` writes notes in `docs/research/`.
3. Build on a branch (`feat/<topic>`); the `phaser-engineer` agent fits most game code.
4. Check it runs → `/playtest`. Numbers feel off → `/balance-tuning`. Feels slow → `/perf-check`.
5. Open a PR (description follows `.github/pull_request_template.md`) → `/pr-review` (or the `code-reviewer` agent for an independent pass).
6. After merge or a long session → `/retrospective` improves these skills, agents and this file.

Skills live in `.claude/skills/<name>/SKILL.md`, agents in `.claude/agents/<name>.md`. Keep them short; change them through `/retrospective` so the reason is logged in `docs/retros.md`.

Dev builds expose `window.__tanchiki = { game, scene }` for playtests and perf checks; `scene.debugState()` returns a JSON snapshot (player tile, HP, ammo, enemies, game-object count).

## Conventions

- Small, focused commits; message says why.
- Game constants (unit stats, speeds, costs) live in `src/data/`, not scattered in code, so they can be tuned.
- Destroy game objects (`destroy()`) when their entity is removed; don't hide and forget them.
- Scale movement and timers by delta seconds. Keep the frame loop light: no new objects, closures or texture work per frame where practical.
- No asset keys or file paths outside `src/assets.ts`.
