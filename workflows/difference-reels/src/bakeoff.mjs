// The voice bake-off: the same lines through every engine and voice, on one page to listen and pick.
// Lines: the first pair's question and first definition, and the last pair's last definition (the Maker Faire line).
// Malayalam is voiced twice per voice: the on-screen text (English maker words in Latin, as the carousels write them)
// and the spec's `speak` spelling (those words in Malayalam script), to hear which the engine pronounces better.
// usage: node src/bakeoff.mjs <slug> [--heygen-ml=<voice id>] [--heygen-en=<voice id>]
//        → output/difference-reels/_bakeoff/<slug>/index.html (open it in a browser)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { synthLine, prewarm } from "./voice.mjs";
import { outDir, cacheDir } from "../../../config/mfk.mjs";

const PKG = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const REPO = path.resolve(PKG, "../..");
const args = process.argv.slice(2);
const slug = args.find((a) => !a.startsWith("--")) ?? "event-types";
const opt = (k) => args.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const spec = JSON.parse(fs.readFileSync(path.join(PKG, "content", `${slug}.json`), "utf8"));
const CACHE = path.resolve(REPO, process.env.MFK_CACHE || cacheDir("difference-reels", "_cache"));
const OUT = outDir("difference-reels", "_bakeoff", slug);
fs.mkdirSync(path.join(OUT, "audio"), { recursive: true });
if (!process.env.HYPERFRAMES_PYTHON) {
  const py = path.join(CACHE, "kokoro-venv/bin/python");
  if (fs.existsSync(py)) process.env.HYPERFRAMES_PYTHON = py;
}

const first = spec.pairs[0], last = spec.pairs[spec.pairs.length - 1];
const pick = (pair, role, lang, speak) => (speak && pair.speak?.[lang]?.[role]) || pair.lines[lang][role];
const LINES = (lang, speak) => [
  { id: "question", text: pick(first, "question", lang, speak) },
  { id: "define", text: pick(first, "defineX", lang, speak) },
  { id: "makerfaire", text: pick(last, "defineY", lang, speak) },
];
// Tunings for the Microsoft Malayalam voices (edge-tts prosody on the voice name).
const TUNES = [
  ["", "as is"], ["|rate=-10%", "slower"], ["|rate=+10%", "faster"], ["|pitch=-6Hz", "deeper"],
  ["|pitch=+6Hz", "brighter"], ["|rate=+8%|pitch=+4Hz", "lively: faster and brighter"], ["|rate=-6%|pitch=-4Hz", "calm: slower and deeper"],
];
const PARLER = ["Anjali", "Anju", "Harish"].flatMap((sp) => ["clear", "lively", "calm"].map((st) => ({ lang: "ml", engine: "parler", voice: `${sp}|${st}`, speak: true, group: "AI4Bharat Indic Parler-TTS (local, open source)", note: `${sp}, ${st}` })));
const CANDIDATES = [
  ...["Midhun", "Sobhana"].flatMap((n) => TUNES.map(([t, note]) => ({ lang: "ml", engine: "edge", voice: `ml-IN-${n}Neural${t}`, speak: true, group: `Microsoft ${n} (native Malayalam, ${n === "Midhun" ? "male" : "female"})`, note }))),
  ...["Midhun", "Sobhana"].map((n) => ({ lang: "ml", engine: "edge", voice: `ml-IN-${n}Neural`, speak: false, group: "Microsoft, reading the on-screen text (English words in Latin)", note: n })),
  ...["Andrew", "Brian", "Ava", "Emma"].map((n) => ({ lang: "ml", engine: "edge", voice: `en-US-${n}MultilingualNeural`, speak: true, group: "Microsoft multilingual (US voices reading Malayalam)", note: n })),
  ...PARLER,
  { lang: "ml", engine: "gtts", voice: "ml", speak: true, group: "Google Translate", note: "Malayalam-script spelling" },
  { lang: "ml", engine: "gtts", voice: "ml", speak: false, group: "Google Translate", note: "on-screen text" },
  { lang: "ml", engine: "heygen", voice: opt("heygen-ml") ?? spec.voices?.heygen?.ml, speak: true, group: "HeyGen", note: "Malayalam-script spelling" },
  { lang: "en", engine: "edge", voice: "en-US-AndrewNeural", group: "Microsoft", note: "US, warm (default)" },
  { lang: "en", engine: "edge", voice: "en-US-BrianNeural", group: "Microsoft", note: "US, casual" },
  { lang: "en", engine: "edge", voice: "en-US-AvaNeural", group: "Microsoft", note: "US, expressive" },
  { lang: "en", engine: "edge", voice: "en-US-EmmaNeural", group: "Microsoft", note: "US, cheerful" },
  { lang: "en", engine: "edge", voice: "en-GB-RyanNeural", group: "Microsoft", note: "UK" },
  { lang: "en", engine: "edge", voice: "en-GB-SoniaNeural", group: "Microsoft", note: "UK" },
  { lang: "en", engine: "kokoro", voice: "am_adam", group: "Kokoro (local)" },
  { lang: "en", engine: "kokoro", voice: "af_heart", group: "Kokoro (local)" },
  { lang: "en", engine: "heygen", voice: opt("heygen-en") ?? spec.voices?.heygen?.en, group: "HeyGen" },
];
// Parler loads a large model: voice all its lines in one run first (a failure is reported on each Parler row).
let parlerError = null;
try { prewarm("parler", PARLER.flatMap((c) => LINES(c.lang, c.speak).map((l) => ({ voice: c.voice, lang: c.lang, text: l.text }))), CACHE); }
catch (e) { parlerError = String(e.message).split("\n")[0]; }

