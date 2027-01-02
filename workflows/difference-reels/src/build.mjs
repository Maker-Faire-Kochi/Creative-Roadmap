// Difference reels: builds a HyperFrames project from one spec (content/<slug>.json) and, with --render, the MP4.
// The trend's grammar, pair by pair: "This is X." (X's picture pops in on the right, Makey turns to it) → "This is Y."
// (Y on the left) → "What's the difference?" (Makey faces the viewer, a red ? pops) → X's definition → Y's definition
// (each picture swaps to its second photo halfway through its definition). Then the end card (Makey waving, lockup,
// the event date from content/event.json) with the closing line. General direction: paper ground, Anton labels, ink hairline plates, red only
// for the question. One voice clip per line (src/voice.mjs), so every cue hangs off a line's start.
// Forked in part from workflows/live-action/src/build.mjs (SFX table and lanes, composition helper, project tail).
// usage: node src/build.mjs <slug> --lang=ml|en --voice=edge[:<voice>]|kokoro[:<voice>]|heygen:<id>|file:<wav>
//                          [--pairs=id,id] [--cut=<name>] [--say-as-shown] [--render] [--no-check]
// Output: $MFK_OUT (default output/difference-reels/<slug>/<lang>-<engine>/, git-ignored). Render only when asked.
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";
import { renderEndCard } from "../../live-action/src/end-card.mjs";
import { signoff } from "../../../content/event.mjs";
// The footer's second line, on the reel and its end card: MAKER FAIRE KOCHI · 5–6 FEB 2027 (content/event.json; it
// read COMING SOON until the owner confirmed the dates, 2027-01-01).
const SIGNOFF = signoff({ short: true });
import { plateFor } from "../../live-action/src/photos.mjs";
import { parseVoice, voiceLines } from "./voice.mjs";
import { makeyStills } from "./makey.mjs";
import { get, need, outDir, cacheDir, chromePath } from "../../../config/mfk.mjs";

const PKG = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const REPO = path.resolve(PKG, "../..");
const HF = "hyperframes@0.8.229"; // pinned, as the live-action workflows
const W = 1080, H = 1920, FPS = 30;
const C = { paper: "#F6F6F3", ink: "#222222", red: "#EA002A" };
const ROLES = ["introX", "introY", "question", "defineX", "defineY"];
// A pair may stop early (stopAfter: a role) and hold its last frame for `hold` s: the reel's cliffhanger ending.
// An `outro` line (e.g. "Comment your answers.") follows the pair's last line; the hold comes after it.
const rolesOf = (p) => [...(p.stopAfter ? ROLES.slice(0, ROLES.indexOf(p.stopAfter) + 1) : ROLES), ...(p.outro ? ["outro"] : [])];
// Silence after each line (s): a beat to look at a new picture, a longer one after the question.
const GAP = { introX: 0.3, introY: 0.35, question: 0.5, defineX: 0.45, defineY: 0.3 };
const PAIR_TAIL = 0.55, PAIR_EXIT = 0.35, SWAP_AT = 0.5;
const CAP = { lead: 0.05, tail: 0.2 };
// Layout (px). Reels show a slimmer top bar than stories, so the labels start at 150.
// v2 (user, 2026-11-04): pictures higher, footer lower, more air between pictures, caption, Makey and footer.
const L = {
  label: { top: 150, h: 64, size: 46 },
  plate: { top: 232, size: 440, xs: { left: 60, right: 580 } },
  caption: { top: 740, h: 200, x: 70, w: 940 },
  makey: { feet: 1560, h: 530, cx: 540 },
  q: { left: 700, top: 1010, size: 160 },
  endText: { top: 1080, size: 104 },
  footer: { x: 70, logoW: 400, base: 1770, label: 24 },
};
const FACES = {
  en: { family: "Anton MF", file: "guidelines/brand-guidelines/fonts/Anton-Regular.ttf", weight: 400, max: 64, min: 44, rows: 3, lineHeight: 1.08, upper: true },
  ml: { family: "Noto Sans Malayalam MF", file: "guidelines/brand-guidelines/fonts/NotoSansMalayalam-variable.ttf", weight: 600, max: 50, min: 34, rows: 3, lineHeight: 1.5, upper: false },
};
const LABEL_FONT = "guidelines/brand-guidelines/fonts/IBMPlexMono-Medium.ttf", ANTON = FACES.en.file;
const SFX_DIR = get("sfxDir"); // the machine config (workflows/README.md § Machine config)
const SFX = {
  pop: { file: "pop.mp3", dur: 0.72, peak: 0.12 }, short: { file: "whoosh-short.mp3", dur: 0.575, peak: 0.175 },
  click: { file: "click-soft.mp3", dur: 0.3, peak: 0.02 },
};

