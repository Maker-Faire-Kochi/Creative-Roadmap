// Step 2: what is said, clip by clip. Each clip is cut at its voice pauses (live-action/src/voice.mjs) into chunks of
// at most ~12 s, and each chunk goes through whisper.cpp large-v3 twice:
//   - an English translation with segment timestamps (-l ml -tr -oj): the meaning, timed: the captions start here;
//   - a Manglish romanisation (-l en with a Manglish prompt): a rough record of the wording, for the fluent reviewer.
// Why chunks: whole-clip runs loop on Malayalam, and one run per phrase is ~10× slower (the model loads every run).
// Malayalam is never trusted as transcribed: a fluent speaker checks every caption before release.
// usage: node src/tools/transcribe.mjs <slug> <clip> [<clip> …] [--prompt "<Manglish sample with the episode's words>"]
// Out: output/how-things-work/<slug>/_ingest/transcript/<clip>.json and transcript.md (pauses, timed English, Manglish)
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { voiceBreaks } from "../../../live-action/src/voice.mjs";
import { REPO, need, outDir, resolveInput } from "../../../../config/mfk.mjs";

const args = process.argv.slice(2), pi = args.indexOf("--prompt");
const prompt = pi >= 0 ? args.splice(pi, 2)[1] : "Ithu nammude machine aanu. Ithil nammakku cut cheyyam, design load cheyyam, ellam machine thanne cheyyum.";
const [slug, ...names] = args;
if (!slug || !names.length) { console.error("usage: node src/tools/transcribe.mjs <slug> <clip> [<clip> …] [--prompt \"…\"]"); process.exit(2); }
// A clip is a path (from the shell's working directory) or a name relative to the machine config's inputDirs.
const clipFile = (c) => (fs.existsSync(c) ? path.resolve(c) : resolveInput(c, "clip"));
const clips = names.map(clipFile);
const M = need("whisperModel", "whisper model (ggml-large-v3.bin from huggingface.co/ggerganov/whisper.cpp)"); // the machine config
const OUT = outDir("how-things-work", slug, "_ingest/transcript");
fs.mkdirSync(path.join(OUT, "wav"), { recursive: true });
const run = (a) => { try { execFileSync("whisper-cli", ["-m", M, ...a, "-np"], { stdio: "ignore" }); } catch {} };
const md = [`# ${slug}: transcript (machine, unchecked)\n`, "Times are seconds in the clip. EN is whisper's translation (meaning, not wording); MG is a rough Manglish romanisation. A fluent speaker checks before anything is released.\n"];
for (const clip of clips) {
  const id = path.basename(clip, path.extname(clip));
  const dur = Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", clip], { encoding: "utf8" }));
  const r = voiceBreaks(clip, { max: 30 });
  const mids = r.pauses.map(([a, b]) => (a + b) / 2).filter((t) => t > 0.3 && t < dur - 0.3);
  const edges = [0];
  for (const t of mids) { const next = mids.find((u) => u > t); if (t - edges.at(-1) > 6 && (t - edges.at(-1) > 12 || !next || next - edges.at(-1) > 12)) edges.push(t); }
  if (dur - edges.at(-1) > 0.4) edges.push(dur); else edges[edges.length - 1] = dur;
  const chunks = [];
  for (let i = 0; i + 1 < edges.length; i++) {
    const a = edges[i], b = edges[i + 1], base = path.join(OUT, "wav", `${id}-${i + 1}`);
    execFileSync("ffmpeg", ["-loglevel", "error", "-y", "-ss", String(a), "-to", String(b), "-i", clip, "-vn", "-ac", "1", "-ar", "16000", `${base}.wav`]);
    run(["-l", "ml", "-tr", "-f", `${base}.wav`, "-oj", "-of", `${base}.en`]);
    run(["-l", "en", "--prompt", prompt, "-f", `${base}.wav`, "-nt", "-otxt", "-of", `${base}.mg`]);
    const en = fs.existsSync(`${base}.en.json`) ? JSON.parse(fs.readFileSync(`${base}.en.json`, "utf8")).transcription.map((s) => ({ start: +(a + s.offsets.from / 1000).toFixed(2), end: +(a + s.offsets.to / 1000).toFixed(2), text: s.text.trim() })) : [];
    const mg = fs.existsSync(`${base}.mg.txt`) ? fs.readFileSync(`${base}.mg.txt`, "utf8").replace(/\s+/g, " ").trim() : "";
    chunks.push({ start: +a.toFixed(2), end: +b.toFixed(2), en, mg });
    console.log(`${id} [${a.toFixed(2)}–${b.toFixed(2)}] ${en.map((s) => s.text).join(" ")}`);
  }
  fs.writeFileSync(path.join(OUT, `${id}.json`), JSON.stringify({ clip, dur, pauses: r.pauses, chunks }, null, 2));
  md.push(`## ${id} (${dur.toFixed(1)} s)\n\nPauses: ${r.pauses.map(([a, b]) => `${a.toFixed(2)}–${b.toFixed(2)}`).join(", ")}\n`);
  for (const c of chunks) md.push(`- **${c.start}–${c.end}**  ${c.en.map((s) => `(${s.start}) ${s.text}`).join(" ")}\n  - MG: ${c.mg}`);
  md.push("");
}
fs.writeFileSync(path.join(OUT, "transcript.md"), md.join("\n") + "\n");
console.log(`→ ${path.relative(REPO, OUT)}/transcript.md`);