const rows = [];
for (const c of CANDIDATES) {
  const name = `${c.lang}-${c.engine}-${(c.voice ?? "none").replace(/[|=%+]/g, "_")}${c.lang === "ml" ? (c.speak ? "-script" : "-screen") : ""}`;
  const row = { ...c, name, clips: [], error: null };
  if (c.engine === "parler" && parlerError) row.error = parlerError;
  else if (!c.voice) row.error = c.engine === "heygen" ? "No voice id: sign in (npx hyperframes auth login), list voices, then pass --heygen-" + c.lang + "=<id>." : "no voice";
  else for (const l of LINES(c.lang, c.speak)) {
    try {
      const r = await synthLine({ engine: c.engine, voice: c.voice, lang: c.lang, text: l.text, cache: CACHE });
      const file = `audio/${name}-${l.id}.wav`;
      fs.copyFileSync(r.wav, path.join(OUT, file));
      row.clips.push({ ...l, file, dur: r.dur });
    } catch (e) { row.error = String(e.message).split("\n")[0]; break; }
  }
  console.log(`${name}: ${row.error ?? row.clips.map((x) => `${x.dur.toFixed(2)} s`).join(", ")}`);
  rows.push(row);
}

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
const table = (lang) => rows.filter((r) => r.lang === lang).map((r, i, all) => `${r.group && r.group !== all[i - 1]?.group ? `<tr class="group"><td colspan="4">${esc(r.group)}</td></tr>` : ""}<tr><th>${esc(r.note ?? r.engine)}<br><small>${esc(r.engine)} · ${esc(r.voice ?? "")}</small></th>${
  r.error ? `<td colspan="3" class="err">${esc(r.error)}</td>` : r.clips.map((x) => `<td><audio controls preload="none" src="${x.file}"></audio><small>${x.dur.toFixed(2)} s · ${esc(x.text)}</small></td>`).join("")}</tr>`).join("\n");
fs.writeFileSync(path.join(OUT, "index.html"), `<!doctype html><meta charset="utf-8"><title>Voice bake-off</title>
<style>body{font:15px/1.4 system-ui;margin:24px;background:#f6f6f3;color:#222}table{border-collapse:collapse;margin-bottom:32px}th,td{border:1px solid #ccc;padding:8px;vertical-align:top;text-align:left}td small{display:block;max-width:300px}audio{width:300px}.err{color:#b00}tr.group td{background:#222;color:#fff;font-weight:600}h1{font-size:20px}</style>
<h1>Voice bake-off: ${esc(spec.title)}</h1>
<p>Every clip is trimmed and loudness-matched (−16 LUFS), so differences are the voice, not the level. Pick one engine and voice per language.</p>
<h2>Malayalam</h2><table><tr><th>Engine / voice</th><th>Question</th><th>Seminar line</th><th>Maker Faire line</th></tr>${table("ml")}</table>
<h2>English</h2><table><tr><th>Engine / voice</th><th>Question</th><th>Seminar line</th><th>Maker Faire line</th></tr>${table("en")}</table>
`);
console.log(`bake-off: ${path.relative(REPO, path.join(OUT, "index.html"))}`);
