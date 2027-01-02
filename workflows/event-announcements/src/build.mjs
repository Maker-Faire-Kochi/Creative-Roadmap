// node workflows/event-announcements/src/build.mjs <slug> [--idea=<boats|net|stripes|city|stall>] [--formats=post,story]
//      [--film[=<stripes|city|pull|open|days|kids>]] [--at=<s>[,<s>…]] [--no-music]
// One announcement from content/<slug>.json, the single source of its words. Without --film: the callout poster as a post
// (1080×1350, saved 2160×2700) and a story (1080×1920, saved 2160×3840). With --film: the motion story (1080×1920, 30 fps,
// H.264 + AAC, sound effects and music) and its reel cover; with --at, only those seconds of the film as a contact sheet.
// Every QR is decoded back from the saved picture (the film's from its last frame) and must read the spec's url.
// Writes, under MFK_OUT (else <outputRoot>/event-announcements/<slug>): <slug>-<idea>-<format>.png, <slug>-<idea>-sheet.png,
// <slug>-<film>-motion-story.mp4, <slug>-<film>-reel-cover.png, caption.md and qa.json, and prints "→ <file>" for each.
// Exit 0 all well; 1 (after writing everything) a QR didn't decode or a page threw; 2 usage error or a bad spec.
import fs from "node:fs"; import path from "node:path"; import { execFileSync } from "node:child_process"; import { pathToFileURL } from "node:url";
import { SRC, CONTENT, ANIM, REPO, SHARED, req, out, cache, sfxDir, rel } from "./paths.mjs";
import { launch, route } from "../../make-with-makey/src/browser.mjs";
import { mix, track } from "./mix.mjs";
const QR = req("qrcode"), jsQR = req("jsqr"), IDEAS = ["boats", "net", "stripes", "city", "stall"], STORY_ONLY = ["stall"], ANY = ["stripes", "city"], FIXED = ["pull", "open", "days", "kids"], FORMATS = { post: 1350, story: 1920 }, W = 1080, FPS = 30;

