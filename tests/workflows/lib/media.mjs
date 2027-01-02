// Image, video and audio comparison with ffmpeg/ffprobe (already required by the workflows).
// ffmpeg runs with two threads to stay light on a shared machine.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { run } from "./util.mjs";

const FF = ["-hide_banner", "-nostdin", "-threads", "2"];

export function probe(file) {
  const r = run("ffprobe", ["-v", "error", "-show_entries", "format=duration:stream=index,codec_type,codec_name,width,height,pix_fmt,r_frame_rate,sample_rate,channels,nb_frames", "-of", "json", file]);
  if (r.status !== 0) throw new Error(`ffprobe ${path.basename(file)}: ${r.stderr.trim()}`);
  const j = JSON.parse(r.stdout);
  return { duration: Number(j.format?.duration ?? NaN), streams: j.streams || [] };
}

function decodeRaw(file, args) {
  const r = run("ffmpeg", [...FF, "-v", "error", "-i", file, ...args, "-"], { encoding: "buffer" });
  if (r.status !== 0) throw new Error(`ffmpeg decode ${path.basename(file)}: ${r.stderr.toString().trim()}`);
  return r.stdout;
}

// SSIM between two same-size inputs: { mean, min, frames } from ffmpeg's per-frame stats. ffmpeg runs inside the
// stats file's folder and names it relatively: a filter argument can't carry a Windows drive path however it is
// escaped, and a bare file name means the same on every system.
function ssim(a, b, extra = []) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "wf-ssim-"));
  const r = run("ffmpeg", [...FF, "-v", "error", ...extra, "-i", path.resolve(a), ...extra, "-i", path.resolve(b), "-lavfi", "[0:v][1:v]ssim=stats_file=ssim.log", "-f", "null", "-"], { cwd: dir });
  if (r.status !== 0) { fs.rmSync(dir, { recursive: true, force: true }); throw new Error(`ffmpeg ssim: ${r.stderr.trim()}`); }
  const vals = fs.readFileSync(path.join(dir, "ssim.log"), "utf8").split("\n").map((l) => l.match(/All:([\d.]+|inf)/)).filter(Boolean).map((m) => (m[1] === "inf" ? 1 : Number(m[1])));
  fs.rmSync(dir, { recursive: true, force: true });
  return { mean: vals.reduce((s, v) => s + v, 0) / (vals.length || 1), min: vals.length ? Math.min(...vals) : NaN, frames: vals.length };
}

const round = (x, n = 6) => (Number.isFinite(x) ? Number(x.toFixed(n)) : x);

// Images: identical bytes → identical. Same pixels in other bytes → identical (decoded). Otherwise the numbers,
// judged against the tolerance {changedPctMax, maxAbsMax, ssimMin}; no tolerance means any change is a difference.
export function compareImage(a, b, tol) {
  const pa = probe(a).streams[0] || {}, pb = probe(b).streams[0] || {};
  if (pa.width !== pb.width || pa.height !== pb.height) return { verdict: "different", detail: `size ${pa.width}x${pa.height} vs ${pb.width}x${pb.height}` };
  const ra = decodeRaw(a, ["-frames:v", "1", "-f", "rawvideo", "-pix_fmt", "rgba"]);
  const rb = decodeRaw(b, ["-frames:v", "1", "-f", "rawvideo", "-pix_fmt", "rgba"]);
  let changed = 0, maxAbs = 0, sumAbs = 0;
  for (let i = 0; i < ra.length; i += 4) {
    let px = false;
    for (let k = 0; k < 4; k++) {
      const d = Math.abs(ra[i + k] - rb[i + k]);
      if (d) { px = true; sumAbs += d; if (d > maxAbs) maxAbs = d; }
    }
    if (px) changed++;
  }
  const pixels = ra.length / 4;
  if (!changed) return { verdict: "identical", detail: "same pixels, different bytes (encoder or metadata)" };
  const s = ssim(a, b);
  const m = { changedPct: round((100 * changed) / pixels, 4), maxAbs, meanAbs: round(sumAbs / ra.length, 4), ssim: round(s.mean) };
  const detail = `${m.changedPct}% of pixels changed, max channel diff ${m.maxAbs}/255, mean ${m.meanAbs}, SSIM ${m.ssim}`;
  return { verdict: within(m, tol, { changedPct: "changedPctMax", maxAbs: "maxAbsMax", ssim: ["ssimMin"] }) ? "equivalent" : "different", detail, measures: m };
}

