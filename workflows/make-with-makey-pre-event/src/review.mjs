// The review page (MFK_OUT/index.html): the four tracks side by side, one column each, one row per form, with each
// track's rationale, its direction and its status, QA results, and every on-screen fact with its page in the doc.
// Only what has been rendered into MFK_OUT is shown. Links are relative, so the folder can be moved or zipped.
import fs from "node:fs";
import path from "node:path";
import { OUT, ROOT } from "./paths.mjs";
import { FORMS, TRACKS } from "../content/tracks.mjs";

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const plain = (s) => String(s).replace(/\*/g, "");

/** Every visible line of a piece, in reading order (for the copy table). */
function lines(p) {
  const out = [];
  for (const k of ["label", "callout", "bubble", "head", "body"]) if (p[k]) out.push([k, plain(p[k]).replace(/\n/g, " ")]);
  for (const k of ["steps", "points"]) if (p[k]) for (const x of p[k]) out.push([k.slice(0, -1), x]);
  for (const k of ["cta", "ml"]) if (p[k]) out.push([k, p[k].replace(/\n/g, " ")]);
  return out;
}

export function writeReview(qa) {
  const facts = JSON.parse(fs.readFileSync(path.join(ROOT, "content/facts.json"), "utf8"));
  const exists = (f) => fs.existsSync(path.join(OUT, f));
  const cols = Object.entries(TRACKS);
  const cell = (t, f) => {
    const list = Array.isArray(TRACKS[t].copy[f]) ? TRACKS[t].copy[f] : [TRACKS[t].copy[f]];
    const names = list.map((_, i) => (list.length > 1 ? `${t}-${f}-${String(i + 1).padStart(2, "0")}` : `${t}-${f}`));
    const shown = names.filter((n) => exists(`${t}/${n}.png`));
    if (!shown.length) return `<td class="empty">not rendered</td>`;
    const keys = f === "story" ? [1, 2, 3].map((k) => `${t}/${names[0]}-key${k}.png`).filter(exists) : [];
    const video = f === "story" && exists(`${t}/${names[0]}.mp4`) ? `${t}/${names[0]}.mp4` : null;
    const problems = shown.flatMap((n) => (qa[n]?.problems || []).map((p) => `${n}: ${p}`));
    const imgs = shown.map((n) => `<a href="${t}/${n}.png"><img src="${t}/${n}.png" alt="${n}" loading="lazy"></a>`).join("");
    return `<td><div class="${list.length > 1 ? "strip" : "one"}">${imgs}</div>
      ${keys.length ? `<div class="keys">${keys.map((k) => `<a href="${k}"><img src="${k}" alt="key frame"></a>`).join("")}<span>key frames of the letter loop (2, 4, 6 s)</span></div>` : ""}
      ${video ? `<p><a href="${video}">8-second loop (MP4, silent)</a></p>` : ""}
      <p class="${problems.length ? "bad" : "ok"}">${problems.length ? `QA: ${problems.map(esc).join("<br>")}` : "QA passed"}</p>
      <details><summary>Copy and facts</summary><table class="copy">${list.map((p, i) => lines(p).map(([k, v]) => `<tr><th>${list.length > 1 ? `${i + 1} ` : ""}${k}</th><td>${esc(v)}</td></tr>`).join("")).join("")}</table>
      <p class="facts">Facts: ${[...new Set(list.flatMap((p) => p.facts))].map((id) => `${esc(id)} (p. ${facts.facts[id].pages.join(", ")})`).join("; ")}</p></details></td>`;
  };
  const used = [...new Set(Object.values(TRACKS).flatMap((t) => Object.values(t.copy).flatMap((c) => (Array.isArray(c) ? c : [c]).flatMap((p) => p.facts))))];
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Make with Makey, pre-event: four tracks (exploratory)</title>
<style>
body{margin:0;font:15px/1.45 -apple-system,system-ui,sans-serif;background:#ecebe6;color:#222}
header{padding:28px 32px 8px;max-width:1500px}
h1{font-size:26px;margin:0 0 6px}
.status{display:inline-block;background:#222;color:#fff;font-weight:600;padding:3px 10px;border-radius:3px;letter-spacing:.04em}
table.grid{border-collapse:separate;border-spacing:14px;table-layout:fixed;width:100%;min-width:1400px}
.grid th,.grid td{vertical-align:top;background:#fff;padding:14px;border-radius:6px;text-align:left}
.grid thead th{font-size:14px;font-weight:400}
.grid thead h2{font-size:20px;margin:0 0 4px}
.grid tbody th{width:150px;font-size:14px}
.grid tbody th b{display:block;font-size:16px;margin-bottom:6px}
.strip{display:grid;grid-template-columns:repeat(5,1fr);gap:4px}
.one img{max-height:620px}
img{display:block;max-width:100%;border:1px solid #d9d8d2}
.keys{display:flex;gap:4px;align-items:flex-end;margin-top:6px}.keys img{width:22%}.keys span{font-size:12px;color:#666}
.ok{color:#11753a;font-weight:600}.bad{color:#b3121a;font-weight:600}
.copy{font-size:13px;border-collapse:collapse;margin-top:6px}.copy th{color:#666;font-weight:500;padding:2px 8px 2px 0;white-space:nowrap}.copy td{padding:2px 0}
.facts{font-size:12px;color:#555}
.meta{font-size:13px;color:#444}
section{padding:8px 32px 40px;max-width:1500px}
section table{border-collapse:collapse;font-size:14px}section td,section th{border-bottom:1px solid #d5d4cf;padding:5px 10px 5px 0;text-align:left;vertical-align:top}
</style></head><body>
<header><h1>Make with Makey, pre-event: four design tracks</h1>
<p><span class="status">EXPLORATORY</span> Nothing on this page is selected. Every track, every line of copy and every fact waits for the user's approval; Manglish and Malayalam wait for a fluent speaker. Same four forms in every track, so the tracks compare across a row.</p></header>
<div style="overflow-x:auto;padding:0 18px"><table class="grid"><thead><tr><th></th>${cols.map(([id, t]) => `<th><h2>${t.n}. ${esc(t.name)}</h2><p class="meta"><b>Direction:</b> ${esc(t.direction)}<br><b>Speaks:</b> ${esc(t.narrative.speaker)}<br><b>To:</b> ${esc(t.narrative.audience)}<br><b>Feel:</b> ${esc(t.narrative.feel)}<br><b>Do:</b> ${esc(t.narrative.act)}</p><p>${esc(t.rationale)}</p><p class="meta">Status: ${esc(t.status)} · track id <code>${id}</code></p></th>`).join("")}</tr></thead>
<tbody>${Object.entries(FORMS).map(([f, form]) => `<tr><th><b>${esc(form.name)}</b>${form.w * form.scale}×${form.h * form.scale}<p class="meta">${esc(form.why)}</p></th>${cols.map(([t]) => cell(t, f)).join("")}</tr>`).join("")}</tbody></table></div>
<section><h2>Every fact on screen, with its page in the event doc</h2><p class="meta">${esc(facts.doc)}. ${esc(facts.status)}</p>
<table><tr><th>Fact</th><th>Page</th><th>Id</th></tr>${used.map((id) => `<tr><td>${esc(facts.facts[id].text)}</td><td>${facts.facts[id].pages.join(", ")}</td><td><code>${id}</code></td></tr>`).join("")}</table>
<h2>Held back (not on screen)</h2><table>${facts.held.map((h) => `<tr><td>${esc(h.what)}</td><td>${esc(h.why)}</td></tr>`).join("")}</table></section>
</body></html>
`;
  const file = path.join(OUT, "index.html");
  fs.writeFileSync(file, html);
  return file;
}
