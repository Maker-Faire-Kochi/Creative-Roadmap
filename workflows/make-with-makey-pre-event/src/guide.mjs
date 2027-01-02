// The campaign page: every piece of the Make with Makey pre-event campaign on one page, in reading order, with its
// statements word for word and the facts or sources each one rests on. It gathers the three workflows' renders from
// the campaign folder (CAMPAIGN, the parent of this workflow's MFK_OUT):
//   carousels/<piece>/…                 this workflow (src/build.mjs)
//   motion/<special>/{post,story}…      motion-posters specials 22–25 (MFK_OUT=<campaign>/motion, MFK_KEYFRAMES=1)
//   teaser/…coming-soon-tools…          the finished Coming soon callout, published before the dates were confirmed; its workflow
//                                       was retired 2026-12-28, so these files are kept as the record, not made
// Used by src/review.mjs (the local page, linking the files) and src/share.mjs (one self-contained file). No
// scripts in the page (the host doesn't run them), no paths, account ids or personal names.
import fs from "node:fs";
import path from "node:path";
import { ROOT } from "./paths.mjs";
import { PIECES, HISTORY } from "../content/pieces.mjs";
import { SPECIALS } from "../../awareness-carousels/content/topics.mjs";
import { SPECIAL_STORYBOARDS } from "../../motion-posters/content/storyboards.mjs";

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const plain = (s) => String(s).replace(/\*/g, "").replace(/\n/g, " ");

/** The campaign's sections, in the order the user listed them. */
export const SECTIONS = [
  { id: "who-is-makey", title: "1 · Who is Makey", carousel: "who-is-makey", motion: "22-who-is-makey" },
  { id: "coming-soon", title: "2 · Make with Makey callout (before the dates)", teaser: "coming-soon-tools" },
  { id: "stay-tuned", title: "3a · Stay tuned", carousel: "stay-tuned", motion: "23-make-with-makey-stay-tuned" },
  { id: "explainer", title: "3b · What it is", carousel: "explainer", motion: "24-make-with-makey-explainer" },
  { id: "hook", title: "3c · Hook reel", motion: "25-make-with-makey-hook" },
];
// A motion poster's end card says what its storyboard says (special 22: MAKE WITH MAKEY UNTIL 20 JANUARY., the sprint's
// deadline from content/event.json, where COMING SOON stood until the owner confirmed the dates, 2027-01-01).
const endSay = (id) => plain((SPECIAL_STORYBOARDS[id]?.end?.say ?? ["STAY TUNED"]).join(" "));

/** Every file a section shows, as paths relative to the campaign folder. */
export function sectionFiles(sec) {
  const out = [];
  if (sec.carousel) PIECES[sec.carousel].copy.carousel.forEach((_, i) => out.push(`carousels/${sec.carousel}/${sec.carousel}-carousel-${String(i + 1).padStart(2, "0")}.png`));
  if (sec.motion) for (const f of ["post", "story"]) {
    for (let k = 1; k <= SPECIALS[sec.motion].slides.length + 1; k++) out.push(`motion/${sec.motion}/${f}-beat-${String(k).padStart(2, "0")}.png`);
    out.push(`motion/${sec.motion}/${f}.mp4`);
  }
  if (sec.teaser) for (const f of ["post", "story"]) out.push(`teaser/make-with-makey-${sec.teaser}-${f}.png`, `teaser/make-with-makey-${sec.teaser}-${f}.mp4`);
  return out;
}