// ── Arguments and spec ───────────────────────────────────────────────────────
const args = process.argv.slice(2);
const opt = (k) => args.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const slug = args.find((a) => !a.startsWith("--"));
const lang = opt("lang");
const fail = (m) => { console.error(m); process.exit(2); };
if (!slug || !["ml", "en"].includes(lang) || !opt("voice")) fail("usage: node src/build.mjs <slug> --lang=ml|en --voice=edge|edge:<v>|kokoro[:<v>]|heygen:<id>|file:<wav> [--pairs=a,b] [--say-as-shown] [--render] [--no-check]");
const SPEC_FILE = path.join(PKG, "content", `${slug}.json`);
if (!fs.existsSync(SPEC_FILE)) fail(`no spec: ${path.relative(REPO, SPEC_FILE)}`);
const spec = JSON.parse(fs.readFileSync(SPEC_FILE, "utf8"));
const PHOTOS = JSON.parse(fs.readFileSync(path.join(PKG, "content/photos.json"), "utf8")).photos;
// --cut=<name>: a named version from spec.cuts (its own end card; `plain` pairs drop stopAfter/outro/hold).
const CUT = opt("cut");
if (CUT) {
  const c = spec.cuts?.[CUT] ?? fail(`--cut: no cut "${CUT}" in spec.cuts (${Object.keys(spec.cuts ?? {}).join(", ") || "none"})`);
  if (c.end) spec.end = c.end;
  for (const id of c.plain ?? []) { const p = spec.pairs.find((x) => x.id === id); if (p) { delete p.stopAfter; delete p.outro; delete p.hold; } }
}
let V;
try { V = parseVoice(opt("voice"), spec, lang); } catch (e) { fail(e.message); }
const CACHE = path.resolve(REPO, process.env.MFK_CACHE || cacheDir("difference-reels", "_cache"));
const OUT = path.resolve(REPO, process.env.MFK_OUT || outDir("difference-reels", slug, `${lang}-${V.engine}${CUT ? `-${CUT}` : ""}`));
if (!process.env.HYPERFRAMES_PYTHON && fs.existsSync(path.join(CACHE, "kokoro-venv/bin/python"))) process.env.HYPERFRAMES_PYTHON = path.join(CACHE, "kokoro-venv/bin/python");
const wanted = opt("pairs")?.split(",") ?? spec.trial ?? spec.pairs.map((p) => p.id);
const pairs = wanted.map((id) => spec.pairs.find((p) => p.id === id) ?? fail(`--pairs: no pair "${id}"`));
for (const p of pairs) {
  if (p.stopAfter && !ROLES.includes(p.stopAfter)) fail(`${p.id}.stopAfter: one of ${ROLES.join(", ")}`);
  if (p.stopAfter && p !== pairs[pairs.length - 1]) fail(`${p.id}.stopAfter: only the last pair can stop early`);
  if (p.outro && p !== pairs[pairs.length - 1]) fail(`${p.id}.outro: only the last pair can have an outro`);
  for (const r of rolesOf(p)) if (r === "outro" ? !p.outro[lang] : !p.lines?.[lang]?.[r]) fail(`${p.id}: ${r === "outro" ? "outro" : "lines"}.${lang}${r === "outro" ? "" : `.${r}`} missing`);
  for (const s of ["x", "y"]) {
    const pics = p[s].pictures ?? [];
    if (pics.length < 1 || pics.length > 2) fail(`${p.id}.${s}.pictures: one or two photo ids (content/photos.json)`);
    for (const id of pics) if (!PHOTOS[id]) fail(`${p.id}: photo "${id}" is not in content/photos.json`);
  }
}
need("sfxDir", "SFX library");
for (const [what, f] of [["caption font", path.join(REPO, FACES[lang].file)], ["label font", path.join(REPO, LABEL_FONT)]]) if (!fs.existsSync(f)) fail(`${what} missing: ${f}`);

const probe = (file) => Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file], { encoding: "utf8" }));
const r3 = (v) => Math.round(v * 1000) / 1000;
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
const asShown = args.includes("--say-as-shown");

// ── Lines and voice ──────────────────────────────────────────────────────────
const END = (spec.end?.kind ?? "cta") !== "none";
const lines = pairs.flatMap((p, pi) => rolesOf(p).map((role) => {
  const src = role === "outro" ? { show: p.outro, speak: p.outro.speak } : { show: Object.fromEntries(Object.entries(p.lines).map(([k, v]) => [k, v[role]])), speak: Object.fromEntries(Object.entries(p.speak ?? {}).map(([k, v]) => [k, v[role]])) };
  return { id: `p${pi + 1}-${role}`, pi, pair: p.id, role, show: src.show[lang], say: (!asShown && src.speak?.[lang]) || src.show[lang], means: lang === "ml" ? src.show.en ?? "" : "" };
}));
const closerShow = END ? spec.closer?.[lang] : null;
if (closerShow) lines.push({ id: "closer", pi: -1, pair: "end", role: "closer", show: closerShow, say: (!asShown && spec.closer.speak?.[lang]) || closerShow, means: lang === "ml" ? spec.closer.en : "" });
let voiced;
try { voiced = await voiceLines({ ...V, lang, lines, cache: CACHE, table: spec.recordingLines }); } catch (e) { fail(`voice (${V.engine}): ${e.message}`); }
const line = Object.fromEntries(voiced.map((l) => [l.id, l]));

