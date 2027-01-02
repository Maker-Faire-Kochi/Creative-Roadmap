// node workflows/builder-inside/src/build.mjs <slug> [--render] [--check]
// A BuilderInside reel (1080×1920, 30 fps) from one spec: the pieces of the clips stitched in order, cutaways over them, the
// viewfinder frame and logo, the name and socials card, live captions, fact cards, the voice cleaned and levelled, and the
// ending with the call to action. By default a DRAFT at half size, to review; --render makes the full-size file, only when the
// user asks for it; --check reads the spec and prints the plan, no pictures. Both check every join against the sound
// (joins.mjs: no piece ends while someone speaks or starts on dead air) and that each card shows its maker's profile picture.
// Writes, under MFK_OUT (else <outputRoot>/builder-inside/<slug>): <slug>-draft.mp4 or <slug>.mp4, <slug>-sheet.jpg (a frame per
// caption), captions.srt, caption.md and qa.json. Exit 0 all well; 1 (after writing everything) a check failed; 2 a bad spec.
import fs from "node:fs"; import path from "node:path"; import { spawn, execFileSync } from "node:child_process";
import { SRC, KIT, CONTENT, FPS, W, H, REPO, rel, out, ff, probe, input, readSpec } from "./paths.mjs";
import { RATE, WET, read, master } from "./audio.mjs"; import { endCard, ENC, SWEEP, length } from "./endcard.mjs"; import { sampleClips } from "./sample.mjs";
import { launch, route, png as shoot } from "./browser.mjs"; import { need } from "../../../config/mfk.mjs"; import { joinProblems } from "./joins.mjs";
const args = process.argv.slice(2), RENDER = args.includes("--render"), CHECK = args.includes("--check"), pos = args.filter((a) => !["--render", "--check"].includes(a));
if (pos.length !== 1 || pos[0].startsWith("--")) { console.error("usage: node workflows/builder-inside/src/build.mjs <slug> [--render] [--check]"); process.exit(2); }
const { file: specFile, spec, bad } = readSpec(pos[0]), slug = pos[0], CTAS = JSON.parse(fs.readFileSync(path.join(CONTENT, "cta.json"), "utf8")), problems = [], notes = [];

// ---- the spec, checked before anything is made ----
if (spec.slug !== slug) bad(`slug is "${spec.slug}", expected "${slug}"`);
if (!spec.cut?.length) bad("`cut` is empty: list the pieces to keep, in order");
const ctaName = spec.cta ?? "register"; if (!Object.hasOwn(CTAS, ctaName) || ctaName.startsWith("$")) bad(`cta "${ctaName}" is not one of ${Object.keys(CTAS).filter((k) => k[0] !== "$").join(", ")}`); const cta = CTAS[ctaName];
if (spec.clean && !["mossformer2", "afftdn", "none"].includes(spec.clean)) bad(`clean "${spec.clean}" is not mossformer2, afftdn or none`);
const num = (v) => typeof v === "number" && Number.isFinite(v) && v >= 0;
for (const [i, c] of spec.cut.entries()) {
  const at = `cut ${i + 1}`; if (!spec.clips?.[c.clip]) bad(`${at}: no clip named "${c.clip}" in clips`); if (!num(c.from) || !num(c.to) || c.to - c.from < 0.2) bad(`${at}: from and to are seconds in the clip, at least 0.2 s apart`);
  if (c.sound && !(c.sound in WET)) bad(`${at}: sound "${c.sound}" is not voice, natural or music`);
  let last = c.from - 0.001; for (const p of c.captions || []) { if (!num(p.from) || !num(p.to) || p.to <= p.from || !p.say?.trim()) bad(`${at}: a caption needs from, to and say`); if (p.from < last - 0.001 || p.to > c.to + 0.011) bad(`${at}: caption "${p.say}" (${p.from}–${p.to}) overlaps the one before or leaves the piece (${c.from}–${c.to})`); last = p.to; if ((p.say.match(/\*/g) || []).length % 2) bad(`${at}: a star is missing in "${p.say}"`); }
  if (!c.captions) problems.push(`${at} has no captions yet: run captions.mjs, or write "captions": [] if nobody speaks`);
}
for (const m of spec.makers || []) if (!m.name || !m.craft || !num(m.at) || !num(m.for)) bad("each of makers needs name, craft, at and for");
if (spec.socials && (!Array.isArray(spec.socials) || spec.socials.some((h) => typeof h !== "string"))) bad("socials is a list of the profile links or @handles the user gave");
for (const f of spec.facts || []) if (!f.title || !f.text || !num(f.at) || !num(f.for)) bad("each of facts needs title, text, at and for");
for (const c of spec.cutaways || []) if (!spec.clips?.[c.clip] || !num(c.from) || !num(c.at) || !num(c.for)) bad("each of cutaways needs clip, from, at and for");

