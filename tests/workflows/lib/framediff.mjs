// node framediff.mjs <a> <b>: the decoded pixels of two videos, compared frame by frame as RGB (the image rule's
// measure). Prints {"frames", "changedPct", "maxAbs", "meanAbs"} as JSON: the % of all pixels of all frames that
// changed, the largest channel difference (of 255) and the mean one. Both videos are decoded by ffmpeg into pipes and
// read one frame at a time, so memory stays at a few frames. Frames past the shorter video are not compared (the
// video rule counts them as a frame-count difference). Run by media.mjs, which needs a synchronous answer.
import { spawn, spawnSync } from "node:child_process";

const [a, b] = process.argv.slice(2);
if (!a || !b) { process.stderr.write("usage: node framediff.mjs <a> <b>\n"); process.exit(2); }

function size(file) {
  const r = spawnSync("ffprobe", ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height", "-of", "csv=p=0", file], { encoding: "utf8" });
  const [w, h] = (r.stdout || "").trim().split(",").map(Number);
  if (r.status !== 0 || !w || !h) { process.stderr.write(`ffprobe ${file}: ${(r.stderr || "").trim()}\n`); process.exit(2); }
  return [w, h];
}

// One decoder: next() resolves to the next frame (a Buffer of w*h*3 bytes) or null at the end.
function frames(file, bytes) {
  const p = spawn("ffmpeg", ["-hide_banner", "-nostdin", "-threads", "2", "-v", "error", "-i", file, "-map", "0:v:0", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], { stdio: ["ignore", "pipe", "pipe"] });
  const queue = [];
  let pending = [], have = 0, ended = false, err = "", wake = null;
  p.stderr.on("data", (d) => { err += d; });
  p.stdout.on("data", (d) => {
    pending.push(d); have += d.length;
    while (have >= bytes) {
      const all = Buffer.concat(pending, have);
      queue.push(all.subarray(0, bytes));
      pending = [all.subarray(bytes)]; have -= bytes;
    }
    if (queue.length > 3) p.stdout.pause();
    wake?.();
  });
  p.on("close", (code) => { ended = true; if (code) { process.stderr.write(`ffmpeg ${file}: ${err.trim()}\n`); process.exit(2); } wake?.(); });
  return {
    async next() {
      while (!queue.length && !ended) await new Promise((r) => { wake = r; });
      wake = null;
      const f = queue.shift() ?? null;
      if (queue.length < 2) p.stdout.resume();
      return f;
    },
    stop() { p.kill(); },
  };
}

const [w, h] = size(a), [w2, h2] = size(b);
if (w !== w2 || h !== h2) { process.stderr.write(`sizes differ: ${w}x${h} vs ${w2}x${h2}\n`); process.exit(2); }
const bytes = w * h * 3, A = frames(a, bytes), B = frames(b, bytes);
let n = 0, changed = 0, maxAbs = 0, sum = 0;
for (;;) {
  const fa = await A.next(), fb = await B.next();
  if (!fa || !fb) break;
  n++;
  for (let i = 0; i < bytes; i += 3) {
    const d0 = Math.abs(fa[i] - fb[i]), d1 = Math.abs(fa[i + 1] - fb[i + 1]), d2 = Math.abs(fa[i + 2] - fb[i + 2]);
    if (d0 | d1 | d2) {
      changed++; sum += d0 + d1 + d2;
      const d = Math.max(d0, d1, d2);
      if (d > maxAbs) maxAbs = d;
    }
  }
}
A.stop(); B.stop();
const round = (x, k) => Number(x.toFixed(k));
process.stdout.write(JSON.stringify({ frames: n, changedPct: n ? round((100 * changed) / (n * w * h), 4) : 0, maxAbs, meanAbs: n ? round(sum / (n * bytes), 4) : 0 }) + "\n");
process.exit(0);