// ── Timeline ─────────────────────────────────────────────────────────────────
let t = spec.lead ?? 0.35;
const P = pairs.map((p, pi) => {
  const at = r3(t);
  const roles = rolesOf(p), last = roles[roles.length - 1];
  for (const role of roles) {
    const l = line[`p${pi + 1}-${role}`]; l.at = r3(t);
    t += l.dur + (p.stopAfter && role === last ? p.hold ?? 3 : role === "defineY" ? PAIR_TAIL : GAP[role]);
  }
  const L5 = Object.fromEntries(roles.map((r) => [r, line[`p${pi + 1}-${r}`]]));
  const end = r3(t);
  const swap = (s, l) => (l && p[s].pictures.length > 1 ? r3(l.at + SWAP_AT * l.dur) : null);
  return { ...p, n: pi + 1, at, end, dur: r3(end - at), L: L5, swapX: swap("x", L5.defineX), swapY: swap("y", L5.defineY) };
});
const endAt = r3(t);
const closer = line.closer;
const END_SEC = END ? r3(Math.max(spec.end?.seconds ?? 3.6, closer ? 0.7 + closer.dur + 0.9 : 0)) : 0;
if (closer) closer.at = r3(endAt + 0.7);
const total = r3(endAt + END_SEC);
// Makey's pose at each line's start: introX/defineX turn right (X's picture), introY/defineY left, the question front.
const POSE = { introX: "right", defineX: "right", introY: "left", defineY: "left", question: "front" };
const poses = [[0, "front"]];
for (const p of P) {
  for (const role of rolesOf(p)) poses.push([p.L[role].at, role === "outro" ? p.outro.pose ?? "wave" : POSE[role]]);
  if (!p.stopAfter) poses.push([r3(p.end - PAIR_EXIT), "front"]);
}

// ── Assets ───────────────────────────────────────────────────────────────────
fs.rmSync(path.join(OUT, "assets"), { recursive: true, force: true });
fs.rmSync(path.join(OUT, "compositions"), { recursive: true, force: true });
for (const d of ["assets/voice", "assets/plates", "assets/makey", "assets/sfx", "assets/fonts", "compositions"]) fs.mkdirSync(path.join(OUT, d), { recursive: true });
const write = (rel, text) => fs.writeFileSync(path.join(OUT, rel), text);
for (const l of voiced) fs.copyFileSync(l.wav, path.join(OUT, `assets/voice/${l.id}.wav`));
const credits = new Map();
// A side's second photo only shows during its definition: a pair that stops before it shows (and credits) the first.
const shown = (p, s) => (p.L[s === "x" ? "defineX" : "defineY"] ? p[s].pictures : p[s].pictures.slice(0, 1));
for (const p of P) for (const s of ["x", "y"]) for (const id of shown(p, s)) if (!credits.has(id)) {
  fs.copyFileSync(await plateFor(id, PHOTOS[id], CACHE, { size: L.plate.size }), path.join(OUT, `assets/plates/${id}.png`));
  credits.set(id, PHOTOS[id]);
}
const MK = await makeyStills({ cache: CACHE });
for (const [k, m] of Object.entries(MK)) fs.copyFileSync(m.file, path.join(OUT, `assets/makey/${k}.png`));
for (const f of [FACES[lang].file, ANTON, LABEL_FONT, "brand/fonts/BalooChettan2-800-malayalam.woff2"]) fs.copyFileSync(path.join(REPO, f), path.join(OUT, "assets/fonts", path.basename(f)));
fs.copyFileSync(path.join(REPO, "brand/logo/official/MF_Kochi_Logo_long.png"), path.join(OUT, "assets/MF_Kochi_Logo_long.png"));
const end = END && await renderEndCard({ ground: spec.end?.ground ?? "red", seconds: END_SEC, label: spec.end?.label ?? spec.label, signoff: SIGNOFF, out: path.join(OUT, "assets/end.mp4"), base: L.footer.base });

