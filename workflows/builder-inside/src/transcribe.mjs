// node workflows/builder-inside/src/transcribe.mjs <slug> <clip> [<clip> …] [--lang=en|manglish] [--prompt="names and words to expect"]
// Step 1: what is in each clip and what is said, word by word. Per clip: a strip of frames, and a whisper.cpp large-v3 pass that
// keeps the time of every word (the live captions are built from these). --lang=manglish also writes an English translation, for
// the meaning. Long clips are cut at their voice pauses first: whole-clip runs loop on Malayalam.
// Writes, under <out>/_ingest: <clip>.json (words with times), strips/<clip>.jpg, clips.json and transcript.md (read this one).
// It is a machine's guess: names, places and Malayalam words are checked by a person before anything is released.
import fs from "node:fs"; import path from "node:path"; import { execFileSync } from "node:child_process";
import { voiceBreaks } from "../../live-action/src/voice.mjs";
import { need } from "../../../config/mfk.mjs";
import { out, input, probe, ff, rel } from "./paths.mjs";
let lang = "en", prompt = ""; const pos = [], usage = (m) => { console.error(m); console.error('usage: node workflows/builder-inside/src/transcribe.mjs <slug> <clip> [<clip> …] [--lang=en|manglish] [--prompt="…"]'); process.exit(2); };
for (const a of process.argv.slice(2)) { if (/^--lang=(en|manglish)$/.test(a)) lang = a.slice(7); else if (a.startsWith("--prompt=")) prompt = a.slice(9); else if (a.startsWith("--")) usage(`unknown option: ${a}`); else pos.push(a); }
const [slug, ...names] = pos; if (!slug || !names.length) usage("a slug and at least one clip, please");
const model = need("whisperModel", "whisper model (ggml-large-v3.bin from huggingface.co/ggerganov/whisper.cpp)"), OUT = path.join(out(slug), "_ingest"), TMP = path.join(OUT, "wav");
for (const d of [TMP, path.join(OUT, "strips")]) fs.mkdirSync(d, { recursive: true });
const hint = [lang === "manglish" ? "Ithu njan undakkiya project aanu. Ithil nammal ESP32 aanu use cheythathu, pinne code ezhuthi." : "", prompt].filter(Boolean).join(" ");
const whisper = (args, base) => { execFileSync("whisper-cli", ["-m", model, ...args, "-oj", "-of", base, "-np"], { stdio: "ignore" }); return JSON.parse(fs.readFileSync(`${base}.json`, "utf8")).transcription; };
const listFile = path.join(OUT, "clips.json"), clips = fs.existsSync(listFile) ? JSON.parse(fs.readFileSync(listFile, "utf8")) : {};
for (const name of names) {
  const file = input(name, "clip"), id = path.basename(file, path.extname(file)).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""), j = probe(file), v = j.streams.find((s) => s.codec_type === "video"), dur = +j.format.duration, k = Math.max(2, Math.min(12, Math.round(dur)));
  if (!v) usage(`${name}: no picture in this file`);
  ff(["-i", file, "-vf", `fps=${k}/${dur},scale=-2:300,tile=${k}x1`, "-frames:v", "1", path.join(OUT, "strips", `${id}.jpg`)]);
  const words = [], meaning = [];
  if (j.streams.some((s) => s.codec_type === "audio")) {
    const mids = voiceBreaks(file, { max: 30 }).pauses.map(([a, b]) => (a + b) / 2).filter((t) => t > 0.3 && t < dur - 0.3), edges = [0];
    for (const t of mids) { const next = mids.find((u) => u > t), len = t - edges.at(-1); if (len > 8 && (len > 20 || !next || next - edges.at(-1) > 24)) edges.push(t); }
    edges.push(dur);
    for (let i = 0; i + 1 < edges.length; i++) {
      const a = edges[i], base = path.join(TMP, `${id}-${i + 1}`); ff(["-ss", String(a), "-to", String(edges[i + 1]), "-i", file, "-vn", "-ac", "1", "-ar", "16000", `${base}.wav`]);
      for (const s of whisper(["-l", "en", "-ml", "1", "-sow", ...(hint ? ["--prompt", hint] : []), "-f", `${base}.wav`], `${base}.w`)) { const w = s.text.trim(); if (!w || /^[[(♪*]/.test(w)) continue; const from = +(a + s.offsets.from / 1000).toFixed(2), to = +(a + s.offsets.to / 1000).toFixed(2); if (/^[.,!?…]+$/.test(w) && words.length) { words.at(-1).w += w; words.at(-1).to = to; } else words.push({ w, from, to }); }
      if (lang === "manglish") for (const s of whisper(["-l", "ml", "-tr", "-f", `${base}.wav`], `${base}.t`)) if (s.text.trim()) meaning.push({ from: +(a + s.offsets.from / 1000).toFixed(2), text: s.text.trim() });
    }
  }
  clips[id] = { src: name, seconds: +dur.toFixed(2), size: `${v.width}×${v.height}`, words: words.length, shot: j.format.tags?.creation_time ?? null };
  fs.writeFileSync(path.join(OUT, `${id}.json`), JSON.stringify({ src: name, seconds: +dur.toFixed(2), lang, words, meaning }, null, 1) + "\n"); console.log(`${id}: ${dur.toFixed(1)} s, ${words.length} words`);
}
fs.writeFileSync(listFile, JSON.stringify(clips, null, 1) + "\n");
const md = [`# ${slug}: what is said (machine, unchecked)`, "", "Times are seconds in the clip: use them as `from` and `to` in the spec's `cut`. Check every name."];
for (const id of Object.keys(clips)) {
  const { seconds, words, meaning } = JSON.parse(fs.readFileSync(path.join(OUT, `${id}.json`), "utf8")); md.push("", `## ${id} (${seconds} s)`, "", `Frames: strips/${id}.jpg`, ""); let line = [];
  words.forEach((w, i) => { line.push(w); const n = words[i + 1]; if (!n || n.from - w.to > 0.6 || /[.?!]$/.test(w.w) || line.length >= 16) { md.push(`- **${line[0].from}–${w.to}** ${line.map((x) => x.w).join(" ")}`); line = []; } });
  if (!words.length) md.push("- (no speech found)"); if (meaning.length) md.push("", "In English:", ...meaning.map((m) => `- (${m.from}) ${m.text}`));
}
fs.writeFileSync(path.join(OUT, "transcript.md"), md.join("\n") + "\n"); fs.rmSync(TMP, { recursive: true, force: true }); console.log(`→ ${rel(path.join(OUT, "transcript.md"))}`);
