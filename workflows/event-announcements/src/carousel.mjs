// node workflows/event-announcements/src/carousel.mjs <set> [--formats=post,story]
// A General carousel from content/carousels/<set>.json in the look the awareness carousels use (the pre-event campaign's
// slide composer, imported unchanged): a Studio Sans cover on red, one Anton statement and one picture per inside slide in
// the red clipped-corner frame, and a call to action with the link on a white plate, the QR, the border lockup and Makey.
// Pictures are design-system models (`props`) or the official Makey (`makeys`, posed with src/stage.js).
// Writes, under MFK_OUT (else <outputRoot>/event-announcements/<set>-carousel): <set>-<format>-01.png …, a strip per format,
// caption.md and qa.json. Exit 0 all well; 1 (after writing everything) a slide or QR check failed; 2 usage error or a bad spec.
import fs from "node:fs"; import path from "node:path"; import { execFileSync } from "node:child_process";
import { SRC, CONTENT, REPO, ANIM, req, cache as cacheFor, rel } from "./paths.mjs";
import { outDir } from "../../../config/mfk.mjs";
import { launch, route } from "../../make-with-makey-fusion/src/browser.mjs";
import { FORMS, LOOK } from "../../make-with-makey-pre-event/content/pieces.mjs";
import { compose, rules } from "../../make-with-makey-pre-event/src/compose.mjs";
import { renderArt } from "../../make-with-makey-pre-event/src/art.mjs";
import { BRAND, GUIDELINES, STUDIO } from "../../make-with-makey-pre-event/src/paths.mjs";
const QR = req("qrcode"), jsQR = req("jsqr"), SETS = path.join(CONTENT, "carousels"), PRE = path.join(REPO, "workflows/make-with-makey-pre-event/src"), FORMATS = { post: "carousel", story: "story" };
const usage = (m) => { if (m) console.error(m); console.error("usage: node workflows/event-announcements/src/carousel.mjs <set> [--formats=post,story]"); process.exit(2); };
let fmts = ["post", "story"]; const pos = []; for (const a of process.argv.slice(2)) { if (/^--formats=.+/.test(a)) fmts = a.slice(10).split(","); else if (a.startsWith("--")) usage(`unknown or empty option: ${a}`); else pos.push(a); }
if (pos.length !== 1) usage(`one set, please (sets: ${fs.readdirSync(SETS).map((f) => f.slice(0, -5)).join(", ")})`);
for (const f of fmts) if (!FORMATS[f]) usage(`format "${f}" is not post or story`);
const [slug] = pos, file = path.join(SETS, `${slug}.json`); if (!fs.existsSync(file)) usage(`no set: ${rel(file)}`);
let set; try { set = JSON.parse(fs.readFileSync(file, "utf8")); } catch (e) { usage(`${rel(file)}: ${e.message}`); }
const bad = (m) => usage(`${rel(file)}: ${m}`);
if (set.slug !== slug) bad(`slug is "${set.slug}", expected "${slug}"`);
if (!/^https:\/\//.test(set.url || "") || set.urlShown !== set.url.slice(8) || set.urlShown !== set.urlShown.toLowerCase()) bad("url must start with https://, and urlShown must be the same address without it, in lower case");
if (!set.cover?.words || !set.cta?.words || !set.slides?.length) bad("it needs cover.words, slides and cta.words");
set.slides.forEach((s, i) => { if (!s.say || !s.source || !s.props === !s.makeys) bad(`slide ${i + 1} needs say, source, and either props or makeys`); });
if (set.slides.length > 18) bad("Instagram takes 20 slides at most: the cover, 18 inside and the call to action");

const OUT = path.resolve(REPO, process.env.MFK_OUT || outDir("event-announcements", `${slug}-carousel`)), CACHE = cacheFor(OUT); for (const d of [OUT, CACHE]) fs.mkdirSync(d, { recursive: true });
const problems = [], qa = { slug, url: set.url, files: {} }, b = await launch(), said = (f, x = "") => console.log(`→ ${rel(f)}${x}`);
const qrSvg = await QR.toString(set.url, { type: "svg", errorCorrectionLevel: "M", margin: 4, color: { dark: "#1b1b1b", light: "#ffffff" } });
const decode = (f, w, h) => { const r = execFileSync("ffmpeg", ["-v", "error", "-i", f, "-vf", `scale=${w}:${h}`, "-f", "rawvideo", "-pix_fmt", "rgba", "-"], { maxBuffer: 64 << 20 }); return jsQR(new Uint8ClampedArray(r.buffer, r.byteOffset, r.length), w, h)?.data || null; };

// ---- the pictures ----
/** the official Makey, one or several, on a transparent ground, trimmed to his pixels */
const makeys = async (id, list) => {
  const p = await b.newPage({ viewport: { width: 1600, height: 1400 }, deviceScaleFactor: 2 }); p.on("pageerror", (e) => problems.push(`${id}: ${e.message}`));
  await route(p, { "/anim/": ANIM, "/ann/": SRC }); await p.goto("http://mfk.local/");
  const [url, w, h] = await p.evaluate(async (list) => {
    const S = await (await import("/ann/stage.js")).stage({ W: 1600, H: 1400, dpr: 2, ground: "#fff" }); for (const [pose, at] of list) S.makey(pose, at); S.render();
    const c = S.rd.domElement, o = document.createElement("canvas"); o.width = c.width; o.height = c.height; const g = o.getContext("2d", { willReadFrequently: true }); g.drawImage(c, 0, 0);
    const d = g.getImageData(0, 0, o.width, o.height).data; let x0 = 1e9, y0 = 1e9, x1 = 0, y1 = 0; for (let y = 0; y < o.height; y++) for (let x = 0; x < o.width; x++) if (d[(y * o.width + x) * 4 + 3] > 8) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const t = document.createElement("canvas"); t.width = x1 - x0 + 1; t.height = y1 - y0 + 1; t.getContext("2d").drawImage(o, -x0, -y0); return [t.toDataURL(), t.width, t.height];
  }, list);
  await p.close(); const f = path.join(CACHE, `${slug}-${id}.png`); fs.writeFileSync(f, Buffer.from(url.split(",")[1], "base64")); return { file: f, w, h };
};
const props = {}, stills = {}; set.slides.forEach((s, i) => { if (s.props) props[`${slug}-s${i + 1}`] = { props: s.props, ...(s.do ? { do: s.do } : {}), ...(s.frame ? { frame: s.frame } : {}), ...(s.t ? { t: s.t } : {}) }; });
Object.assign(stills, await renderArt(b, props, { cache: CACHE }));
for (const [i, s] of set.slides.entries()) if (s.makeys) stills[`${slug}-s${i + 1}`] = await makeys(`s${i + 1}`, s.makeys);
stills.cta = await makeys("cta", [set.cta.makey]);
const art = (id) => `/art/${path.basename(stills[id].file)}`;

// ---- the slides ----
const CSS = ".lines{white-space:nowrap;text-wrap:nowrap}#cta-line,[data-id=cta-line]{text-transform:none!important}"; // the link stays in lower case
for (const fmt of fmts) {
  const id = FORMATS[fmt], form = FORMS[id], piece = { ...LOOK, n: 0, name: set.name }, rule = rules(piece, form), story = fmt === "story", made = []; let html = "";
  const slides = [{ kind: "cover", callout: set.cover.words, textOnly: true }, ...set.slides.map((s, i) => ({ kind: "point", head: s.say, art: `${slug}-s${i + 1}`, flip: i % 2 === (set.pictureFirst === false ? 1 : 0), headH: story ? 560 : 430, headCls: "lines" })), { kind: "cta", cta: set.cta.words, ctaMaxh: story ? 700 : 560, body: set.urlShown, plate: true, art: "cta" }];
  const pg = await b.newPage({ viewport: { width: form.w, height: form.h }, deviceScaleFactor: 2 }); pg.on("pageerror", (e) => problems.push(`${fmt}: ${e.message}`));
  await pg.route("http://mfk.local/**", (r) => {
    const u = decodeURIComponent(new URL(r.request().url()).pathname); if (u === "/slide.html") return r.fulfill({ body: html, contentType: "text/html; charset=utf-8" });
    const hit = [["/brand/", BRAND], ["/guidelines/", GUIDELINES], ["/studio/", STUDIO], ["/art/", CACHE], ["/src/", PRE]].find(([p]) => u.startsWith(p)), f = hit && path.join(hit[1], u.slice(hit[0].length));
    return f && fs.existsSync(f) ? r.fulfill({ path: f, contentType: /\.m?js$/.test(f) ? "text/javascript" : undefined }) : r.fulfill({ status: 404 });
  });
  for (const [i, s] of slides.entries()) {
    html = compose(piece, id, form, s, art).replace("</style>", `${CSS}</style>`);
    if (s.kind === "cover") html = html.replace('data-tall="1.42"', `data-tall="${set.cover.tall ?? 1.5}"`);
    if (s.kind === "cta") html = html.replace(/<[^>]*id="cta-line"[^>]*>/, (m) => { const n = m.replace(/data-fit="\d+"/, 'data-fit="88"'); if (n === m) throw new Error(`the pre-event kit changed its cta-line: ${m}`); return n; });
    await pg.goto("http://mfk.local/slide.html"); await pg.evaluate(async (f) => { window.B = await import("/src/browser.mjs"); await window.B.setup(0, f); }, rule.fontsLoaded);
    const issues = await pg.evaluate((r) => window.B.qa(r), rule), f = path.join(OUT, `${slug}-${fmt}-${String(i + 1).padStart(2, "0")}.png`), row = { issues };
    if (s.kind === "cta") await pg.evaluate((svg) => { const l = [...document.images].find((x) => /logo/i.test(x.src)).getBoundingClientRect(), q = document.createElement("div"); q.style.cssText = `position:absolute;left:${l.left}px;top:${l.top - 28 - 280}px;width:280px;height:280px`; q.innerHTML = svg; document.getElementById("page").appendChild(q); }, qrSvg);
    await pg.screenshot({ path: f }); made.push(f);
    if (s.kind === "cta") { row.qr = decode(f, form.w, form.h); row.qrOk = row.qr === set.url; if (!row.qrOk) problems.push(`QR of ${path.basename(f)}: ${row.qr}`); }
    if (issues.length) problems.push(`${path.basename(f)}: ${issues.join(" | ")}`); qa.files[path.basename(f)] = row; said(f, issues.length ? `  ${issues.join(" | ")}` : s.kind === "cta" ? `  QR ${row.qrOk ? "ok" : "FAILED"}` : "");
  }
  await pg.close(); const strip = path.join(OUT, `${slug}-${fmt}-strip.png`);
  execFileSync("ffmpeg", ["-v", "error", "-y", ...made.flatMap((f) => ["-i", f]), "-filter_complex", made.map((_, i) => `[${i}]scale=360:-1,pad=iw+10:ih:0:0:gray[v${i}]`).join(";") + ";" + made.map((_, i) => `[v${i}]`).join("") + `hstack=${made.length}`, "-frames:v", "1", strip]); said(strip);
}
await b.close();
if (set.caption) { const f = path.join(OUT, "caption.md"); fs.writeFileSync(f, `# Caption (DRAFT, not approved)\n\n${set.caption.join("\n")}\n`); said(f); }
fs.writeFileSync(path.join(OUT, "qa.json"), JSON.stringify(qa, null, 2) + "\n"); said(path.join(OUT, "qa.json"));
if (problems.length) { console.error(problems.join("\n")); process.exit(1); }
