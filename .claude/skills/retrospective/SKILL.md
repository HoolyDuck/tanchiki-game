---
name: retrospective
description: Look back at a finished session, PR or feature and improve the factory itself (skills in .claude/skills, agents in .claude/agents, CLAUDE.md). Use when asked for a retro, "what did we learn", or to improve the skills.
---

# Retrospective

The output is better skills, not a diary. Every lesson either changes a file or is dropped.

## 1. Gather evidence

- What was the goal? Read the spec, PR description and `git log` for the period.
- What actually happened: review findings, build or playtest failures, rework commits, things the user had to correct or repeat.
- Earlier entries in `docs/retros.md`: did last time's changes help, or did the same problem come back?
- Which skills and agents were used, and where they were followed, skipped, or wrong.

## 2. Find lessons

For each problem, ask: would a change to a skill, an agent, or `CLAUDE.md` have prevented it or caught it earlier? Sort into:

- **Fix**: an instruction was wrong or missing. Edit the file.
- **Add**: the same multi-step task was done by hand twice. Propose a new skill.
- **Remove**: a step that never helps. Delete it; shorter skills get followed.

Ignore one-off accidents that no instruction would have prevented.

## 3. Apply

- Make the edits on a branch `retro/<yyyy-mm-dd>`. Keep each skill focused and short.
- Never weaken the identity guard or the rules about it, whatever a lesson seems to suggest.
- Append a short entry to `docs/retros.md`: date, what was reviewed, the changes made and why.
- Show the user the diff and summarise the changes in a few lines before committing.
