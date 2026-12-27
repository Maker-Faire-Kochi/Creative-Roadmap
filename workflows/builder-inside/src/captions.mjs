// node workflows/builder-inside/src/captions.mjs <slug> [--redo]
// Step 3: drafts the live captions. For each piece in the spec's `cut` with no `captions`, the transcript's words inside
// from–to become short captions, cut at pauses, sentence ends and 30 letters, each with the start of every word (`at`), and are
// written into the spec. --redo drafts all of them again and so drops corrections made by hand. Fix the spelling in the spec
// afterwards: when a caption's word count changes, `at` is ignored and its words are spread evenly over its time.
import fs from "node:fs"; import path from "node:path"; import { readSpec, out, rel } from "./paths.mjs";
const args = process.argv.slice(2), redo = args.includes("--redo"), pos = args.filter((a) => a !== "--redo"); if (pos.length !== 1 || pos[0].startsWith("--")) { console.error("usage: node workflows/builder-inside/src/captions.mjs <slug> [--redo]"); process.exit(2); }
const { file, spec, bad } = readSpec(pos[0]), MAX = 30; let made = 0;
for (const [i, c] of (spec.cut || []).entries()) {
  if (c.captions && !redo) continue; if (c.sound === "music") { c.captions = []; continue; }
  const src = path.join(out(spec.slug), "_ingest", `${c.clip}.json`); if (!fs.existsSync(src)) bad(`cut ${i + 1}: no transcript for clip "${c.clip}" (${rel(src)}). Run transcribe.mjs, and name the clip as transcript.md does`);
  const words = JSON.parse(fs.readFileSync(src, "utf8")).words.filter((w) => (w.from + w.to) / 2 >= c.from && (w.from + w.to) / 2 <= c.to), caps = []; let g = [];
  const close = () => { if (!g.length) return; caps.push({ from: Math.max(c.from, g[0].from), to: Math.min(c.to, g.at(-1).to), say: g.map((w) => w.w).join(" "), at: g.map((w) => Math.max(c.from, w.from)) }); g = []; };
  words.forEach((w, k) => { if (g.length && [...g, w].map((x) => x.w).join(" ").length > MAX) close(); g.push(w); const n = words[k + 1]; if (!n || n.from - w.to > 0.45 || /[.?!]$/.test(w.w)) close(); });
  const end = caps.at(-1); if (caps.length > 1 && c.to - end.from < 0.6) { const b = caps.at(-2); b.to = end.to; b.say += ` ${end.say}`; b.at.push(...end.at); caps.pop(); } // no caption that only flashes at a cut
  caps.forEach((p, k) => { const n = caps[k + 1]; p.to = +Math.min(n ? n.from : c.to, Math.max(p.to + 0.15, p.from + 0.7)).toFixed(2); }); // hold a moment, never past the next one
  c.captions = caps; made += caps.length; console.log(`cut ${i + 1} (${c.clip} ${c.from}–${c.to}): ${caps.length} captions`);
}
// one caption per line, so they are easy to read and correct
const text = JSON.stringify(spec, null, 2).replace(/\[\s+([-\d.,\s]+?)\s+\]/g, (m, a) => `[${a.replace(/\s*\n\s*/g, " ")}]`).replace(/\{\s+("from"[^{}]*?"say"[^{}]*?)\s+\}/g, (m, a) => `{ ${a.replace(/\s*\n\s*/g, " ")} }`);
JSON.parse(text); fs.writeFileSync(file, text + "\n"); console.log(`→ ${rel(file)} (${made} captions drafted; check every word)`);
