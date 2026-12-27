// Live-action stories: builds a HyperFrames project from one spec (content/<slug>.json) and, with --render, the MP4:
// the Poster Studio opener, the footage at its locked framing with Anton subtitle cards, the end card, and:
//   moments[]   timed treatments on stressed words, one composition each (README: "Moments"):
//               cutouts (photo stickers), objects (design-system 3D), year (3D digits), logo (the official lockup),
//               poster (one of our finished posters, e.g. a session cover, pops up when it is mentioned)
//   end.kind "video": a finished end card MP4 played whole with its own sound (e.g. a makey-animations CTA card)
//   end.kind "none": no end card, for a finished reel that already closes on a card of its own (captions only)
//   transitions between clips ("flash" | "sweep") and into the end card ("plate" | "sweep" | "cut")
// Version 1 (no moments) was retired on 2026-12-28; its specs build here unchanged.
// usage: node src/build.mjs <slug> [--render] [--no-check]
// Output: $MFK_OUT (default output/live-action/<slug>/, git-ignored). Render only when a person asks for the MP4.
import fs from "node:fs";
import path from "node:path";
import { spawn, execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import QRCode from "qrcode";
import { get, need, outDir, cacheDir, resolveInput } from "../../../config/mfk.mjs";
import { openStudioPage, REPO } from "./studio-page.mjs";
import { renderEndCard } from "./end-card.mjs";
import { envelope, characterBreak } from "./voice.mjs";
import { wrap } from "./browser/wrap.mjs";
import { onScreen } from "./subtitle-language.mjs";
import { render3d } from "./objects3d.mjs";
import { stickerFor } from "./photos.mjs";

const PKG = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const HF = "hyperframes@0.8.229"; // pinned so a story re-renders identically; bump deliberately
const W = 1080, H = 1920, FPS = 30;
const WIPE = 0.4, END = 2.6;
const TX = 0.5;       // sweep: the red panel's pass (v1)
const EXIT = 0.43;    // plate: the end card starts this long before the footage ends, under the shrinking screen
const QR_IN = 0.9;
const RED = "#EA002A", WHITE = "#FFFFFF", INK = "#222222";
const OPENER = { margin: 44, bottomExtra: 40, rowGap: 0.16, inDur: 0.5, energy: 1, curve: "smooth" };
const SUB = { color: RED, maxW: 760, maxH: 60, maxRows: 4, lead: 0.22, pad: 0.1 };
const SUB_TIME = { LEAD: 0.05, HOLD: 0.5, TAIL: 0.3 };
const SUB_ROWS = 2, SUB_MIN = 48;
const FACES = {
  anton: { ch: 0.47, max: 70, min: 56, lineHeight: 1.08, family: "Anton MF", weight: 400, font: "guidelines/brand-guidelines/fonts/Anton-Regular.ttf" },
  plex: { ch: 0.6, max: 64, min: 50, lineHeight: 1.12, family: "IBM Plex Mono MF", weight: 500, font: "guidelines/brand-guidelines/fonts/IBMPlexMono-Medium.ttf" },
  studio: { ch: 0.74, max: SUB.maxH, min: SUB_MIN },
};
const SAFE_BOTTOM = H * 0.1;
// SFX: the HyperFrames media-use library (Pixabay licence, its CREDITS.md). `peak`: seconds from the file's start to
// its loudest moment, so each effect is placed with its peak one frame after the picture.
const SFX_DIR = get("sfxDir"); // the machine config (workflows/README.md § Machine config)
const SFX = {
  pop: { file: "pop.mp3", dur: 0.72, peak: 0.12 }, whoosh: { file: "whoosh.mp3", dur: 0.575, peak: 0.16 },
  short: { file: "whoosh-short.mp3", dur: 0.575, peak: 0.175 }, cinematic: { file: "whoosh-cinematic.mp3", dur: 3.6, peak: 2.925 },
  click: { file: "click.mp3", dur: 0.37, peak: 0.02 },
};
const POP_VOLUMES = [0.5, 0.38, 0.42, 0.55];
const LABEL_FONT = path.join(REPO, "guidelines/brand-guidelines/fonts/IBMPlexMono-Medium.ttf");
const CACHE = path.resolve(REPO, process.env.MFK_CACHE || cacheDir("live-action", "_cache"));

const args = process.argv.slice(2);
const slug = args.find((a) => !a.startsWith("--"));
if (!slug) { console.error("usage: node src/build.mjs <slug> [--render] [--no-check]   (content/<slug>.json)"); process.exit(2); }
const SPEC_FILE = path.join(PKG, "content", `${slug}.json`);
if (!fs.existsSync(SPEC_FILE)) { console.error(`no spec: ${path.relative(REPO, SPEC_FILE)}`); process.exit(2); }
const spec = JSON.parse(fs.readFileSync(SPEC_FILE, "utf8"));
const PHOTOS = JSON.parse(fs.readFileSync(path.join(PKG, "content/photos.json"), "utf8")).photos;
const faceName = spec.subtitleFace ?? "anton", FACE = FACES[faceName];
if (!FACE) { console.error(`subtitleFace: one of ${Object.keys(FACES).join(", ")}`); process.exit(2); }
const OUT = path.resolve(REPO, process.env.MFK_OUT || outDir("live-action", slug));
const fromRepo = (p) => path.resolve(REPO, p);
const clips = spec.clips ?? [{ src: spec.footage.src, subtitles: spec.subtitles, speaker: spec.footage.speaker, frame: spec.footage.frame }];
// subtitleLanguage "en": the cards set each card's `en` line; the spoken words stay as `spoken` (SUBTITLES.md).
let subLang;
try { subLang = onScreen(spec, clips); } catch (e) { console.error(e.message); process.exit(2); }
for (const [i, c] of clips.entries()) if (c.frame) {
  const f = c.frame;
  if (f.x > 0 || f.y > 0 || f.x + f.width < W || f.y + f.height < H) { console.error(`clips[${i}].frame leaves the frame uncovered`); process.exit(2); }
}
const probe = (file) => Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file], { encoding: "utf8" }));
const r3 = (v) => Math.round(v * 1000) / 1000;
const endSpec = { kind: "poster", ...spec.end };
const endFile = ["poster", "video"].includes(endSpec.kind) ? resolveInput(endSpec.from, "end.from") : null;
if (!["poster", "cta", "video", "none"].includes(endSpec.kind)) { console.error(`end.kind: poster, cta, video or none (got ${endSpec.kind})`); process.exit(2); }
const hasEnd = endSpec.kind !== "none"; // "none": a finished reel that already closes on a card of its own
const END_SEC = !hasEnd ? 0 : endSpec.kind === "video" ? r3(probe(endFile)) : endSpec.seconds ?? (endSpec.kind === "cta" ? 6 : END);
// Transitions: between clips "flash" (default) or "sweep"; into the end card "plate", "sweep" or "cut" (default; the older
// end.transition "sweep" is still read).
const TR = { between: spec.transitions?.between ?? "flash", end: hasEnd ? spec.transitions?.end ?? endSpec.transition ?? "cut" : "cut" };
if (!["flash", "sweep"].includes(TR.between) || !["plate", "sweep", "cut"].includes(TR.end)) { console.error("transitions: between flash|sweep, end plate|sweep|cut"); process.exit(2); }
// Footage and end.from are named relative to the config's inputDirs; a missing one stops here, naming the key to set.
const inputs = new Map(clips.map((c, i) => [c, resolveInput(c.src, `clips[${i}].src`)]));
const fromInputs = (c) => inputs.get(c);
need("sfxDir", "SFX library");
if (!fs.existsSync(LABEL_FONT)) { console.error(`label font missing: ${LABEL_FONT}`); process.exit(2); }
if (endSpec.kind === "cta" && !(endSpec.qr?.length >= 1 && endSpec.qr.length <= 2)) { console.error("end.qr: one or two { url, caption }"); process.exit(2); }

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
const flat = (say) => say.replace(/\s*\/\s*/g, " ");

