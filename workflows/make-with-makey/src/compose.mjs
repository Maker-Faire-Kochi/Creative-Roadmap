// Lays the block (COMING SOON: red Anton on a white plate) over the Studio's exports, aligned to the official
// logo's left edge and sitting just above it. The logo plate is measured in each exported PNG, so the block follows
// wherever the Studio puts the lockup; the lockup itself is never touched or overlapped.
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { REPO, rel } from "./paths.mjs";

const ff = (...a) => execFileSync("ffmpeg", ["-loglevel", "error", "-y", ...a]);
const probe = (f) => execFileSync("ffprobe", ["-v", "error", "-select_streams", "v", "-show_entries", "stream=width,height", "-of", "csv=p=0", f]).toString().trim().split(",").map(Number);

/** The white run in the bottom-left of the poster: the logo's plate, in the PNG's own pixels. */
function logoPlate(png) {
  const [width, height] = probe(png);
  const px = execFileSync("ffmpeg", ["-loglevel", "error", "-i", png, "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], { maxBuffer: width * height * 3 + 1024 });
  let x0 = width, y0 = height, x1 = -1, y1 = -1;
  for (let y = Math.floor(height * 0.8); y < height; y++) for (let x = 0; x < width * 0.6; x++) {
    const i = (y * width + x) * 3;
    if (px[i] > 240 && px[i + 1] > 240 && px[i + 2] > 240) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  }
  if (x1 < 0) throw new Error(`no logo plate found in ${rel(png)}`);
  return { x0, y0, x1, y1, width, height };
}

/** exports: { format: { png, video? } } → writes make-with-makey-<slug>-<format>.{png,mp4} into out. */
export async function compose(browser, spec, exports, { out, tmp }) {
  const page = await browser.newPage();
  // Brand fonts come from brand/tokens.css, served from the repo so its relative font URLs resolve.
  await page.route("http://mfk.local/**", (r) => {
    const u = decodeURIComponent(new URL(r.request().url()).pathname);
    if (u === "/r.html") return r.fulfill({ body: "<!doctype html><meta charset=utf-8>", contentType: "text/html" });
    const f = path.join(REPO, u);
    return /^\/(brand|guidelines)\//.test(u) && fs.existsSync(f) ? r.fulfill({ path: f }) : r.fulfill({ status: 404 });
  });
  await page.goto("http://mfk.local/r.html");
  const block = async (plateH, file) => {
    await page.setContent(`<link rel="stylesheet" href="http://mfk.local/brand/tokens.css"><style>html,body{margin:0;background:transparent}
      b{display:inline-block;background:#fff;color:#ed1c24;font:400 ${(plateH * 0.98).toFixed(1)}px/1 Anton;letter-spacing:.02em;text-transform:uppercase;white-space:nowrap;padding:${(plateH * 0.24).toFixed(1)}px ${(plateH * 0.34).toFixed(1)}px ${(plateH * 0.2).toFixed(1)}px}</style><b></b>`);
    await page.locator("b").evaluate((el, t) => { el.textContent = t; }, spec.block);
    await page.evaluate(() => document.fonts.ready);
    await page.locator("b").screenshot({ path: file, omitBackground: true });
    return probe(file)[1];
  };
  const done = [];
  for (const [name, e] of Object.entries(exports)) {
    const logo = logoPlate(e.png), s = logo.width / 1080; // the Studio's still scale (2)
    const plateH = logo.y1 - logo.y0, gap = Math.round(plateH * 0.45);
    const still = path.join(tmp, `${name}-still.png`), h = await block(plateH, still);
    const x = logo.x0, y = logo.y0 - gap - h;
    const base = path.join(out, `make-with-makey-${spec.slug}-${name}`);
    ff("-i", e.png, "-i", still, "-filter_complex", `overlay=${x}:${y}`, `${base}.png`);
    done.push(`${base}.png`);
    if (e.video) {
      const small = path.join(tmp, `${name}-video.png`); await block(plateH / s, small);
      ff("-i", e.video, "-i", small, "-filter_complex", `[0][1]overlay=${Math.round(x / s)}:${Math.round(y / s)},format=yuv420p`, "-r", "30", "-c:v", "libx264", "-crf", "16", "-preset", "slow", "-movflags", "+faststart", "-an", `${base}.mp4`);
      done.push(`${base}.mp4`);
    }
  }
  await page.close();
  return done;
}
