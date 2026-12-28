// The CTAs the other workflows already make, each run by its own workflow's generator: the words, the looks and the code
// stay there, and a card made here is the card made there. Every track: { what, cards(), looks (takes --at), run(card, o) }.
import fs from "node:fs"; import path from "node:path"; import { spawnSync } from "node:child_process";
import { WF, REPO, req, rel, said, ff, decode, addSound, BT709 } from "./paths.mjs";
import * as MF from "./maker-faire.mjs";
const json = (f) => JSON.parse(fs.readFileSync(f, "utf8")), specs = (wf) => fs.readdirSync(path.join(WF, wf, "content")).filter((f) => f.endsWith(".json")).sort().map((f) => ({ slug: f.slice(0, -5), spec: json(path.join(WF, wf, "content", f)) }));
/** another workflow's script, writing into OUT; its exit code is ours */
const script = (file, args, OUT) => { const r = spawnSync(process.execPath, [path.join(WF, file), ...args], { cwd: REPO, stdio: "inherit", env: { ...process.env, MFK_OUT: OUT } }); return r.status === 0 ? [] : [`${file} ${args.join(" ")} stopped with exit code ${r.status}`]; };
const saveQA = (OUT, qa) => { const f = path.join(OUT, "qa.json"); fs.writeFileSync(f, JSON.stringify(qa, null, 2) + "\n"); said(f); return qa.problems; };

