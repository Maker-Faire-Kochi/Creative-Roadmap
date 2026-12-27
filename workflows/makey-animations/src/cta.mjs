// node src/cta.mjs <slug> [--frames-only] [--silent]
// A CTA end card in the fusion look from content/<slug>.json: 1080×1920, the spec's seconds at 30 fps. The headline
// slams in, Makey arrives with the spec's move and lands on the letters, the burst pops, the text block and the QR pop
// in, sparkles twinkle. Sound: SFX from the machine config's sfxDir on the move's beats (--silent, or no sfxDir, for none).
// Writes MFK_OUT, else <outputRoot>/makey-animations/<slug>/: frames/, <slug>.mp4 (H.264 + AAC), <slug>-last.png,
// qa.json (the QR decoded from the last frame). Exits 1 if the QR doesn't read back the spec's url.
import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url"; import { execFileSync } from "node:child_process";
import { ROOT, SRC, FUSION, MOVES, out, req, sfxDir, rel } from "./paths.mjs";
import { ff } from "./encode.mjs";
const { launch, route } = await import(pathToFileURL(path.join(FUSION, "src/browser.mjs")).href);
const QR = req("qrcode"), jsQR = req("jsqr");
const args = process.argv.slice(2), flags = Object.fromEntries(args.filter((a) => a.startsWith("--")).map((a) => { const [k, v = true] = a.slice(2).split("="); return [k, v]; }));
const [slug] = args.filter((a) => !a.startsWith("--")), specs = fs.readdirSync(path.join(ROOT, "content")).filter((f) => f.endsWith(".json")).map((f) => f.slice(0, -5));
if (!specs.includes(slug)) { console.error(`usage: node src/cta.mjs <slug> [--frames-only] [--silent]   specs: ${specs.join(", ")}`); process.exit(2); }
const spec = JSON.parse(fs.readFileSync(path.join(ROOT, "content", `${slug}.json`), "utf8"));
if (spec.slug !== slug) { console.error(`content/${slug}.json: slug is "${spec.slug}"`); process.exit(2); }
if (!fs.existsSync(path.join(MOVES, `${spec.move}.js`))) { console.error(`content/${slug}.json: no move "${spec.move}" in src/moves/`); process.exit(2); }
const fps = spec.fps || 30, OUT = out(slug), FR = path.join(OUT, "frames"); fs.rmSync(FR, { recursive: true, force: true }); fs.mkdirSync(FR, { recursive: true });
spec.qrSVG = await QR.toString(spec.url, { type: "svg", margin: 4, errorCorrectionLevel: "M", color: { dark: "#1b1b1b", light: "#ffffff" } });

const b = await launch(), page = await b.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
page.on("pageerror", (e) => console.error("page error:", e.message)); page.on("console", (msg) => msg.type() === "error" && console.error(msg.text()));
await route(page, { "/anim/": SRC }); await page.goto("http://mfk.local/");
const info = await page.evaluate(async ({ spec, fps }) => {
  const m = await import("/src/makey/makeyMake.js"), mv = await import(`/anim/moves/${spec.move}.js`), card = await import("/anim/card.js");
  const c = await card.setup(spec, { m, mv, fps }); window.__frame = c.frame; return { N: c.N, events: c.events, head: c.head, land: c.land };
}, { spec, fps });
const card = page.locator("#card");
for (let f = 0; f < info.N; f++) { await page.evaluate((f) => window.__frame(f), f); await card.screenshot({ path: path.join(FR, `f${String(f).padStart(4, "0")}.png`) }); }
await b.close();
console.log(`${info.N} frames → ${rel(FR)}  (lands at ${info.events.land.toFixed(2)} s, feet at ${info.land.map(Math.round).join(", ")})`);

// QR: decode the last frame
const last = path.join(FR, `f${String(info.N - 1).padStart(4, "0")}.png`), lastCopy = path.join(OUT, `${slug}-last.png`); fs.copyFileSync(last, lastCopy);
const raw = execFileSync("ffmpeg", ["-v", "error", "-i", last, "-f", "rawvideo", "-pix_fmt", "rgba", "-"], { maxBuffer: 64 << 20 });
const got = jsQR(new Uint8ClampedArray(raw.buffer, raw.byteOffset, raw.length), 1080, 1920)?.data || null;
fs.writeFileSync(path.join(OUT, "qa.json"), JSON.stringify({ slug, url: spec.url, qr: got, qrOk: got === spec.url, events: info.events }, null, 2) + "\n");
console.log(`QR ${got === spec.url ? "ok" : "FAILED: " + got}`);
if (flags["frames-only"]) process.exit(got === spec.url ? 0 : 1);

// sound on the beats, then the MP4
const dir = flags.silent ? null : sfxDir(), cues = (spec.sfx || []).map((c) => ({ ...c, t: (typeof c.at === "number" ? c.at : info.events[c.at]) + (c.offset || 0) })).filter((c) => Number.isFinite(c.t));
const vid = ["-framerate", String(fps), "-i", path.join(FR, "f%04d.png")], mp4 = path.join(OUT, `${slug}.mp4`), V = ["-vf", "scale=out_color_matrix=bt709:out_range=tv", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "17", "-preset", "slow", "-r", String(fps)];
if (dir && cues.length) {
  for (const c of cues) if (!fs.existsSync(path.join(dir, c.file))) { console.error(`sfx "${c.file}" not found in the configured sfxDir`); process.exit(2); }
  const ins = cues.flatMap((c) => ["-i", path.join(dir, c.file)]), fil = cues.map((c, i) => `[${i + 1}:a]aresample=48000,adelay=${Math.round(c.t * 1000)}|${Math.round(c.t * 1000)},volume=${c.vol ?? 0.5}[a${i}]`).join(";");
  ff([...vid, ...ins, "-filter_complex", `${fil};${cues.map((_, i) => `[a${i}]`).join("")}amix=inputs=${cues.length}:normalize=0,apad,atrim=0:${spec.seconds}[aout]`, "-map", "0:v", "-map", "[aout]", ...V, "-c:a", "aac", "-b:a", "192k", "-t", String(spec.seconds), mp4]); // the sound is padded to the card's full length
} else { if (!flags.silent) console.log("no sfxDir configured: silent MP4"); ff([...vid, ...V, mp4]); }
console.log(`→ ${rel(mp4)}\n→ ${rel(lastCopy)}`);
if (got !== spec.url) process.exit(1);