// ── Captions: the largest size at which each line wraps into the box, measured in the real fonts (Chrome) ──
const FACE = FACES[lang];
const browser = await chromium.launch({ executablePath: chromePath() });
const page = await browser.newPage();
const ROUTES = { "/w/": path.join(REPO, "workflows/live-action/src/browser"), "/repo/": REPO };
await page.route("http://mfk.local/**", (r) => {
  const u = decodeURIComponent(new URL(r.request().url()).pathname);
  if (u === "/r.html") return r.fulfill({ body: "<!doctype html><meta charset=utf-8>", contentType: "text/html" });
  const root = Object.keys(ROUTES).find((k) => u.startsWith(k)), f = root && path.join(ROUTES[root], u.slice(root.length));
  if (!f || !f.startsWith(ROUTES[root]) || !fs.existsSync(f)) return r.fulfill({ status: 404 });
  r.fulfill({ path: f, contentType: /\.m?js$/.test(f) ? "text/javascript" : "application/octet-stream" });
});
await page.goto("http://mfk.local/r.html");
const capLines = voiced.filter((l) => l.role !== "closer");
const fitted = await page.evaluate(async ({ face, items, box }) => {
  const ff = new FontFace("Cap", `url(/repo/${face.file})`, { weight: String(face.weight) });
  await ff.load(); document.fonts.add(ff);
  const { wrap } = await import("/w/wrap.mjs");
  const ctx = document.createElement("canvas").getContext("2d");
  const measure = (s, h) => { ctx.font = `${face.weight} ${h}px Cap`; return ctx.measureText(s).width; };
  // Largest size whose rows fit both the width (wrap) and the band's height; then, if giving up to 12% of that size
  // saves a row (no lone word on a second row), the smaller size.
  const at = (text, h, rows) => { try { const r = wrap(text, { maxW: box.w, maxH: h, minH: h, maxRows: rows, measure }); return r.rows.length * r.h * face.lineHeight <= box.h ? r : null; } catch { return null; } };
  return items.map((text) => {
    for (let h = face.max; h >= face.min; h -= 2) {
      const r = at(text, h, face.rows);
      if (!r) continue;
      for (let h2 = h - 2; r.rows.length > 1 && h2 >= Math.max(face.min, Math.ceil(h * 0.88)); h2 -= 2) { const r2 = at(text, h2, r.rows.length - 1); if (r2) return r2; }
      return r;
    }
    return { error: "does not fit" };
  });
}, { face: FACE, items: capLines.map((l) => (FACE.upper ? l.show.toUpperCase() : l.show)), box: { w: L.caption.w, h: L.caption.h } });
await browser.close();
capLines.forEach((l, i) => {
  const f = fitted[i];
  if (f.error) fail(`${l.id}: the caption does not fit in ${FACE.rows} rows at ${FACE.min}px: ${l.show}`);
  if (f.rows.length * f.h * FACE.lineHeight > L.caption.h + 1) fail(`${l.id}: ${f.rows.length} rows at ${f.h}px overflow the ${L.caption.h}px caption band`);
  l.cap = f;
  console.log(`${l.id} ${f.h}px  ${f.rows.join(" / ")}`);
});

// ── Sound effects (soft, under the voice) ────────────────────────────────────
const sfx = [];
const sound = (id, at, s, vol, landAt) => sfx.push({ id, at: r3(Math.max(0, landAt != null ? landAt + 1 / FPS - s.peak : at)), s, vol });
for (const p of P) {
  sound(`sfx-p${p.n}-x`, 0, SFX.pop, 0.32, p.L.introX.at + 0.06);
  sound(`sfx-p${p.n}-y`, 0, SFX.pop, 0.32, p.L.introY.at + 0.06);
  sound(`sfx-p${p.n}-q`, 0, SFX.pop, 0.22, p.L.question.at + 0.08);
  if (p.swapX) sound(`sfx-p${p.n}-swap-x`, 0, SFX.click, 0.3, p.swapX);
  if (p.swapY) sound(`sfx-p${p.n}-swap-y`, 0, SFX.click, 0.3, p.swapY);
  if (p.L.outro) sound(`sfx-p${p.n}-outro`, 0, SFX.pop, 0.3, p.L.outro.at + 0.04);
  if (!p.stopAfter) sound(`sfx-p${p.n}-out`, r3(p.end - PAIR_EXIT - 0.05), SFX.short, 0.2);
}
if (END) sound("sfx-end", 0, SFX.pop, 0.4, endAt + 0.3);
const lanes = [];
for (const x of sfx.sort((a, b) => a.at - b.at)) {
  let k = lanes.findIndex((e) => e <= x.at);
  if (k < 0) { k = lanes.length; lanes.push(0); }
  lanes[k] = x.at + x.s.dur; x.lane = 7 + k;
}
for (const f of new Set(sfx.map((x) => x.s.file))) fs.copyFileSync(path.join(SFX_DIR, f), path.join(OUT, "assets/sfx", f));

// ── Compositions ─────────────────────────────────────────────────────────────
const composition = (id, css, body, script) => `<template>
  <style>
    #root { position: absolute; inset: 0; }
${css}
  </style>
  <div id="root" data-composition-id="${id}" data-width="${W}" data-height="${H}" data-layout-allow-overlap>
${body}
  </div>
  <script>
    const tl = gsap.timeline({ paused: true });
${script}
    window.__timelines["${id}"] = tl;
  </script>
</template>
`;
const antonFace = `    @font-face { font-family: "Anton MF"; src: url("assets/fonts/Anton-Regular.ttf"); font-weight: 400; }`;

