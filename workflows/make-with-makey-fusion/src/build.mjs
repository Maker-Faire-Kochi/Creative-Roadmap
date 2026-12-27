// node src/build.mjs <slug> [--only=<id,id>] [--formats=post,story] [--reroll]
// The Make with Makey fusion posters from content/<slug>.json: per poster, the official Makey rendered in Three.js
// (halftone print shading, the pose the spec names, the archetype's body language), composed in the fusion look
// (DESIGN.md) as a post (1080×1350) and a story (1080×1920), saved at 2× (2160 wide). Every QR is decoded back from the
// saved PNG and checked against the spec's URL; qa.json records it. Output: MFK_OUT, else <outputRoot>/make-with-makey-fusion/<slug>.
// --reroll draws new random strings into the spec first (a new set of layouts: show the user before keeping them).
import fs from "node:fs"; import path from "node:path"; import crypto from "node:crypto"; import { createRequire } from "node:module"; import { execFileSync } from "node:child_process";
import { ROOT, out, rel } from "./paths.mjs";
import { launch, route } from "./browser.mjs";
import { ARCHES, archPose } from "./archetypes.mjs";
import { rng } from "./paint.js";
const req = createRequire(path.join(ROOT, "package.json")), QR = req("qrcode"), jsQR = req("jsqr");
const args = process.argv.slice(2), flags = Object.fromEntries(args.filter((a) => a.startsWith("--")).map((a) => { const [k, v = true] = a.slice(2).split("="); return [k, v]; }));
const [slug] = args.filter((a) => !a.startsWith("--"));
if (!slug) { console.error("usage: node src/build.mjs <slug> [--only=ids] [--formats=post,story] [--reroll]  (specs: " + fs.readdirSync(path.join(ROOT, "content")).filter((f) => f.endsWith(".json")).map((f) => f.slice(0, -5)).join(", ") + ")"); process.exit(2); }
const specFile = path.join(ROOT, "content", `${slug}.json`);
if (!fs.existsSync(specFile)) { console.error(`no spec: ${rel(specFile)}`); process.exit(2); }
const spec = JSON.parse(fs.readFileSync(specFile, "utf8"));
if (spec.slug !== slug) { console.error(`${rel(specFile)}: slug is "${spec.slug}", expected "${slug}"`); process.exit(2); }
const rs = () => [...crypto.randomBytes(8)].map((b) => "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789"[b % 57]).join("");
if (flags.reroll) { spec.strings = { ...spec.strings, round: rs(), posters: Object.fromEntries(spec.posters.map((p) => [p.id, rs()])) }; fs.writeFileSync(specFile, JSON.stringify(spec, null, 2) + "\n"); console.log(`new strings written to ${rel(specFile)}`); }
for (const p of spec.posters) if (!spec.strings?.posters?.[p.id]) { console.error(`${rel(specFile)}: no random string for poster "${p.id}" (run with --reroll)`); process.exit(2); }
const only = typeof flags.only === "string" ? flags.only.split(",") : null, formats = (typeof flags.formats === "string" ? flags.formats : "post,story").split(",");
const OUT = out(slug); fs.mkdirSync(OUT, { recursive: true });

// the round string shuffles the archetypes over the posters (Fisher–Yates, seeded)
const r = rng(spec.strings.round), order = [...ARCHES]; for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
const qrSVG = await QR.toString(spec.url, { type: "svg", margin: 4, errorCorrectionLevel: "M", color: { dark: "#1b1b1b", light: "#ffffff" } });
const decode = (file) => { // the saved PNG, scaled to 1080 wide, through jsQR
  const [w, h] = execFileSync("ffprobe", ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height", "-of", "csv=p=0", file]).toString().trim().split(",").map(Number), W = 1080, H = Math.round((h * W) / w);
  const raw = execFileSync("ffmpeg", ["-v", "error", "-i", file, "-vf", `scale=${W}:${H}`, "-f", "rawvideo", "-pix_fmt", "rgba", "-"], { maxBuffer: 64 << 20 });
  return jsQR(new Uint8ClampedArray(raw.buffer, raw.byteOffset, raw.length), W, H)?.data || null;
};
const browser = await launch(), qa = [];
for (const [i, poster] of spec.posters.entries()) { if (only && !only.includes(poster.id)) continue;
  const arch = order[i % order.length], ps = spec.strings.posters[poster.id], mirror = arch === "peek" ? 1 : rng(ps)() < 0.5 ? -1 : 1;
  const pose = { ...archPose(poster.pose, arch), ...(poster.fx3 ? { fx3: poster.fx3 } : {}) }, big = ["peek", "side", "closeup"].includes(arch);
  for (const fmt of formats) {
    const W = 1080, H = fmt === "post" ? 1350 : 1920, page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 2 });
    page.on("pageerror", (e) => console.error(poster.id, fmt, "page error:", e.message));
    await route(page); await page.goto("http://mfk.local/");
    await page.evaluate(async (a) => {
      const m = await import("/src/makey/makeyMake.js"), rr = await m.renderMakeyMakeInfo({ ...a.pose, fx: a.pose.fx3, style: "comic", dot: a.big ? 30 : undefined, bodyMask: true }, a.big ? { w: 2200, h: 2800 } : { w: 1100, h: 1400 });
      return (await import("/src/compose.js")).compose({ ...a, makey: { src: rr.url, anchors: rr } });
    }, { track: poster, copy: { label: spec.label, headline: spec.headline }, pose, big, arch, fmt, W, H, qrSVG, seed: ps + fmt, urlShown: spec.urlShown, mirror, backdrop: poster.backdrop, makeyX: poster.makeyX });
    const file = path.join(OUT, `${poster.id}-${fmt}.png`);
    await page.locator("#poster").screenshot({ path: file }); await page.close();
    const got = decode(file); qa.push({ file: path.basename(file), arch, mirror, qr: got, qrOk: got === spec.url });
    console.log(`→ ${rel(file)}  ${arch}${mirror < 0 ? " (mirrored)" : ""}  QR ${got === spec.url ? "ok" : "FAILED: " + got}`);
  }
}
await browser.close();
fs.writeFileSync(path.join(OUT, "qa.json"), JSON.stringify({ slug, url: spec.url, posters: qa }, null, 2) + "\n");
const bad = qa.filter((q) => !q.qrOk); if (bad.length) { console.error(`${bad.length} QR code(s) did not decode to ${spec.url}: see qa.json`); process.exit(1); }
