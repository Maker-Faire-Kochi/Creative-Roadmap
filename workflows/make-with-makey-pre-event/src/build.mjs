// Make with Makey, pre-event: renders a track's pieces in a form, runs layout QA on each, and rewrites the review page.
// usage: node src/build.mjs <track|all> <form|all> [--frames] [--video]      (a comma list picks several)
//   track  a track id from content/tracks.mjs (makey-says-hi, show-your-work, problem-first, your-questions), or all
//   form   a form id from FORMS in content/tracks.mjs (carousel, story, live, beat, explainer, difference, cover, thumb,
//          poster, banner, sticker, highlight, reminder), or all
//   --frames  the story's three key frames of the Studio's 8-second letter loop, as stills
//   --video   the story's 8-second silent loop as MP4 (ffmpeg); only when the user asks for video
// Writes to MFK_OUT (src/paths.mjs): <track>/<track>-<form>[-NN].png (the cover also -4x5.png, its grid crop), qa.json
// and index.html (the review page: the guideline sheet over these renders).
// A track may leave out an optional form (`skip` in tracks.mjs, with the reason); the build says so and moves on.
// Exits 1 if any piece fails QA; the failing pieces are listed and still written so they can be looked at.
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { chromium } from "playwright-core";
import { ROOT, SRC, OUT, CACHE, CHROME, STUDIO, BRAND, GUIDELINES, rel } from "./paths.mjs";
import { FORMS, TRACKS, art } from "../content/tracks.mjs";
import { compose, rules } from "./compose.mjs";
import { renderArt } from "./art.mjs";
import { writeReview } from "./review.mjs";

const args = process.argv.slice(2);
const flags = new Set(args.filter((a) => a.startsWith("--")));
const [trackArg, formArg] = args.filter((a) => !a.startsWith("--"));
for (const f of flags) if (!["--frames", "--video"].includes(f)) throw new Error(`unknown flag ${f}`);
if (!trackArg || !formArg) throw new Error("usage: node src/build.mjs <track|all> <form|all> [--frames] [--video]");
// A comma list picks several (e.g. problem-first,your-questions carousel,story).
const tracks = trackArg === "all" ? Object.keys(TRACKS) : trackArg.split(",");
const forms = formArg === "all" ? Object.keys(FORMS) : formArg.split(",");
for (const t of tracks) if (!TRACKS[t]) throw new Error(`no track "${t}" (${Object.keys(TRACKS).join(", ")})`);
for (const f of forms) if (!FORMS[f]) throw new Error(`no form "${f}" (${Object.keys(FORMS).join(", ")})`);
if ((flags.has("--frames") || flags.has("--video")) && !forms.includes("story")) throw new Error("--frames and --video are for the story form");
if (!fs.existsSync(path.join(STUDIO, "src/treatment.js"))) throw new Error(`Poster Studio missing (${rel(STUDIO)}): git submodule update --init`);

// Facts: every piece names the facts it carries, and each one must be in content/facts.json.
const FACTS = JSON.parse(fs.readFileSync(path.join(ROOT, "content/facts.json"), "utf8")).facts;
const pieces = (t, f) => {
  const c = TRACKS[t].copy[f];
  if (!c) { if (TRACKS[t].skip?.[f]) return []; throw new Error(`${t} has no ${f}, and no reason to leave it out (skip)`); }
  return Array.isArray(c) ? c : [c];
};
for (const t of tracks) for (const f of forms) for (const p of pieces(t, f)) {
  if (!Array.isArray(p.facts)) throw new Error(`${t} ${f}: a piece doesn't say which facts it carries (facts: [] for none)`);
  for (const id of p.facts) if (!FACTS[id]) throw new Error(`${t} ${f}: unknown fact "${id}" (content/facts.json)`);
}

