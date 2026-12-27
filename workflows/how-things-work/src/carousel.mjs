// node workflows/how-things-work/src/carousel.mjs <slug> [--formats=post,story]
// An episode as a carousel, from the `carousel` key of its spec (content/<slug>.json): HOW THINGS WORK in the Poster Studio
// letters with the EP stamp, one slide per step (the episode's own 3D machine at a moment of the video, and one statement), and
// a call to action with the link and a QR. The slides are the awareness look (event-announcements/src/slides.mjs); the machine
// is the episode's module, src/machines/<machine>.js, drawn at `at` (voice seconds, as in cues and shots). No footage needed.
// Writes, under MFK_OUT (else <outputRoot>/how-things-work/<slug>-carousel): <slug>-<format>-NN.png, a strip per format and
// qa.json. Exit 0 all well; 1 (after writing everything) a slide or QR check failed; 2 usage error or a bad spec.
import fs from "node:fs"; import path from "node:path";
import { REPO, outDir, cacheDir } from "../../../config/mfk.mjs";
import { launch, route } from "../../make-with-makey/src/browser.mjs";
import { slideKit, TRIM, FORMATS } from "../../event-announcements/src/slides.mjs";
const SRC = import.meta.dirname, CONTENT = path.resolve(SRC, "../content"), rel = (f) => path.relative(REPO, f), esc = (t) => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;");
const specs = () => fs.readdirSync(CONTENT).filter((f) => f.endsWith(".json")).filter((f) => JSON.parse(fs.readFileSync(path.join(CONTENT, f), "utf8")).carousel).map((f) => f.slice(0, -5));
const usage = (m) => { if (m) console.error(m); console.error(`usage: node workflows/how-things-work/src/carousel.mjs <slug> [--formats=post,story]   (episodes with a carousel: ${specs().join(", ")})`); process.exit(2); };
let fmts = ["post", "story"]; const pos = []; for (const a of process.argv.slice(2)) { if (/^--formats=.+/.test(a)) fmts = a.slice(10).split(","); else if (a.startsWith("--")) usage(`unknown or empty option: ${a}`); else pos.push(a); }
if (pos.length !== 1) usage(pos.length ? `one slug, got: ${pos.join(" ")}` : "no slug given"); for (const f of fmts) if (!FORMATS[f]) usage(`format "${f}" is not post or story`);
const [slug] = pos, file = path.join(CONTENT, `${slug}.json`); if (!fs.existsSync(file)) usage(`no episode: ${rel(file)}`);
const spec = JSON.parse(fs.readFileSync(file, "utf8")), set = spec.carousel, bad = (m) => usage(`${rel(file)}: ${m}`);
if (!set) bad("this episode has no `carousel` key yet (README § Carousel)");
if (!set.slides?.length || set.slides.length > 18) bad("carousel.slides: 1 to 18 slides"); if (!/^https:\/\//.test(set.url || "") || !set.cta?.words || !set.cta?.makey) bad("carousel needs url (https://…) and cta { words, makey }");
set.slides.forEach((s, i) => { if (!s.say || typeof s.at !== "number" || !s.source) bad(`carousel slide ${i + 1} needs say, at (voice seconds) and source`); });
const OUT = path.resolve(REPO, process.env.MFK_OUT || outDir("how-things-work", `${slug}-carousel`)), CACHE = process.env.MFK_OUT ? path.join(OUT, "_cache") : cacheDir("how-things-work", "_cache", "carousel"); for (const d of [OUT, CACHE]) fs.mkdirSync(d, { recursive: true });
const problems = [], b = await launch(), kit = slideKit({ b, slug, CACHE, problems }), stills = {}, said = (f, x = "") => console.log(`→ ${rel(f)}${x}`);

// the machine at each moment, on a transparent ground, trimmed to what is drawn
const SIZE = 2000, p = await b.newPage({ viewport: { width: SIZE, height: SIZE } }); p.on("pageerror", (e) => problems.push(`machine: ${e.message}`));
await route(p, { "/htw/": SRC, "/ds/": path.join(REPO, "design-system/build") }); await p.goto("http://mfk.local/");
// each slide keeps the video's shot at that moment, with the slide's own `view` laid over it; a `closeup` stays a picture with an ink outline
for (const [i, s] of set.slides.entries()) {
  const shot = [...spec.shots].reverse().find((x) => x.at <= s.at) ?? spec.shots[0];
  stills[`s${i + 1}`] = kit.keep(`s${i + 1}`, await p.evaluate(async (a) => {
    const ds = await import("/ds/ds3d.js"), mod = await import(`/htw/machines/${a.machine}.js`), c = document.createElement("canvas"); c.width = c.height = a.SIZE;
    mod.create(ds, { canvas: c, width: a.SIZE, height: a.SIZE, cues: a.cues, shots: [{ ...a.shot, at: -99, push: 0, drift: 0 }] }).render(a.v); const [url, w, h] = (0, eval)(a.trim)(c);
    if (!a.closeup) return [url, w, h];
    const im = new Image(); im.src = url; await im.decode(); const o = document.createElement("canvas"), g = o.getContext("2d"); o.width = w; o.height = h; g.fillStyle = "#fff"; g.fillRect(0, 0, w, h); g.drawImage(im, 0, 0); g.strokeStyle = "#222222"; g.lineWidth = 8; g.strokeRect(4, 4, w - 8, h - 8); return [o.toDataURL(), w, h];
  }, { machine: spec.machine, SIZE, cues: spec.cues, shot: { ...shot, ...s.view }, v: s.at, trim: TRIM, closeup: !!s.closeup }));
  // a whole machine that reaches the edge of its canvas is cut off: `view.h` is too small
  if (!s.closeup && (stills[`s${i + 1}`].w >= SIZE || stills[`s${i + 1}`].h >= SIZE)) problems.push(`slide ${i + 2}: the machine is cut off: raise view.h, or set closeup`);
}
await p.close(); stills.cta = await kit.makeys("cta", [set.cta.makey]);

// the EP stamp on the cover, as the opener's; and ILLUSTRATION on every machine (our geometry, not a drawing to build from)
const ep = spec.opener?.tag, stamp = ep && (({ story }) => `<div style="position:absolute;right:${story ? 90 : 70}px;bottom:${story ? 360 : 70}px;transform:rotate(${ep.rotate ?? -8}deg);background:${ep.fill};color:${ep.color};font:400 150px/1 'Anton';padding:18px 34px 22px">${esc(ep.text)}</div>`);
const note = (closeup) => ({ form, flip, box }) => { const at = closeup ? `left:${box.x + 14}px;top:${box.y + box.h - 14 - 38}px;padding:8px 10px` : `left:${form.pad}px;${flip ? "top" : "bottom"}:${(flip ? form.safe?.top : form.safe?.bottom) ?? form.pad}px;padding:6px 0`; return `<div style="position:absolute;${at};font:500 22px/1 'IBM Plex Mono';letter-spacing:.08em;color:#1b1b1b;background:#fff">ILLUSTRATION</div>`; };
const files = await kit.draw({ OUT, name: spec.title, fmts, stills, url: set.url, urlShown: set.url.slice(8), cover: { words: spec.opener.text, tall: 1.2, ...set.cover, over: stamp }, cta: set.cta, pictureFirst: set.pictureFirst, slides: set.slides.map((s, i) => ({ say: s.say, art: `s${i + 1}`, over: note(s.closeup) })), said });
await b.close(); const q = path.join(OUT, "qa.json"); fs.writeFileSync(q, JSON.stringify({ slug, url: set.url, files }, null, 2) + "\n"); said(q);
if (problems.length) { console.error(problems.join("\n")); process.exit(1); }
