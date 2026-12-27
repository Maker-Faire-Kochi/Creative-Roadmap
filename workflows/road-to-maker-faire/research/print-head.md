# What a 3D printer's print head really looks like

Deep research, 2026-12-25: 22 sources read, 25 claims checked by three independent votes each, 24 confirmed, 1 rejected. The reference is the E3D V6, the best-documented hotend; exact sizes differ between printers.

## Top to bottom
| Part | Real size (V6) | How we draw it |
|---|---|---|
| PTFE tube into a black collet | tube top of the 65.85 mm assembly | white tube, ink collet |
| Mounting collar, two 16 mm flanges with a 12 mm neck | 12.7 mm tall | the same, held in a clamp |
| Heatsink: 11 thin round fins | 22.3 mm across, about 1 mm fins every 2.5 mm | 11 fins (8 and 6 on the two small heads) |
| Fan on the fins, not on the nozzle | 30 x 30 x 10 mm, screw holes on a 24 mm square | square frame, four screws, round opening |
| Bare neck (heat break) | a few mm | the same |
| Heater block in a silicone sock | about 25 mm long, off-centre: 8.3 mm one side, 17 mm the other | the same, long end under the fan |
| Brass hex | 7 mm across flats, 3 mm tall | the same shape, 1.8 to 2.1 times larger |
| Cone | 2 mm tall, 3.8 mm wide at the base, blunt 1 mm tip | the same shape, enlarged with the hex |

The head stands upright in front of the horizontal gantry, on a carriage that hides part of the beam.

## What was wrong before
Rings that read as a spring; a block centred on the nozzle; a long grey spike in place of a short brass hex and blunt cone; a round fan with no frame; nothing joining the head to the beam; the head tilted like a pen.

## Choices that are ours, not from the sources
- The nozzle is enlarged so it can be seen. The hotend is turned about 40 degrees so the fan and the fins both show.
- Seven fan blades and their curve, the sock and fan colours (brand colours), and the muted brass tone.
- The part-cooling blower, which real printers carry as a second fan, is left out: it would hide the fins.

## Not confirmed
The MK8 nozzle, Creality Ender 3 and Bambu Lab heads, blade counts, layer height and line width, and what makes a nozzle icon recognisable.

## Sources
- E3D V6 dimensioned drawing: https://cdn.shopify.com/s/files/1/0259/1948/8059/files/V6_175_Sink.webp?v=1748952341
- E3D V6 support page: https://e3d-online.com/pages/e3d-classics-support-v6-hotend
- E3D V6 nozzle drawing (2016, hosted by LulzBot): https://devel.lulzbot.com/TAZ/research_projects/dolores/Rev3/Prints/V6-NOZZLE-ALL.pdf
- NMB 30 mm fan datasheet: https://www.farnell.com/datasheets/2165848.pdf
- Sofasco 5015 blower datasheet: https://cdn.shopify.com/s/files/1/0061/2270/0911/files/sDB5015_SOFASCO.pdf
- Voron Stealthburner manual: https://github.com/VoronDesign/Voron-Stealthburner/raw/main/Manual/Assembly_Manual_SB.pdf
- Prusa MK4S assembly manual: https://help.prusa3d.com/wp-content/uploads/generated/original-prusa-mk4s-kit-assembly_2167_en_2026-12-18-172412.pdf