// One composition per pair: the two labelled plates and the question mark, timed from the pair's start.
for (const p of P) {
  const id = `pair-${p.n}`, rel = (v) => r3(v - p.at), side = (s) => (s === "x" ? "right" : "left");
  const intro = { x: p.L.introX, y: p.L.introY }, swap = { x: p.swapX, y: p.swapY };
  const sideEl = (s) => {
    const pics = shown(p, s), st = rel(intro[s].at);
    return `    <!-- ${esc(p[s].label)} (${side(s)}): ${pics.map((x) => `${x} (${esc(PHOTOS[x].licence)})`).join(", ")} -->
    <div id="${id}-${s}" class="clip side ${side(s)}" data-start="${st}" data-duration="${r3(p.dur - st)}" data-track-index="${s === "x" ? 0 : 1}">
      <div id="${id}-${s}-in" class="side-in">
        <div class="label">${esc(p[s].label)}</div>
        <div class="plate">${pics.map((x, i) => `<img class="photo${i ? " b" : ""}" id="${id}-${s}-${i ? "b" : "a"}" src="assets/plates/${x}.png" alt="${esc(PHOTOS[x].alt)}" />`).join("")}</div>
      </div>
    </div>`;
  };
  // The ? leaves before the first definition; on a pair that stops at the question it stays to the end.
  // With an outro the ? leaves as it starts (Makey's wave would cover it).
  const q = p.L.question, held = p.stopAfter === "question" && !p.L.outro;
  const qOff = held ? p.end : r3(Math.min(q.at + q.dur + 0.3, p.L.defineX?.at ?? Infinity, p.L.outro?.at ?? Infinity));
  const anim = (s) => {
    const st = rel(intro[s].at);
    return `    tl.fromTo("#${id}-${s}-in", { scale: 0.6, opacity: 0, y: 30 }, { scale: 1, opacity: 1, y: 0, duration: 0.42, ease: "back.out(1.7)" }, ${st});${swap[s] ? `
    tl.fromTo("#${id}-${s}-b", { opacity: 0 }, { opacity: 1, duration: 0.14, ease: "none" }, ${rel(swap[s])});` : ""}`;
  };
  write(`compositions/${id}.html`, composition(id,
    `${antonFace}
    .side { position: absolute; top: ${L.label.top}px; width: ${L.plate.size}px; height: ${L.plate.top + L.plate.size - L.label.top}px; }
    .side.left { left: ${L.plate.xs.left}px; }
    .side.right { left: ${L.plate.xs.right}px; }
    .side-in { position: absolute; inset: 0; transform-origin: 50% 70%; }
    .label { position: absolute; left: -20px; right: -20px; top: 0; height: ${L.label.h}px; display: flex; align-items: flex-end; justify-content: center;
      font-family: "Anton MF"; font-size: ${L.label.size}px; line-height: 1; letter-spacing: 0.01em; color: ${C.ink}; white-space: nowrap; }
    .plate { position: absolute; left: 0; top: ${L.plate.top - L.label.top}px; width: ${L.plate.size}px; height: ${L.plate.size}px; }
    .photo { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }
    .photo.b { opacity: 0; }
    .q { position: absolute; left: ${L.q.left}px; top: ${L.q.top}px; width: 140px; height: 200px; }
    .q span { display: block; font-family: "Anton MF"; font-size: ${L.q.size}px; line-height: 1; color: ${C.red}; transform-origin: 30% 90%; }`,
    `${sideEl("x")}
${sideEl("y")}
    <div id="${id}-q" class="clip q" data-start="${rel(q.at)}" data-duration="${r3(qOff - q.at)}" data-track-index="2"><span id="${id}-q-mark">?</span></div>`,
    `${anim("x")}
${anim("y")}
    tl.fromTo("#${id}-q-mark", { scale: 0, rotation: -18 }, { scale: 1, rotation: 10, duration: 0.32, ease: "back.out(2.2)" }, ${rel(q.at)});
${held ? "" : `    tl.to("#${id}-q-mark", { scale: 0, duration: 0.14, ease: "power2.in" }, ${r3(rel(qOff) - 0.15)});
`}${p.stopAfter ? "" : `    tl.to(["#${id}-x-in", "#${id}-y-in"], { y: -60, opacity: 0, duration: 0.3, ease: "power3.in", stagger: 0.05 }, ${r3(p.dur - PAIR_EXIT)});`}`));
}

// Makey: four stills stacked, feet on one spot; a pose change is a hard switch with a small settle.
const MS = L.makey.h / Math.max(...Object.values(MK).map((m) => m.h));
const mkPos = (m) => ({ w: r3(m.w * MS), h: r3(m.h * MS), left: r3(L.makey.cx - m.feetX * MS), top: r3(L.makey.feet - m.h * MS) });
const POSES = ["front", "right", "left", "wave"];
write("compositions/makey.html", composition("makey",
  `    #mk { position: absolute; inset: 0; transform-origin: ${L.makey.cx}px ${L.makey.feet}px; }
    .pose { position: absolute; display: block; opacity: 0; }
${POSES.map((k) => { const m = mkPos(MK[k]); return `    #mk-${k} { left: ${m.left}px; top: ${m.top}px; width: ${m.w}px; height: ${m.h}px; }`; }).join("\n")}`,
  `    <!-- Makey (makerfaire.in, workflows/motion-posters/vendor/website), stills from src/makey.mjs: front, right (Makey's left arm up, head turned to the right picture), left -->
    <div id="mk-clip" class="clip" data-start="0" data-duration="${endAt}" data-track-index="0" style="position:absolute;inset:0">
      <div id="mk">
${POSES.map((k) => `        <img id="mk-${k}" class="pose" src="assets/makey/${k}.png" alt="Makey the robot${k === "front" ? "" : `, turned ${k}`}" />`).join("\n")}
      </div>
    </div>`,
  `    tl.fromTo("#mk", { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: 0.3, ease: "back.out(1.6)" }, 0);
${poses.map(([at, k], i) => `    tl.set(${JSON.stringify(POSES.map((x) => `#mk-${x}`))}, { opacity: 0 }, ${at}); tl.set("#mk-${k}", { opacity: 1 }, ${at});${i ? `
    tl.fromTo("#mk", { scaleY: 0.97, scaleX: 1.02 }, { scaleY: 1, scaleX: 1, duration: 0.16, ease: "back.out(2)", immediateRender: false }, ${at});` : ""}`).join("\n")}
${END ? `    tl.to("#mk", { y: 40, opacity: 0, duration: 0.25, ease: "power2.in" }, ${r3(endAt - 0.28)});` : ""}`));

