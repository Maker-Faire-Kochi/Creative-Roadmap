// Chrome for the pictures drawn over the footage and for the ending: a plain canvas, in software. Page elements that slide or fade
// came out a shade different on a few pixels from run to run, on the graphics chip and off it; a canvas repeats exactly (2026-12-27).
import path from "node:path"; import { createRequire } from "node:module";
import { REPO } from "./paths.mjs"; import { route, preflight } from "../../make-with-makey-fusion/src/browser.mjs"; import { chromePath } from "../../../config/mfk.mjs";
const { chromium } = createRequire(path.join(REPO, "workflows/make-with-makey-fusion/package.json"))("playwright-core");
export { route };
export const launch = () => { preflight(); return chromium.launch({ executablePath: chromePath(), args: ["--disable-gpu", "--force-color-profile=srgb"] }); };
/** a PNG from the page's `window.V.draw(state)`, which returns a data URL */
export const png = async (page, state) => Buffer.from((await page.evaluate((s) => window.V.draw(s), state)).split(",")[1], "base64");
