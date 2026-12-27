// node src/dimension/reel.mjs [dimension-shift] [--at=0.5,3.5,…] [--silent]
// The dimension-shift reel (exploratory track, 2026-12-22): see reel.js for the storyboard. 1080×1920 at the spec's fps.
// --at renders only those seconds as PNG stills (a contact sheet), for review. Otherwise: frames/, <slug>.mp4 (H.264 +
// AAC; the spec's cues: `file` from the machine config's sfxDir in the comic world, `chip` from ../chip.mjs in the pixel world), <slug>-last.png, a contact sheet and qa.json (the QR
// decoded from the last frame; exits 1 if it doesn't read the spec's url).
// Output: MFK_OUT, else <outputRoot>/make-with-makey-8bit/<slug>/.
import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url"; import { execFileSync } from "node:child_process";
import { ROOT, SRC, FUSION, ANIM, out, req, sfxDir, kitDir, rel } from "../paths.mjs";
const ff = (a) => execFileSync("ffmpeg", ["-v", "error", "-y", ...a], { stdio: ["ignore", "inherit", "inherit"] });
const { launch, route } = await import(pathToFileURL(path.join(FUSION, "src/browser.mjs")).href);
import { chipTrack } from "../chip.mjs";
const QR = req("qrcode"), jsQR = req("jsqr");
const args = process.argv.slice(2), flags = Object.fromEntries(args.filter((a) => a.startsWith("--")).map((a) => { const [k, v = true] = a.slice(2).split("="); return [k, v]; }));
const slug = args.find((a) => !a.startsWith("--")) || "dimension-shift";
const spec = JSON.parse(fs.readFileSync(path.join(ROOT, "content", `${slug}.json`), "utf8")), from = JSON.parse(fs.readFileSync(path.join(ROOT, "content", `${spec.card.spec}.json`), "utf8")), found = from.posters.find((p) => p.id === spec.card.poster), fps = spec.fps || 30, OUT = out(slug);
if (!found) { console.error(`content/${spec.card.spec}.json has no poster "${spec.card.poster}"`); process.exit(2); }
spec.cardPoster = { ...from.words, ...found, ...spec.card.makey }; spec.url = spec.cardPoster.url; // the end card's words and QR come from its own spec
const qm = QR.create(spec.url, { errorCorrectionLevel: "M" }).modules, qr = Array.from({ length: qm.size }, (_, y) => Array.from({ length: qm.size }, (_, x) => !!qm.get(y, x))), KIT = kitDir(spec.kit);

const close = (b) => Promise.race([b.close(), new Promise((ok) => setTimeout(ok, 5000))]); // a hung close never blocks the encode
let b, page, info = { N: Math.round(spec.seconds * fps) };
if (!flags["encode-only"]) { b = await launch(); page = await b.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
page.on("pageerror", (e) => console.error("page error:", e.message)); page.on("console", (m) => m.type() === "error" && console.error(m.text()));
await route(page, { "/anim/": ANIM, "/px/": SRC, "/kit/": KIT }); await page.goto("http://mfk.local/");
info = await page.evaluate(async ({ spec, qr, fps }) => {
  const m = await import("/src/makey/makeyMake.js"), reel = await import("/px/dimension/reel.js");
  const c = await reel.setup(spec, { m, qr, fps }); window.__frame = c.frame; return { N: c.N };
}, { spec, qr, fps }); }
const card = page?.locator("#card"), shot = async (f, file) => { await page.evaluate((f) => window.__frame(f), f); await card.screenshot({ path: file }); };

if (flags.at) {
  const dir = path.join(OUT, "stills"); fs.mkdirSync(dir, { recursive: true }); const made = [];
  for (const s of String(flags.at).split(",").map(Number)) { const f = path.join(dir, `t${s.toFixed(2)}.png`); await shot(Math.round(s * fps), f); made.push(f); }
  await close(b); execFileSync("magick", ["montage", ...made, "-tile", `${Math.min(6, made.length)}x`, "-geometry", "360x640+6+6", "-background", "#222", path.join(dir, "sheet.png")]);
  console.log(`→ ${rel(path.join(dir, "sheet.png"))}`); process.exit(0);
}
const FR = path.join(OUT, "frames"); // deleted after the encode; --keep-frames keeps them for --encode-only
if (!flags["encode-only"]) { fs.rmSync(FR, { recursive: true, force: true }); fs.mkdirSync(FR, { recursive: true });
  for (let f = 0; f < info.N; f++) { await shot(f, path.join(FR, `f${String(f).padStart(4, "0")}.png`)); if (f % 60 === 0) console.log(`frame ${f}/${info.N}`); }
  await close(b); }