// Captions: one card per line, from just before the voice to just after it.
// Without an end card the last caption stays up through the hold, to the last frame.
const caps = capLines.map((l, i) => {
  const lastHeld = !END && i === capLines.length - 1;
  return { ...l, start: r3(Math.max(0, l.at - CAP.lead)), end: lastHeld ? total : r3(Math.min(l.at + l.dur + CAP.tail, total)), keep: lastHeld, lane: i % 2 };
});
write("compositions/captions.html", composition("captions",
  `    @font-face { font-family: "${FACE.family}"; src: url("assets/fonts/${path.basename(FACE.file)}"); font-weight: ${FACE.weight === 600 ? "100 900" : FACE.weight}; }
    .cap { position: absolute; left: ${L.caption.x}px; top: ${L.caption.top}px; width: ${L.caption.w}px; height: ${L.caption.h}px; display: flex; align-items: center; justify-content: center; }
    .cap-text { font-family: "${FACE.family}"; font-weight: ${FACE.weight}; line-height: ${FACE.lineHeight}; color: ${C.ink}; text-align: center; white-space: pre; }
    .cap.question .cap-text { color: ${C.red}; }`,
  caps.map((c) => `    <!-- ${esc(c.means || c.show)} -->
    <div id="cap-${c.id}" class="clip cap ${c.role === "question" ? "question" : ""}" data-start="${c.start}" data-duration="${r3(c.end - c.start)}" data-track-index="${c.lane}">
      <div class="cap-text" id="cap-${c.id}-t" style="font-size: ${c.cap.h}px">${c.cap.rows.map(esc).join("<br>")}</div>
    </div>`).join("\n"),
  `    const caps = ${JSON.stringify(caps.map((c) => ({ id: c.id, start: c.start, end: c.end, keep: c.keep })))};
    caps.forEach((c) => {
      tl.fromTo("#cap-" + c.id + "-t", { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.2, ease: "power2.out" }, c.start);
      if (!c.keep) tl.to("#cap-" + c.id + "-t", { opacity: 0, duration: 0.12, ease: "power2.in" }, c.end - 0.13);
    });`));

// The end card, with the closing line lettered under Makey as it is spoken (Latin in Anton, Malayalam in Baloo Chettan 2).
const endRows = spec.closer?.rows?.[lang] ?? [], endIn = closer ? r3(closer.at - endAt) : 0.7;
if (END) write("compositions/end.html", composition("end",
  `${antonFace}
    @font-face { font-family: "Baloo MF"; src: url("assets/fonts/BalooChettan2-800-malayalam.woff2"); font-weight: 800; unicode-range: U+0D00-0D7F, U+200C-200D, U+25CC; }
    #end-video { position: absolute; left: 0; top: 0; width: ${W}px; height: ${H}px; object-fit: cover; }
    #end-text { position: absolute; left: 60px; right: 60px; top: ${L.endText.top}px; text-align: center; }
    .end-row { display: block; font-family: "Baloo MF", "Anton MF"; font-weight: 400; font-size: ${L.endText.size}px; line-height: 1.12; color: ${end.ground.fg}; white-space: nowrap; }
    .end-row.ml { font-weight: 800; font-size: ${Math.round(L.endText.size * 0.92)}px; line-height: 1.3; }`,
  `    <!-- The end card (Makey waving, ${esc(spec.end?.ground ?? "red")} ground, lockup + "${esc(spec.end?.label ?? spec.label)}" / ${esc(SIGNOFF)}), workflows/live-action/src/end-card.mjs -->
    <video id="end-video" class="clip" data-start="0" data-duration="${END_SEC}" data-track-index="0" src="assets/end.mp4" muted playsinline></video>
${endRows.length ? `    <div id="end-text" class="clip" data-start="${endIn}" data-duration="${r3(END_SEC - endIn)}" data-track-index="1">
${endRows.map((r, i) => `      <span id="end-row-${i + 1}" class="end-row${/[\u0D00-\u0D7F]/.test(r) ? " ml" : ""}">${esc(r)}</span>`).join("\n")}
    </div>` : ""}`,
  endRows.map((_, i) => `    tl.fromTo("#end-row-${i + 1}", { opacity: 0, y: 40, scale: 0.9 }, { opacity: 1, y: 0, scale: 1, duration: 0.34, ease: "back.out(1.7)" }, ${r3(endIn + i * 0.55)});`).join("\n")));

