// The shareable page: <campaign>/share/single.html, one self-contained file (inline CSS, no scripts, every image,
// video and font a data URI, no external request). Images are re-encoded to WebP at a long edge of 720 px; the MP4s
// become 360 px previews (ffmpeg) while the whole file stays under 12 MB, else the page shows key frames only.
// usage: node src/share.mjs        (after the carousels, motion posters and teaser are rendered into the campaign)
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { chromium } from "playwright-core";
import { REPO, CHROME, rel } from "./paths.mjs";
import { campaignHtml, SECTIONS, sectionFiles } from "./guide.mjs";
import { CAMPAIGN, fontCss } from "./review.mjs";

const SHARE = path.join(CAMPAIGN, "share"), TMP = path.join(SHARE, ".tmp");
fs.rmSync(SHARE, { recursive: true, force: true });
fs.mkdirSync(TMP, { recursive: true });
const all = SECTIONS.flatMap(sectionFiles).filter((r) => fs.existsSync(path.join(CAMPAIGN, r)));
const imgs = all.filter((r) => r.endsWith(".png")), vids = all.filter((r) => r.endsWith(".mp4"));
const images = {}, videos = {};
const browser = await chromium.launch({ executablePath: CHROME });
try {
  const page = await browser.newPage();
  await page.setContent("<!doctype html><meta charset=utf-8>");
  for (const r of imgs) {
    const src = `data:image/png;base64,${fs.readFileSync(path.join(CAMPAIGN, r)).toString("base64")}`;
    images[r] = await page.evaluate(async (src) => {
      const im = new Image(); im.src = src; await im.decode();
      const k = Math.min(1, 720 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement("canvas");
      c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k);
      const g = c.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(im, 0, 0, c.width, c.height);
      return c.toDataURL("image/webp", 0.72);
    }, src);
  }
} finally { await browser.close(); }
for (const r of vids) {
  const out = path.join(TMP, r.replace(/\//g, "__"));
  execFileSync("ffmpeg", ["-loglevel", "error", "-y", "-i", path.join(CAMPAIGN, r), "-vf", "scale=360:-2,format=yuv420p", "-c:v", "libx264", "-crf", "31", "-preset", "slow", "-an", "-movflags", "+faststart", out]);
  videos[r] = `data:video/mp4;base64,${fs.readFileSync(out).toString("base64")}`;
}
fs.rmSync(TMP, { recursive: true, force: true });
const css = fontCss((f) => `data:font/ttf;base64,${fs.readFileSync(path.join(REPO, f)).toString("base64")}`);
const build = (withVideo) => campaignHtml({ img: (r) => images[r] ?? null, video: (r) => (withVideo ? videos[r] ?? null : null) }).replace("<style>", `<style>${css}`);
let html = build(true);
if (html.length > 12e6) html = build(false);
for (const bad of [REPO, path.dirname(REPO), "file://", "/Users/", "/home/", "<script"]) if (html.includes(bad)) throw new Error(`single.html contains "${bad.slice(0, 12)}…"`);
const file = path.join(SHARE, "single.html");
fs.writeFileSync(file, html);
console.log(`→ ${rel(file)}: ${(fs.statSync(file).size / 1048576).toFixed(1)} MB, ${imgs.length} images, ${html.includes("data:video") ? vids.length : 0} videos`);
