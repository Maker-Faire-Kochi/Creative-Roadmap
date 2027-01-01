// The event's confirmed facts (content/event.json), for every workflow: import { EVENT } from "<repo>/content/event.mjs".
// EVENT.dates.label "5–6 FEBRUARY 2027", EVENT.venue.label "THE GROUNDS @ CHAKOLA MILL, KOCHI"; signoff() is the
// one-line sign-off that took COMING SOON's place (owner, 2027-01-01).
import fs from "node:fs";
export const EVENT = JSON.parse(fs.readFileSync(new URL("./event.json", import.meta.url), "utf8"));
/** The sign-off line: MAKER FAIRE KOCHI · 5–6 FEBRUARY 2027 (with the venue when `venue` is true). */
export const signoff = ({ venue = false } = {}) => ["MAKER FAIRE KOCHI", EVENT.dates.label, ...(venue ? [EVENT.venue.label] : [])].join(" · ");
