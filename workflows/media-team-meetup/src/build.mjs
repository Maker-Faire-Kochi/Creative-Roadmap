// node workflows/media-team-meetup/src/build.mjs <slug> [--date=YYYY-MM-DD] [--time="8 PM – 9:30 PM"] [--venue="…"] [--grounds=red,white]
// The media team's meetup poster (1920×1080) from content/<slug>.json, on red and on white. The weekday is worked out
// from the date, so the two can't disagree. The three flags try a change without editing the spec.
// Writes, under MFK_OUT (else <outputRoot>/media-team-meetup/<slug>): media-team-meetup-<date>-<ground>.png and qa.json.
// Exit 0 all well; 1 (after writing everything) something doesn't fit or the page threw; 2 usage error or a bad spec.
import fs from "node:fs"; import path from "node:path";
import { launch, route } from "../../make-with-makey-fusion/src/browser.mjs";
import { REPO, outDir } from "../../../config/mfk.mjs";
const HERE = import.meta.dirname, CONTENT = path.resolve(HERE, "../content"), rel = (f) => path.relative(REPO, f);
const usage = (m) => { if (m) console.error(m); console.error('usage: node workflows/media-team-meetup/src/build.mjs <slug> [--date=YYYY-MM-DD] [--time="8 PM – 9:30 PM"] [--venue="…"] [--grounds=red,white]'); process.exit(2); };
const flags = {}, pos = []; for (const a of process.argv.slice(2)) { const m = a.match(/^--(date|time|venue|grounds)=(.+)$/); if (m) flags[m[1]] = m[2]; else if (a.startsWith("--")) usage(`unknown or empty option: ${a}`); else pos.push(a); }
if (pos.length !== 1) usage(`one slug, please (specs: ${fs.readdirSync(CONTENT).map((f) => f.slice(0, -5)).join(", ")})`);
const [slug] = pos, file = path.join(CONTENT, `${slug}.json`); if (!fs.existsSync(file)) usage(`no spec: ${rel(file)}`);
let spec; try { spec = { ...JSON.parse(fs.readFileSync(file, "utf8")), ...flags }; } catch (e) { usage(`${rel(file)}: ${e.message}`); }
if (spec.slug !== slug) usage(`${rel(file)}: slug is "${spec.slug}", expected "${slug}"`);
const day = new Date(`${spec.date}T00:00:00Z`); if (!/^\d{4}-\d\d-\d\d$/.test(spec.date || "") || isNaN(day) || day.toISOString().slice(0, 10) !== spec.date) usage(`date "${spec.date}" is not a real YYYY-MM-DD date`);
if (!spec.time || !spec.venue) usage("the spec needs time and venue");
if (!Array.isArray(spec.headline) || spec.headline.length !== 3) usage("headline is three words: two on the first line, one on the second");
const grounds = flags.grounds ? flags.grounds.split(",") : spec.grounds; for (const g of grounds) if (!["red", "white"].includes(g)) usage(`ground "${g}" is not red or white`);
const [y, m, d] = spec.date.split("-"), weekday = day.toLocaleDateString("en-GB", { weekday: "long", timeZone: "UTC" }).toUpperCase(), when = `${weekday} ${d}/${m}/${y}\n${spec.time}`;
const OUT = path.resolve(REPO, process.env.MFK_OUT || outDir("media-team-meetup", slug)); fs.mkdirSync(OUT, { recursive: true });
const pose = JSON.parse(fs.readFileSync(path.join(HERE, "pose.json"), "utf8")), problems = [], qa = { slug, when: when.split("\n"), venue: spec.venue, files: {} }, b = await launch();
for (const ground of grounds) {
  const page = await b.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  page.on("pageerror", (e) => { problems.push(e.message); }); await route(page, { "/meetup/": HERE }); await page.goto("http://mfk.local/");
  const r = await page.evaluate(async (a) => (await import("/meetup/page.js")).compose(a), { ground, pose, when, where: spec.venue, headline: spec.headline, foot: spec.foot, logo: `/repo/brand/logo/official/MF_Kochi_Logo_${ground === "red" ? "border" : "long"}.png` });
  const f = path.join(OUT, `media-team-meetup-${spec.date}-${ground}.png`); await page.locator("#poster").screenshot({ path: f }); await page.close();
  qa.files[path.basename(f)] = r.problems; problems.push(...r.problems.map((p) => `${ground}: ${p}`)); console.log(`→ ${rel(f)}${r.problems.length ? "  PROBLEM" : ""}`);
}
await b.close(); fs.writeFileSync(path.join(OUT, "qa.json"), JSON.stringify(qa, null, 2) + "\n"); console.log(`→ ${rel(path.join(OUT, "qa.json"))}`);
if (problems.length) { console.error(problems.join("\n")); process.exit(1); }
