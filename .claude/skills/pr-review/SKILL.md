---
name: pr-review
description: Review a Tanchiki pull request or the current branch's diff for bugs, Phaser pitfalls, game-feel regressions and project rules. Use when asked to review a PR, a branch, or "my changes".
---

# PR review

Review like a senior game engineer who has to maintain this code. Report findings, do not rewrite the PR.

## 1. Get the change

- A PR number or URL: `gh pr view <n>` and `gh pr diff <n>`. Without `gh`: `git fetch origin pull/<n>/head:pr-<n>` and `git diff origin/main...pr-<n>`.
- Otherwise: `git fetch origin` then `git diff origin/main...HEAD` plus uncommitted changes (`git diff`).
- Read the linked spec in `docs/specs/` if the PR names one, and check the change does what it says.
- Check the PR description follows `.github/pull_request_template.md`: what and why, spec link, changes, and the "How it was checked" boxes. A box ticked without evidence (no screenshots for a playtest, no numbers for a perf check) is a **should fix**. When reviewing a branch with no PR yet, draft the description from that template.

## 2. Check, in this order

1. **Correctness**: logic errors, off-by-one in grids, wrong units (radians vs degrees, per-frame vs per-second), missing `delta` scaling, state that is never reset between matches.
2. **Phaser**: game objects removed from game lists without `destroy()`; tweens, timers or input listeners that outlive their object or pile up across `scene.restart()`; textures generated or objects allocated every frame; Phaser 3-only APIs (pipelines, preFX/postFX, `setTintFill`) that v4 removed; asset keys or paths outside `src/assets.ts`; Tiled layer, object or property names that break the `public/assets/README.md` contract.
3. **Game rules and balance**: magic numbers that belong in `src/data/`; changes to unit stats without a reason and a `docs/balance-log.md` entry (see `/balance-tuning`).
4. **Project rules** in `CLAUDE.md`, above all the identity guard: any change that weakens `scripts/identity-guard.mjs`, `.githooks`, `.claude/settings.json` hooks or `identity-guard.json` is a blocking finding. So is any account, login or email added to the repo.
5. **Build**: run `npm run build`. A failing build is a blocking finding.
6. **Originality**: names, art or levels copied from an existing game are a blocking finding.

## 3. Report

For each finding: file:line, what is wrong, a concrete case where it breaks, and a suggested fix. Label each **blocking**, **should fix** or **nit**. End with a one-line verdict: approve, approve with nits, or changes needed.

If asked to post the review, use `gh pr review <n> --comment --body-file <file>`. Never approve or merge on your own.