// ── Timeline ──────────────────────────────────────────────────────────────────
// No `opener` key: the story starts on the footage (no Studio callout).
const opener = spec.opener ?? null;
const openerSec = opener ? opener.seconds ?? 3 : 0, rows = opener ? opener.text.split("\n").length : 0;
const footageAt = opener ? r3(openerSec - WIPE) : 0;
let run = 0;
for (const [i, c] of clips.entries()) { c.n = i + 1; c.dur = r3(probe(fromInputs(c))); c.at = r3(run); run += c.dur; }
const footageDur = r3(run), endAt = r3(footageAt + footageDur);
const endStart = TR.end === "plate" ? r3(endAt - EXIT) : endAt, total = r3(endStart + END_SEC);
const subRows = spec.subtitleRows ?? SUB_ROWS;
const fit = subRows ? { rows: subRows, perRow: Math.floor(SUB.maxW / (FACE.ch * FACE.min)), split: spec.subtitleSplit !== false } : null;
if (subRows) SUB.maxRows = subRows;
for (const clip of clips) {
  const env = fit ? envelope(fromInputs(clip)) : null;
  clip.cards = (clip.subtitles ?? []).flatMap((c) => characterBreak(c, env, fit));
}
const cards = clips.flatMap((clip) => clip.cards.map((c, i, all) => {
  const next = all[i + 1], start = Math.max(0.1, c.start - SUB_TIME.LEAD);
  const end = next ? (next.start - c.end < SUB_TIME.HOLD ? next.start - SUB_TIME.LEAD : c.end + SUB_TIME.TAIL) : Math.min(clip.dur - 0.2, c.end + 0.25);
  return { ...c, clip: clip.n, src: { start: c.start, end: c.end }, start: r3(clip.at + start), end: r3(clip.at + end) };
})).map((c, i) => ({ id: `s${i + 1}`, ...c }));
for (const c of cards) if (c.end <= c.start) { console.error(`${c.id}: ends before it starts`); process.exit(2); }
// Moments: timed like the subtitles, in seconds into their clip; `at` is when the composition starts.
const moments = (spec.moments ?? []).map((m, i) => {
  const clip = clips[(m.clip ?? 1) - 1];
  if (!clip) { console.error(`moments[${i}].clip: no clip ${m.clip}`); process.exit(2); }
  if (!(m.dur > 0) || m.at < 0 || m.at + m.dur > clip.dur + 1e-6) { console.error(`moments[${i}]: ${m.at}+${m.dur} s is outside clip ${clip.n} (${clip.dur} s)`); process.exit(2); }
  return { ...m, id: m.id ?? `${m.kind}-${i + 1}`, clip, reel: r3(footageAt + clip.at + m.at) };
});

fs.rmSync(path.join(OUT, "assets"), { recursive: true, force: true });
fs.rmSync(path.join(OUT, "compositions"), { recursive: true, force: true });
for (const d of ["assets/subs", "assets/sfx", "assets/fonts", "assets/moments", "compositions"]) fs.mkdirSync(path.join(OUT, d), { recursive: true });

// ── Studio letters: the opener MP4 (and, for subtitleFace "studio", the subtitle PNGs) ──
const { browser, page, png } = await openStudioPage();
await page.evaluate(async () => { window.O = await import("/x/opener.mjs"); window.S = await import("/x/subtitle.mjs"); });
const M = OPENER.margin;
if (opener) {
  await page.evaluate((p) => window.O.init(p), {
    width: W, height: H, fps: FPS, loop: opener.loop ?? 4, text: opener.text, fg: WHITE, bg: RED, settings: opener.settings ?? {},
    rect: { x: M, y: M, w: W - 2 * M, h: H - 2 * M - OPENER.bottomExtra }, ...OPENER,
  });
  await encode(path.join(OUT, "assets/opener.mp4"), Math.round(openerSec * FPS), (i) => page.evaluate((n) => window.O.frame(n), i).then(png));
}
const sizes = {};
let measure;
if (FACE.font && FACE.ch !== 0.6) {
  const b64 = fs.readFileSync(fromRepo(FACE.font)).toString("base64");
  const adv = await page.evaluate(async ({ b64, chars }) => {
    const f = new FontFace("SubFace", `url(data:font/ttf;base64,${b64})`);
    await f.load(); document.fonts.add(f);
    const ctx = document.createElement("canvas").getContext("2d");
    ctx.font = "1000px SubFace";
    return Object.fromEntries([...chars].map((ch) => [ch, ctx.measureText(ch).width / 1000]));
  }, { b64, chars: [...new Set(cards.map((c) => c.say).join(""))].join("") });
  measure = (s, h) => [...s].reduce((w, ch) => w + (adv[ch] ?? 0.6), 0) * h;
}
for (const c of cards) {
  let r;
  if (faceName === "studio") {
    r = await page.evaluate((a) => window.S.card(a), { text: c.say, ...SUB });
    fs.writeFileSync(path.join(OUT, `assets/subs/${c.id}.png`), png(r.png));
  } else {
    const { rows, h } = wrap(c.say, { maxW: SUB.maxW, maxH: FACE.max, maxRows: SUB.maxRows, ch: FACE.ch, measure });
    r = { rows, size: h };
  }
  sizes[c.id] = r;
  console.log(`${c.id} ${r.size}px  ${r.rows.join(" / ")}`);
}
await browser.close();

