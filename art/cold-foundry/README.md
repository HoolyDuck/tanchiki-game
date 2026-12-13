# Cold Foundry (Codex proposal)

The second realistic art-direction proposal, made by Codex (GPT-6.3-Astra) from the same brief as Proving Ground (`art/proving-ground`), working in a scratch copy of the repo. Its own notes are in `RESEARCH.md` (Codex had no web access, so it did not see the original game's screenshots).

- `Foundry.cs` draws everything with System.Drawing; `build.ps1` compiles and runs it. Both expect the scratch layout they were written in (`out/src/`, writing to `out/`), so move them to `out/src/` at the repo root to re-run.
- Output lives in `public/assets/packs/codex/` (same tile ids as the Toy box tileset). In the game: `/?art=codex`.
- `sprites/door-closed-v.png` was not part of the brief Codex had; it is `door-closed.png` turned 90 degrees.
