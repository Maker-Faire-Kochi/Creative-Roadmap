// Machine explainers: a maker or organiser shows a machine on camera; the story explains how it works with a live
// Three.js illustration, timed to the speaker's own voice, with subtitle cards. One spec (content/<slug>.json) →
// a HyperFrames project (and, with --render, the MP4).
//   1. Opener: Poster Studio letters (Studio Sans), white on red, wiping up (as workflows/live-action).
//   2. Footage → machine → footage: the kept voice runs through; red sweeps hide the cuts between sections.
//      The machine section is a Three.js canvas drawn on every seek (src/machines/<id>.js on design-system/3d),
//      with part labels (IBM Plex Mono Medium) on leader lines, and an ILLUSTRATION tag.
//   3. Subtitle cards: v1's red Anton cards on white plates, tilted in 3D.
//   4. End card: the last 2.6 s of a General motion poster, its topic label re-set.
// usage: node src/build.mjs <slug> [--render] [--no-check]
// Output: $MFK_OUT (default output/how-things-work/<slug>/, git-ignored).
import fs from "node:fs";
import path from "node:path";
import { spawn, execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { openStudioPage, REPO } from "../../live-action/src/studio-page.mjs";
import { wrap } from "../../live-action/src/browser/wrap.mjs";
import { RATE, read, master } from "../../builder-inside/src/audio.mjs"; // the voice cleaner and mastering, shared with the BuilderInside reels
import { get, need, outDir, resolveInput } from "../../../config/mfk.mjs";

const PKG = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const HF = "hyperframes@0.8.229"; // as workflows/live-action: pinned
const W = 1080, H = 1920, FPS = 30;
const WIPE = 0.4, TX = 0.5;
const RED = "#EA002A", WHITE = "#FFFFFF", INK = "#222222", PAPER = "#F6F6F3";
const OPENER = { margin: 44, bottomExtra: 40, rowGap: 0.16, inDur: 0.5, energy: 1, curve: "smooth" };
const FACE = { max: 70, min: 56, lineHeight: 1.08, family: "Anton MF", font: "guidelines/brand-guidelines/fonts/Anton-Regular.ttf" };
const SUB = { maxW: 760, maxRows: 2, LEAD: 0.05, HOLD: 0.5, TAIL: 0.3 };
const SAFE_BOTTOM = H * 0.1;
const SFX_DIR = get("sfxDir"); // the machine config (workflows/README.md § Machine config)
const SFX = { pop: { file: "pop.mp3", dur: 0.72 }, whoosh: { file: "whoosh.mp3", dur: 0.575 }, thud: { file: "impact-bass-1.mp3", dur: 1.2 }, click: { file: "click.mp3", dur: 0.36 } };
const PLEX = "guidelines/brand-guidelines/fonts/IBMPlexMono-Medium.ttf";

const args = process.argv.slice(2);
const slug = args.find((a) => !a.startsWith("--"));
if (!slug) { console.error("usage: node src/build.mjs <slug> [--render] [--no-check]"); process.exit(2); }
const base = JSON.parse(fs.readFileSync(path.join(PKG, "content", `${slug}.json`), "utf8"));
// --variant=<a>[,<b>…]: the spec's variants laid over it in order (opener, its tag and end merged key by key);
// e.g. --variant=grid,stamp-blue. Each combination builds to its own output folder.
const variant = args.find((a) => a.startsWith("--variant="))?.slice(10);
const vnames = variant ? variant.split(",") : [];
for (const v of vnames) if (!base.variants?.[v]) { console.error(`no variant "${v}" (have: ${Object.keys(base.variants ?? {}).join(", ") || "none"})`); process.exit(2); }
// A variant's `append: { "voice.keep": [...], subtitles: [...], wipes: [...] }` adds to those lists instead of
// replacing them (e.g. a CTA clip at the end).
const appendTo = (obj, key, items) => { const ks = key.split("."), last = ks.pop(); let o = obj; for (const k of ks) o = o[k] = { ...o[k] }; o[last] = [...(o[last] ?? []), ...items]; };
// `drop: { "voice.keep": [{ src: "s4641" }], … }` takes out the list items that match every field given (e.g. a
// closing line a CTA replaces); drop runs before append.
const dropFrom = (obj, key, pats) => { const ks = key.split("."), last = ks.pop(); let o = obj; for (const k of ks) o = o[k] = { ...o[k] };
  const hit = (it) => pats.some((p) => Object.entries(p).every(([f, v]) => it[f] === v));
  const kept = (o[last] ?? []).filter((it) => !hit(it)); if (kept.length === (o[last] ?? []).length) { console.error(`drop ${key}: nothing matched ${JSON.stringify(pats)}`); process.exit(2); } o[last] = kept; };
const spec = vnames.reduce((s, v) => { const { append, drop, ...o } = base.variants[v];
  const out = { ...s, ...o, opener: { ...s.opener, ...o.opener, tag: o.opener?.tag ? { ...s.opener.tag, ...o.opener.tag } : s.opener.tag }, end: { ...s.end, ...o.end } };
  for (const [k, pats] of Object.entries(drop ?? {})) dropFrom(out, k, pats);
  for (const [k, items] of Object.entries(append ?? {})) appendTo(out, k, items);
  return out; }, base);
delete spec.variants;
const name = vnames.length ? `${slug}-${vnames.join("-")}` : slug;
const OUT = path.resolve(REPO, process.env.MFK_OUT || outDir("how-things-work", name));
const fromRepo = (p) => path.resolve(REPO, p);
// Sources: `source` (one clip, id "main") and/or `sources: { id: path | { src, videoEnd } }`. Voice stretches,
// cards, footage and insert shots name their clip by id (default: "main", or the only source). A path is the clip's
// name relative to the machine config's inputDirs; a missing clip stops here, naming the key to set.
const SOURCES = Object.fromEntries(Object.entries({ ...(spec.source ? { main: spec.source } : {}), ...(spec.sources ?? {}) })
  .map(([id, v]) => [id, typeof v === "string" ? { src: resolveInput(v, `source ${id}`) } : { ...v, src: resolveInput(v.src, `source ${id}`) }]));
// MFK_VOICE_CLEAN overrides the spec for one build: the workflow test sets it to afftdn on a computer that can't run
// mossformer2 (tests/workflows/README.md § Platform-dependent steps).
const CLEAN = process.env.MFK_VOICE_CLEAN || (spec.voice.clean ?? "mossformer2");
if (!["mossformer2", "afftdn", "none"].includes(CLEAN)) { console.error(`voice.clean "${CLEAN}" is not mossformer2, afftdn or none${process.env.MFK_VOICE_CLEAN ? " (from MFK_VOICE_CLEAN)" : ""}`); process.exit(2); }
const DEF = spec.source ? "main" : Object.keys(SOURCES)[0];
const srcOf = (id) => { const s = SOURCES[id ?? DEF]; if (!s) throw new Error(`no source "${id}"`); return s; };
const MACHINE = path.join(PKG, "src/machines", `${spec.machine}.js`);
const DS3D = path.join(REPO, "design-system/build/ds3d.js");
for (const [what, p] of [...Object.entries(SOURCES).map(([id, s]) => [`source ${id}`, s.src]), ["machine", MACHINE], ["design-system/build/ds3d.js (cd design-system && npm run build)", DS3D], ...(spec.end.kind === "event" ? [["lockup", fromRepo(`brand/logo/official/MF_Kochi_Logo_${spec.end.lockup ?? "border"}.png`)]] : [["end.from", resolveInput(spec.end.from, "end.from")]])])
  if (!fs.existsSync(p)) { console.error(`${what} missing: ${p}`); process.exit(2); }
need("sfxDir", "SFX");

const r3 = (v) => Math.round(v * 1000) / 1000;
// video clips start and last whole frames: a clip placed half a frame off the grid (68.75 s) showed one frame twice
const fr = (t) => r3(Math.round(t * 30) / 30);
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
const probe = (f) => Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f], { encoding: "utf8" }));

