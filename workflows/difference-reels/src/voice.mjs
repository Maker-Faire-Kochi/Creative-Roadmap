// Voice for the difference reels: one clip per line, so every cue (caption, pose, picture) hangs off the line's start
// and no engine needs to report word times. Engines (the bake-off, src/bakeoff.mjs, compares them):
//   edge     Microsoft neural voices via edge-tts (uvx; free, needs internet; an unofficial endpoint).
//            Malayalam ml-IN-MidhunNeural / ml-IN-SobhanaNeural; English en-US-AndrewNeural (default) and other US/UK voices.
//            Prosody rides on the voice name: "ml-IN-SobhanaNeural|rate=-8%|pitch=+6Hz".
//   gtts     Google Translate's voice via gTTS (uvx; free, needs internet; unofficial; one voice per language)
//   heygen   HeyGen voices via `hyperframes media-use generate --type voice` (needs `npx hyperframes auth login`)
//   kokoro   local Kokoro via `hyperframes tts` (English only; HYPERFRAMES_PYTHON → a python with kokoro-onnx)
//   parler   AI4Bharat Indic Parler-TTS, local (Apache 2.0). A voice is "<Speaker>|<style>": the speaker is one of the
//            model's named voices (Malayalam: Anjali, Anju, Harish), the style a delivery from PARLER_STYLES. Needs the
//            cache venv (<cache>/parler-venv: parler-tts, torch, soundfile from PyPI); lines are voiced in one batch.
//   file     a human recording, split at its pauses (live-action/src/voice.mjs voiceBreaks) into one clip per line
// Every clip gets the same post-processing (trim the silence at both ends, loudness to -16 LUFS, 48 kHz mono WAV),
// so engines compare fairly and lines sit at one level. Cached in <cache>/voice by engine, voice, language and text.
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import crypto from "node:crypto";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { voiceBreaks } from "../../live-action/src/voice.mjs";

const HF = "hyperframes@0.8.229";
const POST_VERSION = 1; // bump when the post-processing changes (invalidates the cache)
const POST = "silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.04,areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.08,areverse,loudnorm=I=-16:TP=-1.5:LRA=9";
export const ENGINES = ["edge", "gtts", "parler", "heygen", "kokoro", "file"];
export const DEFAULT_VOICES = {
  edge: { ml: "ml-IN-MidhunNeural", en: "en-US-AndrewNeural" },
  gtts: { ml: "ml", en: "en" },
  parler: { ml: "Harish|clear", en: "Thoma|clear" },
  kokoro: { en: "am_adam" },
  heygen: {},
};

// Indic Parler-TTS is steered by a description of the voice; the style picks its pace and tone.
export const PARLER_STYLES = {
  clear: "speaks at a moderate pace with a clear, friendly and slightly expressive tone",
  lively: "speaks at a slightly fast pace with a lively, cheerful and very expressive tone",
  calm: "speaks at a slightly slow pace with a calm, warm and confident tone",
};
const parlerDescription = (voice) => {
  const [speaker, style = "clear"] = voice.split("|");
  if (!PARLER_STYLES[style]) throw new Error(`parler style "${style}": one of ${Object.keys(PARLER_STYLES).join(", ")}`);
  return `${speaker} ${PARLER_STYLES[style]}. The recording is of very high quality, with the speaker's voice sounding clear and very close up, and no background noise.`;
};
const TOOLS = path.join(path.dirname(fileURLToPath(import.meta.url)), "tools");

const probe = (f) => Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f], { encoding: "utf8" }));
const r3 = (v) => Math.round(v * 1000) / 1000;

/** "edge" | "edge:<voice>" | "heygen:<id>" | "kokoro[:<voice>]" | "file:<path>" → { engine, voice, path } */
export function parseVoice(flag, spec, lang) {
  const [engine, ...rest] = String(flag).split(":"), arg = rest.join(":");
  if (!ENGINES.includes(engine)) throw new Error(`--voice: one of ${ENGINES.join(", ")} (got "${flag}")`);
  if (engine === "file") { if (!arg) throw new Error("--voice=file:<recording.wav>"); return { engine, voice: path.basename(arg), path: path.resolve(arg) }; }
  const voice = arg || spec?.voices?.[engine]?.[lang] || DEFAULT_VOICES[engine]?.[lang];
  if (!voice) throw new Error(`no ${engine} voice for "${lang}": pass --voice=${engine}:<voice> or set voices.${engine}.${lang} in the spec`);
  if (engine === "kokoro" && lang !== "en") throw new Error("kokoro speaks English only (no Malayalam voice)");
  return { engine, voice };
}

