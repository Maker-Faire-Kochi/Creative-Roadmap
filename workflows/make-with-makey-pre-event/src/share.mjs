// The shareable package of the guideline page, for an artifact host:
//   <MFK_OUT>/share/index.html + share/assets/   relative links only; images recompressed to WebP, long edge ≤ 1600 px
//   <MFK_OUT>/share/single.html                  the same page as one self-contained file: images (long edge ≤ 720 px)
//                                                and the page's fonts embedded as data URIs; no external requests
// usage: node src/share.mjs          (after the build: it packs what is rendered in MFK_OUT)
// The page carries no paths, account ids or personal names (src/guide.mjs); this script checks the output for paths.
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright-core";
import { OUT, REPO, CHROME, rel } from "./paths.mjs";
import { guideHtml, files, readScores } from "./guide.mjs";
import { PAGE_FONTS } from "./review.mjs";
import { TRACKS, FORMS } from "../content/tracks.mjs";

const SHARE = path.join(OUT, "share"), ASSETS = path.join(SHARE, "assets");
fs.rmSync(SHARE, { recursive: true, force: true });
fs.mkdirSync(path.join(ASSETS, "fonts"), { recursive: true });

const wanted = [...new Set(Object.keys(TRACKS).flatMap((t) => Object.keys(FORMS).flatMap((f) => files(t, f))))].filter((r) => fs.existsSync(path.join(OUT, r)));
const browser = await chromium.launch({ executablePath: CHROME });
const big = {}, small = {};
try {
  const page = await browser.newPage();
  await page.setContent("<!doctype html><meta charset=utf-8>");
  for (const r of wanted) {
    const src = `data:image/png;base64,${fs.readFileSync(path.join(OUT, r)).toString("base64")}`;
    const [a, b] = await page.evaluate(async ({ src, sizes }) => {
      const im = new Image(); im.src = src; await im.decode();
      return sizes.map(([edge, q]) => {
        const k = Math.min(1, edge / Math.max(im.naturalWidth, im.naturalHeight));
        const c = document.createElement("canvas"); c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k);
        const g = c.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(im, 0, 0, c.width, c.height);
        return c.toDataURL("image/webp", q);
      });
    }, { src, sizes: [[1600, 0.84], [720, 0.7]] });
    const name = r.replace(/\//g, "__").replace(/\.png$/, ".webp");
    fs.writeFileSync(path.join(ASSETS, name), Buffer.from(a.split(",")[1], "base64"));
    big[r] = `assets/${name}`; small[r] = b;
  }
} finally { await browser.close(); }

const scores = readScores();
const fontFiles = PAGE_FONTS.map(([fam, w, f]) => ({ fam, w, f: path.join(REPO, f), name: path.basename(f) }));
for (const x of fontFiles) fs.copyFileSync(x.f, path.join(ASSETS, "fonts", x.name));
const css = (url) => fontFiles.map((x) => `@font-face{font-family:"${x.fam}";font-weight:${x.w};font-display:swap;src:url("${url(x)}") format("truetype")}`).join("");
const exists = (r) => !!big[r];
const index = guideHtml({ img: (r) => ({ src: big[r], href: big[r] }), exists, scores, fontCss: css((x) => `assets/fonts/${x.name}`) });
const single = guideHtml({ img: (r) => ({ src: small[r], href: null }), exists, scores, fontCss: css((x) => `data:font/ttf;base64,${fs.readFileSync(x.f).toString("base64")}`) });
fs.writeFileSync(path.join(SHARE, "index.html"), index);
fs.writeFileSync(path.join(SHARE, "single.html"), single);

// Nothing from this computer may leave with the page.
for (const f of ["index.html", "single.html"]) {
  const s = fs.readFileSync(path.join(SHARE, f), "utf8").slice(0, 2e7);
  for (const bad of [REPO, path.dirname(REPO), "file://", "/Users/", "/home/", "C:\\"]) if (s.includes(bad)) throw new Error(`${f} contains a local path (${bad.slice(0, 12)}…)`);
  if (/https?:\/\//.test(s.replace(/https?:\/\/(www\.)?w3\.org[^"]*/g, ""))) console.warn(`${f}: has an external URL; check it`);
}
const size = (p) => { const st = fs.statSync(p); return st.isDirectory() ? fs.readdirSync(p).reduce((n, x) => n + size(path.join(p, x)), 0) : st.size; };
const mb = (n) => `${(n / 1048576).toFixed(1)} MB`;
console.log(`→ ${rel(path.join(SHARE, "index.html"))} + assets/ (${wanted.length} images): ${mb(size(SHARE) - size(path.join(SHARE, "single.html")))}`);
console.log(`→ ${rel(path.join(SHARE, "single.html"))}: ${mb(size(path.join(SHARE, "single.html")))}`);