function encode(file, frames, frameAt) {
  const ff = spawn("ffmpeg", ["-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", String(FPS), "-i", "-", "-vf", "scale=out_color_matrix=bt709:out_range=tv", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "16", "-preset", "slow", "-movflags", "+faststart", file], { stdio: ["pipe", "inherit", "inherit"] });
  const done = new Promise((ok, fail) => ff.on("close", (code) => (code ? fail(new Error(`ffmpeg ${code}`)) : ok())));
  return (async () => {
    for (let i = 0; i < frames; i++) { const b = await frameAt(i); if (!ff.stdin.write(b)) await new Promise((ok) => ff.stdin.once("drain", ok)); }
    ff.stdin.end();
    await done;
  })();
}

// ── Media: footage, end card, SFX, label font ───────────────────────────────
// Footage that isn't already H.264 at the story's size and rate (a phone's 4K HEVC at 60 fps) is converted once, into
// the cache, to cover the 1080×1920 frame at 30 fps; framing (clips[].frame) is in frame px, so it is unchanged.
for (const c of clips) {
  const src = fromInputs(c), dst = path.join(OUT, `assets/footage-${c.n}.mp4`);
  const v = JSON.parse(execFileSync("ffprobe", ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=codec_name,width,height,r_frame_rate", "-of", "json", src], { encoding: "utf8" })).streams[0];
  if (v.codec_name === "h264" && Math.max(v.width, v.height) <= 1920 && v.r_frame_rate.split("/").reduce((a, b) => a / b) <= 30.5) {
    // A browser plays AAC, MP3 or Opus in an MP4 but not Apple Lossless (ALAC) or PCM, which previews silent: only its sound is re-encoded
    const codec = execFileSync("ffprobe", ["-v", "error", "-select_streams", "a:0", "-show_entries", "stream=codec_name", "-of", "csv=p=0", src], { encoding: "utf8" }).trim();
    if (!codec || ["aac", "mp3", "opus"].includes(codec)) fs.copyFileSync(src, dst);
    else { execFileSync("ffmpeg", ["-loglevel", "error", "-y", "-i", src, "-map", "0:v:0", "-map", "0:a:0", "-c:v", "copy", "-c:a", "aac", "-b:a", "256k", "-movflags", "+faststart", dst]); console.log(`footage ${c.n}: sound re-encoded ${codec} → aac for the browser`); }
    continue;
  }
  const st = fs.statSync(src), conv = path.join(CACHE, "footage", `${path.basename(src, path.extname(src))}-${st.size}-${Math.round(st.mtimeMs)}.mp4`);
  if (!fs.existsSync(conv)) {
    fs.mkdirSync(path.dirname(conv), { recursive: true });
    console.log(`footage ${c.n}: ${v.codec_name} ${v.width}×${v.height} ${v.r_frame_rate} → H.264 ${W}×${H} ${FPS} fps (cached)`);
    execFileSync("ffmpeg", ["-loglevel", "error", "-y", "-i", src, "-vf", `scale=${W}:${H}:force_original_aspect_ratio=increase:force_divisible_by=2:flags=lanczos,fps=${FPS}`, "-c:v", "libx264", "-crf", "16", "-preset", "medium", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", conv + ".part.mp4"]);
    fs.renameSync(conv + ".part.mp4", conv);
  }
  fs.copyFileSync(conv, dst);
}
const qrs = [];
if (endSpec.kind === "poster") {
  const endSrc = endFile;
  execFileSync("ffmpeg", ["-loglevel", "error", "-y", "-ss", String(probe(endSrc) - END), "-i", endSrc, "-an", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "14", "-r", String(FPS), path.join(OUT, "assets/end.mp4")]);
} else if (endSpec.kind === "video") {
  // A finished card, played whole: picture in the end composition, its own sound as a track in the main timeline.
  execFileSync("ffmpeg", ["-loglevel", "error", "-y", "-i", endFile, "-an", "-vf", `scale=${W}:${H}:force_original_aspect_ratio=increase,crop=${W}:${H},fps=${FPS}`, "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "14", path.join(OUT, "assets/end.mp4")]);
  const hasAudio = execFileSync("ffprobe", ["-v", "error", "-select_streams", "a", "-show_entries", "stream=index", "-of", "csv=p=0", endFile], { encoding: "utf8" }).trim();
  if (hasAudio) execFileSync("ffmpeg", ["-loglevel", "error", "-y", "-i", endFile, "-vn", "-c:a", "aac", "-b:a", "192k", path.join(OUT, "assets/end-audio.m4a")]);
  endSpec.audio = !!hasAudio;
} else if (hasEnd) {
  const r = await renderEndCard({ ground: endSpec.ground ?? "blue", seconds: END_SEC, label: endSpec.label, out: path.join(OUT, "assets/end.mp4") });
  endSpec.fg = r.ground.fg; endSpec.accent = r.ground.accent; endSpec.light = ["paper", "yellow", "cyan"].includes(endSpec.ground ?? "blue");
  for (const [i, q] of endSpec.qr.entries()) {
    const file = `assets/qr-${i + 1}.svg`;
    fs.writeFileSync(path.join(OUT, file), await QRCode.toString(q.url, { type: "svg", errorCorrectionLevel: "Q", margin: 4, color: { dark: "#222222", light: "#ffffff" } }));
    qrs.push({ ...q, file, short: q.url.replace(/^https?:\/\//, "") });
  }
}
fs.copyFileSync(LABEL_FONT, path.join(OUT, "assets/fonts/IBMPlexMono-Medium.ttf"));
if (FACE.font) fs.copyFileSync(fromRepo(FACE.font), path.join(OUT, "assets/fonts", path.basename(FACE.font)));

// ── Moments ──────────────────────────────────────────────────────────────────
const write = (rel, text) => fs.writeFileSync(path.join(OUT, rel), text);
const sfx = [];   // { id, at, s, vol }
const sound = (id, at, s, vol, landAt) => sfx.push({ id, at: r3(landAt != null ? landAt + 1 / FPS - s.peak : at), s, vol });
const credits = [];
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
for (const m of moments) {
  const { id, dur, reel } = m, out = (d) => r3(dur - d);
  const said = m.says ? `${esc(m.says)} → ` : "";
  if (m.kind === "cutouts") {
    // Photo stickers arrive together from their own sides and leave back the way they came (clear of the face).
    const items = [];
    for (const [i, it] of m.items.entries()) {
      const src = await stickerFor(it.photo, PHOTOS[it.photo], CACHE), file = `assets/moments/${id}-${it.photo}.png`;
      fs.copyFileSync(src, path.join(OUT, file));
      const p = PHOTOS[it.photo]; credits.push({ file, ...p });
      items.push({ ...it, n: i + 1, file, alt: p.alt ?? it.photo, dx: (it.from === "left" ? -1 : 1) * (it.width + 160) });
    }
    write(`compositions/${id}.html`, composition(id,
      `    .cut { position: absolute; }\n    .cut img { display: block; width: 100%; height: auto; }\n${items.map((it) => `    #${id}-${it.n} { left: ${it.x}px; top: ${it.y}px; width: ${it.width}px; }`).join("\n")}`,
      `    <!-- ${said}photo cutouts (content/photos.json), white sticker edge + ink hairline -->\n${items.map((it) => `    <div id="${id}-${it.n}" class="clip cut" data-start="0" data-duration="${dur}" data-track-index="${it.n - 1}">
      <div id="${id}-${it.n}-in"><img src="${it.file}" alt="${esc(it.alt)}" /></div>
    </div>`).join("\n")}`,
      items.map((it) => `    tl.fromTo("#${id}-${it.n}-in", { x: ${it.dx}, rotation: ${(it.tilt ?? 0) * 2.5} }, { x: 0, rotation: ${it.tilt ?? 0}, duration: 0.6, ease: "expo.out" }, 0.15);
    tl.to("#${id}-${it.n}-in", { x: ${it.dx}, rotation: ${(it.tilt ?? 0) * 3}, duration: 0.3, ease: "power3.in" }, ${out(0.32)});`).join("\n")));
    sound(`sfx-${id}-in`, reel + 0.06, SFX.short, 0.42);
    sound(`sfx-${id}-out`, reel + out(0.42), SFX.short, 0.3);
  } else if (m.kind === "objects") {
    // design-system 3D on a transparent ground; they swing in on arcs from the lower corners and back out.
    const items = [];
    for (const [i, it] of m.items.entries()) {
      const file = `assets/moments/${id}-${it.model}.webm`;
      await render3d({ scene: { kind: "object", id: it.model }, out: path.join(OUT, file), width: 720, height: 720, dur });
      items.push({ ...it, n: i + 1, file, side: it.from === "left" ? -1 : 1 });
    }
    write(`compositions/${id}.html`, composition(id,
      `    .obj { position: absolute; }\n    .obj video { display: block; width: 100%; height: 100%; }\n${items.map((it) => `    #${id}-${it.n} { left: ${it.x}px; top: ${it.y}px; width: ${it.size}px; height: ${it.size}px; }`).join("\n")}`,
      `    <!-- ${said}design-system/3d: ${items.map((it) => it.model).join(", ")} (illustrations, not exhibits) -->\n${items.map((it) => `    <div id="${id}-${it.n}" class="obj"><div id="${id}-${it.n}-in">
      <video id="${id}-${it.n}-video" class="clip" data-start="0" data-duration="${dur}" data-track-index="${it.n - 1}" src="${it.file}" muted playsinline></video>
    </div></div>`).join("\n")}`,
      items.map((it, i) => { const t = r3(0.2 + i * 0.18); return `    tl.fromTo("#${id}-${it.n}-in", { x: ${it.side * (it.size + 120)} }, { x: 0, duration: 0.6, ease: "power3.out" }, ${t});
    tl.fromTo("#${id}-${it.n}-in", { y: 420, rotation: ${it.side * 20} }, { y: 0, rotation: 0, duration: 0.6, ease: "back.out(1.4)" }, ${t});
    tl.to("#${id}-${it.n}-in", { x: ${it.side * (it.size + 140)}, y: 300, duration: 0.3, ease: "power3.in" }, ${out(0.35)});`; }).join("\n")));
    sound(`sfx-${id}-in`, reel + 0.05, SFX.short, 0.36);
    sound(`sfx-${id}-out`, reel + out(0.5), SFX.short, 0.26);
  } else if (m.kind === "year") {
    const file = `assets/moments/${id}.webm`, w = m.width ?? 1200, h = Math.round(w * 0.42);
    await render3d({ scene: { kind: "year", text: m.text, color: m.color ?? "red" }, out: path.join(OUT, file), width: 1000, height: 420, dur });
    write(`compositions/${id}.html`, composition(id,
      `    #${id}-box { position: absolute; left: ${m.x ?? -60}px; top: ${m.y ?? 0}px; width: ${w}px; height: ${h}px; }\n    #${id}-box video { display: block; width: 100%; height: 100%; }`,
      `    <!-- ${said}${esc(m.text)} in 3D: CC0 digits in ${m.color ?? "red"}${m.text.includes("7") ? ", a 7 built from beams (its blue diagonal swings closed on its pin)" : ""}. The subtitle carries the sentence. -->
    <div id="${id}-box"><div id="${id}-in">
      <video id="${id}-video" class="clip" data-start="0" data-duration="${dur}" data-track-index="0" src="${file}" muted playsinline></video>
    </div></div>`,
      `    tl.to("#${id}-in", { y: -520, scale: 0.85, duration: 0.3, ease: "power3.in" }, ${out(0.35)});`));
    sound(`sfx-${id}-in`, reel + 0.15, SFX.pop, 0.32);
    if (m.text.includes("7")) sound(`sfx-${id}-pin`, 0, SFX.click, 0.5, reel + 1.1);
    sound(`sfx-${id}-out`, reel + out(0.45), SFX.short, 0.26);
  } else if (m.kind === "logo") {
    // The official lockup, intact (never recoloured, cropped or covered): border on footage.
    const lockup = m.lockup ?? "border", file = `assets/moments/logo-${lockup}.png`;
    fs.copyFileSync(path.join(REPO, `brand/logo/official/MF_Kochi_Logo_${lockup}.png`), path.join(OUT, file));
    const grow = r3(Math.min(0.75, dur - 0.3 - 0.44 - 0.05));
    write(`compositions/${id}.html`, composition(id,
      `    #${id}-box { position: absolute; left: ${m.x ?? 140}px; top: ${m.y ?? 220}px; width: ${m.width ?? 800}px; }\n    #${id}-box img { display: block; width: 100%; height: auto; }\n    #${id}-in { transform-origin: 50% 50%; }`,
      `    <!-- ${said}the official ${lockup} lockup (brand/logo/official), pops in small and grows -->
    <div id="${id}-box"><div id="${id}-in"><img src="${file}" alt="Maker Faire Kochi" /></div></div>`,
      `    tl.fromTo("#${id}-in", { scale: 0 }, { scale: 0.45, duration: 0.24, ease: "back.out(1.8)" }, 0.2);
    tl.to("#${id}-in", { scale: 1, duration: ${grow}, ease: "power2.out" }, 0.44);
    tl.to("#${id}-in", { scale: 0, duration: 0.24, ease: "power3.in" }, ${out(0.3)});`));
    // No sound: the user removed the bass swell (2026-11-05); the pop + sparkle before it was rejected (2026-11-04).
  } else if (m.kind === "poster") {
    // One of our finished posters (a session cover), intact: white edge + ink hairline, pops up tilted, drops away.
    const src = resolveInput(m.image, `moments[${id}].image`), file = `assets/moments/${id}${path.extname(src)}`;
    fs.copyFileSync(src, path.join(OUT, file));
    credits.push({ poster: true, file, src: m.image });
    const tilt = m.tilt ?? 0, w = m.width ?? 640;
    write(`compositions/${id}.html`, composition(id,
      `    #${id}-box { position: absolute; left: ${m.x ?? (W - w) / 2}px; top: ${m.y ?? 200}px; width: ${w}px; }
    #${id}-in { transform-origin: 50% 100%; border-radius: 28px; overflow: hidden; line-height: 0;
      box-shadow: 0 0 0 12px ${WHITE}, 0 0 0 15px ${INK}, 0 24px 48px rgba(0, 0, 0, 0.35); }
    #${id}-in img { display: block; width: 100%; height: auto; }`,
      `    <!-- ${said}the poster ${esc(m.image)}, intact -->
    <div id="${id}-box"><div id="${id}-in"><img src="${file}" alt="${esc(m.alt ?? m.says ?? "poster")}" /></div></div>`,
      `    tl.fromTo("#${id}-in", { y: 260, scale: 0.4, rotation: ${tilt * 4}, opacity: 0 }, { y: 0, scale: 1, rotation: ${tilt}, opacity: 1, duration: 0.5, ease: "back.out(1.6)" }, 0.15);
    tl.to("#${id}-in", { y: 1400, rotation: ${tilt * 3 || -8}, duration: 0.35, ease: "power3.in" }, ${out(0.38)});`));
    sound(`sfx-${id}-in`, 0, SFX.pop, 0.45, reel + 0.3);
    sound(`sfx-${id}-out`, reel + out(0.45), SFX.short, 0.28);
  } else { console.error(`moments: unknown kind "${m.kind}" (cutouts, objects, year, logo, poster)`); process.exit(2); }
  console.log(`moment ${id}: ${m.kind} ${reel}–${r3(reel + dur)} s`);
}

// ── HyperFrames project ──────────────────────────────────────────────────────
const cuts = clips.slice(1).map((c) => r3(footageAt + c.at));
const sweeps = [...(TR.between === "sweep" ? cuts : []), ...(TR.end === "sweep" ? [endAt] : [])];
const flashes = TR.between === "flash" ? cuts : [];
for (const [r, i] of Array.from({ length: rows }, (_, i) => [i, i])) sound(`sfx-pop-${r + 1}`, 0.24 + i * OPENER.rowGap, SFX.pop, POP_VOLUMES[r % 4]);
if (opener) sound("sfx-whoosh", footageAt + 0.06, SFX.whoosh, 0.45);
sweeps.forEach((c, i) => sound(`sfx-sweep-${i + 1}`, c - 0.13, SFX.whoosh, 0.36));
flashes.forEach((c, i) => sound(`sfx-flash-${i + 1}`, 0, SFX.cinematic, 0.26, c - 1 / FPS));
if (TR.end === "plate") sound("sfx-plate", endStart + 0.1, SFX.whoosh, 0.4);
if (endSpec.kind === "poster") sound("sfx-pop-end", endStart + 0.833, SFX.pop, 0.5);
else if (!hasEnd || endSpec.kind === "video") { /* no card, or a card with its own sound */ }
else { sound("sfx-pop-end", endStart + 0.24, SFX.pop, 0.5); sound("sfx-pop-qr", endStart + QR_IN + 0.24, SFX.pop, 0.42); }
// Lanes: the sound effects share a few Studio rows, none overlapping in a row.
const lanes = [];
for (const x of sfx.sort((a, b) => a.at - b.at)) {
  let l = lanes.findIndex((end) => end <= x.at);
  if (l < 0) { l = lanes.length; lanes.push(0); }
  lanes[l] = x.at + x.s.dur; x.lane = 6 + l;
}
for (const f of new Set(sfx.map((x) => x.s.file))) fs.copyFileSync(path.join(SFX_DIR, f), path.join(OUT, "assets/sfx", f));

const hosts = moments.map((m) => `        <div id="${m.id}" class="moment" data-composition-id="${m.id}" data-composition-src="compositions/${m.id}.html"
          data-start="${m.reel}" data-duration="${m.dur}" data-track-index="2" data-track-kind="graphics" data-width="${W}" data-height="${H}"></div>`);
write("index.html", `<!doctype html>
<html lang="en" data-resolution="portrait">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=${W}, height=${H}" />
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
    <style>
      * { margin: 0; padding: 0; box-sizing: border-box; }
      html, body { margin: 0; width: ${W}px; height: ${H}px; overflow: hidden; background: ${RED}; }
      #root { width: 100%; height: 100%; }
      /* The screen: footage, moments and subtitles move together (the plate exit shrinks it). Hosts are positioned
         so their z-index orders them above the footage. */
      #screen { position: absolute; inset: 0; z-index: 1; overflow: hidden; transform-origin: 50% 50%; background: #111111; }
      .footage { position: absolute; left: 0; top: 0; width: ${W}px; height: ${H}px; object-fit: cover; }
      .moment, #subs { position: absolute; inset: 0; }
      .moment { z-index: 2; }
      #subs { z-index: 4; }
      .tx { z-index: 5; overflow: hidden; }
      .tx-panel { position: absolute; inset: 0; background: ${RED}; }
      .flash { z-index: 7; }
      .flash-red, .flash-white { position: absolute; inset: 0; opacity: 0; }
      .flash-red { background: ${RED}; mix-blend-mode: screen; }
      .flash-white { background: ${WHITE}; }
      #opener { z-index: 3; }
      #end { z-index: 4; }
    </style>
  </head>
  <body>
    <!-- ${esc(spec.title)}: generated by workflows/live-action/src/build.mjs from content/${slug}.json. Edit the spec
         and rebuild; hand edits here are lost on the next build.
         0–${openerSec} s opener (wipes up at ${footageAt} s) · ${footageAt}–${endAt} s footage + subtitles · ${endStart}–${total} s end card
${moments.map((m) => `         ${m.reel} s  ${m.kind}${m.says ? `: ${esc(m.says)}` : ""}`).join("\n")} -->
    <div id="root" data-composition-id="main" data-start="0" data-duration="${total}" data-width="${W}" data-height="${H}" data-motion-blur="on">
${opener ? `      <div id="opener" data-composition-id="opener" data-composition-src="compositions/opener.html"
        data-start="0" data-duration="${openerSec}" data-track-index="0" data-track-kind="graphics" data-width="${W}" data-height="${H}"></div>
` : ""}      <div id="screen">
${clips.map((c, i) => {
  const last = i === clips.length - 1;
  const fades = `data-fade-in="${i === 0 ? 0.25 : 0.06}"${!last ? ` data-fade-out="0.06"` : TR.end === "sweep" ? ` data-fade-out="0.06"` : TR.end === "plate" ? ` data-fade-out="0.12"` : ""}`;
  const framed = c.frame ? ` style="width: ${c.frame.width}px; height: ${c.frame.height}px; translate: ${c.frame.x}px ${c.frame.y}px"` : "";
  return `        <video id="footage-${c.n}" class="clip footage"${framed} data-start="${r3(footageAt + c.at)}" data-duration="${c.dur}" data-track-index="1"
          src="assets/footage-${c.n}.mp4" playsinline data-has-audio="true" data-volume="1" ${fades}></video>`;
}).join("\n")}
${hosts.join("\n")}
        <div id="subs" data-composition-id="subs" data-composition-src="compositions/subs.html"
          data-start="${footageAt}" data-duration="${footageDur}" data-track-index="3" data-track-kind="captions" data-width="${W}" data-height="${H}"></div>
      </div>
${sweeps.map((c, i) => `      <div id="tx-${i + 1}" class="clip tx" data-start="${r3(c - TX / 2)}" data-duration="${TX}" data-track-index="0" data-layout-allow-overflow><div class="tx-panel"></div></div>`).join("\n")}
${flashes.map((c, i) => `      <div id="flash-${i + 1}" class="clip flash" data-start="${r3(c - 0.3)}" data-duration="0.75" data-track-index="0" data-layout-allow-overflow><div class="flash-red"></div><div class="flash-white"></div></div>`).join("\n")}
${hasEnd ? `      <div id="end" data-composition-id="end" data-composition-src="compositions/end.html"
        data-start="${endStart}" data-duration="${END_SEC}" data-track-index="4" data-track-kind="graphics" data-width="${W}" data-height="${H}"></div>
` : ""}${endSpec.audio ? `      <audio id="end-audio" class="clip" data-start="${endStart}" data-duration="${END_SEC}" data-track-index="5" src="assets/end-audio.m4a" data-volume="1"></audio>\n` : ""}${sfx.map((x) => `      <audio id="${x.id}" class="clip" data-start="${x.at}" data-duration="${x.s.dur}" data-track-index="${x.lane}" src="assets/sfx/${x.s.file}" data-volume="${x.vol}"></audio>`).join("\n")}
    </div>
    <script>
      const tl = gsap.timeline({ paused: true });
${sweeps.map((c, i) => `      tl.fromTo("#tx-${i + 1} .tx-panel", { yPercent: 100 }, { yPercent: 0, duration: ${TX / 2}, ease: "power3.in" }, ${r3(c - TX / 2)});
      tl.to("#tx-${i + 1} .tx-panel", { yPercent: -100, duration: ${TX / 2}, ease: "power3.out" }, ${c});`).join("\n")}
${flashes.map((c, i) => `      // flash: brand red builds over the end of the clip, white peaks on the cut, then both clear
      tl.fromTo("#flash-${i + 1} .flash-red", { opacity: 0 }, { opacity: 0.85, duration: 0.28, ease: "power2.in" }, ${r3(c - 0.3)});
      tl.fromTo("#flash-${i + 1} .flash-white", { opacity: 0 }, { opacity: 1, duration: 0.1, ease: "power2.in" }, ${r3(c - 0.1)});
      tl.to("#flash-${i + 1} .flash-white", { opacity: 0, duration: 0.32, ease: "power2.out" }, ${r3(c + 0.03)});
      tl.to("#flash-${i + 1} .flash-red", { opacity: 0, duration: 0.42, ease: "power2.out" }, ${c});`).join("\n")}
${TR.end === "plate" ? `      // plate: the screen shrinks into a tilted white-edged plate and flies out left (clear of the footer lockup)
      tl.set("#screen", { zIndex: 6 }, ${endStart});
      tl.fromTo("#screen", { scale: 1, borderRadius: 0, boxShadow: "0 0 0 0px ${WHITE}, 0 0 0 0px ${INK}" },
        { scale: 0.5, borderRadius: 72, boxShadow: "0 0 0 16px ${WHITE}, 0 0 0 20px ${INK}", duration: 0.24, ease: "power2.out" }, ${endStart});
      tl.fromTo("#screen", { rotation: 0 }, { rotation: -11, duration: 0.42, ease: "power2.in" }, ${endStart});
      tl.fromTo("#screen", { x: 0, y: 0 }, { x: -1250, y: 120, duration: 0.3, ease: "power3.in" }, ${r3(endStart + 0.12)});` : ""}
      window.__timelines["main"] = tl;
    </script>
  </body>
</html>
`);

if (opener) write("compositions/opener.html", `<template>
  <style>
    #root { position: absolute; inset: 0; overflow: hidden; }
    #opener-slide { position: absolute; inset: 0; background: ${RED}; }
    #opener-video { position: absolute; left: 0; top: 0; width: ${W}px; height: ${H}px; object-fit: cover; }
  </style>
  <div id="root" data-composition-id="opener" data-width="${W}" data-height="${H}">
    <!-- ${esc(opener?.text.replace(/\n/g, " "))}: the Poster Studio letters (assets/opener.mp4); wipes up at ${footageAt} s. -->
    <div id="opener-slide" data-layout-allow-overflow>
      <video id="opener-video" class="clip" data-start="0" data-duration="${openerSec}" data-track-index="0" src="assets/opener.mp4" muted playsinline></video>
    </div>
  </div>
  <script>
    const tl = gsap.timeline({ paused: true });
    tl.fromTo("#opener-slide", { yPercent: 0 }, { yPercent: -100, duration: ${WIPE}, ease: "power3.in" }, ${footageAt});
    window.__timelines["opener"] = tl;
  </script>
</template>
`);

write("compositions/subs.html", `<template>
  <style>
    #root { position: absolute; inset: 0; }
    /* The plate's bottom edge sits on the bottom line of the 80% title-safe box. */
    .sub { position: absolute; left: 0; right: 0; bottom: ${SAFE_BOTTOM}px; display: flex; justify-content: center; }
    .plate { background: #ffffff; border-radius: 36px; padding: 20px 32px; box-shadow: 0 10px 28px rgba(0, 0, 0, 0.18); }
    .plate img { display: block; }
${FACE.font ? `    @font-face { font-family: "${FACE.family}"; src: url("assets/fonts/${path.basename(FACE.font)}"); font-weight: ${FACE.weight}; }
` : ""}    .plate.text { padding: 22px 36px; }
    .sub-text { font-family: "${FACE.family}"; font-weight: ${FACE.weight}; color: ${SUB.color}; text-align: center; white-space: pre;
      line-height: ${FACE.lineHeight ?? 1}; letter-spacing: 0; }
  </style>
  <div id="root" data-composition-id="subs" data-width="${W}" data-height="${H}">
${cards.map((c, i) => `    <!-- ${esc(subLang === "en" ? `said: ${c.spoken}` : c.means ?? "")} -->
    <div id="sub-${c.id}" class="clip sub" data-start="${c.start}" data-duration="${r3(c.end - c.start)}" data-track-index="${i % 2}">
      ${faceName === "studio"
    ? `<div class="plate" id="plate-${c.id}"><img src="assets/subs/${c.id}.png" width="${sizes[c.id].w}" height="${sizes[c.id].h}" alt="${esc(flat(c.say))}" /></div>`
    : `<div class="plate text" id="plate-${c.id}"><div class="sub-text" style="font-size: ${sizes[c.id].size}px">${sizes[c.id].rows.map(esc).join("<br>")}</div></div>`}
    </div>`).join("\n")}
  </div>
  <script>
    const tl = gsap.timeline({ paused: true });
    const cards = ${JSON.stringify(cards.map((c) => ({ id: c.id, start: c.start, end: c.end })))};
    cards.forEach((c, i) => {
      const p = "#plate-" + c.id, side = i % 2 ? -1 : 1;
      tl.fromTo(p,
        { opacity: 0, y: 40, rotationX: 78, rotationY: 0, rotation: 0, transformPerspective: 1100, transformOrigin: "50% 100%" },
        { opacity: 1, y: 0, rotationX: 16, rotationY: 9 * side, rotation: -2.5 * side, duration: 0.42, ease: "back.out(1.5)" }, c.start);
      tl.to(p, { opacity: 0, rotationX: 40, duration: 0.13, ease: "power2.in" }, c.end - 0.14);
      tl.set(p, { opacity: 0, visibility: "hidden" }, c.end - 0.01);
    });
    window.__timelines["subs"] = tl;
  </script>
</template>
`);

const QR_PLATE = 420, QR_PAD = 18, QR_TOP = 960;
const qrCols = qrs.length === 2 ? [70, 590] : [(W - QR_PLATE) / 2];
if (endSpec.kind === "video") write("compositions/end.html", `<template>
  <style>
    #root { position: absolute; inset: 0; }
    #end-video { position: absolute; left: 0; top: 0; width: ${W}px; height: ${H}px; object-fit: cover; }
  </style>
  <div id="root" data-composition-id="end" data-width="${W}" data-height="${H}">
    <!-- The finished end card ${esc(endSpec.from)}, played whole (its sound is the main timeline's end-audio track) -->
    <video id="end-video" class="clip" data-start="0" data-duration="${END_SEC}" data-track-index="0" src="assets/end.mp4" muted playsinline></video>
  </div>
  <script>
    window.__timelines["end"] = gsap.timeline({ paused: true });
  </script>
</template>
`);
else if (endSpec.kind === "cta") write("compositions/end.html", `<template>
  <style>
    @font-face { font-family: "IBM Plex Mono MF"; src: url("assets/fonts/IBMPlexMono-Medium.ttf"); font-weight: 500; }
    #root { position: absolute; inset: 0; }
    #end-video { position: absolute; left: 0; top: 0; width: ${W}px; height: ${H}px; object-fit: cover; }
    .qr-col { position: absolute; top: ${QR_TOP}px; width: ${QR_PLATE + 50}px; }
    .qr-in { display: flex; flex-direction: column; align-items: center; }
    .qr-plate { background: #ffffff; border-radius: 36px; padding: ${QR_PAD}px; line-height: 0;${endSpec.light ? ` box-shadow: inset 0 0 0 2px ${endSpec.fg};` : ""} }
    .qr-plate img { display: block; width: ${QR_PLATE - 2 * QR_PAD}px; height: ${QR_PLATE - 2 * QR_PAD}px; image-rendering: pixelated; }
    .qr-cap { margin-top: 26px; text-align: center; font-family: "IBM Plex Mono MF"; font-weight: 500; color: ${endSpec.fg}; }
    .qr-cap b { display: block; font-weight: 500; font-size: 32px; line-height: 40px; letter-spacing: 0.04em; color: ${endSpec.accent}; }
    .qr-cap span { display: block; font-size: 28px; line-height: 36px; }
  </style>
  <div id="root" data-composition-id="end" data-width="${W}" data-height="${H}">
    <!-- The end beat (Makey, ${endSpec.ground ?? "blue"} ground, lockup + labels "${esc(endSpec.label)}") from workflows/live-action/src/end-card.mjs -->
    <video id="end-video" class="clip" data-start="0" data-duration="${END_SEC}" data-track-index="0" src="assets/end.mp4" muted playsinline></video>
${qrs.map((q, i) => `    <div id="qr-col-${i + 1}" class="clip qr-col" style="left: ${qrCols[i] - 25}px" data-start="0" data-duration="${END_SEC}" data-track-index="${i + 1}">
      <div class="qr-in" id="qr-in-${i + 1}">
        <div class="qr-plate"><img src="${q.file}" alt="QR code: ${esc(q.short)}" /></div>
        <div class="qr-cap"><b>${esc(q.caption)}</b><span>${esc(q.short)}</span></div>
      </div>
    </div>`).join("\n")}
  </div>
  <script>
    const tl = gsap.timeline({ paused: true });
    tl.fromTo(".qr-in", { opacity: 0, scale: 0.9, y: 30 }, { opacity: 1, scale: 1, y: 0, duration: 0.35, ease: "back.out(1.6)", stagger: 0.12, transformOrigin: "50% 50%" }, ${QR_IN});
    window.__timelines["end"] = tl;
  </script>
</template>
`);
else if (hasEnd) write("compositions/end.html", `<template>
  <style>
    @font-face { font-family: "IBM Plex Mono MF"; src: url("assets/fonts/IBMPlexMono-Medium.ttf"); font-weight: 500; }
    #root { position: absolute; inset: 0; }
    #end-video { position: absolute; left: 0; top: 0; width: ${W}px; height: ${H}px; object-fit: cover; }
    #end-patch { position: absolute; left: 690px; top: 1608px; width: 330px; height: 36px; background: #f4f5f3; }
    #end-label { position: absolute; right: 70px; top: 1614px; width: 700px; text-align: right;
      font-family: "IBM Plex Mono MF"; font-weight: 500; font-size: 24px; line-height: 24px; color: #222222; }
  </style>
  <div id="root" data-composition-id="end" data-width="${W}" data-height="${H}"
    data-composition-variables='[{"id":"endLabel","type":"string","label":"End card topic label","default":"${esc(endSpec.label)}"}]'>
    <video id="end-video" class="clip" data-start="0" data-duration="${END_SEC}" data-track-index="0" src="assets/end.mp4" muted playsinline></video>
    <div id="end-patch" class="clip" data-start="0" data-duration="${END_SEC}" data-track-index="1" data-layout-ignore></div>
    <div id="end-label" class="clip" data-start="0" data-duration="${END_SEC}" data-track-index="2" data-var-text="endLabel">${esc(endSpec.label)}</div>
  </div>
  <script>
    window.__timelines["end"] = gsap.timeline({ paused: true });
  </script>
</template>
`);

write("package.json", JSON.stringify({ name: slug, private: true, type: "module", scripts: { dev: `npx --yes ${HF} preview`, check: `npx --yes ${HF} check`, render: `npx --yes ${HF} render --quality delivery --output ${slug}.mp4` } }, null, 2) + "\n");
write("hyperframes.json", JSON.stringify({ $schema: "https://hyperframes.heygen.com/schema/hyperframes.json", paths: { blocks: "compositions", components: "compositions/components", assets: "assets" }, media: { autoProxy: true }, authoringSkill: "hyperframes" }, null, 2) + "\n");
write("meta.json", JSON.stringify({ id: slug, name: spec.title }, null, 2) + "\n");
const ss = (t) => t.toFixed(2);
write("SUBTITLES.md", `# ${spec.title}: subtitles\n\n${spec.status ?? ""}\n\n${clips.map((c) => `- Clip ${c.n}: \`${c.src}\`, reel ${ss(footageAt + c.at)}–${ss(footageAt + c.at + c.dur)} s`).join("\n")}\n\nClip time is seconds into that clip.\n\n| # | Clip | Reel time | Clip time | On screen${subLang === "en" ? " (English)" : ""} | ${subLang === "en" ? "Spoken" : "Means"} |\n|---|---|---|---|---|---|\n${cards.map((c, i) => `| ${i + 1} | ${c.clip} | ${ss(c.start + footageAt)}–${ss(c.end + footageAt)} | ${ss(c.src.start)}–${ss(c.src.end)} | ${c.say} | ${subLang === "en" ? c.spoken : c.means ?? ""}${c.split ? ` (part ${c.split})` : ""} |`).join("\n")}\n\n## Moments\n\n| Reel | Kind | On | Clip time |\n|---|---|---|---|\n${moments.map((m) => `| ${ss(m.reel)}–${ss(m.reel + m.dur)} | ${m.kind} | ${m.says ?? ""} | ${m.clip.n}: ${ss(m.at)}–${ss(m.at + m.dur)} |`).join("\n")}\n`);
// Credits for what this story shows (photos with their licences; 3D and SFX are credited in the README).
const seen = new Set();
write("CREDITS.md", `# ${spec.title}: credits\n\nPhotos (cut out with macOS Vision, white sticker edge + ink hairline added):\n\n${credits.filter((c) => !c.poster && !seen.has(c.url) && seen.add(c.url)).map((c) => `- \`${c.file}\`: ${c.title ?? ""}, ${c.page}, ${c.author}, ${c.licence}, sha256 ${c.sha256}${c.note ? `. ${c.note}` : ""}`).join("\n") || "- none"}${credits.some((c) => c.poster) ? `\n\nPosters (ours, shown intact):\n\n${credits.filter((c) => c.poster).map((c) => `- \`${c.file}\`: ${c.src}`).join("\n")}` : ""}\n\n3D: design-system/3d (Kenney CC0 models, the beam kit). Logo: brand/logo/official, intact. SFX: media-use library, Pixabay licence.\n`);
console.log(`project: ${path.relative(REPO, OUT)}  (${total} s: opener 0–${openerSec}, footage ${footageAt}–${endAt}, ${hasEnd ? `end ${endStart}–${total}` : "no end card"})`);

// ── Check and render ─────────────────────────────────────────────────────────
const hf = (a, opts = {}) => execFileSync("npx", ["--yes", HF, ...a], { cwd: OUT, encoding: "utf8", maxBuffer: 1 << 28, ...opts });
if (!args.includes("--no-check")) {
  const j = JSON.parse(hf(["check", "--json"], { stdio: ["ignore", "pipe", "ignore"] }));
  const errs = Object.entries(j).filter(([, v]) => v && typeof v === "object" && v.errorCount).map(([k, v]) => `${k}: ${v.errorCount}`);
  console.log(`check: ${j.ok ? "ok" : "FAILED"}${errs.length ? ` (${errs.join(", ")})` : ""}`);
  if (!j.ok) process.exit(1);
}
if (args.includes("--render")) {
  hf(["render", "--quality", "delivery", "--output", `${slug}.mp4`], { stdio: "inherit" });
  const out = path.join(OUT, `${slug}.mp4`);
  console.log(execFileSync("ffprobe", ["-v", "error", "-count_frames", "-select_streams", "v:0", "-show_entries", "stream=width,height,nb_read_frames:format=duration", "-of", "compact", out], { encoding: "utf8" }).trim());
}
