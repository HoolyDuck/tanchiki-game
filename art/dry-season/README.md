# Dry Season (Codex proposal, round 2)

Codex's (GPT-6.3-Astra) second proposal, made from the round-2 brief with reference captures of the original game attached (it had no web access itself). Its own notes are in `RESEARCH.md`.

- `build.ps1` and the C# generator draw everything with System.Drawing. They expect the scratch layout they were written in (`out2/src/`, writing to `out2/`), so move them to `out2/src/` at the repo root to re-run.
- Output lives in `public/assets/packs/codex-v2/` (Toy box tile ids plus rows 10-11 for grass and asphalt). In the game: `/?art=codex-v2`, add `&ground=grass` or `&ground=asphalt`.
