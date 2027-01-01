// node workflows/event-announcements/src/carousel.mjs <set> [--formats=post,story]
// A General carousel from content/carousels/<set>.json in the look the awareness carousels use (slides.mjs): a Studio Sans cover on red, one Anton statement and one picture per inside slide in
// the red clipped-corner frame, and a call to action with the link on a white plate, the QR, the border lockup and Makey.
// Pictures are design-system models (`props`) or the official Makey (`makeys`, posed with design-system/stage/stage.js).
// Writes, under MFK_OUT (else <outputRoot>/event-announcements/<set>-carousel): <set>-<format>-01.png …, a strip per format,
// caption.md and qa.json. Exit 0 all well; 1 (after writing everything) a slide or QR check failed; 2 usage error or a bad spec.
import fs from "node:fs"; import path from "node:path";
import { CONTENT, REPO, cache as cacheFor, rel } from "./paths.mjs";
import { outDir } from "../../../config/mfk.mjs";
import { launch } from "../../make-with-makey/src/browser.mjs"; import { slideKit, FORMATS } from "../../../design-system/stage/slides.mjs";
const SETS = path.join(CONTENT, "carousels");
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

const kit = slideKit({ b, slug, CACHE, problems }), props = {}, stills = {};
set.slides.forEach((s, i) => { if (s.props) props[`${slug}-s${i + 1}`] = { props: s.props, ...(s.do ? { do: s.do } : {}), ...(s.frame ? { frame: s.frame } : {}), ...(s.t ? { t: s.t } : {}) }; });
Object.assign(stills, await kit.models(props));
for (const [i, s] of set.slides.entries()) if (s.makeys) stills[`${slug}-s${i + 1}`] = await kit.makeys(`s${i + 1}`, s.makeys);
stills.cta = await kit.makeys("cta", [set.cta.makey]);
Object.assign(qa.files, await kit.draw({ OUT, name: set.name, fmts, stills, url: set.url, urlShown: set.urlShown, cover: set.cover, cta: set.cta, pictureFirst: set.pictureFirst, slides: set.slides.map((s, i) => ({ say: s.say, art: `${slug}-s${i + 1}` })), said }));
await b.close();
if (set.caption) { const f = path.join(OUT, "caption.md"); fs.writeFileSync(f, `# Caption\n\n${set.caption.join("\n")}\n`); said(f); }
fs.writeFileSync(path.join(OUT, "qa.json"), JSON.stringify(qa, null, 2) + "\n"); said(path.join(OUT, "qa.json"));
if (problems.length) { console.error(problems.join("\n")); process.exit(1); }
