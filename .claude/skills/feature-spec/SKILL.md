---
name: feature-spec
description: Turn a Tanchiki game idea into a short spec with rules, numbers, acceptance checks and an ordered task list in docs/specs/. Use when the user describes a feature, mechanic or idea to build.
---

# Feature spec

## 1. Understand

Restate the idea in two sentences: what the player does and why it is fun or needed. Read existing specs in `docs/specs/` and the code it touches. If a design question needs outside input, run `/game-research` first.

Ask the user only about choices that change the game's direction. Make the rest yourself and list them as assumptions.

## 2. Write `docs/specs/<topic>.md`

```
# <Feature>
Status: draft
## Player experience     what the player sees and does
## Rules                 exact behaviour, edge cases
## Numbers               every tunable value with a starting guess (goes in a data file)
## Out of scope
## Acceptance checks     observable checks /playtest can verify
## Tasks                 ordered, each small enough for one commit
## Assumptions
```

## 3. Hand off

Give the user the spec path and the first task. Building starts on a `feat/<topic>` branch.
