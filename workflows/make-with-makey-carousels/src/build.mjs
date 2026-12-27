// node workflows/make-with-makey-carousels/src/build.mjs <slug> [--only=<carousel id>[,…]] [--slides=<n>[,…]]
// The Make with Makey feed carousels (1080×1350, saved 2160×2700) from content/<slug>.json, the single source of their
// words. Split the way the normal carousels are:
// - the cover is the fusion poster without a QR (compose.js `cover`);
// - the inside slides are clean pages (compose.js `inside`): white paper in the indigo clipped-corner frame, one
//   illustration (the official Makey in the flat style, CC0 models), an ink Anton statement;
// - the CTA is the fusion poster composer itself (make-with-makey-fusion/src/compose.js, unchanged) with its archetype
//   drawn from the carousel's round string, unless its headline needs a joining-word tag (`headRows`): then it is the
//   cover composer with the URL and the QR (layout `cta`).
// CC0 stills come from the 3D stage (make-with-makey-pre-event/src/art.mjs, unchanged). Every CTA QR is decoded back
// from the saved PNG and must read the slide's URL. Writes, under MFK_OUT (else <outputRoot>/make-with-makey-carousels/
// <slug>): <carousel>/<carousel>-NN.png, <carousel>-sheet.png, index.html and qa.json, and prints "→ <file>" for each.
// Exit 0 all well; 1 (after writing everything) a slide failed QA or a QR didn't decode; 2 usage error or missing spec.
// Renders repeat byte for byte: Chrome runs with one raster thread, the sRGB profile and no font hinting (as the
// pre-event workflow), every random choice comes from the kept strings, and the outputs carry no times or machine paths.
import fs from "node:fs"; import path from "node:path"; import { execFileSync } from "node:child_process";
import { SRC, CONTENT, req, out, cache, CHROME, rel } from "./paths.mjs";
import { route, preflight } from "../../make-with-makey-fusion/src/browser.mjs";
import { ARCHES, archPose } from "../../make-with-makey-fusion/src/archetypes.mjs";
import { POSES } from "../../make-with-makey-fusion/src/makey/poses.mjs";
import { rng } from "../../make-with-makey-fusion/src/paint.js";
import { renderArt } from "../../make-with-makey-pre-event/src/art.mjs";
const { chromium } = req("playwright-core"), QR = req("qrcode"), jsQR = req("jsqr");

const USAGE = "usage: node workflows/make-with-makey-carousels/src/build.mjs <slug> [--only=<carousel id>[,<carousel id>…]] [--slides=<n>[,<n>…]]";
const usage = (msg) => { if (msg) console.error(msg); console.error(USAGE); process.exit(2); };
const args = process.argv.slice(2), flags = {}, pos = [];
for (const a of args) { if (!a.startsWith("--")) { pos.push(a); continue; } const [k, ...v] = a.slice(2).split("="); if (!["only", "slides"].includes(k) || !v.length || !v.join("=")) usage(`unknown or empty option: ${a}`); flags[k] = v.join("="); }
if (pos.length !== 1) usage(pos.length ? `one slug only, got: ${pos.join(" ")}` : "no slug given (specs: " + fs.readdirSync(CONTENT).filter((f) => f.endsWith(".json")).map((f) => f.slice(0, -5)).join(", ") + ")");
const [slug] = pos, specFile = path.join(CONTENT, `${slug}.json`);
if (!fs.existsSync(specFile)) usage(`no spec: ${rel(specFile)}`);
let spec; try { spec = JSON.parse(fs.readFileSync(specFile, "utf8")); } catch (e) { usage(`${rel(specFile)}: ${e.message}`); }
if (spec.slug !== slug) usage(`${rel(specFile)}: slug is "${spec.slug}", expected "${slug}"`);
if (!Array.isArray(spec.carousels) || !spec.carousels.length) usage(`${rel(specFile)}: needs carousels: [{ id, name, round, slides }]`);
const ids = spec.carousels.map((c) => c.id), only = flags.only ? flags.only.split(",") : null;
for (const id of only || []) if (!ids.includes(id)) usage(`--only: no carousel "${id}" (carousels: ${ids.join(", ")})`);
const slidesOnly = flags.slides ? flags.slides.split(",").map((n) => (/^[1-9]\d*$/.test(n) ? Number(n) : usage(`--slides: "${n}" is not a slide number (1-based)`))) : null;
for (const c of spec.carousels) { if (!c.round || !Array.isArray(c.slides) || c.slides.some((s) => !s.string || !s.kind)) usage(`${rel(specFile)}: carousel "${c.id}" needs a round string and a string and kind on every slide`); }
const OUT = out(slug), CACHE = cache(OUT); fs.mkdirSync(OUT, { recursive: true });
const W = 1080, H = 1350;

