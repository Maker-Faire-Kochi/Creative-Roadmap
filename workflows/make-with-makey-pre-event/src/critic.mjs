// The critic's boards: one image per track with everything already rendered for it (the carousel across the top,
// then the story, poster and banner, the live-action frames, the motion and explainer frames and covers, the small
// pieces), so a fresh critic sees the track the way a viewer would, and nothing else. Writes <MFK_OUT>/critique/<round>/<track>.png and prompt.md (content/critic.md, unchanged).
// usage: node src/critic.mjs <round>        (round: a name for this pass, e.g. r1; one folder per round, kept)
// The critic itself is a fresh sub-agent given only the board and the prompt (README § The loop).
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright-core";
import { ROOT, OUT, CHROME, rel } from "./paths.mjs";
import { TRACKS, FORMS } from "../content/tracks.mjs";
import { files } from "./guide.mjs";

const round = process.argv[2];
if (!round || !/^[a-z0-9-]+$/.test(round)) throw new Error("usage: node src/critic.mjs <round>   (letters, digits, hyphens)");
const dir = path.join(OUT, "critique", round);
fs.mkdirSync(dir, { recursive: true });
fs.copyFileSync(path.join(ROOT, "content/critic.md"), path.join(dir, "prompt.md"));

const browser = await chromium.launch({ executablePath: CHROME });
try {
  for (const t of Object.keys(TRACKS)) {
    const fl = (f) => files(t, f).filter((x) => !/-key\d/.test(x) && fs.existsSync(path.join(OUT, x)));
    const need = Object.keys(FORMS).filter((f) => TRACKS[t].copy[f] && !fl(f).length);
    if (need.length) throw new Error(`${t}: render these forms first: ${need.join(", ")}`);
    const url = (x) => `data:image/png;base64,${fs.readFileSync(path.join(OUT, x)).toString("base64")}`;
    const row = (list, h, label) => `<div class="lab">${label}</div><div class="r">${list.map((x) => `<img src="${url(x)}" style="height:${h}px">`).join("")}</div>`;
    const base = (f) => fl(f).filter((x) => !/-4x5/.test(x));
    const page = await browser.newPage({ viewport: { width: 2400, height: 1600 } });
    await page.setContent(`<style>body{margin:0;background:#9a9a9a;width:2400px;font:22px monospace;color:#fff}.r{display:flex;gap:16px;padding:0 16px 16px;align-items:flex-start;flex-wrap:wrap}.lab{padding:10px 16px 6px}img{display:block}</style>
      ${row(base("carousel"), 575, "Feed carousel, 5 slides")}
      ${row([...base("story"), ...base("poster"), ...base("banner")], 760, "Story · A4 poster · banner")}
      ${row(base("live"), 640, "Live-action video: opener, subtitle card over footage (grey placeholder), lower third, moment, end card")}
      ${row([...base("beat"), ...base("explainer"), ...base("difference"), ...base("cover")], 640, "Motion poster beat (3 key frames) · explainer frame · difference-reel frame (if any) · video cover")}
      ${row([...base("thumb"), ...base("sticker"), ...base("highlight"), ...base("reminder")], 520, "YouTube thumbnail · sticker (transparent) · highlight cover · story reminder")}`);
    await page.evaluate(async () => { for (const i of document.images) await i.decode(); });
    const out = path.join(dir, `${t}.png`);
    await page.screenshot({ path: out, fullPage: true });
    await page.close();
    console.log("→", rel(out));
  }
} finally { await browser.close(); }
console.log("→", rel(path.join(dir, "prompt.md")));
