// node src/animate.mjs <move> [--style=comic|flat] [--size=1080] [--fps=24] [--frames-only]
// One of Makey's moves (src/moves/<move>.js) on a transparent ground, 1080×1080 by default, one fixed camera framed by
// the move. Writes MFK_OUT, else <outputRoot>/makey-animations/<move>/<style>/: frames/, makey-<move>.webm (VP9
// alpha), -hevc.mov (HEVC alpha, macOS), .mov (ProRes 4444), .gif, .apng and index.html (a preview on four grounds).
import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
import { SRC, FUSION, MOVES, out, rel } from "./paths.mjs";
import { encodeAlpha } from "./encode.mjs";
const { launch, route } = await import(pathToFileURL(path.join(FUSION, "src/browser.mjs")).href);
const args = process.argv.slice(2), flags = Object.fromEntries(args.filter((a) => a.startsWith("--")).map((a) => { const [k, v = true] = a.slice(2).split("="); return [k, v]; }));
const [move] = args.filter((a) => !a.startsWith("--")), moves = fs.readdirSync(MOVES).filter((f) => f.endsWith(".js") && f !== "common.js").map((f) => f.slice(0, -3));
if (!moves.includes(move)) { console.error(`usage: node src/animate.mjs <move> [--style=comic|flat] [--size=1080] [--fps=24] [--frames-only]   moves: ${moves.join(", ")}`); process.exit(2); }
const style = flags.style || "comic", size = +(flags.size || 1080), fps = +(flags.fps || 24);
if (!["comic", "flat"].includes(style)) { console.error(`--style must be comic or flat`); process.exit(2); }
const OUT = out(move, style), FR = path.join(OUT, "frames"); fs.rmSync(FR, { recursive: true, force: true }); fs.mkdirSync(FR, { recursive: true });

const b = await launch(), page = await b.newPage();
page.on("pageerror", (e) => console.error("page error:", e.message)); page.on("console", (msg) => msg.type() === "error" && console.error(msg.text()));
await route(page, { "/anim/": SRC }); await page.goto("http://mfk.local/");
await page.evaluate(async ({ move, style, size, fps }) => {
  const THREE = await import("three"), m = await import("/src/makey/makeyMake.js"), mv = await import(`/anim/moves/${move}.js`);
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  r.setPixelRatio(1); r.setSize(size, size, false); r.setClearColor(0x000000, 0); r.outputColorSpace = THREE.LinearSRGBColorSpace;
  const { VH, CY } = mv.meta.view, cam = new THREE.PerspectiveCamera(20, 1, 0.1, 200), dist = VH / 2 / Math.tan(Math.PI / 18);
  cam.position.set(0, CY + dist * 0.09, dist); cam.lookAt(0, CY, 0);
  const anim = mv.create({ THREE, m, K: m.KIT, style, fps });
  window.__n = Math.round(anim.T * fps) + 1;
  window.__frame = (f) => { const sc = new THREE.Scene(); sc.add(anim.frame(f / fps)); r.render(sc, cam); return r.domElement.toDataURL("image/png"); };
}, { move, style, size, fps });
const n = await page.evaluate(() => window.__n);
for (let f = 0; f < n; f++) { const u = await page.evaluate((f) => window.__frame(f), f); fs.writeFileSync(path.join(FR, `f${String(f).padStart(4, "0")}.png`), Buffer.from(u.split(",")[1], "base64")); }
await b.close();
console.log(`${n} frames → ${rel(FR)}`);
if (flags["frames-only"]) process.exit(0);
const made = encodeAlpha(FR, fps, OUT, `makey-${move}`);
const vid = made.filter((f) => f.endsWith("hevc.mov") || f.endsWith(".webm"));
fs.writeFileSync(path.join(OUT, "index.html"), `<!doctype html><meta charset=utf-8><title>Makey · ${move} · ${style}</title>
<style>body{margin:0;font:14px system-ui;background:#222;color:#eee}.row{display:flex;gap:16px;padding:16px;flex-wrap:wrap}.c{width:440px;height:440px;border-radius:8px}
.c video,.c img{width:100%;height:100%;object-fit:contain}.ck{background:repeating-conic-gradient(#ccc 0 25%,#fff 0 50%) 0 0/24px 24px}p{padding:0 16px}button{font:inherit;margin-left:16px}</style>
<p>${move} · ${style}. Transparent ground on a checkerboard, indigo, red and black. The videos loop here for review; the files play once.</p>
<button onclick="document.querySelectorAll('video').forEach(v=>{v.currentTime=0;v.play()})">Replay all</button>
<div class=row>${["ck", "#3a3b9f", "#ed1c24", "#000"].map((bg) => `<div class="c ${bg === "ck" ? "ck" : ""}" style="${bg === "ck" ? "" : "background:" + bg}"><video autoplay loop muted playsinline>${vid.map((v) => v.endsWith(".mov") ? `<source src="${v}" type='video/mp4; codecs="hvc1"'>` : `<source src="${v}" type="video/webm">`).join("")}</video></div>`).join("")}</div>
<div class=row><div class="c ck"><img src="makey-${move}.gif"></div><div class="c ck"><img src="makey-${move}.apng"></div></div>`);
for (const f of made) console.log(`→ ${rel(path.join(OUT, f))}`);
console.log(`→ ${rel(path.join(OUT, "index.html"))}`);
