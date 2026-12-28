// node workflows/cta/src/cta.mjs                                      lists every track and its cards
// node workflows/cta/src/cta.mjs <track> <card> [--move=<move>] [--at=<s>[,<s>…]]
// One call-to-action card, 1080 × 1920. --move (maker-faire only) acts the same words out another way. --at gives only
// those seconds as a contact sheet, on the tracks that can (maker-faire, make-with-makey-8bit, announcements).
// Writes MFK_OUT, else <outputRoot>/cta/<track>/<card>/. Exit 1: a QR didn't read back or a page threw; 2: usage or spec error.
import { TRACKS } from "./tracks.mjs"; import { MOVES } from "./maker-faire.mjs"; import { out } from "./paths.mjs"; import fs from "node:fs";
const list = () => Object.entries(TRACKS).map(([k, t]) => `${k}: ${t.what}\n  ${t.cards().join("  ")}`).join("\n"), usage = (m) => { if (m) console.error(m); console.error(`usage: node workflows/cta/src/cta.mjs <track> <card> [--move=${MOVES.join("|")}] [--at=<s>[,…]]\n\n${list()}`); process.exit(2); };
const flags = {}, pos = []; for (const a of process.argv.slice(2)) { if (!a.startsWith("--")) { pos.push(a); continue; } const [k, v] = a.slice(2).split("="); if (!["move", "at"].includes(k) || !v) usage(`unknown or empty option: ${a}`); flags[k] = v; }
if (!pos.length && !Object.keys(flags).length) { console.log(list()); process.exit(0); }
const [track, card] = pos, t = Object.hasOwn(TRACKS, track ?? "") ? TRACKS[track] : null; if (!t) usage(`track "${track}" is not one of ${Object.keys(TRACKS).join(", ")}`);
if (pos.length !== 2 || !t.cards().includes(card)) usage(`one card of the track ${track}, please: ${t.cards().join(", ")}`);
if (flags.move && track !== "maker-faire") usage("--move is for the maker-faire track"); if (flags.move && !MOVES.includes(flags.move)) usage(`move "${flags.move}" is not one of ${MOVES.join(", ")}`);
if (flags.at && !t.looks) usage(`the track ${track} has no --at: make the card and look at its last frame`); const at = flags.at?.split(",").map(Number); if (at?.some((x) => !Number.isFinite(x) || x < 0)) usage("--at takes seconds, e.g. --at=1,2.5,4");
const OUT = out(track, card); fs.mkdirSync(OUT, { recursive: true });
let problems; try { problems = await t.run(card, { move: flags.move, at, OUT }); } catch (e) { console.error(e.message); process.exit(2); }
if (problems.length) { console.error(problems.join("\n")); process.exit(1); }