const usage = (m) => { if (m) console.error(m); console.error("usage: node workflows/event-announcements/src/build.mjs <slug> [--idea=boats|net|stripes|city|stall] [--formats=post,story] [--film[=stripes|city|pull|open|days|kids]] [--at=<s>[,…]] [--no-music]"); process.exit(2); };
const flags = {}, pos = []; for (const a of process.argv.slice(2)) { if (!a.startsWith("--")) { pos.push(a); continue; } const [k, ...v] = a.slice(2).split("="); if (!["idea", "formats", "film", "at", "no-music"].includes(k) || (["idea", "formats", "at"].includes(k) && !v.join("="))) usage(`unknown or empty option: ${a}`); flags[k] = v.length ? v.join("=") : true; }
if (pos.length !== 1) usage(pos.length ? `one slug only, got: ${pos.join(" ")}` : `no slug given (specs: ${fs.readdirSync(CONTENT).filter((f) => f.endsWith(".json")).map((f) => f.slice(0, -5)).join(", ")})`);
const [slug] = pos, file = path.join(CONTENT, `${slug}.json`); if (!fs.existsSync(file)) usage(`no spec: ${rel(file)}`);
let spec; try { spec = JSON.parse(fs.readFileSync(file, "utf8")); } catch (e) { usage(`${rel(file)}: ${e.message}`); }
const bad = (m) => usage(`${rel(file)}: ${m}`);
if (spec.slug !== slug) bad(`slug is "${spec.slug}", expected "${slug}"`);
if (spec.event) { // the confirmed date and venue, from the event's one source (content/event.mjs), never typed into a spec
  if (spec.when || spec.venue) bad("\"event\": true takes the date and venue from content/event.mjs: leave out when and venue");
  const ef = path.join(REPO, "content", "event.mjs"); let ev; try { ({ EVENT: ev } = await import(pathToFileURL(ef).href)); } catch (e) { bad(`"event": true needs ${rel(ef)} (${e.code || e.message})`); }
  if (!ev?.dates?.label || !ev?.venue?.label) bad(`${rel(ef)} gives no dates.label or venue.label`);
  spec.when = ev.dates.label; spec.venue = ev.venue.label;
}
const lines = spec.headline; if (!Array.isArray(lines) || lines.length < 2 || lines.length > 4 || lines.some((l) => !/^[A-Z0-9][A-Z0-9'’&,.!?-]{1,13}$/.test(l))) bad("headline needs 2–4 lines, one word of 2–14 capital letters on each (the Studio letters stack a second word under the first)");
if (!/^https:\/\//.test(spec.url || "") || spec.urlShown !== spec.url.slice(8)) bad("url must start with https://, and urlShown must be the same address without it");
if (spec.urlShown !== spec.urlShown.toLowerCase()) bad("the link stays in lower case (makerfaire.in/REGISTER does not reach the form)");
if (spec.small && (spec.when || spec.venue)) bad("room for two extra lines only: when and venue, or one small line, not both");
const idea = flags.idea || spec.idea, fmts = flags.formats ? flags.formats.split(",") : STORY_ONLY.includes(idea) ? ["story"] : spec.formats || ["post", "story"];
if (!IDEAS.includes(idea)) usage(`idea "${idea}" is not one of ${IDEAS.join(", ")}`); for (const f of fmts) if (!FORMATS[f]) usage(`format "${f}" is not post or story`);
if (STORY_ONLY.includes(idea) && fmts.includes("post") && !flags.film) usage(`the ${idea} is drawn for the story only: leave out --formats, or use another idea for the post`);
if (idea === "net" && !/^[A-Z0-9]{3,8}$/.test(lines.at(-1)) && !flags.film) usage(`the net holds one word of 3–8 letters, and the last line is "${lines.at(-1)}": use another idea or reword`);
if (idea === "boats" && fmts.includes("post") && lines.length === 4 && (spec.when || spec.venue || spec.small) && !flags.film) usage("four boats fill the post: there is no room for the date, venue or small line. Use another idea, or three words");
const film = flags.film === true ? spec.film : flags.film; if (flags.film && ![...ANY, ...FIXED].includes(film)) usage(film ? `film "${film}" is not one of ${[...ANY, ...FIXED].join(", ")}` : "the spec names no film: use --film=stripes or --film=city");
if (FIXED.includes(film) && (lines.join(" ") !== "REGISTRATIONS ARE OPEN" || spec.urlShown !== "makerfaire.in/register")) usage(`the film "${film}" acts out REGISTRATIONS ARE OPEN letter by letter and can't take other words. Films that take any headline: ${ANY.join(", ")}`);
if (flags.at && !film) usage("--at is for films: add --film");

const OUT = out(slug), CACHE = cache(OUT); fs.mkdirSync(OUT, { recursive: true });
const m = QR.create(spec.url, { errorCorrectionLevel: "M" }).modules, mods = Array.from({ length: m.size }, (_, y) => Array.from({ length: m.size }, (_, x) => !!m.get(y, x)));
const ff = (a) => execFileSync("ffmpeg", ["-v", "error", "-y", ...a], { stdio: ["ignore", "inherit", "inherit"] }), said = (f, x = "") => console.log(`→ ${rel(f)}${x}`);
const decode = (f, H) => { const r = execFileSync("ffmpeg", ["-v", "error", "-i", f, "-vf", `scale=${W}:${H}`, "-frames:v", "1", "-f", "rawvideo", "-pix_fmt", "rgba", "-"], { maxBuffer: 64 << 20 }); return jsQR(new Uint8ClampedArray(r.buffer, r.byteOffset, r.length), W, H)?.data || null; };
const problems = [], b = await launch();
const open = async (mod, fmt, dpr) => {
  const H = FORMATS[fmt], p = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: dpr });
  p.on("pageerror", (e) => { problems.push(e.message); console.error("page error:", e.message); }); p.on("console", (x) => x.type() === "error" && console.error(x.text().slice(0, 300)));
  await route(p, { "/anim/": ANIM, "/ann/": SRC, ...SHARED }); await p.goto("http://mfk.local/");
  const info = [spec.when, spec.venue].filter(Boolean), i = await p.evaluate(async (a) => { const S = await (await import("/ann/stage.js")).stage({ W: a.W, H: a.H, dpr: a.dpr, ground: "#ea002a" }), q = await import(`/ann/${a.mod}.js`), k = await q.create(S, a); window.__f = (t) => k.frame(t); window.__S = S; return { T: k.T ?? q.T, still: k.still ?? q.still, sfx: k.sfx ?? q.sfx }; }, { mod, W, H, dpr, fmt, mods, link: spec.urlShown, lines, layout: spec.layout?.[mod.split("/")[1]], action: spec.action || "SCAN TO REGISTER", small: !spec.smallIn || spec.smallIn.includes(mod.split("/")[1]) ? spec.small || "" : "", info });
  return { p, i, H, shot: async (t, f) => { await p.evaluate((t) => window.__f(t), t); await p.locator("#poster").screenshot({ path: f }); } };
};
const qaFile = path.join(OUT, "qa.json"), qa = { slug, url: spec.url, headline: lines, files: {} }; if (fs.existsSync(qaFile)) try { const old = JSON.parse(fs.readFileSync(qaFile, "utf8")); if (old.url === qa.url) qa.files = old.files; } catch { /* rewritten below */ }
const check = (f, H, src = f) => { const got = decode(src, H), ok = got === spec.url; qa.files[path.basename(f)] = { qr: got, qrOk: ok }; if (!ok) problems.push(`QR of ${path.basename(f)}: ${got}`); said(f, `  QR ${ok ? "ok" : "FAILED: " + got}`); };

if (!film) {
  const made = [];
  for (const fmt of fmts) { const { p, i, H, shot } = await open(`scenes/${idea}`, fmt, 2), f = path.join(OUT, `${slug}-${idea}-${fmt}.png`); await shot(i.still, f); await p.close(); check(f, H); made.push(f); }
  const sheet = path.join(OUT, `${slug}-${idea}-sheet.png`); ff([...made.flatMap((f) => ["-i", f]), "-filter_complex", made.map((_, i) => `[${i}]scale=-2:1200,pad=iw+20:ih+20:10:10:0x222222[v${i}]`).join(";") + ";" + made.map((_, i) => `[v${i}]`).join("") + (made.length > 1 ? `hstack=${made.length}` : "null"), "-frames:v", "1", sheet]); said(sheet);
} else {
  const mod = `${ANY.includes(film) ? "scenes" : "films"}/${film}`, tmp = path.join(OUT, "_frames"); fs.rmSync(tmp, { recursive: true, force: true }); fs.mkdirSync(tmp);
  const name = (k) => path.join(tmp, `${String(k).padStart(4, "0")}.png`);
  if (flags.at) { const ts = flags.at.split(",").map(Number), { p, shot } = await open(mod, "story", 1); for (const [k, t] of ts.entries()) await shot(t, name(k)); await p.close(); const f = path.join(OUT, `${slug}-${film}-moments.png`); ff(["-framerate", "1", "-i", path.join(tmp, "%04d.png"), "-vf", `scale=270:-1,tile=${Math.min(8, ts.length)}x${Math.ceil(ts.length / 8)}:padding=6:color=0x222222`, "-frames:v", "1", f]); said(f); }
  else {
    const tr = flags["no-music"] ? null : await track(path.join(CONTENT, "music", `${film}.json`), CACHE), sd = sfxDir(), K = 2; let info; // two pages share the frames
    await Promise.all(Array.from({ length: K }, async (_, w) => { const { p, i, shot } = await open(mod, "story", 1); info = i; for (let f = w; f < Math.round(i.T * FPS); f += K) await shot(f / FPS, name(f)); await p.close(); }));
    const q = info.sfx, mp4 = path.join(OUT, `${slug}-${film}-motion-story.mp4`), raw = path.join(tmp, "sfx.mp4");
    ff(["-framerate", String(FPS), "-i", path.join(tmp, "%04d.png"), ...q.flatMap((x) => ["-i", path.join(sd, x[0])]), "-filter_complex", q.map((x, k) => `[${k + 1}:a]aresample=48000,adelay=${Math.round(x[1] * 1000)}:all=1,volume=${x[2]}[a${k}]`).join(";") + ";" + q.map((_, k) => `[a${k}]`).join("") + `amix=inputs=${q.length}:normalize=0,alimiter=limit=0.9,apad=pad_dur=${info.T},atrim=0:${info.T}[o]`, "-map", "0:v", "-map", "[o]",
      "-vf", "scale=out_color_matrix=bt709:out_range=tv", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "15", "-preset", "medium", "-c:a", "aac", "-b:a", "192k", "-t", String(info.T), "-movflags", "+faststart", raw]);
    if (tr) console.log(`  sound: ${mix(raw, tr, mp4)}`); else fs.copyFileSync(raw, mp4);
    const last = path.join(tmp, "last.png"); ff(["-sseof", "-0.2", "-i", mp4, "-frames:v", "1", last]); check(mp4, 1920, last);
    // the reel cover: the closing frame drawn smaller, so everything sits in the middle 1080 × 1350 (profile grids crop there)
    const cover = path.join(OUT, `${slug}-${film}-reel-cover.png`), own = film === "pull", c = await open(own ? "films/pull-cover" : mod, "story", 2); if (!own && FIXED.includes(film)) await c.p.evaluate(() => { const k = window.__S.cam; k.zoom = 0.78; k.updateProjectionMatrix(); }); await c.shot(c.i.still, cover); await c.p.close(); said(cover);
    if (tr) { const n = path.join(OUT, `${slug}-${film}-music.txt`); fs.writeFileSync(n, `Music: "${tr.title}" by ${tr.artist} (incompetech.com), ${tr.licence}\n`); said(n, "  (credit line for the caption)"); }
  }
  fs.rmSync(tmp, { recursive: true, force: true });
}
await b.close();
if (spec.caption) { const f = path.join(OUT, "caption.md"); fs.writeFileSync(f, `# Caption\n\n${spec.caption.join("\n")}\n`); said(f); }
fs.writeFileSync(qaFile, JSON.stringify(qa, null, 2) + "\n"); said(qaFile);
if (problems.length) { console.error(problems.join("\n")); process.exit(1); }