function frameHashes(file, kind) {
  const r = run("ffmpeg", [...FF, "-v", "error", "-i", file, "-map", `0:${kind}:0?`, "-f", "framemd5", "-"]);
  if (r.status !== 0) throw new Error(`ffmpeg framemd5 ${path.basename(file)}: ${r.stderr.trim()}`);
  return r.stdout.split("\n").filter((l) => l && !l.startsWith("#")).map((l) => l.split(",").pop().trim());
}

// The decoded pixels of two videos compared frame by frame, as RGB like the image rule: { changedPct (of all
// pixels of all frames), maxAbs (largest channel difference), meanAbs, frames }. framediff.mjs streams both
// decodes one frame at a time (7 s of 1080 × 1920 is 1.3 GB of pixels).
const FRAMEDIFF = path.join(path.dirname(fileURLToPath(import.meta.url)), "framediff.mjs");
function pixelDiff(a, b) {
  const r = run(process.execPath, [FRAMEDIFF, path.resolve(a), path.resolve(b)]);
  if (r.status !== 0) throw new Error(`framediff ${path.basename(a)}: ${(r.stderr || "").trim()}`);
  return JSON.parse(r.stdout);
}

// Video: never by bytes. Identical = same stream layout and every decoded video and audio frame the same.
// Otherwise: duration and frame-count differences, how many frames differ, the decoded pixels (% changed, largest
// and mean channel difference), per-frame SSIM (min and mean) and the audio's signal-to-noise ratio, judged against
// {durationMaxDiffS, frameCountMaxDiff, changedFramesPctMax, pixelChangedPctMax, pixelMaxAbsMax, ssimMin, ssimMeanMin, audioSnrMinDb}.
// Pixels and SSIM are both needed: an encoder spreads a tiny source change over whole blocks (many pixels, small
// values, SSIM near 1), while a real change such as a wrong letter shows as a large channel difference.
export function compareVideo(a, b, tol) {
  const pa = probe(a), pb = probe(b);
  const sig = (p) => p.streams.map((s) => `${s.codec_type}:${s.codec_name}:${s.width ?? ""}x${s.height ?? ""}:${s.r_frame_rate ?? ""}:${s.sample_rate ?? ""}:${s.channels ?? ""}`).join(" ");
  if (sig(pa) !== sig(pb)) return { verdict: "different", detail: `streams differ: ${sig(pa)} vs ${sig(pb)}` };
  const hasV = pa.streams.some((s) => s.codec_type === "video"), hasA = pa.streams.some((s) => s.codec_type === "audio");
  const va = hasV ? frameHashes(a, "v") : [], vb = hasV ? frameHashes(b, "v") : [];
  const aa = hasA ? frameHashes(a, "a") : [], ab = hasA ? frameHashes(b, "a") : [];
  const same = (x, y) => x.length === y.length && x.every((h, i) => h === y[i]);
  if (same(va, vb) && same(aa, ab)) return { verdict: "identical", detail: `${va.length} video and ${aa.length} audio frames decode the same (container bytes differ)` };
  const m = { durationDiffS: round(Math.abs(pa.duration - pb.duration), 4), frameCountDiff: Math.abs(va.length - vb.length) };
  if (hasV) {
    let changed = 0;
    for (let i = 0; i < Math.max(va.length, vb.length); i++) if (va[i] !== vb[i]) changed++;
    m.changedFramesPct = round((100 * changed) / Math.max(va.length, vb.length, 1), 3);
    if (changed) { const p = pixelDiff(a, b); m.pixelChangedPct = p.changedPct; m.pixelMaxAbs = p.maxAbs; m.pixelMeanAbs = p.meanAbs; }
    const s = ssim(a, b);
    m.ssimMin = round(s.min); m.ssimMean = round(s.mean);
  }
  if (hasA && !same(aa, ab)) m.audioSnrDb = audioSnr(a, b);
  const parts = [`duration Δ ${m.durationDiffS} s`, `frames Δ ${m.frameCountDiff}`];
  if (hasV) parts.push(`${m.changedFramesPct}% of frames differ`);
  if (m.pixelChangedPct !== undefined) parts.push(`${m.pixelChangedPct}% of pixels changed, max channel diff ${m.pixelMaxAbs}/255, mean ${m.pixelMeanAbs}`);
  if (hasV) parts.push(`SSIM min ${m.ssimMin} mean ${m.ssimMean}`);
  if (m.audioSnrDb !== undefined) parts.push(`audio SNR ${m.audioSnrDb} dB`);
  const ok = within(m, tol, { durationDiffS: "durationMaxDiffS", frameCountDiff: "frameCountMaxDiff", changedFramesPct: "changedFramesPctMax", pixelChangedPct: "pixelChangedPctMax", pixelMaxAbs: "pixelMaxAbsMax", ssimMin: ["ssimMin"], ssimMean: ["ssimMeanMin"], audioSnrDb: ["audioSnrMinDb"] });
  return { verdict: ok ? "equivalent" : "different", detail: parts.join(", "), measures: m };
}