// The frame: paper ground, the long lockup and the two label lines (as the motion posters' footer).
const logoH = r3(L.footer.logoW * 646 / 3871);
write("compositions/frame.html", composition("frame",
  `    @font-face { font-family: "IBM Plex Mono MF"; src: url("assets/fonts/IBMPlexMono-Medium.ttf"); font-weight: 500; }
    #ground { position: absolute; inset: 0; background: ${C.paper}; }
    #lockup { position: absolute; left: ${L.footer.x}px; top: ${r3(L.footer.base - logoH)}px; width: ${L.footer.logoW}px; height: ${logoH}px; }
    .foot { position: absolute; right: ${L.footer.x}px; width: 600px; text-align: right; font-family: "IBM Plex Mono MF"; font-weight: 500; font-size: ${L.footer.label}px; line-height: 1; color: ${C.ink}; }
    #foot-label { top: ${L.footer.base - 24 - 34}px; }
    #foot-signoff { top: ${L.footer.base - 24}px; }`,
  `    <div id="ground" class="clip" data-start="0" data-duration="${endAt}" data-track-index="0"></div>
    <img id="lockup" class="clip" data-start="0" data-duration="${endAt}" data-track-index="1" src="assets/MF_Kochi_Logo_long.png" alt="Maker Faire Kochi" />
    <div id="foot-label" class="clip foot" data-start="0" data-duration="${endAt}" data-track-index="2">${esc(spec.label)}</div>
    <div id="foot-signoff" class="clip foot" data-start="0" data-duration="${endAt}" data-track-index="3">${esc(SIGNOFF)}</div>`,
  ""));

// ── Main ─────────────────────────────────────────────────────────────────────
write("index.html", `<!doctype html>
<html lang="${lang === "ml" ? "ml" : "en"}" data-resolution="portrait">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=${W}, height=${H}" />
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
    <style>
      * { margin: 0; padding: 0; box-sizing: border-box; }
      html, body { margin: 0; width: ${W}px; height: ${H}px; overflow: hidden; background: ${C.paper}; }
      #root { width: 100%; height: 100%; }
      .pair, #frame, #makey, #captions, #end { position: absolute; inset: 0; }
      .pair { z-index: 2; } #makey { z-index: 3; } #captions { z-index: 4; } #end { z-index: 6; }
    </style>
  </head>
  <body>
    <!-- ${esc(spec.title)} (${lang}, voice ${esc(V.engine)}:${esc(V.voice)}): generated by workflows/difference-reels/src/build.mjs from
         content/${slug}.json. Edit the spec and rebuild; hand edits here are lost on the next build.
${P.map((p) => `         ${p.at}–${p.end} s  ${esc(p.x.label)} / ${esc(p.y.label)}`).join("\n")}
         ${END ? `${endAt}–${total} s  end card${closer ? `, "${esc(closer.show)}"` : ""}` : `ends on the last question, held ${pairs[pairs.length - 1].hold ?? 3} s`} -->
    <div id="root" data-composition-id="main" data-start="0" data-duration="${total}" data-width="${W}" data-height="${H}">
      <div id="frame" data-composition-id="frame" data-composition-src="compositions/frame.html"
        data-start="0" data-duration="${endAt}" data-track-index="0" data-track-kind="graphics" data-width="${W}" data-height="${H}"></div>
${P.map((p) => `      <div id="pair-${p.n}" class="pair" data-composition-id="pair-${p.n}" data-composition-src="compositions/pair-${p.n}.html"
        data-start="${p.at}" data-duration="${p.dur}" data-track-index="1" data-track-kind="graphics" data-width="${W}" data-height="${H}"></div>`).join("\n")}
      <div id="makey" data-composition-id="makey" data-composition-src="compositions/makey.html"
        data-start="0" data-duration="${endAt}" data-track-index="2" data-track-kind="graphics" data-width="${W}" data-height="${H}"></div>
      <div id="captions" data-composition-id="captions" data-composition-src="compositions/captions.html"
        data-start="0" data-duration="${endAt}" data-track-index="3" data-track-kind="captions" data-width="${W}" data-height="${H}"></div>
${END ? `      <div id="end" data-composition-id="end" data-composition-src="compositions/end.html"
        data-start="${endAt}" data-duration="${END_SEC}" data-track-index="4" data-track-kind="graphics" data-width="${W}" data-height="${H}"></div>` : ""}
${voiced.map((l) => `      <audio id="vo-${l.id}" class="clip" data-start="${l.at}" data-duration="${l.dur}" data-track-index="5" src="assets/voice/${l.id}.wav" data-volume="1"></audio>`).join("\n")}
${sfx.map((x) => `      <audio id="${x.id}" class="clip" data-start="${x.at}" data-duration="${x.s.dur}" data-track-index="${x.lane}" src="assets/sfx/${x.s.file}" data-volume="${x.vol}"></audio>`).join("\n")}
    </div>
    <script>
      window.__timelines["main"] = gsap.timeline({ paused: true });
    </script>
  </body>
</html>
`);

