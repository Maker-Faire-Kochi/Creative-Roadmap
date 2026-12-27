// node workflows/road-to-maker-faire/src/build.mjs <slug> [--idea=<name>[,…]] [--formats=post,story] [--film [--no-music]] [--at=<s>[,<s>…]]
// One stop of the Road to Maker Faire Kochi, from content/<slug>.json (every word on the artwork is the spec's).
//   default   the stills at 2×: <idea>/<idea>-post.png (2160×2700) and <idea>-story.png (2160×3840)
//   --at      frames of the motion story at those seconds instead, 1080×1920, with a sheet: <idea>/at/. For review
//   --film    the motion story as well: <idea>/<idea>-motion-story.mp4 (1080×1920, 30 fps, sound effects and the idea's track)
// Also writes sheet.png, captions.md, index.html (the review page) and qa.json. Output: MFK_OUT, else
// <outputRoot>/road-to-maker-faire/<slug>. Exit 0 all well; 1 (after writing everything) something failed QA;
// 2 usage error, a missing spec or a missing input.
import fs from "node:fs"; import path from "node:path"; import crypto from "node:crypto"; import { execFileSync } from "node:child_process";
import { bundled, trackFile } from "../../../config/mfk.mjs";
import { ROOT, CONTENT, EXTRA, out, cache, sfxDir, rel } from "./paths.mjs";
import { launch, route } from "../../make-with-makey-fusion/src/browser.mjs";
import { mix } from "./mix.mjs";

