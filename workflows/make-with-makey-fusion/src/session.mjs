// node src/session.mjs <name> [<name> …]
// Session covers in the fusion look from content/sessions/<name>.json: a workshop or session's title, mentor, date and
// time over the mentor's cut-out photo, a backdrop, and Makey's torso with a speech balloon (DESIGN.md § 8). The spec's
// size picks the format (Luma's square by default; 16:9 for banners). Saved at 2×.
// The photo is an input, named relative to the machine config's inputDirs or as output/… (the output root).
// Output: MFK_OUT, else <outputRoot>/make-with-makey-fusion/sessions/<name>.png.
import fs from "node:fs"; import path from "node:path";
import { ROOT, rel } from "./paths.mjs";
import { launch, route } from "./browser.mjs";
import { POSES } from "./makey/poses.mjs";
import { resolveInput, outDir } from "../../../config/mfk.mjs";
const names = process.argv.slice(2).filter((a) => !a.startsWith("--")), DIR = path.join(ROOT, "content/sessions");
const all = fs.readdirSync(DIR).filter((f) => f.endsWith(".json")).map((f) => f.slice(0, -5));
if (!names.length || names.some((n) => !all.includes(n))) { console.error(`usage: node src/session.mjs <name> …   sessions: ${all.join(", ")}`); process.exit(2); }
const OUT = path.resolve(ROOT, "../..", process.env.MFK_OUT || outDir("make-with-makey-fusion", "sessions")); fs.mkdirSync(OUT, { recursive: true });
// Makey for a session: torso in the corner, both arms up cheering, star eyes, burst lines (the default; a spec may change it)
const MAKEY = { turn: 0.42, face: "starry", arms: [{ raise: 2.6, bendZ: 0.25 }, { raise: 2.6, bendZ: 0.25 }], headYaw: 0.2, headTilt: -0.1, gaze: [0.45, 0.2], fx3: ["burst", "sparkle"], legs: [{}, {}] };

const b = await launch();
for (const name of names) {
  const s = JSON.parse(fs.readFileSync(path.join(DIR, `${name}.json`), "utf8"));
  if (s.slug !== name) { console.error(`content/sessions/${name}.json: slug is "${s.slug}"`); process.exit(2); }
  const photoFile = resolveInput(s.photo, `${name}: the mentor's photo`), photo = `data:image/png;base64,${fs.readFileSync(photoFile).toString("base64")}`;
  const pose = { ...MAKEY, ...(typeof s.pose === "string" ? POSES[s.pose] : s.pose || {}) };
  const [VW, VH] = s.size || [1080, 1080], page = await b.newPage({ viewport: { width: VW, height: VH }, deviceScaleFactor: 2 });
  page.on("pageerror", (e) => console.error(name, "page error:", e.message));
  await route(page); await page.goto("http://mfk.local/");
  await page.evaluate(async ([s, pose, photo]) => { const m = await import("/src/makey/makeyMake.js"), rr = await m.renderMakeyMakeInfo({ ...pose, fx: pose.fx3, style: "comic", bodyMask: true }, { w: 1100, h: 1400 });
    return (await import("/src/composeSession.js")).compose({ s, makey: { src: rr.url, anchors: rr }, photo, seed: "Luma" + s.seedName }); }, [{ photoCut: 0, makeyRot: 9, ...s }, pose, photo]);
  const file = path.join(OUT, `${name}.png`); await page.locator("#poster").screenshot({ path: file }); await page.close();
  console.log(`→ ${rel(file)}`);
}
await b.close();
