---
name: game-research
description: Research game design questions for Tanchiki (mechanics, genre conventions, balance patterns, UX, Phaser and Tiled techniques) from the web and write findings to docs/research/. Use when asked to research, compare approaches, or "how do other games handle X".
---

# Game research

The goal is decisions for Tanchiki, not a survey. Every note ends with a recommendation.

## 1. Frame the question

Write the question in one line, and why it matters for Tanchiki right now (which spec or feature it unblocks). If the question is vague, pick the most useful reading and say which one you picked.

## 2. Research

- Use web search. Prefer design talks, postmortems, developer blogs, and official docs (Phaser docs, `node_modules/phaser/skills/`, and Tiled docs for technical questions) over listicles.
- Look at how several games in the genre solve the problem, and what trade-offs they made. Study mechanics and principles. Do not copy names, characters, art, maps or level layouts.
- For technical questions, check the Phaser version in `package.json` so the advice matches the API.
- Record every source URL.

## 3. Write `docs/research/<yyyy-mm-dd>-<topic>.md`

```
# <Question>
Why it matters: ...
## Options
### <Option A>  — how it works, who uses it, pros, cons, cost to build
### <Option B>  ...
## Recommendation for Tanchiki
<one choice, why, and what to try first>
## Open questions
## Sources
```

Keep it under two pages. Link the note from the spec that asked for it.
