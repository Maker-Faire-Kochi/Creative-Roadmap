// Awareness carousels: 19 topics in the pre-event look (src/looks.mjs), post (1080×1350) and story (1080×1920), in
// English or Manglish (--lang=ml). The look's code is the Make with Makey pre-event workflow's, reused unchanged:
// its compose.mjs writes each slide's page, its browser.mjs letters Studio Sans, fits the type and runs QA, its art.mjs
// draws the 3D stills (with this workflow's src/studio-stills.mjs on the motion posters' stage).
// Copy: content/topics.mjs (+ topics-ml.mjs), words and order unchanged. Illustrations: content/studio-assets.mjs.
// usage: node src/build.mjs [--look=pre-event] [--lang=ml] [topicPrefix ...]
// Writes $MFK_OUT (src/paths.mjs; default <outputRoot>/awareness-carousels-pre-event):
//   [ml/]<topic>/pre-event/<post|story>/NN.png, [ml/]<topic>/pre-event/_strip-<post|story>.jpg,
//   build/qa-report[-ml].json, build/look.json. Exits 1 if any slide fails QA (the slides are still written).
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright-core";
import { OUT, WORK, CACHE, CHROME, BRAND, GUIDELINES, PRE, STUDIO, rel } from "./paths.mjs";
import { lookFromArgs, DESIGN } from "./looks.mjs";
import { TOPICS } from "../content/topics.mjs";
import { TOPICS_ML } from "../content/topics-ml.mjs";
import { STUDIO_ASSETS, CTA_ART } from "../content/studio-assets.mjs";
import { FORMS } from "../../make-with-makey-pre-event/content/pieces.mjs";
import { compose, rules } from "../../make-with-makey-pre-event/src/compose.mjs";
import { renderArt } from "../../make-with-makey-pre-event/src/art.mjs";
import { EVENT } from "../../../content/event.mjs";

const LOOK = lookFromArgs();
const ARGS = process.argv.slice(2);
const KNOWN = /^--(look=.+|lang=ml)$/;
for (const a of ARGS) if (a.startsWith("--") && !KNOWN.test(a)) { console.error(`${a}: not a flag of this build (README § Commands; designs A–E and their flags were retired 2026-12-16)`); process.exit(2); }
const ML = ARGS.includes("--lang=ml");
const only = ARGS.filter((a) => !a.startsWith("--"));
if (!fs.existsSync(path.join(STUDIO, "src/treatment.js"))) throw new Error(`Poster Studio missing (${rel(STUDIO)}): git submodule update --init`);

// Copy: the Manglish edition takes slides (and captions) from topics-ml.mjs, everything else from topics.mjs.
const SRC = ML ? Object.fromEntries(Object.entries(TOPICS).map(([k, t]) => [k, { ...t, ...TOPICS_ML[k] }])) : TOPICS;
const keys = Object.keys(SRC).filter((k) => !only.length || only.some((o) => k.startsWith(o) || DESIGN.startsWith(o)));
if (!keys.length) throw new Error(`no topic matches ${only.join(" ")}`);

