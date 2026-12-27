// node workflows/make-with-makey-8bit/src/carousel.mjs <set> [--only=1,4]
// An 8-bit carousel (1080×1350, saved at 2×) from content/carousels/<set>.json: the cover and the last slide are posters
// (poster.js), the insides are carousel.js. Writes, under MFK_OUT (else <outputRoot>/make-with-makey-8bit/<set>/carousel):
// slide-NN.png, sheet.png, strip.png (the slides side by side, as one landscape) and qa.json. Exit 1: the QR failed; 2: usage.
import fs from "node:fs"; import path from "node:path"; import { execFileSync } from "node:child_process";
import { SRC, CONTENT, ANIM, req, out, kitDir, rel } from "./paths.mjs";
import { launch, route } from "../../make-with-makey-fusion/src/browser.mjs";
const QR = req("qrcode"), jsQR = req("jsqr"), DIR = path.join(CONTENT, "carousels"), sets = fs.readdirSync(DIR).filter((f) => f.endsWith(".json")).map((f) => f.slice(0, -5));
const args = process.argv.slice(2), set = args.find((a) => !a.startsWith("--")), only = args.find((a) => a.startsWith("--only="))?.slice(7).split(",").map(Number);
if (!sets.includes(set) || args.some((a) => a.startsWith("--") && !/^--only=\d+(,\d+)*$/.test(a))) { console.error(`usage: node workflows/make-with-makey-8bit/src/carousel.mjs <set> [--only=1,4] (sets: ${sets.join(", ")})`); process.exit(2); }
const json = (f) => JSON.parse(fs.readFileSync(f, "utf8")), spec = json(path.join(DIR, `${set}.json`)), OUT = process.env.MFK_OUT ? out(set) : path.join(out(set), "carousel"), n = spec.slides.length, file = (i) => path.join(OUT, `slide-${String(i + 1).padStart(2, "0")}.png`), qa = [];
fs.mkdirSync(OUT, { recursive: true });
const mods = (url) => { const m = QR.create(url, { errorCorrectionLevel: "M" }).modules; return Array.from({ length: m.size }, (_, y) => Array.from({ length: m.size }, (_, x) => !!m.get(y, x))); };
const posterOf = (s) => { if (!s.card) return s.poster; const c = json(path.join(CONTENT, `${s.card.spec}.json`)), p = c.posters.find((q) => q.id === s.card.poster); if (!p) throw new Error(`content/${s.card.spec}.json has no poster "${s.card.poster}"`); return { ...c.words, ...p }; };
const b = await launch(), jobs = spec.slides.map((s, i) => [s, i]).filter(([, i]) => !only || only.includes(i + 1)), queue = [...jobs];
await Promise.all([0, 1, 2].map(async () => { for (let j; (j = queue.shift()); ) { const [s, i] = j, p = s.kind ? posterOf(s) : null, url = p && p.qr !== false ? p.url : null;
  const pg = await b.newPage({ viewport: { width: 1080, height: 1350 }, deviceScaleFactor: 1 }); pg.on("pageerror", (e) => console.error("page error:", e.message)); await route(pg, { "/kit/": kitDir(spec.kit), "/px/": SRC, "/anim/": ANIM }); await pg.goto("http://mfk.local/");
  const data = await pg.evaluate(async (a) => { if (a.p) { const m = await import("/px/poster.js"), c = await m.setup(a.p, { fmt: "post", dpr: 2, qr: a.qr }); c.frame(null); return c.P.cv.toDataURL("image/png"); }
    const m = await import("/px/carousel.js"), H = a.haze, clears = (x) => { if (x <= H[0][0]) return H[0][1]; for (let q = 1; q < H.length; q++) if (x <= H[q][0]) return H[q - 1][1] + ((H[q][1] - H[q - 1][1]) * (x - H[q - 1][0])) / (H[q][0] - H[q - 1][0]); return H.at(-1)[1]; };
    return (await m.setup(a.s, { dpr: 2, index: a.i, count: a.n, label: a.label, clears })).P.cv.toDataURL("image/png"); }, { p, qr: url ? mods(url) : null, s, i, n, label: spec.label, haze: spec.haze });
  fs.writeFileSync(file(i), Buffer.from(data.split(",")[1], "base64")); await pg.close(); console.log(`→ ${rel(file(i))}`);
  if (url) { const raw = execFileSync("ffmpeg", ["-v", "error", "-i", file(i), "-vf", "scale=1080:1350", "-f", "rawvideo", "-pix_fmt", "rgba", "-"], { maxBuffer: 64 << 20 }), got = jsQR(new Uint8ClampedArray(raw.buffer, raw.byteOffset, raw.length), 1080, 1350)?.data || null; qa.push({ slide: i + 1, qr: got, ok: got === url }); console.log(`${got === url ? "QR ok    " : "QR FAILED"} slide ${i + 1}`); } } }));
await Promise.race([b.close(), new Promise((r) => setTimeout(r, 5000))]);
const files = jobs.map(([, i]) => file(i)); execFileSync("magick", ["montage", ...files, "-tile", "5x", "-geometry", "432x540+8+8", "-background", "#222", path.join(OUT, "sheet.png")]); execFileSync("magick", [...files, "-resize", "432x", "+append", path.join(OUT, "strip.png")]); console.log(`→ ${rel(path.join(OUT, "sheet.png"))}`);
if (!only) fs.writeFileSync(path.join(OUT, "qa.json"), JSON.stringify({ set, direction: spec.direction, slides: n, qr: qa }, null, 2) + "\n");
process.exit(qa.every((q) => q.ok) ? 0 : 1);
