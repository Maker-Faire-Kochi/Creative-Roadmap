// The critic's boards: one image per campaign section with everything rendered for it (its carousel, its motion
// poster's key frames, the callout), so a fresh critic sees the piece the way a viewer would, and nothing else.
// Writes <campaign>/critique/<round>/<section>.png and prompt.md (content/critic.md, unchanged).
// usage: node src/critic.mjs <round>        (round: a name for this pass, e.g. r1; one folder per round, kept)
// The critic itself is a fresh sub-agent given only the board and the prompt (README § The loop).
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright-core";
import { ROOT, CHROME, rel } from "./paths.mjs";
import { SECTIONS, sectionFiles } from "./guide.mjs";
import { CAMPAIGN } from "./review.mjs";

const round = process.argv[2];
if (!round || !/^[a-z0-9-]+$/.test(round)) throw new Error("usage: node src/critic.mjs <round>   (letters, digits, hyphens)");
const dir = path.join(CAMPAIGN, "critique", round);
fs.mkdirSync(dir, { recursive: true });
fs.copyFileSync(path.join(ROOT, "content/critic.md"), path.join(dir, "prompt.md"));

const browser = await chromium.launch({ executablePath: CHROME });
try {
  // One board per section: its carousel across the top, then its motion poster's key frames (post, then story).
  for (const sec of SECTIONS) {
    const files = sectionFiles(sec).filter((r) => r.endsWith(".png") && fs.existsSync(path.join(CAMPAIGN, r)));
    if (!files.length) { console.log(`· ${sec.id}: nothing rendered`); continue; }
    const url = (r) => `data:image/png;base64,${fs.readFileSync(path.join(CAMPAIGN, r)).toString("base64")}`;
    const rows = [["carousels/", 520, "Carousel"], ["/post", 460, "Motion poster, post: key frames"], ["/story", 560, "Motion poster, story: key frames"], ["teaser/", 560, "Callout: post and story"]];
    const html = rows.map(([k, h, label]) => { const list = files.filter((r) => r.includes(k)); return list.length ? `<div class="lab">${label}</div><div class="r">${list.map((r) => `<img src="${url(r)}" style="height:${h}px">`).join("")}</div>` : ""; }).join("");
    const page = await browser.newPage({ viewport: { width: 2400, height: 1600 } });
    await page.setContent(`<style>body{margin:0;background:#9a9a9a;width:2400px;font:22px monospace;color:#fff}.r{display:flex;gap:14px;padding:0 14px 14px;flex-wrap:wrap}.lab{padding:10px 14px 6px}img{display:block}</style>${html}`);
    await page.evaluate(async () => { for (const i of document.images) await i.decode(); });
    const out = path.join(dir, `${sec.id}.png`);
    await page.screenshot({ path: out, fullPage: true });
    await page.close();
    console.log("→", rel(out));
  }
} finally { await browser.close(); }
console.log("→", rel(path.join(dir, "prompt.md")));
