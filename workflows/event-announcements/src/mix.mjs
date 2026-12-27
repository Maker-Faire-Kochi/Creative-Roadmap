// The film's music. track(): content/music/<film>.json names the song, its source, licence, sha256 and start; the file is
// in assets/music, else downloaded once into the cache and must match the sha256. mix(): lays it under the film's sound effects (it dips under
// each one), -14 LUFS, peak about -1.5 dBTP; the picture is copied untouched.
import { bundled, trackFile } from "../../../config/mfk.mjs";
import fs from "node:fs"; import path from "node:path"; import crypto from "node:crypto"; import { spawnSync } from "node:child_process";
const run = (c, a) => { const r = spawnSync(c, a, { encoding: "utf8", maxBuffer: 64 << 20 }); if (r.status !== 0) throw new Error(`${c}: ${r.stderr.slice(-800)}`); return r; };
export async function track(file, cache) {
  const s = JSON.parse(fs.readFileSync(file, "utf8")), f = bundled("music", trackFile(s.title)) || path.join(cache, "music", `${s.sha256.slice(0, 16)}.mp3`), sha = (b) => crypto.createHash("sha256").update(b).digest("hex");
  if (!fs.existsSync(f)) { console.log(`  downloading "${s.title}" from ${new URL(s.source).host}`); const r = await fetch(s.source); if (!r.ok) throw new Error(`${s.source}: HTTP ${r.status}`); const b = Buffer.from(await r.arrayBuffer()); if (sha(b) !== s.sha256) throw new Error(`${s.title}: sha256 is ${sha(b)}, expected ${s.sha256}`); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, b); }
  else if (sha(fs.readFileSync(f)) !== s.sha256) throw new Error(`${path.basename(f)} ("${s.title}") doesn't match its sha256: delete it and rebuild`);
  return { ...s, path: f };
}
export function mix(src, s, out) {
  const T = +run("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", src]).stdout, fi = s.fadeIn ?? 0.02, fo = s.fadeOut ?? 0.6;
  const g = `[1:a]atrim=${s.start}:${s.start + T},asetpts=PTS-STARTPTS,aresample=48000,aformat=channel_layouts=stereo,loudnorm=I=-16:TP=-2:LRA=11,aresample=48000,volume=${s.musicDb ?? -3}dB,afade=t=in:d=${fi},afade=t=out:st=${T - fo}:d=${fo}[m];[0:a]aformat=channel_layouts=stereo,volume=-7dB,asplit[x][k];[m][k]sidechaincompress=threshold=0.05:ratio=3:attack=5:release=180[d];[d][x]amix=inputs=2:normalize=0,`;
  const m = run("ffmpeg", ["-hide_banner", "-i", src, "-i", s.path, "-filter_complex", `${g}ebur128[o]`, "-map", "[o]", "-f", "null", "-"]).stderr, I = +m.match(/I:\s+(-?[\d.]+) LUFS\s*\n\s*Threshold/g).pop().match(/-?[\d.]+/)[0];
  run("ffmpeg", ["-v", "error", "-y", "-i", src, "-i", s.path, "-filter_complex", `${g}volume=${(-14 - I).toFixed(2)}dB,alimiter=limit=0.8:level=false,aresample=48000[o]`, "-map", "0:v", "-map", "[o]", "-c:v", "copy", "-c:a", "aac", "-b:a", "256k", "-t", String(T), "-movflags", "+faststart", out]);
  const q = run("ffmpeg", ["-hide_banner", "-i", out, "-af", "ebur128=peak=true", "-f", "null", "-"]).stderr; return `${q.match(/I:\s+-?[\d.]+ LUFS/g).pop()}, ${q.match(/Peak:\s+-?[\d.]+ dBFS/g).pop()}`;
}
