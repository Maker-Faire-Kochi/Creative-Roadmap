// node workflows/profile-pictures/src/build.mjs <slug> [--only=07,08 | --all]
// Profile pictures from content/<slug>.json, one PNG per option (1080×1080, saved 2160×2160), and a contact sheet that
// shows each in its circle, then at 96 and 48 px on a light and a dark chat list. Without a flag: the spec's `default` options.
// Writes, under MFK_OUT (else <outputRoot>/profile-pictures/<slug>): <option>.png and sheet.png.
// Exit 0 all well; 1 the page threw; 2 usage error or a bad spec.
import fs from "node:fs"; import path from "node:path";
import { launch, route } from "../../make-with-makey-fusion/src/browser.mjs";
import { POSES } from "../../make-with-makey-fusion/src/makey/poses.mjs";
import { REPO, outDir } from "../../../config/mfk.mjs";
import { closeUp } from "./makey-close.mjs";
const HERE = import.meta.dirname, CONTENT = path.resolve(HERE, "../content"), rel = (f) => path.relative(REPO, f);
const usage = (m) => { if (m) console.error(m); console.error("usage: node workflows/profile-pictures/src/build.mjs <slug> [--only=07,08 | --all]"); process.exit(2); };
let only, all = false; const pos = []; for (const a of process.argv.slice(2)) { if (a === "--all") all = true; else if (/^--only=.+/.test(a)) only = a.slice(7).split(","); else if (a.startsWith("--")) usage(`unknown or empty option: ${a}`); else pos.push(a); }
if (pos.length !== 1 || (all && only)) usage(`one slug, please (specs: ${fs.readdirSync(CONTENT).map((f) => f.slice(0, -5)).join(", ")})`);
const [slug] = pos, file = path.join(CONTENT, `${slug}.json`); if (!fs.existsSync(file)) usage(`no spec: ${rel(file)}`);
let spec; try { spec = JSON.parse(fs.readFileSync(file, "utf8")); } catch (e) { usage(`${rel(file)}: ${e.message}`); }
const names = Object.keys(spec.options), ids = all ? names : (only || spec.default).map((o) => names.find((n) => n === o || n.startsWith(`${o}-`)) || usage(`no option "${o}" (${names.join(", ")})`));
const OUT = path.resolve(REPO, process.env.MFK_OUT || outDir("profile-pictures", slug)); fs.mkdirSync(OUT, { recursive: true });
const model = closeUp(fs.readFileSync(path.join(REPO, "workflows/make-with-makey-fusion/src/makey/makeyMake.js"), "utf8")), problems = [], b = await launch();
for (const id of ids) {
  const s = spec.options[id], p = await b.newPage({ viewport: { width: 1080, height: 1080 }, deviceScaleFactor: 2 }); p.on("pageerror", (e) => { problems.push(`${id}: ${e.message}`); });
  await route(p, { "/dp/": HERE }); await p.route("**/src/makey/makeyMake.js", (r) => r.fulfill({ body: model, contentType: "text/javascript" })); await p.goto("http://mfk.local/");
  await p.evaluate(async ([s, POSES]) => {
    const m = await import("/src/makey/makeyMake.js"), mk = [];
    for (const a of s.actors) { const pose = { ...(a.pose ? POSES[a.pose] : {}), fx3: [], ...a.over }, r = await m.renderMakeyMakeInfo({ ...pose, fx: pose.fx3, style: s.flat ? "flat" : "comic", dot: a.dot || 30, bodyMask: true }, { w: 2200, h: 2800 }); mk.push({ src: r.url, anchors: r }); }
    await (await import("/dp/compose.js")).compose(s, mk);
  }, [{ ...s, seed: s.string }, POSES]);
  const f = path.join(OUT, `${id}.png`); await p.locator("#poster").screenshot({ path: f }); await p.close(); console.log(`→ ${rel(f)}`);
}
const n = ids.length, cols = Math.min(4, n), w = Math.max(60 + cols * 424 - 24, 60 + n * 130 + n * 82), p = await b.newPage({ viewport: { width: w, height: 600 }, deviceScaleFactor: 1.5 });
await route(p, { "/out/": OUT }); await p.goto("http://mfk.local/");
await p.evaluate(async ([ids, cols]) => {
  const im = (i, s) => `<img src="/out/${i}.png" style="width:${s}px;height:${s}px;border-radius:50%">`;
  document.body.innerHTML = `<div style="background:#e9e9e6;padding:30px;display:grid;grid-template-columns:repeat(${cols},400px);gap:24px">${ids.map((i) => im(i, 400)).join("")}</div>` + ["#fff", "#111b21"].map((c) => `<div style="background:${c};padding:24px 30px;display:flex;gap:34px;align-items:center">${ids.map((i) => im(i, 96)).join("")}${ids.map((i) => im(i, 48)).join("")}</div>`).join("");
  await Promise.all([...document.images].map((i) => i.decode()));
}, [ids, cols]);
const sheet = path.join(OUT, "sheet.png"); await p.screenshot({ path: sheet, fullPage: true }); console.log(`→ ${rel(sheet)}`); await b.close();
if (problems.length) { console.error(problems.join("\n")); process.exit(1); }
