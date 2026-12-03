// The critic's boards: one image per track with everything already rendered for it (the carousel across the top,
// then the story, the poster and the banner), so a fresh critic sees the track the way a viewer would, and nothing
// else. Writes <MFK_OUT>/critique/<round>/<track>.png and prompt.md (content/critic.md, unchanged).
// usage: node src/critic.mjs <round>        (round: a name for this pass, e.g. r1; one folder per round, kept)
// The critic itself is a fresh sub-agent given only the board and the prompt (README § The loop).
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright-core";
import { ROOT, OUT, CHROME, rel } from "./paths.mjs";
import { TRACKS } from "../content/tracks.mjs";

const round = process.argv[2];
if (!round || !/^[a-z0-9-]+$/.test(round)) throw new Error("usage: node src/critic.mjs <round>   (letters, digits, hyphens)");
const dir = path.join(OUT, "critique", round);
fs.mkdirSync(dir, { recursive: true });
fs.copyFileSync(path.join(ROOT, "content/critic.md"), path.join(dir, "prompt.md"));

const browser = await chromium.launch({ executablePath: CHROME });
try {
  for (const t of Object.keys(TRACKS)) {
    const f = (n) => path.join(OUT, t, `${t}-${n}.png`);
    const slides = [1, 2, 3, 4, 5].map((i) => f(`carousel-0${i}`)), rest = ["story", "poster", "banner"].map(f);
    const missing = [...slides, ...rest].filter((x) => !fs.existsSync(x));
    if (missing.length) throw new Error(`${t}: render these first: ${missing.map(rel).join(", ")}`);
    const url = (x) => `data:image/png;base64,${fs.readFileSync(x).toString("base64")}`;
    const page = await browser.newPage({ viewport: { width: 2400, height: 1600 } });
    await page.setContent(`<style>body{margin:0;background:#9a9a9a;width:2400px}.r{display:flex;gap:16px;padding:16px;align-items:flex-start}img{display:block}</style>
      <div class="r">${slides.map((s) => `<img src="${url(s)}" style="width:${(2400 - 32 - 64) / 5}px">`).join("")}</div>
      <div class="r"><img src="${url(rest[0])}" style="height:900px"><img src="${url(rest[1])}" style="height:900px"><img src="${url(rest[2])}" style="height:${Math.round(900 * 1080 / 1920)}px"></div>`);
    await page.evaluate(async () => { for (const i of document.images) await i.decode(); });
    const out = path.join(dir, `${t}.png`);
    await page.screenshot({ path: out, fullPage: true });
    await page.close();
    console.log("→", rel(out));
  }
} finally { await browser.close(); }
console.log("→", rel(path.join(dir, "prompt.md")));