// a pose is a name in poses.mjs or { base, ...overrides }
const pose = (p) => { const b = typeof p === "string" ? p : p.base, base = POSES[b]; if (!base) throw new Error(`unknown pose "${b}" (make-with-makey-fusion/src/makey/poses.mjs)`); if (typeof p === "string") return base; const { base: _, ...o } = p; return { ...base, ...o }; };
// the CTA's archetype: the round string shuffles the six (as the fusion build does); a three-row headline skips hang and
// closeup (their boxes are too short) and giant (Makey shrinks to a figurine on the taller words)
const ctaArch = (round, rows) => { const r = rng(round), order = [...ARCHES]; for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; } return order.find((a) => rows < 3 || !["hang", "closeup", "giant"].includes(a)); };
const qrSVG = (url) => QR.toString(url, { type: "svg", margin: 4, errorCorrectionLevel: "M", color: { dark: "#1b1b1b", light: "#ffffff" } });
const decode = (file) => {
  const [w, h] = execFileSync("ffprobe", ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height", "-of", "csv=p=0", file]).toString().trim().split(",").map(Number), DW = 1080, DH = Math.round((h * DW) / w);
  const raw = execFileSync("ffmpeg", ["-v", "error", "-i", file, "-vf", `scale=${DW}:${DH}`, "-f", "rawvideo", "-pix_fmt", "rgba", "-"], { maxBuffer: 64 << 20 });
  return jsQR(new Uint8ClampedArray(raw.buffer, raw.byteOffset, raw.length), DW, DH)?.data || null;
};
const o2 = (f) => path.relative(OUT, f).split(path.sep).join("/"); // a path in the outputs: relative to the output folder
const said = (f) => console.log(`→ ${rel(f)}`);

preflight();
// One raster thread, sRGB, no hinting: the page is rasterised the same way every run (the pre-event workflow's flags).
// WebGL (Makey's 3D) stays on the GPU through ANGLE, as in the fusion workflow.
const browser = await chromium.launch({ executablePath: CHROME, args: ["--force-color-profile=srgb", "--font-render-hinting=none", "--num-raster-threads=1", "--disable-gpu-rasterization", "--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] });
// the CC0 stills (3D standard, transparent, trimmed), cached
const { why: _w, ...stillSpecs } = spec.stills || {};
const stills = Object.keys(stillSpecs).length ? await renderArt(browser, stillSpecs, { cache: CACHE }) : {};
const extra = { "/car/": SRC, "/cache/": CACHE }, stillUrl = Object.fromEntries(Object.entries(stills).map(([k, v]) => [k, "/cache/" + path.basename(v.file)]));

const qa = { slug, carousels: [] };
for (const car of spec.carousels) { if (only && !only.includes(car.id)) continue;
  const cid = car.id, dir = path.join(OUT, cid); fs.mkdirSync(dir, { recursive: true });
  const r0 = rng(car.round), coverMirror = r0() < 0.5 ? -1 : 1, firstTop = r0() < 0.5, n = car.slides.length, rows = [];
  // the inside pages alternate the picture above and below the words, counted over the whole carousel (so a partial
  // build renders a slide exactly as the full build does)
  const insideIx = car.slides.map((s, i) => car.slides.slice(0, i).filter((x) => x.kind === "inside").length);
  for (const [i, s] of car.slides.entries()) {
    if (slidesOnly && !slidesOnly.includes(i + 1)) continue;
    const num = String(i + 1).padStart(2, "0"), file = path.join(dir, `${cid}-${num}.png`), seed = s.string;
    const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 2 });
    page.on("pageerror", (e) => console.error(cid, num, "page error:", e.message));
    await route(page, extra); await page.goto("http://mfk.local/");
    const row = { slide: i + 1, file: o2(file), kind: s.kind, string: seed };
    let res;
    if (s.kind === "cta" && !s.headRows) {
      const arch = ctaArch(car.round, s.headline.split("\n").length), mirror = arch === "peek" ? 1 : rng(seed)() < 0.5 ? -1 : 1, big = ["peek", "side", "closeup"].includes(arch);
      res = await page.evaluate(async (a) => {
        const m = await import("/src/makey/makeyMake.js"), rr = await m.renderMakeyMakeInfo({ ...a.pose, fx: a.pose.fx3, style: "comic", dot: a.big ? 30 : undefined, bodyMask: true }, a.big ? { w: 2200, h: 2800 } : { w: 1100, h: 1400 });
        const out = await (await import("/src/compose.js")).compose({ ...a, makey: { src: rr.url, anchors: rr } });
        // a thin indigo halo round the URL's letters (the fusion composer unchanged), invisible on the ground, so the
        // sky URL stays legible where an archetype's burst runs under its end; the same halo round the label, which the
        // closeup archetype's burst reaches (REGISTER NOW, round 2 of carousels-v2)
        const halo = (w) => [[w, 0], [-w, 0], [0, w], [0, -w], [w, w], [-w, -w], [w, -w], [-w, w]].map(([x, y]) => `${x}px ${y}px 0 #3a3b9f`).join(",");
        for (const e of document.querySelectorAll(".url")) e.style.textShadow = halo(2);
        for (const e of document.querySelectorAll(".label")) e.style.textShadow = halo(3);
        return out;
      }, { track: { kicker: s.kicker, name: s.name }, copy: { label: spec.label, headline: s.headline }, pose: archPose(s.pose, arch), big, arch, fmt: "post", W, H, qrSVG: await qrSVG(s.url), seed: seed + "post", urlShown: s.urlShown, mirror, backdrop: s.backdrop });
      Object.assign(row, { arch, mirror });
    } else if (s.kind === "cover" || s.kind === "cta") {
      res = await page.evaluate(async (a) => {
        const m = await import("/src/makey/makeyMake.js"), rr = await m.renderMakeyMakeInfo({ ...a.pose, fx: a.pose.fx3, style: "comic", dot: 30, bodyMask: true }, { w: 2200, h: 2800 });
        return (await import("/car/compose.js")).cover({ ...a, makey: { src: rr.url, body: rr.body, anchors: rr } });
      }, { qrSVG: s.kind === "cta" ? await qrSVG(s.url) : undefined, pose: pose(s.pose), W, H, seed, s, label: spec.label, mirror: coverMirror });
    } else if (s.kind === "inside") {
      // the inside pages: every Makey in the row in the flat style (two-tone shading, fine ink hairline), no emanata
      const picTop = (insideIx[i] % 2 === 0) === firstTop, items = s.art?.items || [];
      const flipRow = !s.art?.fixed && rng(seed + "row")() < 0.5;
      const mk = items.filter((it) => it.makey).map((it) => { const p = pose(it.makey); return { ...p, fx: [], style: "flat", turn: (it.turn ?? p.turn ?? -0.28) * (flipRow ? -1 : 1) }; });
      res = await page.evaluate(async (a) => {
        const m = await import("/src/makey/makeyMake.js"), makeys = [];
        for (const p of a.mk) makeys.push(await m.renderMakeyMake(p, { w: 1100, h: 1400 }));
        return (await import("/car/compose.js")).inside({ ...a, makeys });
      }, { mk, W, H, seed, s, label: spec.labelInside, counter: `${num} / ${String(n).padStart(2, "0")}`, stills: stillUrl, picTop, flipRow, frame: spec.insideFrame });
      row.picTop = picTop;
    } else usage(`${cid} slide ${i + 1}: unknown kind "${s.kind}" (cover, inside or cta)`);
    await page.locator("#poster").screenshot({ path: file }); await page.close();
    Object.assign(row, res);
    if (s.kind === "cta") { const got = decode(file); Object.assign(row, { url: s.url, qr: got, qrOk: got === s.url }); }
    const bad = [];
    if (row.stmtSize && row.stmtSize < 70) bad.push(`statement ${row.stmtSize}px < 70`);
    if (row.makeyOnText) bad.push("Makey on the words");
    if (row.artOutside) bad.push("the illustration touches the frame or its cut corner"); if (row.artOnText) bad.push("the illustration on the words, label or counter");
    if (row.makeyOnLogo) bad.push("Makey on the logo"); if (row.makeyOnQR) bad.push("Makey on the QR");
    if (s.kind === "cta" && !row.qrOk) bad.push("QR did not decode to the slide's URL");
    row.layoutOk = !bad.length; if (bad.length) row.problems = bad;
    if (s.needsConfirmation) row.needsConfirmation = s.needsConfirmation;
    rows.push(row);
    console.log(`→ ${rel(file)}  ${s.kind}${row.arch ? " " + row.arch : ""}${row.stmtSize ? ` ${row.stmtSize}px×${row.stmtLines}` : ""}${row.qr !== undefined ? `  QR ${row.qrOk ? "ok" : "FAILED: " + row.qr}` : ""}${bad.length ? "  ! " + bad.join("; ") : ""}`);
  }
  // the contact sheet of the built slides: 360×450 each, three or four to a row
  if (rows.length) {
    const pngs = rows.map((x) => path.join(OUT, x.file)), k = pngs.length, cols = k <= 4 ? k : k % 3 === 0 ? 3 : 4, rowsN = Math.ceil(k / cols), sheet = path.join(OUT, `${cid}-sheet.png`);
    const fc = pngs.map((_, j) => `[${j}]scale=360:450:flags=lanczos[s${j}]`).join(";") + ";" + (k > 1 ? pngs.map((_, j) => `[s${j}]`).join("") + `xstack=inputs=${k}:layout=${pngs.map((_, j) => `${(j % cols) * 372}_${Math.floor(j / cols) * 462}`).join("|")}:fill=0x222222` : "[s0]null");
    execFileSync("ffmpeg", ["-v", "error", "-y", ...pngs.flatMap((f) => ["-i", f]), "-filter_complex", fc + `,pad=${cols * 372 - 12 + 24}:${rowsN * 462 - 12 + 24}:12:12:0x222222`, "-frames:v", "1", "-fflags", "+bitexact", "-flags:v", "+bitexact", sheet]);
    said(sheet);
  }
  qa.carousels.push({ id: cid, name: car.name, slides: rows });
}
await browser.close();
const all = qa.carousels.flatMap((c) => c.slides);
qa.summary = { slides: all.length, layoutOk: all.filter((x) => x.layoutOk).length, qr: all.filter((x) => x.kind === "cta").map((x) => ({ file: x.file, ok: x.qrOk })) };
const qaFile = path.join(OUT, "qa.json"); fs.writeFileSync(qaFile, JSON.stringify(qa, null, 2) + "\n"); said(qaFile);

// the review page: each built slide with its words, its source and any change to the words
const esc = (t) => String(t ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
const words = (s) => [["headline", s.headline ?? (s.headRows && s.headRows.map((r) => r.filter(Boolean).join(" ")).join("\n"))], ["tag", s.tag], ["statement", s.text], ["support", s.support], ["kicker", s.kicker], ["caption", s.name], ["url", s.url]].filter(([, v]) => v);
let html = `<!doctype html><meta charset=utf-8><title>${esc(slug)}: Make with Makey carousels</title><style>body{font:14px/1.45 ui-monospace,Menlo,monospace;background:#1d1d2a;color:#eee;margin:24px}h2{margin:32px 0 8px}.row{display:flex;gap:16px;overflow-x:auto;padding-bottom:12px}.s{flex:0 0 360px}.s img{width:360px;display:block;border-radius:6px}.s p{font-size:12px;color:#bbb;margin:6px 0}.s dl{font-size:12px;margin:6px 0}.s dt{color:#8f8fb8}.s dd{margin:0 0 4px;white-space:pre-wrap;color:#fff}.bad{color:#ff8a8a}.ask{color:#ffd76a}</style>
<h1>${esc(slug)}</h1><p>${esc(spec.status)}</p><p>${esc(spec.direction)}</p><p>Sources: ${Object.entries(spec.sources || {}).map(([k, v]) => `${esc(k)}: ${esc(v)}`).join(" · ")}</p>`;
for (const c of qa.carousels) { const car = spec.carousels.find((x) => x.id === c.id);
  html += `<h2>${esc(c.id)}: ${esc(c.name)}</h2><p><a href="${esc(c.id)}-sheet.png">contact sheet</a></p><div class=row>`;
  for (const x of c.slides) { const s = car.slides[x.slide - 1];
    html += `<div class=s><a href="${esc(x.file)}"><img src="${esc(x.file)}"></a><p>${esc(path.posix.basename(x.file))} · ${esc(x.kind)}${x.arch ? " · " + esc(x.arch) : ""}${x.stmtSize ? ` · ${x.stmtSize}px` : ""}${x.qr !== undefined ? ` · QR ${x.qrOk ? "ok" : "FAILED"}` : ""}</p><dl>${words(s).map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join("")}</dl><p>source: ${esc(s.source)}</p><p>change: ${esc(s.change)}</p>${x.needsConfirmation ? `<p class=ask>${esc(x.needsConfirmation)}</p>` : ""}${x.problems ? `<p class=bad>${esc(x.problems.join("; "))}</p>` : ""}</div>`; }
  html += `</div>`; }
const page = path.join(OUT, "index.html"); fs.writeFileSync(page, html + "\n"); said(page);
const failed = all.filter((x) => !x.layoutOk);
if (failed.length) { console.error(`${failed.length} slide(s) failed QA or a QR did not decode: see ${rel(qaFile)}`); process.exit(1); }
