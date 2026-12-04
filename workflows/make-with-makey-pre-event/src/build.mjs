// Make with Makey, pre-event: renders the campaign's carousels (content/pieces.mjs), runs layout QA on every slide,
// and rewrites the campaign's review page.
// usage: node src/build.mjs <piece|all>        (a comma list picks several: who-is-makey,explainer)
//   piece  who-is-makey | stay-tuned | explainer | all
// Writes to MFK_OUT (src/paths.mjs; default <outputRoot>/make-with-makey-campaign/carousels):
// <piece>/<piece>-carousel-NN.png, qa.json; and the review page one folder up (src/review.mjs).
// Exits 1 if any slide fails QA; the failing slides are listed and still written so they can be looked at.
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright-core";
import { ROOT, SRC, OUT, CACHE, CHROME, STUDIO, BRAND, GUIDELINES, rel } from "./paths.mjs";
import { FORMS, PIECES, art } from "../content/pieces.mjs";
import { compose, rules } from "./compose.mjs";
import { renderArt } from "./art.mjs";
import { writeReview } from "./review.mjs";

const [pieceArg, ...extra] = process.argv.slice(2);
if (!pieceArg || extra.length) throw new Error("usage: node src/build.mjs <piece|all>   (a comma list picks several)");
const pieces = pieceArg === "all" ? Object.keys(PIECES) : pieceArg.split(",");
for (const p of pieces) if (!PIECES[p]) throw new Error(`no piece "${p}" (${Object.keys(PIECES).join(", ")})`);
if (!fs.existsSync(path.join(STUDIO, "src/treatment.js"))) throw new Error(`Poster Studio missing (${rel(STUDIO)}): git submodule update --init`);
const form = FORMS.carousel;

// Facts: every slide names the facts it carries, and each one must be in content/facts.json.
const FACTS = JSON.parse(fs.readFileSync(path.join(ROOT, "content/facts.json"), "utf8")).facts;
for (const p of pieces) for (const s of PIECES[p].copy.carousel) {
  if (!Array.isArray(s.facts)) throw new Error(`${p}: a slide doesn't say which facts it carries (facts: [] for none)`);
  for (const id of s.facts) if (!FACTS[id]) throw new Error(`${p}: unknown fact "${id}" (content/facts.json)`);
}

const qaFile = path.join(OUT, "qa.json");
// Earlier results are kept for slides not rebuilt now, except those of pieces no longer in pieces.mjs.
const qaAll = Object.fromEntries(Object.entries(fs.existsSync(qaFile) ? JSON.parse(fs.readFileSync(qaFile, "utf8")) : {}).filter(([, v]) => PIECES[v.piece]));
fs.mkdirSync(OUT, { recursive: true });
// One raster thread: the page is rasterised the same way every run, so the renders repeat byte for byte.
const browser = await chromium.launch({ executablePath: CHROME, args: ["--force-color-profile=srgb", "--font-render-hinting=none", "--num-raster-threads=1", "--disable-gpu-rasterization"] });
let failed = 0;
try {
  const needed = {};
  for (const p of pieces) for (const s of PIECES[p].copy.carousel) if (s.art) needed[s.art] = art(s.art);
  const stills = await renderArt(browser, needed);
  const artUrl = (id) => `/art/${path.basename(stills[id].file)}`;

  for (const p of pieces) {
    const piece = PIECES[p], list = piece.copy.carousel, dir = path.join(OUT, p);
    fs.mkdirSync(dir, { recursive: true });
    const ctx = await browser.newContext({ viewport: { width: form.w, height: form.h }, deviceScaleFactor: form.scale });
    const page = await ctx.newPage();
    page.on("pageerror", (e) => console.error("page error:", e.message));
    let html = "";
    await page.route("http://mfk.local/**", (r) => {
      const u = decodeURIComponent(new URL(r.request().url()).pathname);
      if (u === "/piece.html") return r.fulfill({ body: html, contentType: "text/html; charset=utf-8" });
      const map = [["/brand/", BRAND], ["/guidelines/", GUIDELINES], ["/studio/", STUDIO], ["/art/", CACHE], ["/src/", SRC]];
      const hit = map.find(([pre]) => u.startsWith(pre)), file = hit && path.join(hit[1], u.slice(hit[0].length));
      if (!file || !fs.existsSync(file)) return r.fulfill({ status: 404 });
      r.fulfill({ path: file, contentType: /\.m?js$/.test(file) ? "text/javascript" : undefined });
    });
    for (const [i, slide] of list.entries()) {
      const name = `${p}-carousel-${String(i + 1).padStart(2, "0")}`;
      html = compose(piece, "carousel", form, slide, artUrl);
      await page.goto("http://mfk.local/piece.html");
      const rule = rules(piece, form);
      await page.evaluate(async (fonts) => { window.B = await import("/src/browser.mjs"); await window.B.setup(0, fonts); }, rule.fontsLoaded);
      const problems = await page.evaluate((r) => window.B.qa(r), rule);
      const png = path.join(dir, `${name}.png`);
      await page.screenshot({ path: png, clip: { x: 0, y: 0, width: form.w, height: form.h } });
      // A text-only callout's share of the red field (the frame's inside), for the record.
      const fill = await page.evaluate(() => { const c = document.querySelector("canvas[data-fill-min]"), f = document.querySelector("[data-qa=frame]"); if (!c || !f) return undefined; const r = c.getBoundingClientRect(), q = f.getBoundingClientRect(); return { width: +(r.width / q.width).toFixed(3), height: +(r.height / q.height).toFixed(3) }; });
      qaAll[name] = { piece: p, slide: i + 1, problems, facts: slide.facts, ...(fill ? { calloutFill: fill } : {}) };
      console.log("→", rel(png));
      if (problems.length) { failed++; for (const x of problems) console.error(`  QA ${name}: ${x}`); }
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
if (failed) { console.error(`${failed} slide(s) failed QA`); process.exit(1); }
