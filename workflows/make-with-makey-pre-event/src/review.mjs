// The local review page (MFK_OUT/index.html): the guideline page (src/guide.mjs) over the full-size renders in
// MFK_OUT, plus the QA result. Links are relative, so the folder can be moved or zipped. The fonts the page itself is
// set in (Anton, IBM Plex Mono) are copied next to it (_fonts/); without them it falls back to system faces.
import fs from "node:fs";
import path from "node:path";
import { OUT, REPO } from "./paths.mjs";
import { guideHtml, readScores } from "./guide.mjs";

export const PAGE_FONTS = [
  ["Anton", 400, "guidelines/brand-guidelines/fonts/Anton-Regular.ttf"],
  ["IBM Plex Mono", 400, "guidelines/brand-guidelines/fonts/IBMPlexMono-Regular.ttf"],
  ["IBM Plex Mono", 500, "guidelines/brand-guidelines/fonts/IBMPlexMono-Medium.ttf"],
];

export function writeReview(qa) {
  const dir = path.join(OUT, "_fonts");
  fs.mkdirSync(dir, { recursive: true });
  for (const [, , f] of PAGE_FONTS) fs.copyFileSync(path.join(REPO, f), path.join(dir, path.basename(f)));
  const fontCss = PAGE_FONTS.map(([fam, w, f]) => `@font-face{font-family:"${fam}";font-weight:${w};font-display:swap;src:url("_fonts/${path.basename(f)}") format("truetype")}`).join("");
  const bad = Object.entries(qa).filter(([, v]) => v.problems.length);
  const note = bad.length ? `QA: ${bad.length} piece(s) failing: ${bad.map(([k]) => k).join(", ")}.` : "QA: every rendered piece passes.";
  const html = guideHtml({ img: (rel) => ({ src: rel, href: rel }), exists: (rel) => fs.existsSync(path.join(OUT, rel)), scores: readScores(), fontCss, note });
  const file = path.join(OUT, "index.html");
  fs.writeFileSync(file, html);
  return file;
}
