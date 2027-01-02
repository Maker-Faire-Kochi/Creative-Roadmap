// The event's confirmed facts (content/event.json), for every workflow: import { EVENT, signoff } from "<repo>/content/event.mjs".
// EVENT.dates.label "5–6 FEBRUARY 2027", EVENT.venue.label "THE GROUNDS @ CHAKOLA MILL, KOCHI". The date and venue took
// COMING SOON's place everywhere (owner, 2027-01-01).
import fs from "node:fs";
export const EVENT = JSON.parse(fs.readFileSync(new URL("./event.json", import.meta.url), "utf8"));
/** The one-line sign-off: MAKER FAIRE KOCHI · 5–6 FEBRUARY 2027 (`short`: 5–6 FEB 2027; `venue`: then the venue). */
export const signoff = ({ venue = false, short = false } = {}) =>
  ["MAKER FAIRE KOCHI", short ? EVENT.dates.short : EVENT.dates.label, ...(venue ? [EVENT.venue.label] : [])].join(" · ");
/** A deadline by id ("call-for-makers", "make-with-makey"); throws if content/event.json has none. */
export function deadline(id) {
  const d = EVENT.deadlines.find((x) => x.id === id);
  if (!d) throw new Error(`content/event.json: no deadline "${id}"`);
  return d;
}
/** "2027-01-20" → "20 January" (with the year when `year`). */
export const dayMonth = (iso, { year = false } = {}) => {
  const d = new Date(`${iso}T00:00:00Z`);
  return `${d.getUTCDate()} ${d.toLocaleString("en-GB", { month: "long", timeZone: "UTC" })}${year ? ` ${d.getUTCFullYear()}` : ""}`;
};
/** Poster Studio letters have a hyphen but no en dash: 5–6 FEBRUARY 2027 → 5-6 FEBRUARY 2027. */
export const studio = (text) => text.replace(/–/g, "-");
