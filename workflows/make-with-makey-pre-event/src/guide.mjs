// The guideline page: one section per track that reads as a guideline (narrative, type roles, colour roles, layout,
// Makey, motion, copy voice, the never list) and then shows a snippet of every content type, grouped, each with its
// one-line rule. Everything comes from content/tracks.mjs and content/facts.json; the images are whatever has been
// rendered into MFK_OUT. Two uses, one generator:
//   src/review.mjs  the local review page (MFK_OUT/index.html), linking the full-size renders;
//   src/share.mjs   the shareable package (share/index.html with assets/, and share/single.html, self-contained).
// The page holds no paths, account ids or personal names: the share package is meant to leave this computer.
import fs from "node:fs";
import path from "node:path";
import { ROOT, OUT } from "./paths.mjs";
import { FORMS, TRACKS, SHARED, LEFT_OUT, REJECTED } from "../content/tracks.mjs";

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const plain = (s) => String(s).replace(/\*/g, "").replace(/\n/g, " ");

/** The files a track renders for a form, in order (names as src/build.mjs writes them). */
export function files(t, f) {
  const c = TRACKS[t].copy[f];
  if (!c) return [];
  const list = Array.isArray(c) ? c : [c];
  const names = list.map((_, i) => (list.length > 1 ? `${t}-${f}-${String(i + 1).padStart(2, "0")}` : `${t}-${f}`));
  const out = names.map((n) => `${t}/${n}.png`);
  if (FORMS[f].crop) out.push(`${t}/${names[0]}-4x5.png`);
  if (f === "story") for (const k of [1, 2, 3]) out.push(`${t}/${names[0]}-key${k}.png`);
  return out;
}

/** Every visible line of a piece, for the copy list. */
function lines(p) {
  const out = [];
  for (const k of ["label", "callout", "bubble", "head", "q", "a", "body", "sub", "caption", "name", "role", "when", "cta", "ml"]) if (p[k]) out.push(plain(p[k]));
  for (const k of ["steps", "points"]) if (p[k]) out.push(...p[k].map(plain));
  for (const [q, a] of p.qa || []) out.push(plain(q), plain(a));
  for (const [l] of p.labels || []) out.push(l);
  if (p.left) out.push(p.left.label, p.right.label);
  return out;
}

