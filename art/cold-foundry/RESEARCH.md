# Cold Foundry

## Visual references

I inspected the [current level screenshot](../docs/playtests/2026-12-14-toybox-art/1-level-after-brick-shot.jpg) against the [play rules](../docs/specs/phaser-prototype.md). In the current art, the moving enemy and fixed emplacement share a red disc. At game size, their bases carry most of the distinction. Here, two exposed tracks identify a moving unit. Four projecting feet anchor the fixed one. The turret stays readable when aimed across the hull.

The brief identifies *Tanchiki Pro* as a circa-2010 J2ME reference. Shell requests to public archives were blocked and the approval requests failed. I could not verify its screenshots, release date or palette. These [English](https://archive.org/search?query=%22Tanchiki%20Pro%22) and [Cyrillic](https://www.google.com/search?tbm=isch&q=%22%D0%A2%D0%B0%D0%BD%D1%87%D0%B8%D0%BA%D0%B8+Pro%22+J2ME) searches are leads.

Two comparisons from memory, with links for follow-up, informed the approach. [Battle City](https://en.wikipedia.org/wiki/Battle_City) makes breakable masonry legible through staggered joints. [Advance Wars: Days of Ruin](https://en.wikipedia.org/wiki/Advance_Wars:_Days_of_Ruin) sets military units against subdued terrain. I used the first principle for the walls and the second for the balance between units and ground. All pixels were drawn procedurally for this proposal.

## Painting at 32 pixels

- The yard is dusty olive `#807E6B`, plate steel `#58676B`, brick `#A46E55`. Quiet, wrapping grain keeps large empty areas continuous.
- Ochre `#D2A03C` marks friendly armor, red `#CC4739` marks enemies including the heavy, orange `#E97C32` marks explosives and teal `#3EC6B7` marks controls and the exit.
- Light enters from upper left in the north-facing artwork. A one-pixel charcoal outline `#171C1E`, short bright edges and dark lower faces give square shapes weight. Rivets, offset courses and moving track links supply the material cues. Joined edges lose the exterior shading.

## Files

Run `powershell.exe -NoProfile -File out/src/build.ps1` from the project root on Windows. The standard renders preserve the map's GIDs. [Joined preview](level-01-joined.png) recalculates 14 masks in memory, counting doors, mixed walls and the map boundary as neighbors.
