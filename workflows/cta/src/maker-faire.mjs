// The Maker Faire Kochi track: one card from content/<slug>.json, acted by a move in src/moves/. 1080 × 1920, 30 fps,
// 7 s, H.264 + AAC (sound effects only). The QR is decoded back from the finished video's last frame.
import fs from "node:fs"; import path from "node:path";
import { SRC, WF, CONTENT, req, rel, said, ff, decode, addSound, BT709 } from "./paths.mjs";
import { launch, route } from "../../make-with-makey/src/browser.mjs";
const W = 1080, H = 1920, FPS = 30, QR = req("qrcode");
export const MOVES = fs.readdirSync(path.join(SRC, "moves")).filter((f) => f.endsWith(".js") && f !== "common.js").map((f) => f.slice(0, -3)).sort();
export const cards = () => fs.readdirSync(CONTENT).filter((f) => f.endsWith(".json")).map((f) => f.slice(0, -5)).sort();

export function read(slug) {
  const file = path.join(CONTENT, `${slug}.json`), bad = (m) => { throw new Error(`${rel(file)}: ${m}`); };
  let s; try { s = JSON.parse(fs.readFileSync(file, "utf8")); } catch (e) { bad(e.message); }
  if (s.slug !== slug) bad(`slug is "${s.slug}", expected "${slug}"`);
  if (!Array.isArray(s.headline) || s.headline.length < 2 || s.headline.length > 4 || s.headline.some((l) => !/^[A-Z0-9][A-Z0-9'’&,.!?-]{1,13}$/.test(l))) bad("headline needs 2–4 lines, one word of 2–14 capital letters on each");
  if (!/^https:\/\//.test(s.url || "") || s.urlShown !== s.url.slice(8) || s.urlShown !== s.urlShown.toLowerCase()) bad("url must start with https://, and urlShown must be the same address without it, in lower case");
  if (!s.action) bad("action is missing (the line beside the logo, e.g. SCAN TO REGISTER)");
  if (!MOVES.includes(s.move)) bad(`move "${s.move}" is not one of ${MOVES.join(", ")}`);
  return s;
}

/** at: seconds to look at (a contact sheet, no video) */
export async function build({ slug, move, at, OUT }) {
  const spec = read(slug), mv = move || spec.move, name = `${slug}-${mv}`, problems = []; fs.mkdirSync(OUT, { recursive: true });
  const m = QR.create(spec.url, { errorCorrectionLevel: "M" }).modules, mods = Array.from({ length: m.size }, (_, y) => Array.from({ length: m.size }, (_, x) => !!m.get(y, x)));
  // everything on the card is drawn in the one WebGL canvas, so a frame is read straight from it (page screenshots took four times as long)
  const b = await launch(), open = async () => {
    const p = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 }); p.on("pageerror", (e) => problems.push(e.message)); p.on("console", (x) => x.type() === "error" && console.error(x.text().slice(0, 300)));
    await route(p, { "/anim/": path.join(WF, "makey-animations/src"), "/ann/": path.join(WF, "event-announcements/src"), "/cta/": SRC }); await p.goto("http://mfk.local/");
    const info = await p.evaluate(async (a) => { const S = await (await import("/ann/stage.js")).stage({ W: a.W, H: a.H, dpr: 1, ground: "#ea002a" }), q = await import(`/cta/moves/${a.mv}.js`), k = await q.create(S, a); S.rd.setClearColor("#ea002a", 1); window.__f = (t) => { k.frame(t); return S.rd.domElement.toDataURL("image/png"); }; return { T: q.T, sfx: q.sfx }; }, { mv, W, H, mods, link: spec.urlShown, lines: spec.headline, action: spec.action });
    return { p, info, shot: async (t, f) => fs.writeFileSync(f, Buffer.from((await p.evaluate((t) => window.__f(t), t)).split(",")[1], "base64")) };
  };
  const tmp = path.join(OUT, "_frames"); fs.rmSync(tmp, { recursive: true, force: true }); fs.mkdirSync(tmp); const png = (k) => path.join(tmp, `${String(k).padStart(4, "0")}.png`);
  try {
    if (at) {
      const { shot } = await open(); for (const [k, t] of at.entries()) await shot(t, png(k)); const f = path.join(OUT, `${name}-moments.png`), cols = Math.min(7, at.length);
      ff(["-framerate", "1", "-i", path.join(tmp, "%04d.png"), "-vf", `scale=270:-1,tile=${cols}x${Math.ceil(at.length / cols)}:padding=6:color=0x222222`, "-frames:v", "1", f]); said(f);
    } else {
      const K = 3; let info; await Promise.all([0, 1, 2].map(async (w) => { const c = await open(); info = c.info; for (let f = w; f < Math.round(c.info.T * FPS); f += K) await c.shot(f / FPS, png(f)); }));
      const raw = path.join(tmp, "silent.mp4"), mp4 = path.join(OUT, `${name}.mp4`), last = path.join(OUT, `${name}-last.png`);
      ff(["-framerate", String(FPS), "-i", path.join(tmp, "%04d.png"), "-vf", "scale=out_color_matrix=bt709:out_range=tv", ...BT709, "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "15", "-preset", "medium", raw]);
      addSound(raw, info.sfx, info.T, mp4); fs.copyFileSync(png(Math.round(info.T * FPS) - 1), last);
      const got = decode(mp4, { video: true }); if (got !== spec.url) problems.push(`the QR reads ${got}, expected ${spec.url}`); said(mp4, `  ${info.T} s, QR ${got === spec.url ? "ok" : "FAILED"}`); said(last);
      const qa = path.join(OUT, "qa.json"); fs.writeFileSync(qa, JSON.stringify({ slug, move: mv, url: spec.url, qr: got, qrOk: got === spec.url, seconds: info.T, problems }, null, 2) + "\n"); said(qa);
    }
  } finally { await b.close(); fs.rmSync(tmp, { recursive: true, force: true }); }
  return problems;
}