// ── Time: clip seconds → voice seconds (the kept stretches back to back) → reel seconds ──
// voice.keep: [from, to] (the default source) or { src, from, to }
const keep = spec.voice.keep.map((k) => Array.isArray(k) ? { src: DEF, a: k[0], b: k[1] } : { src: k.src ?? DEF, a: k.from, b: k.to });
let acc = 0; const segs = keep.map((k) => { const s = { ...k, v: acc }; acc += k.b - k.a; return s; });
const voiceDur = r3(acc);
const segAt = (c, src = DEF) => segs.find((s) => s.src === src && c >= s.a - 1e-6 && c <= s.b + 1e-6);
const toVoice = (c, src = DEF) => { const s = segAt(c, src); if (!s) throw new Error(`clip time ${src}:${c} is in a cut`); return s.v + (c - s.a); };
const openerSec = spec.opener.seconds ?? 3, VOICE_AT = r3(openerSec - WIPE); // the voice starts under the wipe
const R = (v) => r3(VOICE_AT + v);
// End card: "poster" (default) = the last 2.6 s of a General motion poster with its label re-set; "event" = the event
// call-out on the brand red: the official lockup, the date in Poster Studio letters, the venue and URL lines.
const EVENT = spec.end.kind === "event";
// end.transition "blend": the end card fades and settles in (108% → 100%) over the footage's last moving frames,
// fully in where the source picture runs out (source.videoEnd), so no held frame shows; the voice runs on under it
// (user, 2026-11-29: "the video kinda freezes for split second and then CTA"). Its own animations start once it is in.
// end.transition "swipe-left" (user, 2026-11-29): the end card slides in from the right and pushes the footage
// out to the left (power3.inOut, SW s, a whoosh on its middle), starting SW_LEAD s before the voice ends so the last
// word lands as it goes.
const EB = spec.end.transition === "blend" ? 0.5 : 0, SWIPE = spec.end.transition === "swipe-left", SW = 0.55, SW_LEAD = spec.end.swipeLead ?? 0.35;
const lastSeg = segs.at(-1), lastEnd = srcOf(lastSeg.src).videoEnd;
const lastV = Math.min(voiceDur, Number.isFinite(lastEnd ?? NaN) && lastEnd < lastSeg.b ? lastSeg.v + (lastEnd - lastSeg.a) : voiceDur);
const END = (spec.end.seconds ?? (EVENT ? 5 : 2.6)) + EB;
const endAt = EB ? r3(R(lastV) - EB) : SWIPE ? r3(R(voiceDur) - SW_LEAD) : R(voiceDur), total = r3(endAt + END);
const EIN = r3(SWIPE ? SW * 0.8 : EB * 0.7); // the end card's own animations start as it arrives

// cards in voice time; a card holds across a pause < HOLD
const cards = spec.subtitles.map((c, i) => { const g = segAt(c.start, c.src ?? DEF); if (!g) throw new Error(`card ${i + 1} (${c.src ?? DEF}:${c.start}) is in a cut`);
  // A card may run across a jump cut inside its sentence: when its end lies in the very next kept stretch of the same
  // clip, it ends there (EP 3's "This is Roland's [milling,] PCB milling machine", 2026-12-13); otherwise it stops at
  // its own stretch's end.
  const nx = segs[segs.indexOf(g) + 1], spans = c.end > g.b && nx && nx.src === g.src && c.end >= nx.a && c.end <= nx.b + 1e-6;
  return { id: `s${i + 1}`, ...c, vs: toVoice(c.start, g.src), ve: spans ? nx.v + (c.end - nx.a) : toVoice(Math.min(c.end, g.b), g.src) }; })
  .map((c, i, all) => { const next = all[i + 1], s = Math.max(openerSec - VOICE_AT, c.vs - SUB.LEAD); // never under the opener while it wipes
    const e = next ? (next.vs - c.ve < SUB.HOLD ? next.vs - SUB.LEAD : c.ve + SUB.TAIL) : Math.min(voiceDur - 0.1, c.ve + 0.25);
    return { ...c, start: r3(s), end: r3(Math.min(e, endAt - VOICE_AT + (SWIPE ? SW * 0.5 : EB * 0.4))), say: spec.subtitleLanguage === "en" ? c.en : c.spoken }; }); // gone as the end card blends in

fs.rmSync(path.join(OUT, "assets"), { recursive: true, force: true });
for (const d of ["assets/sfx", "assets/fonts", "compositions"]) fs.mkdirSync(path.join(OUT, d), { recursive: true });
const ff = (a) => execFileSync("ffmpeg", ["-v", "error", "-y", ...a], { stdio: ["ignore", "inherit", "inherit"] });