const name = `${slug}-${lang}-${V.engine}${CUT ? `-${CUT}` : ""}`;
write("package.json", JSON.stringify({ name, private: true, type: "module", scripts: { dev: `npx --yes ${HF} preview`, check: `npx --yes ${HF} check`, render: `npx --yes ${HF} render --quality delivery --output ${name}.mp4` } }, null, 2) + "\n");
write("hyperframes.json", JSON.stringify({ $schema: "https://hyperframes.heygen.com/schema/hyperframes.json", paths: { blocks: "compositions", components: "compositions/components", assets: "assets" }, media: { autoProxy: true }, authoringSkill: "hyperframes" }, null, 2) + "\n");
write("meta.json", JSON.stringify({ id: name, name: `${spec.title} (${lang}, ${V.engine})` }, null, 2) + "\n");
const ss = (v) => v.toFixed(2);
write("SUBTITLES.md", `# ${spec.title}: subtitles (${lang}, voice ${V.engine}:${V.voice})\n\n${spec.status ?? ""}\n\nPairs: ${P.map((p) => `${p.n} ${p.x.label} / ${p.y.label}`).join(" · ")}${END ? ". The closing line is spoken over the end card, which shows it." : `. The reel ends on the last pair's ${pairs[pairs.length - 1].stopAfter ?? "definitions"}, held to the last frame.`}\n\n| # | Pair | Reel time | Role | On screen | Means |\n|---|---|---|---|---|---|\n${caps.map((c, i) => `| ${i + 1} | ${c.pi + 1} | ${ss(c.start)}–${ss(c.end)} | ${c.role} | ${c.show} | ${c.means} |`).join("\n")}\n${closer ? `\nEnd card ${ss(closer.at)}–${ss(closer.at + closer.dur)}: ${closer.show}${closer.means ? ` (${closer.means})` : ""}\n` : ""}${V.engine !== "file" ? `\nSpoken text (sent to the voice engine) where it differs from the screen:\n\n${voiced.filter((l) => l.say !== l.show).map((l) => `- ${l.id}: ${l.say}`).join("\n") || "- none"}\n` : ""}`);
write("CREDITS.md", `# ${spec.title}: credits\n\nPhotos (whole, cropped square, on a paper mat with an ink hairline). They stand for the event types, not for Maker Faire Kochi:\n\n${[...credits].map(([id, c]) => `- \`assets/plates/${id}.png\`: ${c.title}, ${c.page}, ${c.author}, ${c.licence}${c.licenceUrl ? ` (${c.licenceUrl})` : ""}, sha256 ${c.sha256}`).join("\n")}\n\nVoice: ${V.engine} ${V.voice}${V.engine === "edge" ? " (Microsoft neural TTS via edge-tts)" : ""}. Makey: makerfaire.in (workflows/motion-posters/vendor/website). Logo: brand/logo/official, intact. SFX: media-use library, Pixabay licence.\n`);
console.log(`project: ${path.relative(REPO, OUT)}  (${total} s: ${P.length} pairs 0–${endAt}${END ? `, end card ${endAt}–${total}` : ", no end card"})`);

// ── Check and render ─────────────────────────────────────────────────────────
// npx is npx.cmd on Windows, which Node starts only through a shell (the arguments are fixed words).
const hf = (a, o = {}) => execFileSync("npx", ["--yes", HF, ...a], { cwd: OUT, encoding: "utf8", maxBuffer: 1 << 28, shell: process.platform === "win32", ...o });
if (!args.includes("--no-check")) {
  const j = JSON.parse(hf(["check", "--json"], { stdio: ["ignore", "pipe", "ignore"] }));
  const errs = Object.entries(j).filter(([, v]) => v && typeof v === "object" && v.errorCount).map(([k, v]) => `${k}: ${v.errorCount}`);
  console.log(`check: ${j.ok ? "ok" : "FAILED"}${errs.length ? ` (${errs.join(", ")})` : ""}`);
  if (!j.ok) { fs.writeFileSync(path.join(OUT, "check.json"), JSON.stringify(j, null, 2)); console.log(`details: ${path.relative(REPO, path.join(OUT, "check.json"))}`); process.exit(1); }
}
if (args.includes("--render")) {
  hf(["render", "--quality", "delivery", "--output", `${name}.mp4`], { stdio: "inherit" });
  console.log(execFileSync("ffprobe", ["-v", "error", "-count_frames", "-select_streams", "v:0", "-show_entries", "stream=width,height,nb_read_frames:format=duration", "-of", "compact", path.join(OUT, `${name}.mp4`)], { encoding: "utf8" }).trim());
}
