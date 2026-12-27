// Lays a track under a film's sound effects. The picture is copied untouched; the music dips under each effect; -14 LUFS, limited.
// spec (music/tracks.json): start (s into the track), musicDb, fadeIn, fadeOut.
import fs from "node:fs"; import { spawnSync } from "node:child_process";
const run = (c, a) => { const r = spawnSync(c, a, { encoding: "utf8", timeout: 120000 }); if (r.status !== 0) throw new Error(r.stderr); return r; };
export async function mix({ src, out, track, spec: s }) {
  const T = +run("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", src]).stdout, fi = s.fadeIn ?? 0.02, fo = s.fadeOut ?? 0.6;
  const g = `[1:a]atrim=${s.start}:${s.start + T},asetpts=PTS-STARTPTS,aresample=48000,aformat=channel_layouts=stereo,loudnorm=I=-16:TP=-2:LRA=11,aresample=48000,volume=${s.musicDb ?? -3}dB,afade=t=in:d=${fi},afade=t=out:st=${T - fo}:d=${fo}[m];[0:a]aformat=channel_layouts=stereo,volume=-7dB,asplit[x][k];[m][k]sidechaincompress=threshold=0.05:ratio=3:attack=5:release=180[d];[d][x]amix=inputs=2:normalize=0,`;
  const m = run("ffmpeg", ["-hide_banner", "-i", src, "-i", track, "-filter_complex", `${g}ebur128[o]`, "-map", "[o]", "-f", "null", "-"]).stderr, I = +m.match(/I:\s+(-?[\d.]+) LUFS\s*\n\s*Threshold/g).pop().match(/-?[\d.]+/)[0], tmp = `${out}.tmp.mp4`;
  run("ffmpeg", ["-v", "error", "-y", "-i", src, "-i", track, "-filter_complex", `${g}volume=${(-14 - I).toFixed(2)}dB,alimiter=limit=0.8:level=false,aresample=48000[o]`, "-map", "0:v", "-map", "[o]", "-c:v", "copy", "-c:a", "aac", "-b:a", "256k", "-t", String(T), "-movflags", "+faststart", tmp]); fs.renameSync(tmp, out);
  const q = run("ffmpeg", ["-hide_banner", "-i", out, "-af", "ebur128=peak=true", "-f", "null", "-"]).stderr; return { loudness: q.match(/I:\s+-?[\d.]+ LUFS/g).pop().replace(/\s+/g, " "), peak: q.match(/Peak:\s+-?[\d.]+ dBFS/g).pop().replace(/\s+/g, " ") };
}