// ── Media ────────────────────────────────────────────────────────────────────
// voice: the kept stretches, joined with 30 ms fades either side of each join, the noise taken out, every clip brought to
// one level and mastered to -16 LUFS. voice.clean: "mossformer2" (default), "afftdn" (any computer) or "none".
{
  const tmp = fs.mkdtempSync(path.join(OUT, "_voice-")), ms = (d) => Math.round(d * RATE);
  const pieces = keep.map(({ src, a, b }, i) => { const x = read(srcOf(src).src, a, ms(b - a)), fin = ms(i ? 0.03 : 0.25), out = ms(i === keep.length - 1 ? 0.12 : 0.03);
    return { sound: "voice", x: x.map((v, k) => v * Math.min(1, k / fin, (x.length - 1 - k) / out)) }; });
  try {
    console.log(`voice: ${await master(pieces, [], path.join(tmp, "master.wav"), tmp, { clean: CLEAN, lufs: -16 })}`);
    ff(["-i", path.join(tmp, "master.wav"), "-c:a", "aac", "-b:a", "192k", path.join(OUT, "assets/voice.m4a")]);
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
}
// Footage: silent video cut from the source (the voice is its own track), in voice time [v0, v1]. A stretch that
// spans a voice cut becomes two pieces with a hard cut on the voice cut. Past source.videoEnd (where the source
// turns black: IMG_1539 goes black at 52.7 s while he is still talking) the last good frame is held.
function footage(id, v0, v1) {
  const pieces = [];
  for (const g of segs) {
    const a = Math.max(v0, g.v), b = Math.min(v1, g.v + (g.b - g.a));
    if (b - a < 0.02) continue;
    const ca = g.a + (a - g.v), cb = g.a + (b - g.v);
    pieces.push({ id: `${id}-${pieces.length + 1}`, file: cut(`assets/${id}-${pieces.length + 1}.mp4`, ca, cb - ca, g.src), start: fr(R(a)), dur: fr(b - a) });
  }
  return overlap(pieces);
}
// Back-to-back pieces: each runs one frame past the next one's start (underneath it; the later one is drawn on top),
// so the cut never shows a held frame: at its very first frame the incoming clip may not be drawn yet (2026-11-30).
function overlap(pieces) { pieces.forEach((p, i) => { if (pieces[i + 1]) p.dur = fr(p.dur + 1 / 30); }); return pieces; }
// Cuts `dur` s of picture from clip second `ca`. The start snaps to the source's frame grid: a cut half a frame off
// (21.95 s) made the fps filter round every third frame onto its neighbour, a held frame and a dropped one, which
// read as a frame drop (user, 2026-11-28).
function cut(file, ca, dur, src = DEF) {
  ca = Math.round(ca * FPS) / FPS;
  const S = srcOf(src), VEND = Math.min(S.videoEnd ?? Infinity, S.dur ??= probe(S.src));
  const real = Math.max(0.04, Math.min(ca + dur, VEND) - ca), hold = r3(dur - real);
  // encode 0.1 s past the shown length (where the source has it), so a shot never runs a frame short at a cut
  // A source that isn't 30 fps (IMG_4628, 29.97) is retimed frame for frame (setpts), not resampled: the fps filter
  // inserted a duplicate frame, seen as a stutter at a cut (2026-11-30).
  ff(["-ss", ca.toFixed(4), "-i", S.src, "-t", String(hold > 0 ? real : r3(Math.min(real + 0.1, S.dur - ca))), "-an", "-vf", `scale=${W}:${H}:force_original_aspect_ratio=increase,crop=${W}:${H},${(S.fps ??= execFileSync("ffprobe", ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=r_frame_rate", "-of", "csv=p=0", S.src], { encoding: "utf8" }).trim()) === `${FPS}/1` ? `fps=${FPS}` : `setpts=N/(${FPS}*TB)`}${hold > 0 ? `,tpad=stop_mode=clone:stop_duration=${hold + 0.1}` : ""}`, "-r", String(FPS), "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "16", "-preset", "medium", "-movflags", "+faststart", path.join(OUT, file)]);
  return file;
}
// a section's `to` past the kept voice ends with it
const sections = spec.sections.map((s, i) => { const to = Math.min(s.to, voiceDur); return { ...s, to, id: `${s.kind}-${i + 1}`, start: R(s.from), dur: r3(to - s.from) }; });
for (const s of sections.filter((s) => s.kind === "footage")) s.pieces = footage(s.id, s.from, s.to);
// Inserts: footage laid over the machine section (which keeps running underneath), blending in and out: it fades up
// from 108% to 100% across BLEND s centred on `from`, and fades out growing to 105% centred on `to`.
const BLEND = 0.5;
// An insert with `video: [a]` is picture only: clip seconds from a, under the voice as it runs (b-roll); without it
// the picture is the voice's own (lip sync).
// `shots: [{ src, at, dur? }]` is a b-roll sequence: each shot plays from clip second `at` for `dur` s (the last one
// fills to the end), hard cuts between them.
const inserts = (spec.inserts ?? []).map((s, i) => { const id = `insert-${i + 1}`, v0 = s.from - BLEND / 2, v1 = s.to + BLEND / 2;
  // (the first shot starts as the insert starts to blend in, half a blend before `from`)
  const shots = s.shots ?? (s.video ? [Array.isArray(s.video) ? { src: DEF, at: s.video[0] } : { src: s.video.src ?? DEF, at: s.video.at }] : null);
  if (!shots) return { ...s, id, pieces: footage(id, v0, v1) };
  let t = v0; const pieces = shots.map((sh, k) => { const last = k === shots.length - 1, d = r3(last ? v1 - t : sh.dur);
    const p = { id: `${id}-${k + 1}`, file: cut(`assets/${id}-${k + 1}.mp4`, sh.at, d, sh.src ?? DEF), start: fr(R(t)), dur: fr(d), src: sh.src, at: sh.at }; t = r3(t + d); return p; });
  if (t > v1 + 1e-3 || pieces.some((p) => p.dur <= 0)) throw new Error(`${id}: shots run past the insert`);
  return { ...s, id, pieces: overlap(pieces) }; });
const endSrc = EVENT ? null : resolveInput(spec.end.from, "end.from");
// end.lockupWhite: the user's all-white version of the lockup (2026-11-28): the white ground goes transparent and
// every coloured part (wordmark, border) turns white, keeping its antialiased edge. Made from the official file,
// which stays untouched. A recorded deviation from "never recolour" (the user's call, in the spec's why).
if (EVENT) { const logo = fromRepo(`brand/logo/official/MF_Kochi_Logo_${spec.end.lockup ?? "border"}.png`), out = path.join(OUT, "assets/lockup.png");
  if (spec.end.lockupWhite) ff(["-i", logo, "-vf", "format=rgba,geq=r=255:g=255:b=255:a='clip((255-min(min(r(X,Y),g(X,Y)),b(X,Y)))*255/170,0,255)*alpha(X,Y)/255'", "-frames:v", "1", out]);
  else fs.copyFileSync(logo, out); }
if (EVENT) fs.copyFileSync(fromRepo("guidelines/brand-guidelines/fonts/IBMPlexMono-Regular.ttf"), path.join(OUT, "assets/fonts/IBMPlexMono-Regular.ttf"));
else ff(["-ss", String(probe(endSrc) - END), "-i", endSrc, "-an", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "14", "-r", String(FPS), path.join(OUT, "assets/end.mp4")]);
for (const s of Object.values(SFX)) fs.copyFileSync(path.join(SFX_DIR, s.file), path.join(OUT, "assets/sfx", s.file));
fs.copyFileSync(fromRepo(PLEX), path.join(OUT, "assets/fonts/IBMPlexMono-Medium.ttf"));
fs.copyFileSync(fromRepo(FACE.font), path.join(OUT, "assets/fonts/Anton-Regular.ttf"));
fs.copyFileSync(DS3D, path.join(OUT, "assets/ds3d.js"));
fs.copyFileSync(MACHINE, path.join(OUT, "assets/machine.js"));

// ── Studio letters (opener) and Anton measurements (cards) ──────────────────
// opener.box: "4:5" or "3:4" keeps the letters inside that centred crop (the profile grid shows a crop of a reel's
// cover), the red still full bleed; otherwise they fill the frame.
// opener.tag ({ text, size }): a small subtitle-style plate (red Anton on white) under the letters, left-aligned with
// them; the letters give up TAG_ROOM px at the bottom of their rect to make room for it.
// tag.style "stamp": a rubber stamp slammed onto the letters (no room reserved): a filled plate with an inset
// border line, tilted, centred at tag.anchor (fractions of the letters' rect), landing at tag.at.
const TAG = spec.opener.tag, STAMP = TAG?.style === "stamp", TAG_GAP = 28, TAG_ROOM = TAG && !STAMP ? Math.round((TAG.size ?? 56) * 1.08 + 2 * 16 + TAG_GAP) : 0;
function openerRect() {
  const box = spec.opener.box, ratio = { "4:5": 5 / 4, "3:4": 4 / 3 }[box];
  if (box && !ratio) throw new Error(`opener.box: "4:5" or "3:4"`);
  if (!ratio) { const m = OPENER.margin; return { x: m, y: m, w: W - 2 * m, h: H - 2 * m - OPENER.bottomExtra - TAG_ROOM }; }
  const bh = W * ratio, pad = spec.opener.boxPad ?? 56;
  return { x: pad, y: (H - bh) / 2 + pad, w: W - 2 * pad, h: bh - 2 * pad - TAG_ROOM };
}
const OR = openerRect();
const { browser, page, png } = await openStudioPage();
const XDIR = path.join(PKG, "src/browser");
await page.route("http://mfk.local/mx/**", (r) => {
  const f = path.join(XDIR, decodeURIComponent(new URL(r.request().url()).pathname).slice(4));
  if (!f.startsWith(XDIR + path.sep) || !fs.existsSync(f)) return r.fulfill({ status: 404 });
  r.fulfill({ path: f, contentType: "text/javascript" });
});
await page.evaluate(async () => { window.O = await import("/mx/opener.mjs"); });
const M = OPENER.margin;
await page.evaluate((p) => window.O.init(p), { width: W, height: H, fps: FPS, loop: spec.opener.loop ?? 4, text: spec.opener.text, fg: WHITE, bg: RED, settings: spec.opener.settings ?? {}, rect: OR, ...OPENER });
await encode(path.join(OUT, "assets/opener.mp4"), Math.round(openerSec * FPS), (i) => page.evaluate((n) => window.O.frame(n), i).then(png));
if (EVENT) {
  // The date blocks: each fills its own rect; they land one after another, after the lockup.
  await page.evaluate(async () => { window.E = await import("/mx/event-date.mjs"); });
  await page.evaluate((p) => window.E.init(p), { width: W, height: H, fps: FPS, loop: 4, fg: WHITE, bg: RED, inDur: 0.5, settings: spec.end.settings ?? {}, blocks: spec.end.date.map((b) => ({ ...b, at: b.at + EIN })) });
  await encode(path.join(OUT, "assets/end.mp4"), Math.round(END * FPS), (i) => page.evaluate((n) => window.E.frame(n), i).then(png));
}
const b64 = fs.readFileSync(fromRepo(FACE.font)).toString("base64");
const adv = await page.evaluate(async ({ b64, chars }) => {
  const f = new FontFace("SubFace", `url(data:font/ttf;base64,${b64})`); await f.load(); document.fonts.add(f);
  const ctx = document.createElement("canvas").getContext("2d"); ctx.font = "1000px SubFace";
  return Object.fromEntries([...chars].map((ch) => [ch, ctx.measureText(ch).width / 1000]));
}, { b64, chars: [...new Set(cards.map((c) => c.say).join(""))].join("") });
await browser.close();
const measure = (s, h) => [...s].reduce((w, ch) => w + (adv[ch] ?? 0.6), 0) * h;
for (const c of cards) { const r = wrap(c.say, { maxW: SUB.maxW, maxH: FACE.max, maxRows: SUB.maxRows, ch: 0.47, measure, minH: 40 }); c.rows = r.rows; c.size = r.h; console.log(`${c.id} ${c.size}px  ${c.rows.join(" / ")}`); }

function encode(file, frames, frameAt) {
  const p = spawn("ffmpeg", ["-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", String(FPS), "-i", "-", "-vf", "scale=out_color_matrix=bt709:out_range=tv", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "16", "-preset", "slow", "-movflags", "+faststart", file], { stdio: ["pipe", "inherit", "inherit"] });
  const done = new Promise((ok, fail) => p.on("close", (code) => (code ? fail(new Error(`ffmpeg ${code}`)) : ok())));
  return (async () => { for (let i = 0; i < frames; i++) { const b = await frameAt(i); if (!p.stdin.write(b)) await new Promise((ok) => p.stdin.once("drain", ok)); } p.stdin.end(); await done; })();
}

// ── HyperFrames project ──────────────────────────────────────────────────────
const write = (rel, text) => fs.writeFileSync(path.join(OUT, rel), text);
const cuts = sections.slice(1).map((s) => s.start);
// wipes[]: { at (voice seconds), kind: "slide-left" }: a white panel then a red one slide in from the right and out to
// the left, the red covering the frame on the cut at `at` (user, 2026-11-30: "white and red screens slide left").
const SL = { in: 0.32, out: 0.3 };
const wipes = (spec.wipes ?? []).map((w, i) => ({ ...w, id: `wipe-${i + 1}`, c: R(w.at) }));
const rows = spec.opener.text.split("\n").length, POPS = [0.5, 0.38, 0.42, 0.55];
const sfx = [
  ...Array.from({ length: rows }, (_, r) => ({ id: `sfx-pop-${r + 1}`, at: 0.24 + r * OPENER.rowGap, s: SFX.pop, vol: POPS[r % 4], lane: 6 + r })),
  ...(TAG && !STAMP ? [{ id: "sfx-pop-tag", at: (TAG.at ?? 0.85) + 0.02, s: SFX.pop, vol: 0.32, lane: 9 }] : []),
  // the stamp: a low thud and a click on the impact (the thud's attack is ~0.02 s in)
  ...(STAMP ? [{ id: "sfx-stamp-thud", at: (TAG.at ?? 0.95) - 0.02, s: SFX.thud, vol: 0.5, lane: 9 }, { id: "sfx-stamp-click", at: (TAG.at ?? 0.95) - 0.01, s: SFX.click, vol: 0.45, lane: 10 }] : []),
  { id: "sfx-whoosh", at: VOICE_AT + 0.06, s: SFX.whoosh, vol: 0.45, lane: 6 },
  ...cuts.map((c, i) => ({ id: `sfx-whoosh-cut-${i + 1}`, at: c - 0.13, s: SFX.whoosh, vol: 0.36, lane: 6 })),
  ...wipes.map((w) => ({ id: `sfx-${w.id}`, at: w.c - 0.16, s: SFX.whoosh, vol: 0.36, lane: 6 })),
  // end.sfxShift moves the end card's sounds (the user's Studio timing, 2026-11-29)
  ...(SWIPE ? [{ id: "sfx-whoosh-end", at: endAt + (spec.end.sfxShift ?? 0) + SW / 2 - 0.16, s: SFX.whoosh, vol: 0.4, lane: 6 }] : []),
  ...(EVENT ? [{ id: "sfx-pop-lockup", at: endAt + (spec.end.sfxShift ?? 0) + EIN + 0.05, s: SFX.pop, vol: 0.42, lane: 7 }, ...spec.end.date.map((b, i) => ({ id: `sfx-pop-date-${i + 1}`, at: endAt + (spec.end.sfxShift ?? 0) + EIN + b.at + 0.24, s: SFX.pop, vol: [0.55, 0.42][i % 2], lane: 8 + i }))]
    : [{ id: "sfx-pop-end", at: endAt + 0.833, s: SFX.pop, vol: 0.5, lane: 7 }]),
];
const mach = sections.find((s) => s.kind === "machine");
write("index.html", `<!doctype html>
<html lang="en" data-resolution="portrait">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=${W}, height=${H}" />
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
    <style>
      * { margin: 0; padding: 0; box-sizing: border-box; }
      html, body { margin: 0; width: ${W}px; height: ${H}px; overflow: hidden; background: ${PAPER}; }
      #root { width: 100%; height: 100%; }
      .footage { position: absolute; left: 0; top: 0; width: ${W}px; height: ${H}px; object-fit: cover; z-index: 1; }
      .insert { position: absolute; inset: 0; z-index: 1; opacity: 0; overflow: hidden; }
      .insert .footage { z-index: auto; }
      #machine { z-index: 1; }
      #subs { z-index: 2; }
      #opener { z-index: 3; }
      #end { z-index: 4; }
      .tx { z-index: 5; overflow: hidden; }
      .tx-panel { position: absolute; inset: 0; background: ${RED}; }
      .slide { z-index: 5; overflow: hidden; }
      .slide-band { position: absolute; top: 0; left: 0; width: ${2 * W}px; height: ${H}px; display: flex; }
      .slide-band i { display: block; width: ${W}px; height: ${H}px; }
      .slide-band i:first-child { background: ${WHITE}; }
      .slide-band i:last-child { background: ${RED}; }
    </style>
  </head>
  <body>
    <!-- ${esc(spec.title)}: generated by workflows/how-things-work/src/build.mjs from content/${slug}.json.
         Edit the spec (or src/machines/${spec.machine}.js) and rebuild; hand edits here are lost on the next build. -->
    <div id="root" data-composition-id="main" data-start="0" data-duration="${total}" data-width="${W}" data-height="${H}">
      <div id="opener" data-composition-id="opener" data-composition-src="compositions/opener.html"
        data-start="0" data-duration="${openerSec}" data-track-index="0" data-track-kind="graphics" data-width="${W}" data-height="${H}"></div>
${sections.map((s) => s.kind === "footage"
    ? s.pieces.map((p) => `      <video id="${p.id}" class="clip footage" data-start="${p.start}" data-duration="${p.dur}" data-track-index="1" src="${p.file}" muted playsinline></video>`).join("\n")
    : `      <div id="machine" data-composition-id="machine" data-composition-src="compositions/machine.html"
        data-start="${s.start}" data-duration="${s.dur}" data-track-index="1" data-track-kind="graphics" data-width="${W}" data-height="${H}"></div>`).join("\n")}
${inserts.map((s) => `      <!-- ${esc(s.why ?? "")} -->
      <div id="${s.id}" class="insert">
${s.pieces.map((p) => `        <video id="${p.id}" class="clip footage" data-start="${p.start}" data-duration="${p.dur}" data-track-index="4" src="${p.file}" muted playsinline></video>`).join("\n")}
      </div>`).join("\n")}
      <div id="subs" data-composition-id="subs" data-composition-src="compositions/subs.html"
        data-start="${VOICE_AT}" data-duration="${voiceDur}" data-track-index="2" data-track-kind="captions" data-width="${W}" data-height="${H}"></div>
${wipes.map((w) => `      <div id="${w.id}" class="clip slide" data-start="${r3(w.c - SL.in)}" data-duration="${r3(SL.in + SL.out)}" data-track-index="0" data-layout-allow-overflow><div class="slide-band"><i></i><i></i></div></div>`).join("\n")}
${cuts.map((c, i) => `      <div id="tx-${i + 1}" class="clip tx" data-start="${r3(c - TX / 2)}" data-duration="${TX}" data-track-index="0" data-layout-allow-overflow><div class="tx-panel"></div></div>`).join("\n")}
      <div id="end" data-composition-id="end" data-composition-src="compositions/end.html"
        data-start="${endAt}" data-duration="${END}" data-track-index="3" data-track-kind="graphics" data-width="${W}" data-height="${H}"></div>
      <audio id="voice" class="clip" data-start="${VOICE_AT}" data-duration="${voiceDur}" data-track-index="5" src="assets/voice.m4a" data-volume="1"></audio>
${sfx.map((x) => `      <audio id="${x.id}" class="clip" data-start="${r3(x.at)}" data-duration="${x.s.dur}" data-track-index="${x.lane}" src="assets/sfx/${x.s.file}" data-volume="${x.vol}"></audio>`).join("\n")}
    </div>
    <script>
      const tl = gsap.timeline({ paused: true });
${wipes.map((w) => `      tl.fromTo("#${w.id} .slide-band", { x: ${W} }, { x: -${W}, duration: ${SL.in}, ease: "power2.in" }, ${r3(w.c - SL.in)});
      tl.to("#${w.id} .slide-band", { x: -${2 * W}, duration: ${SL.out}, ease: "power2.out" }, ${w.c});`).join("\n")}
${cuts.map((c, i) => `      tl.fromTo("#tx-${i + 1} .tx-panel", { yPercent: 100 }, { yPercent: 0, duration: ${TX / 2}, ease: "power3.in" }, ${r3(c - TX / 2)});
      tl.to("#tx-${i + 1} .tx-panel", { yPercent: -100, duration: ${TX / 2}, ease: "power3.out" }, ${c});`).join("\n")}
${EB || SWIPE ? (() => { const last = sections.filter((x) => x.kind === "footage").at(-1)?.pieces.at(-1); if (!last) return "";
  return SWIPE ? `      tl.fromTo("#${last.id}", { x: 0 }, { x: -${W}, duration: ${SW}, ease: "power3.inOut" }, ${endAt});\n` : `      tl.fromTo("#${last.id}", { scale: 1 }, { scale: 1.05, duration: ${EB}, ease: "power2.in" }, ${endAt});\n`; })() : ""}${inserts.map((s) => `      tl.fromTo("#${s.id}", { opacity: 0, scale: 1.08 }, { opacity: 1, scale: 1, duration: ${BLEND}, ease: "power2.out" }, ${r3(R(s.from) - BLEND / 2)});
      tl.to("#${s.id}", { opacity: 0, scale: 1.05, duration: ${BLEND}, ease: "power2.in" }, ${r3(R(s.to) - BLEND / 2)});`).join("\n")}
      window.__timelines["main"] = tl;
    </script>
  </body>
</html>
`);

write("compositions/opener.html", `<template>
  <style>
    #root { position: absolute; inset: 0; overflow: hidden; }
    #opener-slide { position: absolute; inset: 0; background: ${RED}; }
    #opener-video { position: absolute; left: 0; top: 0; width: ${W}px; height: ${H}px; object-fit: cover; }
    @font-face { font-family: "${FACE.family}"; src: url("assets/fonts/Anton-Regular.ttf"); font-weight: 400; }
${STAMP ? `    #opener-tag { position: absolute; left: ${Math.round(OR.x + OR.w * TAG.anchor[0])}px; top: ${Math.round(OR.y + OR.h * TAG.anchor[1])}px; width: 0; height: 0; }
    #opener-tag-plate { position: absolute; left: 0; top: 0; transform: translate(-50%, -50%); }
    #opener-tag-ink { position: absolute; left: 0; top: 0; width: 0; height: 0; }
    #opener-tag-ring { position: absolute; left: -200px; top: -200px; width: 400px; height: 400px; border-radius: 50%; border: 10px solid ${TAG.fill}; opacity: 0; }
    .stamp { position: relative; background: ${TAG.fill}; border-radius: 22px; padding: 26px 44px 22px; font-family: "${FACE.family}"; font-weight: 400;
      font-size: ${TAG.size ?? 120}px; line-height: 1; letter-spacing: 0.02em; color: ${TAG.color}; white-space: nowrap; box-shadow: ${TAG.edge ? `0 0 0 6px ${TAG.edge}, ` : ""}0 12px 0 rgba(0, 0, 0, 0.14); }
    .stamp::after { content: ""; position: absolute; inset: 12px; border: 5px solid ${TAG.color}; border-radius: 14px; }` : `    #opener-tag { position: absolute; left: ${OR.x}px; top: ${Math.round(OR.y + OR.h + TAG_GAP)}px; }`}
${STAMP ? "" : `    #opener-tag-plate { background: #ffffff; border-radius: 22px; padding: 16px 26px; font-family: "${FACE.family}"; font-weight: 400;
      font-size: ${TAG?.size ?? 56}px; line-height: 1.08; color: ${RED}; white-space: nowrap; }`}
  </style>
  <div id="root" data-composition-id="opener" data-width="${W}" data-height="${H}">
    <!-- ${esc(spec.opener.text.replace(/\n/g, " "))}: Poster Studio letters (assets/opener.mp4) -->
    <div id="opener-slide" data-layout-allow-overflow>
      <video id="opener-video" class="clip" data-start="0" data-duration="${openerSec}" data-track-index="0" src="assets/opener.mp4" muted playsinline></video>
${TAG ? (STAMP
    ? `      <div id="opener-tag" class="clip" data-start="0" data-duration="${openerSec}" data-track-index="1" data-layout-allow-overlap><div id="opener-tag-ink"><div id="opener-tag-ring"></div></div><div id="opener-tag-plate"><div id="opener-tag-stamp" class="stamp">${esc(TAG.text)}</div></div></div>\n`
    : `      <div id="opener-tag" class="clip" data-start="0" data-duration="${openerSec}" data-track-index="1"><div id="opener-tag-plate">${esc(TAG.text)}</div></div>\n`) : ""}    </div>
  </div>
  <script>
    const tl = gsap.timeline({ paused: true });
${TAG && !STAMP ? `    tl.fromTo("#opener-tag-plate", { opacity: 0, y: 30, rotationX: 78, transformPerspective: 900, transformOrigin: "0% 100%" }, { opacity: 1, y: 0, rotationX: 0, rotation: -2, duration: 0.42, ease: "back.out(1.5)" }, ${TAG.at ?? 0.85});\n` : ""}${STAMP ? (() => { const at = TAG.at ?? 0.95, rot = TAG.rotate ?? -8, D = 0.2;
    // The stamp drops from above the page (big, more tilted, out of focus in scale) and lands at at; on impact it
    // squashes and settles, an ink ring spreads from it and the letters jolt.
    return `    tl.fromTo("#opener-tag-stamp", { opacity: 0, scale: 2.6, rotation: ${rot - 10}, y: -60 }, { opacity: 1, scale: 1, rotation: ${rot}, y: 0, duration: ${D}, ease: "power4.in" }, ${r3(at - D)});
    tl.to("#opener-tag-stamp", { scaleX: 1.06, scaleY: 0.9, duration: 0.05, ease: "power2.out" }, ${at});
    tl.to("#opener-tag-stamp", { scaleX: 1, scaleY: 1, duration: 0.35, ease: "elastic.out(1, 0.45)" }, ${r3(at + 0.05)});
    tl.fromTo("#opener-tag-ring", { opacity: 0.8, scale: 0.35 }, { opacity: 0, scale: 1.25, duration: 0.45, ease: "power2.out", immediateRender: false }, ${at});
    tl.fromTo("#opener-video", { y: 0 }, { keyframes: [{ y: 12, duration: 0.05 }, { y: -6, duration: 0.07 }, { y: 2, duration: 0.06 }, { y: 0, duration: 0.06 }] }, ${at});\n`; })() : ""}    tl.fromTo("#opener-slide", { yPercent: 0 }, { yPercent: -100, duration: ${WIPE}, ease: "power3.in" }, ${VOICE_AT});
    window.__timelines["opener"] = tl;
  </script>
</template>
`);

// The machine: a canvas drawn by src/machines/<id>.js on every seek, in voice time (v = local + section.from).
// Labels: white plates with an ink hairline, IBM Plex Mono Medium in ink, on an ink leader line to the part.
write("compositions/machine.html", `<template>
  <style>
    @font-face { font-family: "IBM Plex Mono MF"; src: url("assets/fonts/IBMPlexMono-Medium.ttf"); font-weight: 500; }
    #root { position: absolute; inset: 0; background: ${PAPER}; overflow: hidden; }
    #gl { position: absolute; left: 0; top: 0; width: ${W}px; height: ${H}px; }
    #leaders { position: absolute; left: 0; top: 0; width: ${W}px; height: ${H}px; }
    .lbl { position: absolute; left: 0; top: 0; font-family: "IBM Plex Mono MF"; font-weight: 500; font-size: 34px; line-height: 1;
      letter-spacing: 0.02em; color: ${INK}; background: #ffffff; border: 2px solid ${INK}; border-radius: 14px; padding: 14px 20px; white-space: nowrap; opacity: 0; }
    #tag { position: absolute; left: 50%; top: 200px; transform: translateX(-50%); font-family: "IBM Plex Mono MF"; font-weight: 500; white-space: nowrap;
      font-size: 24px; letter-spacing: 0.06em; color: ${INK}; background: ${PAPER}; border: 2px solid ${INK}; border-radius: 10px; padding: 8px 14px; opacity: 0; }
  </style>
  <div id="root" data-composition-id="machine" data-width="${W}" data-height="${H}">
    <canvas id="gl" width="${W}" height="${H}"></canvas>
    <svg id="leaders" viewBox="0 0 ${W} ${H}">
${spec.labels.map((l, i) => `      <g id="ld-${i + 1}-${l.part}" opacity="0"><line x1="0" y1="0" x2="0" y2="0" stroke="${INK}" stroke-width="2.5" /><circle r="9" fill="#ffffff" stroke="${INK}" stroke-width="2.5" /></g>`).join("\n")}
    </svg>
${spec.labels.map((l, i) => `    <div id="lb-${i + 1}-${l.part}" class="lbl">${esc(l.text)}</div>`).join("\n")}
    <div id="tag">${esc(spec.tag)}</div>
  </div>
  <script>
    (function () {
      const INSERTS = ${JSON.stringify((spec.inserts ?? []).map((i) => [i.from, i.to]))}, FROM = ${mach.from}, LABELS = ${JSON.stringify(spec.labels)}, CUES = ${JSON.stringify(spec.cues)}, SHOTS = ${JSON.stringify(spec.shots)};
      window.__timelines["machine"] = gsap.timeline({ paused: true });
      window.__hf = window.__hf || {}; window.__hf.buildReady = window.__hf.buildReady || {};
      let draw = null, last = 0;
      const ease = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * x * (x * (x * 6 - 15) + 10); };
      const els = LABELS.map((l, i) => ({ l, box: document.getElementById("lb-" + (i + 1) + "-" + l.part), g: document.getElementById("ld-" + (i + 1) + "-" + l.part) }));
      for (const e of els) { e.line = e.g.querySelector("line"); e.dot = e.g.querySelector("circle"); }
      function frame(local) {
        last = local; if (!draw) return;
        const v = local + FROM, pts = draw.render(v);
        for (const { l, box, g, line, dot } of els) {
          const k = ease((v - l.from) / 0.35) * (1 - ease((v - l.to + 0.25) / 0.25)), p = pts[l.part];
          if (k <= 0.001 || !p) { box.style.opacity = 0; g.setAttribute("opacity", 0); continue; }
          const bw = box.offsetWidth, bh = box.offsetHeight, dx = l.side === "left" ? -1 : 1;
          let bx = l.side === "left" ? Math.max(70, p.x - 170 - bw) : Math.min(${W} - 70 - bw, p.x + 170);
          let by = Math.max(300, Math.min(${H} - 520, p.y + (l.dy ?? -200)));
          const ex = l.side === "left" ? bx + bw : bx, ey = by + bh / 2;
          box.style.transform = "translate(" + bx + "px," + by + "px) scale(" + (0.85 + 0.15 * k) + ")";
          box.style.transformOrigin = (l.side === "left" ? "100%" : "0%") + " 50%";
          box.style.opacity = k;
          const lx = p.x + (ex - p.x) * k, ly = p.y + (ey - p.y) * k;
          line.setAttribute("x1", p.x); line.setAttribute("y1", p.y); line.setAttribute("x2", lx); line.setAttribute("y2", ly);
          dot.setAttribute("cx", p.x); dot.setAttribute("cy", p.y);
          g.setAttribute("opacity", k);
        }
        const tag = document.getElementById("tag"); let cover = 0; for (const [a, b] of INSERTS) cover = Math.max(cover, ease((v - a + 0.25) / 0.3) * (1 - ease((v - b - 0.05) / 0.3)));
        tag.style.opacity = ease((v - CUES.start - 0.3) / 0.4) * (1 - cover); // hidden while real video covers the 3D
      }
      window.__hf.buildReady["machine"] = (async () => {
        const ds = await import(new URL("assets/ds3d.js", document.baseURI).href);
        const mod = await import(new URL("assets/machine.js", document.baseURI).href);
        await document.fonts.ready;
        draw = mod.create(ds, { canvas: document.getElementById("gl"), width: ${W}, height: ${H}, cues: CUES, shots: SHOTS });
        frame(last);
      })();
      // hf-seek carries the reel (root) time; this section starts at ${mach.start} s
      window.addEventListener("hf-seek", (e) => frame(e.detail.time - ${mach.start}));
      frame(0);
    })();
  </script>
</template>
`);

write("compositions/subs.html", `<template>
  <style>
    @font-face { font-family: "${FACE.family}"; src: url("assets/fonts/Anton-Regular.ttf"); font-weight: 400; }
    #root { position: absolute; inset: 0; }
    .sub { position: absolute; left: 0; right: 0; bottom: ${SAFE_BOTTOM}px; display: flex; justify-content: center; }
    .plate { background: #ffffff; border-radius: 36px; padding: 22px 36px; box-shadow: 0 10px 28px rgba(0, 0, 0, 0.18); }
    .sub-text { font-family: "${FACE.family}"; font-weight: 400; color: ${RED}; text-align: center; white-space: pre; line-height: ${FACE.lineHeight}; }
  </style>
  <div id="root" data-composition-id="subs" data-width="${W}" data-height="${H}">
${cards.map((c, i) => `    <!-- said (draft, ${esc(c.sure)}): ${esc(c.spoken)} -->
    <div id="sub-${c.id}" class="clip sub" data-start="${c.start}" data-duration="${r3(c.end - c.start)}" data-track-index="${i % 2}">
      <div class="plate" id="plate-${c.id}"><div class="sub-text" style="font-size: ${c.size}px">${c.rows.map(esc).join("<br>")}</div></div>
    </div>`).join("\n")}
  </div>
  <script>
    const tl = gsap.timeline({ paused: true });
    const cards = ${JSON.stringify(cards.map((c) => ({ id: c.id, start: c.start, end: c.end })))};
    cards.forEach((c, i) => {
      const p = "#plate-" + c.id, side = i % 2 ? -1 : 1;
      tl.fromTo(p, { opacity: 0, y: 40, rotationX: 78, rotationY: 0, rotation: 0, transformPerspective: 1100, transformOrigin: "50% 100%" },
        { opacity: 1, y: 0, rotationX: 16, rotationY: 9 * side, rotation: -2.5 * side, duration: 0.42, ease: "back.out(1.5)" }, c.start);
      tl.to(p, { opacity: 0, rotationX: 40, duration: 0.13, ease: "power2.in" }, c.end - 0.14);
    });
    window.__timelines["subs"] = tl;
  </script>
</template>
`);

if (EVENT) write("compositions/end.html", `<template>
  <style>
    @font-face { font-family: "IBM Plex Mono R"; src: url("assets/fonts/IBMPlexMono-Regular.ttf"); font-weight: 400; }
    #root { position: absolute; inset: 0; }
    #end-wrap { position: absolute; inset: 0; background: ${RED}; overflow: hidden; }
    #end-video { position: absolute; left: 0; top: 0; width: ${W}px; height: ${H}px; object-fit: cover; }
    #end-lockup { position: absolute; left: ${(W - spec.end.lockupWidth) / 2}px; top: ${spec.end.lockupTop}px; width: ${spec.end.lockupWidth}px; }
    #end-lockup img { display: block; width: 100%; height: auto; }
    #end-lines { position: absolute; left: 60px; right: 60px; top: ${spec.end.linesTop}px; text-align: center; font-family: "IBM Plex Mono R"; font-weight: 400; color: ${WHITE}; }
    .end-line { font-size: ${spec.end.lineSize ?? 46}px; line-height: 1.5; }
    .end-line.small { font-size: ${Math.round((spec.end.lineSize ?? 46) * 0.85)}px; }
  </style>
  <div id="root" data-composition-id="end" data-width="${W}" data-height="${H}">
    <!-- The event call-out: official ${spec.end.lockup ?? "border"} lockup (intact), the date in Poster Studio letters (assets/end.mp4), venue + URL in IBM Plex Mono Regular. -->
    <div id="end-wrap">
    <video id="end-video" class="clip" data-start="0" data-duration="${END}" data-track-index="0" src="assets/end.mp4" muted playsinline></video>
    <div id="end-lockup" class="clip" data-start="0" data-duration="${END}" data-track-index="1"><img id="end-lockup-img" src="assets/lockup.png" alt="Maker Faire Kochi" /></div>
    <div id="end-lines" class="clip" data-start="0" data-duration="${END}" data-track-index="2">
${spec.end.lines.map((l, i) => `      <div class="end-line${l.small ? " small" : ""}" id="end-line-${i + 1}">${esc(l.text)}</div>`).join("\n")}
    </div>
    </div>
  </div>
  <script>
    const tl = gsap.timeline({ paused: true });
${SWIPE ? `    tl.fromTo("#end-wrap", { xPercent: 100 }, { xPercent: 0, duration: ${SW}, ease: "power3.inOut" }, 0);\n` : ""}${EB ? `    tl.fromTo("#end-wrap", { opacity: 0, scale: 1.08 }, { opacity: 1, scale: 1, duration: ${EB}, ease: "power2.out" }, 0);\n` : ""}    tl.fromTo("#end-lockup-img", { scale: 0.6, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.45, ease: "back.out(1.7)", transformOrigin: "50% 50%" }, ${r3(EIN + 0.05)});
    tl.fromTo(".end-line", { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.4, ease: "power3.out", stagger: 0.12 }, ${r3(EIN + (spec.end.linesAt ?? 1.1))});
    window.__timelines["end"] = tl;
  </script>
</template>
`);
else write("compositions/end.html", `<template>
  <style>
    @font-face { font-family: "IBM Plex Mono MF"; src: url("assets/fonts/IBMPlexMono-Medium.ttf"); font-weight: 500; }
    #root { position: absolute; inset: 0; }
    #end-video { position: absolute; left: 0; top: 0; width: ${W}px; height: ${H}px; object-fit: cover; }
    #end-patch { position: absolute; left: 690px; top: 1608px; width: 330px; height: 36px; background: #f4f5f3; }
    #end-label { position: absolute; right: 70px; top: 1614px; width: 700px; text-align: right;
      font-family: "IBM Plex Mono MF"; font-weight: 500; font-size: 24px; line-height: 24px; color: ${INK}; }
  </style>
  <div id="root" data-composition-id="end" data-width="${W}" data-height="${H}">
    <video id="end-video" class="clip" data-start="0" data-duration="${END}" data-track-index="0" src="assets/end.mp4" muted playsinline></video>
    <div id="end-patch" class="clip" data-start="0" data-duration="${END}" data-track-index="1" data-layout-ignore></div>
    <div id="end-label" class="clip" data-start="0" data-duration="${END}" data-track-index="2">${esc(spec.end.label)}</div>
  </div>
  <script>
    window.__timelines["end"] = gsap.timeline({ paused: true });
  </script>
</template>
`);

write("package.json", JSON.stringify({ name, private: true, type: "module", scripts: { dev: `npx --yes ${HF} preview`, check: `npx --yes ${HF} check`, render: `npx --yes ${HF} render --quality delivery --output ${name}.mp4` } }, null, 2) + "\n");
write("hyperframes.json", JSON.stringify({ $schema: "https://hyperframes.heygen.com/schema/hyperframes.json", paths: { blocks: "compositions", components: "compositions/components", assets: "assets" }, media: { autoProxy: true }, authoringSkill: "hyperframes" }, null, 2) + "\n");
write("meta.json", JSON.stringify({ id: name, name: spec.title + (variant ? ` (${variant})` : "") }, null, 2) + "\n");
const ss = (t) => t.toFixed(2);
write("SUBTITLES.md", `# ${spec.title}: subtitles\n\n${spec.status}\n\nSources: ${Object.entries(SOURCES).map(([id, v]) => `${id} = \`${path.basename(v.src)}\``).join(", ")}. Kept voice: ${keep.map((k) => `${k.src}:${k.a}–${k.b} s`).join(", ")}.\n\n| # | Reel time | Clip time | On screen | Spoken (draft) | How sure |\n|---|---|---|---|---|---|\n${cards.map((c, i) => `| ${i + 1} | ${ss(VOICE_AT + c.start)}–${ss(VOICE_AT + c.end)} | ${spec.subtitles[i].src ?? DEF}:${ss(spec.subtitles[i].start)}–${ss(spec.subtitles[i].end)} | ${c.say} | ${c.spoken} | ${c.sure} |`).join("\n")}\n`);
console.log(`project: ${path.relative(REPO, OUT)}  (${total} s: opener 0–${openerSec}, voice ${VOICE_AT}–${endAt}${sections.map((s) => `, ${s.id} ${s.start}–${r3(s.start + s.dur)}`).join("")}, end ${endAt}–${total})`);

// ── Check and render ─────────────────────────────────────────────────────────
const hf = (a, opts = {}) => execFileSync("npx", ["--yes", HF, ...a], { cwd: OUT, encoding: "utf8", maxBuffer: 1 << 28, ...opts });
if (!args.includes("--no-check")) {
  let j; try { j = JSON.parse(hf(["check", "--json"], { stdio: ["ignore", "pipe", "ignore"] })); } catch (e) { j = JSON.parse(e.stdout); }
  const errs = Object.entries(j).filter(([, v]) => v && typeof v === "object" && v.errorCount).map(([k, v]) => `${k}: ${v.errorCount} (${v.findings?.filter((f) => f.severity === "error").map((f) => f.code + ": " + f.message.split("\n")[0]).join("; ")})`);
  console.log(`check: ${j.ok ? "ok" : "FAILED"}${errs.length ? ` ${errs.join(", ")}` : ""}`);
  if (!j.ok) process.exit(1);
}
// --cover=<t>: a still of the reel at t s as cover.png (1080×1920): the cover image, e.g. of the grid variant, whose
// opener letters and stamp sit inside the centred 4:5 crop the profile grid shows.
const coverArg = args.find((a) => a.startsWith("--cover="));
if (coverArg) {
  const t = coverArg.slice(8), before = new Set(fs.existsSync(path.join(OUT, ".hyperframes/artifacts/snapshots")) ? fs.readdirSync(path.join(OUT, ".hyperframes/artifacts/snapshots")) : []);
  hf(["snapshot", "--at", t], { stdio: ["ignore", "pipe", "pipe"] });
  const dir = fs.readdirSync(path.join(OUT, ".hyperframes/artifacts/snapshots")).find((d) => !before.has(d));
  const shot = fs.readdirSync(path.join(OUT, ".hyperframes/artifacts/snapshots", dir)).find((f) => f.startsWith("frame-00"));
  fs.copyFileSync(path.join(OUT, ".hyperframes/artifacts/snapshots", dir, shot), path.join(OUT, "cover.png"));
  console.log(`cover: ${path.relative(REPO, path.join(OUT, "cover.png"))} (t = ${t} s)`);
}
if (args.includes("--render")) {
  hf(["render", "--quality", "delivery", "--output", `${name}.mp4`], { stdio: "inherit" });
  // the stutter check (src/tools/frames.mjs): held frames anywhere but the end card's final still are a fault
  try { console.log(execFileSync("node", [path.join(PKG, "src/tools/frames.mjs"), path.join(OUT, `${name}.mp4`)], { encoding: "utf8" }).trim()); }
  catch (e) { console.log((e.stdout ?? "").trim()); console.error("frames: FAULT (see above)"); }
  console.log(execFileSync("ffprobe", ["-v", "error", "-count_frames", "-select_streams", "v:0", "-show_entries", "stream=width,height,nb_read_frames:format=duration", "-of", "compact", path.join(OUT, `${name}.mp4`)], { encoding: "utf8" }).trim());
}
// --save=<label>: keep this render: <out>/versions/<label>/ gets the MP4, the spec as built and the machine module, so
// a later rebuild never loses a version the user liked (user, 2026-11-30: "save this video, dont lose it").
const saveArg = args.find((a) => a.startsWith("--save="));
if (saveArg) {
  const V = path.join(OUT, "versions", saveArg.slice(7)), mp4 = path.join(OUT, `${name}.mp4`);
  if (!fs.existsSync(mp4)) { console.error(`--save: no ${name}.mp4 yet (render first)`); process.exit(1); }
  fs.mkdirSync(V, { recursive: true });
  fs.copyFileSync(mp4, path.join(V, `${name}.mp4`));
  fs.writeFileSync(path.join(V, `${slug}.spec.json`), JSON.stringify(spec, null, 2));
  fs.copyFileSync(MACHINE, path.join(V, path.basename(MACHINE)));
  if (fs.existsSync(path.join(OUT, "cover.png"))) fs.copyFileSync(path.join(OUT, "cover.png"), path.join(V, "cover.png"));
  console.log(`saved: ${path.relative(REPO, V)}`);
}