/** img(rel) → src or null; video(rel) → src or null (no video: key frames only). */
export function campaignHtml({ img, video, note = "", scores = null }) {
  const facts = JSON.parse(fs.readFileSync(path.join(ROOT, "content/facts.json"), "utf8")).facts;
  const fig = (rel, cap, cls = "") => { const s = img(rel); return s ? `<figure class="${cls}"><img src="${s}" alt="${esc(cap)}" loading="lazy">${cap ? `<figcaption>${esc(cap)}</figcaption>` : ""}</figure>` : ""; };
  const vid = (rel, poster, cap) => { const s = video(rel); return s ? `<figure><video src="${s}"${poster ? ` poster="${poster}"` : ""} controls muted loop playsinline preload="none"></video><figcaption>${esc(cap)}</figcaption></figure>` : ""; };
  const factLine = (ids) => ids.map((id) => facts[id] ? `${esc(facts[id].text)} <span class="src">(${esc(facts[id].pages ? `event doc p. ${facts[id].pages.join(", ")}` : facts[id].source)})</span>` : "").filter(Boolean);
  const section = (sec) => {
    let h = `<section id="${sec.id}"><h2>${esc(sec.title)}</h2>`;
    if (sec.carousel) {
      const list = PIECES[sec.carousel].copy.carousel;
      h += `<h3>Carousel <span class="meta">1080×1350, ${list.length} slides</span></h3><div class="strip">${list.map((_, i) => fig(`carousels/${sec.carousel}/${sec.carousel}-carousel-${String(i + 1).padStart(2, "0")}.png`, String(i + 1))).join("")}</div>`;
      h += `<ol class="say">${list.map((s) => `<li>${esc(plain(s.callout || s.head || s.cta))}${s.body ? ` <span class="body">${esc(s.body)}</span>` : ""}${s.ml ? ` <span class="body">${esc(plain(s.ml))}</span>` : ""}</li>`).join("")}</ol>`;
      const ids = [...new Set(list.flatMap((s) => s.facts))];
      if (ids.length) h += `<details><summary>What the statements rest on</summary><ul>${factLine(ids).map((x) => `<li>${x}</li>`).join("")}</ul></details>`;
    }
    if (sec.motion) {
      const t = SPECIALS[sec.motion], n = t.slides.length + 1;
      h += `<h3>Motion poster <span class="meta">post 1080×1350 and story 1080×1920, silent MP4</span></h3>`;
      for (const f of ["post", "story"]) {
        const v = vid(`motion/${sec.motion}/${f}.mp4`, null, `${f} (plays here)`);
        h += `<div class="strip ${f}">${v}${Array.from({ length: n }, (_, k) => fig(`motion/${sec.motion}/${f}-beat-${String(k + 1).padStart(2, "0")}.png`, `${f} beat ${k + 1}`)).join("")}</div>`;
      }
      h += `<ol class="say">${t.slides.map((s) => `<li>${esc(plain(s.lines.join(" ")))}</li>`).join("")}<li>${esc(endSay(sec.motion))} <span class="body">(end card)</span></li></ol>`;
    }
    if (sec.teaser) {
      h += `<h3>Callout <span class="meta">post and story, the Poster Studio's own 8-second loop</span></h3><div class="strip teaser">${["post", "story"].map((f) => fig(`teaser/make-with-makey-${sec.teaser}-${f}.png`, f) + vid(`teaser/make-with-makey-${sec.teaser}-${f}.mp4`, null, `${f} loop`)).join("")}</div>`;
      h += `<ol class="say"><li>MAKE WITH MAKEY</li><li>COMING SOON <span class="body">(as published before the owner confirmed the dates on 2027-01-01; the callout's workflow is retired, so it is kept as it was, not re-made)</span></li></ol>`;
    }
    return h + "</section>";
  };
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Make with Makey: pre-event campaign (draft for review)</title>
<style>
*{box-sizing:border-box}body{margin:0;font:15px/1.5 "IBM Plex Mono",ui-monospace,Menlo,monospace;background:#F6F6F3;color:#222}
h1,h2,h3{font-family:Anton,Impact,"Arial Narrow",sans-serif;font-weight:400;text-transform:uppercase;line-height:1.05;margin:0}
.top{background:#EA002A;color:#fff;padding:24px clamp(14px,4vw,44px)}.top h1{font-size:clamp(30px,6vw,60px)}
.draft{display:inline-block;background:#fff;color:#EA002A;padding:4px 10px;margin:12px 0 6px;font-weight:500;letter-spacing:.05em}
.top p{max-width:900px;margin:6px 0 0}
nav{background:#222;white-space:nowrap;overflow-x:auto;padding:0 clamp(8px,3vw,40px)}nav a{color:#fff;text-decoration:none;display:inline-block;padding:9px 10px;font-size:13px}
main{max-width:1400px;margin:0 auto;padding:0 clamp(12px,3vw,40px) 50px}
section{border-top:6px solid #222;margin-top:44px;padding-top:14px}section h2{font-size:clamp(28px,5vw,44px)}
h3{font-size:20px;margin:22px 0 8px}.meta{font-family:"IBM Plex Mono",monospace;font-size:12px;color:#666;text-transform:none}
.strip{display:flex;gap:8px;overflow-x:auto;padding-bottom:6px;align-items:flex-start;scroll-snap-type:x proximity}
figure{margin:0;flex:0 0 auto;scroll-snap-align:start}figure img,figure video{display:block;height:300px;width:auto;border:1px solid #d9d8d2;background:#fff}
.story figure img,.story figure video{height:340px}.teaser figure img,.teaser figure video{height:320px}
figcaption{font-size:11px;color:#555;margin-top:2px}
.say{margin:10px 0 0;padding-left:22px}.say li{margin:2px 0}.body{color:#666}
details{margin-top:8px;font-size:13px}.src{color:#666;font-size:12px}
.foot{margin-top:50px;border-top:6px solid #222;padding-top:12px;font-size:13px}
@media (max-width:700px){figure img,figure video{height:230px}.story figure img,.story figure video{height:260px}}
</style></head><body>
<div class="top"><h1>Make with Makey: pre-event campaign</h1><div class="draft">DRAFT FOR REVIEW. COPY AWAITS APPROVAL.</div>
<p>One look for everything (the brand lead's call, 2026-12-04): the Poster Studio callout and call to action, and inside, the media team's red frame around one 3D illustration and one short statement. Makey holds a spanner and a screwdriver where he makes. The 3D figures are illustrations, not photographs.${note ? ` ${esc(note)}` : ""}</p></div>
<nav>${SECTIONS.map((s) => `<a href="#${s.id}">${esc(s.title)}</a>`).join("")}</nav>
<main>${SECTIONS.map(section).join("\n")}
<div class="foot"><p>${esc(HISTORY)}</p>${scores ? `<p>Critic rounds (independent reviewers, one taste, not audience evidence): ${esc(scores)}</p>` : ""}<p>Facts come from the organisers' event doc (page numbers above), from the user (2026-12-04: the 15 December start, partner spaces across Kerala, hardware and software) and, for Makey, from Make:'s own pages. No other date, no challenge names, prizes or named partners.</p></div>
</main></body></html>
`;
}
