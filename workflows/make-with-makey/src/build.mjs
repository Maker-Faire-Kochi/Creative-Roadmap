// Make with Makey teasers: one spec (content/<slug>.json) → post and story.
//   1. Makey's cut-out (src/makey.mjs)
//   2. the Poster Studio's own exports (src/studio.mjs)
//   3. the COMING SOON block over them (src/compose.mjs)
// usage: node src/build.mjs [slug=coming-soon] [--video]     (MFK_OUT=<folder> for a scratch run)
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright-core";
import { ROOT, OUT, CHROME, rel } from "./paths.mjs";
import { makeyCutout } from "./makey.mjs";
import { studioExports } from "./studio.mjs";
import { compose } from "./compose.mjs";

const args = process.argv.slice(2), video = args.includes("--video");
const slug = args.find((a) => !a.startsWith("--")) || "coming-soon";
const specFile = path.join(ROOT, "content", `${slug}.json`);
if (!fs.existsSync(specFile)) throw new Error(`no spec: ${rel(specFile)}`);
const spec = JSON.parse(fs.readFileSync(specFile, "utf8"));
if (spec.slug !== slug) throw new Error(`${rel(specFile)}: slug is "${spec.slug}"`);

const cache = path.join(OUT, "_cache"), dir = path.join(OUT, "_studio");
for (const d of [cache, dir]) fs.mkdirSync(d, { recursive: true });
const tmp = fs.mkdtempSync(path.join(cache, "block-"));
const browser = await chromium.launch({ executablePath: CHROME, headless: !process.env.HEADED, args: ["--force-color-profile=srgb", "--autoplay-policy=no-user-gesture-required"] });
try {
  const cutout = await makeyCutout(browser, spec, cache);
  const exports = await studioExports(browser, spec, { cutout, dir, video });
  for (const f of await compose(browser, spec, exports, { out: OUT, tmp })) console.log("→", rel(f));
} finally {
  await browser.close();
  fs.rmSync(tmp, { recursive: true, force: true });
}