export const voiceKey = ({ engine, voice, lang, text }) =>
  crypto.createHash("sha1").update(JSON.stringify([engine, voice, lang, text.trim(), POST_VERSION])).digest("hex").slice(0, 16);

function post(raw, out) {
  execFileSync("ffmpeg", ["-v", "error", "-y", "-i", raw, "-af", POST, "-ar", "48000", "-ac", "1", "-c:a", "pcm_s16le", out]);
}

function synthRaw({ engine, voice, lang, text }, raw) {
  if (engine === "edge") {
    // uvx runs edge-tts in its own throwaway environment (no pip install); python3 -m edge_tts if uvx is missing.
    // A voice may carry prosody: "ml-IN-SobhanaNeural|rate=-8%|pitch=+6Hz" (edge-tts --rate/--pitch/--volume).
    const [name, ...tune] = voice.split("|");
    const args = ["--voice", name, ...tune.flatMap((t) => { const [k, val] = t.split("="); return [`--${k}=${val}`]; }), "--text", text, "--write-media", raw];
    try { execFileSync("uvx", ["--from", "edge-tts", "edge-tts", ...args], { stdio: ["ignore", "ignore", "pipe"] }); }
    catch (e) { if (e.code !== "ENOENT") throw new Error(`edge-tts: ${String(e.stderr ?? e.message).trim().split("\n").pop()}`); execFileSync("python3", ["-m", "edge_tts", ...args], { stdio: ["ignore", "ignore", "pipe"] }); }
  } else if (engine === "gtts") {
    try { execFileSync("uvx", ["--from", "gTTS", "gtts-cli", text, "--lang", voice, "--output", raw], { stdio: ["ignore", "ignore", "pipe"] }); }
    catch (e) { throw new Error(`gtts: ${String(e.stderr ?? e.message).trim().split("\n").pop()}`); }
  } else if (engine === "kokoro") {
    const txt = path.join(os.tmpdir(), `mfk-kokoro-${process.pid}.txt`); fs.writeFileSync(txt, text);
    try { execFileSync("npx", ["--yes", HF, "tts", txt, "--voice", voice, "--output", raw], { stdio: ["ignore", "ignore", "pipe"] }); }
    catch (e) { throw new Error(`kokoro: ${String(e.stderr ?? e.message).trim().split("\n").pop()}`); }
    finally { fs.rmSync(txt, { force: true }); }
  } else if (engine === "heygen") {
    try { execFileSync("npx", ["--yes", HF, "media-use", "generate", "--type", "voice", "--script", text, "--voice", voice, "--out", raw], { stdio: ["ignore", "ignore", "pipe"] }); }
    catch (e) { throw new Error(`heygen: ${String(e.stderr ?? e.message).trim().split("\n").pop()}`); }
  } else throw new Error(`synthRaw: ${engine}`);
  if (!fs.existsSync(raw) || fs.statSync(raw).size < 1000) throw new Error(`${engine}: no audio written for "${text}"`);
}

function paths({ engine, voice, lang, text, cache }) {
  const dir = path.join(cache, "voice", engine, voice.replace(/[^\w.%+-]/g, "_")); fs.mkdirSync(dir, { recursive: true });
  const key = voiceKey({ engine, voice, lang, text });
  return { wav: path.join(dir, `${key}.wav`), meta: path.join(dir, `${key}.json`), raw: path.join(dir, `${key}.raw.${["kokoro", "parler"].includes(engine) ? "wav" : "mp3"}`) };
}

