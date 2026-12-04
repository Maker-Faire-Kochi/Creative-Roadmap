// The campaign's local review page (<campaign>/index.html, the campaign folder being the parent of MFK_OUT): the
// campaign page (src/guide.mjs) linking the renders in place. Relative links, so the folder can be moved or zipped.
// The fonts the page is set in (Anton, IBM Plex Mono) are copied beside it (_fonts/).
import fs from "node:fs";
import path from "node:path";
import { OUT, REPO } from "./paths.mjs";
import { campaignHtml } from "./guide.mjs";

export const CAMPAIGN = path.dirname(OUT);
export const PAGE_FONTS = [
  ["Anton", 400, "guidelines/brand-guidelines/fonts/Anton-Regular.ttf"],
  ["IBM Plex Mono", 400, "guidelines/brand-guidelines/fonts/IBMPlexMono-Regular.ttf"],
  ["IBM Plex Mono", 500, "guidelines/brand-guidelines/fonts/IBMPlexMono-Medium.ttf"],
];
export const fontCss = (url) => PAGE_FONTS.map(([fam, w, f]) => `@font-face{font-family:"${fam}";font-weight:${w};font-display:swap;src:url("${url(f)}") format("truetype")}`).join("");

export function writeReview(qa) {
  const dir = path.join(CAMPAIGN, "_fonts");
  fs.mkdirSync(dir, { recursive: true });
  for (const [, , f] of PAGE_FONTS) fs.copyFileSync(path.join(REPO, f), path.join(dir, path.basename(f)));
  const bad = Object.entries(qa).filter(([, v]) => v.problems.length);
  const note = bad.length ? `QA: ${bad.length} carousel slide(s) failing: ${bad.map(([k]) => k).join(", ")}.` : "QA: every carousel slide passes.";
  const has = (rel) => (fs.existsSync(path.join(CAMPAIGN, rel)) ? rel : null);
  const html = campaignHtml({ img: has, video: has, note }).replace("<style>", `<style>${fontCss((f) => `_fonts/${path.basename(f)}`)}`);
  const file = path.join(CAMPAIGN, "index.html");
  fs.writeFileSync(file, html);
  return file;
}