// ── the copy → the pre-event look's slides ───────────────────────────────────────────────────────────────────────
// Studio Sans letters a cover or a CTA when every character is one it draws (A–Z, 0–9 and . , : ’ ' ? ! - = & / + ( ))
// and the rows are short enough to stay poster-sized: at most 4 rows, the longest at most 16 letters (a word gap
// counts 0.55). Otherwise (Malayalam, an ellipsis, curly quotes, a long row) the same words are set in Anton.
const STUDIO_OK = /^[A-Z0-9 .,:’'?!\-=&/+()]*$/;
const MAX_ROWS = 4, MAX_LETTERS = 16;
const letters = (r) => r.replace(/ /g, "").length + 0.55 * (r.split(" ").length - 1);
function studioRows(lines) {
  const rows = lines.map((l) => l.toUpperCase()), plain = rows.map((r) => r.replace(/[*~]/g, ""));
  if (plain.some((r) => !STUDIO_OK.test(r)) || rows.length > MAX_ROWS || Math.max(...plain.map(letters)) > MAX_LETTERS) return null;
  return rows.join("\n");
}
// The sign-off on every final slide: the event's confirmed date from content/event.json, where COMING SOON stood until
// the owner confirmed the dates (2027-01-01).
const SIGNOFF = EVENT.dates.label;
// Sizes per form: the statement box, and the CTA's Studio block (its box is 1.2 × this wide: the whole column).
// A statement of 4 or more lines gets a taller box (its picture's box gives the room up), so the type stays large.
const SIZE = { carousel: { headH: [430, 500, 760], ctaMaxh: 780 }, story: { headH: [560, 640, 900], ctaMaxh: 780 } };
const headH = (z, lines) => z.headH[lines <= 3 ? 0 : lines === 4 ? 1 : 2];
const ON_RED = "lines onred";

/** One topic → its slides for compose(): the cover, the inside slides, the CTA. Art ids are `<topic>-<n>`.
 *  `shape(id)`: a still's width / height. A wide CTA picture goes above the words, across the column (flip); a tall
 *  one (Makey) stands beside the lockup, as in the pre-event CTA. */
function slidesOf(key, T, formId, shape) {
  const assets = STUDIO_ASSETS[key] || [], n = T.slides.length, z = SIZE[formId];
  if (assets.length && assets.length !== n) throw new Error(`content/studio-assets.mjs ${key}: ${assets.length} slots for ${n} slides`);
  let inside = 0;
  return T.slides.map((sl, i) => {
    const text = sl.lines?.join("\n"), id = `${key}-${i + 1}`;
    if (i === n - 1) {
      // The CTA: the topic's own CTA lines, then the event date on a white plate, the border lockup and the picture.
      if (!sl.cta) throw new Error(`${key}: the last slide isn't a CTA`);
      const rows = studioRows(sl.lines);
      return { kind: "cta", ...(rows ? { cta: rows, ctaMaxh: z.ctaMaxh } : { ctaHead: text, headCls: ON_RED }), body: SIGNOFF, plate: true, art: id, flip: shape(id) > 1.2 };
    }
    if (i === 0) {
      if (sl.stat) throw new Error(`${key}: a stat can't be the cover`);
      const rows = studioRows(sl.lines);
      return rows ? { kind: "cover", callout: rows, textOnly: true } : { kind: "cover", head: text, headCls: ON_RED };
    }
    if (sl.stat) return { kind: "stat", stat: sl.stat, label: sl.label };
    if (!assets[i]) throw new Error(`content/studio-assets.mjs ${key}: slide ${i + 1} has no illustration`);
    return { kind: "point", head: text, art: id, flip: inside++ % 2 === 1, headH: headH(z, sl.lines.length), headCls: "lines" };
  });
}
/** The still for each slide that has a picture: its slot in studio-assets.mjs (the CTA's defaults to CTA_ART). */
function stillsOf(key, T) {
  const assets = STUDIO_ASSETS[key] || [], out = {};
  T.slides.forEach((sl, i) => {
    if (i === 0 || sl.stat) return;
    const spec = i === T.slides.length - 1 ? assets[i] || CTA_ART : assets[i];
    if (spec) out[`${key}-${i + 1}`] = spec;
  });
  return out;
}

// The look, per language: Anton statements keep the copy's line breaks (one row per line, never re-wrapped); Manglish
// is in sentence case with Baloo Chettan 2 ExtraBold for its Malayalam letters and more leading. On the red grounds
// the accent is ink (designs A–E's red slide did the same); a struck word takes a bar in the accent colour.
const piece = (() => {
  const b = LOOK.base, css = { ...b.css };
  if (ML) Object.assign(css, { head: `400 1em/1.3 Anton, "Baloo Chettan 2", "Noto Sans Malayalam"`, headCase: "none" });
  return { ...b, n: 0, name: "Awareness", css };
})();
const EXTRA_CSS = `.lines{white-space:nowrap;text-wrap:nowrap}.strk{text-decoration:line-through;text-decoration-thickness:.1em;text-decoration-color:${piece.colours.accent};text-decoration-skip-ink:none}.onred .acc{color:#222222}.onred .strk{text-decoration-color:#222222}`;
const page = (formId, s, A) => compose(piece, formId, FORMS[formId], s, A).replace("</style>", `${EXTRA_CSS}</style>`)
  // Studio Sans accents and strikes on the red grounds: ink (src/browser.mjs reads data-acc and data-strike).
  .replaceAll("<canvas ", '<canvas data-acc="#222222" data-strike="#222222" ');

// ── render ──────────────────────────────────────────────────────────────────────────────────────────────────────
fs.mkdirSync(WORK, { recursive: true });
fs.writeFileSync(path.join(WORK, "look.json"), JSON.stringify({ look: LOOK.key, name: LOOK.name, design: DESIGN }, null, 2) + "\n"); // package.mjs reads it
const FMT = { post: "carousel", story: "story" }; // output folder → the pre-event form
// One raster thread: the page is rasterised the same way every run, so the renders repeat byte for byte.
const browser = await chromium.launch({ executablePath: CHROME, args: ["--force-color-profile=srgb", "--font-render-hinting=none", "--num-raster-threads=1", "--disable-gpu-rasterization"] });
const report = [];
try {
  const needed = {};
  for (const k of keys) Object.assign(needed, stillsOf(k, SRC[k]));
  const stills = await renderArt(browser, needed, { cache: CACHE });
  const artUrl = (id) => `/art/${path.basename(stills[id].file)}`;
  const serve = (pg, html) => pg.route("http://mfk.local/**", (r) => {
    const u = decodeURIComponent(new URL(r.request().url()).pathname);
    if (u === "/slide.html") return r.fulfill({ body: html.current, contentType: "text/html; charset=utf-8" });
    const map = [["/brand/", BRAND], ["/guidelines/", GUIDELINES], ["/studio/", STUDIO], ["/art/", CACHE], ["/src/", path.join(PRE, "src")], ["/out/", OUT]];
    const hit = map.find(([pre]) => u.startsWith(pre)), file = hit && path.join(hit[1], u.slice(hit[0].length));
    if (!file || !fs.existsSync(file)) return r.fulfill({ status: 404 });
    r.fulfill({ path: file, contentType: /\.m?js$/.test(file) ? "text/javascript" : undefined });
  });
  for (const [fmt, formId] of Object.entries(FMT)) {
    const form = FORMS[formId], rule = rules(piece, form), html = { current: "" };
    const ctx = await browser.newContext({ viewport: { width: form.w, height: form.h }, deviceScaleFactor: form.scale });
    const pg = await ctx.newPage();
    pg.on("pageerror", (e) => console.error("page error:", e.message));
    await serve(pg, html);
    for (const k of keys) {
      const T = SRC[k], base = path.join(ML ? path.join(OUT, "ml") : OUT, k, DESIGN), dir = path.join(base, fmt), issues = [];
      fs.rmSync(dir, { recursive: true, force: true });
      fs.mkdirSync(dir, { recursive: true });
      for (const [i, s] of slidesOf(k, T, formId, (id) => stills[id].w / stills[id].h).entries()) {
        html.current = page(formId, s, artUrl);
        await pg.goto("http://mfk.local/slide.html");
        // Baloo Chettan 2 covers Malayalam only (unicode-range), so load it with a Malayalam letter.
        await pg.evaluate(async (fonts) => { await document.fonts.load('800 40px "Baloo Chettan 2"', "മ"); window.B = await import("/src/browser.mjs"); await window.B.setup(0, fonts); }, rule.fontsLoaded);
        const problems = await pg.evaluate((r) => window.B.qa(r), rule);
        if (await pg.evaluate(() => /[ഀ-ൿ]/.test(document.body.innerText) && !document.fonts.check('800 100px "Baloo Chettan 2"', "മ"))) problems.push("Malayalam font not loaded");
        issues.push(...problems.map((p) => `slide ${i + 1}: ${p}`));
        await pg.screenshot({ path: path.join(dir, `${String(i + 1).padStart(2, "0")}.png`), clip: { x: 0, y: 0, width: form.w, height: form.h } });
      }
      // The strip: the whole carousel side by side, for review.
      const n = T.slides.length, strip = await browser.newPage({ viewport: { width: n * form.w, height: form.h } });
      await serve(strip, { current: `<!doctype html><body style="margin:0;display:flex">${Array.from({ length: n }, (_, i) => `<img src="/out/${path.relative(OUT, dir).split(path.sep).join("/")}/${String(i + 1).padStart(2, "0")}.png" width="${form.w}" height="${form.h}">`).join("")}</body>` });
      await strip.goto("http://mfk.local/slide.html");
      await strip.evaluate(() => Promise.all([...document.images].map((im) => im.decode())));
      await strip.screenshot({ path: path.join(base, `_strip-${fmt}.jpg`), type: "jpeg", quality: 82 });
      await strip.close();
      report.push({ topic: k, style: DESIGN, format: fmt, slides: n, issues });
      console.log(`${ML ? "ml " : ""}${k} ${fmt}: ${issues.length ? "ISSUES " + issues.join(" | ") : "ok"}`);
    }
    await ctx.close();
  }
} finally {
  await browser.close();
}
const qaFile = path.join(WORK, ML ? "qa-report-ml.json" : "qa-report.json");
fs.writeFileSync(qaFile, JSON.stringify({ generated: new Date().toISOString(), look: LOOK.key, renders: report, issues: report.reduce((sum, r) => sum + r.issues.length, 0) }, null, 2));
console.log("→", rel(qaFile));
if (report.some((r) => r.issues.length)) process.exitCode = 1;
