// node workflows/make-with-makey-8bit/src/build.mjs <slug> [--only=<poster id>[,…]] [--formats=post,story] [--film] [--at=<s>[,…]]
// The 8-bit dimension's posters from content/<slug>.json, the single source of their words: post (1080×1350) and story
// (1080×1920), saved at 2×. --film also renders the motion story (1080×1920, 8 s, MP4 with SFX from the machine config's
// sfxDir); --at saves only those seconds of it as stills. Every QR is decoded back from the saved picture.
// Writes, under MFK_OUT (else <outputRoot>/make-with-makey-8bit/<slug>): <id>-post.png, <id>-story.png,
// <id>-motion-story.mp4, <slug>-sheet.png and qa.json. Exit 0 all well; 1 a QR failed; 2 a usage error.
// A spec with `kind: "reel"` (dimension-shift) is built by dimension/reel.mjs instead.
import fs from "node:fs"; import path from "node:path"; import { execFileSync, spawn } from "node:child_process";
import { SRC, CONTENT, ANIM, FUSION, REPO, req, out, kitDir, sfxDir, rel } from "./paths.mjs";
import { launch, route } from "../../make-with-makey-fusion/src/browser.mjs";
const QR = req("qrcode"), jsQR = req("jsqr"), USAGE = "usage: node workflows/make-with-makey-8bit/src/build.mjs <slug> [--only=<ids>] [--formats=post,story] [--film] [--at=<seconds,…>]";
const usage = (m) => { if (m) console.error(m); console.error(USAGE); process.exit(2); };
const flags = {}, pos = []; for (const a of process.argv.slice(2)) { if (!a.startsWith("--")) { pos.push(a); continue; } const [k, v] = a.slice(2).split("="); if (!["only", "formats", "film", "at"].includes(k) || (k === "film") === (v !== undefined) || v === "") usage(`unknown or empty option: ${a}`); flags[k] = v ?? true; }
const specs = fs.readdirSync(CONTENT).filter((f) => f.endsWith(".json")).map((f) => f.slice(0, -5)); if (pos.length !== 1 || !specs.includes(pos[0])) usage(`one slug, please (specs: ${specs.join(", ")})`);
const [slug] = pos, spec = JSON.parse(fs.readFileSync(path.join(CONTENT, `${slug}.json`), "utf8")); if (spec.slug !== slug) usage(`content/${slug}.json: slug is "${spec.slug}"`);
if (spec.kind === "reel") usage(`"${slug}" is a reel: node workflows/make-with-makey-8bit/src/dimension/reel.mjs ${slug}`);
const only = flags.only?.split(","), posters = spec.posters.filter((p) => !only || only.includes(p.id)), formats = (flags.formats || "post,story").split(","); if (only && posters.length !== only.length) usage(`posters in ${slug}: ${spec.posters.map((p) => p.id).join(", ")}`); if (formats.some((f) => !["post", "story"].includes(f))) usage("formats: post, story");
const KIT = kitDir(spec.kit), OUT = out(slug), qa = [], sheet = []; fs.mkdirSync(OUT, { recursive: true });
const mods = (url) => { const m = QR.create(url, { errorCorrectionLevel: "M" }).modules; return Array.from({ length: m.size }, (_, y) => Array.from({ length: m.size }, (_, x) => !!m.get(y, x))); };
const read = (file, w, h) => { const raw = execFileSync("ffmpeg", ["-v", "error", "-i", file, "-vf", `scale=${w}:${h}`, "-f", "rawvideo", "-pix_fmt", "rgba", "-"], { maxBuffer: 64 << 20 }); return jsQR(new Uint8ClampedArray(raw.buffer, raw.byteOffset, raw.length), w, h)?.data || null; };
const b = await launch();
const open = async (p, fmt, dpr) => { const H = fmt === "story" ? 1920 : 1350, pg = await b.newPage({ viewport: { width: 1080, height: H }, deviceScaleFactor: 1 }); pg.on("pageerror", (e) => console.error("page error:", e.message));
  await route(pg, { "/kit/": KIT, "/px/": SRC, "/anim/": ANIM }); await pg.goto("http://mfk.local/"); const o = { ...spec.words, ...p }; if (o.qr === false) o.urlShown = o.urlShown || "";
  await pg.evaluate(async (a) => { const m = await import("/px/poster.js"), { villain } = await import("/px/dimension/costume.js"); const c = await m.setup(a.o, { fmt: a.fmt, dpr: a.dpr, qr: a.qr, VC: villain(a.pal) }); window.__c = c; window.__png = (t) => { c.frame(t); return c.P.cv.toDataURL("image/png"); }; }, { o, fmt, dpr, qr: o.qr === false ? null : mods(o.url), pal: spec.villainPalette });
  return { pg, H, o, shot: async (t) => Buffer.from((await pg.evaluate((t) => window.__png(t), t)).split(",")[1], "base64") }; };
