# Dry Season

The cue that carried furthest at play size was the black strip under a small, sunlit object. It separates adjacent boxes and gives a silver vehicle enough weight to sit beside them.

## Reference notes

| Capture in `refs/` | What stands out |
| --- | --- |
| `fz-00300.png` | Each brown lid has three horizontal boards and a dark foot. Four pale squares make a single concrete unit. The two vehicles at the bottom have much the same metal finish despite different team discs. |
| `fz-06600.png` | Pale inset timber lids sit inside deep brown frames. A dusty dashed road threads between grass, sand and dark crossed obstacles. The centre line is brighter than either shoulder. |
| `fz-12000.png` | Loose sand has fine horizontal grain. The pits are dark on the upper side and spill pale soil towards the lower right. Palm shadows explain the direction of the sun. |
| `fz-17400.png` | Recessed, cool grille centres distinguish a second kind of armour. Individual squares stay legible in dense corridors. The small red and yellow buttons have raised caps and dark bases. |
| `s40a-00.png` | Worn square paving holds together across a wide field. Scattered black X shapes and sunken impact marks interrupt it without hiding the joints. |
| `s40d-03.png` | Narrow roads cross at right angles. Tiny broken dashes, dull edges and soft worn patches make the asphalt sit in the grass. |
| `s40d-05.png` | The larger unit reads by mass beside smaller hulls. Dark smoke softens the field while red accents, rings and a few bright sparks survive. |
| `s40d-01.png` | The plane and its offset shadow span several cells. Orange flame breaks into uneven lobes and smoke. Bright metal and a small yellow arc still identify the vehicle in the middle. |

Two further checks informed the set. In `s40a-03.png`, fine diagonal grass marks survive between tightly spaced walls. In `fz-20600.png`, chipped slabs, pits and a sequence of orange puffs remain distinguishable along the same path.

## Art rules

- **Light and edges.** One high light from the upper left. A shared height field renderer shades cut edges, recesses, highlights and soft lower-right shadows at four samples per axis per output pixel. Dark material edges and contact shade give the outline. Highlights are short and irregular.
- **Blocks.** Each opaque cell includes neutral earth, a thin gap and its own shaded foot. Two battens clamp three grained boards. The permanent block has four individually bevelled concrete wells separated by deep grooves. Neighbour masks vary wear while preserving the perimeter.
- **Vehicles.** Dark tracks frame a smaller silver body. The player has a swept wedge, the ally a narrow body with a small cast dome, the enemy a broad square turret, and the heavy wide shoulders with a twin silhouette. Turrets pivot at (16, 16). The second frame moves the tread links.
- **Team.** A translucent disc with a stronger rim lives inside each hull PNG. Small matching bands stay visible if the rim meets a wall. This keeps most of the hull available for the same metal and shadow range as the blocks. Health bars would rotate with a hull, so they stay out of the art.
- **Surfaces.** Periodic grain underlies each family. Variants change inside a common boundary. The sand combines a worn slab grid with loose horizontal drift. The asphalt has a fissure, repair and oil mark. Only water and ice remove the bank on a connected side.

| Material or role | Base colours before shading |
| --- | --- |
| Sand and soil | `#9B8051` `#C1A675` `#806039` |
| Grass and asphalt | `#343B16` `#646026` · `#494945` `#625E50` |
| Timber and concrete | `#70502A` `#927042` · `#67634F` `#B6B6A0` |
| Tracks and metal | `#1C1B19` `#484441` `#92908F` `#C7C3C0` |
| Water and ice | `#1D4041` `#487576` · `#729299` `#BCD3D0` |
| Friendly and hostile | Ochre `#E7B320` · Red `#C82917` |
| Explosive and interactive | Orange `#F0781B` · Teal `#23C6B3` |

## Review and rebuild

From the repository root in a fresh Windows PowerShell process, run

```powershell
powershell.exe -NoProfile -File .\out2\src\build.ps1
```

The build uses .NET Framework, System.Drawing, Arial and Consolas. Only the comparison stage opens captures. In `compare.png` each side shows five by three cells. The source pitch is the 663-pixel viewport divided by 12, and the new art is enlarged fourfold. No reference pixels feed the generator.

The previews read the map's first GID and all nine objects. They follow the game's initial facings and use `enemy-turret` on the fixed base. The alternate `enemy-gun` appears on the sheet. Shading is baked into the north-facing PNGs, so rotating a layer in the game also turns its highlights. The previews preserve that behaviour.

The six source ground IDs 0, 3, 4, 5, 6, 7 map to 80, 81, 82, 83, 90, 88 on grass. Asphalt uses 84–87, the same rubble rendered on asphalt, and 89. This map only uses the first four. IDs 46, 47, 94 and 95 stay empty.

Side-by-side passes led to darker timber, more exposed team rims, less regular grass wear and softer crater rims. The build checks atlas slots, alpha, adjoining terrain edges, tread changes, turret pivots, object positions, PNG sizes and exact 2× replication.