const qaFile = path.join(OUT, "qa.json");
// Earlier results are kept for pieces not rebuilt now, except those of tracks no longer in tracks.mjs.
const qaAll = Object.fromEntries(Object.entries(fs.existsSync(qaFile) ? JSON.parse(fs.readFileSync(qaFile, "utf8")) : {}).filter(([, v]) => TRACKS[v.track]));
fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: CHROME, args: ["--force-color-profile=srgb", "--font-render-hinting=none", "--num-raster-threads=1", "--disable-gpu-rasterization"] });
let failed = 0;
try {
  const needed = {};
  const artIds = (p) => [p.art, p.side, p.left?.art, p.right?.art].filter(Boolean);
  for (const t of tracks) for (const f of forms) for (const p of pieces(t, f)) for (const id of artIds(p)) needed[id] = art(id);
  // The explainer's caption Makey in the bubble track.
  if (forms.includes("explainer") && tracks.includes("makey-says-hi")) needed["makey-3q"] = art("makey-3q");
  const stills = await renderArt(browser, needed);
  const artUrl = (id) => `/art/${path.basename(stills[id].file)}`;

  for (const t of tracks) for (const f of forms) {
    const track = TRACKS[t], form = FORMS[f], list = pieces(t, f);
    if (!list.length) { console.log(`· ${t} ${f}: left out (${TRACKS[t].skip[f]})`); continue; }
    const dir = path.join(OUT, t);
    fs.mkdirSync(dir, { recursive: true });
    const ctx = await browser.newContext({ viewport: { width: form.w, height: form.h }, deviceScaleFactor: form.scale });
    const page = await ctx.newPage();
    page.on("pageerror", (e) => console.error("page error:", e.message));
    let html = "";
    await page.route("http://mfk.local/**", (r) => {
      const u = decodeURIComponent(new URL(r.request().url()).pathname);
      if (u === "/piece.html") return r.fulfill({ body: html, contentType: "text/html; charset=utf-8" });
      const map = [["/brand/", BRAND], ["/guidelines/", GUIDELINES], ["/studio/", STUDIO], ["/art/", CACHE], ["/src/", SRC]];
      const hit = map.find(([p]) => u.startsWith(p)), file = hit && path.join(hit[1], u.slice(hit[0].length));
      if (!file || !fs.existsSync(file)) return r.fulfill({ status: 404 });
      r.fulfill({ path: file, contentType: /\.m?js$/.test(file) ? "text/javascript" : undefined });
    });
    for (const [i, piece] of list.entries()) {
      const name = list.length > 1 ? `${t}-${f}-${String(i + 1).padStart(2, "0")}` : `${t}-${f}`;
      html = compose(track, f, form, piece, artUrl, i, list.length);
      await page.goto("http://mfk.local/piece.html");
      const rule = rules(track, form);
      await page.evaluate(async (fonts) => { window.B = await import("/src/browser.mjs"); await window.B.setup(0, fonts); }, rule.fontsLoaded);
      const problems = await page.evaluate((r) => window.B.qa(r), rule);
      const png = path.join(dir, `${name}.png`);
      await page.screenshot({ path: png, clip: { x: 0, y: 0, width: form.w, height: form.h }, omitBackground: !!form.transparent });
      const files = [rel(png)];
      if (form.crop) {
        const crop = path.join(dir, `${name}-4x5.png`);
        await page.screenshot({ path: crop, clip: { x: 0, y: form.crop.y, width: form.w, height: form.crop.h } });
        files.push(rel(crop));
      }
      if (f === "story" && flags.has("--frames")) {
        for (const [k, s] of [2.0, 4.0, 6.0].entries()) {
          await page.evaluate((ph) => window.B.redraw(ph), s / 8);
          const kf = path.join(dir, `${name}-key${k + 1}.png`);
          await page.screenshot({ path: kf, clip: { x: 0, y: 0, width: form.w, height: form.h } });
          files.push(rel(kf));
        }
        await page.evaluate(() => window.B.redraw(0));
      }
      if (f === "story" && flags.has("--video")) files.push(rel(await loop(page, form, path.join(dir, `${name}.mp4`))));
      qaAll[name] = { track: t, form: f, piece: i + 1, problems, facts: piece.facts };
      for (const x of files) console.log("→", x);
      if (problems.length) { failed++; for (const p of problems) console.error(`  QA ${name}: ${p}`); }
    }
    await ctx.close();
  }
} finally {
  await browser.close();
}
const sorted = Object.fromEntries(Object.entries(qaAll).sort(([a], [b]) => a.localeCompare(b)));
fs.writeFileSync(qaFile, JSON.stringify(sorted, null, 2) + "\n");
console.log("→", rel(qaFile));
console.log("→", rel(writeReview(sorted)));
if (failed) { console.error(`${failed} piece(s) failed QA`); process.exit(1); }

/** The story's 8-second loop (the Studio's own letter loop, phase = t / 8) at 30 fps, silent, H.264. */
async function loop(page, form, file) {
  const fps = 30, frames = 8 * fps;
  const ff = spawn("ffmpeg", ["-loglevel", "error", "-y", "-f", "image2pipe", "-framerate", String(fps), "-i", "-", "-vf", "format=yuv420p", "-c:v", "libx264", "-crf", "18", "-preset", "medium", "-movflags", "+faststart", "-an", file], { stdio: ["pipe", "inherit", "inherit"] });
  const done = new Promise((ok, no) => ff.on("close", (c) => (c ? no(new Error(`ffmpeg exited ${c}`)) : ok())));
  for (let i = 0; i < frames; i++) {
    await page.evaluate((ph) => window.B.redraw(ph), i / frames);
    const buf = await page.screenshot({ clip: { x: 0, y: 0, width: form.w, height: form.h } });
    if (!ff.stdin.write(buf)) await new Promise((ok) => ff.stdin.once("drain", ok));
  }
  ff.stdin.end();
  await done;
  return file;
}