// ---- the timeline: every piece is a whole number of frames, so picture and sound can't drift ----
const fr = (s) => Math.round(s * FPS); let at = 0; const pieces = spec.cut.map((c) => { const n = fr(c.to - c.from), p = { ...c, sound: c.sound || "voice", start: at, n }; at += n; return p; }), N = at, T = N / FPS;
const caps = pieces.flatMap((p) => (p.captions || []).map((c) => { const f0 = p.start + fr(c.from - p.from), f1 = Math.min(p.start + p.n, p.start + fr(c.to - p.from)), words = c.say.trim().split(/\s+/), k = words.map((w) => w.replace(/\*/g, "").length + 1), sum = k.reduce((a, b) => a + b, 0); let run = 0;
  const starts = c.at?.length === words.length ? c.at.map((t) => p.start + fr(t - p.from)) : k.map((l) => { const s = f0 + Math.round(((f1 - f0) * 0.75 * run) / sum); run += l; return s; }); return { say: c.say.trim(), f0, f1, starts }; }));
const EASE = 9, span = (l) => (l || []).map((m) => ({ ...m, f0: fr(m.at), f1: Math.min(N, fr(m.at + m.for)) })), makers = span(spec.makers), facts = span(spec.facts), cuts = span(spec.cutaways);
for (const [what, l] of [["name card", makers], ["fact card", facts], ["cutaway", cuts]]) l.forEach((m, i) => { if (m.f0 >= N) problems.push(`${what} ${i + 1} starts after the footage ends (${T.toFixed(1)} s)`); if (i && m.f0 < l[i - 1].f1) problems.push(`${what}s ${i} and ${i + 1} overlap`); });
for (const c of caps) if (c.f1 - c.f0 < 12) notes.push(`"${c.say}" is on screen for only ${((c.f1 - c.f0) / FPS).toFixed(1)} s`);
if (!makers.length && spec.frame !== false) notes.push("no name and socials card");
// what the user asked for on the iLab reel (2026-12-29), checked so it can't be missed again; not for the made-up sample
if (!Object.values(spec.clips).some((s) => s.startsWith("sample:"))) {
  const handle = (h) => "@" + String(h).replace(/^https?:\/\/(www\.)?instagram\.com\//i, "").replace(/^@/, "").replace(/[/?#].*$/, "").toLowerCase();
  for (const m of spec.makers || []) {
    if (m.photo && typeof m.photo === "object" && !m.photoFromFootage) problems.push(`the card of ${m.name}: its picture is cut from a clip. A card shows the picture of the maker's social profile (fetch the profile link: it gives <handle>-profile-picture.jpg). A frame of the footage only when the user asks for it, with their words in "photoFromFootage"`);
    if (/@/.test(m.line || "") && !m.photo) problems.push(`the card of ${m.name} (${m.line}) has no picture: use the profile picture from ${m.line}'s profile`);
  }
  for (const h of spec.socials || []) if (!makers.some((m) => (m.line || "").toLowerCase().includes(handle(h)))) problems.push(`${handle(h)} has no card: every profile the user gave gets one (spec "socials")`);
  problems.push(...joinProblems(pieces, (k) => input(spec.clips[k], `clip "${k}"`)));
}
const clock = (f) => (f / FPS).toFixed(2); console.log(`${slug}: ${T.toFixed(1)} s of footage in ${pieces.length} pieces, ${caps.length} captions, then ${length(cta)} s of ending (${ctaName})`);
if (CHECK) { pieces.forEach((p, i) => console.log(`  ${clock(p.start)}  ${i + 1}. ${p.clip} ${p.from}–${p.to}${p.sound === "voice" ? "" : ` (${p.sound})`}  ${(p.captions || []).map((c) => c.say).join(" / ")}`)); [...notes, ...problems].forEach((m) => console.log(`  note: ${m}`)); process.exit(problems.length ? 1 : 0); }

const OUT = out(slug), TMP = path.join(OUT, "_work"), scale = RENDER ? 1 : 0.5, w = W * scale, h = H * scale, crf = RENDER ? 10 : 18; fs.rmSync(TMP, { recursive: true, force: true }); fs.mkdirSync(TMP, { recursive: true });
const made = Object.values(spec.clips).some((s) => s.startsWith("sample:")) ? sampleClips(path.join(TMP, "sample")) : {}, clip = Object.fromEntries(Object.entries(spec.clips).map(([k, s]) => [k, s.startsWith("sample:") ? made[s.slice(7)] : input(s, `clip "${k}"`)])), info = Object.fromEntries(Object.entries(clip).map(([k, f]) => [k, probe(f)]));
for (const p of [...pieces, ...cuts.map((c) => ({ ...c, to: c.from + c.for }))]) { const d = +info[p.clip].format.duration; if (p.to > d + 0.1) { fs.rmSync(TMP, { recursive: true, force: true }); bad(`clip "${p.clip}" is ${d.toFixed(2)} s long, and the spec asks for ${p.to} s`); } }

// ---- the picture: each piece cut, filled to 9:16 and brought to 30 fps ----
const cutOut = (p, n, file) => { const v = info[p.clip].streams.find((s) => s.codec_type === "video"), hdr = /arib-std-b67|smpte2084/.test(v.color_transfer || ""), fx = p.focus ?? 0.5; if (hdr) notes.push(`clip "${p.clip}" is HDR: its colours were converted, so look at the skin tones`);
  ff(["-ss", String(p.from), "-i", clip[p.clip], "-an", "-vf", `${hdr ? "colorspace=iall=bt2020:itrc=bt2020-10:all=bt709:format=yuv420p10," : ""}fps=${FPS},scale=${w}:${h}:force_original_aspect_ratio=increase:out_color_matrix=bt709:out_range=tv,crop=${w}:${h}:(iw-${w})*${fx}:(ih-${h})/2,tpad=stop_mode=clone:stop_duration=1,setsar=1`, "-frames:v", String(n), "-c:v", "libx264", "-preset", "veryfast", "-crf", String(crf), ...ENC, "-video_track_timescale", "15360", file]); return file; };
const files = pieces.map((p, i) => cutOut(p, p.n, path.join(TMP, `piece-${String(i + 1).padStart(2, "0")}.mp4`))), away = cuts.map((c, i) => cutOut(c, c.f1 - c.f0, path.join(TMP, `cutaway-${i + 1}.mp4`)));
fs.writeFileSync(path.join(TMP, "pieces.txt"), files.map((f) => `file '${path.basename(f)}'`).join("\n") + "\n");

// ---- what is drawn over it: one picture per state, held for as long as nothing changes ----
const b = await launch(), page = await b.newPage(), roots = { "/kit/": KIT, "/bi/": SRC, "/ph/": TMP }; page.on("pageerror", (e) => problems.push(e.message));
makers.forEach((m, i) => { if (!m.photo) { m.url = "/kit/logos/builderinside-icon-on-black.png"; return; } const f = `maker-${i + 1}.png`; // a photo file, or a moment of a clip: { "clip": "talk", "at": 3.2 }
  if (typeof m.photo === "string") ff(["-i", input(m.photo, `photo of ${m.name}`), "-vf", "scale=600:600:force_original_aspect_ratio=increase", "-frames:v", "1", path.join(TMP, f)]); else { if (!clip[m.photo.clip]) bad(`the photo of ${m.name}: no clip "${m.photo.clip}"`); const [cx, cy, s] = m.photo.box || [0.5, 0.3, 0.6]; ff(["-ss", String(m.photo.at), "-i", clip[m.photo.clip], "-vf", `crop=iw*${s}:iw*${s}:iw*(${cx}-${s}/2):ih*${cy}-iw*${s}/2,scale=600:600`, "-frames:v", "1", path.join(TMP, f)]); } m.url = `/ph/${f}`; });
await route(page, roots); await page.goto("http://mfk.local/");
problems.push(...await page.evaluate(async (a) => { window.V = await import("/bi/overlay.js"); return window.V.init(a); }, { scale, framed: spec.frame !== false, makers: makers.map((m) => ({ name: m.name, craft: m.craft, line: m.line || "", photo: m.url, focus: m.focus })), captions: caps.map((c) => ({ say: c.say })), factCards: facts.map(({ title, text }) => ({ title, text })) }));
const ease = (x) => 1 - (1 - Math.max(0, Math.min(1, x))) ** 3, shown = (l, f) => { const i = l.findIndex((m) => f >= m.f0 && f < m.f1); return i < 0 ? null : [i, +Math.min(ease((f - l[i].f0 + 1) / EASE), l[i].f1 >= N ? 1 : ease((l[i].f1 - f) / EASE)).toFixed(3)]; };
const state = (f) => { const i = caps.findIndex((c) => f >= c.f0 && f < c.f1); return { frame: true, cap: i < 0 ? null : [i, caps[i].starts.filter((s) => f >= s - 1).length || 1], card: shown(makers, f), fact: shown(facts, f) }; };
const base = path.join(TMP, "footage.mp4"), inputs = ["-f", "concat", "-safe", "0", "-i", path.join(TMP, "pieces.txt"), ...away.flatMap((f) => ["-i", f]), "-f", "image2pipe", "-framerate", String(FPS), "-i", "-"]; let chain = "[0:v]null[v0]"; cuts.forEach((c, i) => { chain += `;[${i + 1}:v]setpts=PTS+${c.f0}/${FPS}/TB[c${i}];[v${i}][c${i}]overlay=eof_action=pass:enable='between(n,${c.f0},${c.f1 - 1})'[v${i + 1}]`; });
const p = spawn("ffmpeg", ["-y", "-v", "error", ...inputs, "-filter_complex", `${chain};[${cuts.length + 1}:v]scale=out_color_matrix=bt709:out_range=tv,format=yuva444p[o];[v${cuts.length}][o]overlay=eof_action=repeat,format=yuv420p,setsar=1[v]`, "-map", "[v]", "-frames:v", String(N), "-c:v", "libx264", "-preset", "veryfast", "-crf", String(crf), ...ENC, "-video_track_timescale", "15360", base], { stdio: ["pipe", "inherit", "inherit"] }), closed = new Promise((r, j) => p.on("close", (c) => (c ? j(new Error(`ffmpeg ${c}`)) : r()))); p.stdin.on("error", () => {});
let key = "", png; for (let f = 0; f < N; f++) { const s = state(f), k = JSON.stringify(s); if (k !== key) { png = await shoot(page, s); key = k; } if (!p.stdin.write(png)) await new Promise((r) => p.stdin.once("drain", r)); }
p.stdin.end(); await closed; await b.close();
const last = path.join(TMP, "last.png"); ff(["-i", base, "-vf", `select=eq(n\\,${N - 1})`, "-frames:v", "1", last]);

// ---- the ending and the sound, side by side; then the reel ----
const endFile = path.join(TMP, "ending.mp4"), track = path.join(TMP, "track.wav"), sound = pieces.map((c) => ({ sound: c.sound, x: info[c.clip].streams.some((s) => s.codec_type === "audio") ? read(clip[c.clip], c.from, Math.round((c.n * RATE) / FPS)) : new Float32Array(Math.round((c.n * RATE) / FPS)) })), extra = cuts.filter((c) => c.volume > 0).map((c) => ({ x: read(clip[c.clip], c.from, Math.round(((c.f1 - c.f0) * RATE) / FPS)), at: Math.round((c.f0 * RATE) / FPS), gain: c.volume }));
const [end, levels] = await Promise.all([endCard({ cta, last, file: endFile, scale, crf }), master(sound, extra, track, TMP, { clean: spec.clean || "mossformer2", even: spec.even !== false })]); problems.push(...end.problems); console.log(`  sound: ${levels}`);
const E = Math.round(length(cta) * FPS), total = (N + E) / FPS, sd = need("sfxDir", "the SFX library"), fx = [["whoosh-short.mp3", 0.3, 0.25], ...(cta.headline ? [["whoosh.mp3", SWEEP + 0.08, 0.45], ["pop.mp3", 3.4, 0.35], ["pop.mp3", 3.6, 0.28], ["pop.mp3", 3.95, 0.35]] : [])], reel = path.join(OUT, RENDER ? `${slug}.mp4` : `${slug}-draft.mp4`);
ff(["-i", base, "-i", endFile, "-i", track, ...fx.flatMap(([f]) => ["-i", path.join(sd, f)]), "-filter_complex", `[0:v][1:v]concat=n=2:v=1:a=0[v];[2:a]afade=t=out:st=${(T - 0.08).toFixed(3)}:d=0.08,apad=whole_dur=${total}[n];${fx.map(([, t, g], i) => `[${i + 3}:a]aresample=${RATE},adelay=${Math.round((T + t) * 1000)}:all=1,volume=${g}[f${i}]`).join(";")};[n]${fx.map((_, i) => `[f${i}]`).join("")}amix=inputs=${fx.length + 1}:normalize=0:duration=first,atrim=0:${total},aformat=channel_layouts=stereo[a]`, "-map", "[v]", "-map", "[a]", "-c:v", "libx264", "-preset", RENDER ? "medium" : "veryfast", "-crf", RENDER ? "16" : "23", ...ENC, "-c:a", "aac", "-b:a", RENDER ? "256k" : "160k", "-ar", String(RATE), "-movflags", "+faststart", reel]); console.log(`→ ${rel(reel)}`);

// ---- what to look at ----
const looks = [...new Set([...caps.map((c) => Math.min(N - 1, c.f1 - 2)), ...makers.map((m) => m.f0 + EASE + 6), ...cuts.map((c) => (c.f0 + c.f1) >> 1), ...facts.map((m) => m.f0 + EASE + 6), N + 60, ...(cta.headline ? [N + 200] : [])])].sort((a, b) => a - b), cols = Math.min(8, looks.length), sheet = path.join(OUT, `${slug}-sheet.jpg`);
ff(["-i", reel, "-vf", `select='${looks.map((f) => `eq(n\\,${f})`).join("+")}',scale=270:-2,tile=${cols}x${Math.ceil(looks.length / cols)}:padding=6:color=0x222222`, "-fps_mode", "passthrough", "-frames:v", "1", "-q:v", "3", sheet]); console.log(`→ ${rel(sheet)} (${looks.length} frames)`);
const stamp = (f) => { const ms = Math.round((f * 1000) / FPS); return `${new Date(ms).toISOString().slice(11, 19)},${String(ms % 1000).padStart(3, "0")}`; }; fs.writeFileSync(path.join(OUT, "captions.srt"), caps.map((c, i) => `${i + 1}\n${stamp(c.f0)} --> ${stamp(c.f1)}\n${c.say.replace(/\*/g, "")}\n`).join("\n"));
if (spec.caption) fs.writeFileSync(path.join(OUT, "caption.md"), `# Caption\n\n${spec.caption.join("\n\n")}\n`);
const got = probe(reel), frames = +execFileSync("ffprobe", ["-v", "error", "-count_packets", "-select_streams", "v:0", "-show_entries", "stream=nb_read_packets", "-of", "csv=p=0", reel], { encoding: "utf8" }).replace(/\D/g, ""); if (frames !== N + E) problems.push(`the file has ${frames} frames, expected ${N + E}`); if (Math.abs(+got.format.duration - total) > 0.06) problems.push(`the file runs ${got.format.duration} s, expected ${total.toFixed(2)}`);
fs.writeFileSync(path.join(OUT, "qa.json"), JSON.stringify({ slug, render: RENDER, footage: +T.toFixed(3), ending: length(cta), cta: ctaName, frames, captions: caps.length, sound: levels, notes: [...new Set(notes)], problems }, null, 2) + "\n"); console.log(`→ ${rel(path.join(OUT, "qa.json"))}`);
fs.rmSync(TMP, { recursive: true, force: true }); for (const n of new Set(notes)) console.log(`note: ${n}`); if (problems.length) { console.error(problems.join("\n")); process.exit(1); }