console.log("frames done");
const last = path.join(FR, `f${String(info.N - 1).padStart(4, "0")}.png`), lastCopy = path.join(OUT, `${slug}-last.png`); fs.copyFileSync(last, lastCopy);
const raw = execFileSync("ffmpeg", ["-v", "error", "-i", last, "-f", "rawvideo", "-pix_fmt", "rgba", "-"], { maxBuffer: 64 << 20 });
const got = jsQR(new Uint8ClampedArray(raw.buffer, raw.byteOffset, raw.length), 1080, 1920)?.data || null;
fs.writeFileSync(path.join(OUT, "qa.json"), JSON.stringify({ slug, url: spec.url, qr: got, qrOk: got === spec.url }, null, 2) + "\n");
console.log(`QR ${got === spec.url ? "ok" : "FAILED: " + got}`);
const sheet = [0.6, 2.0, 3.0, 3.6, 4.7, 5.8, 6.6, 7.0, 7.4, 7.8, 8.3, 9.3, 9.9, 10.8, 11.15, 11.5, 11.9, 12.6, 15.9].map((s) => path.join(FR, `f${String(Math.min(info.N - 1, Math.round(s * fps))).padStart(4, "0")}.png`));
execFileSync("magick", ["montage", ...sheet, "-tile", "6x", "-geometry", "360x640+6+6", "-background", "#222", path.join(OUT, `${slug}-sheet.png`)]);
const dir = flags.silent ? null : sfxDir(), chips = flags.silent ? [] : (spec.sfx || []).filter((c) => c.chip), cues = (dir ? spec.sfx || [] : []).filter((c) => c.file).map((c) => ({ ...c, src: path.join(dir || "", c.file) }));
if (!flags.silent && spec.music && !flags["no-music"]) { // the original synthesised score (score.mjs) under the SFX
  const wav = path.join(OUT, "score.wav"); execFileSync("node", [path.join(SRC, "dimension/score.mjs"), wav, String(spec.seconds)], { stdio: "inherit" });
  cues.unshift({ file: "score.wav", src: wav, at: 0, vol: spec.music.vol ?? 0.5, filter: "lowpass=f=6000" }); }
if (chips.length) { const wav = path.join(OUT, "chip.wav"); chipTrack(chips, spec.seconds, wav); cues.push({ file: "chip.wav", src: wav, at: 0, vol: 1 }); }
const vid = ["-framerate", String(fps), "-i", path.join(FR, "f%04d.png")], mp4 = path.join(OUT, `${slug}.mp4`), V = ["-vf", "scale=out_color_matrix=bt709:out_range=tv,setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "17", "-preset", "slow", "-r", String(fps)];
if (cues.length) {
  for (const c of cues) if (!fs.existsSync(c.src)) { console.error(`sfx "${c.file}" not found in the configured sfxDir`); process.exit(2); }
  const ins = cues.flatMap((c) => ["-i", c.src]);
  const fil = cues.map((c, i) => `[${i + 1}:a]aresample=48000${c.filter ? "," + c.filter : ""}${c.trim ? `,atrim=0:${c.trim},afade=t=out:st=${Math.max(0, c.trim - 0.25)}:d=0.25` : ""},adelay=${Math.round(c.at * 1000)}|${Math.round(c.at * 1000)},volume=${c.vol ?? 0.5}[a${i}]`).join(";");
  ff([...vid, ...ins, "-filter_complex", `${fil};${cues.map((_, i) => `[a${i}]`).join("")}amix=inputs=${cues.length}:normalize=0,alimiter=limit=0.9,apad,atrim=0:${spec.seconds}[aout]`, "-map", "0:v", "-map", "[aout]", ...V, "-c:a", "aac", "-b:a", "192k", "-t", String(spec.seconds), mp4]);
} else ff([...vid, ...V, mp4]);
console.log(`→ ${rel(mp4)}\n→ ${rel(lastCopy)}\n→ ${rel(path.join(OUT, `${slug}-sheet.png`))}`);
if (!flags["keep-frames"] && !flags["encode-only"]) fs.rmSync(FR, { recursive: true, force: true });
if (got !== spec.url) process.exit(1);
process.exit(0); // a lingering browser handle must not keep the script alive after the encode