// what each idea needs from a headline: how many lines (in two parts), and whether it must end on a full stop
const IDEAS = { road: { lines: [4, 4], loads: ["beams", "toolbox", "printer"] }, layers: { lines: [4, 6], stop: true }, lighthouse: { lines: [3, 5] }, walkout: { lines: [5, 7] } };
const USAGE = "usage: node workflows/road-to-maker-faire/src/build.mjs <slug> [--idea=<name>[,<name>…]] [--formats=post,story] [--film [--no-music]] [--at=<seconds>[,…]]";
const usage = (msg) => { if (msg) console.error(msg); console.error(USAGE); process.exit(2); };
const flags = {}, pos = [];
for (const a of process.argv.slice(2)) { if (!a.startsWith("--")) { pos.push(a); continue; } const [k, ...v] = a.slice(2).split("="), bare = ["film", "no-music"].includes(k); if (!["idea", "formats", "film", "no-music", "at"].includes(k) || bare === !!v.length || (!bare && !v.join("="))) usage(`unknown or empty option: ${a}`); flags[k] = bare || v.join("="); }
if (pos.length !== 1) usage(pos.length ? `one slug only, got: ${pos.join(" ")}` : `no slug given (stops: ${fs.readdirSync(CONTENT).filter((f) => f.endsWith(".json")).map((f) => f.slice(0, -5)).join(", ")})`);
if (flags["no-music"] && !flags.film) usage("--no-music goes with --film"); if (flags.at && flags.film) usage("--at and --film don't go together");
const [slug] = pos, specFile = path.join(CONTENT, `${slug}.json`), bad = (m) => usage(`${rel(specFile)}: ${m}`); if (!fs.existsSync(specFile)) usage(`no spec: ${rel(specFile)}`);
let spec; try { spec = JSON.parse(fs.readFileSync(specFile, "utf8")); } catch (e) { bad(e.message); }
if (spec.slug !== slug) bad(`slug is "${spec.slug}", expected "${slug}"`);
for (const k of ["status", "series", "place", "headline", "when"]) if (!spec[k]) bad(`"${k}" is missing`); if (typeof spec.event !== "boolean") bad('"event" must be true (a real stop) or false (a sample)');
const TRACKS = JSON.parse(fs.readFileSync(path.join(ROOT, "music/tracks.json"), "utf8"));
for (const [n, s] of Object.entries(spec.ideas || {})) { const I = IDEAS[n]; if (!I) bad(`unknown idea "${n}" (ideas: ${Object.keys(IDEAS).join(", ")})`);
  if (s.rows?.length !== 2 || s.rows.some((p) => !Array.isArray(p) || !p.length)) bad(`${n}: rows needs two parts, [[line, …], [line, …]]`); const L = s.rows.flat();
  if (L.join(" ") !== spec.headline) bad(`${n}: its rows say "${L.join(" ")}", the headline says "${spec.headline}"`);
  if (L.length < I.lines[0] || L.length > I.lines[1]) bad(`${n}: ${L.length} lines; it takes ${I.lines[0] === I.lines[1] ? I.lines[0] : I.lines.join(" to ")}`);
  if (/[^A-Z0-9 .&!?\-/=+()'’]/.test(L.join(" "))) bad(`${n}: Studio Sans sets capitals, figures and . & ! ? - / = + ( ) ' only`); if (L.some((l) => /\.(?! |$)/.test(l))) bad(`${n}: a full stop goes at the end of a word`);
  if (I.stop && !L.at(-1).endsWith(".")) bad(`${n}: the headline must end with a full stop (the nozzle rests on it)`);
  if (I.loads && !I.loads.includes(s.load)) bad(`${n}: load must be ${I.loads.join(", ")}`);
  if (s.tune) for (const f of ["post", "story"]) if (s.tune[f]?.length !== L.length) bad(`${n}: tune.${f} needs one entry a line`);
  if (s.music && TRACKS[s.music]?.idea !== n) bad(`${n}: no track "${s.music}" timed to this idea in music/tracks.json`); }
const pick = (flag, all, what) => { if (!flag) return all; const v = flag.split(","); for (const x of v) if (!all.includes(x)) usage(`--${what}: "${x}" is not in this spec (${all.join(", ")})`); return all.filter((x) => v.includes(x)); };
const ideas = pick(flags.idea, Object.keys(spec.ideas || {}), "idea"), formats = pick(flags.formats, spec.formats || ["post", "story"], "formats"); if (!ideas.length) bad("no ideas");
const at = flags.at ? flags.at.split(",").map((s) => (/^\d+(\.\d+)?$/.test(s) ? +s : usage(`--at: "${s}" is not a number of seconds`))) : null;

const OUT = out(slug), FPS = 30; fs.mkdirSync(OUT, { recursive: true });
const ff = (a) => execFileSync("ffmpeg", ["-v", "error", "-y", ...a], { stdio: ["ignore", "inherit", "inherit"], timeout: 900000 });
const o2 = (f) => path.relative(OUT, f).split(path.sep).join("/"), said = (f, x = "") => console.log(`→ ${rel(f)}${x}`);
const copy = { series: spec.series, place: spec.place, when: spec.when, where: spec.where || "", label: spec.label || "" };
const browser = await launch(), errors = [];
/** a page with the idea on its stage; poster: the still's own moment, without the film's camera */
const open = async (n, fmt, dpr, poster) => { const W = 1080, H = fmt === "story" ? 1920 : 1350, p = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: dpr }), s = spec.ideas[n];
  p.on("pageerror", (e) => { errors.push(`${n} ${fmt}: ${e.message}`); console.error("page error:", n, fmt, e.message); }); await route(p, EXTRA); await p.goto("http://mfk.local/");
  const info = await p.evaluate(async (a) => { const S = await (await import("/ea/stage.js")).stage({ W: a.W, H: a.H, dpr: a.dpr, ground: "#ffffff" }), m = await import(`/r/ideas/${a.n}.js`), k = await m.create(S, a); window.__f = (t) => k.frame(t); return { T: m.T, still: m.still, sfx: m.sfx }; }, { n, W, H, dpr, fmt, poster, copy, rows: s.rows, load: s.load, tune: s.tune?.[fmt] }); return { p, ...info }; };
const shot = async (p, t, f) => { await p.evaluate((t) => window.__f(t), t); await p.locator("#poster").screenshot({ path: f }); };

const qa = { slug, event: spec.event, items: [] };
for (const n of ideas) { const dir = path.join(OUT, n); fs.mkdirSync(dir, { recursive: true });
  if (at) { const d = path.join(dir, "at"), files = []; fs.mkdirSync(d, { recursive: true }); const { p } = await open(n, "story", 1, false); for (const t of at) { const f = path.join(d, `t${t.toFixed(2)}.png`); await shot(p, t, f); files.push(f); } await p.close(); const sheet = path.join(d, "sheet.png"); tile(files, sheet, 270, 480, Math.min(8, files.length)); said(sheet); continue; }
  for (const fmt of formats) { const { p, still } = await open(n, fmt, 2, true), file = path.join(dir, `${n}-${fmt}.png`); await shot(p, still, file); const r = await p.evaluate(() => window.__qa); await p.close(); qa.items.push({ idea: n, format: fmt, file: o2(file), still: true, ...r, ok: !r.problems.length }); said(file, r.problems.length ? "  ! " + r.problems.join("; ") : ""); }
  if (flags.film) { const fr = path.join(dir, "_frames"), sd = sfxDir(); fs.rmSync(fr, { recursive: true, force: true }); fs.mkdirSync(fr); let I; const K = 2;
    await Promise.all(Array.from({ length: K }, async (_, w) => { const { p, ...i } = await open(n, "story", 1, false); I = i; for (let f = w; f < Math.round(i.T * FPS); f += K) await shot(p, f / FPS, path.join(fr, `${String(f).padStart(4, "0")}.png`)); await p.close(); }));
    const q = I.sfx, tr = spec.ideas[n].music && !flags["no-music"] ? { ...TRACKS[spec.ideas[n].music] } : null, file = path.join(dir, `${n}-motion-story.mp4`), sfxOnly = tr ? path.join(dir, "_sfx.mp4") : file; for (const x of q) if (!fs.existsSync(path.join(sd, x[0]))) { console.error(`sfx "${x[0]}" is not in the configured sfxDir`); process.exit(2); }
    ff(["-framerate", String(FPS), "-i", path.join(fr, "%04d.png"), ...q.flatMap((x) => ["-i", path.join(sd, x[0])]), "-filter_complex", q.map((x, k) => `[${k + 1}:a]aresample=48000,adelay=${Math.round(x[1] * 1000)}:all=1,volume=${x[2]}[a${k}]`).join(";") + ";" + q.map((_, k) => `[a${k}]`).join("") + `amix=inputs=${q.length}:normalize=0,alimiter=limit=0.9,apad=pad_dur=${I.T},atrim=0:${I.T}[o]`, "-map", "0:v", "-map", "[o]", "-vf", "scale=out_color_matrix=bt709:out_range=tv,setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709:range=tv", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "15", "-preset", "medium", "-c:a", "aac", "-b:a", "192k", "-t", String(I.T), "-movflags", "+faststart", sfxOnly]);
    let sound; if (tr) { sound = await mix({ src: sfxOnly, out: file, track: await track(tr), spec: tr }); fs.rmSync(sfxOnly); } fs.rmSync(fr, { recursive: true });
    qa.items.push({ idea: n, format: "motion-story", file: o2(file), seconds: I.T, music: tr ? spec.ideas[n].music : null, ...(sound || {}), ok: true }); said(file, sound ? `  ${sound.loudness}` : ""); }
}
await browser.close(); if (errors.length) { console.error(`${errors.length} page error(s)`); process.exit(1); } if (at) process.exit(0);

/** the track, from assets/music, the cache or its source, checked against its recorded hash */
async function track(t) { const dir = path.join(cache(OUT), "music"), f = bundled("music", trackFile(t.title)) || path.join(dir, `${t.sha256.slice(0, 12)}.mp3`), sha = (b) => crypto.createHash("sha256").update(b).digest("hex"); if (fs.existsSync(f) && sha(fs.readFileSync(f)) === t.sha256) return f;
  const r = await fetch(t.source).catch((e) => ({ ok: false, status: e.message })); if (!r.ok) { console.error(`music: ${t.source}: ${r.status} (use --no-music to go without)`); process.exit(2); } const b = Buffer.from(await r.arrayBuffer()); if (sha(b) !== t.sha256) { console.error(`music: ${t.title}: the file at its source changed (sha256 ${sha(b)})`); process.exit(2); } fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(f, b); return f; }
function tile(files, to, w, h, cols) { const k = files.length, rows = Math.ceil(k / cols), fc = files.map((_, i) => `[${i}]scale=${w}:${h}:force_original_aspect_ratio=decrease:flags=lanczos,pad=${w}:${h}:(ow-iw)/2:0:0x222222[s${i}]`).join(";") + ";" + (k > 1 ? files.map((_, i) => `[s${i}]`).join("") + `xstack=inputs=${k}:layout=${files.map((_, i) => `${(i % cols) * (w + 12)}_${Math.floor(i / cols) * (h + 12)}`).join("|")}:fill=0x222222` : "[s0]null"); ff([...files.flatMap((f) => ["-i", f]), "-filter_complex", `${fc},pad=${cols * (w + 12) + 12}:${rows * (h + 12) + 12}:12:12:0x222222`, "-frames:v", "1", "-fflags", "+bitexact", "-flags:v", "+bitexact", to]); }

const stills = qa.items.filter((x) => x.still), sheet = path.join(OUT, "sheet.png"); tile(stills.map((x) => path.join(OUT, x.file)), sheet, 450, 800, Math.max(formats.length, Math.min(4, stills.length))); said(sheet);
// the captions: the idea's opening line, the stop's body, the music credit (for the film), then the two tag lines
const c = spec.caption || {}, credit = (n) => { const t = TRACKS[spec.ideas[n].music]; return t ? `Music: "${t.title}" by ${t.artist} (incompetech.com), ${t.licence}` : ""; };
const caption = (n) => [spec.ideas[n].opening, c.body, credit(n), [c.keywords, c.hashtags].filter(Boolean).join("\n")].filter(Boolean).join("\n\n");
const capFile = path.join(OUT, "captions.md"); fs.writeFileSync(capFile, `# ${spec.place}: captions (DRAFTS, not approved)\n\n${spec.event ? "" : "SAMPLE, NOT A REAL EVENT: never post these.\n\n"}The music line is for the film; leave it out when posting a still.\n\n${ideas.map((n) => `## ${n}\n${caption(n)}\n`).join("\n")}`); said(capFile);
const qaFile = path.join(OUT, "qa.json"); fs.writeFileSync(qaFile, JSON.stringify(qa, null, 2) + "\n"); said(qaFile);
const esc = (t) => String(t ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;"), page = path.join(OUT, "index.html");
fs.writeFileSync(page, `<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width"><title>Road to Maker Faire Kochi: ${esc(spec.place)}</title><style>body{font:16px/1.5 "IBM Plex Mono",ui-monospace,monospace;background:#f6f6f3;color:#222;margin:32px}h1{margin:0}.row{display:flex;gap:20px;flex-wrap:wrap;align-items:flex-start}img,video{height:560px;width:auto;border:1px solid #222}pre{white-space:pre-wrap;max-width:70ch;font:inherit}.no{background:#ea002a;color:#fff;padding:8px 14px;display:inline-block}.bad{color:#ea002a}</style>
<h1>Road to Maker Faire Kochi: ${esc(spec.place)}</h1>${spec.event ? "" : "<p class=no>SAMPLE, NOT A REAL EVENT</p>"}<p>${esc(spec.status)}</p><p>Sources: ${(spec.sources || []).map(esc).join(" · ")}</p>
${ideas.map((n) => `<h2>${n}</h2><div class=row>${qa.items.filter((x) => x.idea === n).map((x) => (x.still ? `<a href="${x.file}"><img src="${x.file}" alt="${n} ${x.format}"></a>` : `<video src="${x.file}" controls playsinline></video>`)).join("")}</div>${qa.items.filter((x) => x.idea === n && x.problems?.length).map((x) => `<p class=bad>${x.format}: ${esc(x.problems.join("; "))}</p>`).join("")}<pre>${esc(caption(n))}</pre>`).join("\n")}\n`); said(page);
const failed = qa.items.filter((x) => !x.ok); if (failed.length) { console.error(`${failed.length} item(s) failed QA: see ${rel(qaFile)}`); process.exit(1); }