// Audio files: decoded samples first, then duration and SNR against {durationMaxDiffS, audioSnrMinDb}.
export function compareAudio(a, b, tol) {
  const aa = frameHashes(a, "a"), ab = frameHashes(b, "a");
  if (aa.length === ab.length && aa.every((h, i) => h === ab[i])) return { verdict: "identical", detail: `${aa.length} audio frames decode the same` };
  const m = { durationDiffS: round(Math.abs(probe(a).duration - probe(b).duration), 4), audioSnrDb: audioSnr(a, b) };
  const ok = within(m, tol, { durationDiffS: "durationMaxDiffS", audioSnrDb: ["audioSnrMinDb"] });
  return { verdict: ok ? "equivalent" : "different", detail: `duration Δ ${m.durationDiffS} s, SNR ${m.audioSnrDb} dB`, measures: m };
}

function audioSnr(a, b) {
  const dec = (f) => decodeRaw(f, ["-map", "0:a:0", "-ac", "1", "-ar", "16000", "-f", "s16le"]);
  const x = dec(a), y = dec(b), n = Math.min(x.length, y.length) & ~1;
  let sig = 0, noise = 0;
  for (let i = 0; i < n; i += 2) { const p = x.readInt16LE(i), q = y.readInt16LE(i); sig += p * p; noise += (p - q) ** 2; }
  noise += Math.abs(x.length - y.length) / 2 * 1e6; // a length difference counts as noise
  return noise === 0 ? Infinity : round(10 * Math.log10((sig || 1) / noise), 2);
}

// Every measure must be inside its limit; a missing tolerance (or missing limit) means "no difference allowed".
// map: measure → "maxKey" (measure ≤ limit) or ["minKey"] (measure ≥ limit).
function within(m, tol, map) {
  if (!tol) return false;
  for (const [k, lim] of Object.entries(map)) {
    if (m[k] === undefined) continue;
    if (Array.isArray(lim)) { if (tol[lim[0]] === undefined || !(m[k] >= tol[lim[0]])) return false; }
    else if (tol[lim] === undefined ? m[k] !== 0 : !(m[k] <= tol[lim])) return false;
  }
  return true;
}