// ---- Make with Makey, 8-bit: the motion story of one poster ----
const bits = () => specs("make-with-makey-8bit").filter(({ spec }) => spec.posters).flatMap(({ slug, spec }) => spec.posters.map((p) => ({ card: `${slug}/${p.id}`, slug, id: p.id })));
// ---- event announcements: the films; four of them act out REGISTRATIONS ARE OPEN and take no other words ----
const films = () => specs("event-announcements").filter(({ spec }) => Array.isArray(spec.headline)).flatMap(({ slug, spec }) => ["stripes", "city", ...(spec.headline.join(" ") === "REGISTRATIONS ARE OPEN" ? ["pull", "open", "days", "kids"] : [])].map((film) => ({ card: `${slug}/${film}`, slug, film })));
// ---- live action: Makey waves over one or two QR codes ----
const waves = () => Object.fromEntries(specs("live-action").filter(({ spec }) => spec.end?.kind === "cta").map(({ slug, spec }) => [slug, spec.end]));
async function wave(card, { OUT }) {
  const { renderEndCard } = await import("../../live-action/src/end-card.mjs"), { launch } = await import("../../make-with-makey/src/browser.mjs");
  const end = waves()[card], T = end.seconds ?? 6, tmp = path.join(OUT, "_parts"), base = path.join(tmp, "base.mp4"), problems = []; fs.mkdirSync(tmp, { recursive: true });
  const { ground } = await renderEndCard({ ground: end.ground ?? "blue", seconds: T, label: end.label, out: base });
  // the QR plates: the measures of live-action's own end card (workflows/live-action/src/build.mjs, end.kind "cta"): keep in step
  const PLATE = 420, PAD = 18, TOP = 960, IN = 0.9, X = end.qr.length === 2 ? [70, 590] : [(1080 - PLATE) / 2], font = path.join(REPO, "guidelines/brand-guidelines/fonts/IBMPlexMono-Medium.ttf"), pics = [];
  { const b = await launch(), p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
    for (const [i, q] of end.qr.entries()) { const svg = await req("qrcode").toString(q.url, { type: "svg", errorCorrectionLevel: "Q", margin: 4, color: { dark: "#222222", light: "#ffffff" } }), f = path.join(tmp, `qr-${i}.png`);
      await p.setContent(`<style>@font-face{font-family:P;src:url(data:font/ttf;base64,${fs.readFileSync(font).toString("base64")})}*{margin:0}.c{position:absolute;left:${X[i] - 25}px;top:${TOP}px;width:${PLATE + 50}px;display:flex;flex-direction:column;align-items:center;font:500 28px/36px P;color:${ground.fg}}.q{background:#fff;border-radius:36px;padding:${PAD}px;line-height:0${["paper", "yellow", "cyan"].includes(end.ground ?? "blue") ? `;box-shadow:inset 0 0 0 2px ${ground.fg}` : ""}}.q svg{width:${PLATE - 2 * PAD}px;height:${PLATE - 2 * PAD}px}b{font:500 32px/40px P;letter-spacing:.04em;color:${ground.accent};margin-top:26px}</style><div class=c><div class=q>${svg}</div><b>${q.caption}</b><span>${q.url.replace(/^https?:\/\//, "")}</span></div>`);
      await p.evaluate(() => document.fonts.ready); await p.screenshot({ path: f, omitBackground: true }); pics.push(f); }
    await b.close(); }
  const video = path.join(tmp, "qr.mp4"), at = (i) => IN + i * 0.12;
  ff(["-i", base, ...pics.flatMap((f) => ["-loop", "1", "-framerate", "30", "-t", String(T), "-i", f]), "-filter_complex", `${pics.map((_, i) => `[${i + 1}:v]format=rgba,fade=in:st=${at(i)}:d=0.25:alpha=1[p${i}]`).join(";")};${pics.map((_, i) => `[${i ? `v${i - 1}` : "0:v"}][p${i}]overlay=0:'30*pow(1-min(1,max(0,(t-${at(i)})/0.35)),3)'[v${i}]`).join(";")}`, "-map", `[v${pics.length - 1}]`, ...BT709, "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "15", "-t", String(T), video]);
  const mp4 = path.join(OUT, `${card}.mp4`), last = path.join(OUT, `${card}-last.png`); addSound(video, [["pop.mp3", 0.24, 0.5], ...pics.map((_, i) => ["pop.mp3", IN + 0.1 + i * 0.12, 0.42])], T, mp4); ff(["-sseof", "-0.2", "-i", mp4, "-frames:v", "1", last]);
  const read = end.qr.map((q, i) => { const f = path.join(tmp, `read-${i}.png`); ff(["-i", last, "-vf", `crop=${PLATE}:${PLATE}:${X[i]}:${TOP}`, f]); const got = decode(f, { W: PLATE, H: PLATE }); if (got !== q.url) problems.push(`the QR reads ${got}, expected ${q.url}`); return { url: q.url, qr: got, qrOk: got === q.url }; });
  fs.rmSync(tmp, { recursive: true, force: true }); said(mp4, `  ${T} s, QR ${read.every((r) => r.qrOk) ? "ok" : "FAILED"}`); said(last); return saveQA(OUT, { card, seconds: T, codes: read, problems });
}
// ---- BuilderInside: the reel's ending on its own, from black (in a reel it dims the footage's last frame) ----
const calls = () => Object.fromEntries(Object.entries(json(path.join(WF, "builder-inside/content/cta.json"))).filter(([k, v]) => k[0] !== "$" && v.headline));
async function builder(card, { OUT }) {
  const { endCard, length, SWEEP } = await import("../../builder-inside/src/endcard.mjs"), cta = calls()[card], T = length(cta), tmp = path.join(OUT, "_parts"), black = path.join(tmp, "last.png"), silent = path.join(tmp, "silent.mp4"); fs.mkdirSync(tmp, { recursive: true });
  ff(["-f", "lavfi", "-i", "color=black:s=1080x1920", "-frames:v", "1", black]); const { problems } = await endCard({ cta, last: black, file: silent, scale: 1, crf: 16 });
  // the reel's own sounds (workflows/builder-inside/src/build.mjs)
  const mp4 = path.join(OUT, `${card}.mp4`), last = path.join(OUT, `${card}-last.png`); addSound(silent, [["whoosh-short.mp3", 0.3, 0.25], ["whoosh.mp3", SWEEP + 0.08, 0.45], ["pop.mp3", 3.4, 0.35], ["pop.mp3", 3.6, 0.28], ["pop.mp3", 3.95, 0.35]], T, mp4); ff(["-sseof", "-0.2", "-i", mp4, "-frames:v", "1", last]);
  fs.rmSync(tmp, { recursive: true, force: true }); said(mp4, `  ${T} s, no QR on this card: the link is lettered`); said(last); return saveQA(OUT, { card, seconds: T, link: cta.link, problems });
}

export const TRACKS = {
  "maker-faire": { what: "Maker Faire Kochi, General look: Makey acts out the news on the link plate, 7 s", looks: true, cards: MF.cards, run: (card, o) => MF.build({ slug: card, move: o.move, at: o.at, OUT: o.OUT }) },
  "make-with-makey": { what: "Make with Makey, comic print, 6 s (makey-animations)", cards: () => specs("makey-animations").map((s) => s.slug), run: (card, o) => script("makey-animations/src/cta.mjs", [card], o.OUT) },
  "make-with-makey-8bit": { what: "Make with Makey, 8-bit, 8 s (make-with-makey-8bit)", looks: true, cards: () => bits().map((b) => b.card), run: (card, o) => { const b = bits().find((x) => x.card === card); return script("make-with-makey-8bit/src/build.mjs", [b.slug, `--only=${b.id}`, "--formats=story", o.at ? `--at=${o.at.join(",")}` : "--film"], o.OUT); } },
  announcements: { what: "Event news films, General look, with music (event-announcements)", looks: true, cards: () => films().map((f) => f.card), run: (card, o) => { const f = films().find((x) => x.card === card); return script("event-announcements/src/build.mjs", [f.slug, `--film=${f.film}`, ...(o.at ? [`--at=${o.at.join(",")}`] : [])], o.OUT); } },
  "live-action": { what: "Makey waves over one or two QR codes, 6 s (live-action)", cards: () => Object.keys(waves()), run: wave },
  "builder-inside": { what: "BuilderInside × Maker Faire Kochi, then the red call to action, 8 s (builder-inside)", cards: () => Object.keys(calls()), run: builder },
};