/** img(rel) → the URL to show (and a full-size link, or null). `exists(rel)` says whether a render is there. */
export function guideHtml({ img, exists, scores = null, fontCss = "", note = "" }) {
  const facts = JSON.parse(fs.readFileSync(path.join(ROOT, "content/facts.json"), "utf8"));
  const tracks = Object.entries(TRACKS);
  const groups = [...new Set(Object.values(FORMS).map((f) => f.group))];
  const pic = (rel, cls = "", alt = "") => {
    if (!exists(rel)) return `<div class="missing ${cls}">not rendered</div>`;
    const { src, href } = img(rel);
    const i = `<img src="${src}" alt="${esc(alt)}" loading="lazy" decoding="async"${cls ? ` class="${cls}"` : ""}>`;
    return href ? `<a href="${href}">${i}</a>` : i;
  };
  const snippet = (t, f) => {
    const T = TRACKS[t], F = FORMS[f], fl = files(t, f), rule = T.rules[f];
    const head = `<h4>${esc(F.name)} <span class="size">${F.w * F.scale}×${F.h * F.scale}</span></h4>`;
    if (!T.copy[f]) return `<div class="snip left-out">${head}<p class="rule"><b>Left out.</b> ${esc(T.skip?.[f] || "")}</p></div>`;
    let body;
    const base = fl.filter((x) => !/-4x5|-key\d/.test(x));
    if (f === "carousel") body = `<div class="strip s5">${base.map((x, k) => pic(x, "", `slide ${k + 1}`)).join("")}</div>`;
    else if (f === "live" || f === "beat") body = `<div class="strip s${base.length}">${base.map((x, k) => `<figure>${pic(x, "", F.frames[k])}<figcaption>${esc(F.frames[k])}</figcaption></figure>`).join("")}</div>`;
    else if (f === "cover") body = `<div class="strip cover"><figure class="crop">${pic(base[0], "", "9:16 cover")}<span class="cropline"></span><figcaption>9:16, with the grid's 4:5 crop marked</figcaption></figure><figure>${pic(fl.find((x) => /-4x5/.test(x)), "", "4:5 crop")}<figcaption>What the grid shows</figcaption></figure></div>`;
    else if (f === "highlight") body = `<div class="strip small"><figure class="circle">${pic(base[0], "", "highlight cover")}<figcaption>As the profile shows it</figcaption></figure></div>`;
    else if (f === "sticker") body = `<div class="strip small"><figure class="checker">${pic(base[0], "", "sticker")}<figcaption>Transparent, white die-cut edge</figcaption></figure></div>`;
    else if (f === "story") {
      const keys = fl.filter((x) => /-key\d/.test(x) && exists(x));
      body = `<div class="strip tall">${pic(base[0], "", "story")}${keys.map((k, i) => `<figure>${pic(k, "", `key frame ${i + 1}`)}<figcaption>Letter loop, ${[2, 4, 6][i]} s</figcaption></figure>`).join("")}</div>`;
    } else body = `<div class="strip ${F.w > F.h ? "wide" : "tall"}">${pic(base[0], "", F.name)}</div>`;
    return `<div class="snip f-${f}">${head}<p class="rule">${esc(rule)}</p>${body}</div>`;
  };
  const swatches = (c) => [...new Set([c.ground, c.text, c.accent, c.cta?.plate, c.paper, c.frame].filter(Boolean))].map((x) => `<span class="sw" style="background:${x}" title="${x}"></span>`).join("");
  const section = ([id, T]) => {
    const g = T.guide, N = T.narrative, copy = [...new Set(Object.values(T.copy).filter(Boolean).flatMap((c) => (Array.isArray(c) ? c : [c]).flatMap(lines)))];
    const factIds = [...new Set(Object.values(T.copy).filter(Boolean).flatMap((c) => (Array.isArray(c) ? c : [c]).flatMap((p) => p.facts)))];
    return `<section class="track" id="${id}">
  <header class="th"><span class="num">${T.n}</span><div><h2>${esc(T.name)}</h2><p class="dir">${esc(T.direction)} · <span class="tag">Exploratory</span></p></div><div class="sws">${swatches(T.colours)}</div></header>
  <div class="guide">
    <div class="narr"><p><b>Who speaks</b> ${esc(N.speaker)}</p><p><b>To whom</b> ${esc(N.audience)}</p><p><b>Feel → do</b> ${esc(N.feel)} → ${esc(N.act)}</p><p><b>You can tell it by</b> ${esc(T.tell)}</p></div>
    <p class="why">${esc(T.rationale)}</p>
    <div class="cols">
      <div><h3>Type roles</h3><table class="roles">${g.type.map(([r, face, col]) => `<tr><th>${esc(r)}</th><td>${esc(face)}</td><td>${esc(col)}</td></tr>`).join("")}</table></div>
      <div><h3>Colour roles</h3><ul>${g.colour.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>
      <div><h3>Layout</h3><p>${esc(g.layout)}</p></div>
      <div><h3>Makey</h3><p>${esc(g.makey)}</p></div>
      <div><h3>Motion</h3><p>${esc(g.motion)}</p></div>
      <div><h3>Copy voice</h3><p>${esc(g.voice)}</p></div>
      <div class="never"><h3>Never</h3><ul>${g.never.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>
      ${scores?.[id] ? `<div><h3>Critic rounds</h3><p>${scores[id].map((r) => `${esc(r.round)}: ${r.score}/10`).join(" · ")} <span class="muted">(one critic's taste against the brief, not audience evidence)</span></p></div>` : ""}
    </div>
  </div>
  <div class="snips">${groups.map((gname) => `<div class="group"><h3 class="gh">${esc(gname)}</h3>${Object.entries(FORMS).filter(([, F]) => F.group === gname).map(([f]) => snippet(id, f)).join("")}</div>`).join("")}</div>
  <details class="copy"><summary>Every line on screen in this track (waits for approval) and the facts it carries</summary><ul>${copy.map((l) => `<li>${esc(l)}</li>`).join("")}</ul><p class="muted">Facts: ${factIds.map((f) => `${esc(f)} (p. ${facts.facts[f].pages.join(", ")})`).join("; ")}</p></details>
</section>`;
  };
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Make with Makey, pre-event: four design tracks (exploratory)</title>
<style>${fontCss}
:root{--ink:#222;--paper:#F6F6F3;--red:#ED1C24;--line:#d9d8d2}
*{box-sizing:border-box}
body{margin:0;font:15px/1.5 "IBM Plex Mono",ui-monospace,Menlo,monospace;background:var(--paper);color:var(--ink)}
h1,h2,h3,h4{font-family:Anton,Impact,"Arial Narrow",sans-serif;font-weight:400;text-transform:uppercase;letter-spacing:.01em;line-height:1.05;margin:0}
a{color:inherit}
.top{background:var(--red);color:#fff;padding:28px clamp(16px,4vw,48px) 22px}
.top h1{font-size:clamp(30px,6vw,64px)}
.status{display:inline-block;background:#fff;color:var(--red);font-weight:500;padding:4px 10px;margin:12px 0 4px;letter-spacing:.06em}
.top p{max-width:900px;margin:8px 0 0}
nav{position:sticky;top:0;z-index:5;background:var(--ink);overflow-x:auto;white-space:nowrap;padding:0 clamp(8px,3vw,40px)}
nav a{display:inline-block;color:#fff;text-decoration:none;padding:10px 10px;font-size:13px}
nav a:hover{background:#000}
main{padding:0 clamp(12px,3vw,40px) 60px;max-width:1500px;margin:0 auto}
.intro{display:grid;gap:24px;grid-template-columns:repeat(auto-fit,minmax(min(100%,420px),1fr));margin:28px 0}
.intro h2{font-size:26px;margin-bottom:8px}
.intro ul{margin:0;padding-left:18px}.intro li{margin:4px 0}
table{border-collapse:collapse;width:100%}
.glance{overflow-x:auto;margin:10px 0 30px}
.glance table{min-width:760px;font-size:13px}
.glance th,.glance td{border-bottom:1px solid var(--line);text-align:left;vertical-align:top;padding:7px 10px 7px 0}
.track{border-top:6px solid var(--ink);margin-top:56px;padding-top:18px}
.th{display:flex;gap:16px;align-items:center;flex-wrap:wrap}
.num{font-family:Anton,Impact,sans-serif;font-size:56px;line-height:1;color:var(--red)}
.th h2{font-size:clamp(30px,5vw,48px)}
.dir{margin:2px 0 0;font-size:13px}
.tag{background:var(--ink);color:#fff;padding:1px 7px;font-size:12px;letter-spacing:.06em}
.sws{display:flex;gap:6px;margin-left:auto}
.sw{width:28px;height:28px;border:1px solid #0003;display:inline-block}
.narr{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr));gap:8px 24px;margin:16px 0 6px}
.narr p{margin:0}.narr b{display:block;font-weight:500;font-size:12px;text-transform:uppercase;letter-spacing:.06em;color:var(--red)}
.why{max-width:1000px}
.cols{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,330px),1fr));gap:18px 30px;margin:14px 0}
.cols h3{font-size:20px;margin-bottom:6px;border-bottom:2px solid var(--ink);padding-bottom:3px}
.cols p,.cols ul{margin:0}.cols ul{padding-left:18px}
.roles th,.roles td{border-bottom:1px solid var(--line);padding:5px 8px 5px 0;vertical-align:top;text-align:left;font-size:13px}
.roles th{font-weight:500}
.never li{list-style:"✕  "}
.muted{color:#666;font-size:12px}
.group{margin-top:26px}
.gh{font-size:24px;background:var(--ink);color:#fff;display:inline-block;padding:4px 10px}
.snip{margin:16px 0 26px}
.snip h4{font-size:19px}
.size{font-family:"IBM Plex Mono",monospace;font-size:12px;color:#666;text-transform:none}
.rule{margin:4px 0 10px;max-width:900px}
.rule::before{content:"Rule  ";color:var(--red);font-weight:500}
.left-out .rule::before{content:""}
.strip{display:grid;gap:8px;align-items:start}
.strip img{display:block;width:100%;height:auto;border:1px solid var(--line);background:#fff}
.strip figure{margin:0;position:relative}
figcaption{font-size:11px;color:#555;margin-top:3px}
.s5{grid-template-columns:repeat(5,1fr)}.s3{grid-template-columns:repeat(3,minmax(0,240px))}
.strip.tall{grid-template-columns:repeat(4,minmax(0,240px))}
.strip.wide{grid-template-columns:minmax(0,760px)}
.f-poster .strip.tall{grid-template-columns:minmax(0,420px)}
.strip.cover{grid-template-columns:minmax(0,240px) minmax(0,240px)}
.strip.small{grid-template-columns:minmax(0,260px)}
.crop .cropline{position:absolute;left:0;right:0;top:${(285 / 1920) * 100}%;height:${(1350 / 1920) * 100}%;border-top:2px dashed #00AEEF;border-bottom:2px dashed #00AEEF;pointer-events:none}
.circle img{border-radius:50%;border:none}
.checker img{background-color:#ddd;background-image:linear-gradient(45deg,#bbb 25%,transparent 25%,transparent 75%,#bbb 75%),linear-gradient(45deg,#bbb 25%,transparent 25%,transparent 75%,#bbb 75%);background-size:24px 24px;background-position:0 0,12px 12px}
.missing{border:1px dashed #999;padding:30px;color:#999;text-align:center}
@media (max-width:760px){
  .s5{grid-template-columns:repeat(5,minmax(150px,1fr));overflow-x:auto}
  .strip.s5{display:flex;overflow-x:auto;scroll-snap-type:x mandatory}.strip.s5>*{flex:0 0 62%;scroll-snap-align:start}
  .strip.tall,.strip.s3{grid-template-columns:repeat(2,1fr)}
  .strip.cover{grid-template-columns:repeat(2,1fr)}
  .num{font-size:44px}
}
details.copy{margin-top:16px;font-size:13px}details.copy summary{cursor:pointer;font-weight:500}
.foot{margin-top:60px;border-top:6px solid var(--ink);padding-top:16px}
.foot table{font-size:13px}.foot td,.foot th{border-bottom:1px solid var(--line);padding:5px 10px 5px 0;text-align:left;vertical-align:top}
</style></head><body>
<div class="top"><h1>Make with Makey, pre-event: four design tracks</h1>
<div class="status">EXPLORATORY: ALL FOUR TRACKS. NOTHING IS SELECTED.</div>
<p>Design guidelines for the content that runs before the Make with Makey build sprint opens, for Maker Faire Kochi 2027. Each track tells the sprint from a different angle (who speaks, to whom, what it should make them feel and do) inside one brand, and shows a snippet of every content type the campaign makes. Every line of copy and every fact waits for approval; the Malayalam waits for a fluent speaker.${note ? ` ${esc(note)}` : ""}</p></div>
<nav>${tracks.map(([id, T]) => `<a href="#${id}">${T.n} ${esc(T.name)}</a>`).join("")}<a href="#facts">Facts</a></nav>
<main>
<div class="intro">
  <div><h2>What all four share</h2><ul>${SHARED.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>
  <div><h2>How to read a track</h2><p>Each track starts with its guideline: the narrative, type and colour roles, layout, Makey's role, motion, copy voice and the never list. Then a snippet of every content type, grouped (feed, video, covers, print and web, small pieces), each with the one rule that matters most for that type in that track. Footage is a grey placeholder; the 3D objects and Makey are illustrations, never evidence.</p>
  <h2 style="margin-top:16px">Content types and why</h2><ul>${Object.values(FORMS).map((F) => `<li><b>${esc(F.name)}.</b> ${esc(F.why)}</li>`).join("")}</ul>
  <p class="muted">Left out of the pre-event set: ${LEFT_OUT.map(([a, b]) => `${esc(a)} (${esc(b)})`).join(" · ")}</p></div>
</div>
<h2 style="font-size:26px">The four at a glance</h2>
<div class="glance"><table><tr><th>#</th><th>Track</th><th>Direction</th><th>Who speaks</th><th>To whom</th><th>Feel → do</th><th>You can tell it by</th></tr>${tracks.map(([id, T]) => `<tr><td>${T.n}</td><td><a href="#${id}">${esc(T.name)}</a></td><td>${esc(T.direction)}</td><td>${esc(T.narrative.speaker)}</td><td>${esc(T.narrative.audience)}</td><td>${esc(T.narrative.feel)} → ${esc(T.narrative.act)}</td><td>${esc(T.tell)}</td></tr>`).join("")}</table></div>
${tracks.map(section).join("\n")}
<div class="foot" id="facts"><h2 style="font-size:26px">Facts on screen, with their page in the event doc</h2><p class="muted">${esc(facts.status)}</p>
<table>${Object.entries(facts.facts).map(([id, f]) => `<tr><td>${esc(f.text)}</td><td>p. ${f.pages.join(", ")}</td><td><code>${id}</code></td></tr>`).join("")}</table>
<h2 style="font-size:22px;margin-top:20px">Rejected tracks</h2><p class="muted">${REJECTED.map(([, name, why]) => `${esc(name)}: ${esc(why)}`).join(" · ")}.</p>
<h2 style="font-size:22px;margin-top:20px">Held back (never on screen)</h2><table>${facts.held.map((h) => `<tr><td>${esc(h.what)}</td><td>${esc(h.why)}</td></tr>`).join("")}</table>
<p class="muted">Method adapted from Lenny's Newsletter, "How to turn your AI into a world-class designer" (2026-09-01): list many narrative angles, cut to the ones that differ in voice, solve one piece first, extend it to every form, an independent critic loop, a cut pass. Brand: Maker Faire Kochi creative guidelines and design system v2.</p></div>
</main></body></html>
`;
}

/** Critic scores recorded for the review page (MFK_OUT/critique/scores.json: { track: [{ round, score }] }). */
export function readScores() {
  const f = path.join(OUT, "critique", "scores.json");
  return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")) : null;
}
