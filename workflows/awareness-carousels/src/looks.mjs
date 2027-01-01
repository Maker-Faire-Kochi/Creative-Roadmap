// The carousels' one look: the Make with Makey pre-event look (workflows/make-with-makey-pre-event), General
// direction. Designs A–E and the Make Some Noise look were retired on 2026-12-16: the archived Open Workshop kit they
// drew their art from was removed, and the user picked the pre-event look for the awareness carousels.
//   cover   the slide's own words as a Studio Sans callout on a full-bleed red ground (Anton when they can't be lettered)
//   inside  the red clipped-corner frame: one statement in Anton and one 3D illustration (a stat: the numeral alone)
//   last    the topic's CTA lines, the event date (content/event.json), the official border lockup and Makey with his tools, full-bleed red
// --look is optional. `pre-event` is the look; `general` is accepted and means the same (the pre-event look is the
// General direction). `noise` is refused: it went with designs A–E.
import { LOOK as PRE_LOOK } from "../../make-with-makey-pre-event/content/pieces.mjs";

export const DESIGN = "pre-event"; // the one design folder: <out>/<topic>/pre-event/<post|story>/NN.png
export const LOOKS = {
  "pre-event": {
    name: "Pre-event look (General: Studio Sans callouts and CTAs, Anton, IBM Plex Mono)",
    base: PRE_LOOK,
    // Gallery and sheets (src/package.mjs).
    page: { bg: "#FFFFFF", fg: "#222222", link: "#EA002A" },
    font: { display: '"Anton"', label: '"IBM Plex Mono"', body: '"IBM Plex Mono"', displayWeight: 400, labelWeight: 500 },
  },
};
const ALIAS = { general: "pre-event" };
const RETIRED = { noise: "the Make Some Noise look was retired with designs A–E on 2026-12-16" };

/** --look=pre-event|general (optional) → { key, ...look }. */
export function lookFromArgs(argv = process.argv.slice(2)) {
  const a = argv.find((x) => x.startsWith("--look="));
  const name = a ? a.slice(7) : "pre-event";
  if (RETIRED[name]) { console.error(`--look=${name}: ${RETIRED[name]}. Use --look=pre-event (or leave it out).`); process.exit(2); }
  const key = ALIAS[name] || name;
  if (!LOOKS[key]) { console.error(`--look=${name}: unknown. The one look is pre-event (general means the same).`); process.exit(2); }
  return { key, ...LOOKS[key] };
}
