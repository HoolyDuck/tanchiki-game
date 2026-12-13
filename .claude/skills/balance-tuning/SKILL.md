---
name: balance-tuning
description: Tune Tanchiki unit stats, costs and timings with numbers instead of guesses (time-to-kill tables, cost efficiency, matchup checks), and change values only in data files. Use when asked to balance, buff, nerf, or tune units, weapons, economy or pacing, or when a playtest says something feels too strong or too weak.
---

# Balance tuning

Balance is a design decision backed by arithmetic. Change few numbers, show why, and keep the old values in the diff.

## 1. Find the numbers

- All tunable values live in data files under `src/data/` (for example `src/data/units.ts`). If a value you need is hard-coded elsewhere, move it to a data file first, in its own commit.
- Read the spec in `docs/specs/` for the intended role of each unit ("cheap scout", "slow siege"). Roles beat raw parity: the goal is that every unit has a job, not that all are equal.

## 2. Model before changing

Write a small table (in the reply, or a throwaway script under the scratchpad, not in `src/`) with, for each unit pair that matters:

- **Time to kill (TTK)**: `ceil(targetHP / (damage after armor)) * reloadSeconds`.
- **Cost efficiency**: damage per second per resource spent, HP per resource spent.
- **Reach**: range vs the target's range, and how long the attacker is under fire while closing the gap (`gap / speed`).

Flag outliers: a unit that wins every matchup, a unit that wins none, a TTK under ~1 second (feels random) or over ~20 seconds (feels like nothing happens). These thresholds are starting guesses; adjust them in this file when playtests teach better ones.

## 3. Change

- Move one or two values at a time, by 10 to 25 percent. Big swings hide which change mattered.
- Prefer changing the stat that matches the complaint: "dies too fast" is HP or armor, not damage of every enemy.
- Recompute the table after the change and show before and after.

## 4. Record

- Commit message: which values moved, from what to what, and why.
- Append a line to `docs/balance-log.md`: date, change, reason, what to watch in the next playtest.
- Suggest a `/playtest` focused on the changed matchups.
