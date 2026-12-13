# Tanchiki

A browser tank strategy game. Original game: its own name, units, art, maps and rules. Do not recreate or imitate a specific existing game.

## Stack

- Vite + TypeScript + three.js. Entry: `src/main.ts`.
- `npm run dev` starts the dev server on http://localhost:5173.
- `npm run build` type-checks (`tsc`) and builds. It must pass before any commit.

## Deploy (Cloudflare)

- Hosted as a Cloudflare Worker with static assets: `wrangler.jsonc` serves Vite's `dist/` (SPA fallback to `index.html`). No Worker script yet; add `main` when the game needs an API (e.g. D1 for levels).
- `npm run deploy` builds and runs `wrangler deploy` (needs `npx wrangler login` once). `npm run cf:dev` serves the built site in the Workers runtime locally.

## Identity guard (do not weaken)

Only the account in `identity-guard.json` may commit to or push this repo. The check lives in `scripts/identity-guard.mjs` and runs from:

- git hooks in `.githooks` (enabled by `npm install`, or `npm run guard:install`),
- a Claude Code PreToolUse hook in `.claude/settings.json`.

Never bypass it: no `--no-verify`, no `-c user.*`, no `--author`, no token env vars, no edits to remotes, credentials or hook config. Never add other accounts, logins or emails to the repo, its commits or its PRs. If the guard blocks you, stop and tell the user.

## How work flows (the "factory")

1. Idea → `/feature-spec` writes a spec in `docs/specs/` (the `game-designer` agent fits design work).
2. Research when needed → `/game-research` writes notes in `docs/research/`.
3. Build on a branch (`feat/<topic>`); the `threejs-engineer` agent fits most game code.
4. Check it runs → `/playtest`. Numbers feel off → `/balance-tuning`. Feels slow → `/perf-check`.
5. Open a PR (description follows `.github/pull_request_template.md`) → `/pr-review` (or the `code-reviewer` agent for an independent pass).
6. After merge or a long session → `/retrospective` improves these skills, agents and this file.

Skills live in `.claude/skills/<name>/SKILL.md`, agents in `.claude/agents/<name>.md`. Keep them short; change them through `/retrospective` so the reason is logged in `docs/retros.md`.

Dev builds expose `window.__tanchiki = { scene, renderer, camera }` for playtests and perf checks.

## Conventions

- Small, focused commits; message says why.
- Game constants (unit stats, speeds, costs) live in data files, not scattered in code, so they can be tuned.
- Dispose three.js geometries, materials and textures when objects are removed.
- Keep the frame loop allocation-free where practical (reuse vectors).