/** Parler loads a large model, so every line still to voice goes through it in one run. items: [{ voice, lang, text }] */
export function prewarm(engine, items, cache) {
  if (engine !== "parler") return;
  const py = process.env.MFK_PARLER_PYTHON || path.join(cache, "parler-venv/bin/python");
  if (!fs.existsSync(py)) throw new Error(`parler: no python at ${py} (create the venv: uv venv ${path.join(cache, "parler-venv")} && uv pip install parler-tts torch soundfile)`);
  const jobs = items.map((it) => ({ ...paths({ engine, ...it, cache }), text: it.text, description: parlerDescription(it.voice), seed: 7 }))
    .filter((j) => !fs.existsSync(j.wav) && !fs.existsSync(j.raw)).map((j) => ({ text: j.text, description: j.description, out: j.raw, seed: j.seed }));
  if (!jobs.length) return;
  const file = path.join(cache, "voice", "parler", `jobs-${process.pid}.json`);
  fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, JSON.stringify(jobs));
  try { execFileSync(py, [path.join(TOOLS, "parler.py"), file], { stdio: ["ignore", "inherit", "pipe"], maxBuffer: 1 << 26 }); }
  catch (e) { throw new Error(`parler: ${String(e.stderr ?? e.message).trim().split("\n").slice(-2).join(" ")}`); }
  finally { fs.rmSync(file, { force: true }); }
}

/** One line → { wav, dur, cached }. */
export async function synthLine({ engine, voice, lang, text, cache, fresh = false }) {
  const { wav, meta, raw } = paths({ engine, voice, lang, text, cache });
  if (!fresh && fs.existsSync(wav) && fs.existsSync(meta)) return { wav, dur: JSON.parse(fs.readFileSync(meta, "utf8")).dur, cached: true };
  if (engine === "parler" && !fs.existsSync(raw)) prewarm(engine, [{ voice, lang, text }], cache);
  for (let k = 0; engine !== "parler"; k++) {
    try { synthRaw({ engine, voice, lang, text }, raw); break; }
    catch (e) { if (k >= 2 || !["edge", "gtts"].includes(engine)) throw e; await new Promise((ok) => setTimeout(ok, 2000 * (k + 1))); }
  }
  post(raw, wav);
  const dur = r3(probe(wav));
  fs.writeFileSync(meta, JSON.stringify({ engine, voice, lang, text, dur, made: new Date().toISOString() }, null, 2));
  return { wav, dur, cached: false };
}

/** A human recording → one clip per line, cut at its pauses. `table` [{start, end}] (seconds) overrides detection. */
export function splitRecording(file, lines, cache, { table } = {}) {
  let spans = table;
  if (!spans) {
    const { cards } = voiceBreaks(file, { max: 30 });
    spans = cards.map((c) => ({ start: c.start, end: c.end }));
  }
  if (spans.length !== lines.length) {
    const list = spans.map((s, i) => `  ${i + 1}. ${s.start.toFixed(2)}–${s.end.toFixed(2)}`).join("\n");
    throw new Error(`the recording has ${spans.length} phrases, the script ${lines.length} lines. Pause clearly between lines, or set "recordingLines": [{ "start", "end" }, …] in the spec. Phrases found:\n${list}`);
  }
  const src = crypto.createHash("sha1").update(fs.readFileSync(file)).digest("hex").slice(0, 10);
  const dir = path.join(cache, "voice", "file", src); fs.mkdirSync(dir, { recursive: true });
  return lines.map((l, i) => {
    const s = spans[i], cut = path.join(dir, `${i + 1}.raw.wav`), wav = path.join(dir, `${i + 1}.wav`);
    execFileSync("ffmpeg", ["-v", "error", "-y", "-ss", String(Math.max(0, s.start - 0.08)), "-to", String(s.end + 0.12), "-i", file, cut]);
    post(cut, wav);
    return { ...l, wav, dur: r3(probe(wav)) };
  });
}

/** Voices every line: [{ id, say, … }] → the same with { wav, dur }. */
export async function voiceLines({ engine, voice, path: file, lang, lines, cache, table, log = console.log }) {
  if (engine === "file") return splitRecording(file, lines, cache, { table });
  prewarm(engine, lines.map((l) => ({ voice, lang, text: l.say })), cache);
  const out = [];
  for (const l of lines) {
    const r = await synthLine({ engine, voice, lang, text: l.say, cache });
    log(`voice ${l.id} ${r.dur.toFixed(2)} s${r.cached ? " (cached)" : ""}  ${l.say}`);
    out.push({ ...l, wav: r.wav, dur: r.dur });
  }
  return out;
}