const check = (id, file, H, o) => { if (o.qr === false) return; const got = read(file, 1080, H); qa.push({ id, qr: got, ok: got === o.url }); console.log(`${got === o.url ? "QR ok     " : "QR FAILED "} ${id}`); };
const jobs = flags.at ? [] : posters.flatMap((p) => formats.map((fmt) => [p, fmt])); sheet.push(...jobs.map(([p, fmt]) => path.join(OUT, `${p.id}-${fmt}.png`)));
await Promise.all([0, 1, 2].map(async (w) => { for (const [i, [p, fmt]] of jobs.entries()) if (i % 3 === w) { const { pg, H, o, shot } = await open(p, fmt, 2), f = path.join(OUT, `${p.id}-${fmt}.png`); fs.writeFileSync(f, await shot(null)); await pg.close(); check(`${p.id}-${fmt}`, f, H, o); console.log(`→ ${rel(f)}`); } })); // three pages at a time
qa.sort((a, b) => (a.id < b.id ? -1 : 1));
for (const p of posters) {
  if (flags.film || flags.at) { const { pg, H, o, shot } = await open(p, "story", 1), { T, FPS, BEATS: B } = await pg.evaluate(async () => { const m = await import("/px/poster.js"); return { T: m.T, FPS: m.FPS, BEATS: m.BEATS }; });
    if (flags.at) { const made = []; for (const s of flags.at.split(",").map(Number)) { const f = path.join(OUT, `${p.id}-t${s.toFixed(2)}.png`); fs.writeFileSync(f, await shot(s)); made.push(f); } execFileSync("magick", [...made, "-filter", "point", "-resize", "540x", "+append", path.join(OUT, `${p.id}-frames.png`)]); console.log(`→ ${rel(path.join(OUT, `${p.id}-frames.png`))}`); await pg.close(); continue; }
    const dir = sfxDir(), cue = [["whoosh-short.mp3", 0.1, 0.3], ["pop.mp3", B.run[1], 0.4], ["key-press.mp3", B.head, 0.5], ["key-press.mp3", B.head + 0.2, 0.5], ["key-press.mp3", B.head + 0.4, 0.5], ["pop.mp3", B.kicker, 0.45], ["click-soft.mp3", B.window, 0.7], ["pop.mp3", B.qr + 0.3, 0.45], ["key-press.mp3", B.url, 0.5]].filter((c) => dir && fs.existsSync(path.join(dir, c[0]))); if (!dir) console.error("no sfxDir in the machine config: the film is silent");
    const f = path.join(OUT, `${p.id}-motion-story.mp4`), fil = cue.map(([, at, v], i) => `[${i + 1}:a]aresample=48000,adelay=${Math.round(at * 1000)}|${Math.round(at * 1000)},volume=${v}[a${i}]`).join(";");
    const ff = spawn("ffmpeg", ["-v", "error", "-y", "-f", "image2pipe", "-c:v", "png", "-framerate", String(FPS), "-i", "-", ...cue.flatMap((c) => ["-i", path.join(dir, c[0])]), ...(cue.length ? ["-filter_complex", `${fil};${cue.map((_, i) => `[a${i}]`).join("")}amix=inputs=${cue.length}:normalize=0,alimiter=limit=0.9,apad,atrim=0:${T}[a]`, "-map", "0:v", "-map", "[a]", "-c:a", "aac", "-b:a", "192k"] : []), "-vf", "scale=out_color_matrix=bt709:out_range=tv,setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "14", "-preset", "medium", "-t", String(T), f], { stdio: ["pipe", "inherit", "inherit"] });
    const done = new Promise((ok, no) => ff.on("close", (c) => (c ? no(new Error("ffmpeg " + c)) : ok()))); for (let i = 0; i < T * FPS; i++) if (!ff.stdin.write(await shot(i / FPS))) await new Promise((r) => ff.stdin.once("drain", r)); ff.stdin.end(); await done; await pg.close();
    const last = path.join(OUT, `.${p.id}-last.png`); execFileSync("ffmpeg", ["-v", "error", "-y", "-sseof", "-0.2", "-i", f, "-frames:v", "1", last]); check(`${p.id}-motion-story`, last, H, o); fs.rmSync(last); console.log(`→ ${rel(f)}`); }
}
await Promise.race([b.close(), new Promise((r) => setTimeout(r, 5000))]);
if (sheet.length) { const f = path.join(OUT, `${slug}-sheet.png`); execFileSync("magick", ["montage", ...sheet, "-tile", `${Math.min(6, sheet.length)}x`, "-geometry", "360x640>+8+8", "-gravity", "south", "-background", "#222", f]); console.log(`→ ${rel(f)}`); }
if (qa.length) fs.writeFileSync(path.join(OUT, "qa.json"), JSON.stringify({ slug, direction: spec.direction, qr: qa }, null, 2) + "\n");
process.exit(qa.every((q) => q.ok) ? 0 : 1);
